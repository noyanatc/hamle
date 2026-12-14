# HAMLE — araziye ışık pişirme (Blender Cycles): tepelerin ve kayaların yumuşak gölgesi (R) + ortam ışığı örtmesi / AO (G)
# blender -b --factory-startup --python isik.py -- <bolum> [genislik] [yukseklik]
# Çıktı: assets/t/isik_<bolum>.jpg  (arazinin tamamını kaplar: three x -1700..1700, z -2350..1850)
import sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy
from mathutils import Vector
import ortak as O

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
BOLUM = argv[0] if argv else 'malazgirt'
GW = int(argv[1]) if len(argv) > 1 else 1024
GH = int(argv[2]) if len(argv) > 2 else 1280
ORNEK = int(argv[3]) if len(argv) > 3 else 256

O.oyun_bekle()
O.temizle()
sc = bpy.context.scene
O.gpu_ayarla(sc)
sc.cycles.samples = ORNEK
coll = bpy.data.collections.new('Sabit'); sc.collection.children.link(coll)
d, ns = O.sabit_kur(os.path.join(O.SIN, BOLUM, 'static_0'), coll)
ter = ns['terrain']
# otlar pişirmeye katılmaz (çok küçük, gürültü yapar); dağ halkası da (araziyi gölgelemesin diye değil, uzakta)
for ob in coll.objects:
    if ob.name.startswith('Ot'):
        ob.hide_render = True
# oyundaki güneş yönü, yumuşak gölge
s = Vector(O.t2b(d['sun'])[0]); s.normalize()
sund = bpy.data.lights.new('Gunes', 'SUN'); sun = bpy.data.objects.new('Gunes', sund); sc.collection.objects.link(sun)
sund.angle = math.radians(4.0); sund.energy = 3.0
sun.rotation_mode = 'QUATERNION'; sun.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(s)
world = bpy.data.worlds.new('W'); sc.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (1, 1, 1, 1)
world.light_settings.distance = 520.0  # AO yarıçapı (oyun birimi)

# arazinin malzemesine pişirme hedefi
m = ter.data.materials[0]; nt = m.node_tree
img = bpy.data.images.new('pis', GW, GH, alpha=False, float_buffer=True)
tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = img; tn.interpolation = 'Linear'
uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'UV'; nt.links.new(uvn.outputs[0], tn.inputs['Vector'])
for n in nt.nodes: n.select = False
tn.select = True; nt.nodes.active = tn
bpy.ops.object.select_all(action='DESELECT')
ter.select_set(True); bpy.context.view_layer.objects.active = ter
ter.data.uv_layers.active = ter.data.uv_layers['UV']
sc.render.bake.margin = 4


def pis(tur):
    sc.cycles.bake_type = tur
    bpy.ops.object.bake(type=tur, margin=4)
    px = np.empty(GW * GH * 4, dtype=np.float32); img.pixels.foreach_get(px)
    return px.reshape(GH, GW, 4)[:, :, 0].copy()


golge = pis('SHADOW')
O.log('gölge', float(golge.min()), float(golge.max()), float(golge.mean()))
ao = pis('AO')
O.log('ao', float(ao.min()), float(ao.max()), float(ao.mean()))
# biraz yumuşat ve kapsamı sınırla: oyunda tamamen kararmasın
golge = np.clip(golge, 0, 1)
ao = np.clip((ao - 0.72) / 0.28, 0, 1) ** 1.3  # okunabilirlik için kontrast
out = np.ones((GH, GW, 4), dtype=np.float32)
out[:, :, 0] = golge; out[:, :, 1] = ao; out[:, :, 2] = 1.0
res = bpy.data.images.new('isik', GW, GH, alpha=False)
res.colorspace_settings.name = 'Non-Color'
res.pixels.foreach_set(out.ravel())
yol = os.path.join(O.KOK, 'assets', 't', 'isik_%s.jpg' % BOLUM)
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 88; sc.render.image_settings.color_mode = 'RGB'
res.save_render(yol, scene=sc)
O.log('yazıldı', yol, ter['uvbox'])
