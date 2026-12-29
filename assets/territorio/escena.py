"""Escena geográfica editable y fotogramas de respaldo. Ejecutar con Blender 4.5."""

import argparse
import json
import math
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Vector, Matrix

parser = argparse.ArgumentParser()
parser.add_argument('--source', type=Path, required=True)
parser.add_argument('--dest', type=Path, required=True)
parser.add_argument('--stops', nargs='*')
parser.add_argument('--samples', type=int, default=10)
parser.add_argument('--width', type=int, default=1600)
parser.add_argument('--gpu', action='store_true')
parser.add_argument('--save', action='store_true')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
src = args.source.resolve()
args.dest.mkdir(exist_ok=True, parents=True)


def read(name):
    return json.loads((src / (name + '.json')).read_text(encoding='utf-8'))


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 1000
west, south, east, north = read('mapocho')['bounds']
lat = math.radians((south + north) / 2)
factor_x = 111.41284 * math.cos(lat) - 0.0935 * math.cos(3 * lat)
factor_y = 111.13292 - 0.55982 * math.cos(2 * lat)
size_x = (east - west) * factor_x
size_y = (north - south) * factor_y
dem = np.load(src / 'dem.npy').astype(np.float32) / 1000
ny, nx = dem.shape


def xy(lon, lat):
    return (lon - west) * factor_x, (lat - south) * factor_y


def ground(lon, lat):
    x, y = xy(lon, lat)
    i = x / size_x * (nx - 1)
    j = (1 - y / size_y) * (ny - 1)
    u, v = int(i), int(j)
    a, b = i - u, j - v
    z = ((1 - a) * (1 - b) * dem[v, u] + a * (1 - b) * dem[v, u + 1]
         + (1 - a) * b * dem[v + 1, u] + a * b * dem[v + 1, u + 1])
    return Vector((x, y, z))


def collection(name):
    result = bpy.data.collections.new(name)
    scene.collection.children.link(result)
    return result


def link(name, data, folder):
    obj = bpy.data.objects.new(name, data)
    folder.objects.link(obj)
    return obj


def surface():
    mesh = bpy.data.meshes.new('Copernicus GLO-30 · EGM2008')
    # Llenar los arreglos directamente para no construir millones de objetos Python.
    z = np.zeros((ny, nx, 3), dtype='f4')
    z[:, :, 0] = np.linspace(0, size_x, nx)
    z[:, :, 1] = np.linspace(size_y, 0, ny)[:, None]
    z[:, :, 2] = dem
    faces = np.arange(nx * ny, dtype='i4').reshape(ny, nx)[:-1, :-1].reshape(-1, 1)
    corners = (faces + np.array([0, nx, nx + 1, 1], dtype='i4')).ravel()
    mesh.vertices.add(nx * ny)
    mesh.vertices.foreach_set('co', z.ravel())
    mesh.loops.add(corners.size)
    mesh.loops.foreach_set('vertex_index', corners)
    mesh.polygons.add(faces.size)
    mesh.polygons.foreach_set('loop_start', np.arange(0, corners.size, 4, dtype='i4'))
    mesh.polygons.foreach_set('use_smooth', np.ones(faces.size, dtype=bool))
    mesh.update(calc_edges=True)
    # Coordenadas generadas X,Y sobre una malla de extensión geográfica conocida.
    material = bpy.data.materials.new('Sentinel-2C · 28 de noviembre de 2026')
    material.use_nodes = True
    tree = material.node_tree
    shader = tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value = .97
    shader.inputs['Specular IOR Level'].default_value = .035
    photo = tree.nodes.new('ShaderNodeTexImage')
    photo.image = bpy.data.images.load(str(src / 'sentinel.png'))
    photo.image.pack()
    photo.extension = 'EXTEND'
    photo.interpolation = 'Cubic'
    uv = tree.nodes.new('ShaderNodeTexCoord')
    uv.location, photo.location = (-900, 300), (-650, 300)
    tree.links.new(uv.outputs['Generated'], photo.inputs['Vector'])
    position = tree.nodes.new('ShaderNodeNewGeometry')
    split = tree.nodes.new('ShaderNodeSeparateXYZ')
    tree.links.new(position.outputs['Position'], split.inputs[0])
    phase = split.outputs['Z']
    position.location = (-1780, -320)
    split.location = (-1540, -320)
    for i, (op, parameter) in enumerate([('MULTIPLY', 100.), ('PINGPONG', .5), ('MULTIPLY', 27.)]):
        node = tree.nodes.new('ShaderNodeMath')
        node.location = (-1300 + 210 * i, -320)
        node.operation = op
        tree.links.new(phase, node.inputs[0])
        node.inputs[1].default_value = parameter
        phase = node.outputs[0]
    ramp = tree.nodes.new('ShaderNodeMapRange')
    ramp.location = (-680, -320)
    ramp.inputs['To Min'].default_value = .32
    ramp.inputs['To Max'].default_value = 0.
    tree.links.new(phase, ramp.inputs['Value'])
    shade = tree.nodes.new('ShaderNodeMixRGB')
    shade.location = (-325, 260)
    tree.links.new(ramp.outputs[0], shade.inputs[0])
    tree.links.new(photo.outputs['Color'], shade.inputs[1])
    shade.inputs[2].default_value = (.014, .029, .047, 1.)
    tree.links.new(shade.outputs[0], shader.inputs['Base Color'])
    mesh.materials.append(material)
    link('Valle del San Francisco y alto Mapocho', mesh, collection('01 · Superficie'))
    return ramp.inputs['To Min']


def works():
    source = read('mina')
    mats = {}
    for group in source['groups']:
        folder = collection('02 · ' + group['name'])
        for i, info in enumerate(group['meshes']):
            name = f'{group["id"]} {i + 1}'
            mesh = bpy.data.meshes.new(name)
            points = np.array(info['vertices']).reshape(-1, 3)
            vertices = [(*xy(x, y), z / 1000) for x, y, z in points]
            triangles = np.array(info['indices']).reshape(-1, 3)
            mesh.from_pydata(vertices, [], triangles.tolist())
            color = info['color']
            if color not in mats:
                material = bpy.data.materials.new(color)
                material.diffuse_color = [float(b / 255) ** 2.2 for b in bytes.fromhex(color[1:])] + [1.]
                material.roughness = .78
                mats[color] = material
            mesh.materials.append(mats[color])
            obj = link(name, mesh, folder)
            if group['id'] in ('rajo', 'embalse', 'perez-caldera', 'caminos'):
                obj.visible_shadow = False
            obj['alcance'] = group['note']
            obj['fuentes'] = ', '.join(group['sources'])
    text = bpy.data.texts.new('Fuentes y alcance')
    text.write(json.dumps(source['sources'], ensure_ascii=False, indent=2))
    text.write('\nContains modified Copernicus Sentinel data 2026. S2C_T19HCD_20261128T144108_L2A.\n')
    text.write('Ubicaciones de referencia. Las alturas de las obras son ilustrativas.\n')


def setup():
    scene.world = bpy.data.worlds.new('Luz de altura')
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes['Background']
    sky.inputs[0].default_value = (.61, .74, .95, 1.)
    sky.inputs[1].default_value = .50
    light = bpy.data.lights.new('Sol', 'SUN')
    light.energy = 3.55
    light.color = (1., .93, .81)
    light.angle = math.radians(2.5)
    sun = link('Sol', light, scene.collection)
    sun.rotation_euler = Vector((.59, -.43, -.65)).to_track_quat('-Z', 'Y').to_euler()
    scene.render.engine = 'CYCLES'
    if args.gpu:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type = 'CUDA'
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == 'CUDA'
        scene.cycles.device = 'GPU'
    scene.cycles.samples = args.samples
    scene.cycles.max_bounces = 2
    scene.cycles.use_denoising = True
    scene.render.use_persistent_data = True
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = args.width
    scene.render.resolution_y = round(args.width / 1.6)
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = .34


def cameras():
    folder = collection('03 · Puntos de vista')
    result = {}
    for key, (center, distance, azimuth, pitch) in read('encuadres').items():
        data = bpy.data.cameras.new(key)
        data.sensor_fit = 'VERTICAL'
        data.sensor_height = 24
        data.lens = 12 / math.tan(math.radians(25.5))
        data.clip_start = .003
        data.clip_end = 85
        az, p = math.radians(azimuth), math.radians(pitch)
        x, y, s, c = math.sin(az), math.cos(az), math.sin(p), math.cos(p)
        back = Vector((-x * c, -y * c, s))
        camera = link(key, data, folder)
        camera.location = ground(*center) + distance * back
        camera.rotation_euler = Matrix(((y, -x, 0), (x * s, y * s, c), back)).transposed().to_euler()
        result[key] = camera
    return result


def moving_material(name, red=False):
    """Usa la distancia acumulada a lo largo de la cinta para desplazar brillos."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value = .38
    bsdf.inputs['Emission Strength'].default_value = .55
    def node(kind, x, y=0):
        n = tree.nodes.new(kind)
        n.location = (x,y)
        return n
    def math_node(operation, source, factor, x, y=0):
        n = node('ShaderNodeMath',x,y)
        n.operation = operation
        tree.links.new(source, n.inputs[0])
        n.inputs[1].default_value = factor
        return n

    uv = node('ShaderNodeUVMap',-1550)
    axes = node('ShaderNodeSeparateXYZ',-1350)
    tree.links.new(uv.outputs[0], axes.inputs[0])
    shift = math_node('ADD', axes.outputs['X'], 0., -1140)
    shift.inputs[1].driver_add('default_value').driver.expression = '-frame / 29.0'
    pulse = math_node('FRACT',shift.outputs[0],0.,-920)
    ramp = node('ShaderNodeValToRGB', -700)
    tree.links.new(pulse.outputs[0], ramp.inputs[0])
    body = (.82,.024,.053,1.) if red else (.018,.35,.49,1.)
    ramp.color_ramp.elements[0].color = body
    ramp.color_ramp.elements[1].color = body
    ramp.color_ramp.elements.new(.62).color = body
    ramp.color_ramp.elements.new(.86).color = (1.,.55,.5,1.) if red else (.4,.94,1.,1.)
    ramp.color_ramp.elements.new(.90).color = (.95,1.,1.,1.)
    for key in ('Base Color', 'Emission Color'):
        tree.links.new(ramp.outputs['Color'],bsdf.inputs[key])
    mat.diffuse_color = body
    return mat


def waterways():
    folder = collection('04 · Cauces y conducción · anchos y velocidades ilustrativos')
    blue, red = moving_material('Agua · cauce'), moving_material('Descarga informada · plano de diciembre', True)
    for line in read('cauces')['lines'] + read('obras')['lines']:
        role = line['role']
        if line.get('westOfSanEnrique') or role not in ['main','tributary','disputada','conduccion']:
            continue
        coords = []
        for lon,lat in line['points']:
            if not (west < lon < east and south < lat < north):
                continue
            if coords:
                a,b = coords[-1]
                dist = math.hypot((lon-a)*factor_x,(lat-b)*factor_y)
                if dist < .00002:
                    continue
                steps = math.ceil(dist/.012)
                coords.extend([(a+(lon-a)*j/steps, b+(lat-b)*j/steps) for j in range(1,steps)])
            coords.append((lon,lat))
        if len(coords)<2:
            continue
        data = [ground(*point) for point in coords]
        half = {'main':.011,'tributary':.007,'disputada':.005,'conduccion':.003}[role]
        vertices, faces, uv = [], [], []
        length = 0.
        for i,p in enumerate(data):
            prev,following = data[max(0,i-1)],data[min(i+1,len(data)-1)]
            length += (p-prev).length
            perp = Vector((prev.y-following.y,following.x-prev.x,0)).normalized()
            for side in [-1,1]:
                q = p + side*half*perp
                z = ground(west+q.x/factor_x,south+q.y/factor_y).z
                # Pequeño realce cartográfico para evitar coplanaridad con las caras del DEM.
                vertices.append((q.x,q.y,z + (.0027 if role=='conduccion' else .0021)))
                uv.append((length / (.059 if role in ('disputada','conduccion') else .21),.5+.5*side))
            if i:
                k = 2*i
                faces.append((k-2,k,k+1,k-1))
        mesh = bpy.data.meshes.new(line.get('id') or role)
        mesh.from_pydata(vertices, [], faces)
        layer = mesh.uv_layers.new(name='Distancia sobre el eje')
        for i,loop in enumerate(mesh.loops):
            layer.data[i].uv = uv[loop.vertex_index]
        mesh.materials.append(red if role=='conduccion' else blue)
        obj = link(line.get('name') or role,mesh,folder)
        obj.visible_shadow = False
        if role=='conduccion':
            for key in ('hide_render','hide_viewport'):
                for when, hidden in [(1, True),(481,False),(577,True)]:
                    setattr(obj,key,hidden)
                    obj.keyframe_insert(data_path=key,frame=when)
        obj['origen'] = 'Plano de la empresa, anexos SMA 2 y 3' if role in ('disputada','conduccion') else '© colaboradores de OpenStreetMap · ODbL 1.0'
    text = bpy.data.texts.get('Fuentes y alcance')
    text.write('© colaboradores de OpenStreetMap · https://www.openstreetmap.org/copyright\n')
    text.write('La Disputada según la carta E052 del IGM digitalizada en 2017 en el plano del Anexo 2.\n')
    text.write('Conducción según el Anexo 3 de la respuesta al acta del 1 dic 2026.\n')
    text.write('La animación ilustra la dirección del eje. No mide caudal, velocidad ni alcance de la descarga.\n')
    return folder


setup()
contour = surface()
contour.default_value = 0.
works()
views = cameras()
scene.camera = views['bronces']
if args.save:
    water = waterways()
    scene.frame_end = 96 * len(views)
    scene.render.fps = 24
    for i,(name,cam) in enumerate(views.items()):
        marker = scene.timeline_markers.new(name,frame=i*96+1)
        marker.camera = cam
    scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str((args.dest / 'San-Francisco.blend').resolve()), compress=True)
    # En la web la corriente se dibuja por separado, en 3D o en la
    # proyección de esta cámara. No hornear dos veces el mismo trazado.
    water.hide_render = True
    scene.timeline_markers.clear()
for name in args.stops or views:
    scene.camera = views[name]
    contour.default_value = .36 if read('encuadres')[name][1] < 1.8 else 0.
    scene.render.filepath = str((args.dest / (name + '.png')).resolve())
    bpy.ops.render.render(write_still=True)
