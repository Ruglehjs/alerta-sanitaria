"""Prepara una copia animada de San-Francisco.blend. Véase vuelo.md.

La cámara se hornea a 24 fps y los materiales usan nodos nativos. Para
reproducir la copia no se necesita este archivo ni la ejecución de scripts.
"""

import argparse
import json
import sys
from hashlib import sha256
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

CAMERA = 'Vuelo continuo'
WATER = 'Agua · cauce'
MARKED = 'La Disputada · señal junto al muro'
CHANNEL = 'Descarga informada · plano de diciembre'
TUNNEL = 'Conexión entre ventanas · referencia sin dirección'
HALF_WIDTH = {'main': 0.011, 'tributary': 0.007, 'disputada': 0.005, 'conduccion': 0.003, 'tunnel': 0.0045}
OUTPUT = 'San-Francisco-vuelo.blend'


class Surface:
    """Usa los nodos exactos de la malla guardada, en kilómetros."""

    def __init__(self, data):
        obj = bpy.data.objects['Valle del San Francisco y alto Mapocho']
        nx, ny = data['width'], data['height']
        if len(obj.data.vertices) != nx * ny:
            raise ValueError('El tamaño del relieve del máster cambió')
        coords = np.empty((ny, nx, 3), dtype=np.float32)
        obj.data.vertices.foreach_get('co', coords.ravel())
        self.z = coords[:, :, 2].copy()
        self.size = np.array(data['size'])
        self.wall = np.asarray(data['signal'])
        if not np.allclose(coords[0, -1, :2], self.size, atol=1e-5):
            raise ValueError('Los límites del vuelo difieren de los del máster')

    def height(self, xy, *, overlay=False):
        ny, nx = self.z.shape
        u, v = np.moveaxis(xy / self.size, -1, 0)
        if np.any((u < 0) | (u > 1) | (v < 0) | (v > 1)):
            raise ValueError('El vuelo sale del modelo de superficie')
        x, y = u * (nx - 1), (1 - v) * (ny - 1)
        i, j = np.minimum(x.astype(int), nx - 2), np.minimum(y.astype(int), ny - 2)
        a, b = x - i, y - j
        north = (1 - a) * self.z[j, i] + a * self.z[j, i + 1]
        south = (1 - a) * self.z[j + 1, i] + a * self.z[j + 1, i + 1]
        z = north * (1 - b) + south * b
        if overlay:
            # La malla usa caras de cuatro vértices. Una interpolación bilineal
            # sola puede quedar por debajo de la diagonal que elija el render.
            twist = self.z[j, i] + self.z[j + 1, i + 1] - self.z[j + 1, i] - self.z[j, i + 1]
            z += np.maximum(twist * np.minimum(a, b), twist * np.maximum(a + b - 1, 0)) - a * b * twist
        return z

    def point(self, xy):
        return np.concatenate([xy, self.height(np.asarray(xy))[..., None]], axis=-1)


def poses(data):
    terrain = Surface(data)
    flight = data['flight']
    target = terrain.point(np.array([f['center'] for f in flight]))
    lift = np.array([f['lift'] for f in flight])
    target[:, 2] += lift
    samples = np.asarray(data['altitudes'])
    altitudes = np.column_stack((samples[:, 0], terrain.height(samples[:, 1:3]) + samples[:, 3]))
    front = np.array([f['front'] for f in flight])
    eye = target - np.array([f['distance'] for f in flight])[:, None] * front
    clearance = eye[:, 2] - terrain.height(eye[:, :2])
    if clearance.min() < 0.03:
        raise ValueError('La cámara se acerca demasiado al terreno')
    # Revisar ambas diagonales de las caras hasta el 99,5 % de la distancia
    # al objetivo. Refinar el muestreo en la aproximación a las laderas.
    steps = np.r_[np.linspace(0.005, 0.9, 180), np.linspace(0.901, 0.995, 189)]
    rays = eye[:, None, :] + (target - eye)[:, None, :] * steps[None, :, None]
    line = np.min(rays[:, :, 2] - terrain.height(rays[:, :, :2], overlay=True), axis=1)
    if line.min() <= 0:
        raise ValueError(f'El relieve tapa el objetivo en el cuadro {line.argmin() + 1}')
    rotations = []
    for frame in flight:
        axes = Matrix((frame['right'], frame['up'], -Vector(frame['front'])))
        q = axes.transposed().to_quaternion()
        if rotations and rotations[-1].dot(q) < 0:
            q.negate()
        rotations.append(q)
    unit = np.asarray(rotations, dtype=np.float64)
    unit /= np.linalg.norm(unit, axis=1)[:, None]
    turns = 2 * np.degrees(np.arccos(np.clip(np.sum(unit[1:] * unit[:-1], axis=1), -1, 1)))
    if turns.max() > 1:
        raise ValueError('Giro de más de un grado entre dos fotogramas')
    audit = {
        'minClearanceMetres': float(clearance.min() * 1000),
        'closestFrame': int(clearance.argmin() + 1),
        'maxRotationDegreesPerFrame': float(turns.max()),
        'maxRotationFrame': int(turns.argmax() + 2),
        'maxLiftMetres': float(lift.max() * 1000),
        'intermediateAltitudeKeys': len(altitudes),
        'minSightlineMetres': float(line.min() * 1000),
        'sightlineAt852Metres': float(line[851] * 1000),
        'terrainInSightline': {str(i + 1): round(float(line[i] * 1000), 3) for i in np.flatnonzero(line < 0)},
    }
    return eye, rotations, terrain.point(data['signal']), altitudes, audit


def linear(block):
    for curve in block.animation_data.action.fcurves:
        for key in curve.keyframe_points:
            key.interpolation = 'LINEAR'


def fly(scene, data, eye, rotations, altitudes):
    if {obj.name for obj in scene.objects if obj.type == 'CAMERA'} != {s['id'] for s in data['route']}:
        raise ValueError('El punto de partida debe ser el máster de 12 cámaras')
    scene.timeline_markers.clear()
    for stop in data['route']:
        # Marcas de navegación sin cámara asignada. No interrumpen el vuelo.
        scene.timeline_markers.new(stop['id'], frame=stop['focus'])
    optics = bpy.data.cameras.new(CAMERA)
    optics.sensor_fit = 'VERTICAL'
    optics.sensor_height = 24
    optics.lens = 12 * data['flight'][0]['focal']
    optics.clip_start, optics.clip_end = 0.003, 85
    obj = bpy.data.objects.new(CAMERA, optics)
    scene.collection.objects.link(obj)
    obj.rotation_mode = 'QUATERNION'
    for n, (xyz, rotation) in enumerate(zip(eye, rotations), 1):
        obj.location = xyz
        obj.rotation_quaternion = rotation
        obj.keyframe_insert(data_path='location', frame=n)
        obj.keyframe_insert(data_path='rotation_quaternion', frame=n)
    for n, z in altitudes:
        obj.location.z = z
        obj.keyframe_insert(data_path='location', index=2, frame=n)
    linear(obj)
    obj.animation_data.action.name = 'Vuelo · ruta del visor a 24 fps'
    obj['origen'] = data['source']
    obj['sha256_ruta'] = data['bundleSHA256']
    scene.camera = obj
    scene.frame_start, scene.frame_end = 1, len(eye)
    scene.render.fps, scene.render.fps_base = data['fps'], 1
    scene.sync_mode = 'FRAME_DROP'
    scene.render.filepath = '//fotogramas/vuelo-'
    scene.frame_set(1)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type != 'VIEW_3D':
                continue
            space = area.spaces.active
            space.clip_start, space.clip_end = 0.003, 100
            space.region_3d.view_perspective = 'CAMERA'
            space.overlay.show_overlays = False
            space.shading.type = 'MATERIAL'
            space.shading.use_scene_lights = True
            space.shading.use_scene_world = True


def obstacles(scene):
    """Superficies que podrían tapar las líneas al mirar desde arriba."""
    vertices, triangles = [], []
    for obj in scene.objects:
        if obj.type != 'MESH':
            continue
        group = obj.name.rsplit(' ', 1)[0]
        if group not in ('caminos', 'muro', 'piscinas', 'trampa-piedras', 'perez-caldera', 'embalse'):
            continue
        offset = len(vertices)
        vertices.extend(obj.matrix_world @ v.co for v in obj.data.vertices)
        triangles.extend(tuple(offset + i for i in face.vertices) for face in obj.data.polygons)
    return BVHTree.FromPolygons(vertices, triangles, all_triangles=True)


def overlay_height(terrain, tree, xy, distance, role):
    """Realce cartográfico local sobre el DEM y las obras, en kilómetros."""
    offset = {'conduccion': 0.0029, 'disputada': 0.0024}.get(role, 0.0021)
    z = terrain.height(xy, overlay=True) + offset
    down = Vector((0, 0, -1))
    lift = np.zeros(len(z))
    for i, section in enumerate(xy):
        for j, (x, y) in enumerate(section):
            top = tree.ray_cast((x, y, 10.0), down, 11.0)[0]
            if top is not None:
                lift[i] = max(lift[i], top.z + 0.00065 - z[i, j])
    # Extender un perfil a cada lado del borde para salvar los muros
    # verticales. Suavizar la llegada y la salida de la obra en ambos sentidos.
    padded = np.pad(lift, 1, mode='edge')
    lift = np.maximum.reduce([padded[:-2], lift, padded[2:]])
    slope = 0.55 * distance
    lift = np.maximum(
        np.maximum.accumulate(lift + slope) - slope, np.maximum.accumulate((lift - slope)[::-1])[::-1] + slope
    )
    return z + lift[:, None], float(lift.max() * 1000)


def ribbon(line, terrain, tree):
    role, path = line['role'], np.asarray(line['points'])
    half = HALF_WIDTH[role]
    lengths = np.linalg.norm(np.diff(path, axis=0), axis=1)
    s = np.r_[0.0, np.cumsum(lengths)]
    # La Disputada y Dolores requieren más detalle junto a las obras.
    close = np.min(np.linalg.norm(path - terrain.wall, axis=1)) < 2.0
    step, count = (0.001, 9) if close else (0.004, 5)
    subdivisions = np.maximum(1, np.ceil(lengths / step).astype(int))
    distance = np.interp(np.arange(1 + subdivisions.sum()), np.r_[0, np.cumsum(subdivisions)], s)
    lanes = np.linspace(-1, 1, count)
    stations = distance[:, None]
    if role == 'conduccion':
        # Remate inscrito en el último radio. La punta coincide con el último
        # punto del plano y ningún vértice prolonga su eje hasta la confluencia.
        distance = distance[(distance < s[-1] - half - 0.0001)]
        edge = s[-1] - half * (1 - np.sqrt(1 - lanes**2))
        stations = np.vstack([np.tile(distance[:, None], (1, count)), edge])
        distance = np.r_[distance, s[-1]]

    def along(d):
        return np.stack([np.interp(d, s, axis) for axis in path.T], axis=-1)

    tangent = along(stations + half) - along(stations - half)
    tangent /= np.linalg.norm(tangent, axis=-1, keepdims=True)
    normal = np.stack([-tangent[..., 1], tangent[..., 0]], axis=-1)
    xy = along(stations) + half * lanes[None, :, None] * normal
    z, lift = overlay_height(terrain, tree, xy, distance, role)
    vertices = np.column_stack([xy.reshape(-1, 2), z.ravel()])
    if not np.isfinite(vertices).all():
        raise ValueError('Perfil de cauce inválido en ' + line['name'])
    k = np.arange(len(vertices)).reshape(-1, count)[:-1, :-1]
    if role == 'tunnel':
        # Guiones estáticos, con medio guion en cada ventana del túnel.
        period = s[-1] / max(3, round(s[-1] / 0.105))
        k = k[np.cos(np.pi * (distance[1:] + distance[:-1]) / period) > -0.16]
    k = k.ravel()
    faces = np.stack([k, k + count, k + count + 1, k + 1], axis=1)
    mesh = bpy.data.meshes.new(line['course'] + ' · ' + role)
    mesh.from_pydata(vertices.tolist(), [], faces.tolist())
    mesh['perfil'] = count
    if role != 'tunnel':
        layer = mesh.uv_layers.new(name='Distancia sobre el eje')
        uv = np.empty((*xy.shape[:2], 2), dtype='f4')
        uv[:, :, 0] = stations / (0.059 if role in ('disputada', 'conduccion') else 0.21)
        uv[:, :, 1] = (lanes + 1) / 2
        indices = np.empty(len(mesh.loops), dtype='i4')
        mesh.loops.foreach_get('vertex_index', indices)
        layer.data.foreach_set('uv', uv.reshape(-1, 2)[indices].ravel())
    return mesh, lift


def rivers(scene, data):
    """Sustituye sólo las cintas en memoria, antes de guardar la copia."""
    terrain, tree = Surface(data), obstacles(scene)
    (folder,) = [c for c in scene.collection.children if c.name.startswith('04 · Cauces')]
    for obj in list(folder.objects):
        mesh = obj.data
        bpy.data.objects.remove(obj, do_unlink=True)
        if not mesh.users:
            bpy.data.meshes.remove(mesh)
    folder['sha256_red'] = data['networkSHA256']
    tunnel = bpy.data.materials.new(TUNNEL)
    tunnel.diffuse_color = (0.22, 0.66, 0.91, 1.0)
    tunnel.use_nodes = True
    shader = next(n for n in tunnel.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    for key in ('Base Color', 'Emission Color'):
        shader.inputs[key].default_value = tunnel.diffuse_color
    shader.inputs['Emission Strength'].default_value = 0.55
    stop = next(s for s in data['route'] if s['id'] == 'neutralizacion')
    for i, line in enumerate(data['courses']):
        role = line['role']
        mesh, lift = ribbon(line, terrain, tree)
        material = {'conduccion': CHANNEL, 'tunnel': TUNNEL}.get(role, WATER)
        mesh.materials.append(bpy.data.materials[material])
        obj = bpy.data.objects.new(TUNNEL if role == 'tunnel' else line['name'], mesh)
        folder.objects.link(obj)
        obj.visible_shadow = False
        obj['tramo'], obj['role'], obj['realce_maximo_m'] = i, role, lift
        obj['origen'] = '© colaboradores de OpenStreetMap · ODbL 1.0'
        if role in ('disputada', 'conduccion'):
            obj['origen'] = 'Plano de la empresa, anexos SMA 2 y 3'
        if role == 'tunnel':
            obj['origen'] = 'Planilla 3.3, PuntosMonitoreo, filas 14 y 17. Recorrido interior desconocido.'
        if role == 'conduccion':
            for key in ('hide_render', 'hide_viewport'):
                for when, hidden in [(1, True), (stop['start'], False), (stop['end'] + 1, True)]:
                    setattr(obj, key, hidden)
                    obj.keyframe_insert(data_path=key, frame=when)


def wall_signal(data, eye, signal):
    """Señal en pantalla sólo sobre La Disputada, sin radio físico en el valle."""
    (obj,) = [o for o in bpy.context.scene.objects if o.get('role') == 'disputada']
    mat = obj.active_material.copy()
    mat.name = MARKED
    obj.active_material = mat
    tree = mat.node_tree
    links = tree.links
    shader = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED')
    blue = next(n for n in tree.nodes if n.type == 'VALTORGB')

    def add(kind, label, x, y):
        node = tree.nodes.new(kind)
        node.name = node.label = label
        node.location = (x, y)
        return node

    # El color se combina antes de los reflejos para no interrumpir el pulso.
    red = add('ShaderNodeValToRGB', 'Orilla roja', -700, -275)
    uv = add('ShaderNodeTexCoord', 'Pantalla', -1790, -620)
    pixels = add('ShaderNodeVectorMath', 'Escala de referencia', -1590, -620)
    pixels.operation = 'MULTIPLY'
    pixels.inputs[1].default_value = (*data['reference'], 0)
    links.new(uv.outputs['Window'], pixels.inputs[0])
    distance = add('ShaderNodeVectorMath', 'Distancia al muro', -1390, -620)
    distance.operation = 'DISTANCE'
    links.new(pixels.outputs[0], distance.inputs[0])
    feather = add('ShaderNodeMapRange', 'Borde en píxeles', -1170, -620)
    feather.interpolation_type = 'SMOOTHSTEP'
    for i, value in enumerate((32, 62, 1, 0), 1):
        feather.inputs[i].default_value = value
    links.new(distance.outputs['Value'], feather.inputs[0])
    toggle = add('ShaderNodeMath', 'Marca temporal', -955, -620)
    toggle.operation = 'MULTIPLY'
    links.new(feather.outputs[0], toggle.inputs[0])
    stop = next(s for s in data['route'] if s['id'] == 'muro')
    start, end = stop['start'], stop['end']
    width, height = data['reference']
    for n in range(start, end + 1):
        frame = data['flight'][n - 1]
        delta = signal - eye[n - 1]
        projection = 0.5 * height * frame['focal'] / np.dot(delta, frame['front'])
        x = 0.5 * width + projection * np.dot(delta, frame['right'])
        y = 0.5 * height + projection * np.dot(delta, frame['up'])
        distance.inputs[1].default_value = (x, y, 0)
        distance.inputs[1].keyframe_insert(data_path='default_value', frame=n)
    for n, value in ((start - 1, 0), (start + 5, 1), (end - 5, 1), (end + 1, 0)):
        toggle.inputs[1].default_value = value
        toggle.inputs[1].keyframe_insert(data_path='default_value', frame=n)
    linear(tree)
    mix = add('ShaderNodeMixRGB', 'Señal del primer rebalse', -340, 55)
    links.new(toggle.outputs[0], mix.inputs[0])
    links.new(blue.outputs[0], mix.inputs[1])
    links.new(red.outputs[0], mix.inputs[2])
    for key in ('Base Color', 'Emission Color'):
        links.new(mix.outputs['Color'], shader.inputs[key])
    obj['alcance'] = 'La señal roja señala el primer rebalse. No delimita una superficie afectada.'


class Shading:
    """Construye nodos nativos que siguen editables sin este script."""

    def __init__(self, tree):
        self.tree = tree

    def find(self, kind):
        return next(n for n in self.tree.nodes if n.type == kind)

    def node(self, kind, name, pos):
        result = self.tree.nodes.new('ShaderNode' + kind)
        result.name = result.label = name
        result.location = pos
        return result

    def attach(self, out, slot):
        if isinstance(out, bpy.types.NodeSocket):
            self.tree.links.new(out, slot)
        else:
            slot.default_value = out

    def math(self, op, name, a, b, pos):
        node = self.node('Math', name, pos)
        node.operation = op
        self.attach(a, node.inputs[0])
        self.attach(b, node.inputs[1])
        return node.outputs[0]

    def mix(self, name, factor, a, b, pos, mode='MIX'):
        node = self.node('MixRGB', name, pos)
        node.blend_type = mode
        for i, value in enumerate((factor, a, b)):
            self.attach(value, node.inputs[i])
        return node.outputs[0]

    def noise(self, name, vector, scale, detail, pos):
        node = self.node('TexNoise', name, pos)
        self.attach(vector, node.inputs[0])
        node.inputs['Scale'].default_value = scale
        node.inputs['Detail'].default_value = detail
        node.inputs['Roughness'].default_value = 0.63
        return node.outputs['Fac']

    def scale(self, name, value, limits, pos):
        node = self.node('MapRange', name, pos)
        self.attach(value, node.inputs[0])
        for i, x in enumerate(limits, 1):
            node.inputs[i].default_value = x
        return node.outputs[0]


def gradient(node, entries):
    ramp = node.color_ramp
    while len(ramp.elements) > 2:
        ramp.elements.remove(ramp.elements[1])
    for i, (p, color) in enumerate(entries):
        item = ramp.elements[0] if i == 0 else ramp.elements[-1] if i == len(entries) - 1 else ramp.elements.new(p)
        item.color = (*color, 1.0)
    return node.outputs[0]


def stone(scene):
    """La textura solo modifica color y normales. Mantiene intacto el DEM."""
    obj = bpy.data.objects['Valle del San Francisco y alto Mapocho']
    tree = obj.active_material.node_tree
    mat = Shading(tree)
    photo = mat.find('TEX_IMAGE')
    shader = mat.find('BSDF_PRINCIPLED')
    geom = mat.find('NEW_GEOMETRY')
    contours = mat.find('MAP_RANGE')
    base = mat.find('MIX_RGB')
    photo.interpolation = 'Linear'
    view = mat.node('CameraData', 'Distancia al relieve', (-1810, -530))
    near = mat.scale('Nivel de detalle', view.outputs['View Distance'], (0.78, 2.35, 0.66, 0.015), (-1620, -530))
    axis = mat.node('SeparateXYZ', 'Normal del terreno', (-1830, -870))
    mat.attach(geom.outputs['Normal'], axis.inputs[0])
    slope = mat.scale('Pendiente', axis.outputs['Z'], (0.775, 0.996, 1.0, 0.0), (-1605, -870))
    ground = mat.mix(
        'Ladera y planicie', slope, (0.403, 0.337, 0.235, 1.0), (0.104, 0.161, 0.223, 1.0), (-1375, -700)
    )
    reference = mat.mix('Color por distancia', near, photo.outputs[0], ground, (-1125, -585))
    # Variación a dos escalas, en coordenadas fijas del terreno. El contraste
    # baja con la distancia para conservar la imagen satelital en el valle.
    stripes = mat.node('VectorMath', 'Grano de ladera', (-1840, -1260))
    stripes.operation = 'MULTIPLY'
    mat.attach(geom.outputs['Position'], stripes.inputs[0])
    stripes.inputs[1].default_value = (0.9, 0.72, 3.0)
    grit = mat.noise('Afloramientos', stripes.outputs[0], 50.0, 3.6, (-1600, -1250))
    sand = mat.noise('Grano fino', geom.outputs['Position'], 564.0, 2.25, (-1600, -1710))
    grain = mat.mix('Grano mineral', 0.48, grit, sand, (-1360, -1270))
    relief = mat.scale('Grano a escala', near, (0.02, 0.66, 0.35, 1.0), (-1050, -1570))
    brightness = mat.scale('Contraste mineral', grain, (0.25, 0.75, 0.45, 1.55), (-1145, -1260))
    tinted = mat.mix('Textura del relieve', relief, reference, brightness, (-795, -680), 'MULTIPLY')
    mat.attach(tinted, base.inputs[1])
    isoline = mat.math('MULTIPLY', 'Curvas cada 10 m', near, 0.23, (-1350, -405))
    mat.attach(isoline, contours.inputs['To Min'])
    bump = mat.node('Bump', 'Textura sin desplazamiento', (-780, -1235))
    mat.attach(grain, bump.inputs['Height'])
    mat.attach(relief, bump.inputs['Strength'])
    bump.inputs['Distance'].default_value = 0.00033
    mat.attach(bump.outputs[0], shader.inputs['Normal'])
    scene.view_settings.view_transform = 'Khronos PBR Neutral'
    scene.view_settings.look = 'None'
    scene.view_settings.exposure = -0.1


def current(key):
    """El eje U lleva la fase del pulso. V controla la orilla y el reflejo."""
    surface = bpy.data.materials[key]
    tree = surface.node_tree
    mat = Shading(tree)
    bsdf = mat.find('BSDF_PRINCIPLED')
    base = bsdf.inputs['Base Color'].links[0].from_socket
    output = mat.find('OUTPUT_MATERIAL')
    axis = mat.find('SEPXYZ')
    phase = next(n for n in tree.nodes if n.type == 'MATH' and n.operation == 'ADD').outputs[0]
    v = axis.outputs[1]
    x = mat.math('MULTIPLY', 'Ondas', phase, 2.18, (-1010, 680))
    y = mat.math('MULTIPLY', 'Turbulencia', v, 2.75, (-1010, 470))
    coords = mat.node('CombineXYZ', 'Eje y orilla', (-810, 680))
    mat.attach(x, coords.inputs[0])
    mat.attach(y, coords.inputs[1])
    noise = mat.noise('Agua en movimiento', coords.outputs[0], 1.98, 1.7, (-610, 680))
    variation = mat.scale('Curvatura', noise, (0.25, 0.75, -0.134, 0.134), (-410, 680))
    offset = mat.math('SUBTRACT', 'Eje central', v, 0.5, (-850, 975))
    bias = mat.math('ADD', 'Estela móvil', offset, variation, (-120, 940))
    bank = mat.math('ABSOLUTE', 'Distancia al centro', bias, 0, (80, 920))
    center = mat.scale('Luz central', bank, (0.025, 0.205, 1.0, 0.025), (290, 930))
    warped = mat.math('ADD', 'Crestas curvas', phase, variation, (-100, 550))
    wave = next(n for n in tree.nodes if n.type == 'MATH' and n.operation == 'FRACT')
    wave.location = (105, 560)
    wave.label = 'Fase de la estela'
    mat.attach(warped, wave.inputs[0])
    streak = mat.node('ValToRGB', 'Reflejos longitudinales', (308, 560))
    gradient(
        streak,
        [(0.0, (0.0,) * 3), (0.33, (0.0,) * 3), (0.65, (0.23,) * 3), (0.875, (1.0,) * 3), (1.0, (0.0,) * 3)],
    )
    mat.attach(wave.outputs[0], streak.inputs[0])
    foam = mat.math('MULTIPLY', 'Espuma en el eje', center, streak.outputs[0], (605, 664))
    blue = [
        (0.0, (0.001, 0.013, 0.03)),
        (0.059, (0.001, 0.028, 0.08)),
        (0.088, (0.001, 0.201, 0.405)),
        (0.21, (0.025, 0.542, 0.83)),
        (0.44, (0.006, 0.438, 0.623)),
        (0.68, (0.002, 0.319, 0.555)),
        (0.81, (0.001, 0.236, 0.475)),
        (0.915, (0.001, 0.135, 0.31)),
        (0.94, (0.001, 0.034, 0.09)),
        (1.0, (0.001, 0.014, 0.028)),
    ]
    red = [
        (0.0, (0.09, 0.001, 0.004)),
        (0.063, (0.242, 0.002, 0.015)),
        (0.131, (0.68, 0.003, 0.014)),
        (0.306, (1.1, 0.025, 0.044)),
        (0.51, (1.02, 0.005, 0.025)),
        (0.777, (0.807, 0.004, 0.023)),
        (0.921, (0.50, 0.002, 0.016)),
        (1.0, (0.091, 0.001, 0.007)),
    ]
    for node in list(tree.nodes):
        if node.type == 'VALTORGB' and node != streak:
            is_red = key == CHANNEL or node.name == 'Orilla roja'
            gradient(node, red if is_red else blue)
            mat.attach(v, node.inputs[0])
    shimmer = mat.scale('Corriente secundaria', noise, (0.28, 0.72, 0.65, 1.34), (593, -95))
    motion = mat.mix('Reflejos', 1.0, base, shimmer, (826, 112), 'MULTIPLY')
    color = mat.mix('Brillo de corriente', foam, motion, (1.15, 1.22, 1.22, 1.0), (830, 412))
    # La emisión mantiene el color legible en laderas con sombra.
    ink = mat.node('Emission', 'Señal cartográfica', (1050, 370))
    mat.attach(color, ink.inputs['Color'])
    mat.attach(ink.outputs[0], output.inputs['Surface'])
    output.location = (1290, 370)
    tree.nodes.remove(bsdf)
    surface.cycles.emission_sampling = 'NONE'


def notes(data):
    text = bpy.data.texts.new('Vuelo · uso y límites')
    text.write(
        'San Francisco · 12 paradas en 48 segundos. Reproducir desde el cuadro 1.\n'
        'Use la vista de cámara con materiales o render para ver los pulsos.\n'
        'La cámara activa sigue la ruta de la página sobre la superficie Copernicus.\n'
        'El grano mineral de las laderas es ilustrativo. Conserva las cotas de la superficie.\n'
        'Las otras doce cámaras son referencias editables. Las marcas no cambian la cámara.\n'
        'Azul para los cauces. El rojo indica el sector del primer rebalse en La Disputada '
        'y, en otra parada, la conducción del plano de diciembre. Los anchos, los colores '
        'y el movimiento son ilustrativos. No permiten inferir caudal ni alcance sanitario.\n'
        'Las líneas se realzan sobre las obras para mantenerlas visibles. El trazo discontinuo '
        'une las ventanas del túnel sin afirmar su dirección ni su trazado interior.\n\n'
    )
    for s in data['route']:
        text.write(f'{s["start"]:4}–{s["end"]:4}  {s["label"]} · vista de referencia {s["focus"]}\n')


def verify_rivers(scene, data):
    (folder,) = [c for c in scene.collection.children if c.name.startswith('04 · Cauces')]
    if folder['sha256_red'] != data['networkSHA256'] or len(folder.objects) != len(data['courses']):
        raise ValueError('La red de la copia difiere de la exportada')
    tree, down = obstacles(scene), Vector((0.0, 0.0, -1.0))
    report = []
    for obj in sorted(folder.objects, key=lambda o: o['tramo']):
        line = data['courses'][obj['tramo']]
        role = line['role']
        material = {'conduccion': CHANNEL, 'disputada': MARKED, 'tunnel': TUNNEL}.get(role, WATER)
        if obj['role'] != role or obj.active_material.name != material:
            raise ValueError('Material de cauce inesperado en ' + obj.name)
        mesh = obj.data
        xyz = np.empty((len(mesh.vertices), 3), dtype='f4')
        mesh.vertices.foreach_get('co', xyz.ravel())
        count = mesh['perfil']
        middle = xyz.reshape(-1, count, 3)[:, count // 2]
        if not np.allclose(middle[[0, -1], :2], np.array(line['points'])[[0, -1]], atol=0.00001, rtol=0):
            raise ValueError('Extremos de cauce alterados en ' + obj.name)
        solid = (len(middle) - 1) * (count - 1)
        if role == 'tunnel':
            if len(mesh.polygons) >= solid or obj.active_material.node_tree.animation_data:
                raise ValueError('El túnel debe ser una guía discontinua sin pulso')
        elif len(mesh.polygons) != solid or not mesh.uv_layers:
            raise ValueError('Cinta interrumpida en ' + obj.name)
        # El centro debe seguir visible al cruzar caminos y obstáculos, tanto
        # en los perfiles de la malla como a mitad de cada segmento.
        crossings = []
        for x, y, z in np.vstack([middle, (middle[1:] + middle[:-1]) / 2]):
            hit = tree.ray_cast((x, y, 10.0), down, 11.0)[0]
            if hit is not None:
                crossings.append(float((z - hit.z) * 1000))
        if crossings and min(crossings) < -0.02:
            raise ValueError(f'Cauce oculto por una obra en {obj.name} ({min(crossings):.2f} m)')
        report.append(
            {
                'name': obj.name,
                'role': role,
                'spans': len(middle) - 1,
                'samplesOverWorks': len(crossings),
                'minSeparationM': round(min(crossings), 3) if crossings else None,
                'maxLiftM': round(obj['realce_maximo_m'], 3),
            }
        )
    return report


def audit(scene, data, eye, rotations, altitudes, stats):
    """Comprueba la animación evaluada, incluidos los cortes y materiales."""
    if scene.camera.name != CAMERA or any(m.camera for m in scene.timeline_markers):
        raise ValueError('Hay cortes de cámara durante el viaje')
    if len([o for o in scene.objects if o.type == 'CAMERA']) != 13:
        raise ValueError('Faltan cámaras de referencia')
    if scene.frame_end != len(eye) or scene.render.fps != data['fps']:
        raise ValueError('Cambió la duración')
    paths = [p for p in bpy.utils.blend_paths(absolute=True, packed=False) if p]
    images = [i for i in bpy.data.images if i.source == 'FILE']
    if paths or not images or any(not i.packed_file or min(i.size) == 0 for i in images):
        raise ValueError('Hay texturas externas o sin contenido')
    stats['textures'] = {i.name: sha256(i.packed_file.data).hexdigest() for i in images}
    stats['cameras'] = sorted(o.name for o in scene.objects if o.type == 'CAMERA')
    stats['markers'] = {m.name: m.frame for m in scene.timeline_markers}
    stats['blender'] = bpy.app.version_string
    stats['frames'] = len(eye)
    stats['fps'] = scene.render.fps
    stats['source'] = data['bundleSHA256']
    stats['network'] = data['networkSHA256']
    ground = scene.objects['Valle del San Francisco y alto Mapocho'].active_material.node_tree
    if not ground.nodes.get('Textura sin desplazamiento'):
        raise ValueError('Falta el acabado del relieve')
    stats['viewTransform'] = scene.view_settings.view_transform
    stats['courses'] = verify_rivers(scene, data)
    if scene.camera['sha256_ruta'] != data['bundleSHA256']:
        raise ValueError('La exportación de la ruta no coincide con la escena')
    curve = scene.camera.animation_data.action.fcurves.find('location', index=2)
    if any(abs(curve.evaluate(n) - z) > 0.00001 for n, z in altitudes):
        raise ValueError('La altura de la cámara se desvió entre fotogramas')
    channel = next(o for o in scene.objects if o.active_material and o.active_material.name == CHANNEL)
    trees = [bpy.data.materials[k].node_tree for k in (WATER, CHANNEL, MARKED)]
    for tree in trees:
        if not tree.nodes.get('Reflejos longitudinales') or not tree.nodes.get('Señal cartográfica'):
            raise ValueError('El material de la corriente está incompleto')
    wall = trees[-1].nodes['Marca temporal']
    wall_stop, channel_stop = [
        next(s for s in data['route'] if s['id'] == key) for key in ('muro', 'neutralizacion')
    ]
    location_errors, rotation_errors = [], []
    for n, (xyz, rotation) in enumerate(zip(eye, rotations), 1):
        scene.frame_set(n)
        cam = scene.camera
        if cam.name != CAMERA:
            raise ValueError(f'Corte en el cuadro {n}')
        location_errors.append((cam.location - Vector(xyz)).length)
        rotation_errors.append((cam.rotation_quaternion - rotation).magnitude)
        active = channel_stop['start'] <= n <= channel_stop['end']
        if channel.hide_render == active or channel.hide_viewport == active:
            raise ValueError(f'Conducción fuera de tiempo en {n}')
        if (wall.inputs[1].default_value > 0) != (wall_stop['start'] <= n <= wall_stop['end']):
            raise ValueError(f'Señal del muro fuera de tiempo en {n}')
        for tree in trees:
            (driver,) = tree.animation_data.drivers
            if not driver.driver.is_valid or abs(tree.path_resolve(driver.data_path) + n / 29.0) > 0.00001:
                raise ValueError(f'Pulso interrumpido en {n}')
    stats['maxPositionErrorMetres'] = max(location_errors) * 1000
    stats['maxQuaternionError'] = max(rotation_errors)
    if max(location_errors) > 0.00001 or max(rotation_errors) > 0.00001:
        raise ValueError('La animación se separó del vuelo previsto')
    for stop in data['route']:
        n = stop['focus'] - 1
        ref = scene.objects[stop['id']]
        if (ref.location - Vector(eye[n])).length > 0.00002 or abs(
            ref.rotation_euler.to_quaternion().dot(rotations[n])
        ) < 0.999999:
            raise ValueError('La cámara de referencia cambió en ' + stop['id'])
    scene.frame_set(1)
    bpy.ops.file.report_missing_files()
    print('VUELO', json.dumps(stats, ensure_ascii=True), flush=True)


def render(scene, args, dest):
    """Sólo cambia los ajustes de prueba en memoria, después de guardar."""
    if not args.frames:
        return
    prefs = bpy.context.preferences.addons['cycles'].preferences
    if args.gpu:
        prefs.compute_device_type = 'CUDA'
        prefs.refresh_devices()
        for device in prefs.devices:
            device.use = device.type == 'CUDA'
        scene.cycles.device = 'GPU' if any(d.use for d in prefs.devices) else 'CPU'
    else:
        scene.cycles.device = 'CPU'
    scene.cycles.samples = args.samples
    scene.render.resolution_percentage = args.scale
    for n in args.frames:
        if not scene.frame_start <= n <= scene.frame_end:
            raise ValueError('Cuadro fuera del vuelo')
        scene.frame_set(n)
        scene.render.filepath = str(dest / f'vuelo-{n:04}.png')
        bpy.ops.render.render(write_still=True)


def main(args):
    scene = bpy.context.scene
    data = json.loads(args.route.read_bytes())
    source = Path(bpy.data.filepath).resolve()
    dest = args.route.parent.resolve()
    target = dest / OUTPUT
    eye, rotations, signal, altitudes, stats = poses(data)
    if not args.check:
        if source == target or source.name != 'San-Francisco.blend':
            raise ValueError('Abre el máster San-Francisco.blend como entrada')
        fly(scene, data, eye, rotations, altitudes)
        rivers(scene, data)
        wall_signal(data, eye, signal)
        stone(scene)
        for material in (WATER, CHANNEL, MARKED):
            current(material)
        notes(data)
    audit(scene, data, eye, rotations, altitudes, stats)
    if not args.check:
        bpy.ops.wm.save_as_mainfile(filepath=str(target), compress=True, copy=True)
    stats['file'] = (source if args.check else target).name
    stats['sha256'] = sha256((source if args.check else target).read_bytes()).hexdigest()
    label = 'reapertura' if args.check else 'vuelo'
    (dest / f'control-{label}.json').write_text(json.dumps(stats, indent=2), encoding='utf-8')
    render(scene, args, dest)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('route', type=Path)
    parser.add_argument('--check', action='store_true', help='Validar la copia sin guardarla')
    parser.add_argument('--frames', type=int, nargs='+')
    parser.add_argument('--gpu', action='store_true')
    parser.add_argument('--scale', type=int, default=50)
    parser.add_argument('--samples', type=int, default=5)
    main(parser.parse_args(sys.argv[sys.argv.index('--') + 1 :]))
