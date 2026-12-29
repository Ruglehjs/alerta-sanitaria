"""Vistas de respaldo de las nueve cuencas. Ejecutar en Blender 4.5.

La cámara reproduce regionalFrame(id, sector, 0) con el centro sin desplazar.
Se usan las mismas cotas y el mismo mosaico que en el visor. Los símbolos y los
cauces quedan fuera del render para que la interfaz pueda superponerlos.
"""
import argparse
from hashlib import sha256
import json
import math
from pathlib import Path
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
import numpy as np
from mathutils import Matrix, Vector


# Azimut inicial en src/recorrido/camara.ts, en grados desde el norte.
BEARINGS = {
    "aconcagua": 58, "blanco": 147, "choapa": 58, "cruces": 20, "damas": 98,
    "estrecho": 35, "la-ligua": 55, "loa": 12, "maipo": 60,
}
PITCH = 42
ASPECT = 1.6
FOV = 51
SKY = (.61, .74, .95, 1.)
POWER = .50


def elevation(path, sector):
    """Blender guarda los píxeles desde abajo. Restituir primero el norte."""
    image = bpy.data.images.load(str(path))
    image.colorspace_settings.name = 'Non-Color'
    width, height = image.size
    if (width, height) != (sector['width'], sector['height']):
        raise ValueError(f'Dimensiones del relieve inválidas en {path}')
    pixels = np.empty(width * height * 4, dtype='f4')
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    rgba = np.rint(255 * pixels.reshape(height, width, 4)[::-1]).astype('i4')
    if rgba[:, :, 2].any() or not (rgba[:, :, 3] == 255).all():
        raise ValueError(f'Canales inválidos en {path}')
    return (256 * rgba[:, :, 0] + rgba[:, :, 1] - 512).astype('<i4')


def frame(sector, meters):
    west, south, east, north = sector['bounds']
    lat = math.radians((north + south) / 2)
    fx = 111.41284 * math.cos(lat) - .0935 * math.cos(3 * lat)
    fy = 111.13292 - .55982 * math.cos(2 * lat)
    sx, sy = (east - west) * fx, (north - south) * fy
    lon, lat = sector.get('focus', [(west + east) / 2, (south + north) / 2])
    x, y = (lon - west) * fx, (lat - south) * fy
    ny, nx = meters.shape
    col, row = x / sx * (nx - 1), (1 - y / sy) * (ny - 1)
    i, j = min(int(col), nx - 2), min(int(row), ny - 2)
    a, b = col - i, row - j
    z = ((1 - b) * ((1 - a) * meters[j, i] + a * meters[j, i + 1])
         + b * ((1 - a) * meters[j + 1, i] + a * meters[j + 1, i + 1]))
    distance = .31 * min(92 * (east - west), 110 * (north - south))
    return (sx, sy), Vector((x, y, z / 1000)), distance


def link(scene, name, data):
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    return obj


def setup(scene, args):
    """Misma escala, luz y respuesta de color que en escena.py."""
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1000
    scene.world = bpy.data.worlds.new('Cielo')
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes['Background']
    sky.inputs[0].default_value, sky.inputs[1].default_value = SKY, POWER
    light = bpy.data.lights.new('Sol', 'SUN')
    light.energy = 3.55
    light.color = (1., .93, .81)
    light.angle = math.radians(2.5)
    sun = link(scene, 'Sol', light)
    sun.rotation_euler = Vector((.59, -.43, -.65)).to_track_quat('-Z', 'Y').to_euler()
    scene.render.engine = 'CYCLES'
    if args.gpu:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type = 'CUDA'
        prefs.get_devices()
        if not any(d.type == 'CUDA' for d in prefs.devices):
            raise RuntimeError('No hay dispositivo CUDA. Ejecutar sin --gpu para usar CPU.')
        for device in prefs.devices:
            device.use = device.type == 'CUDA'
        scene.cycles.device = 'GPU'
    scene.cycles.samples = args.samples
    scene.cycles.max_bounces = 2
    scene.cycles.use_denoising = True
    scene.render.resolution_x = args.width
    scene.render.resolution_y = round(args.width / ASPECT)
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = .24


def camera(scene, center, distance, bearing):
    lens = bpy.data.cameras.new('Cámara regional')
    lens.sensor_fit = 'VERTICAL'
    lens.sensor_height = 24
    lens.lens = 12 / math.tan(math.radians(FOV / 2))
    lens.clip_start, lens.clip_end = .003, 85
    azimuth, pitch = math.radians(bearing), math.radians(PITCH)
    x, y = math.sin(azimuth), math.cos(azimuth)
    c, s = math.cos(pitch), math.sin(pitch)
    back = Vector((-x * c, -y * c, s))
    obj = link(scene, lens.name, lens)
    obj.location = center + distance * back
    obj.rotation_euler = Matrix(((y, -x, 0), (x * s, y * s, c), back)).transposed().to_euler()
    scene.camera = obj
    return -back


def material(photo, date):
    mat = bpy.data.materials.new('Sentinel-2 · ' + date)
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = .97
    bsdf.inputs['Specular IOR Level'].default_value = .035
    texture = tree.nodes.new('ShaderNodeTexImage')
    texture.image = bpy.data.images.load(str(photo))
    texture.extension = 'EXTEND'
    texture.interpolation = 'Linear'
    uv = tree.nodes.new('ShaderNodeTexCoord')
    tree.links.new(uv.outputs['Generated'], texture.inputs['Vector'])
    # Recuperar parte del contraste cromático que suaviza AgX.
    chroma = tree.nodes.new('ShaderNodeHueSaturation')
    chroma.inputs['Saturation'].default_value = 1.10
    tree.links.new(texture.outputs['Color'], chroma.inputs['Color'])
    tree.links.new(chroma.outputs['Color'], bsdf.inputs['Base Color'])
    # Fundir el borde lejano con el fondo. La extensión se limita a los datos.
    haze = tree.nodes.new('ShaderNodeAttribute')
    haze.attribute_name = 'bruma'
    emission = tree.nodes.new('ShaderNodeEmission')
    emission.inputs[0].default_value, emission.inputs[1].default_value = SKY, POWER
    mix = tree.nodes.new('ShaderNodeMixShader')
    tree.links.new(haze.outputs['Fac'], mix.inputs[0])
    tree.links.new(bsdf.outputs[0], mix.inputs[1])
    tree.links.new(emission.outputs[0], mix.inputs[2])
    tree.links.new(mix.outputs[0], tree.nodes['Material Output'].inputs['Surface'])
    return mat


def smoothstep(start, end, x):
    v = np.clip((x - start) / (end - start), 0, 1)
    return v * v * (3. - 2. * v)


def surface(scene, sector, photo, meters, extent, center, distance, front):
    ny, nx = meters.shape
    mesh = bpy.data.meshes.new('Copernicus GLO-30 · EGM2008')
    points = np.empty((ny, nx, 3), dtype='f4')
    points[:, :, 0] = np.linspace(0, extent[0], nx)
    points[:, :, 1] = np.linspace(extent[1], 0, ny)[:, None]
    points[:, :, 2] = meters / 1000
    cells = np.arange(nx * ny, dtype='i4').reshape(ny, nx)[:-1, :-1].reshape(-1, 1)
    corners = (cells + np.array([0, nx, nx + 1, 1], dtype='i4')).ravel()
    mesh.vertices.add(nx * ny)
    mesh.vertices.foreach_set('co', points.ravel())
    mesh.loops.add(corners.size)
    mesh.loops.foreach_set('vertex_index', corners)
    mesh.polygons.add(cells.size)
    mesh.polygons.foreach_set('loop_start', np.arange(0, corners.size, 4, dtype='i4'))
    mesh.polygons.foreach_set('use_smooth', np.ones(cells.size, dtype=bool))
    mesh.update(calc_edges=True)
    depth = 1 + ((points - np.array(center)) @ np.array(front)) / distance
    uv = points[:, :, :2] / np.array(extent)
    border = np.minimum(uv, 1 - uv).min(axis=2)
    mist = .12 * smoothstep(1.16, 2.1, depth)
    mix = 1 - (1 - mist) * smoothstep(0., .084, border)
    attr = mesh.attributes.new('bruma', 'FLOAT', 'POINT')
    attr.data.foreach_set('value', mix.astype('f4').ravel())
    mesh.materials.append(material(photo, sector['date']))
    link(scene, sector['site'], mesh)
    return points


def render(key, args):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    setup(scene, args)
    sector = json.loads((args.source / (key + '.json')).read_text(encoding='utf-8'))
    tiles = sector['tiles']
    if len(tiles) != 1 or tiles[0]['bounds'] != sector['bounds']:
        raise ValueError('La foto debe cubrir la extensión exacta de la cuenca')
    photo = args.source / (tiles[0]['id'] + '.webp')
    meters = elevation(args.source / (sector['heightMap'] + '.webp'), sector)
    extent, center, distance = frame(sector, meters)
    front = camera(scene, center, distance, BEARINGS[key])
    points = surface(scene, sector, photo, meters, extent, center, distance, front)
    bpy.context.view_layer.update()
    checks = []
    # Puntos de control para cotejar los encuadres con geografia.ts.
    for row, col in [(256, 256), (211, 251), (239, 308), (288, 221), (303, 274)]:
        xyz = Vector(points[row, col])
        x, y, z = world_to_camera_view(scene, scene.camera, xyz)
        checks.append({'row': row, 'col': col, 'u': x, 'v': 1 - y, 'depth': z})
    report = {
        'id': key, 'site': sector['site'], 'source': sector['source'], 'date': sector['date'],
        'demSHA256': sha256(meters.tobytes()).hexdigest(), 'photoSHA256': sha256(photo.read_bytes()).hexdigest(),
        'width': scene.render.resolution_x, 'height': scene.render.resolution_y,
        'fov': FOV, 'distance': distance, 'pitch': PITCH, 'bearing': BEARINGS[key],
        'center': list(center), 'checks': checks, 'blender': bpy.app.version_string,
    }
    scene.render.filepath = str(args.dest / (key + '.png'))
    bpy.ops.render.render(write_still=True)
    (args.dest / (key + '.json')).write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--source', type=Path, default=Path('public/territorio'))
    parser.add_argument('--dest', type=Path, default=Path('qa/recorrido/vistas-regiones'))
    parser.add_argument('--regions', choices=list(BEARINGS), nargs='+')
    parser.add_argument('--width', type=int, default=1600)
    parser.add_argument('--samples', type=int, default=24)
    parser.add_argument('--gpu', action='store_true')
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
    args.source = args.source.resolve()
    args.dest = args.dest.resolve()
    args.dest.mkdir(exist_ok=True, parents=True)
    for key in args.regions or BEARINGS:
        render(key, args)


if __name__ == '__main__':
    main()
