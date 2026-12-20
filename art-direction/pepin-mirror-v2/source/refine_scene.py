import bpy, math, pathlib
from mathutils import Vector
p=pathlib.Path(__file__).parent
s=bpy.context.scene
ob=bpy.data.objects['03 / true mirror']
ob.location=(2.81,-3.60,1.73)
ob.rotation_euler=(Vector((.43,.60,1.24))-ob.location).to_track_quat('-Z','Y').to_euler()
ob.data.lens=53
bpy.data.objects['PEPIN / rotate all geometry'].rotation_euler.z=math.pi-.37
def area(name,pos,target,c,e,size,gloss=False):
 d=bpy.data.lights.new(name,'AREA'); d.color=c;d.energy=e;d.shape='RECTANGLE';d.size=size;d.size_y=size*1.29
 o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();o.visible_glossy=gloss;o.visible_camera=False
area('Warm cheek return / Mirror',(2.06,.45,2.55),(.0,.41,1.58),(1,.82,.65),160,1.62)
area('Window reflection in cornea / direct',(-.38,-1.76,2.48),(0,-.51,1.70),(.9,.96,1),5.0,.135,True)
area('Window reflection in cornea / mirror',(.50,1.82,2.65),(0,.53,1.68),(.92,.97,1),7.6,.13,True)
s.camera=ob;s.cycles.samples=52;s.cycles.use_denoising=False
bpy.ops.wm.save_as_mainfile(filepath=str(p/'Minuit-Pepin-Mirror.blend'),compress=True)
