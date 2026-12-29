"""Pruebas sin red para el lector de fuentes y el paso a la revisión editorial."""
import json
import unittest
from datetime import date
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock, patch
from urllib.error import HTTPError

from deploy.editorial import river_watch as watch
from deploy.editorial.registry import registry


class ReaderTests(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(TemporaryDirectory()))
        self.feed = 'https://dga.mop.gob.cl/feed/'
        self.note = 'https://dga.mop.gob.cl/loa-2026/'

    def test_preliminary_reports_keep_their_own_river(self):
        data = Path(__file__).resolve().parents[1] / 'public/data/dga-2026-12-28.json'
        a, b = json.loads(data.read_bytes())['reports']
        catalog = self.root / 'catalog.json'
        points = [{'site': 'RM-LA', 'url': a['pdf'] + '#page=3'},
                  {'site': 'Maipo en Cabimbao', 'url': b['pdf'] + '#page=1'},
                  {'site': 'Desembocadura del Maipo', 'url': b['pdf'] + '#page=3'}]
        catalog.write_text(json.dumps(dict(reports=[], events=[], studies=[dict(id='dga', points=points)])))
        result = registry(catalog)
        self.assertEqual(result['references'][a['pdf']], ['mapocho'])
        self.assertEqual(result['references'][b['pdf']], ['maipo'])
        self.assertNotIn('mapocho', result['lastSample'])

    def test_dga_mixed_report_and_unknown_station(self):
        path = Path(__file__).resolve().parents[1] / 'public/data/dga-2026-12-29.json'
        reports = {r['report']: r['pdf'] for r in json.loads(path.read_bytes())['reports']}
        points = [{'site': site, 'url': reports[report] + '#page=3'} for report, site in [
            ('432/26', 'MA-06'), ('433/26', 'Puente Lo Gallardo'),
            ('440/26', 'MP-EM'), ('440/26', 'Maipo en Naltahua'),
        ]]
        catalog = self.root / 'catalog.json'
        catalog.write_text(json.dumps(dict(reports=[], events=[], studies=[dict(id='dga', points=points)])))
        references = registry(catalog)['references']
        self.assertNotIn(reports['432/26'], references)
        self.assertEqual(references[reports['433/26']], ['maipo'])
        self.assertEqual(references[reports['440/26']], ['maipo', 'mapocho'])

    def test_homepage_keeps_each_station_and_the_intake_separate(self):
        def batch(day, *stations):
            return dict(day=day, document='doc-' + day, samples=[
                dict(station=station, sample=day + station) for station in stations])

        edition = {
            'path': '/',
            'actualidad': {
                'caso': dict(fecha='2026-12-26', titulo='Caso', fuente='Medio'),
                'medicion': dict(fecha='2026-12-28', titulo='Bocatoma San Enrique',
                                fuente='SISS', href='https://example.org/ignorar'),
            },
            'journeyData': {'batches': [
                batch('2026-12-27', 'SF-AYL', 'RM-LA'),
                batch('2026-12-23', 'YL-ASF', 'SF-AYL', 'otro'),
            ]},
        }
        ed = Mock()
        ed.get.return_value = ('<script id="initial" type="application/json">'
                               + json.dumps(edition) + '</script>', {})
        actual = watch.check_home(ed)
        ed.get.assert_called_once_with(ed.listing_opener.return_value, watch.HOME, 2 * watch.MB)
        self.assertEqual(actual['estado'], 'ok')
        self.assertEqual(actual['caso']['fecha'], '2026-12-26')
        self.assertEqual(actual['medicion']['fecha'], '2026-12-28')
        self.assertNotIn('href', actual['medicion'])
        stations = actual['estaciones']
        self.assertEqual(stations['RM-LA']['fecha'], '2026-12-27')
        self.assertEqual(stations['SF-AYL']['documento'], 'doc-2026-12-27')
        self.assertEqual(stations['YL-ASF']['fecha'], '2026-12-23')
        self.assertNotEqual(stations['SF-AYL']['parada'], stations['YL-ASF']['parada'])
        self.assertNotIn('otro', stations)
        self.assertEqual(actual['faltantes'], ['SF-PMS', 'SF-VTO'])
        ed.get.return_value = ('<html>sin edición</html>', {})
        self.assertEqual(watch.check_home(ed)['estado'], 'pendiente')
        ed.get.side_effect = TimeoutError()
        self.assertNotIn('estaciones', watch.check_home(ed))

    def test_sources_cover_the_tour_and_leave_the_portal_out_of_originals(self):
        root = Path(__file__).resolve().parents[1]
        cameras = json.loads((root / 'src/recorrido/encuadres.json').read_bytes())
        index = registry()
        data = dict(turn=[], updates=[], failed=[], queued=0, inicio={'estado': 'pendiente'})
        context = watch.context(data, index, {})
        documents = context['fuentesDelRecorrido']
        self.assertEqual({name for names in documents.values() for name in names}, set(cameras))
        self.assertTrue(all(index['references'][url] == ['mapocho'] for url in documents))
        self.assertNotIn(watch.HOME, index['references'])
        self.assertEqual(context['inicio'], data['inicio'])
        self.assertEqual(watch.rivers('Conducción desde la quebrada La Disputada'), ['mapocho'])
        self.assertEqual(watch.rivers('Muestra en Paso Marchant'), ['mapocho'])

    def test_registry_contains_only_reviewed_river_ids(self):
        index = registry()
        self.assertEqual(set(index['rivers']), set(watch.RULES))
        for domain in ('ecommerce.inn.cl', 'radiojgm.uchile.cl'):
            self.assertTrue(any(domain in url and set(ids) == set(index['rivers'])
                                for url, ids in index['references'].items()))
        for url, ids in index['references'].items():
            self.assertTrue(watch.known_url(url), url)
            self.assertTrue(set(ids) <= set(index['rivers']) and ids)
        self.assertEqual(set(index['lastSample']), set(index['rivers']) - {'mapocho'})
        self.assertEqual(watch.rivers('RÍO BLANCO, en la cuenca del Aconcagua'), ['aconcagua','blanco'])
        self.assertEqual(watch.rivers('Río Loa. Mediciones de La Liguana.'), ['loa'])
        self.assertEqual(watch.rivers('El río La Ligua y el estero San Francisco'), ['la-ligua','mapocho'])

    def test_pending_snifa_documents_keep_their_river_and_require_a_download(self):
        # La misma resolución del Damas figura bajo dos direcciones en el índice.
        index = registry()['references']
        for key, river in (('20601048110', 'damas'), ('20601056150', 'damas'),
                           ('20701007326', 'choapa'), ('20601089188', 'choapa')):
            url = 'https://snifa.sma.gob.cl/General/Descargar/' + key
            self.assertEqual(watch.CONFIG['pending'][url], [river])
            self.assertEqual(index[url], [river])
            with self.assertRaises(ValueError):
                watch.validate(b'<html><title>SNIFA</title>' + b' ' * 600, 'documento', url)

    def test_feed_filters_origins_and_rejects_unexpected_data(self):
        links = [self.note, 'https://outside.example/dga', 'https://user@dga.mop.gob.cl/p',
                 'http://dga.mop.gob.cl/o', 'https://dga.mop.gob.cl:321/o', 'https://[invalid']
        body = '<rss><channel>' + ''.join(
            f'<item><link>{link}</link><title>El río Loa</title></item>' for link in links
        ) + '</channel></rss>'
        found = watch.feed(self.feed, body.encode())
        self.assertEqual(list(found), [self.note])
        self.assertEqual(found[self.note]['rivers'], ['loa'])
        for raw, kind in [(b'<rss/>','rss'), (b'<!DOCTYPE><rss/>','rss'),
                          (b'[[1,NaN]]','sensor'),(b'%PDF-1.5','pdf'),
                          (b'<html>' + b'error' * 110, 'documento')]:
            with self.assertRaises(ValueError):
                watch.validate(raw,kind,'https://snifa.sma.gob.cl/General/Descargar/1')

    def test_academic_sources_keep_the_document_and_ignore_campaign_tags(self):
        feed = 'https://informatica.usach.cl/feed/'
        self.assertIn(feed, watch.CONFIG['feeds'])
        self.assertIn('https://www.cr2.cl/feed/', watch.CONFIG['feeds'])
        self.assertIn('https://observatoriosalud.udp.cl/', watch.CONFIG['listings'].values())
        url = 'https://informatica.usach.cl/estudio/?id=21%2F1'
        data = f'<rss><channel><item><link>{url}&amp;utm_source=rss</link><title>Río Mapocho</title></item></channel></rss>'
        self.assertEqual(list(watch.feed(feed, data.encode())), [url])
        refs = registry()['references']
        self.assertEqual(refs['https://miguelcarcamov.github.io/mapocho_sim/'], ['mapocho'])

    def test_archive_keeps_previous_copy_and_distinguishes_a_correction(self):
        feed, note = self.feed, self.note
        sensor = 'https://example.org/sensor'
        rows = {
            feed: f'<rss><channel><item><title>Río Loa</title><link>{note}</link></item></channel></rss>'.encode(),
            note: b'<html><title>Loa</title>' + b' public ' * 120 + b'</html>',
            sensor: b'[[10,4.25]]',
        }
        def factory(ed, host, holds, until):
            def read(url, limit, old=None):
                data = rows[url]
                if isinstance(data, Exception):
                    raise data
                return data, {'ETag':'medicion'}
            return read
        registry = {'references': {sensor: ['estrecho']}, 'rivers': ['mapocho', 'loa', 'estrecho']}
        config = dict(feeds=[feed], monitors={sensor:'sensor'}, pending={}, followup={})
        def check(old):
            with patch.object(watch,'CONFIG',config):
                return watch.monitor(None, self.root, {}, registry, old, factory=factory)
        a = check({})
        self.assertEqual(a['ok'],3)
        self.assertIn(note,a['checked'])
        self.assertTrue(a['updates'][0]['baseline'])
        rows[feed] = HTTPError(feed,304,'sin cambios',{},BytesIO())
        rows[sensor] = TimeoutError()
        b = check(a)
        self.assertEqual(b['checked'], [feed])
        self.assertEqual(b['checks'][sensor]['sha256'],a['checks'][sensor]['sha256'])
        self.assertEqual(b['failed'],[sensor])
        self.assertFalse(b['updates'])
        rows[sensor] = b'[[10,4.27]]'
        c = check(b)
        self.assertNotEqual(c['checks'][sensor]['sha256'],a['checks'][sensor]['sha256'])
        self.assertEqual(c['updates'][0]['url'],sensor)
        self.assertNotIn(note,c['checked'])
        self.assertEqual(len(list((self.root/'originales').glob('*.capture'))),4)

    def test_public_lab_reports_never_follow_an_external_path(self):
        report = {'archivo':'api/informes/Informe de ensayo 25-26.pdf', 'id':'25-26',
                  'fechaEmision':'11-09-2026','estaciones':[{'fecha':'10-09-2026','nombre':'Río Maipo'}]}
        read = lambda: watch.reports(json.dumps({'informes':[report]}))
        self.assertEqual(next(iter(read().values()))['sampled'],'2026-09-10')
        for value in ('https://example.org/not.pdf', 'api/informes/../other.pdf','api/informes/input.pdf?more'):
            report['archivo'] = value
            with self.assertRaises(ValueError):
                read()

    def test_unfinished_links_survive_feed_rotation_and_transient_failures(self):
        urls = [self.note + str(i) for i in range(47)]
        items = ''.join(f'<item><title>Río Loa</title><link>{url}</link></item>' for url in urls)
        feed = f'<rss><channel>{items}</channel></rss>'.encode()
        article = b'<html><title>Loa</title>' + b' datos ' * 115 + b'</html>'
        unreachable = set()
        config = dict(feeds=[self.feed], monitors={}, pending={}, followup={})
        index = dict(references={}, rivers=['mapocho','loa'])

        def factory(*args):
            def read(url, limit, old=None):
                if url in unreachable:
                    raise TimeoutError()
                if url == self.feed:
                    return feed, {}
                self.assertIn(url, urls)
                return article, {}
            return read

        def cycle(state):
            with patch.object(watch, 'CONFIG', config):
                return watch.monitor(None, self.root, {}, index, json.loads(json.dumps(state)), factory=factory)

        first = cycle({})
        self.assertEqual(first['queued'], 3)
        waiting = set(first['backlog'])
        self.assertEqual(waiting, set(urls) - set(first['checked']))
        feed = b'<rss><channel><item><title>Sin novedades</title></item></channel></rss>'
        unreachable.add(sorted(waiting)[0])
        first['backlog']['https://otro.example/dato'] = ['html', ['loa']]
        second = cycle(first)
        self.assertEqual(set(second['checked']), {self.feed} | (waiting - unreachable))
        self.assertEqual(set(second['backlog']), unreachable)
        self.assertFalse(second['updates'])
        unreachable.clear()
        third = cycle(second)
        self.assertFalse(third['backlog'])
        self.assertEqual(third['total'], 2)
        self.assertEqual(cycle(third)['checked'], [self.feed])

    def test_migrate_last_edition_without_reopening_archived_pages(self):
        from types import SimpleNamespace
        listing = 'https://dga.mop.gob.cl/noticias/'
        link = listing + 'rio-loa/'
        state = {'sources':{'DGA': {'status':'ok','url':listing, 'listed':[link],
                                    'links':{link:{'title':'Nueva campaña del río Loa'}}}}}
        (self.root / 'estado.json').write_text(json.dumps(state))
        old = {'checks':{self.feed:{'links':{self.note:{'rivers':['loa']},
                                            self.note+'otra':{'rivers':['loa']}}},
                         self.note+'otra':{'status':'ok'}}}
        ed = SimpleNamespace(SOURCES={'DGA':listing})
        tasks = watch.backlog(ed, old, self.root, {}, {})
        self.assertEqual(tasks, {link:('html',['loa']),self.note:('html',['loa'])})
        self.assertEqual(watch.backlog(ed, {**old, 'backlog':{}}, self.root, {}, {}), {})

    def test_listing_with_direct_attachments(self):
        pdf, jpeg = self.note + 'ficha.pdf', self.note + 'visita.jpg'
        self.assertEqual(watch.validate(b'%PDF-1.4 ejemplo %%EOF', 'html', pdf), ('pdf', {}))
        self.assertEqual(watch.validate(b'\xff\xd8\xff foto \xff\xd9', 'html', jpeg), ('jpeg', {}))
        for url in [pdf, jpeg]:
            with self.assertRaises(ValueError):
                watch.validate(b'<html><title>No disponible</title>' + b' ' * 600, 'html', url)

    def test_ssa_matches_id_and_checks_length_in_bytes_or_rounded_kib(self):
        row = dict(InternalFileName='ejemplo',FileName='informe.pdf',DocumentoId=123,ContentLength=2049)
        raw = b'%PDF-' + b'x'*2039 + b'%%EOF'
        def read(url, limit):
            if 'GetDocumento' in url:
                return json.dumps({'data':row}).encode(),{}
            return raw,{'Content-Length':str(len(raw))}
        for size in [2049,2]:
            row['ContentLength'] = size
            self.assertEqual(watch.ssa_attachment('123',read)[0],raw)
        for invalid in [dict(ContentLength=3),dict(DocumentoId=456),dict(InternalFileName='../file')]:
            before = dict(row)
            row.update(invalid)
            with self.assertRaises(ValueError):
                watch.ssa_attachment('123',read)
            row.update(before)

    def test_regional_stories_wait_for_support_on_main_and_measurements_stay_private(self):
        story = dict(river='loa', headline='Río Loa', evidence='Página 3', category='Oficial',
                     summary='La DGA revisó el área.', url=self.note, published='2026-01-02', source='DGA')
        history = [dict(story,date='2026-01-01'),dict(story,date='2099-01-01')]
        number = dict(river='loa',result='<0,007',station='Quillagua')
        for enabled in [False,True]:
            repo = {'main':'a'*40,'regional':{'enabled':enabled,'news':[]}}
            result = {'proposals':[story,dict(story,river='mapocho')], 'pending':'Cotejar'}
            saved = watch.review(self.root, result, history, [number], repo, {'checked':[self.note]},
                                 set(),date(2026,12,25),str)
            self.assertEqual(result['proposals'],[story] if enabled else [])
            self.assertEqual(saved['newsForReview'], result['proposals'])
            self.assertEqual(saved['copiesToCheck'], [self.note])
            self.assertEqual(saved['copies'], {})
            self.assertEqual(saved['measurements'],[number])
            self.assertEqual(saved['history'],[history[0]])
            self.assertIn(dict(story,river='mapocho'),saved['privateNews'])
            self.assertNotIn('measurements',result)
        self.assertEqual(len(list((self.root/'originales').glob('*.review'))),2)

    def test_proposal_keeps_copy_identity_and_missing_evidence(self):
        story = dict(river='loa', headline='Río Loa', evidence='Tabla 3', category='Oficial',
                     summary='La DGA revisó el área.', url=self.note, published='2026-01-02', source='DGA')
        pending = dict(story, url='https://example.org/otro-loa')
        repo = {'main':'a'*40,'regional':{'enabled':True,'news':[]}}
        result = {'proposals':[story,pending], 'pending':'Verificar originales'}
        data = {'checks':{self.note:{'sha256':'b'*64,'successAt':'2026-11-13T12:00:00Z'}}}
        with patch.object(watch,'PublicReader',side_effect=AssertionError('sin red')):
            saved = watch.review(self.root, result, [], [], repo, data,
                                 set(),date(2026,12,25),str)
        self.assertEqual(saved['copiesToCheck'],[pending['url']])
        self.assertEqual(saved['copies'],{self.note:'b'*64})
        self.assertEqual(saved['newsForReview'],[story,pending])
        packet = next((self.root/'originales').glob('*.review'))
        self.assertEqual(json.loads(packet.read_bytes())['content'],saved)
