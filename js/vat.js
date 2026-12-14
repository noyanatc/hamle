/* HAMLE 3 — animasyonlu toplu çizim (VAT / kemik dokusu).
   Her model: tek köşe tamponu + 3 sadeleştirme kademesi (LOD). Animasyonlar rig_*.bin içinde
   kare başına eklem matrisleri olarak bir dokuda durur; her kopya kendi klibini ve zamanını taşır.
   Yüzlerce asker tek çizim çağrısıyla, gölgeleriyle birlikte oynar. */
(function (H) {
  'use strict';
  const T = THREE;
  const V = H.VAT = { models: {}, rigs: {}, uTime: { value: 0 }, ready: false };

  const GLSL_COMMON = `
    uniform highp sampler2D uBones;
    uniform float uTime;
    uniform float uPQ;
    attribute vec4 aAnim;
    attribute vec4 aFx;
    attribute vec4 aPrev;
    attribute vec4 aSkI;
    attribute vec4 aSkW;
    attribute float aWave;
    varying float vOpa;
    varying float vHit;
    mat4 vatBone(int r, float j) {
      int x = int(j + 0.5) * 3;
      vec4 a = texelFetch(uBones, ivec2(x, r), 0);
      vec4 b = texelFetch(uBones, ivec2(x + 1, r), 0);
      vec4 c = texelFetch(uBones, ivec2(x + 2, r), 0);
      return mat4(a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0);
    }
    int vatRow(vec4 a) {
      float el = (uTime - a.z) * abs(a.w);
      float f = a.w > 0.0 ? mod(el, a.y) : clamp(el, 0.0, a.y - 1.0);
      return int(a.x + floor(max(f, 0.0)));
    }
    mat4 vatAt(int r) {
      mat4 m = vatBone(r, aSkI.x) * aSkW.x;
      if (aSkW.y > 0.0) m += vatBone(r, aSkI.y) * aSkW.y;
      if (aSkW.z > 0.0) m += vatBone(r, aSkI.z) * aSkW.z;
      if (aSkW.w > 0.0) m += vatBone(r, aSkI.w) * aSkW.w;
      return m;
    }
    mat4 vatSkin() {
      mat4 m = vatAt(vatRow(aAnim));
      // klipler arası yumuşak geçiş (0.22 sn)
      float cf = (uTime - aFx.w) / 0.22;
      if (cf < 1.0 && aPrev.y > 0.0) { float k = smoothstep(0.0, 1.0, max(cf, 0.0)); m = vatAt(vatRow(aPrev)) * (1.0 - k) + m * k; }
      return m;
    }
    vec3 vatPos() {
      vec3 p = position * uPQ;
      if (aWave > 0.0) p += normal * aWave * aWave * sin(uTime * 7.0 + p.x * 2.6 + p.y * 1.3 + aFx.z * 6.28) * 0.22;
      return p;
    }
    mat4 gSkin;
  `;

  function inject(mat, depth) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uBones = mat.userData.uBones;
      sh.uniforms.uTime = V.uTime;
      sh.uniforms.uPQ = mat.userData.uPQ;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\n' + GLSL_COMMON)
        .replace('#include <begin_vertex>', depth
          ? 'gSkin = vatSkin(); vec3 transformed = (gSkin * vec4(vatPos(), 1.0)).xyz; vOpa = aFx.x; vHit = aFx.y;'
          : 'vec3 transformed = (gSkin * vec4(vatPos(), 1.0)).xyz; vOpa = aFx.x; vHit = aFx.y;');
      if (!depth) {
        sh.vertexShader = sh.vertexShader
          .replace('#include <beginnormal_vertex>', 'gSkin = vatSkin(); vec3 objectNormal = normalize(mat3(gSkin) * normal);')
          .replace('#include <color_vertex>', `
            vColor = vec4(pow(color.rgb, vec3(2.2)), 1.0);
            #ifdef USE_INSTANCING_COLOR
              vColor.rgb *= instanceColor.rgb;
            #endif`);
      }
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying float vOpa; varying float vHit;
          float bayer4(vec2 p) { ivec2 i = ivec2(mod(p, 4.0)); int k = i.x + i.y * 4;
            float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.); return (m[k] + 0.5) / 16.0; }`)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (vOpa < 0.999 && vOpa < bayer4(gl_FragCoord.xy)) discard;');
      if (!depth) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, outgoingLight * vec3(1.6, 0.9, 0.75) + vec3(0.08, 0.02, 0.0), clamp(vHit, 0.0, 1.0) * 0.6);\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey = () => (depth ? 'vatD' : 'vatC');
  }

  function makeMaterial(rig, pq) {
    const ud = { uBones: { value: rig.tex }, uPQ: { value: pq } };
    const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    m.userData = ud; inject(m, false); if (H.toon) H.toon(m);
    const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
    d.userData = ud; inject(d, true);
    return { m, d };
  }

  /** model + LOD kopya kümeleri */
  class Batch {
    constructor(name, info, buf, rig, cap, scene) {
      this.name = name; this.info = info; this.rig = rig; this.cap = cap;
      const L = info.layout, nv = info.nv;
      const sl = (k, C) => new C(buf, L[k].off, L[k].len / C.BYTES_PER_ELEMENT);
      const P = new T.InterleavedBuffer(sl('pos', Int16Array), 4);
      const N = new T.InterleavedBuffer(sl('nor', Int8Array), 4);
      const C = new T.InterleavedBuffer(sl('col', Uint8Array), 4);
      const attrs = {
        position: new T.InterleavedBufferAttribute(P, 3, 0, true),
        normal: new T.InterleavedBufferAttribute(N, 3, 0, true),
        color: new T.InterleavedBufferAttribute(C, 3, 0, true),
        aWave: new T.InterleavedBufferAttribute(C, 1, 3, true),
        aSkI: new T.BufferAttribute(sl('si', Uint8Array), 4, false),
        aSkW: new T.BufferAttribute(sl('sw', Uint8Array), 4, true)
      };
      const idx = new T.BufferAttribute(sl('idx', Uint16Array), 1);
      const mats = makeMaterial(rig, info.pq);
      this.lods = info.lods.map((lod, k) => {
        const g = new T.BufferGeometry();
        for (const a in attrs) g.setAttribute(a, attrs[a]);
        g.setIndex(idx); g.setDrawRange(lod.start, lod.count);
        g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
        const anim = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); anim.setUsage(T.DynamicDrawUsage);
        const fx = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); fx.setUsage(T.DynamicDrawUsage);
        const pv = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); pv.setUsage(T.DynamicDrawUsage); g.setAttribute('aPrev', pv);
        g.setAttribute('aAnim', anim); g.setAttribute('aFx', fx);
        const mesh = new T.InstancedMesh(g, mats.m, cap);
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3); mesh.instanceColor.setUsage(T.DynamicDrawUsage);
        mesh.customDepthMaterial = mats.d;
        mesh.castShadow = k < 2; mesh.receiveShadow = false;
        mesh.frustumCulled = false; mesh.count = 0;
        scene.add(mesh);
        return { mesh, anim: anim.array, fx: fx.array, prev: pv.array, mat: mesh.instanceMatrix.array, col: mesh.instanceColor.array, n: 0 };
      });
    }
    begin() { for (const l of this.lods) l.n = 0; }
    /** bir kopya ekle: m: 16'lık matris dizisi (sütun öncelikli), clip, t0, rate, opa, hit, phase, tint */
    push(lod, e, clip, t0, rate, opa, hit, phase, r, g, b, pc, pt0, prate, tc) {
      const L = this.lods[lod]; if (L.n >= this.cap) return;
      const i = L.n++;
      L.mat.set(e, i * 16);
      const c = clip;
      L.anim[i * 4] = c.row; L.anim[i * 4 + 1] = c.frames; L.anim[i * 4 + 2] = t0; L.anim[i * 4 + 3] = c.loop ? c.fps * rate : -c.fps * rate;
      L.fx[i * 4] = opa; L.fx[i * 4 + 1] = hit; L.fx[i * 4 + 2] = phase; L.fx[i * 4 + 3] = pc ? tc : -1e4;
      if (pc) { L.prev[i * 4] = pc.row; L.prev[i * 4 + 1] = pc.frames; L.prev[i * 4 + 2] = pt0; L.prev[i * 4 + 3] = pc.loop ? pc.fps * prate : -pc.fps * prate; } else L.prev[i * 4 + 1] = 0;
      L.col[i * 3] = r; L.col[i * 3 + 1] = g; L.col[i * 3 + 2] = b;
    }
    end() {
      for (const L of this.lods) {
        const m = L.mesh; m.count = L.n;
        if (!L.n) continue;
        m.instanceMatrix.needsUpdate = true; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, L.n * 16);
        m.instanceColor.needsUpdate = true; m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, L.n * 3);
        const a = m.geometry.attributes.aAnim, f = m.geometry.attributes.aFx;
        a.needsUpdate = true; a.clearUpdateRanges(); a.addUpdateRange(0, L.n * 4);
        f.needsUpdate = true; f.clearUpdateRanges(); f.addUpdateRange(0, L.n * 4);
        const pa = m.geometry.attributes.aPrev; pa.needsUpdate = true; pa.clearUpdateRanges(); pa.addUpdateRange(0, L.n * 4);
      }
    }
    clip(n) { return this.rig.clips[n] || this.rig.clips.idle; }
  }
  V.Batch = Batch;

  /** modelleri yükle: yalnız caps içinde adı geçenler (bölüme göre); onProgress(0..1). Tekrar çağrılınca eksikleri ekler. */
  V.load = async function (base, scene, caps, onProgress) {
    V.base = base; V.scene = scene;
    if (!V.man) V.man = await (await fetch(base + 'models.json')).json();
    const man = V.man;
    const want = Object.keys(caps).filter((n) => man.models[n] && !V.models[n]);
    const rigFiles = Object.keys(man.rigs).filter((r) => !V.rigs[r]).map((r) => 'rig_' + r + '.bin');
    const files = rigFiles.concat(want.map((n) => man.models[n].file));
    let done = 0;
    const bufs = {};
    await Promise.all(files.map(async (f) => {
      const r = await fetch(base + f);
      if (!r.ok) throw new Error(f + ' yüklenemedi');
      bufs[f] = await r.arrayBuffer();
      done++; if (onProgress) onProgress(done / files.length);
    }));
    for (const [rn, ri] of Object.entries(man.rigs)) {
      if (V.rigs[rn]) continue;
      const data = new Uint16Array(bufs['rig_' + rn + '.bin']);
      const tex = new T.DataTexture(data, ri.J * 3, ri.rows, T.RGBAFormat, T.HalfFloatType);
      tex.minFilter = tex.magFilter = T.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
      V.rigs[rn] = { tex, clips: ri.clips, J: ri.J };
    }
    for (const mn of want) { const mi = man.models[mn]; V.models[mn] = new Batch(mn, mi, bufs[mi.file], V.rigs[mi.rig], caps[mn] || 64, scene); }
    V.ready = true;
    return V;
  };
})(globalThis.Hamle = globalThis.Hamle || {});
