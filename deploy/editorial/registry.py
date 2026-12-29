"""Genera un índice revisable. El servidor nunca sigue enlaces recibidos de la IA o de Git."""
import argparse
import json
import re
from collections import defaultdict
from pathlib import Path
from urllib.parse import urldefrag, urlsplit

ROOT = Path(__file__).resolve().parents[2]
CONFIG = Path(__file__).with_name("sources.json")


def load(path):
    return json.loads(path.read_bytes())


def public(url):
    key = urldefrag(url).url
    link = urlsplit(key)
    if (link.scheme != 'https' or link.username is not None or not link.hostname
            or link.port or len(key) > 1600 or re.search(r'[\x00-\x20]', key)):
        raise ValueError('URL pública inválida')
    return key


def registry(catalog=None):
    rules = load(CONFIG)
    directory = ROOT / 'src/rios'
    articles = load(directory / 'noticias.json')
    cases = load(directory / 'casos.json')
    samples = load(directory / 'muestras.json')
    refs = defaultdict(set)
    last = {}
    rivers = ['mapocho', *(r['id'] for r in cases)]
    # La edición de la NCh 1333 y la ficha de vigencia se consultan en todas las cuencas.
    for url in ('https://radiojgm.uchile.cl/wp-content/uploads/2021/12/NCh1333-1978_Mod-1987.pdf',
                'https://ecommerce.inn.cl/nch13331978-mod.198741267'):
        refs[public(url)].update(rivers)
    for analysis in load(ROOT / 'src/explorer/data/analisis-mapocho.json'):
        refs[public(analysis['url'])].add('mapocho')
        if analysis.get('attachment'):
            refs[public(analysis['attachment'])].add('mapocho')
    for item in [*articles, *samples, *load(directory / 'estaciones.json')]:
        refs[public(item['url'])].add(item['caso'])
    for item in samples:
        key = item['caso']
        last[key] = max(last.get(key, ''), item['fecha'])
    for river in cases:
        for hito in river['hitos']:
            refs[public(hito['url'])].add(river['id'])
    for url in rules['journey']:
        refs[public(url)].add('mapocho')
    for name in ['pending', 'followup']:
        for url, ids in rules[name].items():
            refs[public(url)].update(ids)
    for url, kind in rules['monitors'].items():
        if kind == 'laboratorio':
            refs[public(url)].update(['maipo', 'mapocho'])
        elif kind == 'zip':
            refs[public(url)].add('mapocho')
    if catalog:
        data = load(catalog)
        for row in data['reports']:
            refs[public(row[5])].add(row[6] if len(row) > 6 else 'mapocho')
        for event in data['events']:
            for _, url in event['refs']:
                if url.startswith('https://'):
                    refs[public(url)].add('mapocho')
        for study in data['studies']:
            for point in study['points']:
                if study['id'] == 'sma' and point['site'] == 'RM-LA':
                    last['mapocho'] = max(last.get('mapocho', ''), point['day'])
                if point['url'].startswith('https://'):
                    # Los informes del derrame pueden incluir más de un río.
                    if study['id'] == 'dga' and point['site'] == 'MA-06':
                        # El 432/26 no identifica el cauce. Se sigue en el catálogo DGA.
                        continue
                    maipo = study['id'] in {'maipo', 'cuncumen'} or (
                        study['id'] == 'dga' and point['site'] in {
                            'Maipo en Cabimbao', 'Desembocadura del Maipo',
                            'Maipo en Naltahua', 'Puente Lo Gallardo',
                        })
                    refs[public(point['url'])].add('maipo' if maipo else 'mapocho')
    return {'references': {url: sorted(ids) for url, ids in sorted(refs.items())},
            'lastSample': last, 'rivers': rivers}


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('catalog', type=Path)
    print(json.dumps(registry(args.parse_args().catalog), ensure_ascii=False, indent=2))
