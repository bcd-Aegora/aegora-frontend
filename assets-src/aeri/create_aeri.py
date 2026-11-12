import bpy, math
from mathutils import Vector
from pathlib import Path
OUT=Path(r'C:\Users\User\aegora-frontend\public\aeri'); OUT.mkdir(parents=True,exist_ok=True)
# Reset the scene
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)

def material(name, color, rough=.2, metallic=0, transmission=0, emission=(0,0,0), strength=0):
 m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF'); bs.inputs['Base Color'].default_value=(*color,1); bs.inputs['Roughness'].default_value=rough; bs.inputs['Metallic'].default_value=metallic
 if 'Transmission Weight' in bs.inputs: bs.inputs['Transmission Weight'].default_value=transmission
 if 'Coat Weight' in bs.inputs: bs.inputs['Coat Weight'].default_value=.8
 if 'Coat Roughness' in bs.inputs: bs.inputs['Coat Roughness'].default_value=.07
 if 'Emission Color' in bs.inputs: bs.inputs['Emission Color'].default_value=(*emission,1); bs.inputs['Emission Strength'].default_value=strength
 return m
def srgb(hex_value):
 values=[int(hex_value[i:i+2],16)/255 for i in (1,3,5)]
 return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in values)

shell=material('AERI | Glacial opal shell',(.52,.69,1),rough=.085,metallic=.0,transmission=.78,emission=(.22,.34,.8),strength=.025)
ribbon_mat=material('AERI | Luminous lilac ribbon',srgb('#c5a0f5'),rough=.22,metallic=.02,emission=srgb('#e8bbff'),strength=.45)
indigo=material('AERI | Deep indigo eyes',(.012,.014,.065),rough=.2,metallic=.02)
glint=material('AERI | Eye light',(.65,.96,1),rough=.12,emission=(.3,.85,1),strength=1.5)

# Trace the supplied alpha silhouette, then build a fully volumetric shell.
reference=bpy.data.images.load(str(OUT/'aegora-brand-mark.png'),check_existing=True)
pixels=list(reference.pixels); W,H=reference.size
outline=[]
for k in range(512):
 angle=2*math.pi*k/512; radius=.44
 for step in range(520,40,-1):
  r=step/1000; px=int((.5+r*math.cos(angle))*W); py=int((.5+r*math.sin(angle))*H)
  if 1<=px<W-1 and 1<=py<H-1 and pixels[(py*W+px)*4+3]>.85:
   radius=r;break
 outline.append(radius*2.35)
verts=[]; faces=[]; rings=80; seg=128
for ri in range(rings+1):
 t=.001+(math.pi-.002)*ri/rings
 for j in range(seg):
  a=2*math.pi*j/seg; z=math.cos(t); x=math.sin(t)*math.cos(a); y=math.sin(t)*math.sin(a)
  angle=math.atan2(z,x)%(2*math.pi); f=angle/(2*math.pi)*512; i=int(f)%512; u=f-int(f)
  radius=outline[i]*(1-u)+outline[(i+1)%512]*u
  verts.append((x*radius,y*.76,z*radius))
for i in range(rings):
 for j in range(seg):
  a=i*seg+j;b=i*seg+(j+1)%seg;faces.append((a+seg,b+seg,b,a))
mesh=bpy.data.meshes.new('AERI continuous sculpt');mesh.from_pydata(verts,[],faces);mesh.materials.append(shell);mesh.update()
# A colored opal gradient stays with the mesh when exported to GLB.
colors=mesh.color_attributes.new(name='OpalColor',type='FLOAT_COLOR',domain='POINT')
for vertex in mesh.vertices:
 z=vertex.co.z; x=vertex.co.x; u=max(0,min(1,(z+1)/2))
 low=Vector(srgb('#a5a4f1')); high=Vector(srgb('#9cbeef')); c=low.lerp(high,u)
 cyan=max(0,1-abs(z+.8)*4)*.55; c=c.lerp(Vector(srgb('#9ae7f6')),cyan)
 colors.data[vertex.index].color=(*c,1)
vc=shell.node_tree.nodes.new('ShaderNodeVertexColor');vc.layer_name='OpalColor'
shell.node_tree.links.new(vc.outputs['Color'],shell.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
body=bpy.data.objects.new('AERI_Body',mesh);bpy.context.collection.objects.link(body)
for p in mesh.polygons:p.use_smooth=True
sub=body.modifiers.new('Polished continuous silhouette','SUBSURF');sub.levels=1
hollow=body.modifiers.new('Thin opal glass wall','SOLIDIFY');hollow.thickness=.025;hollow.offset=-1

# Continuous flowing loop inside the shell, with a visible rear return.
verts=[];faces=[];N=180; across=12
for i in range(N+1):
 t=i/N*2*math.pi; x=.72*math.cos(t); y=.43*math.sin(t)
 wave=-.30-.22*math.cos(t)+.10*math.sin(2*t)
 for j in range(across+1):
  v=j/across; verts.append((x,y,wave+(v-.5)*.24))
 if i<N:
  for j in range(across):
   a=i*(across+1)+j; faces.append((a,a+1,a+across+2,a+across+1))
rm=bpy.data.meshes.new('AERI flowing inner ribbon');rm.from_pydata(verts,[],faces);rm.materials.append(ribbon_mat);rm.update()
ribbon=bpy.data.objects.new('AERI_Ribbon',rm);bpy.context.collection.objects.link(ribbon)
sol=ribbon.modifiers.new('Soft depth','SOLIDIFY');sol.thickness=.018
bev=ribbon.modifiers.new('Silken edges','BEVEL');bev.width=.012;bev.segments=3
for p in rm.polygons:p.use_smooth=True

# Indigo capsule eyes pressed into the front surface.
def capsule(name,x,z):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=24,radius=1,location=(x,-.73,z))
 o=bpy.context.object;o.name=name;o.scale=(.079,.052,.15);o.data.materials.append(indigo)
 for p in o.data.polygons:p.use_smooth=True
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=12,radius=1,location=(x-.014,-.788,z+.054))
 g=bpy.context.object;g.name=name+'_glint';g.scale=(.019,.012,.019);g.data.materials.append(glint)
 for p in g.data.polygons:p.use_smooth=True
 return o
left=capsule('AERI_Eye_L',-.29,.03);right=capsule('AERI_Eye_R',.29,.03)

# Studio world and softboxes
world=bpy.data.worlds.new('AERI opal studio');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.73,.80,1,1);world.node_tree.nodes['Background'].inputs[1].default_value=.35;bpy.context.scene.world=world
for name,loc,power,color,size in [('Key',(-3,-4,3.5),300,(.83,.89,1),2.3),('Cyan',(3,-2,1),220,(.22,.82,1),1.8),('Lilac',(-3,0,-1),240,(.68,.3,1),2),('Top',(1,2,4),500,(1,.88,1),3)]:
 bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.name='Studio_'+name;l.data.energy=power;l.data.specular_factor=.45;l.data.color=color;l.data.shape='DISK';l.data.size=size;l.rotation_euler=(Vector((0,0,0))-l.location).to_track_quat('-Z','Y').to_euler()
for loc,power,color in [((-2,-1,-1),230,(.9,.36,1)),((2,0,-1),300,(.22,.9,1))]:
 bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.data.energy=power;l.data.specular_factor=.45;l.data.color=color;l.data.size=2;l.rotation_euler=(Vector((0,0,0))-l.location).to_track_quat('-Z','Y').to_euler()
backdrop=material('Studio | Periwinkle backdrop',srgb('#b6c9fa'),rough=1,emission=srgb('#b6c9fa'),strength=1)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,3,0),rotation=(math.pi/2,0,0));bpy.context.object.name='Studio_Backdrop';bpy.context.object.data.materials.append(backdrop)
bpy.ops.object.camera_add(location=(0,-5.8,.05));cam=bpy.context.object;cam.name='AERI_Camera';cam.rotation_euler=(Vector((0,0,.02))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=2.75;bpy.context.scene.camera=cam
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=24
scene.render.resolution_x=1000;scene.render.resolution_y=1000;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.filepath=str(OUT/'aeri-blender-preview.png');scene.render.film_transparent=False
scene.view_settings.view_transform='AgX'
scene.view_settings.exposure=0
scene.cycles.use_denoising=True
# Save editable source and web export containing only AERI meshes.
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'aeri.blend'))
bpy.ops.render.render(write_still=True)
bpy.ops.object.select_all(action='DESELECT')
for o in scene.objects:
 if o.name.startswith('AERI_') and o.type=='MESH':o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'aeri.glb'),export_format='GLB',use_selection=True,export_apply=True,export_materials='EXPORT')
print('AERI assets ready:',OUT)
