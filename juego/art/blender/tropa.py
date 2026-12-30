# Portraits of the troops for the panels, from the figures that walk on the field:
#   blender -b -P tropa.py -- <figures directory> <output directory> [name…]
# Leaves <name>.png and <name>_m.png, whose red takes the colour of the faction and whose green is the coat of the
# horse. tools/tropa.mjs puts them on the sheets. SAMPLES=16 is enough to try things.
import sys, os, math
import bpy
from mathutils import Matrix, Vector
ART, OUT, *ONLY = sys.argv[sys.argv.index('--') + 1:]; SAMPLES = int(os.environ.get('SAMPLES', 96)); PX = 352
# figure, clip, second, turn, width of the picture, middle of the picture (across, up), and the horse with its clip
WHO = {
    'peon': ('peon', 'idle', 1.2, .5, .8, (-.04, 1.42), None),
    'lancero': ('lancero', 'idle', .6, .42, .84, (-.02, 1.49), None),
    'fusilero': ('fusilero', 'shoot', .0, .95, .84, (.1, 1.45), None),
    'jinete': ('jinete', 'attack', .2, .75, 1.72, (.08, 1.74), ('caballo', 'run', .12)),
    'lanza': ('lanza', 'walk', .2, .75, 1.72, (.08, 1.74), ('caballo', 'run', .12)),
}
# Nobody dyes this one: a poncho of indigo and a bay horse.
WORN = {'lanza': ((.1, .14, .33), (.35, .11, .04))}
def model(name, clip, at):
    """A figure in one of its poses: its skeleton and its mesh."""
    before = set(bpy.data.objects); known = set(bpy.data.actions); bpy.ops.import_scene.gltf(filepath=f'{ART}/{name}.glb'); new = [o for o in bpy.data.objects if o not in before]
    arm = next(o for o in new if o.type == 'ARMATURE'); mesh = next(o for o in new if o.type == 'MESH' and o.name.startswith(name + '_0'))
    for o in new:
        if o not in (arm, mesh): bpy.data.objects.remove(o)
    act = next(a for a in bpy.data.actions if a not in known and a.name.split('.')[0].removesuffix('_' + arm.name.split('.')[0]) == clip)
    for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
    arm.animation_data.action = act; arm.animation_data.action_slot = act.slots[0]; return arm, mesh, at
def dress(mesh, coat, worn):
    """The painted texture, darker where the light does not reach, and the mask of what gets dyed."""
    m = mesh.active_material; n, l = m.node_tree.nodes, m.node_tree.links; image = next(x.image for x in n if x.type == 'TEX_IMAGE'); n.clear()
    out = n.new('ShaderNodeOutputMaterial'); skin = n.new('ShaderNodeBsdfPrincipled'); tex = n.new('ShaderNodeTexImage'); tex.image = image; col = n.new('ShaderNodeVertexColor'); col.layer_name = mesh.data.color_attributes[0].name
    parts = n.new('ShaderNodeSeparateColor'); l.new(col.outputs[0], parts.inputs[0]); dark = n.new('ShaderNodeMapRange'); dark.inputs['To Min'].default_value = .45; l.new(parts.outputs[2], dark.inputs[0])
    mul = n.new('ShaderNodeVectorMath'); mul.operation = 'SCALE'; l.new(tex.outputs[0], mul.inputs[0]); l.new(dark.outputs[0], mul.inputs['Scale']); own = n.new('ShaderNodeMix'); own.data_type = 'RGBA'; own.blend_type = 'MULTIPLY'; own.inputs[7].default_value = (*(worn or (1, 1, 1)), 1); l.new(parts.outputs[1], own.inputs['Factor']); l.new(mul.outputs[0], own.inputs[6]); l.new(own.outputs[2], skin.inputs['Base Color']); skin.inputs['Roughness'].default_value = .72; skin.inputs['Specular IOR Level'].default_value = .35
    bump = n.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .35; bump.inputs['Distance'].default_value = .006; l.new(tex.outputs[0], bump.inputs['Height']); l.new(bump.outputs[0], skin.inputs['Normal'])
    flat = n.new('ShaderNodeCombineColor'); worn or l.new(parts.outputs[0], flat.inputs[0]); coat and not worn and l.new(parts.outputs[1], flat.inputs[1]); mask = n.new('ShaderNodeEmission'); l.new(flat.outputs[0], mask.inputs[0]); l.new(skin.outputs[0], out.inputs[0]); return l, out, skin, mask
def lamp(kind, way, energy, color, angle):
    d = bpy.data.lights.new('l', 'SUN'); d.energy = energy; d.color = color; d.angle = angle; o = bpy.data.objects.new('l', d); bpy.context.scene.collection.objects.link(o); o.rotation_euler = Vector(way).to_track_quat('Z', 'Y').to_euler()
os.makedirs(OUT, exist_ok=True)
for name in ONLY or WHO:
    who, clip, at, turn, wide, (cx, cz), horse = WHO[name]; bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.fps = 30; cast = [model(who, clip, at)]
    if horse: cast.append(model(*horse))
    def pose(k): f = cast[k][2] * 30; s.frame_set(int(f), subframe=f % 1); bpy.context.view_layer.update()
    def freeze(k):
        """The mesh as it stands, without a skeleton."""
        pose(k); arm, mesh, _ = cast[k]; g = bpy.context.evaluated_depsgraph_get(); e = mesh.evaluated_get(g); d = bpy.data.meshes.new_from_object(e, preserve_all_data_layers=True, depsgraph=g); d.transform(mesh.matrix_world); o = bpy.data.objects.new('body', d); s.collection.objects.link(o); return o
    bodies = [freeze(0)]
    if horse:
        bodies.append(freeze(1)); arm = cast[1][0]; b = arm.pose.bones['silla']; seat = arm.matrix_world @ b.matrix @ b.bone.matrix_local.inverted() @ Matrix.Translation(b.bone.head_local); bodies[0].data.transform(seat)
    for arm, mesh, _ in cast: bpy.data.objects.remove(mesh); bpy.data.objects.remove(arm)
    looks = [dress(o, k > 0, WORN[name][k] if name in WORN else None) for k, o in enumerate(bodies)]
    for o in bodies: o.data.transform(Matrix.Rotation(turn, 4, 'Z'))
    lamp('sun', (-20, -26, 26), 4.2, (1, .93, .82), .05); lamp('sun', (14, -30, 4), 1.5, (.85, .9, 1), .5); lamp('sun', (12, 26, 14), 3.2, (.95, .95, 1), .1)
    w = s.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .72, .9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = wide; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); d = Vector((0, -math.cos(.16), math.sin(.16))); o.location = Vector((cx, 0, cz)) + d * 30; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); s.camera = o
    r = s.render; r.engine = 'CYCLES'; s.cycles.device = 'CPU'; r.resolution_x = r.resolution_y = PX; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
    s.cycles.samples = SAMPLES; s.cycles.use_denoising = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .5; r.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
    for l, out, skin, mask in looks: l.new(mask.outputs[0], out.inputs[0])
    s.cycles.samples = 16; s.cycles.use_denoising = False; s.view_settings.view_transform = 'Raw'; s.view_settings.look = 'None'; s.view_settings.exposure = 0; r.filepath = f'{OUT}/{name}_m.png'; bpy.ops.render.render(write_still=True); print('##', name, flush=True)
