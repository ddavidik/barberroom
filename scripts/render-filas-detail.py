"""Render neutral anatomical inspection views from the saved Filas scene."""
import bpy
import os
from pathlib import Path
from mathutils import Vector

root=Path(__file__).resolve().parents[1]
version=os.environ.get('FILAS_VERSION','v2')
bpy.ops.wm.open_mainfile(filepath=str(root/f'assets/filas/filas-{version}.blend'))
scene=bpy.context.scene
rig=bpy.data.objects['Filas_Rig']
rig.animation_data.action=bpy.data.actions['Idle']
scene.frame_set(1)
scene.render.resolution_x=1000
scene.render.resolution_y=1000
scene.cycles.samples=40
scene.render.film_transparent=False
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.11,.12,.14,1)
clay=bpy.data.materials.new('Neutral clay inspection')
clay.diffuse_color=(.45,.42,.38,1)
views=[
    ('head-front',(0,-4,1.81),(0,0,1.81),.51,False),
    ('head-quarter',(.65,-2,1.81),(0,0,1.81),.51,False),
    ('upper-body',(0,-4,1.54),(0,0,1.54),1.2,False),
    ('grip',(-.12,-3,1.46),(-.27,-.12,1.43),.43,False),
    ('left-hand',(.45,-3,1.02),(.42,0,1.02),.43,False),
    ('anatomy',(.6,-3,1.65),(0,0,1.65),1.0,True),
    ('select-grip',(-.4,-3,1.5),(-.23,-.3,1.4),.65,False),
]
for name,location,target,scale,plain in views:
    rig.animation_data.action=bpy.data.actions['Select' if name.startswith('select') else 'Idle']
    scene.frame_set(29 if name.startswith('select') else 1)
    camera=scene.camera
    camera.location=location
    camera.rotation_euler=(Vector(target)-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.ortho_scale=scale
    scene.view_layers[0].material_override=clay if plain else None
    scene.render.filepath=str(root/f'assets/filas/previews/{name}-{version}.png')
    bpy.ops.render.render(write_still=True)
