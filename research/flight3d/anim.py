"""Flight 3D: the animated film. Builds the airport (scene.py), the Air India A350, eight camera shots cut on the
existing sound mix (research/flight/build_audio.py timeline), and saves one self-contained .blend for Colab.

  bvenv/bin/python research/flight3d/anim.py --save research/flight3d/flight3d.blend
  bvenv/bin/python research/flight3d/anim.py --stills out/flight3d/shots   (one test frame per shot, CPU)

Timeline (s, 30 fps, 38.5 s = 1155 frames)
  S1 0.0–5.0   taxi onto the runway, drone from behind           S5 16.5–21.5 rotation + liftoff toward a ground camera
  S2 5.0–9.5   close pass: titles, engine fan turning              S6 21.5–24.5 cruise above the clouds
  S3 9.5–13.0  head-on telephoto, engines spool up                 S7 24.5–33.0 approach, flare, touchdown (30.5) with tyre smoke
  S4 13.0–16.5 mid-roll, rushing past a runway-edge camera         S8 33.0–38.5 rollout, tracking car alongside; fade
Motion: takeoff a = 2.8 m/s², rotate 3.5°/s at ~72 m/s, liftoff at 7°, gear up 2.2 s; approach 70 m/s on 3°,
flare from 15 m, main-gear touchdown, de-rotation, 3 m/s² deceleration.
"""
import math, os, sys
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import scene as S

FPS, LEN = 30, 1155
THR = S.THR
GC = Vector(S.GEAR_CONTACT)
def F(t): return int(round(t * FPS)) + 1          # time (s) -> frame
def sm(u): u = max(0.0, min(1.0, u)); return u * u * (3 - 2 * u)


# ---------------- the plane state for every frame ----------------
def state(t):
    """-> (x, y, z, pitch°, gear 0..1, fan rev/s, landing lights, flaps)"""
    if t < 5.0:                                    # S1: lining up, slow roll on the centreline
        v = 3.5 * (1 - sm((t - 3.6) / 1.4)); x = THR + 5 + 3.5 * min(t, 3.6) + 3.5 * 1.4 * 0.5 * sm((t - 3.6) / 1.4) * (t > 3.6)
        return (x, 0, 0, 0, 1, 4.0, 1, 1)
    if t < 9.5:                                    # S2: slow taxi past the camera (same spot, a later moment)
        return (THR - 180 + 6.0 * (t - 5.0), -190 + 0, 0, 0, 1, 4.5, 1, 1)
    if t < 13.0:                                   # S3: standing on the line, spooling up, brakes off at 12.0
        tt = max(0.0, t - 12.0); return (THR + 40 + 1.4 * tt * tt, 0, 0, 0, 1, 4.5 + 9 * sm((t - 10.0) / 2.0), 1, 1)
    if t < 16.5:                                   # S4: mid-roll (a later moment), 50 -> 60 m/s
        tt = t - 13.0; return (THR + 700 + 50 * tt + 1.4 * tt * tt, 0, 0, 0, 1, 15, 1, 1)
    if t < 21.5:                                   # S5: rotation at 17.0, liftoff 19.0
        tt = t - 16.5; x = THR + 1350 + 72 * tt + 1.0 * tt * tt
        pitch = min(12.5, max(0.0, (t - 17.0) * 3.5))
        z = 0.0 if t < 19.0 else 1.8 * (t - 19.0) ** 2 + 0.6 * (t - 19.0)
        if t >= 20.4: z = 1.8 * 1.4 ** 2 + 0.6 * 1.4 + (t - 20.4) * (2 * 1.8 * 1.4 + 0.6)   # steady climb after 20.4
        return (x, 0, z, pitch, 1 - sm((t - 19.9) / 2.2), 15, 1, 1)
    if t < 24.5:                                   # S6: cruise
        return (0.0, 0.0, 2600.0, 2.0, 0, 13, 0, 0)
    TD = 30.5
    if t < 33.0 or True:                           # S7 + S8 share one continuous landing
        V0 = 70.0
        if t < TD: x = THR + 380 - V0 * (TD - t)
        elif t < TD + 1.0: x = THR + 380 + V0 * (t - TD)
        else: tt = t - TD - 1.0; x = THR + 380 + V0 * 1.0 + V0 * tt - 1.5 * tt * tt
        F0 = TD - 2.2; slope = math.tan(math.radians(3.0)) * V0     # 3.67 m/s descent
        if t < F0: z = 15.0 + slope * (F0 - t)
        elif t < TD:                                # Hermite flare: 15 m, −3.67 m/s  ->  0 m, −0.6 m/s
            h = TD - F0; u = (t - F0) / h; a0, m0, m1 = 15.0, -slope * h, -0.6 * h
            z = (2 * u ** 3 - 3 * u ** 2 + 1) * a0 + (u ** 3 - 2 * u ** 2 + u) * m0 + (u ** 3 - u ** 2) * m1
        else: z = 0.0
        pitch = 2.5 if t < F0 else (2.5 + 3.5 * sm((t - F0) / (TD - F0)) if t < TD else 6.0 * (1 - sm((t - TD - 0.8) / 1.5)))
        return (x, 0, max(0.0, z), pitch, 1, 9 if t < TD + 0.6 else 12, 1, 1)


# ---------------- build ----------------
def build(sky='day'):
    S.reset(); S.build_world(sky, 0.0); S.build_airport(sky)
    bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'   # per-frame keys, straight lines between
    plane = S.load_plane()
    sc = bpy.context.scene; sc.frame_start, sc.frame_end = 1, LEN; sc.render.fps = FPS
    meshes = [o for o in plane.children_recursive if o.type == 'MESH']
    # --- split landing gear out of the mixed mesh (Object_20) so it can retract ---
    gear_main, gear_nose = [], []
    for nm in ('Object_20', 'Object_23', 'Object_26'):      # gear, doors and struts are spread over three meshes
        src = bpy.data.objects[nm]
        bpy.ops.object.select_all(action='DESELECT'); src.select_set(True); bpy.context.view_layer.objects.active = src
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
        keep = []
        for o in list(bpy.context.selected_objects):
            bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
            zmin = min(p.z for p in bb) - plane.location.z; zc = sum(p.z for p in bb) / 8 - plane.location.z
            yc = sum(p.y for p in bb) / 8 - plane.location.y; xc = sum(p.x for p in bb) / 8 - plane.location.x
            ext = max(max(p[i] for p in bb) - min(p[i] for p in bb) for i in range(3))
            if (zmin < 2.25 and zc < 3.5 and abs(yc) < 7.5) or \
               (ext < 1.6 and zmin < 3.8 and zc < 4.2 and 3.0 < abs(yc) < 6.0 and abs(xc) < 3):   # + gear-bay braces/actuators
                (gear_nose if xc > 20 else gear_main).append(o)
            else:
                keep.append(o)
        bpy.ops.object.select_all(action='DESELECT')            # put the rest back together as one mesh
        for o in keep: o.select_set(True)
        bpy.context.view_layer.objects.active = keep[0]; bpy.ops.object.join(); keep[0].name = nm
    for nm in ('Object_14', 'Object_17'):                     # wheel meshes
        o = bpy.data.objects[nm]; xc = sum((o.matrix_world @ Vector(c)).x for c in o.bound_box) / 8 - plane.location.x
        (gear_nose if xc > 20 else gear_main).append(o)
    print('gear parts: main', len(gear_main), 'nose', len(gear_nose))
    pivots = {}
    for name, grp, up in [('gear_main', gear_main, 3.6), ('gear_nose', gear_nose, 2.6)]:
        e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); e.parent = plane
        for o in grp:
            mw = o.matrix_world.copy(); o.parent = e; o.matrix_world = mw
        pivots[name] = (e, up)
    # --- engine fans (Object_8 port? / Object_11): spin about the engine axis ---
    fans = []
    for nm in ('Object_8', 'Object_11'):
        o = bpy.data.objects[nm]; bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
        cen = sum(bb, Vector()) / 8
        e = bpy.data.objects.new('fan_' + nm, None); sc.collection.objects.link(e); e.parent = plane
        e.matrix_world.translation = cen
        mw = o.matrix_world.copy(); o.parent = e; o.matrix_world = mw; fans.append(e)
    # --- lights: beacons (red, top + belly), strobes (white, wingtips), nav (red port, green starboard), landing ---
    def lamp(name, kind, col, local, energy, size=0.05, rot=None, spot=None):
        L = bpy.data.lights.new(name, kind); L.color = col; L.energy = energy
        if kind == 'POINT': L.shadow_soft_size = size
        if spot: L.spot_size = math.radians(spot); L.spot_blend = 0.6
        ob = bpy.data.objects.new(name, L); sc.collection.objects.link(ob); ob.parent = plane
        ob.location = Vector(local) - GC
        if rot: ob.rotation_euler = rot
        return ob
    beacons = [lamp('beacon_top', 'POINT', (1, 0.1, 0.05), (4.0, 0, -0.15), 0), lamp('beacon_belly', 'POINT', (1, 0.1, 0.05), (4.0, 0, -7.05), 0)]
    strobes = [lamp('strobe_p', 'POINT', (1, 1, 1), (-13.4, 32.3, -0.4), 0), lamp('strobe_s', 'POINT', (1, 1, 1), (-13.4, -32.3, -0.4), 0)]
    lamp('nav_p', 'POINT', (1, 0.05, 0.05), (-12.9, 32.4, -0.6), 40); lamp('nav_s', 'POINT', (0.05, 1, 0.2), (-12.9, -32.4, -0.6), 40)
    landing = [lamp('land_p', 'SPOT', (1, 0.95, 0.85), (13.0, 3.2, -5.4), 0, rot=(0, math.radians(-92), 0), spot=26),
               lamp('land_s', 'SPOT', (1, 0.95, 0.85), (13.0, -3.2, -5.4), 0, rot=(0, math.radians(-92), 0), spot=26)]
    # --- tyre smoke puffs for the touchdown ---
    smoke_mat = bpy.data.materials.new('tyre_smoke'); smoke_mat.use_nodes = True; nt = smoke_mat.node_tree; N, Lk = nt.nodes, nt.links
    out = N['Material Output']; b = N['Principled BSDF']; b.inputs['Base Color'].default_value = (0.86, 0.85, 0.83, 1); b.inputs['Roughness'].default_value = 1
    lw = N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.35
    inv = N.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0; Lk.new(lw.outputs['Facing'], inv.inputs[1])
    pw = N.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 2.2; Lk.new(inv.outputs[0], pw.inputs[0])
    am = N.new('ShaderNodeAttribute'); am.attribute_type = 'OBJECT'; am.attribute_name = 'puff_alpha'
    mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; Lk.new(pw.outputs[0], mul.inputs[0]); Lk.new(am.outputs['Fac'], mul.inputs[1])
    Lk.new(mul.outputs[0], b.inputs['Alpha'])
    puffs = []
    TD = 30.5
    for side in (-1, 1):
        for k in range(7):
            t0 = TD + k * 0.05
            x0 = state(t0)[0] - 1.5
            bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=1.0, location=(x0, side * 5.0, 0.6))
            p = bpy.context.object; p.data.materials.append(smoke_mat); p['puff_alpha'] = 0.0; puffs.append((p, t0, side))
            for poly in p.data.polygons: poly.use_smooth = True
    # ---------------- keyframes ----------------
    for f in range(1, LEN + 1):
        t = (f - 1) / FPS
        x, y, z, pitch, gear, fan, lights, flaps = state(t)
        plane.location = (x, y, z); plane.rotation_euler = (0, -math.radians(pitch), 0)
        plane.keyframe_insert('location', frame=f); plane.keyframe_insert('rotation_euler', frame=f)
        for name, (e, up) in pivots.items():
            e.location = (0, 0, up * (1 - gear))
            e.scale = (1, 1, 1) if gear >= 0.03 else (1e-4, 1e-4, 1e-4)     # stowed: collapse (an Empty's hide does not hide children)
            e.keyframe_insert('location', frame=f); e.keyframe_insert('scale', frame=f)
        for e in fans:
            e.rotation_euler = (2 * math.pi * fan * t, 0, 0); e.keyframe_insert('rotation_euler', frame=f)
        bphase = (t * 1.0) % 1.0; bon = 1.0 if bphase < 0.12 else 0.0
        for L in beacons: L.data.energy = 300 * bon; L.data.keyframe_insert('energy', frame=f)
        sp = (t * 1.1) % 1.0; son = 1.0 if (sp < 0.04 or 0.12 < sp < 0.16) else 0.0
        for L in strobes: L.data.energy = 4000 * son; L.data.keyframe_insert('energy', frame=f)
        for L in landing: L.data.energy = 2.0e5 * lights; L.data.keyframe_insert('energy', frame=f)
        for p, t0, side in puffs:
            age = t - t0
            if age < 0 or age > 3.2: a, s = 0.0, 0.01
            else: a, s = 0.75 * math.exp(-age * 1.1), 0.8 + 5.5 * (1 - math.exp(-age * 1.6))
            p['puff_alpha'] = a; p.scale = (s * 1.4, s, s * 0.75); p.location.z = 0.6 + s * 0.55; p.location.x = p.location.x
            p.hide_render = a < 0.005
            p.keyframe_insert('["puff_alpha"]', frame=f); p.keyframe_insert('scale', frame=f); p.keyframe_insert('location', frame=f)
            p.keyframe_insert('hide_render', frame=f)
    # ---------------- cameras, bound to markers ----------------
    cams = []
    def shot(name, t0, loc, target_fn, lens, shake=0.0, loc_fn=None):
        cam, tgt = S.camera(name, loc if loc is not None else loc_fn(t0), (0, 0, 0), lens=lens)
        cam.data.dof.use_dof = False
        for f in range(F(t0), min(LEN, F(t0) + int(9.0 * FPS)) + 1):
            t = (f - 1) / FPS
            tgt.location = target_fn(t); tgt.keyframe_insert('location', frame=f)
            if loc_fn: cam.location = loc_fn(t)
            else: cam.location = loc
            if shake:
                cam.location = Vector(cam.location) + Vector((0, math.sin(t * 31) * shake, math.sin(t * 43) * shake * 0.7))
            cam.keyframe_insert('location', frame=f)
        m = sc.timeline_markers.new(name, frame=F(t0)); m.camera = cam; cams.append(cam)
    P = lambda t, dx=0, dz=5: Vector((state(t)[0] + dx, state(t)[1], state(t)[2] + dz))
    shot('S1_lineup', 0.0, None, lambda t: P(t, 20, 4), 30, loc_fn=lambda t: Vector((THR - 120 + 6 * t, 70 - 3 * t, 46 - 3.2 * t)))
    shot('S2_pass', 5.0, (THR - 180 + 22, -190 - 42, 3.2), lambda t: P(t, 12, 6.5), 45)
    shot('S3_headon', 9.5, (THR + 40 + 420, 2.5, 3.0), lambda t: P(t, 10, 6.5), 120, shake=0.02)
    shot('S4_roll', 13.0, (THR + 700 + 120, -34, 1.1), lambda t: P(t, 18, 5.5), 28, shake=0.03)
    shot('S5_liftoff', 16.5, (THR + 1350 + 72 * 2.5 + 330, -21, 1.6), lambda t: P(t, 22, 6.0), 40, shake=0.02)
    shot('S6_cruise', 21.5, None, lambda t: P(t, 6, 4), 50, loc_fn=lambda t: Vector((-62 + 4 * (t - 21.5), -58 + 6 * (t - 21.5), 2600 + 8 - 1.5 * (t - 21.5))))
    shot('S7_touchdown', 24.5, (THR + 380 + 55, -40, 1.4), lambda t: P(t, 14, 5.5), 30, shake=0.015)
    shot('S8_rollout', 33.0, None, lambda t: P(t, 8, 5.5), 35,
         loc_fn=lambda t: Vector((state(t)[0] + 20 - 9 * (t - 33.0), -58, 4.0)))
    # ---------------- render settings (Colab T4 defaults) ----------------
    S.render_settings(1920, 1080, 64, '//frames/f_')
    sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.5
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 95
    sc.render.use_overwrite = False; sc.render.use_placeholder = True      # resumable: skips frames already on disk
    sc.cycles.device = 'GPU'
    return sc


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    sc = build()
    if '--save' in args:
        path = os.path.abspath(args[args.index('--save') + 1])
        bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=path, compress=True); print('saved', path)
    if '--stills' in args:
        outd = os.path.abspath(args[args.index('--stills') + 1]); os.makedirs(outd, exist_ok=True)
        times = [float(x) for x in args[args.index('--times') + 1].split(',')] if '--times' in args else [2.5, 7.0, 11.5, 14.6, 20.6, 23.0, 30.6, 35.0]
        sc.cycles.device = 'CPU'; sc.render.resolution_x, sc.render.resolution_y = 960, 540; sc.cycles.samples = 24
        sc.render.use_overwrite = True; sc.render.use_placeholder = False; sc.render.image_settings.file_format = 'PNG'
        for t in times:
            f = F(t); sc.frame_set(f); sc.render.filepath = os.path.join(outd, f's_{t:05.1f}.png')
            bpy.ops.render.render(write_still=True); print('still', t, f)
