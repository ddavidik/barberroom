"""Check the exported GLB independently of the authoring scene in Blender."""
import bpy
import math
import json
import os
from pathlib import Path
from mathutils import Vector

root=Path(__file__).resolve().parents[1]
version=os.environ.get('FILAS_VERSION','v2')
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.context.scene.render.fps=30
bpy.ops.import_scene.gltf(filepath=str(root/f'public/models/filas-{version}.glb'))
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
assert {'head','upper_arm.R','forearm.R','hand.R','upper_arm.L'}.issubset(rig.pose.bones.keys())
actions={a.name:a for a in bpy.data.actions}
assert {'Idle','Select'}.issubset(actions),list(actions)
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
for obj in meshes:
    for vertex in obj.data.vertices:
        assert all(math.isfinite(c) for c in vertex.co),(obj.name,vertex.index)

def center(name):
    obj=bpy.data.objects[name]
    evaluated=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh=evaluated.to_mesh()
    p=sum((evaluated.matrix_world@v.co for v in mesh.vertices),Vector())/len(mesh.vertices)
    evaluated.to_mesh_clear()
    return p

report={}
for name,axis in [('Idle',Vector((0,0,1))),('Select',Vector((0,-1,0)))]:
    action=actions[name]
    rig.animation_data.action=action
    if action.slots:rig.animation_data.action_slot=action.slots[0]
    bpy.context.scene.frame_set(round(action.frame_range[1]) if name=='Select' else round(action.frame_range[0]))
    bpy.context.view_layer.update()
    if version=='v3':
        assert not any(o.name.startswith('Trimmer') for o in meshes)
        directions={}
        for side,sign in [('R',-1),('L',1)]:
            bone=rig.pose.bones['upper_arm.'+side]
            direction=(bone.tail-bone.head).normalized()
            expected=Vector((sign*.55,0,-.835)).normalized()
            assert direction.dot(expected)>.98,(side,list(direction))
            directions[side]=list(direction)
        report[name]={'frames':list(action.frame_range),'arm_directions':directions}
        continue
    tip=sum((center('Trimmer tooth %02d'%i) for i in range(13)),Vector())/13
    direction=(tip-center('Trimmer gold body')).normalized()
    alignment=direction.dot(axis)
    assert alignment>.85,(name,list(direction),alignment)
    report[name]={'frames':list(action.frame_range),'trimmer_axis':list(direction),'alignment':alignment}
report['mesh_objects']=len(meshes)
report['triangles']=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in meshes)
report['glb_bytes']=(root/f'public/models/filas-{version}.glb').stat().st_size
(root/f'assets/filas/verification-{version}.json').write_text(json.dumps(report,indent=2)+'\n')
print('FILAS_GLB_VERIFIED',json.dumps(report))
