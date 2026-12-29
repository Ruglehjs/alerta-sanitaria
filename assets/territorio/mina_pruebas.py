"""Regresión geométrica local. Ejecutar tras mina.py desde la raíz del proyecto.

    python assets/territorio/mina_pruebas.py qa/recorrido

Las tolerancias comparan la malla con sus datos de entrada. No dan una precisión
topográfica a las coordenadas ni validan las alturas de las instalaciones.
"""

from argparse import ArgumentParser
import json
from pathlib import Path
import re

import numpy as np
from shapely import unary_union
from shapely.geometry import LineString, Point, Polygon

from mina import ANNEX, FOOTPRINTS, Ground, PROJECT, annex_rings, footprint

# Controles de posición independientes de la triangulación. UTM WGS84 19S.
# Centroide y área redondeados de las siete huellas del KMZ entregado a la SMA.
CONTROLS = {
    'catodos': (375391.2, 6328729.5, 8141.8),
    'camara': (375673.9, 6328645.5, 86.9),
    'piscina-proceso': (375436.7, 6328328.9, 1534.8),
    'piscina-pls-3': (375846.2, 6328730.1, 7851.2),
    'piscina-pls-2': (375973.9, 6328791.6, 6670.1),
    'muro': (375640.9, 6328580.1, 197.4),
    'trampa-piedras': (375380.2, 6328127.2, 9314.8),
}


# Selección contrastada directamente con el KMZ del Anexo 3. Cada vaso
# excluye el polígono de su propia pasarela. El ID 26 conserva dos partes.
ADDITIONS = {
    'neutralizacion': [26],
    'clarificador': [19, 20],
    'espesador': [17, 18],
    'lechada-de-cal': [27],
    'piscinas': [12, 22, 23],
    'obras-san-francisco': [0, 1, 3, 4, 5, 6, 8, 9, 10, 11, 13, 14, 15, 16, 21, 43, 44, 45],
    'embalse': [38],
    'perez-caldera': [36, 35, 37],
}


def check_annex(group, horizontal, bridges):
    key = group['id']
    expected = ADDITIONS[key]
    if group['refs'] != [f'ID_{i:05}' for i in expected] or 'kmz3' not in group['sources']:
        raise ValueError('Revisar las referencias del Anexo 3 en ' + key)
    outline = unary_union(horizontal)
    if key in ('embalse', 'perez-caldera'):
        for i in expected:
            ring, = annex_rings(i)
            if not outline.buffer(2).covers(ring.exterior):
                raise ValueError(f'Falta parte del perímetro de {i}')
        return

    for i in expected:
        reference = unary_union(annex_rings(i))
        # Se comprueba el contorno de cada sala por separado. Las pasarelas
        # están en contacto con el vaso y tienen su propio material.
        if i in (18, 20):
            surface = unary_union(bridges)
        elif i in (17, 19, 26):
            surface = outline
        else:
            surface = unary_union([face for face in horizontal if reference.covers(face.centroid)])
        if (surface.is_empty or surface.hausdorff_distance(reference) > .3
                or abs(surface.area/reference.area-1) > .022):
            raise ValueError(f'La geometría se desvió de la obra {i} del Anexo 3')
    if key == 'neutralizacion':
        if (outline.geom_type != 'MultiPolygon' or len(outline.geoms) != 2
                or abs(outline.distance(Point(375339, 6328598))-7.45) > .3):
            raise ValueError('El acceso de la SMA se confundió con la huella de la planta')


def check(folder):
    data = json.loads((folder / 'mina' / 'mina.json').read_bytes())
    ground = Ground(folder / 'relieve')
    if data['crs'] != 'EPSG:4326' or data['vertical'] != 'EGM2008':
        raise ValueError('Cambió el sistema de coordenadas de los vértices')
    if data['sources']['kmz']['sha256'] != ANNEX['roadsSHA256'] or data['sources']['kmz3']['sha256'] != ANNEX['sha256']:
        raise ValueError('Fuentes de los KMZ inconsistentes')
    expected = {*CONTROLS, *ADDITIONS, 'confluencia', 'bronces', 'rajo', 'caminos'}
    if {g['id'] for g in data['groups']} != expected or len(data['groups']) != len(expected):
        raise ValueError('Faltan grupos o se duplicaron')
    for group in data['groups']:
        key = group['id']
        if not group['sources'] or not all(data['sources'][s]['license'] for s in group['sources']):
            raise ValueError('Revisar el crédito de ' + key)
        horizontal, bridges = [], []
        for mesh in group['meshes']:
            if not re.fullmatch(r'#[0-9a-f]{6}', mesh['color']):
                raise ValueError('Color sRGB no válido en ' + key)
            vertices = np.asarray(mesh['vertices'], dtype=float).reshape((-1, 3))
            indices = np.asarray(mesh['indices']).reshape((-1, 3))
            if indices.min() < 0 or indices.max() >= len(vertices):
                raise ValueError('Índice fuera de la malla en ' + key)
            if len(set(map(tuple, np.sort(indices, axis=1)))) != len(indices):
                raise ValueError('Triángulos duplicados en ' + key)
            vertices[:, :2] = np.stack(PROJECT(*vertices[:, :2].T), axis=-1)
            if not np.isfinite(vertices).all():
                raise ValueError('Coordenada no válida en ' + key)
            faces = vertices[indices]
            normals = np.cross(faces[:, 1]-faces[:, 0], faces[:, 2]-faces[:, 0])
            if np.any(np.linalg.norm(normals, axis=1) < .0001) or np.any(normals[:, 2] < -.0001):
                raise ValueError('Cara degenerada o invertida en ' + key)
            for face in faces[normals[:, 2] > .0001]:
                x, y, z = face.mean(axis=0)
                if not 0 <= z - ground(x, y) < 65:
                    raise ValueError('Cara superior fuera de la superficie en ' + key)
                target = bridges if mesh['color'] == '#e6bc63' else horizontal
                target.append(Polygon(face[:, :2]))
        if key in ADDITIONS:
            check_annex(group, horizontal, bridges)
        if key == 'caminos':
            roads = unary_union(horizontal).buffer(.5)
            if len(ANNEX['roads']) != 3 or 'kmz' not in group['sources']:
                raise ValueError('Faltan los caminos interiores del Anexo 2')
            for road in ANNEX['roads']:
                line = LineString([PROJECT(*p) for p in road['points']])
                if not roads.covers(line):
                    raise ValueError('El camino se desvió del KMZ en ' + road['name'])
        if key in CONTROLS:
            original = FOOTPRINTS['areas'][key]
            polygon = footprint(original['ring'])
            surface = unary_union(horizontal)
            x, y, area = CONTROLS[key]
            dx, dy = surface.centroid.x-x, surface.centroid.y-y
            if (group['ref'] != original['ref'] or max(abs(dx), abs(dy)) > .3
                    or abs(surface.area/area-1) > .015 or surface.hausdorff_distance(polygon) > .3):
                raise ValueError('La geometría se desvió del KMZ en ' + key)
    total = len(CONTROLS) + sum(map(len, ADDITIONS.values()))
    print(f'{len(expected)} grupos válidos. {total} huellas y tres caminos cotejados.')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    check(parser.parse_args().folder)
