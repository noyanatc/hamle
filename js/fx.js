/* HAMLE 3 — efektler: ok yağmuru, toz, kıvılcım, halkalar, yol çizgisi */
(function (H) {
  'use strict';
  const T = THREE, W = H.World;
  const F = H.FX = {};
  const clamp = W.clamp;

  // ---------- oklar ----------
  const NA = 3500;
  let arrows, arrowMesh;
  function softTex() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    // yumuşak, yuvarlak kenarlı puf (gauss benzeri düşüş)
    for (let i = 0; i <= 8; i++) { const r = i / 8; gr.addColorStop(r, 'rgba(255,255,255,' + Math.exp(-r * r * 4.2).toFixed(3) + ')'); }
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  }
  F.init = function (scene) {
    F.scene = scene;
    // ok: gövde + uç + tüy
    const shaft = new T.CylinderGeometry(0.09, 0.09, 4.2, 6).rotateX(Math.PI / 2);
    const head = new T.ConeGeometry(0.22, 0.7, 8).rotateX(Math.PI / 2).translate(0, 0, 2.45);
    const fl = new T.BoxGeometry(0.05, 0.55, 0.9).translate(0, 0, -1.8);
    const geo = merge([shaft, head, fl]);
    arrowMesh = new T.InstancedMesh(geo, new T.MeshLambertMaterial({ color: '#5a3a1e' }), NA); if (H.toon) H.toon(arrowMesh.material);
    arrowMesh.instanceMatrix.setUsage(T.DynamicDrawUsage); arrowMesh.frustumCulled = false; arrowMesh.count = 0; arrowMesh.castShadow = true;
    scene.add(arrowMesh);
    arrows = [];
    // toz & kıvılcım parçacıkları
    F.dust = particles(5000, softTex(), T.NormalBlending, 1.0);
    F.spark = particles(1200, softTex(), T.AdditiveBlending, 1.0);
    scene.add(F.dust.pts); scene.add(F.spark.pts);
    // halkalar
    F.rings = [];
    F.selRings = new Map();
    F.pathLine = null;
  };
  function merge(list) {
    const pos = [], nor = []; let idx = [], o = 0;
    for (let g of list) {
      g = g.index ? g : g;
      const p = g.attributes.position, n = g.attributes.normal;
      for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); }
      if (g.index) for (const k of g.index.array) idx.push(k + o); else for (let i = 0; i < p.count; i++) idx.push(o + i);
      o += p.count;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    return g;
  }

  /** ok yağmuru: (x0,z0) bölgesinden (x1,z1) bölgesine n ok */
  F.volley = function (x0, z0, x1, z1, n, spread0, spread1) {
    const d = Math.hypot(x1 - x0, z1 - z0);
    for (let i = 0; i < n; i++) {
      if (arrows.length >= NA) arrows.shift();
      const a0 = Math.random() * 6.28, r0 = Math.sqrt(Math.random()) * (spread0 || 25);
      const a1 = Math.random() * 6.28, r1 = Math.sqrt(Math.random()) * (spread1 || 30);
      const sx = x0 + Math.cos(a0) * r0, sz = z0 + Math.sin(a0) * r0, ex = x1 + Math.cos(a1) * r1, ez = z1 + Math.sin(a1) * r1;
      const dur = 1.1 + d / 260 + Math.random() * 0.35;
      arrows.push({ sx, sy: W.heightAt(sx, sz) + 8, sz, ex, ey: W.heightAt(ex, ez) + 0.6, ez, t: -Math.random() * 0.35, dur, hgt: 22 + d * 0.32, stuck: 0 });
    }
  };
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _v = new T.Vector3(), _s = new T.Vector3(1, 1, 1), _d = new T.Vector3(), _z = new T.Vector3(0, 0, 1);
  function updArrows(dt) {
    let k = 0;
    for (let i = arrows.length - 1; i >= 0; i--) {
      const a = arrows[i];
      a.t += dt;
      if (a.t < 0) continue;
      let u = a.t / a.dur, x, y, z, dx, dy, dz;
      if (u >= 1) { a.stuck += dt; if (a.stuck > 7) { arrows.splice(i, 1); continue; } u = 1; }
      x = a.sx + (a.ex - a.sx) * u; z = a.sz + (a.ez - a.sz) * u; y = a.sy + (a.ey - a.sy) * u + a.hgt * 4 * u * (1 - u);
      const u2 = Math.min(1, u + 0.01);
      dx = (a.ex - a.sx) * 0.01; dz = (a.ez - a.sz) * 0.01; dy = (a.ey - a.sy) * 0.01 + a.hgt * 4 * (u2 * (1 - u2) - u * (1 - u));
      if (u >= 1) { dy = -Math.abs(a.hgt) * 0.04; y -= 1.2; }
      _d.set(dx, dy, dz).normalize(); _q.setFromUnitVectors(_z, _d);
      _m.compose(_v.set(x, y, z), _q, _s);
      arrowMesh.setMatrixAt(k++, _m);
    }
    arrowMesh.count = k; arrowMesh.instanceMatrix.needsUpdate = true;
    F.flying = arrows.reduce((s, a) => s + (a.t > 0 && a.t < a.dur ? 1 : 0), 0);
  }

  // ---------- parçacıklar ----------
  function particles(N, tex, blending, alpha) {
    const geo = new T.BufferGeometry();
    const pos = new Float32Array(N * 3), dat = new Float32Array(N * 4), col = new Float32Array(N * 3);
    geo.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('aD', new T.BufferAttribute(dat, 4).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('color', new T.BufferAttribute(col, 3).setUsage(T.DynamicDrawUsage));
    const m = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending, vertexColors: true,
      uniforms: { tex: { value: tex }, uScale: { value: 400 }, fogColor: { value: W.horizon }, fogNear: { value: 900 }, fogFar: { value: 6200 } },
      vertexShader: `attribute vec4 aD; varying float vA; varying vec3 vC; varying float vF; uniform float uScale;
        void main(){ vC = color; vA = aD.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = aD.x * uScale / -mv.z; vF = -mv.z; }`,
      fragmentShader: `uniform sampler2D tex; uniform vec3 fogColor; uniform float fogNear, fogFar; varying float vA; varying vec3 vC; varying float vF;
        void main(){ vec4 t = texture2D(tex, gl_PointCoord); float f = smoothstep(fogNear, fogFar, vF);
          gl_FragColor = vec4(mix(vC, fogColor, f), t.a * vA); if (gl_FragColor.a < 0.01) discard; }`
    });
    const pts = new T.Points(geo, m); pts.frustumCulled = false;
    return { pts, N, pos, dat, col, p: [], geo };
  }
  function emit(P, x, y, z, vx, vy, vz, size, grow, life, a, r, g, b) {
    if (P.p.length >= P.N) P.p.shift();
    P.p.push({ x, y, z, vx, vy, vz, size, grow, life, t: 0, a, r, g, b });
  }
  function updParticles(P, dt, drag, grav) {
    const arr = P.p; let k = 0;
    for (let i = arr.length - 1; i >= 0; i--) {
      const q = arr[i]; q.t += dt;
      if (q.t >= q.life) { arr.splice(i, 1); continue; }
    }
    for (const q of arr) {
      q.vx *= 1 - drag * dt; q.vz *= 1 - drag * dt; q.vy = q.vy * (1 - drag * dt) - grav * dt;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      const u = q.t / q.life;
      P.pos[k * 3] = q.x; P.pos[k * 3 + 1] = q.y; P.pos[k * 3 + 2] = q.z;
      P.dat[k * 4] = q.size + q.grow * q.t; P.dat[k * 4 + 1] = q.a * Math.min(1, u * 6) * (1 - u) * (1 - u);
      P.col[k * 3] = q.r; P.col[k * 3 + 1] = q.g; P.col[k * 3 + 2] = q.b;
      k++;
    }
    P.geo.setDrawRange(0, k);
    for (const n of ['position', 'aD', 'color']) { const at = P.geo.attributes[n]; at.needsUpdate = true; at.clearUpdateRanges(); at.addUpdateRange(0, k * at.itemSize); }
    P.pts.material.uniforms.uScale.value = W.h * 0.9;
  }
  /** at tozu */
  F.hoofDust = function (x, z, vx, vz, k) {
    const y = W.heightAt(x, z);
    const c = 0.6 + Math.random() * 0.08;
    emit(F.dust, x + (Math.random() - 0.5) * 3, y + 1, z + (Math.random() - 0.5) * 3, -vx * 0.15 + (Math.random() - 0.5) * 2, 1.5 + Math.random() * 2, -vz * 0.15 + (Math.random() - 0.5) * 2, 4 + Math.random() * 3, 5.5 * (k || 1), 1.6 + Math.random() * 1.2, 0.2, c, c * 0.86, c * 0.66);
  };
  /** çarpışma: toz bulutu + kıvılcım */
  F.clash = function (x, z, strong) {
    const y = W.heightAt(x, z);
    for (let i = 0; i < (strong ? 4 : 2); i++) emit(F.dust, x + (Math.random() - 0.5) * 14, y + 2, z + (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 4, 2 + Math.random() * 3, (Math.random() - 0.5) * 4, 7, 8, 2.2, 0.22, 0.62, 0.53, 0.41);
    for (let i = 0; i < (strong ? 6 : 3); i++) emit(F.spark, x + (Math.random() - 0.5) * 12, y + 3 + Math.random() * 4, z + (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 14, 6 + Math.random() * 8, (Math.random() - 0.5) * 14, 1.1, -0.6, 0.35 + Math.random() * 0.25, 1.0, 1.0, 0.75, 0.35);
  };
  /** duman (Hattin: kuru otlar yakıldı): büyük, ağır yükselen gri bulut */
  F.smoke = function (x, z, k) {
    const y = W.heightAt(x, z), c = 0.42 + Math.random() * 0.12;
    emit(F.dust, x + (Math.random() - 0.5) * 20, y + 2, z + (Math.random() - 0.5) * 20, 1.5 + Math.random() * 2, 3 + Math.random() * 3, (Math.random() - 0.5) * 2, 14 + Math.random() * 10, 16 * (k || 1), 4 + Math.random() * 2, 0.42, c, c * 0.95, c * 0.9);
  };
  /** ok düştüğü yerde küçük toz */
  F.puff = function (x, z) { const y = W.heightAt(x, z); emit(F.dust, x, y + 0.5, z, 0, 1.2, 0, 2.5, 3, 1.0, 0.25, 0.7, 0.62, 0.48); };

  // ---------- halkalar ----------
  function ringGeo(r, w, seg) {
    const g = new T.RingGeometry(r - w, r, seg || 48, 1); g.rotateX(-Math.PI / 2); return g;
  }
  function conform(mesh, cx, cz) {
    // halkayı araziye oturt
    const p = mesh.geometry.attributes.position;
    if (!mesh.userData.base) mesh.userData.base = Float32Array.from(p.array);
    const b = mesh.userData.base;
    for (let i = 0; i < p.count; i++) { const x = b[i * 3] * mesh.userData.s + cx, z = b[i * 3 + 2] * mesh.userData.s + cz; p.setXYZ(i, x, W.heightAt(x, z) + 0.7, z); }
    p.needsUpdate = true;
  }
  /** emir verildiğinde yerde beliren hedef halkası (genişleyip söner) */
  F.targetRing = function (x, z, color) {
    const m = new T.Mesh(ringGeo(1, 0.12, 40), new T.MeshBasicMaterial({ color: color || '#ffd36b', transparent: true, depthWrite: false, fog: false }));
    m.userData.s = 6; m.frustumCulled = false; m.renderOrder = 5;
    F.scene.add(m);
    F.rings.push({ m, x, z, t: 0 });
  };
  /** seçili birlik halkası */
  F.selRing = function (key, x, z, r, color, on) {
    let m = F.selRings.get(key);
    if (!on) { if (m) { F.scene.remove(m); m.geometry.dispose(); F.selRings.delete(key); } return; }
    if (!m) {
      m = new T.Mesh(ringGeo(1, 0.07, 56), new T.MeshBasicMaterial({ color: color || '#7ef0ff', transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
      m.frustumCulled = false; m.renderOrder = 4; F.scene.add(m); F.selRings.set(key, m);
    }
    m.userData.s = r; conform(m, x, z);
  };
  /** çizilen yol (dünya noktaları) */
  F.path = function (pts, color) {
    if (F.pathLine) { F.scene.remove(F.pathLine); F.pathLine.geometry.dispose(); F.pathLine = null; }
    if (!pts || pts.length < 2) return;
    const v = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, nx = -dz / d * 1.6, nz = dx / d * 1.6;
      const ya = W.heightAt(a.x, a.z) + 0.8, yb = W.heightAt(b.x, b.z) + 0.8;
      v.push(a.x + nx, ya, a.z + nz, a.x - nx, ya, a.z - nz, b.x + nx, yb, b.z + nz, a.x - nx, ya, a.z - nz, b.x - nx, yb, b.z - nz, b.x + nx, yb, b.z + nz);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: color || '#ffd36b', transparent: true, opacity: 0.85, depthWrite: false, fog: false, side: T.DoubleSide }));
    m.frustumCulled = false; m.renderOrder = 5;
    F.scene.add(m); F.pathLine = m;
  };

  F.update = function (dt) {
    updArrows(dt);
    updParticles(F.dust, dt, 0.8, -0.2);
    updParticles(F.spark, dt, 1.5, 22);
    for (let i = F.rings.length - 1; i >= 0; i--) {
      const r = F.rings[i]; r.t += dt;
      const k = r.t / 0.9;
      r.m.userData.s = 6 + k * 16; conform(r.m, r.x, r.z);
      r.m.material.opacity = Math.max(0, 1 - k);
      if (k >= 1) { F.scene.remove(r.m); r.m.geometry.dispose(); F.rings.splice(i, 1); }
    }
  };
  F.clear = function () {
    if (arrows) arrows.length = 0;
    if (F.dust) { F.dust.p.length = 0; F.spark.p.length = 0; }
    for (const [k] of F.selRings) F.selRing(k, 0, 0, 0, null, false);
    F.path(null);
  };
})(globalThis.Hamle = globalThis.Hamle || {});
