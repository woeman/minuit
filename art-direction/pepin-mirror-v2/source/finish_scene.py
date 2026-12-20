import bpy,pathlib
from mathutils import Vector
p=pathlib.Path(__file__).parent
s=bpy.context.scene;o=bpy.data.objects['03 / true mirror'];r=bpy.data.objects['PEPIN / rotate all geometry']
s.camera=o
o.location=(3.40,-3.74,1.76);o.rotation_euler=(Vector((.45,.67,1.27))-o.location).to_track_quat('-Z','Y').to_euler()
o.data.lens=59
r.rotation_euler.z=2.95
# Leave the inherited prop in the same corner, outside the tighter eyeline framing.
for prop in bpy.data.objects:
 if prop.name.startswith(('Antique electric lamp base','Antique lamp stem')) or any(m.name.startswith('Window practical / amber') for m in getattr(getattr(prop,'data',None),'materials',())):prop.location.x+=.60
s.render.threads=5;s.cycles.samples=65
bpy.ops.wm.save_as_mainfile(filepath=str(p/'Minuit-Pepin-Mirror-V2.blend'),compress=True)
