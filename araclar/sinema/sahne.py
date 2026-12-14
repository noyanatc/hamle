# HAMLE — ara video işleyici (Blender Cycles). Oyunun kaydını (test/kayit.js) aynı modellerle film kalitesinde işler.
# blender -b --factory-startup --python sahne.py -- <cekim> [bas] [son] [ornek] [yuzde] [klasor]
import sys, os, math, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy
from mathutils import Quaternion, Vector, Matrix
import ortak as O

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
CEKIM = argv[0] if argv else 'malazgirt'
BAS = int(argv[1]) if len(argv) > 1 else 0
SON = int(argv[2]) if len(argv) > 2 else -1
ORNEK = int(argv[3]) if len(argv) > 3 else 48
YUZDE = int(argv[4]) if len(argv) > 4 else 100
KLASOR = argv[5] if len(argv) > 5 else 'png'
ADIM = int(argv[6]) if len(argv) > 6 else 1

D = os.path.join(O.SIN, CEKIM)
J = json.load(open(os.path.join(D, 'kareler.json'), encoding='utf-8'))
REC = np.fromfile(os.path.join(D, 'kareler.bin'), dtype=np.float32)
FR = J['frames']
if SON < 0 or SON > len(FR): SON = len(FR)
offs = np.cumsum([0] + [f['n'] * 8 for f in FR])

O.temizle()
sc = bpy.context.scene
cihaz = O.gpu_ayarla(sc)
r = sc.render
r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, YUZDE
r.fps = J['fps']
r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'
cy = sc.cycles
cy.samples = ORNEK; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.04
cy.use_denoising = True; cy.denoiser = 'OPTIX' if cihaz == 'OPTIX' else 'OPENIMAGEDENOISE'
cy.max_bounces = 4; cy.diffuse_bounces = 2; cy.glossy_bounces = 1; cy.transmission_bounces = 2; cy.transparent_max_bounces = 4; cy.volume_bounces = 0
cy.caustics_reflective = False; cy.caustics_refractive = False
r.use_persistent_data = True
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Punchy'
sc.view_settings.exposure = 0.55

# ---------- sabit sahneler ----------
statics = sorted(set(f['static'] for f in FR[BAS:SON]))
st_coll, st_data = {}, {}
for s in statics:
    c = bpy.data.collections.new('Sabit%d' % s); sc.collection.children.link(c)
    d, _ = O.sabit_kur(os.path.join(D, 'static_%d' % s), c)
    st_coll[s] = c; st_data[s] = d
    O.log('sabit sahne', s, d['level'])

# ---------- askerler: kullanılan (model, satır) duruşları ----------
keys = set()
for i in range(BAS, SON, ADIM):
    a = REC[offs[i]:offs[i + 1]].reshape(-1, 8)
    for mi, row in zip(a[:, 0].astype(int), a[:, 1].astype(int)):
        keys.add((J['names'][mi], int(row)))
keys = sorted(keys)
kidx = {k: i for i, k in enumerate(keys)}
lib = bpy.data.collections.new('Kutuphane'); sc.collection.children.link(lib)
M = O.Modeller()
t0 = time.time()
O.kutuphane(M, keys, lib)
O.log('kütüphane', len(keys), 'duruş', round(time.time() - t0, 1), 's')
sc.view_layers[0].layer_collection.children['Kutuphane'].exclude = True
crowd_coll = bpy.data.collections.new('Ordu'); sc.collection.children.link(crowd_coll)
ng = O.kalabalik_dugum(lib)
crowd = O.kalabalik_nesne(ng, crowd_coll)

# ---------- kamera, güneş, gök ----------
camd = bpy.data.cameras.new('Kam'); cam = bpy.data.objects.new('Kam', camd); sc.collection.objects.link(cam); sc.camera = cam
camd.sensor_fit = 'VERTICAL'; camd.clip_start = 1.0; camd.clip_end = 16000
camd.dof.use_dof = True; camd.dof.aperture_fstop = 2.2; camd.dof.aperture_blades = 7
sund = bpy.data.lights.new('Gunes', 'SUN'); sun = bpy.data.objects.new('Gunes', sund); sc.collection.objects.link(sun)
sund.angle = math.radians(2.5)
world = bpy.data.worlds.new('Gok'); sc.world = world; world.use_nodes = True
wn = world.node_tree.nodes; wl = world.node_tree.links
sky = wn.new('ShaderNodeTexSky'); sky.sky_type = 'NISHITA'; sky.sun_disc = False; sky.altitude = 800; sky.air_density = 1.4; sky.dust_density = 3.0
bg = wn['Background']; wl.new(sky.outputs[0], bg.inputs['Color'])

RX90 = Quaternion((1, 0, 0), math.radians(90))


def isik_kur(d):
    lk = d['look']
    s = Vector(O.t2b(d['sun'])[0]); s.normalize()
    el = math.asin(max(-1, min(1, s.z))); az = math.atan2(s.y, s.x)
    el2 = max(math.radians(8), el * 0.5)  # gün batımına yakın, uzun gölgeler; yön oyundakiyle aynı
    sb = Vector((math.cos(el2) * math.cos(az), math.cos(el2) * math.sin(az), math.sin(el2)))
    sun.rotation_mode = 'QUATERNION'; sun.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(sb)
    # sıcak ışık: oyunun güneş rengini altın tona çek
    c = O.hex2lin(lk['sunCol']); warm = (1.0, 0.55, 0.26)
    sund.color = tuple(min(1, 0.35 * a + 0.65 * b) for a, b in zip(c, warm))
    sund.energy = 5.5
    sky.sun_elevation = el2; sky.sun_rotation = (math.pi / 2 - az)
    bg.inputs['Strength'].default_value = 0.3
    return O.hex2lin(lk['horizon'])


# ---------- toz: yere yakın, gürültülü, ince hacim ----------
bpy.ops.mesh.primitive_cube_add(size=1)
toz = bpy.context.active_object; toz.name = 'Toz'
toz.scale = (3200, 3600, 60); toz.location = (0, 200, 18)
tm = bpy.data.materials.new('Toz'); tm.use_nodes = True
tn = tm.node_tree.nodes; tl = tm.node_tree.links
tn.remove(tn['Principled BSDF'])
pv = tn.new('ShaderNodeVolumePrincipled'); pv.inputs['Color'].default_value = (0.95, 0.78, 0.55, 1); pv.inputs['Anisotropy'].default_value = 0.55
nz = tn.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.004; nz.inputs['Detail'].default_value = 3
txc = tn.new('ShaderNodeTexCoord'); tl.new(txc.outputs['Object'], nz.inputs['Vector']); tl.new(txc.outputs['Generated'], nz.inputs['Vector'])
gz = tn.new('ShaderNodeSeparateXYZ'); tl.new(txc.outputs['Generated'], gz.inputs[0])
hf = tn.new('ShaderNodeMapRange'); hf.inputs['From Min'].default_value = 0.0; hf.inputs['From Max'].default_value = 1.0; hf.inputs['To Min'].default_value = 1.0; hf.inputs['To Max'].default_value = 0.0
tl.new(gz.outputs['Z'], hf.inputs['Value'])
nm = tn.new('ShaderNodeMapRange'); nm.inputs['From Min'].default_value = 0.42; nm.inputs['From Max'].default_value = 0.7
tl.new(nz.outputs['Fac'], nm.inputs['Value'])
m1 = tn.new('ShaderNodeMath'); m1.operation = 'MULTIPLY'; tl.new(nm.outputs['Result'], m1.inputs[0]); tl.new(hf.outputs['Result'], m1.inputs[1])
m2 = tn.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'; m2.inputs[1].default_value = 0.0035; tl.new(m1.outputs[0], m2.inputs[0])
tl.new(m2.outputs[0], pv.inputs['Density'])
tl.new(pv.outputs[0], tn['Material Output'].inputs['Volume'])
toz.data.materials.append(tm)
cy.volume_step_rate = 8.0; cy.volume_max_steps = 24

# ---------- sis / pus: Mist geçişi ile ufuk rengine karışım ----------
vl = sc.view_layers[0]; vl.use_pass_mist = True
world.mist_settings.start = 180; world.mist_settings.depth = 4200; world.mist_settings.falloff = 'QUADRATIC'
sc.use_nodes = True
ct = sc.node_tree; cn = ct.nodes; cl = ct.links
rl = cn['Render Layers']; comp = cn['Composite']
mix = cn.new('CompositorNodeMixRGB'); mix.blend_type = 'MIX'
pw = cn.new('CompositorNodeMath'); pw.operation = 'MULTIPLY'; pw.inputs[1].default_value = 0.55
cl.new(rl.outputs['Mist'], pw.inputs[0]); cl.new(pw.outputs[0], mix.inputs['Fac'])
cl.new(rl.outputs['Image'], mix.inputs[1])
gl = cn.new('CompositorNodeGlare'); gl.glare_type = 'FOG_GLOW'; gl.quality = 'MEDIUM'; gl.mix = -0.85; gl.threshold = 0.9
cl.new(mix.outputs[0], gl.inputs['Image'])
cl.new(gl.outputs['Image'], comp.inputs['Image'])

cur_static = None
outdir = os.path.join(D, KLASOR); os.makedirs(outdir, exist_ok=True)
for i in range(BAS, SON, ADIM):
    fn = os.path.join(outdir, '%04d.png' % i)
    if os.path.exists(fn):
        continue
    O.oyun_bekle()
    f = FR[i]
    if f['static'] != cur_static:
        cur_static = f['static']
        for s, c in st_coll.items():
            c.hide_render = s != cur_static
        hz = isik_kur(st_data[cur_static])
        mix.inputs[2].default_value = (*hz, 1)
        # Hattin: kuru otlar yakıldı; toz yerine yoğun gri duman
        duman = st_data[cur_static]['level'] == 'trailer1'
        m2.inputs[1].default_value = 0.022 if duman else 0.0035
        pv.inputs['Color'].default_value = (0.55, 0.5, 0.46, 1) if duman else (0.95, 0.78, 0.55, 1)
        toz.scale.z = 140 if duman else 60
    a = REC[offs[i]:offs[i + 1]].reshape(-1, 8)
    pts = O.t2b(a[:, 2:5])
    lib_i = [kidx[(J['names'][int(m)], int(rw))] for m, rw in zip(a[:, 0], a[:, 1])]
    O.kalabalik_guncelle(crowd, pts, lib_i, a[:, 5], a[:, 6])
    c = f['cam']
    cam.location = Vector(O.t2b(c['p'])[0])
    cam.rotation_mode = 'QUATERNION'
    cam.rotation_quaternion = RX90 @ Quaternion((c['q'][3], c['q'][0], c['q'][1], c['q'][2]))
    camd.angle_y = math.radians(c['fov'])
    tgt = Vector(O.t2b(f['target'])[0])
    camd.dof.focus_distance = (tgt - cam.location).length
    sc.frame_set(i)
    t1 = time.time()
    r.filepath = fn
    bpy.ops.render.render(write_still=True)
    O.log('kare', i, len(pts), 'asker', round(time.time() - t1, 1), 's')
O.log('bitti', CEKIM)
