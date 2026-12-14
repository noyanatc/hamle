# HAMLE — Blender ortak modülü: oyunun kaydedilmiş sahnesini ve modellerini Blender'da aynen kurar.
# Koordinat: three (x, y yukarı, z) -> Blender (x, -z, y)
import bpy, bmesh, json, os, sys, math, struct, subprocess, time
import numpy as np
from mathutils import Matrix, Quaternion, Vector

KOK = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SIN = os.path.join(KOK, 'araclar', 'sinema')
OYUNLAR = ('cs2.exe', 'WorldOfWarships.exe', 'WorldOfWarships64.exe')


def log(*a):
    print('[hamle]', *a, flush=True)


# ---------- oyun kuralı: Noyan oynarken ekran kartı işi durur ----------
def oyun_acik():
    try:
        out = subprocess.run(['tasklist', '/FO', 'CSV', '/NH'], capture_output=True, text=True, creationflags=0x08000000).stdout.lower()
        return [g for g in OYUNLAR if '"' + g.lower() + '"' in out]
    except Exception:
        return []


def oyun_bekle():
    g = oyun_acik()
    if not g:
        return
    log('oyun açık, ekran kartı işi bekliyor:', g)
    while oyun_acik():
        time.sleep(120)
    log('oyun kapandı, devam')


def t2b(a):
    """three noktaları (N,3) -> Blender"""
    a = np.asarray(a, dtype=np.float64).reshape(-1, 3)
    return np.stack([a[:, 0], -a[:, 2], a[:, 1]], axis=1)


def hex2lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def temizle():
    bpy.ops.wm.read_factory_settings(use_empty=True)


# ---------- GPU ----------
def gpu_ayarla(sc, tur='OPTIX'):
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for t in (tur, 'CUDA'):
        try:
            prefs.compute_device_type = t
            prefs.get_devices()
            devs = [d for d in prefs.devices if d.type == t]
            if devs:
                for d in prefs.devices:
                    d.use = d.type == t
                sc.cycles.device = 'GPU'
                log('aygıt', t, [d.name for d in devs])
                return t
        except Exception as e:
            log('aygıt hatası', t, e)
    sc.cycles.device = 'CPU'
    return 'CPU'


# ---------- mesh yardımcıları ----------
def mesh_yap(ad, verts, tris, col=None, coll=None, mat=None, smooth=False):
    me = bpy.data.meshes.new(ad)
    verts = np.asarray(verts, dtype=np.float32).reshape(-1, 3)
    tris = np.asarray(tris, dtype=np.int32).reshape(-1, 3)
    me.vertices.add(len(verts))
    me.vertices.foreach_set('co', verts.ravel())
    me.loops.add(tris.size)
    me.loops.foreach_set('vertex_index', tris.ravel())
    me.polygons.add(len(tris))
    me.polygons.foreach_set('loop_start', np.arange(0, tris.size, 3, dtype=np.int32))
    me.polygons.foreach_set('loop_total', np.full(len(tris), 3, dtype=np.int32))
    me.update(calc_edges=True)
    if col is not None:
        col = np.asarray(col, dtype=np.float32).reshape(-1, 4)
        a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        a.data.foreach_set('color', col.ravel())
    if smooth:
        me.shade_smooth()
    if mat:
        me.materials.append(mat)
    ob = bpy.data.objects.new(ad, me)
    (coll or bpy.context.scene.collection).objects.link(ob)
    return ob


def srgb2lin(c):
    c = np.asarray(c, dtype=np.float32)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


# ---------- malzemeler ----------
def mat_vc(ad, rough=0.82, spec=0.25):
    m = bpy.data.materials.new(ad)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'Col'
    nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = spec
    return m


def mat_renk(ad, hexc, rough=0.85, alpha=1.0, inst_col=False):
    m = bpy.data.materials.new(ad)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    c = hex2lin(hexc)
    if inst_col:
        a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'Col'
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1
        mx.inputs[6].default_value = (*c, 1)
        nt.links.new(a.outputs['Color'], mx.inputs[7])
        nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    else:
        b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Roughness'].default_value = rough
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
    return m


def tex_ort(path):
    """dokunun ortalama rengi (oyundaki textureLod(.., 12) ile aynı amaç)"""
    im = bpy.data.images.load(path, check_existing=True)
    px = np.empty(len(im.pixels), dtype=np.float32); im.pixels.foreach_get(px)
    px = px.reshape(-1, 4)[:, :3]
    return np.maximum(px.mean(0), 0.05), im


def mat_arazi(look):
    """oyundaki arazi gölgelendiricisinin Blender karşılığı (aynı dokular, aynı tonlar, aynı karışım)"""
    m = bpy.data.materials.new('Arazi'); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; Lk = nt.links
    b = N['Principled BSDF']; b.inputs['Roughness'].default_value = 0.95; b.inputs['Specular IOR Level'].default_value = 0.1
    geo = N.new('ShaderNodeNewGeometry')
    # three xz = (x, -y_blender)
    sep = N.new('ShaderNodeSeparateXYZ'); Lk.new(geo.outputs['Position'], sep.inputs[0])
    neg = N.new('ShaderNodeMath'); neg.operation = 'MULTIPLY'; neg.inputs[1].default_value = -1; Lk.new(sep.outputs['Y'], neg.inputs[0])
    xz = N.new('ShaderNodeCombineXYZ'); Lk.new(sep.outputs['X'], xz.inputs['X']); Lk.new(neg.outputs[0], xz.inputs['Y'])

    def vm(op, a, bb=None, val=None):
        n = N.new('ShaderNodeVectorMath'); n.operation = op
        Lk.new(a, n.inputs[0]) if not isinstance(a, (tuple, list)) else None
        if isinstance(a, (tuple, list)): n.inputs[0].default_value = a
        if bb is not None: Lk.new(bb, n.inputs[1])
        if val is not None: n.inputs[1].default_value = val
        return n

    def math(op, a, b2=None, v=None):
        n = N.new('ShaderNodeMath'); n.operation = op
        if isinstance(a, (int, float)): n.inputs[0].default_value = a
        else: Lk.new(a, n.inputs[0])
        if b2 is not None:
            if isinstance(b2, (int, float)): n.inputs[1].default_value = b2
            else: Lk.new(b2, n.inputs[1])
        return n.outputs[0]

    def vn(scale, offset=0.0):
        # vn(xz/scale + offset): değer gürültüsü ~ Blender Noise (ayrıntı 0)
        d = vm('DIVIDE', xz.outputs[0], val=(scale, scale, 1))
        a = vm('ADD', d.outputs[0], val=(offset, offset, 0))
        n = N.new('ShaderNodeTexNoise'); n.noise_dimensions = '2D'; n.inputs['Scale'].default_value = 1.0; n.inputs['Detail'].default_value = 0.0; n.inputs['Distortion'].default_value = 0.0
        Lk.new(a.outputs[0], n.inputs['Vector'])
        return n.outputs['Fac']

    def sstep(x, e0, e1):
        mr = N.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'; mr.clamp = True
        mr.inputs['From Min'].default_value = e0; mr.inputs['From Max'].default_value = e1
        Lk.new(x, mr.inputs['Value']); return mr.outputs['Result']

    uv = vm('DIVIDE', xz.outputs[0], val=(26, 26, 1)).outputs[0]
    tdir = os.path.join(KOK, 'assets', 't')

    def tri(fn, sc, tone):
        avg, im = tex_ort(os.path.join(tdir, fn))
        p = vm('SCALE', uv); p.inputs['Scale'].default_value = sc
        p2 = vm('SCALE', p.outputs[0]); p2.inputs['Scale'].default_value = 0.23
        p3 = vm('ADD', p2.outputs[0], val=(0.37, 0.37, 0))
        t1 = N.new('ShaderNodeTexImage'); t1.image = im; Lk.new(p.outputs[0], t1.inputs['Vector'])
        t2 = N.new('ShaderNodeTexImage'); t2.image = im; Lk.new(p3.outputs[0], t2.inputs['Vector'])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs['Factor'].default_value = 0.4
        Lk.new(t1.outputs['Color'], mx.inputs[6]); Lk.new(t2.outputs['Color'], mx.inputs[7])
        dv = vm('DIVIDE', mx.outputs[2], val=tuple(float(x) for x in avg))
        dt = vm('DOT_PRODUCT', dv.outputs[0], val=(0.33, 0.42, 0.25))
        l = dt.outputs['Value']
        k = math('ADD', math('MULTIPLY', l, 0.9), 0.1)  # mix(1, l, 0.9)
        out = N.new('ShaderNodeVectorMath'); out.operation = 'SCALE'; out.inputs[0].default_value = tuple(tone)
        Lk.new(k, out.inputs['Scale'])
        return out.outputs[0]

    T = look['tones']
    g1 = tri('withered_grass.jpg', 1.0, T['g1']); g2 = tri('sparse_grass.jpg', 0.8, T['g2'])
    d = tri('dry_ground_01.jpg', 0.7, T['d']); r = tri('rocky_terrain_02.jpg', 0.6, T['r'])
    n1 = math('ADD', math('MULTIPLY', vn(140), 0.6), math('MULTIPLY', vn(47), 0.4))

    def mixc(f, a, bb):
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'
        Lk.new(f, mx.inputs['Factor']); Lk.new(a, mx.inputs[6]); Lk.new(bb, mx.inputs[7]); return mx.outputs[2]
    c = mixc(sstep(n1, 0.35, 0.75), g1, g2)
    c = mixc(math('MULTIPLY', sstep(vn(90, 13.1), 0.55, 0.8), 0.7), c, d)
    nsep = N.new('ShaderNodeSeparateXYZ'); Lk.new(geo.outputs['Normal'], nsep.inputs[0])
    slope = math('SUBTRACT', 1.0, nsep.outputs['Z'])
    c = mixc(sstep(math('ADD', slope, math('MULTIPLY', math('SUBTRACT', n1, 0.5), 0.12)), 0.10, 0.30), c, r)
    k = math('ADD', math('ADD', 0.94, math('MULTIPLY', vn(9), 0.1)), math('MULTIPLY', math('SUBTRACT', vn(400), 0.5), 0.06))
    fin = N.new('ShaderNodeVectorMath'); fin.operation = 'SCALE'; Lk.new(c, fin.inputs[0]); Lk.new(k, fin.inputs['Scale'])
    Lk.new(fin.outputs[0], b.inputs['Base Color'])
    return m


# ---------- sabit sahne ----------
def ot_tutamı():
    """oyundaki ot kartının yerine 3 yapraklı küçük tutam (doku yerine geometri)"""
    v, t = [], []
    for k in range(5):
        a = k * math.pi / 5 + 0.3
        ca, sa = math.cos(a), math.sin(a)
        lean = 0.25 * ((k % 3) - 1)
        b = len(v)
        for (x, y) in ((-0.07, 0), (0.07, 0), (lean, 0.9 + 0.1 * (k % 2))):
            v.append((x * ca + (lean * sa if y > 0.5 else 0), y, x * sa))
        t.append((b, b + 1, b + 2))
    return np.array(v, dtype=np.float64), np.array(t)


def sabit_kur(dosya, coll):
    d = json.load(open(dosya + '.json', encoding='utf-8'))
    raw = open(dosya + '.bin', 'rb').read()

    def arr(r):
        if not r: return None
        dt = {'Float32Array': np.float32, 'Uint32Array': np.uint32, 'Uint16Array': np.uint16}[r['type']]
        return np.frombuffer(raw, dtype=dt, count=r['len'] // np.dtype(dt).itemsize, offset=r['off'])
    look = d['look']
    mats = {}
    nesneler = {'terrain': None}
    for i, it in enumerate(d['items']):
        pos = arr(it['pos']).reshape(-1, 3).astype(np.float64)
        idx = arr(it['idx'])
        tris = idx.reshape(-1, 3) if idx is not None else np.arange(len(pos)).reshape(-1, 3)
        mw = np.array(it['mw'], dtype=np.float64).reshape(4, 4).T
        mat = it['mat']
        if it['tag'] == 'terrain':
            p = (np.c_[pos, np.ones(len(pos))] @ mw.T)[:, :3]
            ob = mesh_yap('Arazi', t2b(p), tris, coll=coll, mat=mat_arazi(look), smooth=True)
            # tüm araziyi kaplayan UV (ışık pişirme için)
            me = ob.data; uvl = me.uv_layers.new(name='UV')
            pb = t2b(p); x0, x1, y0, y1 = pb[:, 0].min(), pb[:, 0].max(), pb[:, 1].min(), pb[:, 1].max()
            vi = np.empty(len(me.loops), dtype=np.int32); me.loops.foreach_get('vertex_index', vi)
            uv = np.stack([(pb[vi, 0] - x0) / (x1 - x0), (pb[vi, 1] - y0) / (y1 - y0)], 1).astype(np.float32)
            uvl.data.foreach_set('uv', uv.ravel())
            ob['uvbox'] = [x0, x1, y0, y1]
            nesneler['terrain'] = ob
            continue
        # renk
        col = None
        if it['inst']:
            n = it['count']
            ims = arr(it['im']).reshape(n, 4, 4).transpose(0, 2, 1)  # sütun öncelikli -> satır
            ic = arr(it['ic']).reshape(n, 3) if it['ic'] else None
            base = pos; btris = tris
            if mat['type'] == 'MeshBasicMaterial':  # ot kartları -> tutam
                base, btris = ot_tutamı()
                base = base * np.array([1.0, 1.0, 1.0])
            nb = len(base)
            hp = np.c_[base, np.ones(nb)]
            allp = np.einsum('nij,vj->nvi', ims, hp)[:, :, :3].reshape(-1, 3)
            allt = (btris[None, :, :] + (np.arange(n) * nb)[:, None, None]).reshape(-1, 3)
            if ic is not None:
                col = np.repeat(np.c_[ic, np.ones(n)], nb, axis=0)
            key = (mat['type'], mat['color'], ic is not None)
            if key not in mats:
                hc = '#9c8148' if mat['type'] == 'MeshBasicMaterial' else (mat['color'] or '#ffffff')  # kuru ot rengi
                mats[key] = mat_renk('m%d' % len(mats), hc, inst_col=ic is not None)
            mesh_yap('Ot' if mat['type'] == 'MeshBasicMaterial' else 'S%03d' % i, t2b(allp), allt, col=col, coll=coll, mat=mats[key])
            continue
        p = (np.c_[pos, np.ones(len(pos))] @ mw.T)[:, :3]
        if mat['vc'] and it['col']:
            c = arr(it['col']).reshape(-1, it['colN'])
            col = np.c_[c[:, :3], np.ones(len(c))] if it['colN'] == 3 else c
            key = ('vc',)
            if key not in mats: mats[key] = mat_vc('vc', rough=0.95, spec=0.1)
        else:
            alpha = mat['opacity'] if mat['transparent'] else 1.0
            key = (mat['type'], mat['color'], alpha)
            if key not in mats:
                mats[key] = mat_renk('m%d' % len(mats), mat['color'] or '#ffffff', rough=0.15 if alpha < 1 else 0.85, alpha=alpha)
        mesh_yap('S%03d' % i, t2b(p), tris, col=col, coll=coll, mat=mats[key], smooth=it['mat']['flat'] is False and it['nor'] is not None and len(p) > 2000)
    return d, nesneler


# ---------- oyunun modelleri ----------
class Modeller:
    def __init__(self):
        mdir = os.path.join(KOK, 'assets', 'm')
        self.man = json.load(open(os.path.join(mdir, 'models.json'), encoding='utf-8'))
        self.mdir = mdir
        self.rig = {}
        self.cache = {}
        self.mat = mat_vc('Asker', rough=0.78, spec=0.3)

    def _rig(self, rn):
        if rn not in self.rig:
            R = self.man['rigs'][rn]
            b = np.fromfile(os.path.join(self.mdir, 'rig_%s.bin' % rn), dtype=np.float16).astype(np.float32)
            self.rig[rn] = b.reshape(R['rows'], R['J'], 3, 4)
        return self.rig[rn]

    def _model(self, name):
        if name not in self.cache:
            M = self.man['models'][name]
            raw = np.fromfile(os.path.join(self.mdir, M['file']), dtype=np.uint8)
            L = M['layout']; nv = M['nv']
            P = np.frombuffer(raw[L['pos']['off']:L['pos']['off'] + L['pos']['len']].tobytes(), dtype=np.int16).reshape(nv, 4)[:, :3].astype(np.float32) / 32767 * M['pq']
            C = np.frombuffer(raw[L['col']['off']:L['col']['off'] + L['col']['len']].tobytes(), dtype=np.uint8).reshape(nv, 4).astype(np.float32) / 255
            SI = np.frombuffer(raw[L['si']['off']:L['si']['off'] + L['si']['len']].tobytes(), dtype=np.uint8).reshape(nv, 4).astype(np.int32)
            SW = np.frombuffer(raw[L['sw']['off']:L['sw']['off'] + L['sw']['len']].tobytes(), dtype=np.uint8).reshape(nv, 4).astype(np.float32) / 255
            I = np.frombuffer(raw[L['idx']['off']:L['idx']['off'] + L['idx']['len']].tobytes(), dtype=np.uint16)
            l0 = M['lods'][0]
            tris = I[l0['start']:l0['start'] + l0['count']].astype(np.int32).reshape(-1, 3)
            # renkler oyunda sRGB bayt olarak; Blender'a doğrusal ver
            Cl = np.c_[srgb2lin(C[:, :3]), np.ones(nv)]
            self.cache[name] = (M, P, Cl, SI, SW, tris)
        return self.cache[name]

    def poz(self, name, row):
        """modelin rig satırındaki duruşu (CPU deri giydirme) -> Blender köşeleri"""
        M, P, C, SI, SW, tris = self._model(name)
        B = self._rig(M['rig'])[row]  # (J,3,4)
        Mv = B[SI]  # (nv,4,3,4)
        Mw = (Mv * SW[:, :, None, None]).sum(1)  # (nv,3,4)
        ph = np.c_[P, np.ones(len(P))]
        p = np.einsum('nij,nj->ni', Mw, ph)
        return t2b(p), tris, C


def kutuphane(modeller, anahtarlar, coll):
    """(model, satır) duruşlarını sıralı nesneler olarak kur; Pick Instance sırası ada göre"""
    for k, (name, row) in enumerate(anahtarlar):
        v, t, c = modeller.poz(name, row)
        mesh_yap('L%05d' % k, v, t, col=c, coll=coll, mat=modeller.mat, smooth=False)


def kalabalik_dugum(lib_coll):
    """noktalara kütüphaneden kopya yerleştiren geometri düğümü (lib, rot_z, olcek öznitelikleri)"""
    ng = bpy.data.node_groups.new('Kalabalik', 'GeometryNodeTree')
    ng.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    ng.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N = ng.nodes; L = ng.links
    gi = N.new('NodeGroupInput'); go = N.new('NodeGroupOutput')
    ci = N.new('GeometryNodeCollectionInfo'); ci.inputs['Collection'].default_value = lib_coll
    ci.inputs['Separate Children'].default_value = True; ci.inputs['Reset Children'].default_value = True
    ci.transform_space = 'ORIGINAL'
    iop = N.new('GeometryNodeInstanceOnPoints')
    iop.inputs['Pick Instance'].default_value = True
    na = N.new('GeometryNodeInputNamedAttribute'); na.data_type = 'INT'; na.inputs['Name'].default_value = 'lib'
    nr = N.new('GeometryNodeInputNamedAttribute'); nr.data_type = 'FLOAT'; nr.inputs['Name'].default_value = 'rotz'
    ns = N.new('GeometryNodeInputNamedAttribute'); ns.data_type = 'FLOAT'; ns.inputs['Name'].default_value = 'olcek'
    cx = N.new('ShaderNodeCombineXYZ'); L.new(nr.outputs['Attribute'], cx.inputs['Z'])
    L.new(gi.outputs[0], iop.inputs['Points'])
    L.new(ci.outputs[0], iop.inputs['Instance'])
    L.new(na.outputs['Attribute'], iop.inputs['Instance Index'])
    L.new(cx.outputs[0], iop.inputs['Rotation'])
    L.new(ns.outputs['Attribute'], iop.inputs['Scale'])
    L.new(iop.outputs[0], go.inputs[0])
    return ng


def kalabalik_nesne(ng, coll):
    me = bpy.data.meshes.new('KalabalikNokta')
    ob = bpy.data.objects.new('Kalabalik', me)
    coll.objects.link(ob)
    mod = ob.modifiers.new('GN', 'NODES'); mod.node_group = ng
    return ob


def kalabalik_guncelle(ob, pts, lib, rotz, olcek):
    me = ob.data
    me.clear_geometry()
    n = len(pts)
    me.vertices.add(n)
    if n:
        me.vertices.foreach_set('co', np.asarray(pts, dtype=np.float32).ravel())
    for ad, tip, v in (('lib', 'INT', lib), ('rotz', 'FLOAT', rotz), ('olcek', 'FLOAT', olcek)):
        a = me.attributes.get(ad) or me.attributes.new(ad, tip, 'POINT')
        if n:
            a.data.foreach_set('value', np.asarray(v, dtype=np.int32 if tip == 'INT' else np.float32))
    me.update()
