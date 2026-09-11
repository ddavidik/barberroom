"""Connected anatomy and a modeled power grip for the Filas character.

Anatomy source: Blender Studio's CC0 Human Base Meshes bundle v1.0.0.
This module fits the source topology to the reference and preserves its ears,
neck, elbows, wrists and left-hand anatomy instead of assembling skin primitives.
"""

import bpy
import bmesh
import math
import numpy as np
from mathutils import Vector, Matrix


def smoothstep(a, b, value):
    t = max(0, min(1, (value-a)/(b-a)))
    return t*t*(3-2*t)


def rebuild_anatomy(parts, root, pos, body_mat, head_mat, skin, gold, steel, black, neutral=False):
    S = 1/540
    keep = {"Vest and shirt", "Shirt hem", "Shorts waist", "Right shorts", "Left shorts",
            "Right sock", "Left sock", "Right sneaker", "Left sneaker", "Right sleeve", "Left sleeve"}
    for obj in list(parts):
        if obj.name not in keep:
            parts.remove(obj)
            bpy.data.objects.remove(obj, do_unlink=True)

    def register(obj, name, mat):
        obj.name = name
        obj.animation_data_clear()
        obj.modifiers.clear()
        obj.data.materials.clear()
        obj.data.materials.append(mat)
        obj.vertex_groups.clear()
        obj.hide_render = False
        obj.hide_viewport = False
        parts.append(obj)
        return obj

    def select_only(objects):
        bpy.ops.object.select_all(action='DESELECT')
        for obj in objects: obj.select_set(True)
        bpy.context.view_layer.objects.active = objects[0]

    def union(objects, name, voxel, mat, smooth=3):
        parts[:] = [p for p in parts if p not in objects[1:]]
        select_only(objects)
        bpy.ops.object.join()
        obj = bpy.context.object
        obj.name = name
        obj.data.remesh_voxel_size = voxel
        obj.data.remesh_voxel_adaptivity = 0
        bpy.ops.object.voxel_remesh()
        mod=obj.modifiers.new('Surface relaxation','SMOOTH');mod.factor=.6;mod.iterations=smooth
        bpy.ops.object.modifier_apply(modifier=mod.name)
        obj.data.materials.clear();obj.data.materials.append(mat)
        obj.vertex_groups.clear()
        return obj

    # Fuse the shoulder seams while in the bind pose. Weights will blend into
    # the chest, so lifting the sleeve cannot pull it away from the torso.
    garment = union([bpy.data.objects[n] for n in ['Vest and shirt','Shirt hem','Right sleeve','Left sleeve']],
                    'Continuous shirt and vest shoulders',.006,body_mat)
    # Cut a real collar opening. A painted neck on the closed top of the shirt
    # would otherwise cover the connected skin with a flat, mismatched patch.
    bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=1,depth=1,location=(0,0,1.985))
    cutter=bpy.context.object;cutter.scale=(.077,.092,.62)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    select_only([garment])
    boolean=garment.modifiers.new('Open crew neckline','BOOLEAN');boolean.operation='DIFFERENCE';boolean.object=cutter
    bpy.ops.object.modifier_apply(modifier=boolean.name)
    bpy.data.objects.remove(cutter,do_unlink=True)
    shorts = union([bpy.data.objects[n] for n in ['Shorts waist','Right shorts','Left shorts']],
                   'Continuous shorts',.006,body_mat)
    for obj in [garment,shorts]:
        select_only([obj])
        decimate=obj.modifiers.new('Garment topology reduction','DECIMATE');decimate.ratio=.22
        bpy.ops.object.modifier_apply(modifier=decimate.name)
    with bpy.data.libraries.load(str(root/'assets/filas/references/anatomy-base.blend'), link=False) as (src,dst):
        dst.objects=['GEO-body_male_realistic','Hand  - Realistic']
    body, hand = dst.objects
    for obj in dst.objects:
        bpy.context.collection.objects.link(obj)
        obj.location=(0,0,0);obj.rotation_euler=(0,0,0);obj.scale=(1,1,1)
    register(body,'Filas connected skin',body_mat)
    register(hand,'Filas right power grip',skin)
    body.data.materials.append(head_mat)
    body.data.materials.append(skin)

    def fit(v):
        # Preserve the anatomical shoulder/neck flow; match the narrower A-pose.
        x,y,z=v
        z -= .035*smoothstep(.065,.16,abs(x))*smoothstep(1.38,1.48,z)*(1-smoothstep(1.52,1.63,z))
        lateral=.95-.13*smoothstep(.18,.40,abs(x))
        if z<1.0 and abs(x)<.30:
            lateral += .27*(1-smoothstep(.6,1.0,z))
        return Vector((x*1.115*lateral,(y+.035)*.836,z*1.115))

    source = {v.index:v.co.copy() for v in body.data.vertices}
    face_sets=body.data.attributes.get('.sculpt_face_set')
    ear_faces={p.index for p in body.data.polygons if face_sets and face_sets.data[p.index].value in {30,37}}
    # Remove only the source right hand below its wrist; the closed grip replaces it.
    bm=bmesh.new();bm.from_mesh(body.data)
    remove=[v for v in bm.verts if (not neutral and v.co.x < -.365 and v.co.z < .986) or v.co.z<.095]
    bmesh.ops.delete(bm,geom=remove,context='VERTS')
    bm.to_mesh(body.data);bm.free()
    body.data.update()
    source = {v.index:v.co.copy() for v in body.data.vertices}
    face_sets=body.data.attributes.get('.sculpt_face_set')
    ear_faces={p.index for p in body.data.polygons if face_sets and face_sets.data[p.index].value in {30,37}}
    for v in body.data.vertices:
        p = v.co.copy()
        # Turn the relaxed left hand enough to show its back, with a gradual
        # wrist transition. Existing knuckles, finger lengths and nails survive.
        if not neutral and p.x>.36 and p.z<1.055:
            weight=1-smoothstep(.98,1.055,p.z)
            pivot=Vector((.419,-.044,.987))
            p = pivot + Matrix.Rotation(math.radians(48)*weight,3,'Z') @ (p-pivot)
        v.co=fit(p)

    # Portrait mapping uses the source mesh's real eye/nose/mouth landmarks.
    # The connected neck continues behind the jaw; no separate neck cylinder.
    landmarks=[(1.46,935),(1.54,807),(1.56,740),(1.595,653),(1.612,593),
               (1.635,530),(1.655,484),(1.674,413),(1.696,351),(1.735,252),(1.79835,66)]
    def head_v(z):
        for (z0,v0),(z1,v1) in zip(landmarks,landmarks[1:]):
            if z<=z1:return v0+(v1-v0)*(z-z0)/(z1-z0)
        return 66
    def interpolate(rows,v):
        if v<=rows[0][0]:return rows[0][1:]
        for a,b in zip(rows,rows[1:]):
            if v<=b[0]:
                t=(v-a[0])/(b[0]-a[0])
                return tuple(a[i]+(b[i]-a[i])*t for i in range(1,len(a)))
        return rows[-1][1:]
    # Fit UVs to the photographed skin silhouettes. Geometry remains unchanged;
    # only UVs that would sample the gray reference background move inwards.
    image=next(n.image for n in body_mat.node_tree.nodes if n.type=='TEX_IMAGE')
    pixels=np.array(image.pixels[:],dtype=np.float32).reshape(image.size[1],image.size[0],4)
    extents={}
    source_points=np.array([tuple(p) for p in source.values()])
    source_extents={}
    def skin_u(u,v,front,right,arm):
        row=max(0,min(1253,round(v)))
        key=(row,front,right,arm)
        if key not in extents:
            if arm:
                lo,hi=((90,230) if right else (455,580)) if front else ((1045,1170) if right else (680,810))
            else:
                lo,hi=((180,320) if right else (365,480)) if front else ((970,1080) if right else (775,900))
            values=pixels[1253-row,lo:hi,:3]
            warm=np.flatnonzero((values[:,0]-values[:,1]>.035)&(values[:,1]-values[:,2]>.02))
            extents[key]=(lo+int(warm[0])+2,lo+int(warm[-1])-2) if len(warm)>5 else None
        bounds=extents[key]
        return max(bounds[0],min(bounds[1],u)) if bounds else u
    def fitted_skin_u(raw,u,v,front,arm):
        right=raw.x<0
        skin_u(u,v,front,right,arm)
        bounds=extents.get((max(0,min(1253,round(v))),front,right,arm))
        key=(round(raw.z*80),right,arm)
        if key not in source_extents:
            mask=(np.abs(source_points[:,2]-key[0]/80)<.02)&((source_points[:,0]<0) if right else (source_points[:,0]>0))
            mask &= (np.abs(source_points[:,0])>.25) if arm else (np.abs(source_points[:,0])<.25)
            xs=source_points[mask,0]
            source_extents[key]=(float(xs.min()),float(xs.max())) if len(xs)>3 else None
        source_bounds=source_extents[key]
        if bounds and source_bounds and source_bounds[1]>source_bounds[0]:
            t=max(0,min(1,(raw.x-source_bounds[0])/(source_bounds[1]-source_bounds[0])))
            if not front:t=1-t
            return bounds[0]+(bounds[1]-bounds[0])*t
        return skin_u(u,v,front,right,arm)
    def paint(obj, is_skin=False):
        obj.data.update()
        while obj.data.uv_layers:
            obj.data.uv_layers.remove(obj.data.uv_layers[0])
        uv=obj.data.uv_layers.new(name='Filas paint')
        obj.data.uv_layers.active=uv
        uv.active_render=True
        for poly in obj.data.polygons:
            center=poly.center
            front=poly.normal.y<=0
            if is_skin and center.z>1.65:
                poly.material_index=1
            elif is_skin and abs(center.x)>.32 and center.z<1.10:
                poly.material_index=2
            else:
                poly.material_index=0
            for li in poly.loop_indices:
                point=obj.data.vertices[obj.data.loops[li].vertex_index].co
                x,v=point.x/S+340,1150-point.z/S
                if is_skin and poly.material_index==1:
                    raw=source[obj.data.loops[li].vertex_index]
                    ax=abs(raw.x)
                    hx=420 + (1 if raw.x>=0 else -1)*(min(ax,.075)*2700+max(0,ax-.075)*1450)
                    hv=head_v(raw.z)
                    if poly.index in ear_faces:
                        hx=420+(1 if raw.x>=0 else -1)*(200+(ax-.07)/.03*38)
                        hv=405+(1.701-raw.z)/.072*165
                    else:
                        max_width=interpolate([(66,45),(120,150),(220,200),(380,201),(530,177),(640,142),(740,150),(800,172),(935,192)],hv)[0]
                        hx=max(420-max_width,min(420+max_width,hx))
                        hv=min(935,hv)
                    u=hx if front else 1115-(hx-420)
                    uv.data[li].uv=(u/1536,1-hv/1024)
                else:
                    if is_skin and abs(point.x)>.25 and 1.10<point.z<1.50:
                        vc=max(396,min(561,v))
                        rows=([(389,194,21),(425,182,22),(450,173,22),(480,162,21),(520,147,17),(565,135,11)]
                              if point.x<0 else [(389,493,21),(434,506,22),(480,518,21),(528,529,16),(565,536,11)])
                        cx,radius=interpolate(rows,vc)
                        x=max(cx-radius,min(cx+radius,x));v=vc
                    elif is_skin and abs(point.x)<.28 and point.z<.84:
                        vc=max(764,min(1010,v))
                        rows=([(764,256,29),(790,248,28),(835,241,29),(880,237,25),(933,234,21),(1010,232,18)]
                              if point.x<0 else [(764,413,29),(790,423,28),(837,431,29),(882,435,24),(935,437,20),(1010,440,18)])
                        cx,radius=interpolate(rows,vc)
                        x=max(cx-radius,min(cx+radius,x));v=vc
                    u=x if front else 925-(x-340)
                    if is_skin and abs(point.x)>.25 and 1.10<point.z<1.50:
                        v=max(v,407)
                        u=fitted_skin_u(source[obj.data.loops[li].vertex_index],u,v,front,True)
                    elif is_skin and abs(point.x)<.28 and point.z<.84:
                        u=fitted_skin_u(source[obj.data.loops[li].vertex_index],u,v,front,False)
                    uv.data[li].uv=(u/1254,1-v/1254)
            poly.use_smooth=True
    paint(body,True)
    paint(garment)
    paint(shorts)

    # Colors are linear-light equivalents of the painted forearm's skin tone.
    skin.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.40,.205,.108,1)

    if neutral:
        parts.remove(hand)
        bpy.data.objects.remove(hand,do_unlink=True)
        from filas_portrait import refine_portrait
        refine_portrait(body,source,root,parts,skin,fit)
        for obj in [body,garment,shorts]:
            obj.vertex_groups.clear()
            groups={n:obj.vertex_groups.new(name=n) for n in ['root','chest','head','upper_arm.R','forearm.R','upper_arm.L']}
            for vertex in obj.data.vertices:
                x,y,z=vertex.co
                arm=smoothstep(.15,.26,abs(x)) if z>1.0 else (1 if abs(x)>.28 else 0)
                if obj==garment:arm=smoothstep(.16,.29,abs(x))*(smoothstep(1.34,1.43,z))
                if obj==shorts or (z<1.0 and abs(x)<.28):values={'root':1}
                elif z>1.69:values={'head':smoothstep(1.69,1.78,z),'chest':1-smoothstep(1.69,1.78,z)}
                elif x<0:
                    lower=smoothstep(422,467,1150-z/S)
                    values={'chest':1-arm,'upper_arm.R':arm*(1-lower),'forearm.R':arm*lower}
                else:values={'chest':1-arm,'upper_arm.L':arm}
                for name,w in values.items():
                    if w>0:groups[name].add([vertex.index],w,'REPLACE')
        return Vector((-.55,0,-.835)).normalized(),Vector((-.55,0,-.835)).normalized()

    # Each finger is bent along its actual topology around a cylindrical grip.
    # Hand local X runs across the knuckles; local -Z runs to the fingertips.
    attr=hand.data.attributes['.sculpt_face_set']
    regions={v.index:set() for v in hand.data.vertices}
    for poly in hand.data.polygons:
        for vi in poly.vertices:regions[vi].add(attr.data[poly.index].value)
    finger_defs=[({3,16,19},.042,.105,.185),({4,15,18},.014,.108,.203),
                 ({5,14,17},-.012,.103,.193),({11,12,13},-.044,.099,.165)]
    for v in hand.data.vertices:
        p=v.co.copy()
        ids=regions[v.index]
        is_thumb=bool(ids & {21,22,23}) or (p.x>.063 and p.z<-.045)
        if is_thumb:
            pivot=Vector((.044,.010,-.045))
            weight=smoothstep(.005,.055,(p-pivot).length)
            p=pivot+Matrix.Rotation(math.radians(64)*weight,3,'Z')@(p-pivot)
        elif p.z<-.093:
            candidates=[d for d in finger_defs if ids & d[0]]
            definition=candidates[0] if candidates else min(finger_defs,key=lambda d:abs(p.x-d[1]))
            _,cx,start,end=definition
            t=max(0,min(1,(-p.z-start)/(end-start)))
            angle=t*2.65
            radius=.026
            p.y += radius*(1-math.cos(angle))
            p.z = -start-radius*math.sin(angle) if t>0 else p.z
        v.co=p
    select_only([hand])
    mod=hand.modifiers.new('Anatomical grip smoothing','SUBSURF');mod.levels=1
    bpy.ops.object.modifier_apply(modifier=mod.name)
    # Curling the thumb brings its web into the palm. Resolve those intersecting
    # surfaces before binding, instead of exporting a visible crack in the grip.
    hand.data.remesh_voxel_size=.0015
    hand.data.remesh_voxel_adaptivity=0
    bpy.ops.object.voxel_remesh()
    mod=hand.modifiers.new('Relax grip surface','SMOOTH');mod.factor=.5;mod.iterations=3
    bpy.ops.object.modifier_apply(modifier=mod.name)
    mod=hand.modifiers.new('Grip topology reduction','DECIMATE');mod.ratio=.25
    bpy.ops.object.modifier_apply(modifier=mod.name)
    # Cut only the local forearm stump. A plane in the later bent pose can
    # intersect curled fingers as well as the wrist.
    bm=bmesh.new();bm.from_mesh(hand.data)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z>.023],context='VERTS')
    bm.to_mesh(hand.data);bm.free()
    hand_local_z={v.index:v.co.z for v in hand.data.vertices}
    for poly in hand.data.polygons:poly.use_smooth=True

    shoulder=pos(232,287)
    elbow_rest=pos(175,444)
    wrist_rest=pos(134,568)
    upper=(Vector((-.24,-.06,-.969))).normalized()
    lower=(Vector((.20,-.91,.36))).normalized()
    elbow_idle=shoulder+upper*(elbow_rest-shoulder).length
    wrist_idle=elbow_idle+lower*(wrist_rest-elbow_rest).length
    rest_to_idle=(wrist_rest-elbow_rest).rotation_difference(lower)
    # Across the four knuckles = vertical trimmer axis. Palm faces diagonally
    # toward the viewer, so the thumb opposes four curled fingers.
    basis=Matrix(((0,.76,.65),(0,-.65,.76),(1,0,0)))
    hand_scale=.82
    def hand_world(p):
        q=p.copy()*hand_scale
        delta=basis@q
        if q.z>0:
            # Blend the forearm stump back onto the real wrist axis.
            t=smoothstep(0,.045,q.z)
            delta += (-lower-Vector((.65,.76,0)))*q.z*t
        return wrist_idle+delta
    def to_bind(p):return wrist_rest+rest_to_idle.inverted()@(p-wrist_idle)
    for v in hand.data.vertices:v.co=to_bind(hand_world(v.co))
    vg=hand.vertex_groups.new(name='hand.R');vg.add(list(range(len(hand.data.vertices))),1,'REPLACE')

    # Blend hand-root vertices onto the arm's wrist opening. Both are skinned
    # with the same forearm transform; a small overlap stays under the wrist.
    for v in hand.data.vertices:
        distance=hand_local_z[v.index]*hand_scale
        if distance>.013:
            axis=-(wrist_rest-elbow_rest).normalized()
            center=wrist_rest+axis*distance
            radial=v.co-center
            target_radius=.025
            if radial.length:
                factor=smoothstep(.013,.040,distance)
                v.co=center+radial.lerp(radial.normalized()*target_radius,factor)

    def box(name,center,size,mat,bevel=.002):
        bpy.ops.mesh.primitive_cube_add(size=1,location=center)
        obj=bpy.context.object;obj.name=name;obj.scale=size
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        obj.data.materials.append(mat)
        if bevel:
            mod=obj.modifiers.new('Machined edges','BEVEL');mod.width=bevel;mod.segments=3
            bpy.ops.object.modifier_apply(modifier=mod.name)
        # Convert geometry from idle world to bind coordinates, keeping the
        # trimmer rigidly attached to the closed hand throughout selection.
        for v in obj.data.vertices:v.co=to_bind(obj.matrix_world@v.co)
        obj.location=(0,0,0)
        group=obj.vertex_groups.new(name='hand.R');group.add(list(range(len(obj.data.vertices))),1,'REPLACE')
        parts.append(obj)
        return obj

    tool=hand_world(Vector((.011,.026,-.112)))
    tool.z+=.025
    tool.y+=.013
    box('Trimmer gold body',tool,(.034,.034,.142),gold,.010)
    box('Trimmer recessed grip',tool+Vector((0,-.020,-.004)),(.022,.006,.080),black,.003)
    box('Trimmer switch',tool+Vector((0,-.024,.029)),(.011,.005,.014),gold,.002)
    box('Trimmer blade support',tool+Vector((0,0,.079)),(.047,.029,.017),gold,.003)
    box('Trimmer T blade',tool+Vector((0,-.005,.091)),(.055,.024,.009),steel,.001)
    for i in range(13):
        box('Trimmer tooth %02d'%i,tool+Vector((-.025+i*.0042,-.004,.098)),(.0022,.025,.01),steel,.0004)

    # The watch sits over the anatomical left wrist; linked segments follow its
    # oval cross-section rather than floating as a flat painted stripe.
    watch_center=fit(Vector((.416,-.043,1.003)))
    watch_axis=Vector((-.30,.06,.952)).normalized()
    watch_rotation=Vector((0,0,1)).rotation_difference(watch_axis)
    for i in range(20):
        a=i*math.tau/20
        local=Vector((.027*math.cos(a),.022*math.sin(a),0))
        bpy.ops.mesh.primitive_cube_add(size=1,location=watch_center+watch_rotation@local)
        link=bpy.context.object;link.name='Watch bracelet link %02d'%i
        link.scale=(.009,.005,.025)
        link.rotation_mode='QUATERNION'
        link.rotation_quaternion=watch_rotation@Matrix.Rotation(a-math.pi/2,3,'Z').to_quaternion()
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        link.data.materials.append(gold)
        vg=link.vertex_groups.new(name='upper_arm.L');vg.add(list(range(len(link.data.vertices))),1,'REPLACE')
        parts.append(link)
    for name,offset,size,mat in [
        ('Gold watch case',Vector((0,-.024,0)),(.039,.011,.034),gold),
        ('Watch face',Vector((0,-.031,0)),(.029,.003,.023),black),
    ]:
        bpy.ops.mesh.primitive_cube_add(size=1,location=watch_center+watch_rotation@offset)
        obj=bpy.context.object;obj.name=name;obj.scale=size
        obj.rotation_mode='QUATERNION';obj.rotation_quaternion=watch_rotation
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        obj.data.materials.append(mat)
        bevel=obj.modifiers.new('Watch case edge','BEVEL');bevel.width=.002;bevel.segments=3
        bpy.ops.object.modifier_apply(modifier=bevel.name)
        vg=obj.vertex_groups.new(name='upper_arm.L');vg.add(list(range(len(obj.data.vertices))),1,'REPLACE')
        parts.append(obj)

    # Smooth skin weights at elbows and shoulder seams instead of rigid parts.
    def weights(obj):
        obj.vertex_groups.clear()
        groups={n:obj.vertex_groups.new(name=n) for n in ['root','chest','head','upper_arm.R','forearm.R','upper_arm.L','hand.R']}
        for vertex in obj.data.vertices:
            x,y,z=vertex.co
            px=x/S+340;v=1150-z/S
            if obj==shorts or 'sock' in obj.name or 'sneaker' in obj.name:
                values={'root':1}
            elif obj==hand:
                distance=hand_local_z[vertex.index]*hand_scale
                t=1-smoothstep(-.008,.024,distance)
                values={'forearm.R':1-t,'hand.R':t}
            elif obj==body and z>1.69:
                t=smoothstep(1.69,1.78,z);values={'chest':1-t,'head':t}
            else:
                side='R' if x<0 else 'L'
                arm=smoothstep(.145,.245,abs(x))*smoothstep(.96,1.08,z)
                if obj==body and abs(x)>.28 and z<1.35:arm=1
                # The garment's underarm needs a wider transition than skin.
                if obj==garment:arm=smoothstep(.16,.29,abs(x))*(1-smoothstep(385,425,v))
                if side=='R':
                    lower_weight=smoothstep(422,467,v)
                    values={'chest':1-arm,'upper_arm.R':arm*(1-lower_weight),'forearm.R':arm*lower_weight}
                else:values={'chest':1-arm,'upper_arm.L':arm}
                if z<1.0:values={'root':1} if abs(x)<.28 else {'upper_arm.'+side:1}
            for name,w in values.items():
                if w>0:groups[name].add([vertex.index],w,'REPLACE')
    for obj in [body,garment,shorts,hand]:weights(obj)

    # Bridge the new grip onto the original wrist as one continuous skin mesh.
    # This also keeps the wrist closed while the hand pitches forward to select.
    axis=-(wrist_rest-elbow_rest).normalized()
    parts.remove(hand)
    select_only([body,hand]);bpy.ops.object.join()
    bm=bmesh.new();bm.from_mesh(body.data)
    def wrist_boundaries():
        edges={e for e in bm.edges if e.is_boundary and all(v.co.x<-.30 and 1.02<v.co.z<1.17 for v in e.verts)}
        loops=[]
        while edges:
            seed=edges.pop();component={seed};pending=[seed]
            while pending:
                edge=pending.pop()
                adjacent={e for v in edge.verts for e in v.link_edges if e in edges}
                edges-=adjacent;component|=adjacent;pending.extend(adjacent)
            loops.append(component)
        return sorted(loops,key=len,reverse=True)
    loops=wrist_boundaries()
    if len(loops)!=2:raise RuntimeError('Expected two wrist boundary loops, found %s'%[len(l) for l in loops])
    for _ in range(1000):
        loops=wrist_boundaries()
        if len(loops[0])==len(loops[1]):break
        edge=max(loops[1],key=lambda e:e.calc_length())
        bmesh.ops.subdivide_edges(bm,edges=[edge],cuts=1,use_grid_fill=False)
    loops=wrist_boundaries()
    if len(loops[0])!=len(loops[1]):raise RuntimeError('Could not match wrist loops')
    side=axis.cross(Vector((0,1,0))).normalized();other=axis.cross(side)
    def angular(loop):
        edge=next(iter(loop));vertices=[edge.verts[0]];current=edge.verts[1]
        while current!=vertices[0]:
            vertices.append(current)
            next_edge=next(e for e in current.link_edges if e in loop and e!=edge)
            current=next_edge.other_vert(current);edge=next_edge
        center=sum((v.co for v in vertices),Vector())/len(vertices)
        normal=sum(((vertices[i].co-center).cross(vertices[(i+1)%len(vertices)].co-center) for i in range(len(vertices))),Vector())
        return vertices if normal.dot(axis)>0 else list(reversed(vertices))
    a,b=map(angular,loops)
    count=len(a)
    offset=min(range(count),key=lambda k:sum((a[i].co-b[(i+k)%count].co).length_squared for i in range(count)))
    b=b[offset:]+b[:offset]
    skin_index=next(i for i,m in enumerate(body.data.materials) if m==skin)
    for i in range(count):
        face=bm.faces.new((a[i],a[(i+1)%count],b[(i+1)%count],b[i]))
        face.material_index=skin_index;face.smooth=True
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    bm.to_mesh(body.data);bm.free()

    # Head/ears are one original manifold skin surface. Fill eye openings with
    # small portrait-projected eyeballs so the reference eyes retain their color.
    for side in [-1,1]:
        center=fit(Vector((side*.031,-.117,1.675)))
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,radius=.014,location=center)
        eye=bpy.context.object;eye.name='Filas eye '+str(side)
        for vertex in eye.data.vertices:vertex.co=eye.matrix_world@vertex.co
        eye.location=(0,0,0)
        eye.data.materials.append(head_mat)
        uv=eye.data.uv_layers.active
        for poly in eye.data.polygons:
            poly.use_smooth=True
            for li in poly.loop_indices:
                p=eye.data.vertices[eye.data.loops[li].vertex_index].co
                hx=420+p.x/(1.115*.95)*2580
                hv=head_v(p.z/1.115)
                uv.data[li].uv=(hx/1536,1-hv/1024)
        vg=eye.vertex_groups.new(name='head');vg.add(list(range(len(eye.data.vertices))),1,'REPLACE')
        parts.append(eye)
    return upper,lower
