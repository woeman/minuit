import bpy,math
from pathlib import Path
from mathutils import Vector
p=Path(__file__).parent
for name in ['Window reflection in cornea / direct','Window reflection in cornea / mirror']:
 o=bpy.data.objects.get(name)
 if o:o.visible_glossy=False
for o in bpy.data.objects:
 side=1 if (o.name.endswith('/ 1') or (o.type=='CURVE' and o.data.splines[0].bezier_points[0].co.x>0)) else -1
 def adjust(co):
  u=(co.x-side*.189)/.092
  slope=.19*side*(co.x-side*.189)
  return (co.x,co.y+.016+.017*min(1,u*u),1.666+slope+(co.z-1.666-slope)*(.86-.12*min(1,abs(u)**2)))
 if o.name.startswith(('Olive iris /','Low-light oval pupil /')):
  for v in o.data.vertices:v.co=adjust(v.co)
  if o.name.startswith('Olive iris /'):
   cc=o.data.color_attributes['Iris fibers']
   for v in cc.data:
    r,g,b,a=v.color
    v.color=(r*.68+g*.08,g*.61+r*.08,b*.65+.002,a)
 if o.name.startswith(('Upper eyelid','Lower wetline')):
  o.data.bevel_depth*=.76
  for p0 in o.data.splines[0].bezier_points:p0.co=adjust(p0.co)
bpy.ops.wm.save_as_mainfile(filepath=str(p/'Minuit-Pepin-Mirror.blend'),compress=True)
