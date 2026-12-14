/* HAMLE 3 — dünya: arazi, gökyüzü, ışık, kale, dağlar, kamera.
   Simülasyon (x: 0..1000, y: 0..1500) → dünya X = x-500, Z = y-750, Y = yükseklik. Kamera kuzeye (-Z) bakar. */
(function (H) {
  'use strict';
  const T = THREE;
  const W = H.World = {};
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  W.clamp = clamp; W.lerp = lerp;

  // ---------- yükseklik ----------
  let HILLS = [];
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function heightAt(X, Z) {
    let h = 0;
    // geniş, yumuşak dalgalanma
    h += Math.sin(X * 0.0061 + 1.3) * Math.cos(Z * 0.0047 - 0.4) * 5.5 + Math.sin(X * 0.017 + Z * 0.011) * 1.6 + Math.cos(X * 0.031 - Z * 0.027) * 0.7;
    for (const k of HILLS) {
      const dx = (X - k.x) / k.rx, dz = (Z - k.z) / k.rz, d = Math.sqrt(dx * dx + dz * dz);
      if (d < 1.9) h += k.h * Math.pow(smooth(1 - d / 1.9), 1.6);
    }
    // savaş alanının dışında arazi yükselir (ufka doğru)
    const ex = Math.max(0, Math.abs(X) - 650), ez = Math.max(0, -Z - 900), ez2 = Math.max(0, Z - 950);
    h += ex * ex * 0.00028 + ez * ez * 0.00012 + ez2 * ez2 * 0.0003;
    return h;
  }
  W.heightAt = heightAt;
  // portre ekranda hilal ve iki tepe aynı karede görünsün diye yan eksen sıkıştırılır
  const XS = W.XS = 0.5;
  W.toWorld = (x, y) => ({ x: (x - 500) * XS, z: y - 750 });
  W.toSim = (X, Z) => ({ x: X / XS + 500, y: Z + 750 });

  // ---------- dokular ----------
  function loadTex(url, rep) {
    const t = new T.TextureLoader().load(url, () => { W.dirty = true; });
    t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
    t.anisotropy = W.renderer ? W.renderer.capabilities.getMaxAnisotropy() : 8; // eğik bakışta netlik: cihazın en yükseği
    return t;
  }
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ---------- kurulum ----------
  W.init = function (canvas, L) {
    const R = W.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    W.dpr = Math.min(window.devicePixelRatio || 1, 2);
    R.setPixelRatio(W.dpr);
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
    R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
    R.outputColorSpace = T.SRGBColorSpace;
    const S = W.scene = new T.Scene();
    W.horizon = new T.Color('#d9c6a3');
    S.fog = new T.Fog(W.horizon, 900, 6200);
    S.background = W.horizon;
    const cam = W.camera = new T.PerspectiveCamera(40, 1, 2, 14000);
    W.time = { value: 0 };

    W.sunDir = new T.Vector3(-0.78, 0.42, 0.46).normalize();
    const hemi = W.hemi = new T.HemisphereLight('#bcd3ef', '#8a6a42', 1.15); S.add(hemi);
    const sun = W.sun = new T.DirectionalLight('#ffd7a1', 3.1);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.6;
    const sc = sun.shadow.camera; sc.left = -320; sc.right = 320; sc.top = 320; sc.bottom = -320; sc.near = 10; sc.far = 3000;
    S.add(sun); S.add(sun.target);

    W.setLevel(L);
    W.resize();
    return W;
  };

  // bölüm görünümü: ışık, ton, ek tepeler, simge yapı. Varsayılan Malazgirt (Ağustos ikindisi).
  const LOOK0 = {
    sun: [-0.78, 0.42, 0.46], sunCol: '#ffd7a1', sunI: 3.1, hemiSky: '#bcd3ef', hemiGround: '#8a6a42', hemiI: 1.15, horizon: '#d9c6a3', exposure: 1.05,
    tones: { g1: [0.74, 0.58, 0.33], g2: [0.63, 0.55, 0.31], d: [0.62, 0.46, 0.30], r: [0.56, 0.50, 0.44] },
    extraHills: [{ x: 120, z: -1230, rx: 210, rz: 150, h: 34 }, { x: -260, z: -980, rx: 260, rz: 120, h: 14 }, { x: 200, z: -560, rx: 120, rz: 110, h: 9 }, { x: -300, z: 640, rx: 150, rz: 140, h: 12 }, { x: 330, z: 560, rx: 110, rz: 200, h: 16 }],
    landmark: 'fort', peak: { x: 4300, z: 3600, r: 3200, h: 2300, snow: true }, grassHue: 0.11, trees: 0
  };
  W.LOOK0 = LOOK0;
  function disposeTree(o) { o.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose()); }); }
  W.setLevel = function (L) {
    if (W.level === L) return;
    W.level = L;
    const S = W.scene;
    if (W.lvl) { S.remove(W.lvl); disposeTree(W.lvl); }
    const G = W.lvl = new T.Group(); S.add(G);
    const lk = W.look = Object.assign({}, LOOK0, L.look || {});
    lk.tones = Object.assign({}, LOOK0.tones, (L.look && L.look.tones) || {});
    seed = 7;
    W.sunDir.set(lk.sun[0], lk.sun[1], lk.sun[2]).normalize();
    W.sun.color.set(lk.sunCol); W.sun.intensity = lk.sunI;
    W.hemi.color.set(lk.hemiSky); W.hemi.groundColor.set(lk.hemiGround); W.hemi.intensity = lk.hemiI;
    W.horizon.set(lk.horizon); S.fog.color.copy(W.horizon); S.background = W.horizon;
    W.renderer.toneMappingExposure = lk.exposure;
    HILLS = [];
    for (const t of L.terrain) if (t.kind === 'hill') {
      const p = W.toWorld(t.x, t.y);
      HILLS.push({ x: p.x, z: p.z, rx: t.rx * 1.05 * XS, rz: t.ry * 1.05, h: t.decor ? 18 : (t.h || 60) * 0.5 * (lk.hillScale || 1) });
    }
    // ek tepeler (görsel çeşitlilik)
    for (const k of lk.extraHills) HILLS.push(Object.assign({}, k));
    W.fort = null;
    buildSky(G); buildTerrain(G, L); buildMountains(G); if (lk.landmark === 'fort') buildFortress(G); if (lk.landmark === 'spring') buildSpring(G, L); buildGrass(G); buildRocks(G); if (lk.trees) buildTrees(G, lk.trees);
    // stilize ışık: arazi ve dağlar yumuşak geçişli, diğerleri 3 kademeli
    G.traverse((o) => { if (o.material && !Array.isArray(o.material)) H.toon(o.material, { soft: o === W.terrain || o.userData.soft, rim: o === W.terrain || o.userData.soft ? 0.25 : 1 }); });
    if (!W.markers) { W.markers = new T.Group(); S.add(W.markers); }
    W.dirty = true;
  };

  W.resize = function () {
    const c = W.renderer.domElement, w = c.clientWidth || window.innerWidth, h = c.clientHeight || window.innerHeight;
    W.renderer.setSize(w, h, false);
    W.camera.aspect = w / h; W.camera.updateProjectionMatrix();
    W.w = w; W.h = h;
  };

  // ---------- gökyüzü ----------
  function buildSky(S) {
    const g = new T.SphereGeometry(11000, 32, 16);
    const m = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { uSun: { value: W.sunDir }, uTime: W.time, uHor: { value: W.horizon } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }',
      fragmentShader: `varying vec3 vD; uniform vec3 uSun; uniform float uTime; uniform vec3 uHor;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
        float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*n2(p); p*=2.03; a*=.5; } return s; }
        void main(){
          vec3 d = normalize(vD); float y = max(d.y, 0.0);
          vec3 zen = vec3(0.24, 0.47, 0.86), mid = vec3(0.66, 0.74, 0.88);
          vec3 c = mix(uHor, mid, smoothstep(0.0, 0.18, y)); c = mix(c, zen, smoothstep(0.15, 0.75, y));
          float s = max(dot(d, uSun), 0.0);
          c += vec3(1.0, 0.78, 0.48) * (pow(s, 6.0) * 0.35 + pow(s, 64.0) * 0.6) + vec3(1.0, 0.95, 0.8) * smoothstep(0.9993, 0.9997, s) * 2.5;
          // ince bulutlar
          vec2 uv = d.xz / (d.y + 0.12) * 1.6 + vec2(uTime * 0.004, 0.0);
          float cl = smoothstep(0.5, 0.72, fbm(uv)) * smoothstep(0.02, 0.25, y);
          c = mix(c, vec3(1.0, 0.95, 0.88) + vec3(0.2, 0.12, 0.0) * pow(s, 4.0), cl * 0.55);
          if (d.y < 0.0) c = uHor;
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const sky = new T.Mesh(g, m); sky.renderOrder = -10; sky.frustumCulled = false;
    S.add(sky); W.sky = sky;
  }

  // ---------- arazi ----------
  function buildTerrain(S, L) {
    const SX = 3400, SZ = 4200, NX = 220, NZ = 270;
    const g = new T.PlaneGeometry(SX, SZ, NX, NZ); g.rotateX(-Math.PI / 2); g.translate(0, 0, -250);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const tex = W._tex || (W._tex = {
      grass: loadTex('assets/t/withered_grass.jpg'), grass2: loadTex('assets/t/sparse_grass.jpg'),
      dirt: loadTex('assets/t/dry_ground_01.jpg'), rock: loadTex('assets/t/rocky_terrain_02.jpg')
    });
    const covers = [];
    for (const c of H.coverZones(L)) { const w = W.toWorld(c.x, c.y); covers.push(new T.Vector4(w.x, w.z, c.rx * XS, c.ry)); }
    while (covers.length < 4) covers.push(new T.Vector4(0, 0, 0, 0));
    W.coverU = W.coverU || { value: 0.0 };
    // Blender Cycles ile pişirilmiş ışık: R = yumuşak güneş gölgesi, G = ortam ışığı örtmesi (AO)
    const isikVar = ['malazgirt', 'ayncalut'].includes(L.id) && !/isiksiz/.test(location.hash);
    const tL = isikVar ? new T.TextureLoader().load('assets/t/isik_' + L.id + '.jpg', () => { W.dirty = true; }) : null;
    const m = new T.MeshLambertMaterial({ color: '#ffffff' });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { tL: { value: tL }, uLOn: { value: tL ? (/isikharita/.test(location.hash) ? 2.0 : 1.0) : 0.0 }, tG: { value: tex.grass }, tG2: { value: tex.grass2 }, tD: { value: tex.dirt }, tR: { value: tex.rock }, uCov: { value: covers }, uCovOn: W.coverU, uTime: W.time, uT1: { value: new T.Vector3(...W.look.tones.g1) }, uT2: { value: new T.Vector3(...W.look.tones.g2) }, uT3: { value: new T.Vector3(...W.look.tones.d) }, uT4: { value: new T.Vector3(...W.look.tones.r) } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed,1.0)).xyz; vWN = normal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vWP; varying vec3 vWN; uniform sampler2D tG, tG2, tD, tR, tL; uniform float uLOn; uniform vec4 uCov[4]; uniform float uCovOn; uniform float uTime; uniform vec3 uT1, uT2, uT3, uT4;
        // her doku kendi ortalamasına bölünür: katmanlar parlaklığı değil yalnız deseni değiştirir (lekesiz zemin)
        vec3 tri(sampler2D t, vec2 p, vec3 tone){ vec3 avg = max(textureLod(t, vec2(0.5), 12.0).rgb, vec3(0.05)); vec3 c = mix(texture2D(t, p).rgb, texture2D(t, p * 0.23 + 0.37).rgb, 0.4); float l = dot(c / avg, vec3(0.33, 0.42, 0.25)); return tone * mix(1.0, l, 0.9); }
        float hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x), mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x), f.y); }`)
        .replace('#include <map_fragment>', `
          vec2 uv = vWP.xz / 26.0;
          float slope = 1.0 - normalize(vWN).y;
          float n1 = vn(vWP.xz / 140.0) * 0.6 + vn(vWP.xz / 47.0) * 0.4;
          vec3 g1 = tri(tG, uv, uT1), g2 = tri(tG2, uv * 0.8, uT2), d = tri(tD, uv * 0.7, uT3), r = tri(tR, uv * 0.6, uT4);
          vec3 c = mix(g1, g2, smoothstep(0.35, 0.75, n1));
          c = mix(c, d, smoothstep(0.55, 0.8, vn(vWP.xz / 90.0 + 13.1)) * 0.7);
          c = mix(c, r, smoothstep(0.10, 0.30, slope + (n1 - 0.5) * 0.12));
          c *= 0.94 + 0.1 * vn(vWP.xz / 9.0) + 0.06 * (vn(vWP.xz / 400.0) - 0.5);
          // gizlenme yerleri: tepe ardında hafif altın parıltı
          float cov = 0.0;
          for (int i = 0; i < 4; i++) { if (uCov[i].z <= 0.0) continue; vec2 q = (vWP.xz - uCov[i].xy) / uCov[i].zw; float e = length(q);
            cov = max(cov, ((1.0 - smoothstep(0.93, 1.0, e)) * smoothstep(0.8, 0.95, e)) * 0.95 + (1.0 - smoothstep(0.2, 1.0, e)) * 0.3); }
          c = mix(c, vec3(1.0, 0.82, 0.35), cov * uCovOn * (0.75 + 0.25 * sin(uTime * 2.4)));
          diffuseColor.rgb *= c;`)
        .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', `
          vec2 lUV = vec2((vWP.x + 1700.0) / 3400.0, (1850.0 - vWP.z) / 4200.0);
          vec2 lm = uLOn > 0.5 ? texture2D(tL, lUV).rg : vec2(1.0);
          vec3 outgoingLight = reflectedLight.directDiffuse * mix(0.4, 1.0, lm.r) * mix(0.6, 1.0, lm.g) + reflectedLight.indirectDiffuse * mix(0.35, 1.0, lm.g) + totalEmissiveRadiance;
          if (uLOn > 1.5) outgoingLight = vec3(lm.r, lm.g, 1.0);`);
    };
    const mesh = new T.Mesh(g, m); mesh.receiveShadow = true;
    S.add(mesh); W.terrain = mesh;
  }

  // ---------- ufuktaki dağlar ve Süphan ----------
  function buildMountains(S) {
    const g = new T.RingGeometry(3200, 9000, 180, 10); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x);
      const t = clamp((r - 3200) / 2600, 0, 1);
      let h = 0;
      h += (Math.sin(a * 7 + 1.1) * 0.5 + 0.5) * 380 + (Math.sin(a * 19 + 2.3) * 0.5 + 0.5) * 220 + Math.abs(Math.sin(a * 43 + r * 0.001)) * 150;
      h *= smooth(t) * (r > 7500 ? 1 - (r - 7500) / 1500 : 1);
      // Süphan Dağı (güneydoğu): büyük, karlı volkan konisi
      const pk = W.look.peak;
      if (pk) { const sd = Math.hypot(x - pk.x, z - pk.z); if (sd < pk.r) h += Math.pow(1 - sd / pk.r, pk.pow || 1.7) * pk.h; }
      h *= W.look.mountH || 1;
      // kuzeydeki sıradağlar daha yüksek
      if (z < -2000) h *= 1.25;
      p.setY(i, h);
      const snow = W.look.peak && W.look.peak.snow ? smoothstep01(h, 1150, 1500) : 0, rock = clamp(h / 900, 0, 1) * (W.look.mountRock == null ? 1 : W.look.mountRock);
      col[i * 3] = lerp(lerp(0.62, 0.48, rock), 0.95, snow); col[i * 3 + 1] = lerp(lerp(0.53, 0.43, rock), 0.96, snow); col[i * 3 + 2] = lerp(lerp(0.38, 0.40, rock), 1.0, snow);
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new T.MeshLambertMaterial({ vertexColors: true });
    const mesh = new T.Mesh(g, m); mesh.userData.soft = true; S.add(mesh);
  }
  function smoothstep01(v, a, b) { return smooth((v - a) / (b - a)); }

  // ---------- Malazgirt Kalesi (uzakta silüet) ----------
  function buildFortress(S) {
    const grp = new T.Group();
    const stone = new T.MeshLambertMaterial({ color: '#a8916e' }), dark = new T.MeshLambertMaterial({ color: '#7c6a51' });
    const cx = 120, cz = -1250, by = heightAt(cx, cz);
    const N = 9, R = 120;
    const pts = []; for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2 + 0.2; pts.push([cx + Math.cos(a) * R * (1 + 0.15 * Math.sin(i * 2.1)), cz + Math.sin(a) * R * 0.75]); }
    for (let i = 0; i < N; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % N];
      const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0);
      const wall = new T.Mesh(new T.BoxGeometry(len, 22, 6), stone);
      wall.position.set((x0 + x1) / 2, by + 9, (z0 + z1) / 2); wall.rotation.y = -ang; grp.add(wall);
      for (let k = 0; k < Math.floor(len / 6); k++) {
        const mer = new T.Mesh(new T.BoxGeometry(3, 3.5, 6.4), stone);
        const f = (k + 0.5) / Math.floor(len / 6);
        mer.position.set(lerp(x0, x1, f), by + 21.5, lerp(z0, z1, f)); mer.rotation.y = -ang; grp.add(mer);
      }
      const tw = new T.Mesh(new T.CylinderGeometry(9, 10.5, 34, 10), stone); tw.position.set(x0, by + 15, z0); grp.add(tw);
      const tc = new T.Mesh(new T.CylinderGeometry(10.5, 10.5, 3, 10), dark); tc.position.set(x0, by + 33, z0); grp.add(tc);
    }
    const keep = new T.Mesh(new T.CylinderGeometry(18, 22, 56, 12), stone); keep.position.set(cx + 20, by + 26, cz - 10); grp.add(keep);
    const keep2 = new T.Mesh(new T.BoxGeometry(34, 30, 26), stone); keep2.position.set(cx - 30, by + 15, cz + 15); grp.add(keep2);
    // kasaba evleri
    const hm = new T.MeshLambertMaterial({ color: '#b59f7d' });
    for (let i = 0; i < 40; i++) {
      const a = rnd() * Math.PI * 2, r = 140 + rnd() * 160, x = cx + Math.cos(a) * r, z = cz + 40 + Math.sin(a) * r * 0.5;
      const h = new T.Mesh(new T.BoxGeometry(8 + rnd() * 8, 5 + rnd() * 3, 8 + rnd() * 8), hm);
      h.position.set(x, heightAt(x, z) + 3, z); h.rotation.y = rnd(); grp.add(h);
    }
    grp.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
    S.add(grp); W.fort = { x: cx, z: cz, y: by };
  }

  // ---------- pınar (Ayn Calut): küçük göl, sazlar ----------
  function buildSpring(S, L) {
    const sp = L.terrain.find((t) => t.kind === 'spring'); if (!sp) return;
    const p = W.toWorld(sp.x, sp.y), y = heightAt(p.x, p.z);
    const wg = new T.CircleGeometry(1, 40); wg.rotateX(-Math.PI / 2);
    const water = new T.Mesh(wg, new T.MeshLambertMaterial({ color: '#4f7f8f', emissive: '#16323b', transparent: true, opacity: 0.92 }));
    water.scale.set(46, 1, 30); water.position.set(p.x, y + 1.1, p.z); S.add(water);
    const rim = new T.Mesh(new T.RingGeometry(1, 1.18, 40).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#7a6a48' }));
    rim.scale.set(46, 1, 30); rim.position.set(p.x, y + 1.0, p.z); S.add(rim);
    const reed = new T.ConeGeometry(0.5, 7, 4); reed.translate(0, 3.5, 0);
    const N = 160, m = new T.InstancedMesh(reed, new T.MeshLambertMaterial({ color: '#6f7d3a' }), N);
    const mt = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s = new T.Vector3();
    for (let i = 0; i < N; i++) { const a = rnd() * 6.28, r = 1.05 + rnd() * 0.25, x = p.x + Math.cos(a) * 46 * r, z = p.z + Math.sin(a) * 30 * r; const k = 0.6 + rnd() * 0.8; mt.compose(v.set(x, heightAt(x, z), z), q.setFromEuler(e.set((rnd() - 0.5) * 0.4, 0, (rnd() - 0.5) * 0.4)), s.set(k, k, k)); m.setMatrixAt(i, mt); }
    S.add(m);
    W.spring = { x: p.x, z: p.z, y };
  }
  // ---------- zeytin ve meşe ağaçları (yamaçlarda) ----------
  function buildTrees(S, N) {
    const trunk = new T.CylinderGeometry(0.7, 1.0, 6, 10); trunk.translate(0, 3, 0);
    const crown = new T.IcosahedronGeometry(4.6, 2); crown.scale(1, 0.75, 1); crown.translate(0, 8, 0); H.smoothGeo(crown);
    const mt = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s = new T.Vector3(), col = new T.Color();
    const mT = new T.InstancedMesh(trunk, new T.MeshLambertMaterial({ color: '#5a4630' }), N);
    const mC = new T.InstancedMesh(crown, new T.MeshLambertMaterial({ color: '#ffffff' }), N);
    let k = 0;
    for (let i = 0; i < N * 6 && k < N; i++) {
      const x = (rnd() - 0.5) * 2400, z = -1600 + rnd() * 2600;
      if (Math.abs(x) < 150 && z > -500) continue; // vadinin ortası açık kalsın
      const h = heightAt(x, z);
      if (h < 8 && rnd() < 0.85) continue; // ağaçlar çoğunlukla yamaçta
      const sz = 0.8 + rnd() * 0.7;
      mt.compose(v.set(x, h - 0.3, z), q.setFromEuler(e.set(0, rnd() * 6.28, 0)), s.set(sz, sz, sz));
      mT.setMatrixAt(k, mt); mC.setMatrixAt(k, mt);
      col.setHSL(0.2 + rnd() * 0.06, 0.28 + rnd() * 0.12, 0.3 + rnd() * 0.08); mC.setColorAt(k, col);
      k++;
    }
    mT.count = mC.count = k; mT.castShadow = mC.castShadow = true; mC.receiveShadow = true;
    S.add(mT); S.add(mC);
  }

  // ---------- kuru ot öbekleri ----------
  function buildGrass(S) {
    const tex = canvasTex(128, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      for (let i = 0; i < 46; i++) {
        const x = 10 + rnd() * (w - 20), lean = (rnd() - 0.5) * 34, hh = h * (0.45 + rnd() * 0.55);
        const g = c.createLinearGradient(0, h, 0, h - hh);
        const tone = 150 + rnd() * 60;
        g.addColorStop(0, `rgb(${tone * 0.82},${tone * 0.72},${tone * 0.42})`); g.addColorStop(1, `rgb(${tone + 40},${tone + 22},${tone * 0.55})`);
        c.strokeStyle = g; c.lineWidth = 1.6 + rnd() * 1.6;
        c.beginPath(); c.moveTo(x, h); c.quadraticCurveTo(x + lean * 0.3, h - hh * 0.6, x + lean, h - hh); c.stroke();
      }
    });
    const blade = new T.PlaneGeometry(4.2, 2.6, 1, 1); blade.translate(0, 1.3, 0);
    const b2 = blade.clone().rotateY(Math.PI / 2);
    const geo = mergeGeo([blade, b2]);
    const m = new T.MeshBasicMaterial({ map: tex, alphaTest: 0.45, side: T.DoubleSide, color: new T.Color(0.78, 0.7, 0.55) });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = W.time;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying float vFade;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec4 wp0 = instanceMatrix * vec4(0.0,0.0,0.0,1.0);
          float sw = sin(uTime * 1.7 + wp0.x * 0.05 + wp0.z * 0.04) * 0.35 * position.y / 2.6;
          transformed.x += sw; transformed.z += sw * 0.5;
          vec4 cw = instanceMatrix * vec4(0.0,0.0,0.0,1.0); vFade = 1.0 - smoothstep(260.0, 420.0, distance(cw.xyz, cameraPosition));
          transformed *= step(0.02, vFade);`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;\nfloat bay(vec2 p){ return fract(sin(dot(floor(p), vec2(12.9898,78.233))) * 43758.5453); }')
        .replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif (vFade < bay(gl_FragCoord.xy)) discard;');
    };
    const N = 16000;
    const mesh = new T.InstancedMesh(geo, m, N);
    const mt = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s = new T.Vector3();
    const col = new T.Color();
    let k = 0;
    for (let i = 0; i < N * 3 && k < N; i++) {
      const x = (rnd() - 0.5) * 1700, z = -1000 + rnd() * 1950;
      const h = heightAt(x, z);
      // eğimli kayalık yerde ot az
      const sl = Math.abs(heightAt(x + 4, z) - h) + Math.abs(heightAt(x, z + 4) - h);
      if (sl > 2.4 && rnd() < 0.8) continue;
      const sz = 0.6 + rnd() * 0.9;
      mt.compose(v.set(x, h - 0.2, z), q.setFromEuler(e.set(0, rnd() * 3.14, 0)), s.set(sz, sz * (0.7 + rnd() * 0.6), sz));
      mesh.setMatrixAt(k, mt);
      col.setHSL(W.look.grassHue + rnd() * 0.04, 0.4 + rnd() * 0.2, 0.68 + rnd() * 0.16); mesh.setColorAt(k, col);
      k++;
    }
    mesh.count = k; mesh.receiveShadow = false;
    S.add(mesh); W.grass = mesh;
  }
  function mergeGeo(list) {
    const pos = [], nor = [], uv = [], idx = []; let o = 0;
    for (const g of list) {
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); uv.push(u.getX(i), u.getY(i)); }
      const ix = g.index.array; for (let i = 0; i < ix.length; i++) idx.push(ix[i] + o);
      o += p.count;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return g;
  }

  // ---------- kayalar ----------
  function buildRocks(S) {
    const geo = new T.DodecahedronGeometry(1, 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const f = 0.8 + 0.35 * Math.sin(p.getX(i) * 5.1 + p.getY(i) * 3.3 + p.getZ(i) * 4.7); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.6, p.getZ(i) * f); }
    H.smoothGeo(geo);
    const m = new T.MeshLambertMaterial({ color: '#9b8e7c' });
    const lk = W.look, N = lk.rocks || 420, NH = Math.round(N * (lk.rockHillFrac || 0.52)), HN = Math.min(HILLS.length, lk.rockHills || 2);
    const mesh = new T.InstancedMesh(geo, m, N);
    const mt = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s = new T.Vector3(), col = new T.Color();
    for (let i = 0; i < N; i++) {
      let x, z; const onHill = i < NH && HILLS.length;
      if (onHill) { const k = HILLS[i % HN]; const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 1.3; x = k.x + Math.cos(a) * k.rx * r; z = k.z + Math.sin(a) * k.rz * r; }
      else { x = (rnd() - 0.5) * 2600; z = -1700 + rnd() * 2800; }
      const sz = (onHill ? 1.5 : 1) * (0.8 + Math.pow(rnd(), 3) * 6);
      mt.compose(v.set(x, heightAt(x, z) - sz * 0.15, z), q.setFromEuler(e.set(rnd() * 0.4, rnd() * 6.28, rnd() * 0.4)), s.set(sz, sz, sz));
      mesh.setMatrixAt(i, mt); col.setHSL(0.08 + rnd() * 0.03, 0.12, 0.45 + rnd() * 0.15); mesh.setColorAt(i, col);
    }
    mesh.castShadow = true; mesh.receiveShadow = true;
    S.add(mesh);
  }

  // ---------- kamera ----------
  const C = W.cam = { tx: 0, tz: 150, dist: 300, yaw: 0, pitch: 0.68, fov: 40, shake: 0, tw: null, minD: 45, maxD: 1100, vx: 0, vz: 0, zd: null };
  W.camSet = function (o) { Object.assign(C, o); C.tw = null; };
  /** sinematik geçiş: hedef değerlere süre boyunca yumuşak */
  W.camTo = function (o, dur, ease) {
    C.tw = { from: { tx: C.tx, tz: C.tz, dist: C.dist, yaw: C.yaw, pitch: C.pitch, fov: C.fov }, to: Object.assign({ tx: C.tx, tz: C.tz, dist: C.dist, yaw: C.yaw, pitch: C.pitch, fov: C.fov }, o), t: 0, dur: dur || 1, ease: ease || 'inout' };
  };
  W.camBusy = () => !!C.tw;
  // dikey (portre) ekranda görüş açısı genişler
  W.fovEff = () => C.fov * (W.h > W.w * 1.2 ? 1.28 : 1);
  W.bounds = { x0: -380, x1: 380, z0: -800, z1: 820 };
  const _v = new T.Vector3();
  W.updateCamera = function (dt) {
    if (C.tw) {
      const tw = C.tw; tw.t += dt;
      let k = clamp(tw.t / tw.dur, 0, 1);
      k = tw.ease === 'linear' ? k : tw.ease === 'out' ? 1 - Math.pow(1 - k, 3) : k * k * (3 - 2 * k);
      for (const key in tw.to) C[key] = lerp(tw.from[key], tw.to[key], k);
      if (tw.t >= tw.dur) C.tw = null;
      C.vx = C.vz = 0; C.zd = null;
    } else {
      // kaydırma ataleti: parmak kalkınca kamera yumuşakça süzülüp durur
      if (C.vx || C.vz) { C.tx += C.vx * dt; C.tz += C.vz * dt; const f = Math.exp(-dt * 4.2); C.vx *= f; C.vz *= f; if (Math.hypot(C.vx, C.vz) < 2) C.vx = C.vz = 0; }
      // yumuşak zoom: hedef uzaklığa üstel yaklaşım
      if (C.zd != null) { C.dist += (C.zd - C.dist) * (1 - Math.exp(-dt * 11)); if (Math.abs(C.zd - C.dist) < 0.3) { C.dist = C.zd; C.zd = null; } }
    }
    C.tx = clamp(C.tx, W.bounds.x0, W.bounds.x1); C.tz = clamp(C.tz, W.bounds.z0, W.bounds.z1);
    C.dist = clamp(C.dist, C.minD, C.maxD); C.pitch = clamp(C.pitch, 0.12, 1.3);
    const ty = heightAt(C.tx, C.tz) + 4;
    const cp = Math.cos(C.pitch), sp = Math.sin(C.pitch);
    let x = C.tx + Math.sin(C.yaw) * cp * C.dist, z = C.tz + Math.cos(C.yaw) * cp * C.dist, y = ty + sp * C.dist;
    y = Math.max(y, heightAt(x, z) + 6);
    if (C.shake > 0) { const s = C.shake * C.shake * 2.2; x += (Math.random() - 0.5) * s; y += (Math.random() - 0.5) * s; z += (Math.random() - 0.5) * s; C.shake = Math.max(0, C.shake - dt * 1.6); }
    const cam = W.camera;
    const fe = W.fovEff();
    if (cam.fov !== fe) { cam.fov = fe; cam.updateProjectionMatrix(); }
    cam.position.set(x, y, z); cam.lookAt(C.tx, ty, C.tz);
    // gölge kamerası hedefi izler
    const sun = W.sun, half = clamp(C.dist * 0.95, 160, 520);
    const scm = sun.shadow.camera;
    if (Math.abs(scm.right - half) > 20) { scm.left = -half; scm.right = half; scm.top = half; scm.bottom = -half; scm.updateProjectionMatrix(); }
    const step = (half * 2) / 2048 * 4;
    const fx = Math.round((C.tx - Math.sin(C.yaw) * C.dist * 0.25) / step) * step, fz = Math.round((C.tz - Math.cos(C.yaw) * C.dist * 0.25) / step) * step;
    sun.target.position.set(fx, ty, fz);
    sun.position.copy(_v.copy(W.sunDir).multiplyScalar(1400)).add(sun.target.position);
  };
  W.shake = (s) => { C.shake = Math.max(C.shake, s); };
  /** verilen noktaların hepsi güvenli alana (üst çubuk ve alt düğmelerin dışına) sığacak kamerayı bulur; kamerayı değiştirmez */
  W.fitCam = function (pts, o) {
    o = o || {};
    const save = Object.assign({}, C), safe = { l: o.side || 24, r: W.w - (o.side || 24), t: o.top || 80, b: W.h - (o.bottom || 140) };
    const sw = safe.r - safe.l, sh = safe.b - safe.t;
    let tx = 0, tz = 0; for (const p of pts) { tx += p.x; tz += p.z; } tx /= pts.length; tz /= pts.length;
    let dist = o.dist || 600;
    const yaw = o.yaw || 0, pitch = o.pitch || 0.6;
    for (let it = 0; it < 40; it++) {
      Object.assign(C, { tx, tz, dist, yaw, pitch, tw: null, shake: 0 }); W.updateCamera(0); W.camera.updateMatrixWorld();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, bad = false;
      for (const p of pts) { const s = W.project(p.x, p.y, p.z); if (!s.vis) { bad = true; break; } x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); y0 = Math.min(y0, s.y); y1 = Math.max(y1, s.y); }
      if (bad) { dist *= 1.15; continue; }
      const sc = Math.max((x1 - x0) / sw, (y1 - y0) / sh);
      const dx = (x0 + x1) / 2 - (safe.l + safe.r) / 2, dy = (y0 + y1) / 2 - (safe.t + safe.b) / 2;
      const k = (2 * dist * Math.tan((W.fovEff() * Math.PI / 180) / 2)) / W.h, kv = k / Math.max(0.35, Math.sin(pitch));
      const rx = Math.cos(yaw), rz = -Math.sin(yaw), fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      tx += (rx * dx * k - fx * dy * kv) * 0.8; tz += (rz * dx * k - fz * dy * kv) * 0.8;
      dist = clamp(dist * clamp(sc / (o.fill || 0.92), 0.8, 1.25), C.minD, C.maxD);
      if (Math.abs(dx) < 2 && Math.abs(dy) < 2 && Math.abs(sc - (o.fill || 0.92)) < 0.02) break;
    }
    const res = { tx, tz, dist, yaw, pitch };
    Object.assign(C, save); W.updateCamera(0); W.camera.updateMatrixWorld();
    return res;
  };

  // ekran → zemin (yükseklik alanına ışın yürütme)
  const _ray = new T.Raycaster(), _ndc = new T.Vector2();
  W.groundAt = function (px, py) {
    _ndc.set((px / W.w) * 2 - 1, -(py / W.h) * 2 + 1);
    _ray.setFromCamera(_ndc, W.camera);
    const o = _ray.ray.origin, d = _ray.ray.direction;
    let t0 = 0, t1 = 0, step = 8, prev = o.y - heightAt(o.x, o.z);
    for (let i = 0; i < 1200; i++) {
      t1 = t0 + step;
      const x = o.x + d.x * t1, y = o.y + d.y * t1, z = o.z + d.z * t1;
      const df = y - heightAt(x, z);
      if (df < 0) { // ikiye bölme
        let a = t0, b = t1;
        for (let k = 0; k < 14; k++) { const m = (a + b) / 2; const yy = o.y + d.y * m - heightAt(o.x + d.x * m, o.z + d.z * m); if (yy > 0) a = m; else b = m; }
        const m = (a + b) / 2; return { x: o.x + d.x * m, z: o.z + d.z * m };
      }
      t0 = t1; prev = df; step = Math.min(60, step * 1.04);
      if (t1 > 9000) break;
    }
    return null;
  };
  const _p = new T.Vector3();
  W.project = function (x, y, z) {
    _p.set(x, y, z).project(W.camera);
    return { x: (_p.x + 1) / 2 * W.w, y: (1 - _p.y) / 2 * W.h, vis: _p.z < 1 && _p.z > -1 };
  };

  W.render = function (dt) {
    W.time.value += dt;
    W.updateCamera(dt);
    W.renderer.render(W.scene, W.camera);
  };
})(globalThis.Hamle = globalThis.Hamle || {});
