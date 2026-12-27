"""Exercise the actual Pages check with a retained Git ref and no network."""
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import textwrap
import unittest


WORKFLOW = Path(__file__).resolve().parents[1] / '.github/workflows/pages-verificar.yml'
STUBS = r"""
sleep() { :; }
git() { printf '%s\t%s\n' "$REF_SHA" "$3"; }
curl() {
  local url="${!#}"
  if [[ "$url" == "https://api.github.com/repos/$GITHUB_REPOSITORY/pulls/$PR" ]]; then
    [[ "$EVENT" == pull_request ]] || exit 1
    [[ "$API" != error ]] || return 22
    local state=open
    if (( attempt >= CLOSED )); then state=closed; fi
    printf '{"number":%s,"state":"%s"}\n' "$NUMBER" "$state"
  elif [[ "$url" == "$TARGET/despliegue.json?v=$SHA" ]]; then
    if (( attempt < LIVE )); then return 22; fi
    printf '{"sha":"%s"}\n' "$SHA"
  else
    echo "Unexpected request: $url" >&2
    return 1
  fi
}
"""


@unittest.skipUnless(shutil.which('bash') and shutil.which('jq'), 'requires bash and jq')
class PagesCheck(unittest.TestCase):
    def check(self, *, event='pull_request', closed=31, live=31, api='ok', number=14, replaced=False):
        step = textwrap.dedent(WORKFLOW.read_text().split('        run: |\n', 1)[1])
        preview = event == 'pull_request'
        target = 'https://' + ('pr-14.' if preview else '') + 'alerta-sanitaria.pages.dev'
        sha = 'a' * 40
        with tempfile.TemporaryDirectory() as tmp:
            env = dict(PATH=os.environ['PATH'], GITHUB_REPOSITORY='owner/test',
                       GITHUB_STEP_SUMMARY='summary', EVENT=event, PR='14' if preview else '',
                       SHA=sha, REF_SHA='b' * 40 if replaced else sha, TARGET=target,
                       CLOSED=str(closed), LIVE=str(live), API=api, NUMBER=str(number))
            result = subprocess.run(['bash', '-c', STUBS + step], env=env, cwd=tmp,
                                    timeout=15, capture_output=True, text=True)
            self.assertNotIn('Unexpected request', result.stderr)
            if result.returncode:
                self.assertIn('::error::Cloudflare', result.stdout, result.stderr)
            return result

    def test_closed_preview_with_unchanged_ref_is_retired(self):
        for closed in (1, 8, 30):
            with self.subTest(closed=closed):
                result = self.check(closed=closed)
                self.assertEqual(result.returncode, 0)
                self.assertIn('cerrada', result.stdout)

    def test_missing_preview_needs_positive_confirmation_of_closure(self):
        for options in ({}, {'api': 'error'}, {'closed': 1, 'number': 99}):
            with self.subTest(options=options):
                self.assertEqual(self.check(**options).returncode, 1)

    def test_production_and_open_preview_still_verify_the_commit(self):
        for event in ('push', 'pull_request'):
            with self.subTest(event=event):
                self.assertEqual(self.check(event=event, live=3).returncode, 0)
                self.assertEqual(self.check(event=event, replaced=True).returncode, 0)
        self.assertEqual(self.check(event='push', closed=1).returncode, 1)
