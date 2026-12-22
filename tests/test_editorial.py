import unittest
from unittest.mock import patch
from urllib.error import HTTPError

from worker import editorial


class TestEditorial(unittest.TestCase):
    def test_cde_caption_may_omit_the_name_of_the_mine(self):
        parser = editorial.Links('https://www.cde.cl/')
        parser.feed('<a href="/querella-anglo-american/#foto">Querella contra Anglo American Sur</a>'
                    '<a href="https://elsewhere.test/mapocho">Mapocho</a>'
                    '<a href="/vacaciones">Vacaciones</a>')
        self.assertEqual(parser.items, {
            'https://www.cde.cl/querella-anglo-american/': 'Querella contra Anglo American Sur',
        })

    def test_snifa_tracks_document_links_with_dates(self):
        parser = editorial.Links('https://snifa.sma.gob.cl/MedidaProvisional/Ficha/536', snifa=True)
        parser.feed('<tr><td>Anexo de calidad</td><td>21-12-2026</td>'
                    '<td><a href="/General/Descargar/2071200009400">Descargar</a></td></tr>')
        self.assertIn('21-12-2026', next(iter(parser.items.values())))

    def test_no_changes_and_rate_limit_preserve_source_history(self):
        url = 'https://www.cde.cl/actualidad'
        link = 'https://www.cde.cl/caso-mapocho'
        item = {'title': 'Caso Mapocho', 'seenAt': '2026-12-22T00:00:00+00:00', 'baseline': True}
        old = {'sources': {'CDE': {'url': url, 'etag': '"unchanged"',
                                   'successAt': '2026-12-22T00:00:00+00:00',
                                   'links': {link: item}}}}
        with (patch.object(editorial, 'SOURCES', {'CDE': url}),
              patch.object(editorial, 'robots') as robots,
              patch.object(editorial, 'public_edition', return_value={'editionDate': '2026-12-22'}),
              patch.object(editorial, 'get') as get):
            robots.return_value.can_fetch.return_value = True
            get.side_effect = HTTPError(url, 304, '', {}, None)
            unchanged = editorial.scan(old)
            self.assertEqual(unchanged['sources']['CDE']['new'], 0)
            self.assertEqual(unchanged['sources']['CDE']['links'], {link: item})
            self.assertEqual(unchanged['status'], 'ok')

            get.side_effect = HTTPError(url, 429, '', {'Retry-After': '3600'}, None)
            limited = editorial.scan(unchanged)
            self.assertEqual(limited['sources']['CDE']['successAt'],
                             unchanged['sources']['CDE']['successAt'])
            self.assertEqual(limited['sources']['CDE']['links'], {link: item})
            get.reset_mock()
            held = editorial.scan(limited)
            get.assert_not_called()
            self.assertEqual(held['sources']['CDE']['status'], 'en espera')
