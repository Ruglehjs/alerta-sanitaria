"""Offline checks for recovery, source review and the last step before Wrangler."""
import json
import shutil
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from deploy import autodeploy, contingencia as mac
from deploy.editorial import manual
from worker import pages, refresh


SHA = 'a' * 40
OTHER = 'b' * 40


class Contingencia(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory())).resolve()
        self.data = self.root / 'data'
        self.data.mkdir()
        for name in refresh.FILES:
            shutil.copyfile(refresh.PUBLIC / name, self.data / name)
        self.snapshot, self.revision = pages.checked(self.data)
        self.receipt = dict(engine='postgresql', commit=SHA, edition='1' * 64, **self.revision)

    def test_remote_cut_requires_matching_commit_and_csv(self):
        files = {'series/edicion.json': refresh.encode(self.receipt),
                 'despliegue.json': refresh.encode(dict(sha=SHA))}
        files.update({'data/' + n: (self.data / n).read_bytes() for n in refresh.FILES})
        folder = self.root / 'copy'
        folder.mkdir()
        with patch.object(pages, 'public_file', side_effect=lambda site, path, limit: files[path]):
            self.assertEqual(pages.live_cut(folder), (self.receipt, self.snapshot))
            with patch.object(pages, 'public_file', side_effect=[
                    files['series/edicion.json'], *(files['data/' + n] for n in refresh.FILES),
                    files['despliegue.json'], b'{}']), self.assertRaises(ValueError):
                pages.live_cut(folder)
            for key, bad in [('despliegue.json', refresh.encode(dict(sha=OTHER))),
                             ('data/mediciones.csv', b'incomplete'),
                             ('data/revision.json', refresh.encode(dict(self.revision, checkedAt='2025-01-01T00:00:00Z')))]:
                with self.subTest(key=key), patch.dict(files, {key: bad}), self.assertRaises(ValueError):
                    pages.live_cut(folder)

    def test_linux_adopts_only_the_verified_time_when_no_measurements_changed(self):
        refresh.save(self.snapshot, self.data, self.root, '2025-01-01T00:00:00Z')
        with patch.object(pages, 'live_cut', return_value=(self.receipt, self.snapshot)), \
                patch.object(pages, 'snifa_reader') as reader:
            pages.resume(self.data, self.root)
            reader.assert_not_called()
        self.assertEqual(pages.checked(self.data), (self.snapshot, self.revision))

    def test_linux_rebuilds_a_new_cut_from_snifa_before_accepting_it(self):
        old = dict(self.snapshot, batches=self.snapshot['batches'][:-1])
        previous = refresh.save(old, self.data, self.root, '2025-01-01T00:00:00Z')
        with patch.object(pages, 'live_cut', return_value=(self.receipt, self.snapshot)), \
                patch.object(pages, 'snifa_reader'), patch.object(refresh, 'discover'), \
                patch.object(refresh, 'update', return_value=old) as update:
            with self.assertRaises(ValueError):
                pages.resume(self.data, self.root)
            self.assertEqual(pages.checked(self.data)[0], old)
            update.return_value = self.snapshot
            pages.resume(self.data, self.root)
            self.assertTrue(update.call_args.kwargs['full'])
        self.assertEqual(pages.checked(self.data), (self.snapshot, self.revision))
        self.assertEqual(pages.checked(self.root / 'history' / previous)[0], old)

    def test_recovered_server_cannot_roll_back_a_review_or_main(self):
        with patch.object(autodeploy, 'heads', return_value={autodeploy.MAIN: SHA}):
            def allow(**changes):
                values = dict(live=self.receipt, old=self.snapshot, sha=SHA,
                              snapshot=self.snapshot, revision=self.revision)
                pages.check_promotion(**{**values, **changes})
            allow()
            allow(live=dict(self.receipt, commit=OTHER))
            for case in [dict(sha=OTHER), dict(expected=dict(self.receipt, edition='2' * 64)),
                         dict(revision=dict(self.revision, checkedAt='2024-01-01T00:00:00Z')),
                         dict(revision=dict(self.revision, version='c' * 64)),
                         dict(snapshot=dict(self.snapshot, batches=self.snapshot['batches'][1:]))]:
                with self.subTest(case=list(case)), self.assertRaises(ValueError):
                    allow(**case)

    def test_new_live_release_cancels_upload_before_credentials_are_used(self):
        stage = self.root / 'site'
        (stage / 'dist').mkdir(parents=True)
        shutil.copytree(self.data, stage / 'dist/data')
        with patch.object(pages, 'live_cut', return_value=(self.receipt, self.snapshot)), \
                patch.object(pages.subprocess, 'run') as run, self.assertRaises(ValueError):
            pages.upload(stage, SHA, expected=dict(self.receipt, commit=OTHER))
        run.assert_not_called()

    def test_explicit_review_cannot_replace_another_edition_or_modify_data(self):
        source = self.root / 'consulta-prueba'
        shutil.copytree(self.data, source / 'data')
        report = dict(carpeta=source.name, errores={}, sma=dict(self.revision, edicionBase=self.receipt['edition']))
        version = self.revision['version']
        for folder in (self.root, source):
            mac.write(folder / 'informe.json', report)
        mac.select_data(self.root, self.data, self.receipt, version)
        for live, selected in [(dict(self.receipt, edition='c' * 64), version), (self.receipt, 'b' * 64)]:
            with self.assertRaises(ValueError):
                mac.select_data(self.root, self.data, live, selected)
        (source / 'data/mediciones.csv').write_bytes(b'wrong')
        mac.select_data(self.root, self.data, self.receipt, None)
        self.assertEqual(pages.checked(self.data)[1], self.revision)
        with self.assertRaises(ValueError):
            mac.select_data(self.root, self.data, self.receipt, version)

    def test_manual_publication_verifies_artifact_and_ci(self):
        folder = self.root / 'sitio-prueba'
        stage = folder / 'site'
        dist = stage / 'dist'
        (dist / 'series').mkdir(parents=True)
        mac.write(dist / 'despliegue.json', {'sha': SHA})
        mac.write(dist / 'series/edicion.json', self.receipt)
        shutil.copyfile(pages.BASE / 'cloudflare/wrangler.json', stage / 'wrangler.json')
        manifest = dict(folder=folder.name, sha=SHA, base=self.receipt, receipt=self.receipt,
                        fingerprint=mac.fingerprint(stage))
        mac.write(self.root / 'preparada.json', manifest)
        with patch.object(mac, 'head', return_value=SHA), patch.object(autodeploy, 'validation') as status, \
                patch.object(pages, 'upload') as upload, patch.object(mac.subprocess, 'run'):
            for state in (autodeploy.Validation.PENDING, autodeploy.Validation.FAILED):
                status.return_value = state
                with self.assertRaises(ValueError):
                    mac.publish(self.root)
            status.return_value = autodeploy.Validation.PASSED
            extra = dist / 'added.js'
            extra.write_bytes(b'not approved')
            with self.assertRaises(ValueError):
                mac.publish(self.root)
            extra.unlink()
            upload.assert_not_called()
            mac.publish(self.root)
            upload.assert_called_once()
            self.assertEqual(upload.call_args.kwargs['expected'], self.receipt)
            self.assertEqual(mac.read(folder / 'publicada.json')['sha'], SHA)

    def test_dga_checks_all_stations_and_ignores_neither_dates_nor_corrections(self):
        row = dict(archivo='api/informes/Informe 1.pdf', id='1-26', fechaEmision='24-12-2026',
                   estaciones=[dict(nombre='Estación sin nombre de río', fecha='17-12-2026')])

        def parse(*rows):
            return manual.reports(json.dumps(dict(informes=rows)).encode())
        url = manual.watch.DGA + 'api/informes/Informe%201.pdf'
        item = parse(row)[url]
        self.assertEqual(item['muestras'], ['2026-12-17'])
        self.assertEqual(item['emision'], '2026-12-24')
        self.assertNotEqual(item['ficha'], parse(dict(row, valor='corregido'))[url]['ficha'])
        for rows in [(row, row), (dict(row, archivo='https://other.test/1.pdf'),),
                     (dict(row, estaciones=[]),)]:
            with self.assertRaises(ValueError):
                parse(*rows)

    def test_listing_never_follows_an_external_document(self):
        links = manual.Links(manual.SOURCES['SISS'], True).parse(
            ('<a href="/archivo.xlsx?ts=1">Datos</a><a href="https://other.test/a.pdf">Mapocho</a>'
             '<a href="/N°14.pdf">Agua</a><a href="/N%C2%B014.pdf">Agua</a>').encode())
        self.assertEqual(list(links), ['https://www.siss.gob.cl/archivo.xlsx?ts=1',
                                       'https://www.siss.gob.cl/N%C2%B014.pdf'])

    def test_siss_detects_replacements_and_never_certifies_an_old_download(self):
        url = manual.SOURCES['SISS'].replace('w3-article-24075.html', 'articles-24075_DatosAA.xlsx?ts=1')
        result = dict(sources={'SISS': dict(listed=[url], status='ok')}, checked=[url],
                      checks={url: dict(sha256=manual.potable.DIGEST, successAt='2026-12-26T14:01:00Z')})

        def status():
            return manual.drinking_water(result)['archivos']['DatosAA.xlsx']['estado']
        self.assertEqual(status(), 'coincide')
        result['checks'][url]['sha256'] = 'a' * 64
        self.assertEqual(status(), 'requiere cotejo')
        result['checked'] = []
        self.assertEqual(status(), 'sin verificar')
