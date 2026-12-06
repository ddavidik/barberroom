"""Build Filas v2 with connected anatomy, a power grip and reusable animation clips.

Run with Blender --background --factory-startup --python scripts/build-filas.py.
Front/back projection is an intentional first-pass UV approach, not a 3D scan.
"""

import bpy
import bmesh
import math
import sys
import os
from pathlib import Path
from mathutils import Vector, Matrix, Quaternion

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets/filas"
NEUTRAL = os.environ.get('FILAS_NEUTRAL') == '1'
VERSION = "v3" if NEUTRAL else "v2"
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
S = 1 / 540


def pos(x, v, depth=0):
    return Vector(((x - 340) * S, depth * S, (1150 - v) * S))


def material(name, color, metallic=0, roughness=0.8, texture=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Specular IOR Level"].default_value = 0.2
    if texture:
        image = bpy.data.images.load(str(texture), check_existing=True)
        image.pack()
        node = mat.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = image
        mat.node_tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
    return mat


body_mat = material("Filas painted clothing and tattoos", (1, 1, 1), texture=OUT / "references/body-turnaround.png")
head_mat = material("Filas likeness portrait", (1, 1, 1), texture=OUT / "references/head-turnaround.png")
skin = material("Hands skin", (0.52, 0.30, 0.18))
gold = material("Trimmer brushed gold", (0.85, 0.53, 0.13), 0.8, 0.27)
black = material("Trimmer grip", (0.019, 0.021, 0.023), 0.3, 0.45)
steel = material("Trimmer steel blades", (0.42, 0.45, 0.48), 0.9, 0.25)
parts = []


def mesh_obj(name, verts, faces, mat, bone, uv_mode="body"):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    if uv_mode:
        uv = mesh.uv_layers.new(name="Painted projection")
        for poly in mesh.polygons:
            front = poly.normal.y <= 0
            for li in poly.loop_indices:
                p = mesh.vertices[mesh.loops[li].vertex_index].co
                x, v = p.x / S + 340, 1150 - p.z / S
                if uv_mode in ("head", "neck"):
                    hx = (x - 340) / 0.207 + 420
                    hv = (v - 70) / 0.207 + 64
                    if uv_mode == "neck":
                        hv = 760 + (v - 204) * 4.2
                    u = hx if front else 1115 - (hx - 420)
                    uv.data[li].uv = (u / 1536, 1 - hv / 1024)
                else:
                    u = x if front else 925 - (x - 340)
                    uv.data[li].uv = (u / 1254, 1 - v / 1254)
    group = obj.vertex_groups.new(name=bone)
    group.add(list(range(len(verts))), 1, "REPLACE")
    parts.append(obj)
    return obj


def tube(name, rows, bone, mat=body_mat, segments=20, uv_mode="body"):
    # Rows are screen-space center x, height v, width radius, depth radius, depth offset.
    verts, faces = [], []
    for i, (x, v, width, depth, cy) in enumerate(rows):
        prev = rows[max(0, i-1)]
        nxt = rows[min(len(rows)-1, i+1)]
        axis = Vector((nxt[0]-prev[0], 0, prev[1]-nxt[1])).normalized()
        side = Vector((-axis.z, 0, axis.x))
        for j in range(segments):
            a = j * math.tau / segments
            verts.append(pos(x, v, cy) + side * width * math.sin(a) * S + Vector((0, -depth*math.cos(a)*S, 0)))
    for i in range(len(rows)-1):
        for j in range(segments):
            a = i*segments+j
            b = i*segments+(j+1)%segments
            c = b+segments
            d = a+segments
            faces.extend([(a, b, c), (a, c, d)])
    faces.append(tuple(reversed(range(segments))))
    faces.append(tuple((len(rows)-1)*segments+j for j in range(segments)))
    obj = mesh_obj(name, verts, faces, mat, bone, uv_mode)
    # Recalculate outside normals before assigning front/back UVs on later meshes.
    return obj


# Torso silhouette, loose workwear proportions, fully closed back.
tube("Vest and shirt", [(340,222,39,32,0),(340,240,92,49,0),(340,258,112,60,0),
     (340,310,105,63,0),(340,380,109,65,0),(340,455,119,65,0),
     (340,520,124,64,0),(340,577,126,64,0),(340,610,123,61,0)], "chest", segments=32)
tube("Shirt hem", [(340,572,122,61,0),(340,592,124,62,0),(340,617,123,61,0)], "chest", segments=32)
tube("Shorts waist", [(340,610,121,60,0),(340,635,124,61,0),(340,649,124,60,0)], "root", segments=24)
for name, rows in [
    ("Right shorts", [(276,640,64,61,0),(274,690,62,59,0),(267,758,59,56,0)]),
    ("Left shorts", [(403,640,61,61,0),(405,690,59,59,0),(410,758,60,56,0)]),
    ("Right sock", [(234,933,26,27,0),(233,961,24,25,0),(232,1010,22,23,0),(232,1040,22,24,0)]),
    ("Left sock", [(437,935,27,27,0),(439,971,24,25,0),(440,1020,22,23,0),(441,1040,22,24,0)]),
]:
    tube(name, rows, "root")

# Shoe volumes project purple panels at the front and inferred heels at the back.
for name, rows in [
    ("Right sneaker",[(232,1018,16,39,2),(230,1048,31,59,-10),(215,1080,50,75,-22),(199,1112,65,78,-26),(194,1135,61,75,-24),(193,1143,48,65,-22)]),
    ("Left sneaker",[(437,1020,17,39,2),(439,1050,32,59,-10),(451,1080,48,75,-22),(464,1110,62,78,-26),(469,1137,60,75,-24),(470,1145,46,65,-22)]),
]:
    tube(name, rows, "root", segments=24)

# Sleeve volumes are fused to the shirt before skinning in rebuild_anatomy.
tube("Right sleeve", [(249,252,25,39,0),(232,277,32,42,0),(214,323,38,44,0),(194,391,38,42,0)], "upper_arm.R")
tube("Left sleeve", [(431,252,25,39,0),(448,277,32,42,0),(471,323,38,44,0),(493,391,38,42,0)], "upper_arm.L")

sys.path.insert(0, str(ROOT / "scripts"))
from filas_anatomy import rebuild_anatomy
idle_upper_direction, idle_lower_direction = rebuild_anatomy(
    parts, ROOT, pos, body_mat, head_mat, skin, gold, steel, black, neutral=NEUTRAL
)
if NEUTRAL:
    from filas_portrait import bake_portrait
    bake_portrait(parts,ROOT)

# A true armature is exported with the mesh and two baked animation clips.
bpy.ops.object.armature_add(location=(0,0,0))
rig=bpy.context.object
rig.name="Filas_Rig"
bpy.ops.object.mode_set(mode="EDIT")
rig.data.edit_bones.remove(rig.data.edit_bones[0])
bones={
    "root": (pos(340,620),pos(340,480),None),
    "chest": (pos(340,480),pos(340,245),"root"),
    "head": (pos(340,245),pos(340,100),"chest"),
    "upper_arm.R": (pos(232,287),pos(175,444),"chest"),
    "forearm.R": (pos(175,444),pos(134,568),"upper_arm.R"),
    "hand.R": (pos(134,568),pos(120,610),"forearm.R"),
    "upper_arm.L": (pos(448,287),pos(515,477),"chest"),
}
for name,(start,end,parent) in bones.items():
    b=rig.data.edit_bones.new(name); b.head=start; b.tail=end
    if parent: b.parent=rig.data.edit_bones[parent]
bpy.ops.object.mode_set(mode="OBJECT")
for obj in parts:
    mod=obj.modifiers.new("Filas skeleton", "ARMATURE"); mod.object=rig
    obj.parent=rig


def point_bone(name,start,end):
    pb=rig.pose.bones[name]
    # Match each bone's rest roll, preserving a stable wrist orientation.
    rest=rig.data.bones[name]
    delta=(rest.tail_local-rest.head_local).rotation_difference(end-start)
    rotation=delta.to_matrix().to_4x4() @ rest.matrix_local.to_quaternion().to_matrix().to_4x4()
    rotation.translation=start
    pb.matrix=rotation
    bpy.context.view_layer.update()


def pose_arm(progress,breath=0):
    if NEUTRAL:
        for side,direction in [('R',Vector((-.55,0,-.835))),('L',Vector((.55,0,-.835)))]:
            name='upper_arm.'+side
            start,end,_=bones[name]
            point_bone(name,start,start+direction.normalized()*(end-start).length)
            if side=='R':
                elbow=rig.pose.bones[name].tail.copy()
                length=(bones['forearm.R'][1]-bones['forearm.R'][0]).length
                point_bone('forearm.R',elbow,elbow+direction.normalized()*length)
        rig.pose.bones['chest'].rotation_mode='XYZ'
        rig.pose.bones['chest'].rotation_euler.y=breath
        return
    shoulder=pos(232,287)
    rest_upper=(bones["upper_arm.R"][1]-shoulder).length
    rest_lower=(bones["forearm.R"][1]-bones["forearm.R"][0]).length
    idle_upper=idle_upper_direction
    select_upper=Vector((-.05,-.90,-.43)).normalized()
    upper=idle_upper.lerp(select_upper,progress).normalized()
    elbow=shoulder+upper*rest_upper
    idle_lower=idle_lower_direction
    select_lower=Vector((.13,-.99,.05)).normalized()
    lower=idle_lower.lerp(select_lower,progress).normalized()
    wrist=elbow+lower*rest_lower
    point_bone("upper_arm.R",shoulder,elbow)
    point_bone("forearm.R",elbow,wrist)
    left_start=bones["upper_arm.L"][0]
    left_length=(bones["upper_arm.L"][1]-left_start).length
    point_bone("upper_arm.L",left_start,left_start+Vector((.14,.015,-1)).normalized()*left_length)
    point_bone("hand.R",wrist,wrist+lower*.082)
    current_rotation=(bones["forearm.R"][1]-bones["forearm.R"][0]).rotation_difference(lower)
    idle_rotation=(bones["forearm.R"][1]-bones["forearm.R"][0]).rotation_difference(idle_lower)
    tool_axis=current_rotation@idle_rotation.inverted()@Vector((0,0,1))
    wrist_turn=Quaternion().slerp(tool_axis.rotation_difference(Vector((0,-1,0))),progress)
    hand_pose=rig.pose.bones["hand.R"]
    rotated=wrist_turn.to_matrix().to_4x4()@hand_pose.matrix
    rotated.translation=wrist
    hand_pose.matrix=rotated
    pb=rig.pose.bones["chest"]
    pb.rotation_mode="XYZ"
    pb.rotation_euler.y=breath


scene=bpy.context.scene
scene.render.fps=30
for clip,frames in [("Idle",91),("Select",34)]:
    rig.animation_data_clear()
    for f in range(1,frames+1):
        for pb in rig.pose.bones:
            pb.matrix_basis=Matrix.Identity(4)
        bpy.context.view_layer.update()
        t=(f-1)/(frames-1)
        p=0 if clip=="Idle" else min(1,t/.75)**2*(3-2*min(1,t/.75))
        pose_arm(p,math.sin(t*math.tau)*.004 if clip=="Idle" else 0)
        for pb in rig.pose.bones:
            pb.keyframe_insert("location",frame=f,group=pb.name)
            pb.keyframe_insert("rotation_quaternion" if pb.rotation_mode == "QUATERNION" else "rotation_euler",frame=f,group=pb.name)
            pb.keyframe_insert("scale",frame=f,group=pb.name)
    action=rig.animation_data.action
    action.name=clip
    action.use_fake_user=True

rig.animation_data.action=None
for name in ["Idle","Select"]:
    track=rig.animation_data.nla_tracks.new(); track.name=name
    track.strips.new(name,1,bpy.data.actions[name])
    track.mute=True

bpy.ops.object.select_all(action="DESELECT")
rig.select_set(True)
for obj in parts: obj.select_set(True)
bpy.context.view_layer.objects.active=rig
# Export clips from actions; scene lighting is authored separately in the web card.
bpy.ops.export_scene.gltf(filepath=str(ROOT/f"public/models/filas-{VERSION}.glb"),export_format="GLB",
    use_selection=True,export_animations=True,export_animation_mode="ACTIONS",
    export_force_sampling=True,export_frame_range=False,export_skins=True,
    export_yup=True,export_lights=False,export_cameras=False)

# Blender review stage: transparent output, frontal card view and select-pose view.
world=bpy.data.worlds.new("Review world")
world.use_nodes=True
world.node_tree.nodes["Background"].inputs[0].default_value=(.19,.20,.23,1)
world.node_tree.nodes["Background"].inputs[1].default_value=.5
scene.world=world
def light(name,location,power,size,color):
    data=bpy.data.lights.new(name,"AREA");data.energy=power;data.shape="DISK";data.size=size;data.color=color
    obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj);obj.location=location
    obj.rotation_euler=(Vector((0,0,1.1))-obj.location).to_track_quat("-Z","Y").to_euler()
light("Soft neutral key",(-2,-4,4),240,4,(1,.94,.85))
light("Cool fill",(2,-3,2),110,3,(.80,.88,1))
light("Neutral rim",(-1,1,2.7),80,2,(1,1,1))
bpy.ops.object.camera_add(location=(0,-4.8,1.05))
camera=bpy.context.object;camera.name="Card camera"
camera.rotation_euler=(Vector((0,0,1.05))-camera.location).to_track_quat("-Z","Y").to_euler()
camera.data.type="ORTHO";camera.data.ortho_scale=2.35
scene.camera=camera
scene.render.engine="CYCLES";scene.cycles.samples=24
scene.render.resolution_x=760;scene.render.resolution_y=960;scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.view_settings.view_transform="Standard"
scene.render.image_settings.file_format="PNG"
for name,frame in [("Idle",1),("Select",29)]:
    rig.animation_data.action=bpy.data.actions[name]
    scene.frame_set(frame)
    scene.render.filepath=str(OUT/"previews"/(name.lower()+"-"+VERSION+".png"))
    bpy.ops.render.render(write_still=True)
rig.animation_data.action=bpy.data.actions["Idle"]
scene.frame_start=1;scene.frame_end=91;scene.frame_set(1)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.shading.type='MATERIAL'
            area.spaces.active.region_3d.view_location=(0,0,1.05)
            area.spaces.active.region_3d.view_distance=3
            area.spaces.active.region_3d.view_rotation=Quaternion((1,0,0),math.pi/2)
            area.spaces.active.region_3d.view_perspective='ORTHO'
bpy.ops.object.select_all(action='DESELECT')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/f"filas-{VERSION}.blend"))
print("FILAS_BUILD_COMPLETE",len(parts),"mesh objects")
