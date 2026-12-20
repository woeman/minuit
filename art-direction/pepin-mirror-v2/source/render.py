import bpy, pathlib,os
p=pathlib.Path(__file__).parent
s=bpy.context.scene
r=bpy.data.objects['PEPIN / rotate all geometry']
s.cycles.samples=int(os.getenv('SAMPLES','55'));s.render.threads=int(os.getenv('THREADS','6'));s.render.resolution_percentage=int(os.getenv('RES','100'))
s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.034
for cam,rot,n in [('03 / true mirror',2.95,'Mirror'),('01 / direct likeness',0,'Front')]:
 if n not in os.getenv('VIEWS','Mirror,Front').split(','):continue
 s.camera=bpy.data.objects[cam];r.rotation_euler.z=rot
 for a in ['Window reflection in cornea / direct','Window reflection in cornea / mirror']:
  if bpy.data.objects.get(a):bpy.data.objects[a].visible_glossy=False
 s.render.filepath=str(p/('Pepin-'+n+os.getenv('SUFFIX','')+'.png'));bpy.ops.render.render(write_still=True)
