"""Fit the neutral character using the existing portrait turnaround.

The earlier reference derived from the supplied face is sampled by a shader.
Side skin fades to a continuous material instead of stretching the reference
background around the head. The original photo guides proportion adjustments.
"""
import bpy
import math
from mathutils import Vector


def ramp(a,b,x):
    t=max(0,min(1,(x-a)/(b-a)))
    return t*t*(3-2*t)


def refine_portrait(body,source,root,parts,skin,fit):
    portrait=bpy.data.materials.new('Filas original face — blended projection')
    portrait.use_nodes=True
    nodes=portrait.node_tree.nodes;links=portrait.node_tree.links
    bsdf=nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value=.85
    bsdf.inputs['Specular IOR Level'].default_value=.15
    texture=nodes.new('ShaderNodeTexImage')
    texture.image=bpy.data.images.load(str(root/'assets/filas/references/head-turnaround.png'),check_existing=True)
    texture.image.pack()
    uvnode=nodes.new('ShaderNodeUVMap');uvnode.uv_map='Original face'
    links.new(uvnode.outputs['UV'],texture.inputs['Vector'])
    exposure=nodes.new('ShaderNodeVectorMath');exposure.operation='SCALE';exposure.inputs[3].default_value=1.0
    links.new(texture.outputs['Color'],exposure.inputs[0])
    color=nodes.new('ShaderNodeVertexColor');color.layer_name='Portrait blend'
    mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MIX'
    links.new(color.outputs['Alpha'],mix.inputs[0])
    links.new(color.outputs['Color'],mix.inputs[1])
    links.new(exposure.outputs['Vector'],mix.inputs[2])
    links.new(mix.outputs['Color'],bsdf.inputs['Base Color'])
    body.data.materials.append(portrait);material_index=len(body.data.materials)-1
    uv=body.data.uv_layers.new(name='Original face')
    paint=body.data.color_attributes.new(name='Portrait blend',type='FLOAT_COLOR',domain='CORNER')
    landmarks=[(1.46,935),(1.54,807),(1.56,740),(1.595,653),(1.612,593),
               (1.635,530),(1.655,484),(1.674,413),(1.696,351),(1.735,252),(1.79835,66)]
    def image_v(z):
        for (a,x),(b,y) in zip(landmarks,landmarks[1:]):
            if z<=b:return x+(y-x)*(z-a)/(b-a)
        return 66
    def project(raw):
        return (420+raw.x*2580)/1536,1-image_v(raw.z)/1024
    def face_color(raw):
        x,y,z=raw
        # Suppress the photo before it reaches ears, silhouette or neck.
        front=1-ramp(-.095,-.035,y)
        lateral=1-ramp(.052,.075,abs(x))
        vertical=ramp(1.535,1.565,z)
        weight=front*lateral*vertical*.96
        # The photographed silhouette changes with height. Fade before the
        # wall behind the hair or jaw can enter the facial projection.
        rows=[(66,385,455),(120,276,564),(220,220,620),(380,218,622),
              (530,245,595),(640,276,564),(740,279,561),(807,250,590),(935,247,593)]
        v=image_v(z);u=420+x*2580
        bounds=rows[-1][1:]
        for a,b in zip(rows,rows[1:]):
            if v<=b[0]:
                t=max(0,min(1,(v-a[0])/(b[0]-a[0])))
                bounds=(a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t);break
        weight*=ramp(bounds[0],bounds[0]+12,u)*(1-ramp(bounds[1]-12,bounds[1],u))
        base=Vector((.40,.255,.17))
        hair=ramp(1.71,1.743,z) if y<-.045 else ramp(1.69,1.733,z)
        beard=(1-ramp(1.595,1.65,z))*ramp(1.54,1.565,z)*(1-ramp(-.025,.02,y))
        base=base.lerp(Vector((.025,.018,.014)),max(hair,beard*.75))
        return (*base,weight)
    # Reduce the broad generic jaw, excessive ear flare and bulbous nostrils.
    for vertex in body.data.vertices:
        raw=source[vertex.index];x,y,z=raw
        if z>1.54:
            head=ramp(1.54,1.60,z)
            jaw=(1-ramp(1.60,1.68,z))*head
            vertex.co.x*=1+.035*head-.04*jaw
            if abs(x)>.071 and 1.60<z<1.71:
                vertex.co.x-=math.copysign(.009*ramp(.071,.085,abs(x)),x)
            nose=(1-ramp(.015,.03,abs(x)))*(1-ramp(-.15,-.12,y))*ramp(1.62,1.64,z)*(1-ramp(1.66,1.68,z))
            vertex.co.x*=1-.12*nose
        # Natural finger spacing from the unmodified anatomical source.
    for polygon in body.data.polygons:
        if any(source[i].z>1.465 for i in polygon.vertices):
            polygon.material_index=material_index
        for li in polygon.loop_indices:
            raw=source[body.data.loops[li].vertex_index]
            uv.data[li].uv=project(raw)
            paint.data[li].color=face_color(raw)
    body.data.uv_layers.active=body.data.uv_layers['Filas paint']
    body.data.uv_layers['Filas paint'].active_render=True
    # Eyeballs sit behind the original eyelids; retain reference iris placement.
    for side in [-1,1]:
        raw_center=Vector((side*.031,-.117,1.675))
        center=fit(raw_center);center.x*=1.035
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,radius=.012,location=center)
        eye=bpy.context.object;eye.name='Filas portrait eye '+str(side)
        for vertex in eye.data.vertices:vertex.co=eye.matrix_world@vertex.co
        eye.location=(0,0,0)
        eye.data.materials.append(portrait)
        eye_uv=eye.data.uv_layers.new(name='Original face')
        eye_paint=eye.data.color_attributes.new(name='Portrait blend',type='FLOAT_COLOR',domain='CORNER')
        for polygon in eye.data.polygons:
            polygon.use_smooth=True
            for li in polygon.loop_indices:
                p=eye.data.vertices[eye.data.loops[li].vertex_index].co
                raw=Vector((p.x/(1.115*.95*1.035),p.y/.836-.035,p.z/1.115))
                eye_uv.data[li].uv=project(raw)
                eye_paint.data[li].color=(.29,.17,.135,1)
        group=eye.vertex_groups.new(name='head');group.add(list(range(len(eye.data.vertices))),1,'REPLACE')
        parts.append(eye)
    skin.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.29,.17,.135,1)


def bake_portrait(parts,root):
    """Bake Blender's blend shader into standard glTF base-color textures."""
    scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=8
    scene.render.bake.use_pass_direct=False;scene.render.bake.use_pass_indirect=False
    scene.render.bake.use_pass_color=True;scene.render.bake.margin=12
    for obj in [p for p in parts if p.name=='Filas connected skin' or p.name.startswith('Filas portrait eye')]:
        bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
        for slot in obj.material_slots:
            mat=slot.material
            for node in list(mat.node_tree.nodes):
                if node.type=='TEX_IMAGE' and not node.inputs['Vector'].is_linked:
                    uv=mat.node_tree.nodes.new('ShaderNodeUVMap');uv.uv_map='Filas paint'
                    mat.node_tree.links.new(uv.outputs['UV'],node.inputs['Vector'])
        atlas=obj.data.uv_layers.new(name='Export atlas');obj.data.uv_layers.active=atlas;atlas.active_render=True
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.012)
        bpy.ops.object.mode_set(mode='OBJECT')
        size=2048 if obj.name=='Filas connected skin' else 256
        texture=bpy.data.images.new(obj.name+' baked color',width=size,height=size,alpha=False)
        for slot in obj.material_slots:
            node=slot.material.node_tree.nodes.new('ShaderNodeTexImage');node.image=texture
            slot.material.node_tree.nodes.active=node
        bpy.ops.object.bake(type='DIFFUSE')
        texture.pack()
        mat=bpy.data.materials.new(obj.name+' export material');mat.use_nodes=True
        bsdf=mat.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Roughness'].default_value=.85
        bsdf.inputs['Specular IOR Level'].default_value=.15
        node=mat.node_tree.nodes.new('ShaderNodeTexImage');node.image=texture
        uv=mat.node_tree.nodes.new('ShaderNodeUVMap');uv.uv_map='Export atlas'
        mat.node_tree.links.new(uv.outputs['UV'],node.inputs['Vector'])
        mat.node_tree.links.new(node.outputs['Color'],bsdf.inputs['Base Color'])
        obj.data.materials.clear();obj.data.materials.append(mat)
        for poly in obj.data.polygons:poly.material_index=0
        # Prevent glTF multiplying the baked result by the shader's old mask.
        for attribute in list(obj.data.color_attributes):obj.data.color_attributes.remove(attribute)
