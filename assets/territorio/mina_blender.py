"""Crea un archivo de Blender 4.5 del sector minero y las cámaras de revisión.

    python assets/territorio/mina.py qa/recorrido --blender
    blender -b --factory-startup --python-exit-code 1 --python assets/territorio/mina_blender.py -- qa/recorrido/mina --render todas

El .blend incluye el recorte de Sentinel-2, los créditos, la grilla Copernicus y
las mallas de mina.json. Sólo el encuadre y la iluminación varían entre cámaras.
"""

import argparse
import json
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector
import numpy as np

# Centro de encuadre, ancho en metros, acimut desde el norte y elevación.
CAMERAS = {
    'san-francisco': (-70.33394, -33.17406, 2800, 1110, 186, 49),
    'muro': (-70.33363, -33.17423, 2801, 174, 239, 38),
    'neutralizacion': (-70.33654, -33.17364, 2794, 465, 208, 42),
    'clarificador': (-70.336543, -33.174124, 2774, 228, 194, 54),
    'confluencia': (-70.32625, -33.16754, 3160, 1060, 177, 44),
    'planta': (-70.28698, -33.14735, 3390, 1200, 213, 49),
    'rajo': (-70.28132, -33.14666, 3520, 4660, 188, 58),
    'perez-caldera': (-70.34311, -33.21217, 2540, 3380, 261, 53),
}


def local(lon, lat, z):
    """Plano tangente de la escena, X este, Y norte, Z en metros EGM2008."""
    return ((lon+70.305)*93262.0, (lat+33.17)*110910.0, z)


def linear(channel):
    x = int(channel, 16)/255
    return x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4


def material(name, code, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    color = tuple(linear(code[i:i+2]) for i in (1, 3, 5)) + (1.0,)
    mat.diffuse_color = color
    shader.inputs['Base Color'].default_value = color
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Specular IOR Level'].default_value = .16
    return mat


def contours(mat, rgb):
    """Curvas calculadas con la cota Z de la propia malla, en metros."""
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    point = nodes.new('ShaderNodeNewGeometry')
    point.location = (-1750, -140)
    coordinates = nodes.new('ShaderNodeSeparateXYZ')
    coordinates.location = (-1540, -140)
    links.new(point.outputs['Position'], coordinates.inputs[0])
    altitude = coordinates.outputs['Z']
    step = nodes.new('ShaderNodeValue')
    step.label = 'Intervalo de las curvas (m)'
    step.location = (-1550, -410)
    step.outputs[0].default_value = 10

    def operation(label, a, b, x, y):
        node = nodes.new('ShaderNodeMath')
        node.location = (x, y)
        node.operation = label
        for index, value in enumerate((a, b)):
            if isinstance(value, (float, int)):
                node.inputs[index].default_value = value
            else:
                links.new(value, node.inputs[index])
        return node.outputs[0]

    phase = operation('DIVIDE', altitude, step.outputs[0], -1320, -180)
    distance = operation('PINGPONG', phase, .5, -1110, -180)
    ramp = operation('MULTIPLY', distance, 28, -900, -180)
    alpha = operation('SUBTRACT', 1, ramp, -690, -180)
    alpha.node.use_clamp = True
    weight = operation('MULTIPLY', alpha, .29, -490, -180)
    shade = nodes.new('ShaderNodeMixRGB')
    shade.location = (-280, 150)
    shade.inputs[2].default_value = (.009, .016, .019, 1)
    links.new(weight, shade.inputs[0])
    links.new(rgb, shade.inputs[1])
    return shade.outputs[0], step.outputs[0]


def relief(folder, scene):
    """Grilla nativa, UV de extremo a extremo sobre los nodos de referencia."""
    west, south, east, north = json.loads((folder / 'limites.json').read_text())
    heights = np.load(folder / 'terreno.npy')
    h, w = heights.shape
    xx, yy = np.meshgrid(np.linspace(0, 1, w), np.linspace(1, 0, h))
    lon, lat = west+(east-west)*xx, south+(north-south)*yy
    xyz = np.stack(local(lon, lat, heights), axis=-1).astype('f')
    nw = np.arange(w*h, dtype='i').reshape(h, w)[:-1, :-1]
    corners = np.stack([nw, nw+w, nw+w+1, nw+1], axis=-1).ravel()
    uv = np.stack([xx, yy], axis=-1).astype('f').reshape((-1, 2))[corners]
    mesh = bpy.data.meshes.new('GLO-30')
    mesh.vertices.add(w*h)
    mesh.vertices.foreach_set('co', xyz.ravel())
    mesh.loops.add(len(corners))
    mesh.loops.foreach_set('vertex_index', corners)
    mesh.polygons.add(len(corners)//4)
    mesh.polygons.foreach_set('loop_start', np.arange(0, len(corners), 4, dtype='i'))
    mesh.polygons.foreach_set('use_smooth', np.ones(len(corners)//4, dtype=bool))
    mesh.update()
    mesh.uv_layers.new(name='WGS84').uv.foreach_set('vector', uv.ravel())
    obj = bpy.data.objects.new('Relieve Copernicus de 30 m', mesh)
    scene.collection.objects.link(obj)
    obj['bounds_wgs84'] = [west, south, east, north]
    mat = material('Sentinel-2 • 28 nov 2026', '#999287', .97)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    satellite = nodes.new('ShaderNodeTexImage')
    satellite.location = (-540, 380)
    satellite.interpolation = 'Linear'
    satellite.image = bpy.data.images.load(str(folder / 'suelo.png'))
    satellite.image.pack()
    color, interval = contours(mat, satellite.outputs['Color'])
    links.new(color, nodes.get('Principled BSDF').inputs['Base Color'])
    mesh.materials.append(mat)
    return interval


def infrastructure(data, scene):
    materials = {}
    for group in data['groups']:
        collection = bpy.data.collections.new(group['name'])
        scene.collection.children.link(collection)
        collection['fuentes'] = ', '.join(group['sources'])
        collection['alcance'] = group['note']
        collection['id'] = group['id']
        for part in group['meshes']:
            code = part['color']
            if code not in materials:
                materials[code] = material('Material ' + code, code, .71)
            verts = np.array(part['vertices']).reshape((-1, 3))
            points = np.stack(local(*verts.T), axis=-1)
            faces = np.array(part['indices']).reshape((-1, 3))
            mesh = bpy.data.meshes.new(group['id'] + ' ' + code)
            mesh.from_pydata(points.tolist(), [], faces.tolist())
            if mesh.validate():
                raise ValueError('Cara o arista no válida en ' + mesh.name)
            mesh.update()
            mesh.materials.append(materials[code])
            obj = bpy.data.objects.new(mesh.name, mesh)
            if group['id'] in ('rajo', 'embalse', 'perez-caldera', 'caminos'):
                obj.visible_shadow = False
            collection.objects.link(obj)


def lighting(scene):
    world = bpy.data.worlds.new('Luz difusa de montaña')
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (.76, .85, 1, 1)
    bg.inputs['Strength'].default_value = .58
    sun = bpy.data.lights.new('Sol', type='SUN')
    sun.energy = 2.05
    sun.color = (1, .93, .83)
    sun.angle = math.radians(7)
    obj = bpy.data.objects.new('Sol', sun)
    scene.collection.objects.link(obj)
    obj.location = (-3000, 4000, 6500)
    obj.rotation_euler = (-obj.location).to_track_quat('-Z', 'Y').to_euler()


def cameras(scene):
    result = {}
    for key, (lon, lat, z, span, azimuth, elevation) in CAMERAS.items():
        center = Vector(local(lon, lat, z))
        az, el = map(math.radians, (azimuth, elevation))
        eye = Vector((math.sin(az)*math.cos(el), math.cos(az)*math.cos(el), math.sin(el)))
        cam = bpy.data.cameras.new(key)
        cam.type = 'ORTHO'
        cam.ortho_scale = span
        cam.clip_start = .5
        cam.clip_end = 30000
        obj = bpy.data.objects.new('Vista ' + key, cam)
        scene.collection.objects.link(obj)
        obj.location = center + eye*max(2400, 1.95*span)
        obj.rotation_euler = (-eye).to_track_quat('-Z', 'Y').to_euler()
        result[key] = obj
    scene.camera = result['san-francisco']
    return result


def engine(scene, samples, width):
    scene.render.engine = 'CYCLES'
    scene.render.resolution_x = width
    scene.render.resolution_y = int(width*.65)
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.view_settings.view_transform = 'Standard'
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 2
    scene.cycles.device = 'CPU'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for backend in ('CUDA', 'METAL'):
        try:
            prefs.compute_device_type = backend
            prefs.refresh_devices()
        except (TypeError, RuntimeError):
            continue
        if any(device.type == backend for device in prefs.devices):
            for device in prefs.devices:
                device.use = device.type == backend
            scene.cycles.device = 'GPU'
            break


def main(args):
    folder = args.folder.resolve()
    data = json.loads((folder / 'mina.json').read_text(encoding='utf-8'))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = 'Los Bronces'
    scene.unit_settings.system = 'METRIC'
    scene['origen_lonlat'] = [-70.305, -33.17]
    scene['vertical'] = data['vertical']
    scene['alcance'] = data['note']
    bpy.data.texts.new('Fuentes y licencias').write(json.dumps(data['sources'], ensure_ascii=False, indent=2))
    interval = relief(folder, scene)
    infrastructure(data, scene)
    lighting(scene)
    views = cameras(scene)
    engine(scene, args.samples, args.width)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                area.spaces.active.clip_end = 35000
                area.spaces.active.region_3d.view_perspective = 'CAMERA'
                area.spaces.active.shading.color_type = 'MATERIAL'
    bpy.ops.wm.save_as_mainfile(filepath=str(folder / 'mina.blend'), compress=True)
    for key in (views if 'todas' in args.render else args.render):
        scene.camera = views[key]
        width = scene.camera.data.ortho_scale
        interval.default_value = 5 if width < 500 else 10 if width < 1500 else 50
        scene.render.filepath = str(folder / ('vista-' + key + '.png'))
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--render', nargs='+', default=[], choices=['todas', *CAMERAS])
    parser.add_argument('--samples', type=int, default=16)
    parser.add_argument('--width', type=int, default=1600)
    main(parser.parse_args(sys.argv[sys.argv.index('--')+1:]))
