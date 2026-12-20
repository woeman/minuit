import bpy
from mathutils import Vector
from pathlib import Path
p=Path(__file__).parent
profile=bpy.data.objects['02 / model profile']
profile.location=(4.62,.48,1.73); profile.rotation_euler=(Vector((.04,-.02,1.16))-profile.location).to_track_quat('-Z','Y').to_euler(); profile.data.lens=54
glint=bpy.data.objects['Window reflection in cornea / mirror']
glint.location.z=3.67;glint.rotation_euler=(Vector((0,.53,1.68))-glint.location).to_track_quat('-Z','Y').to_euler()
glint.data.energy=7.6
bpy.ops.wm.save_as_mainfile(filepath=str(p/'Minuit-Pepin-Mirror.blend'),compress=True)
