/* HAMLE — 3D savaş alanı (Three.js, çevrimdışı gömülü). Simülasyonu çizer, kamerayı yönetir. */
(function (H) {
  'use strict';
  const W = H.W, HG = H.HGT;
  let T = null; // THREE

  // ---------- bölüm atmosferi: güneş açısı, renkler, sis ----------
  const MOOD = {
    gaugamela: { ground: 0xb4a06c, ground2: 0x9c8a58, sky: [0x9fb8cc, 0xe8dcc0], fog: 0xd9cfb4, fogN: 900, fogF: 3600, sunEl: 34, sunAz: 120, sun: 0xfff0d0, sunI: 2.4, amb: 0.95 },
    cannae: { ground: 0xa9a45e, ground2: 0x8d8c4a, sky: [0x86aed0, 0xe9e2c4], fog: 0xd8d6b8, fogN: 1000, fogF: 3800, sunEl: 52, sunAz: 150, sun: 0xfff4d8, sunI: 2.6, amb: 0.9 },
    malazgirt: { ground: 0xa99761, ground2: 0x8f7d4c, sky: [0x7fa7cf, 0xeadcb8], fog: 0xd7cba6, fogN: 1000, fogF: 3800, sunEl: 30, sunAz: 235, sun: 0xffe2a8, sunI: 2.6, amb: 0.85 },
    hattin: { hz: 0.62, ground: 0xbaa264, ground2: 0x9e8549, sky: [0xc9b278, 0xf0dc9a], fog: 0xd9bd72, fogN: 420, fogF: 2300, sunEl: 62, sunAz: 170, sun: 0xffe08a, sunI: 2.8, amb: 1.0, haze: true },
    ayncalut: { ground: 0x93995a, ground2: 0x777d45, sky: [0x8bb0d0, 0xeee3c6], fog: 0xd3d4bc, fogN: 900, fogF: 3600, sunEl: 24, sunAz: 95, sun: 0xffe7c0, sunI: 2.4, amb: 0.9 },
    azincourt: { hz: 0.7, ground: 0x5f6a40, ground2: 0x4b5433, sky: [0x7d8790, 0xb9bec0], fog: 0x9da3a5, fogN: 500, fogF: 2500, sunEl: 20, sunAz: 200, sun: 0xd8dde0, sunI: 0.9, amb: 1.35, wet: true },
    mohac: { ground: 0x84934f, ground2: 0x6b7a3e, sky: [0x88a9c9, 0xf0d9b0], fog: 0xd8cda8, fogN: 900, fogF: 3600, sunEl: 22, sunAz: 255, sun: 0xffd49a, sunI: 2.5, amb: 0.85 },
    austerlitz: { hz: 0.8, ground: 0x8d9078, ground2: 0x777a63, sky: [0x9fb0c4, 0xf2d7b4], fog: 0xc9ccc8, fogN: 650, fogF: 3000, sunEl: 12, sunAz: 110, sun: 0xffd9a8, sunI: 2.2, amb: 1.05, frost: true },
    egitim: { ground: 0x9aa063, ground2: 0x7f874e, sky: [0x8db4d6, 0xeee6cc], fog: 0xd8d8c0, fogN: 900, fogF: 3600, sunEl: 40, sunAz: 140, sun: 0xfff2d6, sunI: 2.5, amb: 0.95 }
  };
  const TEAM = [0x2f55a6, 0xa3302a];
  const TEAM_D = [0x1d3466, 0x611c17];

  const R = H.R = { ready: false, quality: 2, sel: [], fps: 60 };
  const Q_SOLDIERS = [18, 30, 46];

  // ---------- yardımcılar ----------
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  function prng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  H.prng = prng;
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const X = (x) => x - W / 2, Z = (y) => y - HG / 2;
  function distSeg(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  }
  function riverDist(t, x, y) { let d = 1e9; for (let i = 0; i < t.pts.length - 1; i++) { const a = t.pts[i], b = t.pts[i + 1]; d = Math.min(d, distSeg(x, y, a[0], a[1], b[0], b[1])); } return d; }
  const ell = (t, x, y) => { const dx = (x - t.x) / t.rx, dy = (y - t.y) / t.ry; return dx * dx + dy * dy; };

  // ---------- yükseklik ----------
  const HM = { x0: -400, y0: -400, w: 1800, h: 2300, step: 10, nx: 0, ny: 0, a: null };
  function rawHeight(L, x, y) {
    let h = 5 * Math.sin(x * 0.011 + 1.3) * Math.cos(y * 0.008) + 3 * Math.sin((x + y) * 0.019) + 2 * Math.cos((x - 2 * y) * 0.013);
    // oyun alanı dışında hafif tepeler (ufuk)
    const ox = x < 0 ? -x : x > W ? x - W : 0, oy = y < 0 ? -y : y > HG ? y - HG : 0;
    const o = Math.hypot(ox, oy);
    if (o > 0) h += Math.min(140, o * 0.22) * (0.6 + 0.4 * Math.sin(x * 0.006 + y * 0.004));
    for (const t of L.terrain) {
      if (t.kind === 'hill') {
        const e = ell(t, x, y), hh = (t.h || (t.decor ? 34 : 55)) * 1.75;
        if (t.plateau) h += hh * (e < 0.55 ? 1 : Math.exp(-(e - 0.55) * 2.6));
        else if (t.peak) h += hh * Math.exp(-e * 1.5);
        else h += hh * Math.exp(-e * 1.15);
      } else if (t.kind === 'river') {
        const d = riverDist(t, x, y), w = t.w * 1.6;
        if (d < w * 2.2) h -= (t.decor ? 6 : 12) * Math.exp(-(d / w) * (d / w));
      } else if (t.kind === 'lake') {
        const e = ell(t, x, y); if (e < 1.6) h -= 16 * Math.exp(-e * 1.4);
      } else if (t.kind === 'marsh') {
        const e = ell(t, x, y); if (e < 1.3) h -= 4 * (1 - e / 1.3);
      } else if (t.kind === 'forest') {
        const e = ell(t, x, y); if (e < 1.2) h += 4 * (1 - e / 1.2);
      }
    }
    return h;
  }
  function buildHeights(L) {
    HM.nx = Math.round(HM.w / HM.step) + 1; HM.ny = Math.round(HM.h / HM.step) + 1;
    HM.a = new Float32Array(HM.nx * HM.ny);
    for (let j = 0; j < HM.ny; j++) for (let i = 0; i < HM.nx; i++) HM.a[j * HM.nx + i] = rawHeight(L, HM.x0 + i * HM.step, HM.y0 + j * HM.step);
  }
  function hAt(x, y) {
    if (!HM.a) return 0;
    const fx = clamp((x - HM.x0) / HM.step, 0, HM.nx - 1.001), fy = clamp((y - HM.y0) / HM.step, 0, HM.ny - 1.001);
    const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, n = HM.nx, a = HM.a;
    const h00 = a[j * n + i], h10 = a[j * n + i + 1], h01 = a[(j + 1) * n + i], h11 = a[(j + 1) * n + i + 1];
    return (h00 * (1 - u) + h10 * u) * (1 - v) + (h01 * (1 - u) + h11 * u) * v;
  }
  R.hAt = hAt;

  // ---------- geometri birleştirme ----------
  function part(g, x, y, z, rx, ry, rz, col) {
    g = g.index ? g.toNonIndexed() : g;
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)).setPosition(x, y, z);
    g.applyMatrix4(m);
    const c = new T.Color(col == null ? 0xffffff : col), n = g.attributes.position.count, ca = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { ca[i * 3] = c.r; ca[i * 3 + 1] = c.g; ca[i * 3 + 2] = c.b; }
    g.setAttribute('color', new T.BufferAttribute(ca, 3));
    return g;
  }
  function merge(list) {
    let n = 0; for (const g of list) n += g.attributes.position.count;
    const p = new Float32Array(n * 3), no = new Float32Array(n * 3), c = new Float32Array(n * 3);
    let o = 0;
    for (const g of list) { p.set(g.attributes.position.array, o * 3); no.set(g.attributes.normal.array, o * 3); c.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.BufferAttribute(p, 3)); out.setAttribute('normal', new T.BufferAttribute(no, 3)); out.setAttribute('color', new T.BufferAttribute(c, 3));
    out.computeBoundingSphere();
    return out;
  }
  const SKIN = 0xd6ad84, WOOD = 0x6e4c2c, METAL = 0xb9bec4, DARK = 0x2a2520, LEATHER = 0x5a3d26;
  // Modeller -Z yönüne bakar; yükseklik ≈ 15 birim (piyade)
  function buildKinds() {
    const B = (w, h, d) => new T.BoxGeometry(w, h, d), C = (r1, r2, h, s) => new T.CylinderGeometry(r1, r2, h, s || 6);
    const K = {};
    // piyade (mızrak + kalkan)
    K.foot = {
      team: merge([part(B(4.2, 6.2, 2.8), 0, 8.6, 0), part(B(1.6, 4.6, 1.8), -1.1, 3.3, 0), part(B(1.6, 4.6, 1.8), 1.1, 3.3, 0), part(B(0.6, 5.6, 4.6), -2.7, 8.4, -0.6)]),
      gear: merge([part(B(2.6, 2.6, 2.6), 0, 13.1, 0, 0, 0, 0, SKIN), part(C(1.7, 1.7, 1.4, 6), 0, 14.9, 0, 0, 0, 0, METAL), part(C(0.25, 0.25, 24, 4), 2.8, 12, -1.2, 0.18, 0, 0, WOOD), part(new T.ConeGeometry(0.6, 2.2, 4), 2.8, 23.8, -3.4, 0.18, 0, 0, METAL)])
    };
    // yeniçeri / tüfekli
    K.gun = {
      team: merge([part(B(4.2, 7.0, 2.8), 0, 8.2, 0), part(B(1.6, 4.4, 1.8), -1.1, 3.1, 0), part(B(1.6, 4.4, 1.8), 1.1, 3.1, 0), part(B(3.0, 4.2, 3.0), 0, 16.4, 0.6)]),
      gear: merge([part(B(2.6, 2.6, 2.6), 0, 13.1, 0, 0, 0, 0, SKIN), part(C(0.3, 0.3, 15, 4), 2.4, 10.5, -3.0, 1.2, 0, 0, WOOD)])
    };
    // okçu (yay)
    const bow = new T.TorusGeometry(4.2, 0.28, 3, 10, Math.PI);
    K.archer = {
      team: merge([part(B(4.0, 6.0, 2.6), 0, 8.6, 0), part(B(1.5, 4.6, 1.7), -1.0, 3.3, 0), part(B(1.5, 4.6, 1.7), 1.0, 3.3, 0)]),
      gear: merge([part(B(2.5, 2.5, 2.5), 0, 13.0, 0, 0, 0, 0, SKIN), part(bow, 2.6, 10.4, -1.6, 0, Math.PI / 2, Math.PI / 2, WOOD), part(B(1.4, 5, 1.4), -1.6, 9.5, 1.8, 0.2, 0, 0, LEATHER)])
    };
    // ağır süvari (mızrak)
    const horse = (col) => [part(B(4.0, 4.6, 11.5), 0, 9.6, 0, 0, 0, 0, col), part(B(2.4, 5.2, 3.0), 0, 13.2, -5.6, -0.6, 0, 0, col), part(B(2.0, 2.4, 4.6), 0, 15.4, -8.0, 0.2, 0, 0, col),
      part(B(1.2, 7.4, 1.4), -1.4, 3.7, -4.2, 0, 0, 0, col), part(B(1.2, 7.4, 1.4), 1.4, 3.7, -4.2, 0, 0, 0, col), part(B(1.2, 7.4, 1.4), -1.4, 3.7, 4.2, 0, 0, 0, col), part(B(1.2, 7.4, 1.4), 1.4, 3.7, 4.2, 0, 0, 0, col),
      part(B(0.8, 4.0, 1.2), 0, 10.4, 6.2, 0.6, 0, 0, DARK)];
    K.horse = {
      team: merge([part(B(3.6, 5.6, 2.8), 0, 15.6, 0.4), part(B(4.6, 0.6, 7.0), 0, 12.2, 0.4)]),
      gear: merge(horse(0xffffff).concat([part(B(2.4, 2.4, 2.4), 0, 19.6, 0.4, 0, 0, 0, SKIN), part(C(1.5, 1.6, 1.8, 6), 0, 21.3, 0.4, 0, 0, 0, METAL), part(C(0.28, 0.28, 30, 4), 2.4, 17.5, -4.0, 1.25, 0, 0, WOOD)]))
    };
    // hafif süvari (atlı okçu)
    K.hArch = {
      team: merge([part(B(3.4, 5.2, 2.6), 0, 15.4, 0.4), part(B(4.4, 0.5, 6.0), 0, 12.2, 0.4)]),
      gear: merge(horse(0xffffff).concat([part(B(2.3, 2.3, 2.3), 0, 19.2, 0.4, 0, 0, 0, SKIN), part(new T.ConeGeometry(1.7, 2.4, 6), 0, 21.2, 0.4, 0, 0, 0, LEATHER), part(new T.TorusGeometry(3.4, 0.25, 3, 10, Math.PI), 2.4, 16.4, -0.8, 0, Math.PI / 2, Math.PI / 2, WOOD)]))
    };
    // top
    K.cannon = {
      team: merge([part(B(7, 1.2, 9), 0, 3.2, 1.0)]),
      gear: merge([part(C(1.5, 2.1, 16, 8), 0, 6.4, -2.0, Math.PI / 2 - 0.12, 0, 0, 0x3b3f42), part(C(3.4, 3.4, 0.9, 10), -4.0, 3.4, 2.0, 0, 0, Math.PI / 2, WOOD), part(C(3.4, 3.4, 0.9, 10), 4.0, 3.4, 2.0, 0, 0, Math.PI / 2, WOOD)])
    };
    return K;
  }
  const KIND_OF = { inf: 'foot', hinf: 'foot', jan: 'gun', arch: 'archer', hcav: 'horse', lcav: 'hArch', art: 'cannon' };

  // ---------- sahne ----------
  let renderer, scene, camera, sun, hemi, terrain, world, decals, overlay, labelsEl;
  let kinds = null, meshes = {}, vis = new Map(), deadBuf = {}, flags = new Map();
  let arrows, arrowList = [], parts, partList = [], fogLayer = null;

  R.init = function (canvas, labelsRoot) {
    T = window.THREE;
    if (!T) throw new Error('THREE yok');
    labelsEl = labelsRoot;
    renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__hamleTest });
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    scene = new T.Scene();
    camera = new T.PerspectiveCamera(38, 1, 5, 9000);
    hemi = new T.HemisphereLight(0xdfe8f0, 0x6b5a3a, 1);
    scene.add(hemi);
    sun = new T.DirectionalLight(0xffffff, 2.4);
    sun.castShadow = true;
    sun.shadow.camera.left = -900; sun.shadow.camera.right = 900; sun.shadow.camera.top = 1000; sun.shadow.camera.bottom = -1000;
    sun.shadow.camera.near = 10; sun.shadow.camera.far = 4000; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 1.5;
    scene.add(sun); scene.add(sun.target);
    kinds = buildKinds();
    R.quality = guessQuality();
    applyQuality();
    R.ready = true;
    R.resize();
  };
  function guessQuality() {
    const n = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
    if (window.__hamleTest) return 1;
    if (n >= 6 && mem >= 4) return 2;
    if (n >= 4) return 1;
    return 0;
  }
  function applyQuality() {
    const q = R.quality;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, [1.25, 1.75, 2.25][q]));
    renderer.shadowMap.enabled = q >= 1;
    sun.castShadow = q >= 1;
    sun.shadow.mapSize.set(q >= 2 ? 2048 : 1024, q >= 2 ? 2048 : 1024);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  R.resize = function () {
    if (!renderer) return;
    const c = renderer.domElement, r = c.parentElement.getBoundingClientRect();
    R.cw = Math.max(10, r.width); R.ch = Math.max(10, r.height);
    renderer.setSize(R.cw, R.ch, false);
    camera.aspect = R.cw / R.ch; camera.updateProjectionMatrix();
    if (parts) parts.material.uniforms.uScale.value = R.ch * renderer.getPixelRatio() * 0.5 / Math.tan(camera.fov * Math.PI / 360);
    fitDefault(false);
  };

  // ---------- kamera ----------
  const cam = R.cam = { tx: 0, tz: 120, d: 1600, yaw: 0, pitch: 0.95, follow: null, anim: null };
  function fitDist(pitch) {
    // tüm alan görünsün: dikey açı ve en-boy oranına göre
    const fovV = camera.fov * Math.PI / 180, fovH = 2 * Math.atan(Math.tan(fovV / 2) * camera.aspect);
    const needW = (W + 120) / 2 / Math.tan(fovH / 2);
    const needH = (HG * Math.sin(pitch) + 140) / 2 / Math.tan(fovV / 2);
    return Math.max(needW, needH) * 1.02;
  }
  function fitDefault(force) {
    if (!force && cam.user) return;
    const v = defaultView(); cam.pitch = v.pitch; cam.yaw = 0; cam.tx = 0; cam.tz = v.tz; cam.d = v.d;
  }
  function defaultView() { const fovV = camera.fov * Math.PI / 180, fovH = 2 * Math.atan(Math.tan(fovV / 2) * camera.aspect); return { pitch: 0.95, tz: 150, d: Math.max(700, (960 / 2) / Math.tan(fovH / 2)) }; }
  R.resetView = function () { cam.user = false; cam.follow = null; const v = defaultView(); animTo({ tx: 0, tz: v.tz, yaw: 0, pitch: v.pitch, d: v.d }); };
  R.birdsEye = function () { cam.user = true; cam.follow = null; animTo({ tx: 0, tz: 0, yaw: 0, pitch: 1.5, d: fitDist(1.5) }); };
  R.isBirdsEye = () => cam.pitch > 1.4;
  function animTo(to) { cam.anim = { from: { tx: cam.tx, tz: cam.tz, yaw: cam.yaw, pitch: cam.pitch, d: cam.d }, to, t: 0 }; }
  R.camPan = function (dxPx, dyPx) {
    cam.user = true; cam.follow = null; cam.anim = null;
    const k = cam.d * 2 * Math.tan(camera.fov * Math.PI / 360) / R.ch;
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
    const fx = dxPx * k, fz = dyPx * k / Math.max(0.35, Math.sin(cam.pitch));
    cam.tx = clamp(cam.tx - (fx * cy + fz * sy), -W * 0.7, W * 0.7);
    cam.tz = clamp(cam.tz - (-fx * sy + fz * cy), -HG * 0.65, HG * 0.65);
  };
  R.camZoom = function (f) { cam.user = true; cam.anim = null; cam.d = clamp(cam.d / f, 220, fitDist(cam.pitch) * 1.5); };
  R.camRotate = function (da) { cam.user = true; cam.anim = null; cam.yaw += da; };
  R.camTilt = function (dp) { cam.user = true; cam.anim = null; cam.pitch = clamp(cam.pitch + dp, 0.35, 1.53); };
  R.followUnit = function (key) { cam.follow = key; cam.user = true; animTo({ tx: cam.tx, tz: cam.tz, yaw: cam.yaw, pitch: Math.min(cam.pitch, 0.85), d: Math.min(cam.d, 700) }); };
  R.stopFollow = function () { cam.follow = null; };
  function updateCamera(dt) {
    if (cam.anim) {
      const a = cam.anim; a.t = Math.min(1, a.t + dt / 0.7);
      const e = 1 - Math.pow(1 - a.t, 3);
      for (const k of ['tx', 'tz', 'yaw', 'pitch', 'd']) cam[k] = a.from[k] + (a.to[k] - a.from[k]) * e;
      if (a.t >= 1) cam.anim = null;
    }
    if (cam.follow) {
      const v = vis.get(cam.follow);
      if (v && v.u && v.u.state !== 'gone') { cam.tx += (X(v.u.x) - cam.tx) * Math.min(1, dt * 3); cam.tz += (Z(v.u.y) - cam.tz) * Math.min(1, dt * 3); }
    }
    const th = hAt(cam.tx + W / 2, cam.tz + HG / 2);
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    camera.position.set(cam.tx + Math.sin(cam.yaw) * cp * cam.d, th + sp * cam.d, cam.tz + Math.cos(cam.yaw) * cp * cam.d);
    camera.up.set(-Math.sin(cam.yaw) * (sp > 0.999 ? 1 : 0), 1, -Math.cos(cam.yaw) * (sp > 0.999 ? 1 : 0)).normalize();
    camera.lookAt(cam.tx, th, cam.tz);
    camera.far = cam.d * 4 + 3000; camera.updateProjectionMatrix();
    if (scene.fog && R.M) { const hz = R.M.hz || 1; scene.fog.near = cam.d * 0.95 * hz; scene.fog.far = cam.d * (2.4 + 1.2 * hz) + 900 * hz; }
  }

  // ---------- ekran <-> dünya ----------
  const _v = { a: null, b: null };
  R.toWorld = function (px, py) {
    if (!_v.a) { _v.a = new T.Vector3(); _v.b = new T.Vector3(); }
    const ndx = (px / R.cw) * 2 - 1, ndy = -(py / R.ch) * 2 + 1;
    const o = _v.a.set(ndx, ndy, -1).unproject(camera), d = _v.b.set(ndx, ndy, 1).unproject(camera).sub(o).normalize();
    let h = 0, x = 0, z = 0;
    for (let i = 0; i < 4; i++) {
      if (Math.abs(d.y) < 1e-4) break;
      const t = (h - o.y) / d.y; if (t < 0) return null;
      x = o.x + d.x * t; z = o.z + d.z * t;
      h = hAt(x + W / 2, z + HG / 2);
    }
    return { x: x + W / 2, y: z + HG / 2 };
  };
  const _p = { v: null };
  R.toScreen = function (x, y, up) {
    if (!_p.v) _p.v = new T.Vector3();
    const v = _p.v.set(X(x), hAt(x, y) + (up || 0), Z(y)).project(camera);
    return { x: (v.x + 1) / 2 * R.cw, y: (1 - v.y) / 2 * R.ch, behind: v.z > 1 };
  };
  R.pxPerUnit = function (x, y) {
    const a = R.toScreen(x, y, 0), b = R.toScreen(x + 50, y, 0);
    return Math.hypot(b.x - a.x, b.y - a.y) / 50;
  };

  // ---------- bölüm kurulumu ----------
  R.setLevel = function (L) {
    if (!R.ready) return;
    R.L = L;
    const base = L.reverseOf || L.id;
    const M = R.M = MOOD[base] || MOOD.egitim;
    if (world) { scene.remove(world); disposeTree(world); }
    world = new T.Group(); scene.add(world);
    decals = new T.Group(); world.add(decals);
    overlay = new T.Group(); world.add(overlay);
    buildHeights(L);
    // gökyüzü ve sis
    scene.background = skyTexture(M.sky[0], M.sky[1]);
    scene.fog = new T.Fog(M.fog, M.fogN, M.fogF);
    hemi.color.set(M.frost ? 0xe6eef6 : 0xeef0f0); hemi.groundColor.set(M.ground2); hemi.intensity = M.amb;
    sun.color.set(M.sun); sun.intensity = M.sunI;
    const el = M.sunEl * Math.PI / 180, az = M.sunAz * Math.PI / 180;
    sun.position.set(Math.sin(az) * Math.cos(el) * 2000, Math.sin(el) * 2000, -Math.cos(az) * Math.cos(el) * 2000);
    sun.target.position.set(0, 0, 0);
    buildTerrain(L, M);
    buildFeatures(L, M);
    buildUnitsMeshes(L);
    buildFx();
    vis.clear(); flags.forEach((f) => world.remove(f.g)); flags.clear();
    for (const k in deadBuf) deadBuf[k].n = 0;
    arrowList.length = 0; partList.length = 0;
    if (labelsEl) labelsEl.innerHTML = '';
    R.labels = new Map(); R.points = null;
    cam.user = false; cam.follow = null; cam.anim = null; fitDefault(true);
    R.decalCache = {};
  };
  function disposeTree(o) { o.traverse((c) => { if (c.geometry && !c.geometry.__keep) c.geometry.dispose(); if (c.material) { const m = Array.isArray(c.material) ? c.material : [c.material]; m.forEach((x) => { if (x.map) x.map.dispose(); x.dispose(); }); } }); }
  function skyTexture(top, bottom) {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    const a = '#' + new T.Color(top).getHexString(), b = '#' + new T.Color(bottom).getHexString();
    gr.addColorStop(0, a); gr.addColorStop(0.75, b); gr.addColorStop(1, b);
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }

  function buildTerrain(L, M) {
    const segX = R.quality >= 2 ? 150 : 110, segY = Math.round(segX * HM.h / HM.w);
    const g = new T.PlaneGeometry(HM.w, HM.h, segX, segY);
    g.rotateX(-Math.PI / 2);
    g.translate(HM.x0 + HM.w / 2 - W / 2, 0, HM.y0 + HM.h / 2 - HG / 2);
    const pos = g.attributes.position, n = pos.count, col = new Float32Array(n * 3);
    const c1 = new T.Color(M.ground), c2 = new T.Color(M.ground2), tmp = new T.Color();
    const cForest = new T.Color(0x3f5a2c), cMud = new T.Color(0x4d3b28), cMarsh = new T.Color(0x56603a), cSand = new T.Color(0xc2b282), cWater = new T.Color(0x52707e), cRock = new T.Color(0x8c7d62), cFrost = new T.Color(0xdfe3e2), cBrush = new T.Color(0x9b8240);
    const rnd = prng(hash(L.id + 'grd'));
    const sd = sun.position.clone().normalize();
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i) + W / 2, y = pos.getZ(i) + HG / 2;
      const h = rawHeight(L, x, y);
      pos.setY(i, h);
      const nz = 0.5 + 0.5 * Math.sin(x * 0.031 + Math.cos(y * 0.027) * 2) * Math.cos(y * 0.019 - x * 0.004);
      tmp.copy(c1).lerp(c2, clamp(nz * 0.8 + (rnd() - 0.5) * 0.25, 0, 1));
      if (h > 30) tmp.lerp(cRock, clamp((h - 30) / 120, 0, 0.45));
      // tepe gölgesi (güneşe dönük yamaçlar aydınlık, arkası koyu) ve yükseklik tonu
      const gx = (rawHeight(L, x + 6, y) - rawHeight(L, x - 6, y)) / 12, gy = (rawHeight(L, x, y + 6) - rawHeight(L, x, y - 6)) / 12;
      const nl = 1 / Math.hypot(gx, 1, gy), lit = (-gx * sd.x + sd.y - gy * sd.z) * nl, flat = sd.y;
      tmp.multiplyScalar(clamp(1 + (lit - flat) * 1.35, 0.55, 1.35));
      if (h > 12) tmp.lerp(c1.clone().multiplyScalar(1.12), clamp((h - 12) / 160, 0, 0.25));
      for (const t of L.terrain) {
        if (t.kind === 'forest') { const e = ell(t, x, y); if (e < 1.05) tmp.lerp(cForest, clamp((1.05 - e) * 3, 0, 0.85)); }
        else if (t.kind === 'mud') { const e = ell(t, x, y); if (e < 1.2) tmp.lerp(cMud, clamp((1.2 - e) * 2, 0, 0.85)); }
        else if (t.kind === 'marsh') { const e = ell(t, x, y); if (e < 1.2) tmp.lerp(cMarsh, clamp((1.2 - e) * 2, 0, 0.8)); }
        else if (t.kind === 'brush') { const e = ell(t, x, y); if (e < 1.1) tmp.lerp(cBrush, clamp((1.1 - e) * 1.2, 0, 0.45) * (0.5 + nz * 0.5)); }
        else if (t.kind === 'river') { const d = riverDist(t, x, y); if (d < t.w * 2.4) tmp.lerp(cSand, clamp(1 - d / (t.w * 2.4), 0, 0.6)); }
        else if (t.kind === 'lake') { const e = ell(t, x, y); if (e < 1.4) tmp.lerp(cSand, clamp((1.4 - e) * 1.5, 0, 0.6)); }
      }
      if (M.frost) tmp.lerp(cFrost, clamp(0.18 + nz * 0.25 + (h > 20 ? 0.15 : 0), 0, 0.55));
      if (M.wet) tmp.multiplyScalar(0.92);
      // oyun alanı dışı soluk
      const out = Math.max(x < 0 ? -x : x > W ? x - W : 0, y < 0 ? -y : y > HG ? y - HG : 0);
      if (out > 0) tmp.lerp(c2, clamp(out / 300, 0, 0.5));
      col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.computeVertexNormals();
    terrain = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true }));
    terrain.receiveShadow = true;
    world.add(terrain);
    // su yüzeyleri
    const wmat = new T.MeshLambertMaterial({ color: M.frost ? 0x9fb6c4 : M.wet ? 0x5d7078 : 0x4f7d96, transparent: true, opacity: M.frost ? 0.92 : 0.86 });
    for (const t of L.terrain) {
      if (t.kind === 'lake') {
        const m = new T.Mesh(new T.CircleGeometry(1, 40), wmat); m.rotation.x = -Math.PI / 2; m.scale.set(t.rx * 1.05, t.ry * 1.05, 1);
        m.position.set(X(t.x), -6, Z(t.y)); world.add(m);
      } else if (t.kind === 'river') {
        const pts = t.pts, w = t.w * (t.decor ? 0.8 : 1.15), verts = [], idx = [];
        const dense = [];
        for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], s = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 25); for (let k = 0; k < s; k++) dense.push([a[0] + (b[0] - a[0]) * k / s, a[1] + (b[1] - a[1]) * k / s]); }
        dense.push(pts[pts.length - 1]);
        for (let i = 0; i < dense.length; i++) {
          const p = dense[i], q = dense[Math.min(dense.length - 1, i + 1)], r0 = dense[Math.max(0, i - 1)];
          let dx = q[0] - r0[0], dy = q[1] - r0[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
          const y0 = Math.min(hAt(p[0], p[1]) + 3.5, -1);
          verts.push(X(p[0] - dy * w), y0, Z(p[1] + dx * w), X(p[0] + dy * w), y0, Z(p[1] - dx * w));
          if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        }
        const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute(verts, 3)); rg.setIndex(idx); rg.computeVertexNormals();
        const m = new T.Mesh(rg, wmat); m.material.side = T.DoubleSide; world.add(m);
      } else if (t.kind === 'spring') {
        const m = new T.Mesh(new T.CircleGeometry(16, 20), wmat); m.rotation.x = -Math.PI / 2; m.position.set(X(t.x), hAt(t.x, t.y) + 1.2, Z(t.y)); world.add(m);
      }
    }
    if (M.wet) { // Azincourt: yağmur sonrası su birikintileri
      const pm = new T.MeshLambertMaterial({ color: 0x8d989c, transparent: true, opacity: 0.55 });
      const r = prng(hash('puddle'));
      for (const t of L.terrain) if (t.kind === 'mud') for (let i = 0; i < 26; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.95, x = t.x + Math.cos(a) * t.rx * d, y = t.y + Math.sin(a) * t.ry * d;
        const m = new T.Mesh(new T.CircleGeometry(1, 12), pm); m.rotation.x = -Math.PI / 2; m.scale.set(8 + r() * 18, 5 + r() * 10, 1); m.rotation.z = r() * 3;
        m.position.set(X(x), hAt(x, y) + 0.6, Z(y)); world.add(m);
      }
    }
  }

  function buildFeatures(L, M) {
    const rnd = prng(hash(L.id + 'feat'));
    // ormanlar: örneklenmiş ağaçlar
    const trees = [];
    for (const t of L.terrain) if (t.kind === 'forest') {
      const n = Math.min(R.quality >= 2 ? 520 : 300, Math.round(t.rx * t.ry / 520));
      for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()), x = t.x + Math.cos(a) * t.rx * d, y = t.y + Math.sin(a) * t.ry * d; if (x < -60 || x > W + 60) continue; trees.push([x, y, 0.8 + rnd() * 0.7]); }
    }
    if (trees.length) {
      const tg = merge([part(new T.CylinderGeometry(1.4, 2, 10, 5), 0, 5, 0, 0, 0, 0, WOOD), part(new T.ConeGeometry(10, 22, 7), 0, 19, 0, 0, 0, 0, M.wet ? 0x3a5230 : 0x46602f), part(new T.ConeGeometry(7.5, 16, 7), 0, 28, 0, 0, 0, 0, M.wet ? 0x40592f : 0x4f6a34)]);
      const im = new T.InstancedMesh(tg, new T.MeshLambertMaterial({ vertexColors: true }), trees.length);
      const m4 = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), e = new T.Euler();
      trees.forEach((tr, i) => { p.set(X(tr[0]), hAt(tr[0], tr[1]) - 1, Z(tr[1])); q.setFromEuler(e.set(0, rnd() * 6, 0)); s.set(tr[2], tr[2] * (0.9 + rnd() * 0.3), tr[2]); m4.compose(p, q, s); im.setMatrixAt(i, m4); });
      im.castShadow = true; im.receiveShadow = true; world.add(im);
    }
    // çalılık (Hattin), sazlık (bataklık)
    const bushes = [];
    for (const t of L.terrain) if (t.kind === 'brush' || t.kind === 'marsh') {
      const n = Math.round(t.rx * t.ry / (t.kind === 'brush' ? 650 : 500));
      for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()), x = t.x + Math.cos(a) * t.rx * d, y = t.y + Math.sin(a) * t.ry * d; bushes.push([x, y, t.kind]); }
    }
    if (bushes.length) {
      const bg = merge([part(new T.IcosahedronGeometry(4, 0), 0, 2.5, 0, 0, 0, 0, 0xffffff)]);
      const im = new T.InstancedMesh(bg, new T.MeshLambertMaterial({ vertexColors: true }), bushes.length);
      const m4 = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), c = new T.Color();
      bushes.forEach((b, i) => { const k = 0.6 + rnd() * 0.9; p.set(X(b[0]), hAt(b[0], b[1]), Z(b[1])); s.set(k, k * (b[2] === 'marsh' ? 1.8 : 0.8), k); m4.compose(p, q, s); im.setMatrixAt(i, m4); im.setColorAt(i, c.set(b[2] === 'marsh' ? 0x6f7a43 : 0x8f7a3e).multiplyScalar(0.8 + rnd() * 0.4)); });
      im.receiveShadow = true; world.add(im);
    }
    // kale (Malazgirt)
    for (const t of L.terrain) if (t.kind === 'fort') {
      const g = new T.Group(), sm = new T.MeshLambertMaterial({ color: 0xa8957a });
      const h0 = hAt(t.x, t.y);
      const wall = new T.Mesh(new T.BoxGeometry(150, 26, 12), sm); wall.position.set(0, 13, 30); g.add(wall);
      const w2 = wall.clone(); w2.position.set(0, 13, -30); g.add(w2);
      const w3 = new T.Mesh(new T.BoxGeometry(12, 26, 60), sm); w3.position.set(-75, 13, 0); g.add(w3); const w4 = w3.clone(); w4.position.x = 75; g.add(w4);
      for (const [x, z] of [[-75, 30], [75, 30], [-75, -30], [75, -30], [0, 30]]) { const tw = new T.Mesh(new T.CylinderGeometry(10, 11, 40, 8), sm); tw.position.set(x, 20, z); g.add(tw); }
      g.position.set(X(t.x), h0, Z(t.y)); g.traverse((c) => { c.castShadow = true; c.receiveShadow = true; }); world.add(g);
    }
    // Austerlitz sisi: vadide yere yakın katmanlar (güneş doğunca dağılır)
    fogLayer = null;
    for (const t of L.terrain) if (t.kind === 'fog') {
      const mat = new T.MeshBasicMaterial({ map: softTex(), color: 0xf1f1ee, transparent: true, opacity: 0.55, depthWrite: false, fog: false });
      const g = new T.Group();
      for (let i = 0; i < 26; i++) {
        const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 0.9, x = t.x + Math.cos(a) * t.rx * d, y = t.y + Math.sin(a) * t.ry * d;
        const m = new T.Mesh(new T.PlaneGeometry(1, 1), mat); m.rotation.x = -Math.PI / 2; m.rotation.z = rnd() * 6;
        const s = 160 + rnd() * 170; m.scale.set(s, s * 0.7, 1); m.position.set(X(x), hAt(x, y) + 10 + i * 0.6, Z(y)); m.renderOrder = 2; g.add(m);
      }
      world.add(g); fogLayer = { g, mat, base: 0.55 };
    }
  }
  let _soft = null;
  function softTex() {
    if (_soft) return _soft;
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    _soft = new T.CanvasTexture(c); _soft.__keep = true; return _soft;
  }

  // ---------- askerler ----------
  function soldiersFor(d, maxMen) {
    const q = Q_SOLDIERS[R.quality];
    const k = clamp(0.62 + 0.62 * Math.sqrt(d.men / maxMen), 0.6, 1.3);
    if (d.type === 'art') return 3;
    if (d.type === 'hcav' || d.type === 'lcav') return Math.max(8, Math.round(q * 0.62 * k));
    return Math.max(10, Math.round(q * k));
  }
  function buildUnitsMeshes(L) {
    for (const k in meshes) { const m = meshes[k]; world.remove(m.team); world.remove(m.gear); }
    meshes = {}; deadBuf = {};
    const all = L.player.concat(L.enemy), maxMen = Math.max.apply(null, all.map((d) => d.men));
    R.maxMen = maxMen;
    const cap = {};
    const add = (k, n) => { cap[k] = (cap[k] || 0) + n; };
    for (const d of all) { const n = soldiersFor(d, maxMen), k = KIND_OF[d.type]; add(k, n); if (d.type === 'art') add('foot', 6); }
    for (const k in kinds) {
      const dead = k === 'cannon' ? 0 : Math.min(500, Math.round((cap[k] || 0) * 0.9));
      const n = (cap[k] || 0) + dead;
      if (!n) continue;
      const team = new T.InstancedMesh(kinds[k].team, new T.MeshLambertMaterial({ vertexColors: true }), n);
      const gear = new T.InstancedMesh(kinds[k].gear, new T.MeshLambertMaterial({ vertexColors: true }), n);
      team.geometry.__keep = gear.geometry.__keep = true;
      team.instanceMatrix.setUsage(T.DynamicDrawUsage); gear.instanceMatrix.setUsage(T.DynamicDrawUsage);
      const c = new T.Color(1, 1, 1);
      for (let i = 0; i < n; i++) { team.setColorAt(i, c); gear.setColorAt(i, c); }
      team.instanceColor.setUsage(T.DynamicDrawUsage); gear.instanceColor.setUsage(T.DynamicDrawUsage);
      team.castShadow = gear.castShadow = R.quality >= 1; team.receiveShadow = gear.receiveShadow = false;
      team.frustumCulled = gear.frustumCulled = false;
      team.count = gear.count = 0;
      world.add(team); world.add(gear);
      meshes[k] = { team, gear, cap: n, alive: cap[k] || 0, deadCap: dead, n: 0 };
      deadBuf[k] = { n: 0, i: 0, list: [] };
    }
  }

  // birlik düzeni: yerel (sağ, ileri) konumları
  function layout(u, n) {
    const cav = u.type === 'hcav' || u.type === 'lcav', art = u.type === 'art';
    const sp = art ? 40 : cav ? 17 : 11.5, dep = art ? 24 : cav ? 21 : 11;
    const out = [];
    const form = u.form || (u.beh === 'yield' ? 'crescent' : 'line');
    if (art) { for (let i = 0; i < n; i++) out.push([(i - (n - 1) / 2) * sp, 0]); return out; }
    if (form === 'wedge') {
      let row = 0, left = n;
      while (left > 0) { const cnt = Math.min(left, 1 + row * 2); for (let j = 0; j < cnt; j++) out.push([(j - (cnt - 1) / 2) * sp * 0.95, -row * dep]); left -= cnt; row++; }
      return out;
    }
    let cols, rows;
    if (form === 'column') { cols = cav ? 3 : 4; rows = Math.ceil(n / cols); }
    else { rows = cav ? 2 : (n > 30 ? 4 : 3); cols = Math.ceil(n / rows); }
    const halfW = (cols - 1) / 2 * sp;
    const bend = form === 'crescent' ? (1 - 2 * Math.min(1, (u.yielded || 0) / 110)) : 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols && out.length < n; c++) {
      const lx = (c - (cols - 1) / 2) * sp + (r % 2 ? sp * 0.3 : 0);
      let lf = -r * dep;
      if (bend) { const k = halfW ? lx / halfW : 0; lf += (1 - k * k) * halfW * 0.32 * bend; }
      out.push([lx, lf]);
    }
    return out;
  }
  function visFor(u) {
    const key = u.side + ':' + u.id;
    let v = vis.get(key);
    if (v) { v.u = u; return v; }
    const d = (u.side === 0 ? R.L.player : R.L.enemy).find((x) => x.id === u.id) || u;
    const N = soldiersFor({ type: u.type, men: u.men0 }, R.maxMen);
    const rnd = prng(hash(key));
    v = { key, u, N, kind: KIND_OF[u.type], s: [], crew: [], rnd, hide: 0 };
    const lay = layout(u, N), f = [Math.cos(u.facing), Math.sin(u.facing)], r = [-f[1], f[0]];
    for (let i = 0; i < N; i++) {
      const p = lay[i];
      v.s.push({ x: u.x + r[0] * p[0] + f[0] * p[1], y: u.y + r[1] * p[0] + f[1] * p[1], face: u.facing, ph: rnd() * 6.28, jx: (rnd() - 0.5) * 2.2, jy: (rnd() - 0.5) * 2.2, alive: true, sc: [rnd() - 0.5, rnd() - 0.5], tint: 0.86 + rnd() * 0.24, coat: rnd() });
    }
    if (u.type === 'art') for (let i = 0; i < 6; i++) v.crew.push({ x: u.x, y: u.y, face: u.facing, ph: rnd() * 6, jx: 0, jy: 0, alive: true, sc: [rnd() - 0.5, rnd() - 0.5], tint: 0.9 + rnd() * 0.2, coat: 0 });
    vis.set(key, v);
    return v;
  }

  const _m = { m: null, q: null, e: null, p: null, s: null, c: null };
  function mats() { if (!_m.m) { _m.m = new T.Matrix4(); _m.q = new T.Quaternion(); _m.e = new T.Euler(); _m.p = new T.Vector3(); _m.s = new T.Vector3(1, 1, 1); _m.c = new T.Color(); } return _m; }
  function putSoldier(mk, i, x, y, h, rotY, tilt, team, tint, coat, scale) {
    const M = mats();
    M.p.set(X(x), h, Z(y));
    M.q.setFromEuler(M.e.set(tilt || 0, rotY, 0, 'YXZ'));
    const k = (scale || 1) * 1.55;
    M.s.set(k, k, k);
    M.m.compose(M.p, M.q, M.s);
    mk.team.setMatrixAt(i, M.m); mk.gear.setMatrixAt(i, M.m);
    mk.team.setColorAt(i, M.c.set(team).multiplyScalar(tint));
    if (mk === meshes.horse || mk === meshes.hArch) {
      const coats = [0x7a5236, 0x4a3426, 0x9a7a55, 0xcfc6b8, 0x2f2722];
      M.c.set(coats[Math.floor(coat * coats.length) % coats.length]);
      mk.gear.setColorAt(i, M.c);
    } else mk.gear.setColorAt(i, M.c.setRGB(1, 1, 1));
  }
  function addDead(kind, x, y, face, team) {
    const m = meshes[kind], db = deadBuf[kind];
    if (!m || !m.deadCap) return;
    db.list[db.i] = { x, y, face, team, tint: 0.55 + Math.random() * 0.15, roll: (Math.random() - 0.5) * 0.6 };
    db.i = (db.i + 1) % m.deadCap; db.n = Math.min(m.deadCap, db.n + 1);
  }

  function updateSoldiers(S, dt, opts) {
    for (const k in meshes) meshes[k].n = 0;
    const plan = opts.mode === 'plan' || opts.mode === 'static';
    const tnow = S.t;
    for (const u of S.units) {
      const v = visFor(u);
      const hiddenFoe = u.side === 1 && u.hidden && !u.revealed;
      if (hiddenFoe) { v.hide = 1; continue; }
      const mk = meshes[v.kind];
      if (!mk) continue;
      const aliveN = u.state === 'gone' ? 0 : Math.max(u.men > 0 ? 1 : 0, Math.ceil(v.N * u.men / u.men0 - 0.15));
      let cur = 0; for (const s of v.s) if (s.alive) cur++;
      // ölenleri yere yatır
      while (cur > aliveN && u.state !== 'gone') {
        const idx = Math.floor(v.rnd() * v.s.length);
        let k = idx; while (!v.s[k].alive) k = (k + 1) % v.s.length;
        const s = v.s[k]; s.alive = false; cur--;
        if (u.type !== 'art') addDead(v.kind === 'horse' || v.kind === 'hArch' ? v.kind : v.kind, s.x, s.y, s.face, TEAM_D[u.side]);
      }
      const lay = layout(u, v.N);
      const f = [Math.cos(u.facing), Math.sin(u.facing)], r = [-f[1], f[0]];
      const rout = u.state === 'rout' || u.state === 'gone' || u.fleeing;
      const moving = u.moving > 0.15;
      const speed = (u.T.speed || 40) * (rout ? 1.6 : 1.35) * (u.pace === 'run' ? 1.3 : 1);
      const teamCol = TEAM[u.side];
      const fight = u.engaged.length > 0 && u.state === 'ok';
      const scale = u.type === 'hinf' ? 1.08 : 1;
      let li = 0;
      for (let i = 0; i < v.s.length; i++) {
        const s = v.s[i];
        if (!s.alive) continue;
        const p = lay[li++] || [0, 0];
        let tx = u.x + r[0] * p[0] + f[0] * p[1] + s.jx, ty = u.y + r[1] * p[0] + f[1] * p[1] + s.jy;
        if (rout) {
          s.flee = (s.flee || 0) + dt;
          const spread = 30 + s.flee * 26;
          tx += s.sc[0] * spread * 2.2; ty += s.sc[1] * spread * 2.2;
        } else s.flee = 0;
        if (fight) { tx += f[0] * Math.sin(tnow * 7 + s.ph) * 2.2; ty += f[1] * Math.sin(tnow * 7 + s.ph) * 2.2; }
        const dx = tx - s.x, dy = ty - s.y, dd = Math.hypot(dx, dy);
        if (plan || dd > 260) { s.x = tx; s.y = ty; }
        else if (dd > 0.01) {
          const st = Math.min(dd, speed * dt * (dd > 30 ? 1.5 : 1));
          s.x += dx / dd * st; s.y += dy / dd * st;
        }
        let face = u.facing;
        if (rout && dd > 2) face = Math.atan2(dy, dx);
        else if (dd > 6 && !fight) face = Math.atan2(dy, dx);
        let df = face - s.face; while (df > Math.PI) df -= 6.283; while (df < -Math.PI) df += 6.283;
        s.face += df * Math.min(1, dt * 6);
        const walking = (moving || dd > 3) && !plan;
        s.ph += dt * (v.kind === 'horse' || v.kind === 'hArch' ? 11 : 8) * (walking ? 1 : 0);
        const bob = walking ? Math.abs(Math.sin(s.ph)) * (v.kind === 'horse' || v.kind === 'hArch' ? 1.8 : 1.0) : 0;
        const h = hAt(s.x, s.y) + bob;
        putSoldier(mk, mk.n++, s.x, s.y, h, yawOf(s.face), 0, teamCol, s.tint * (u.side === 0 && u.hidden ? 0.7 : 1), s.coat, scale);
      }
      // topçu mürettebatı
      if (u.type === 'art' && meshes.foot) {
        v.crew.forEach((s, i) => {
          if (u.state === 'gone' || i >= 6 * u.men / u.men0 + 0.5) return;
          const ci = Math.floor(i / 2), side = i % 2 ? 1 : -1, p = lay[ci] || [0, 0];
          const tx = u.x + r[0] * (p[0] + side * 7) + f[0] * (p[1] - 10), ty = u.y + r[1] * (p[0] + side * 7) + f[1] * (p[1] - 10);
          s.x += (tx - s.x) * Math.min(1, dt * 4); s.y += (ty - s.y) * Math.min(1, dt * 4);
          putSoldier(meshes.foot, meshes.foot.n++, s.x, s.y, hAt(s.x, s.y), yawOf(u.facing), 0, teamCol, s.tint, 0, 1);
        });
      }
    }
    // ölüler
    for (const k in meshes) {
      const mk = meshes[k], db = deadBuf[k];
      for (let j = 0; j < db.n; j++) {
        const d = db.list[j];
        putSoldier(mk, mk.n++, d.x, d.y, hAt(d.x, d.y) + 1.2, yawOf(d.face), Math.PI / 2 * 0.98 + d.roll * 0.1, d.team, d.tint, 0.2, 1);
      }
      mk.team.count = mk.gear.count = mk.n;
      mk.team.instanceMatrix.needsUpdate = mk.gear.instanceMatrix.needsUpdate = true;
      if (mk.team.instanceColor) mk.team.instanceColor.needsUpdate = true;
      if (mk.gear.instanceColor) mk.gear.instanceColor.needsUpdate = true;
    }
  }
  // sim yönü (x sağ, y aşağı) -> Y ekseni dönüşü (model -Z'ye bakar)
  const yawOf = (a) => Math.atan2(-Math.cos(a), -Math.sin(a));

  // ---------- sancaklar ----------
  function updateFlags(S, dt) {
    const t = performance.now() / 1000;
    for (const u of S.units) {
      const key = u.side + ':' + u.id;
      let fl = flags.get(key);
      const hiddenFoe = u.side === 1 && u.hidden && !u.revealed;
      if (!fl) {
        const g = new T.Group();
        const big = u.commander;
        const pole = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, big ? 40 : 32, 4), new T.MeshLambertMaterial({ color: 0x4a3622 }));
        pole.position.y = big ? 20 : 16; g.add(pole);
        const geo = new T.PlaneGeometry(big ? 20 : 15, big ? 12 : 9, 8, 1); geo.translate(big ? 10 : 7.5, 0, 0);
        const cloth = new T.Mesh(geo, new T.MeshLambertMaterial({ color: big ? (u.side === 0 ? 0xd9b45a : 0xd9b45a) : TEAM[u.side], side: T.DoubleSide }));
        cloth.position.y = big ? 34 : 27; g.add(cloth);
        if (big) { const band = new T.Mesh(new T.PlaneGeometry(20, 3), new T.MeshLambertMaterial({ color: TEAM[u.side], side: T.DoubleSide })); band.position.set(10, 34, 0.2); cloth.userData.band = band; g.add(band); }
        g.traverse((c) => { c.castShadow = R.quality >= 1; });
        world.add(g);
        fl = { g, cloth, base: geo.attributes.position.array.slice(), ph: Math.random() * 6 };
        flags.set(key, fl);
      }
      const v = vis.get(key);
      fl.g.visible = !hiddenFoe && u.state !== 'gone' && !(u.state === 'rout' && S.t - (u.routT || 0) > 6);
      if (u.state === 'rout' && !u.routT) u.routT = S.t;
      if (!fl.g.visible) continue;
      // birliğin ortasında, biraz arkada
      let cx = u.x, cy = u.y;
      if (v) { let n = 0, sx = 0, sy = 0; for (const s of v.s) if (s.alive) { sx += s.x; sy += s.y; n++; } if (n) { cx = sx / n; cy = sy / n; } }
      fl.g.position.set(X(cx), hAt(cx, cy) + (u.type === 'hcav' || u.type === 'lcav' ? 8 : 0), Z(cy));
      fl.g.rotation.y = yawOf(u.facing) + Math.PI / 2 + 0.4;
      if (u.state === 'rout') fl.g.rotation.z = Math.min(1.2, (S.t - u.routT) * 0.3);
      const pa = fl.cloth.geometry.attributes.position, b = fl.base;
      const wind = u.moving > 0.2 ? 1.6 : 1;
      for (let i = 0; i < pa.count; i++) { const x = b[i * 3]; pa.array[i * 3 + 2] = Math.sin(x * 0.45 - t * 5 * wind + fl.ph) * (x * 0.12); }
      pa.needsUpdate = true;
      fl.cloth.geometry.computeVertexNormals();
    }
  }

  // ---------- oklar, duman, toz ----------
  function buildFx() {
    if (arrows) { scene.remove(arrows); }
    const ag = new T.BoxGeometry(0.45, 0.45, 8);
    arrows = new T.InstancedMesh(ag, new T.MeshBasicMaterial({ color: 0x2b2118 }), 600);
    arrows.instanceMatrix.setUsage(T.DynamicDrawUsage); arrows.count = 0; arrows.frustumCulled = false;
    scene.add(arrows);
    if (parts) scene.remove(parts);
    const NP = 1400;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(NP * 3), 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('color', new T.BufferAttribute(new Float32Array(NP * 3), 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('size', new T.BufferAttribute(new Float32Array(NP), 1).setUsage(T.DynamicDrawUsage));
    g.setAttribute('alpha', new T.BufferAttribute(new Float32Array(NP), 1).setUsage(T.DynamicDrawUsage));
    const mat = new T.ShaderMaterial({
      uniforms: { uScale: { value: 400 }, map: { value: softTex() } },
      vertexShader: 'uniform float uScale; attribute float size; attribute float alpha; varying float vA; varying vec3 vC; void main(){ vA = alpha; vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * uScale / -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D map; varying float vA; varying vec3 vC; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC, t.a * vA); }',
      transparent: true, depthWrite: false, vertexColors: true
    });
    mat.uniforms.uScale.value = (R.ch || 600) * renderer.getPixelRatio() * 0.5 / Math.tan(camera.fov * Math.PI / 360);
    parts = new T.Points(g, mat); parts.frustumCulled = false; parts.renderOrder = 3;
    parts.userData.N = NP;
    scene.add(parts);
  }
  function emit(x, y, h, opt) {
    if (partList.length >= parts.userData.N) partList.shift();
    partList.push({ x, y, h, vx: opt.vx || 0, vy: opt.vy || 0, vh: opt.vh || 0, life: opt.life || 1.5, t: 0, size: opt.size || 20, grow: opt.grow || 1, col: opt.col || [0.75, 0.68, 0.55], a: opt.a == null ? 0.5 : opt.a });
  }
  function shoot(S, e) {
    const k = e.k;
    const R0 = R.L;
    if (k === 'arrow') {
      const n = R.quality >= 1 ? 7 : 4;
      for (let i = 0; i < n; i++) {
        const sx = e.x + (Math.random() - 0.5) * 50, sy = e.y + (Math.random() - 0.5) * 30, tx = e.tx + (Math.random() - 0.5) * 60, ty = e.ty + (Math.random() - 0.5) * 40;
        const d = Math.hypot(tx - sx, ty - sy);
        arrowList.push({ sx, sy, sh: hAt(sx, sy) + 14, tx, ty, th: hAt(tx, ty) + 3, t: -Math.random() * 0.25, dur: 0.55 + d / 420, arc: 30 + d * 0.22 });
      }
    } else if (k === 'musket') {
      for (let i = 0; i < 5; i++) { const sx = e.x + (Math.random() - 0.5) * 40, sy = e.y + (Math.random() - 0.5) * 20; emit(sx, sy, hAt(sx, sy) + 12, { vh: 6, vx: (Math.random() - 0.5) * 6, life: 2.2, size: 22, grow: 2.2, col: [0.92, 0.92, 0.9], a: 0.55 }); }
    } else if (k === 'shot') {
      emit(e.x, e.y, hAt(e.x, e.y) + 8, { vh: 8, life: 2.6, size: 40, grow: 2.4, col: [0.95, 0.95, 0.93], a: 0.7 });
      const d = Math.hypot(e.tx - e.x, e.ty - e.y);
      arrowList.push({ sx: e.x, sy: e.y, sh: hAt(e.x, e.y) + 8, tx: e.tx, ty: e.ty, th: hAt(e.tx, e.ty) + 2, t: 0, dur: 0.4 + d / 900, arc: 25 + d * 0.06, ball: true });
    } else if (k === 'boom') {
      for (let i = 0; i < 8; i++) emit(e.x + (Math.random() - 0.5) * 40, e.y + (Math.random() - 0.5) * 40, hAt(e.x, e.y) + 6, { vh: 10 + Math.random() * 10, life: 2.4, size: 45, grow: 2, col: i < 2 ? [1, 0.7, 0.3] : [0.85, 0.84, 0.8], a: 0.7 });
    } else if (k === 'stakes') {
      for (let i = 0; i < 6; i++) emit(e.x + (Math.random() - 0.5) * 30, e.y + (Math.random() - 0.5) * 20, hAt(e.x, e.y) + 4, { vh: 12, life: 1.2, size: 24, grow: 1.5, col: [0.55, 0.42, 0.3], a: 0.6 });
    }
  }
  function updateFx(S, dt, opts) {
    if (S.fx && S.fx.length) { if (opts.mode !== 'plan') for (const e of S.fx) shoot(S, e); S.fx.length = 0; }
    // toz: hareket eden birlikler
    const M = R.M;
    const dustCol = M.wet ? [0.36, 0.3, 0.24] : M.frost ? [0.86, 0.86, 0.84] : [0.78, 0.7, 0.55];
    if (opts.mode !== 'plan' && opts.mode !== 'static') {
      for (const u of S.units) {
        if (u.state === 'gone' || (u.side === 1 && u.hidden && !u.revealed)) continue;
        const cav = u.type === 'hcav' || u.type === 'lcav';
        const rate = (u.moving > 0.3 ? (cav ? 14 : 4) : 0) + (u.engaged.length ? 5 : 0) + (u.state === 'rout' ? 6 : 0);
        if (!rate) continue;
        const v = vis.get(u.side + ':' + u.id); if (!v) continue;
        let n = rate * dt * (R.quality >= 1 ? 1 : 0.5);
        while (n > 0) {
          if (Math.random() < n) { const s = v.s[Math.floor(Math.random() * v.s.length)]; if (s && s.alive) emit(s.x, s.y, hAt(s.x, s.y) + 3, { vh: 4, vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, life: 1.8, size: cav ? 26 : 18, grow: 2.2, col: dustCol, a: M.wet ? 0.25 : 0.38 }); }
          n -= 1;
        }
      }
      // Hattin dumanı
      const fp = S.L.points && S.L.points.fire;
      if (S.flags && S.flags.fire && fp) {
        const k = R.quality >= 1 ? 22 : 10;
        for (let i = 0; i < k * dt * 2; i++) {
          const a = Math.random() * 6.28, d = Math.sqrt(Math.random());
          const x = (fp.zx || fp.x) + Math.cos(a) * (fp.rx || 200) * d, y = (fp.zy || fp.y) + Math.sin(a) * (fp.ry || 150) * d;
          const fire = Math.random() < 0.18;
          emit(x, y, hAt(x, y) + 4, { vx: -14, vy: -8, vh: 10, life: 3.5, size: fire ? 18 : 60, grow: fire ? 1.2 : 2.4, col: fire ? [1, 0.55, 0.2] : [0.55, 0.52, 0.46], a: fire ? 0.8 : 0.42 });
        }
      }
      if (M.haze && Math.random() < dt * 3) { const x = Math.random() * W, y = Math.random() * HG; emit(x, y, hAt(x, y) + 30, { vx: 6, life: 5, size: 160, grow: 1.4, col: [0.95, 0.85, 0.55], a: 0.12 }); }
    }
    // Austerlitz sisi: tepe alınınca ya da zamanla dağılır
    if (fogLayer) {
      const goal = S.flags && S.flags.hill ? 0 : S.hillEmptied ? 0.32 : (opts.mode === 'plan' ? 0.42 : fogLayer.base);
      fogLayer.mat.opacity += (goal - fogLayer.mat.opacity) * Math.min(1, dt * 0.8);
    }
    // oklar
    const M4 = mats();
    let ai = 0;
    for (let i = arrowList.length - 1; i >= 0; i--) {
      const a = arrowList[i]; a.t += dt;
      if (a.t >= a.dur) { if (a.ball) emit(a.tx, a.ty, a.th, { vh: 12, life: 1.2, size: 30, grow: 1.6, col: dustCol, a: 0.6 }); arrowList.splice(i, 1); continue; }
      if (a.t < 0 || ai >= 600) continue;
      const p = a.t / a.dur, x = a.sx + (a.tx - a.sx) * p, y = a.sy + (a.ty - a.sy) * p, h = a.sh + (a.th - a.sh) * p + Math.sin(p * Math.PI) * a.arc;
      const p2 = Math.min(1, p + 0.02), x2 = a.sx + (a.tx - a.sx) * p2, y2 = a.sy + (a.ty - a.sy) * p2, h2 = a.sh + (a.th - a.sh) * p2 + Math.sin(p2 * Math.PI) * a.arc;
      M4.p.set(X(x), h, Z(y));
      const dir = new T.Vector3(X(x2) - X(x), h2 - h, Z(y2) - Z(y)).normalize();
      M4.q.setFromUnitVectors(new T.Vector3(0, 0, 1), dir);
      M4.s.set(a.ball ? 3 : 1, a.ball ? 3 : 1, a.ball ? 0.4 : 1);
      M4.m.compose(M4.p, M4.q, M4.s);
      arrows.setMatrixAt(ai++, M4.m);
    }
    arrows.count = ai; arrows.instanceMatrix.needsUpdate = true;
    // parçacıklar
    const g = parts.geometry, P = g.attributes.position.array, Cc = g.attributes.color.array, Sz = g.attributes.size.array, Al = g.attributes.alpha.array;
    let n = 0;
    for (let i = partList.length - 1; i >= 0; i--) {
      const q = partList[i]; q.t += dt;
      if (q.t >= q.life) { partList.splice(i, 1); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.h += q.vh * dt; q.vh *= 0.98;
      const k = q.t / q.life;
      P[n * 3] = X(q.x); P[n * 3 + 1] = q.h; P[n * 3 + 2] = Z(q.y);
      Cc[n * 3] = q.col[0]; Cc[n * 3 + 1] = q.col[1]; Cc[n * 3 + 2] = q.col[2];
      Sz[n] = q.size * (1 + (q.grow - 1) * k); Al[n] = q.a * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85);
      n++;
    }
    g.setDrawRange(0, n);
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.size.needsUpdate = g.attributes.alpha.needsUpdate = true;
  }

  // ---------- zemin işaretleri (araziye yapışık) ----------
  const DECAL_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
  const DECAL_FS = 'uniform vec3 col; uniform float op; uniform float t; uniform float shape; uniform float ring; varying vec2 vUv; void main(){ vec2 p = vUv*2.0-1.0; float d = shape > 0.5 ? max(abs(p.x),abs(p.y)) : length(p); if (d > 1.0) discard; float edge = smoothstep(0.80, 0.97, d) * (1.0 - smoothstep(0.97, 1.0, d)); float fill = ring > 0.5 ? 0.0 : 0.30; float pulse = 0.75 + 0.25*sin(t*3.0); gl_FragColor = vec4(col, (fill + edge*1.4) * op * pulse); }';
  function makeDecal(x, y, rx, ry, color, shape, ring) {
    const seg = Math.max(6, Math.min(40, Math.round(Math.max(rx, ry) / 14)));
    const g = new T.PlaneGeometry(rx * 2, ry * 2, seg, seg);
    g.rotateX(-Math.PI / 2);
    const pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) { const wx = x + pa.getX(i), wy = y + pa.getZ(i); pa.setY(i, hAt(wx, wy) + 2.5); pa.setX(i, X(wx)); pa.setZ(i, Z(wy)); }
    const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { col: { value: new T.Color(color) }, op: { value: 1 }, t: { value: 0 }, shape: { value: shape ? 1 : 0 }, ring: { value: ring ? 1 : 0 } }, vertexShader: DECAL_VS, fragmentShader: DECAL_FS, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    m.renderOrder = 1;
    return m;
  }
  function decal(key, x, y, rx, ry, color, shape, ring) {
    let d = R.decalCache[key];
    if (!d || d.x !== x || d.y !== y || d.rx !== rx || d.ry !== ry) {
      if (d) { decals.remove(d.m); d.m.geometry.dispose(); d.m.material.dispose(); }
      d = R.decalCache[key] = { x, y, rx, ry, m: makeDecal(x, y, rx, ry, color, shape, ring) };
      decals.add(d.m);
    }
    d.used = true;
    d.m.material.uniforms.t.value = performance.now() / 1000;
    return d;
  }
  function ringAt(key, x, y, r, color) { return decal(key, Math.round(x), Math.round(y), r, r, color, false, true); }

  // çizgiler (yol, hedef okları)
  let lines = [];
  function lineAlong(pts, color, dashed) {
    const arr = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], s = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20));
      for (let k = 0; k < s; k++) { const x = a[0] + (b[0] - a[0]) * k / s, y = a[1] + (b[1] - a[1]) * k / s; arr.push(X(x), hAt(x, y) + 4, Z(y)); }
    }
    const l = pts[pts.length - 1]; arr.push(X(l[0]), hAt(l[0], l[1]) + 4, Z(l[1]));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(arr, 3));
    const m = dashed ? new T.LineDashedMaterial({ color, dashSize: 14, gapSize: 9, depthTest: false, transparent: true }) : new T.LineBasicMaterial({ color, depthTest: false, transparent: true });
    const ln = new T.Line(g, m); if (dashed) ln.computeLineDistances(); ln.renderOrder = 5;
    overlay.add(ln); lines.push(ln);
    return ln;
  }
  function clearLines() { for (const l of lines) { overlay.remove(l); l.geometry.dispose(); l.material.dispose(); } lines = []; }

  function updateOverlays(S, dt, opts) {
    for (const k in R.decalCache) R.decalCache[k].used = false;
    clearLines();
    const L = S.L;
    // yerleşim alanı (planlama)
    if (opts.mode === 'plan') {
      const dy = H.deployY(L);
      decal('deploy', W / 2, (dy + HG) / 2, W / 2 - 20, (HG - dy) / 2 - 15, 0xf0d27a, true, false).m.material.uniforms.op.value = 0.5;
    }
    // gizlenme yerleri parlar
    if (opts.covers) for (const [i, c] of H.coverZones(L).entries()) decal('cv' + i, c.x, c.y, c.rx, c.ry, 0x8fe08a, false, false).m.material.uniforms.op.value = opts.coversStrong ? 0.9 : 0.55;
    // harita noktaları
    const pts = L.points || {};
    if (pts.water && !(S.flags && S.flags.water)) ringAt('pw', pts.water.x, pts.water.y, 55, 0x7fc3ff).m.material.uniforms.op.value = 0.9;
    if (pts.fire && !(S.flags && S.flags.fire)) ringAt('pf', pts.fire.x, pts.fire.y, 55, 0xff9a4a).m.material.uniforms.op.value = 0.9;
    if (pts.hill && !(S.flags && S.flags.hill)) ringAt('ph', pts.hill.x, pts.hill.y, 70, S.hillEmptied ? 0xffe08a : 0xc9b27a).m.material.uniforms.op.value = S.hillEmptied ? 1 : 0.5;
    // seçili birlikler, yolları, hedefleri
    const sel = opts.sel || [];
    for (const u of S.units) {
      if (u.side !== 0 || u.state === 'gone') continue;
      const isSel = sel.includes(u.id);
      if (isSel) ringAt('s:' + u.id, u.x, u.y, u.r * 1.25, 0xf3d27a).m.material.uniforms.op.value = 1.2;
      if (isSel && u.state === 'ok') {
        const o = (u.pending && u.pending.length ? u.pending[u.pending.length - 1].o : u.order) || null;
        if (o && o.type === 'move' && o.pts && o.pts.length) {
          const pp = [[u.x, u.y]].concat(o === u.order && u.path ? u.path.slice(u.pi || 0) : o.pts);
          if (pp.length > 1) { lineAlong(pp, 0xf3d27a, true); const e = pp[pp.length - 1]; ringAt('d:' + u.id, e[0], e[1], 16, 0xf3d27a); }
        }
        if (o && o.type === 'attack') { const t = S.units.find((e) => e.side === 1 && e.id === o.target); if (t && t.state === 'ok') { lineAlong([[u.x, u.y], [t.x, t.y]], 0xff6a50, true); ringAt('t:' + u.id, t.x, t.y, t.r * 1.2, 0xff6a50); } }
      }
    }
    if (opts.drawPath && opts.drawPath.length > 1) lineAlong(opts.drawPath, 0xffffff, false);
    if (opts.box) { const b = opts.box; lineAlong([[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1], [b.x0, b.y0]], 0xffffff, false); }
    if (opts.selE) { const e = S.units.find((x) => x.side === 1 && x.id === opts.selE); if (e) ringAt('se', e.x, e.y, e.r * 1.2, 0xff6a50); }
    for (const k in R.decalCache) { const d = R.decalCache[k]; d.m.visible = d.used; }
  }

  // ---------- birlik etiketleri (DOM) ----------
  const ORD_ICON = { charge: '⚔', hold: '▮', retreat: '↓', feint: '↺', ambush: '◐', flank: '↷', skirmish: '➶', move: '→', attack: '⚔' };
  function updateLabels(S, opts) {
    if (!labelsEl) return;
    const seen = new Set(), placed = [];
    const order = S.units.slice().sort((a, b) => (a.side === 0 && opts.sel && opts.sel.includes(a.id) ? -1 : 0) - (b.side === 0 && opts.sel && opts.sel.includes(b.id) ? -1 : 0) || b.y - a.y);
    for (const u of order) {
      const key = u.side + ':' + u.id;
      const hiddenFoe = u.side === 1 && u.hidden && !u.revealed;
      let el = R.labels.get(key);
      if (!el) {
        el = document.createElement('div'); el.className = 'ulab ' + (u.side ? 'foe' : 'you') + (u.commander ? ' cmd' : '');
        el.innerHTML = '<i class="ring"></i><b></b><em></em>';
        labelsEl.appendChild(el); R.labels.set(key, el);
        el._b = el.querySelector('b'); el._e = el.querySelector('em'); el._r = el.querySelector('.ring');
      }
      if (hiddenFoe || u.state === 'gone' || (u.state === 'rout' && opts.mode === 'battle' && S.t - (u.routT || S.t) > 3)) { el.style.display = 'none'; continue; }
      seen.add(key);
      const p = R.toScreen(u.x, u.y, u.type === 'hcav' || u.type === 'lcav' ? 46 : 40);
      if (p.behind || p.x < -40 || p.x > R.cw + 40 || p.y < -20 || p.y > R.ch + 20) { el.style.display = 'none'; continue; }
      el.style.display = '';
      const wpx = (u.short.length + 3) * 6.6 + 16;
      let py = p.y;
      for (let k = 0; k < 4; k++) { const hit = placed.find((q) => Math.abs(q.x - p.x) < (q.w + wpx) / 2 && Math.abs(q.y - py) < 19); if (!hit) break; py = hit.y - 20; }
      placed.push({ x: p.x, y: py, w: wpx });
      el.style.transform = `translate(${p.x.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-100%)`;
      const sel = u.side === 0 && opts.sel && opts.sel.includes(u.id);
      const txt = u.short;
      if (el._b.textContent !== txt) el._b.textContent = txt;
      let ic = '';
      if (u.side === 0) { const o = u.order; ic = u.hidden ? '◐ gizli' : (o ? (o.type === 'ambush' ? (u.engaged.length ? '⚔' : '◐') : ORD_ICON[o.type] || '') : ''); if (u.state === 'rout') ic = 'kaçıyor'; }
      else if (u.state === 'rout') ic = 'kaçıyor';
      if (el._e.textContent !== ic) el._e.textContent = ic;
      el.classList.toggle('sel', !!sel);
      el.classList.toggle('rout', u.state === 'rout');
      // haberci halkası
      const pd = u.pending && u.pending.length ? u.pending[u.pending.length - 1] : null;
      if (pd && u.state === 'ok' && opts.mode !== 'plan') {
        const k = clamp((S.t - pd.from) / Math.max(0.01, pd.at - pd.from), 0, 1);
        el._r.style.display = ''; el._r.style.setProperty('--p', (k * 360).toFixed(0) + 'deg');
      } else el._r.style.display = 'none';
    }
    // harita noktası etiketleri
    if (!R.points) {
      R.points = [];
      const pts = S.L.points || {};
      const mk = (x, y, text, cls) => { const el = document.createElement('div'); el.className = 'plab ' + cls; el.textContent = text; labelsEl.appendChild(el); R.points.push({ x, y, el, cls }); };
      if (pts.water) mk(pts.water.x, pts.water.y, 'Su kaynağı', 'w');
      if (pts.fire) mk(pts.fire.x, pts.fire.y, 'Kuru çalılar', 'f');
      if (pts.hill) mk(pts.hill.x, pts.hill.y, 'Pratzen Tepesi', 'h');
      for (const t of S.L.terrain) if (t.kind === 'label' && !t.small && !/kale/i.test(t.text || '')) mk(t.x, t.y, t.text, 'tl');
    }
    for (const p of R.points) {
      const done = (p.cls === 'w' && S.flags.water) || (p.cls === 'f' && S.flags.fire) || (p.cls === 'h' && S.flags.hill);
      const s = R.toScreen(p.x, p.y, 8);
      if (s.behind || done && p.cls !== 'tl') { p.el.style.display = 'none'; continue; }
      p.el.style.display = '';
      p.el.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) translate(-50%,-50%)`;
      if (p.cls === 'h') p.el.classList.toggle('hot', !!S.hillEmptied);
    }
  }

  // ---------- çiz ----------
  let fpsAcc = 0, fpsN = 0, fpsT = 0;
  R.draw = function (S, dt, opts) {
    if (!R.ready || !S) return;
    opts = opts || {};
    const now = performance.now(), rdt = R._lt ? Math.min(0.1, (now - R._lt) / 1000) : 0.016; R._lt = now;
    updateCamera(rdt);
    updateSoldiers(S, dt, opts);
    updateFlags(S, dt);
    updateFx(S, dt, opts);
    updateOverlays(S, dt, opts);
    updateLabels(S, opts);
    renderer.render(scene, camera);
    // otomatik kalite: yavaş cihazda asker sayısını ve gölgeyi düşür
    if (opts.mode === 'battle' && !window.__hamleTest) {
      fpsAcc += dt; fpsN++; fpsT += dt;
      if (fpsT > 3) {
        const fps = fpsN / fpsAcc; R.fps = fps; fpsAcc = 0; fpsN = 0; fpsT = 0;
        if (fps < 40 && R.quality > 0) { R.quality--; applyQuality(); R.onQuality && R.onQuality(R.quality); }
      }
    }
  };
  R.setQuality = function (q) { R.quality = clamp(q, 0, 2); applyQuality(); };
  R.hitUnit = function (S, px, py, side) {
    let best = null, bd = 1e9;
    for (const u of S.units) {
      if (u.side !== side || u.state !== 'ok') continue;
      if (side === 1 && u.hidden && !u.revealed) continue;
      const p = R.toScreen(u.x, u.y, 10); if (p.behind) continue;
      const rr = Math.max(26, u.r * R.pxPerUnit(u.x, u.y) * 1.1);
      const d = Math.hypot(p.x - px, p.y - py);
      if (d < rr && d < bd) { bd = d; best = u; }
    }
    return best;
  };
  R.unitsInRect = function (S, x0, y0, x1, y1) {
    const a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), d = Math.max(y0, y1);
    return S.units.filter((u) => u.side === 0 && u.state === 'ok').filter((u) => { const p = R.toScreen(u.x, u.y, 10); return p.x >= a && p.x <= b && p.y >= c && p.y <= d; }).map((u) => u.id);
  };
})(globalThis.Hamle = globalThis.Hamle || {});
