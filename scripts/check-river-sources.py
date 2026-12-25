"""Cotejo independiente, sin red, de las filas de la DGA y el sensor del Estrecho."""
import argparse
import csv
import hashlib
import io
import json
from collections import Counter
from datetime import datetime
from decimal import Decimal
from pathlib import Path
from zipfile import ZipFile
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
DIGEST = '00aec5760f871c0dbf9120cfe5e64d08a219bff4d39067f9b9640947cec3c5d8'
NATIONAL = 'https://mapas2.mop.gob.cl/calidad_agua_historico.zip'
PARAMETERS = {
    '8041': 'Arsénico total', '6020': 'pH', '5140': 'Temperatura del agua', '6000': 'Oxígeno disuelto',
    '8145': 'Cobre total', '8203': 'Hierro total', '8383': 'Plomo total', '8103': 'Cadmio total',
    '8303': 'Mercurio total', '8465': 'Zinc total', '8320': 'Molibdeno disuelto',
    '8152': 'Cromo hexavalente disuelto', '6100': 'Boro', '6341': 'Sulfato', '6240': 'Nitrato',
    '7040': 'Demanda química de oxígeno', '7020': 'Demanda bioquímica de oxígeno a 5 días',
    '8281': 'Manganeso total', '8460': 'Zinc disuelto',
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def verify_dga(path, rows):
    with path.open('rb') as raw:
        require(hashlib.file_digest(raw, 'sha256').hexdigest() == DIGEST, 'Cambió la descarga nacional')
    data = [r for r in rows if r['url'] == NATIONAL]
    wanted = {r['fila']: r for r in data}
    require(len(wanted) == len(data) > 0, 'Faltan filas o hay duplicados')
    counts = Counter()
    with ZipFile(path) as z, z.open('calidad_agua_historico.txt') as txt:
        # El número de fila incluye la cabecera. No se reordenan ni descartan líneas.
        for n, raw in enumerate(txt, 1):
            if n not in wanted:
                continue
            r = wanted.pop(n)
            cells = next(csv.reader(io.StringIO(raw.decode('utf-8'))))
            require(len(cells) == 19, n)
            name, code, _, _, _, parameter, key, _, _, _, day, hour, value, operator, unit, *_ = (
                v.strip() for v in cells)
            # La cuenca 054 incluye estaciones de los ríos Blanco y Aconcagua.
            river = 'LIGUA' if r['caso'] == 'la-ligua' else r['caso'].upper()
            require(name.startswith(f'RIO {river} '), f'Cauce incorrecto en la fila {n}: {name}')
            fraction = 'total' if 'total' in parameter.lower() else (
                'disuelta' if 'disuelto' in parameter.lower() else None)
            label = {'unid. ph': 'sin unidad', 'Grad. C': '°C'}.get(unit)
            if unit.lower().startswith('mg/l'):
                label = 'mg/L'
            require(r['muestra'] == 'Estación ' + code and name in r['ubicacion']
                    and f'fila {n}.' in r['ubicacion'] and f'{key} ({parameter}, {unit})' in r['ubicacion']
                    and r['fecha'] == datetime.strptime(day, '%d-%m-%Y').date().isoformat()
                    and r['hora'] == hour and r['original'] == value and r['valor'] == Decimal(value)
                    and r['signo'] == operator and r['unidad'] == label and r['parametro'] == PARAMETERS[key]
                    and r['fraccion'] == fraction and r['publicacion'] is None and r['metodo'] is None,
                    f'Fila {n} inconsistente con {cells!r}')
            counts[r['caso']] += 1
    require(not wanted, 'Fila inexistente')
    return dict(total=n-1, checked=sum(counts.values()), rivers=dict(counts))


def verify_sensor(directory, rows):
    results = {}
    for key, name, unit in [('ph', 'pH', 'sin unidad'), ('conductividad', 'Conductividad eléctrica', 'mS/cm')]:
        original = json.loads((directory / (key + '.json')).read_bytes(), parse_float=Decimal)
        url = f'https://www.barrickchile.com/app_monitoreoaguas/assets/data/archivo_json_{key}.json'
        saved = [r for r in rows if r['caso'] == 'estrecho' and r['url'] == url]
        instants = set()
        for r in saved:
            ms, value = original[r['fila'] - 1]
            local = datetime.fromtimestamp(ms / 1000, ZoneInfo('America/Santiago'))
            require(r['fecha'] == local.date().isoformat() and r['hora'] == local.strftime('%H:%M')
                    and r['valor'] == value == Decimal(r['original']) and r['unidad'] == unit
                    and str(ms) in r['ubicacion'] and r['parametro'] == name and r['signo'] == '='
                    and r['muestra'] == 'Estación NE-3', key)
            instants.add((ms, value))
        require(instants == set(map(tuple, original)) and len(instants) == len(saved) > 0,
                'Revisar repeticiones de la estación NE-3')
        results[key] = len(instants)
    return results


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('directory', type=Path, help='Carpeta con el ZIP nacional, ph.json y conductividad.json')
    folder = cli.parse_args().directory
    samples = json.loads((ROOT / 'src/rios/muestras.json').read_bytes(), parse_float=Decimal)
    print(verify_dga(folder / 'calidad_agua_historico.zip', samples))
    print(verify_sensor(folder, samples))
