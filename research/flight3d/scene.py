"""Flight 3D: the airport world in Blender (bpy), metres, runway along +X.

  bvenv/bin/python research/flight3d/scene.py --test out/flight3d/test.png [--sky day|sunset] [--shot lineup]

Assets (research/flight3d/assets, CC0 from Poly Haven): photographed sky HDRIs (they light the scene, sun included),
asphalt / grass / concrete PBR textures. The aircraft is imported from a .glb (Sketchfab CC-BY) when given with --plane;
otherwise a grey stand-in of the right size (A350-900: 66.8 m long, 64.75 m span, 17 m tall) is used.
Runway: 3,000 m × 45 m, ICAO markings (threshold piano keys, designator, centreline, aiming point, touchdown zone,
edge lines), edge lights every 60 m; parallel taxiway with yellow centreline; a city skyline beyond the far side.
"""
import argparse, math, os, random, sys
import bpy

HERE = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(HERE, 'assets')
SKIES = {'day': 'kloofendal_48d_partly_cloudy_puresky.exr', 'sunset': 'belfast_sunset_puresky.exr'}
RW_W, RW_X0, RW_X1 = 45.0, -500.0, 2500.0          # runway width and extent (threshold at x = -450)
THR = RW_X0 + 50
TWY_Y, TWY_W = -190.0, 23.0


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


# ---------- materials ----------
def tex_mat(name, stem, tile, tint=(1, 1, 1, 1), rough_mul=1.0, haze=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    bsdf = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / tile, 1 / tile, 1 / tile)
    L.new(tc.outputs['Object'], mp.inputs['Vector'])
    def img(suffix, non_color=False):
        t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(A, f'{stem}_{suffix}.jpg'), check_existing=True)
        if non_color: t.image.colorspace_settings.name = 'Non-Color'
        L.new(mp.outputs['Vector'], t.inputs['Vector']); return t
    d = img('diff'); r = img('rough', True); n = img('nor', True)
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1.0
    L.new(d.outputs['Color'], mix.inputs['A']); mix.inputs['B'].default_value = tint
    col = mix.outputs['Result']
    if haze:  # blend toward the sky colour with distance from the camera (aerial perspective, no volumes needed)
        cam = N.new('ShaderNodeCameraData'); mr = N.new('ShaderNodeMapRange')
        mr.inputs['From Min'].default_value, mr.inputs['From Max'].default_value = haze[0], haze[1]
        mr.inputs['To Max'].default_value = haze[2]
        L.new(cam.outputs['View Distance'], mr.inputs['Value'])
        h = N.new('ShaderNodeMix'); h.data_type = 'RGBA'; L.new(mr.outputs['Result'], h.inputs['Factor'])
        L.new(col, h.inputs['A']); h.inputs['B'].default_value = haze[3]; col = h.outputs['Result']
    L.new(col, bsdf.inputs['Base Color'])
    rm = N.new('ShaderNodeMath'); rm.operation = 'MULTIPLY'; rm.inputs[1].default_value = rough_mul
    L.new(r.outputs['Color'], rm.inputs[0]); L.new(rm.outputs['Value'], bsdf.inputs['Roughness'])
    nm = N.new('ShaderNodeNormalMap'); L.new(n.outputs['Color'], nm.inputs['Color']); L.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def flat_mat(name, rgba, rough=0.6, emit=0.0, haze=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgba; b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = rgba; b.inputs['Emission Strength'].default_value = emit
    if haze:
        N, L = nt.nodes, nt.links
        cam = N.new('ShaderNodeCameraData'); mr = N.new('ShaderNodeMapRange')
        mr.inputs['From Min'].default_value, mr.inputs['From Max'].default_value = haze[0], haze[1]; mr.inputs['To Max'].default_value = haze[2]
        L.new(cam.outputs['View Distance'], mr.inputs['Value'])
        h = N.new('ShaderNodeMix'); h.data_type = 'RGBA'; L.new(mr.outputs['Result'], h.inputs['Factor'])
        h.inputs['A'].default_value = rgba; h.inputs['B'].default_value = haze[3]; L.new(h.outputs['Result'], b.inputs['Base Color'])
    return m


# ---------- geometry helpers ----------
def rect(name, x0, x1, y0, y1, z, mat, coll):
    me = bpy.data.meshes.new(name)
    me.from_pydata([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [], [(0, 1, 2, 3)])
    ob = bpy.data.objects.new(name, me); ob.data.materials.append(mat); coll.objects.link(ob); return ob


def merged(name, quads, z, mat, coll):
    """Many flat rectangles in one mesh (markings): quads = [(x0, x1, y0, y1), ...]."""
    vs, fs = [], []
    for (x0, x1, y0, y1) in quads:
        k = len(vs); vs += [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]; fs.append((k, k + 1, k + 2, k + 3))
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs)
    ob = bpy.data.objects.new(name, me); ob.data.materials.append(mat); coll.objects.link(ob); return ob


def build_world(sky='day', rot_deg=0.0, strength=1.0):
    w = bpy.data.worlds.new('sky'); bpy.context.scene.world = w; w.use_nodes = True
    N, L = w.node_tree.nodes, w.node_tree.links
    env = N.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(os.path.join(A, SKIES[sky]))
    tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value[2] = math.radians(rot_deg)
    L.new(tc.outputs['Generated'], mp.inputs['Vector']); L.new(mp.outputs['Vector'], env.inputs['Vector'])
    bg = N['Background']; bg.inputs['Strength'].default_value = strength; L.new(env.outputs['Color'], bg.inputs['Color'])
    return env.image


def sun_direction(img, rot_deg):
    """Brightest pixel of the HDRI → (azimuth°, elevation°) in world space after rotation."""
    import numpy as np
    w, h = img.size; px = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(px)
    lum = px.reshape(h, w, 4)[..., :3].sum(-1); r, c = np.unravel_index(np.argmax(lum), lum.shape)
    az = (c / w) * 360.0 - 180.0 + rot_deg; el = (r / h) * 180.0 - 90.0   # Blender equirect: u→azimuth, v bottom→top
    return az, el


def build_airport(sky):
    coll = bpy.data.collections.new('airport'); bpy.context.scene.collection.children.link(coll)
    haze_col = (0.72, 0.78, 0.86, 1) if sky == 'day' else (0.95, 0.72, 0.55, 1)
    grass = tex_mat('grass', 'sparse_grass', 6.0, tint=(0.55, 1.0, 0.38, 1), haze=(300, 3500, 0.75, haze_col))
    asph = tex_mat('asphalt', 'asphalt_02', 5.0, tint=(0.55, 0.55, 0.55, 1), rough_mul=1.1, haze=(400, 4000, 0.6, haze_col))
    conc = tex_mat('apron', 'concrete_floor_02', 8.0, tint=(0.85, 0.85, 0.82, 1), haze=(400, 4000, 0.6, haze_col))
    white = flat_mat('paint_white', (0.86, 0.86, 0.84, 1), rough=0.55)
    yellow = flat_mat('paint_yellow', (0.85, 0.62, 0.08, 1), rough=0.55)
    rect('grass', -4000, 6000, -3000, 3000, -0.02, grass, coll)
    rect('runway', RW_X0, RW_X1, -RW_W / 2, RW_W / 2, 0.0, asph, coll)
    rect('blastpad', RW_X0 - 60, RW_X0, -RW_W / 2, RW_W / 2, 0.0, asph, coll)
    # taxiway parallel to the runway, plus two links
    rect('taxiway', RW_X0 - 40, RW_X1 - 100, TWY_Y - TWY_W / 2, TWY_Y + TWY_W / 2, 0.0, asph, coll)
    for x in (RW_X0 + 20, 1300):
        rect(f'link_{x}', x - TWY_W / 2, x + TWY_W / 2, TWY_Y, -RW_W / 2 + 0.5, 0.0, asph, coll)
    rect('apron', 200, 1400, TWY_Y - 330, TWY_Y - TWY_W / 2 - 15, 0.0, conc, coll)
    # ---- runway markings (ICAO Annex 14) ----
    q = []
    for i in range(6):   # threshold: 12 stripes, 30 m × 1.8 m, symmetric about the centreline
        y = 1.5 + i * 3.6; q += [(THR, THR + 30, y, y + 1.8), (THR, THR + 30, -y - 1.8, -y)]
    q += [(THR - 0.3, THR + 1.5, -RW_W / 2 + 1, RW_W / 2 - 1)]                       # threshold bar
    x = THR + 90
    while x < RW_X1 - 120:                                                              # centreline 30 m dash / 20 m gap
        q.append((x, x + 30, -0.45, 0.45)); x += 50
    q += [(RW_X0, RW_X1, RW_W / 2 - 1.5, RW_W / 2 - 0.6), (RW_X0, RW_X1, -RW_W / 2 + 0.6, -RW_W / 2 + 1.5)]  # edges
    q += [(THR + 300, THR + 345, 6, 16), (THR + 300, THR + 345, -16, -6)]               # aiming point
    for k, n in [(150, 3), (450, 2), (600, 2), (750, 1), (900, 1)]:                    # touchdown zone
        for j in range(n):
            y = 4 + j * 2.5; q += [(THR + k, THR + k + 22.5, y, y + 1.8), (THR + k, THR + k + 22.5, -y - 1.8, -y)]
    merged('rwy_marks', q, 0.012, white, coll)
    # designator "27" (painted, 9 m tall characters, reading from the approach)
    bpy.ops.object.text_add(location=(THR + 48, 0, 0.012)); t = bpy.context.object; t.data.body = '27'
    t.data.size = 9.0; t.data.align_x = 'CENTER'; t.data.align_y = 'CENTER'; t.rotation_euler = (0, 0, math.radians(-90))
    t.data.materials.append(white); bpy.context.scene.collection.objects.unlink(t); coll.objects.link(t)
    # taxiway centreline and holding point
    merged('twy_marks', [(RW_X0 - 40, RW_X1 - 100, TWY_Y - 0.08, TWY_Y + 0.08),
                         (RW_X0 + 20 - 0.08, RW_X0 + 20 + 0.08, TWY_Y, -RW_W / 2)] +
           [(RW_X0 + 20 - TWY_W / 2 + 1, RW_X0 + 20 + TWY_W / 2 - 1, -82 - j * 0.9, -82 - j * 0.9 + 0.3) for j in range(4)], 0.012, yellow, coll)
    # edge lights (white runway, blue taxiway)
    lw = flat_mat('light_white', (1.0, 0.95, 0.8, 1), emit=6.0); lb = flat_mat('light_blue', (0.25, 0.45, 1.0, 1), emit=6.0)
    pole = flat_mat('light_body', (0.08, 0.08, 0.08, 1), rough=0.5)
    def light_row(xs, y, mat):
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.12, depth=0.35, location=(0, 0, 0.18)); base = bpy.context.object
        base.data.materials.append(pole)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.13, location=(0, 0, 0.42)); bulb = bpy.context.object
        bulb.data.materials.append(mat)
        for o in (base, bulb):
            bpy.context.scene.collection.objects.unlink(o); coll.objects.link(o)
            for x in xs:
                c = o.copy(); c.location.x = x; c.location.y = y; coll.objects.link(c)
            bpy.data.objects.remove(o)
    xs = [RW_X0 + i * 60 for i in range(int((RW_X1 - RW_X0) / 60) + 1)]
    light_row(xs, RW_W / 2 + 1.5, lw); light_row(xs, -RW_W / 2 - 1.5, lw)
    txs = [RW_X0 - 40 + i * 30 for i in range(int((RW_X1 - RW_X0 - 60) / 30))]
    light_row(txs, TWY_Y + TWY_W / 2 + 1.0, lb); light_row(txs, TWY_Y - TWY_W / 2 - 1.0, lb)
    # city skyline beyond the far side (deterministic), hazed with distance
    random.seed(7)
    cmats = [tex_mat(f'bldg{i}', 'concrete_floor_02', 4.0, tint=c, haze=(150, 2600, 0.88, haze_col)) for i, c in
             enumerate([(0.62, 0.58, 0.52, 1), (0.48, 0.47, 0.45, 1), (0.7, 0.66, 0.58, 1), (0.4, 0.42, 0.45, 1), (0.6, 0.5, 0.42, 1)])]
    vs, fs, mi = [], [], []
    for _ in range(900):
        x = random.uniform(-1500, 4000); y = random.uniform(650, 2600); w = random.uniform(15, 45); d = random.uniform(15, 40)
        h = random.uniform(8, 30) * (1 + 2.5 * (random.random() < 0.12)) * (1 + (y - 650) / 2000)
        k = len(vs); vs += [(x, y, 0), (x + w, y, 0), (x + w, y + d, 0), (x, y + d, 0), (x, y, h), (x + w, y, h), (x + w, y + d, h), (x, y + d, h)]
        fs += [(k, k + 1, k + 5, k + 4), (k + 1, k + 2, k + 6, k + 5), (k + 2, k + 3, k + 7, k + 6), (k + 3, k, k + 4, k + 7), (k + 4, k + 5, k + 6, k + 7)]
        mi += [random.randrange(5)] * 5
    me = bpy.data.meshes.new('city'); me.from_pydata(vs, [], fs)
    for m in cmats: me.materials.append(m)
    for p, i in zip(me.polygons, mi): p.material_index = i
    ob = bpy.data.objects.new('city', me); coll.objects.link(ob)
    # a perimeter wall / road line between the airport and the city
    rect('perimeter_road', -4000, 6000, 560, 600, 0.0, asph, coll)
    return coll


def stand_in_plane():
    """Grey A350-sized stand-in until the Sketchfab model is in (origin at the main gear contact)."""
    m = flat_mat('standin', (0.85, 0.85, 0.86, 1), rough=0.35)
    parts = []
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=2.98, depth=60, location=(4, 0, 5.2), rotation=(0, math.radians(90), 0)); parts.append(bpy.context.object)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=2.98, location=(34, 0, 5.2)); bpy.context.object.scale = (2.0, 1, 1); parts.append(bpy.context.object)
    bpy.ops.mesh.primitive_cube_add(location=(-2, 0, 3.4)); w = bpy.context.object; w.scale = (4.5, 32, 0.35); w.rotation_euler = (0, 0, 0); parts.append(w)
    bpy.ops.mesh.primitive_cube_add(location=(-27, 0, 11)); f = bpy.context.object; f.scale = (4, 0.3, 6); parts.append(f)
    for s in (-1, 1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=1.5, depth=5.5, location=(4, s * 9.5, 2.2), rotation=(0, math.radians(90), 0)); parts.append(bpy.context.object)
    for o in parts: o.data.materials.append(m)
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); ob = bpy.context.object; ob.name = 'plane'
    return ob


def camera(name, loc, target, lens=35):
    cam = bpy.data.cameras.new(name); cam.lens = lens; cam.clip_end = 20000
    ob = bpy.data.objects.new(name, cam); bpy.context.scene.collection.objects.link(ob); ob.location = loc
    tgt = bpy.data.objects.new(name + '_tgt', None); bpy.context.scene.collection.objects.link(tgt); tgt.location = target
    c = ob.constraints.new('TRACK_TO'); c.target = tgt; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
    bpy.context.scene.camera = ob; return ob, tgt


def render_settings(w, h, samples, path, threads=4):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True
    s.render.resolution_x, s.render.resolution_y = w, h; s.render.filepath = path
    s.render.threads_mode = 'FIXED'; s.render.threads = threads
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    s.cycles.max_bounces = 6; s.cycles.use_adaptive_sampling = True


MODEL = os.path.join(A, 'models', 'a350', 'scene.gltf')
LIVERY = os.path.join(A, 'models', 'a350', 'textures', 'airindia_baseColor.png')
GEAR_CONTACT = (0.75, 0.0, -9.23)      # model coords of the main-gear ground contact (measured)


def load_plane():
    """The Sketchfab A350 (CC-BY, Newbie99999993) in the Air India repaint, parented to an Empty whose origin is the
    main-gear contact point (so pitching the Empty rotates the aircraft about its main wheels, as in a real rotation)."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=MODEL)
    new = [o for o in bpy.data.objects if o not in before]
    livery = bpy.data.images.load(LIVERY, check_existing=True)
    for m in {s.material for o in new if o.type == 'MESH' for s in o.material_slots if s.material}:
        for n in m.node_tree.nodes:
            if n.type == 'TEX_IMAGE' and n.image and 'baseColor' in n.image.name: n.image = livery
    for m in {s.material for o in new if o.type == 'MESH' for s in o.material_slots if s.material}:
        b = m.node_tree.nodes.get('Principled BSDF')
        if b:   # fresh airliner paint: glossy with a light clear coat
            b.inputs['Roughness'].default_value = 0.28
            if 'Coat Weight' in b.inputs: b.inputs['Coat Weight'].default_value = 0.35
    root = bpy.data.objects.new('plane', None); bpy.context.scene.collection.objects.link(root)
    for o in new:
        if o.parent is None:
            o.parent = root; o.location = tuple(o.location[i] - GEAR_CONTACT[i] for i in range(3))
    return root


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--test'); ap.add_argument('--sky', default='day'); ap.add_argument('--shot', default='lineup')
    ap.add_argument('--rot', type=float, default=0.0); ap.add_argument('--w', type=int, default=960); ap.add_argument('--h', type=int, default=540)
    ap.add_argument('--samples', type=int, default=32)
    a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
    reset(); img = build_world(a.sky, a.rot); print('sun az/el', sun_direction(img, a.rot)); build_airport(a.sky)
    p = load_plane() if os.path.exists(LIVERY) else stand_in_plane(); p.location = (THR + 40, 0, 0)
    if a.shot == 'lineup':
        camera('cam', (THR - 140, -95, 48), (THR + 120, 0, 4), lens=28)
    elif a.shot == 'lowrunway':
        camera('cam', (THR + 260, 18, 1.2), (THR + 40, 0, 7), lens=24)
    elif a.shot == 'side':        # 3/4 front from the right, eye level: titles, engine, nose
        camera('cam', (THR + 40 + 62, -48, 4.0), (THR + 40 + 8, 0, 6.5), lens=40)
    elif a.shot == 'tail':        # low from the left, looking up at the fin
        camera('cam', (THR + 40 - 52, 30, 2.0), (THR + 40 - 30, 0, 11), lens=35)
    render_settings(a.w, a.h, a.samples, os.path.abspath(a.test))
    bpy.ops.render.render(write_still=True); print('wrote', a.test)
