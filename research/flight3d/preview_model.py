"""Import a .gltf into Blender, report its size/orientation, render 3 studio views (side, 3/4 front, top)."""
import bpy, sys, os, math
from mathutils import Vector
args = sys.argv[sys.argv.index('--') + 1:]; src, out = args[0], args[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
mn = Vector([min(p[i] for p in pts) for i in range(3)]); mx = Vector([max(p[i] for p in pts) for i in range(3)])
print('BOUNDS min', tuple(round(v, 2) for v in mn), 'max', tuple(round(v, 2) for v in mx), 'size', tuple(round(v, 2) for v in mx - mn))
c = (mn + mx) / 2; L = max(mx - mn)
w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.55, 0.62, 0.72, 1)
s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 16; s.cycles.use_denoising = True; s.render.resolution_x, s.render.resolution_y = 640, 360
s.view_settings.view_transform = 'AgX'
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 4; so = bpy.data.objects.new('sun', sun); s.collection.objects.link(so); so.rotation_euler = (math.radians(40), 0, math.radians(30))
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co; cam.clip_end = L * 20
tg = bpy.data.objects.new('t', None); s.collection.objects.link(tg); tg.location = c
k = co.constraints.new('TRACK_TO'); k.target = tg; k.track_axis = 'TRACK_NEGATIVE_Z'; k.up_axis = 'UP_Y'
views = {'x': c + Vector((L * 1.3, 0, 0)), 'y': c + Vector((0, -L * 1.3, 0)), 'z': c + Vector((0.01, 0, L * 1.3)), 'q': c + Vector((L * 0.8, -L * 0.8, L * 0.35))}
for name, p in views.items():
    co.location = p; s.render.filepath = f'{out}_{name}.png'; bpy.ops.render.render(write_still=True)
