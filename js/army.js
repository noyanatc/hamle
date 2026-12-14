/* HAMLE 3 — ordular: her sim birliği onlarca animasyonlu figüre dönüşür.
   Figürler düzen (hat/kol/kama/hilal) içinde yerini tutar, hızlarına göre yürür/koşar/dörtnala gider,
   çarpışmada saldırır, kayıpla birlikte tek tek düşer; birlik dağılınca dört bir yana kaçar. */
(function (H) {
  'use strict';
  const T = THREE, W = H.World, V = H.VAT;
  const A = H.Army = { units: [], figs: [], corpses: 0, msgs: [] };
  const clamp = W.clamp;
  const hash = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  // görünüm: model başına ölçek ve doğal hızlar (dünya birimi/sn, oynatma hızı 1'de)
  const INF_S = 2.7, CAV_S = 2.7 / 1.25;
  const KIND = {
    inf: { s: INF_S, lat: 4.4, dep: 4.6, walk: 3.4, run: 9.0, cav: false },
    cav: { s: CAV_S, lat: 5.6, dep: 12.5, walk: 3.6, run: 15.0, cav: true }
  };
  // bölümün model takımı: taraf → { cmd, lcav, hcav, cbn, inf, ban }
  const MS0 = {
    0: { cmd: 'sel_cmd', lcav: 'sel_cav', hcav: 'sel_gul', cbn: 'sel_cbn', inf: 'sel_cav', ban: 'sel_cbn' },
    1: { cmd: 'byz_cmd', lcav: 'byz_cav', hcav: 'byz_cav', cbn: 'byz_cbn', inf: 'byz_inf', ban: 'byz_ban' }
  };
  A.MS = MS0;
  A.setModels = (ms) => { A.MS = ms || MS0; };
  A.caps = (ms, mul) => { const c = {}; const m = ms || MS0; for (const sd of [0, 1]) for (const k in m[sd]) { const n = m[sd][k]; const v = /cmd|cbn|ban/.test(k) ? 12 : 380; c[n] = Math.max(c[n] || 0, Math.round(v * (mul || 1))); } return c; };
  function modelFor(u, banner) {
    const m = A.MS[u.side];
    const cav = u.type === 'hcav' || u.type === 'lcav';
    if (u.commander && banner) return m.cmd;
    if (cav) return banner ? m.cbn : (u.type === 'hcav' ? m.hcav : m.lcav);
    return banner ? m.ban : m.inf;
  }

  /** savaşın birlikleri için figürleri kur */
  A.build = function (S) {
    A.S = S; A.units = []; A.figs = []; A.msgs = []; A.t = 0;
    const sums = [0, 0];
    for (const u of S.units) sums[u.side] += Math.sqrt(u.men0);
    for (const u of S.units) {
      const k = 340 / sums[u.side];
      const n = Math.round(clamp(k * Math.sqrt(u.men0), 30, 120));
      const cav = u.type === 'hcav' || u.type === 'lcav';
      const K = cav ? KIND.cav : KIND.inf;
      const U = { u, n, K, cav, figs: [], alive: n, men: u.men0, slots: null, form: null, hitT: 0, bannerDown: false, sel: false, labelY: cav ? 15 : 11 };
      const w = W.toWorld(u.x, u.y);
      const head = Math.atan2(Math.cos(u.facing), Math.sin(u.facing));
      layout(U);
      for (let i = 0; i < n; i++) {
        const banner = i === 0;
        const B = V.models[modelFor(u, banner)];
        const sl = U.slots[i];
        const p = rot(sl.x, sl.z, head);
        const f = { U, i, B, banner, x: w.x + p.x, z: w.z + p.z, h: head, vx: 0, vz: 0, sp: 0, clip: '', t0: 0, rate: 1, ph: hash(i + u.idx * 101), dead: false, deadT: 0, hit: 0, opa: 1, fleeA: (hash(i * 3 + 7) - 0.5) * 1.6, atk: 0 };
        U.figs.push(f); A.figs.push(f);
      }
      A.units.push(U);
    }
  };
  function rot(lx, lz, h) { const c = Math.cos(h), s = Math.sin(h); return { x: lx * c + lz * s, z: -lx * s + lz * c }; }

  // düzen yuvaları (birliğin yerel ekseni: +z ileri, x yan)
  function layout(U) {
    const u = U.u, n = U.n, K = U.K;
    const form = u.side === 0 ? (u.form || 'line') : (U.cav ? 'line' : 'line');
    U.form = form;
    const R = u.r || 45;
    let cols, lat = K.lat, dep = K.dep;
    if (form === 'column') cols = Math.max(4, Math.round(Math.sqrt(n / 3)));
    else cols = Math.max(6, Math.round(Math.sqrt(n * (U.cav ? 3.2 : 4.5)) * 0.84));
    lat = clamp((R * 1.9 * W.XS) / cols, K.lat * 0.9, K.lat * 1.5);
    if (form === 'column') lat = K.lat;
    const rows = Math.ceil(n / cols);
    const slots = [];
    // sancaktar: birinci sıranın arkasında ortada
    slots.push({ x: 0, z: -dep * 0.6, row: 0.5 });
    let k = 1;
    for (let r = 0; r < rows && k < n; r++) {
      const inRow = Math.min(cols, n - k);
      for (let c = 0; c < inRow; c++, k++) {
        let x = (c - (inRow - 1) / 2) * lat, z = -r * dep + (rows - 1) * dep * 0.5;
        if (form === 'wedge') z -= Math.abs(x) * 0.9;
        if (form === 'crescent') z += Math.pow(Math.abs(x) / (cols * lat * 0.5), 2) * dep * 2.6;
        x += (hash(k * 1.7 + u.idx) - 0.5) * lat * 0.35; z += (hash(k * 2.3 + u.idx * 3) - 0.5) * dep * 0.3;
        slots.push({ x, z, row: r });
      }
    }
    U.slots = slots;
  }

  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _s = new T.Vector3();
  const _fr = new T.Frustum(), _pm = new T.Matrix4(), _sph = new T.Sphere();

  /** her kare: sim durumundan figürleri güncelle ve çiz. dt: gerçek saniye; simDt: bu karede ilerleyen sim saniyesi */
  A.update = function (dt, opts) {
    const S = A.S; if (!S) return;
    opts = opts || {};
    A.t += dt;
    const now = V.uTime.value;
    for (const k in V.models) V.models[k].begin();
    const cam = W.camera;
    _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
    const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
    const slow = opts.slowmo || 1;

    for (const U of A.units) {
      const u = U.u;
      if (u.form && u.form !== U.form && u.side === 0) layout(U);
      const w = W.toWorld(u.x, u.y);
      U.wx = w.x; U.wz = w.z;
      const head = Math.atan2(Math.cos(u.facing), Math.sin(u.facing));
      U.head = head;
      // kayıplar: figür sayısı adam sayısını izler
      const alive0 = U.figs.reduce((a, f) => a + (f.dead ? 0 : 1), 0);
      let target = u.state === 'gone' ? 0 : Math.round(U.n * u.men / u.men0);
      if (u.state === 'ok') target = Math.max(target, 2);
      if (u.men < U.men - 0.5) { U.hitT = 0.25; }
      U.men = u.men;
      if (alive0 > target && u.state !== 'gone') killSome(U, alive0 - target, now);
      U.alive = Math.min(alive0, target);
      const hiddenFoe = u.side === 1 && u.hidden && !u.revealed;
      const hiddenMine = u.side === 0 && u.hidden;
      const engaged = u.engaged && u.engaged.length ? u.engaged[0] : null;
      const spU = u.T.speed * (opts.timeScale || 0.4);
      const shooting = !!u.lastShot && u.state === 'ok' && !engaged;
      for (const f of U.figs) {
        if (f.dead) { drawCorpse(f, now, cx, cy, cz, hiddenFoe); continue; }
        // hedef konum
        let tx, tz;
        if (u.state === 'rout' || u.state === 'gone') {
          const away = Math.atan2(u.side === 0 ? 1 : -1, 0) ; // kaçış: kendi tarafının gerisine
          const a = (u.side === 0 ? Math.PI / 2 : -Math.PI / 2) + f.fleeA;
          tx = f.x + Math.cos(a) * 60; tz = f.z + Math.sin(a) * 60;
        } else {
          const sl = U.slots[f.i] || U.slots[0];
          const p = rot(sl.x, sl.z, head);
          tx = w.x + p.x; tz = w.z + p.z;
          if (engaged && sl.row < 3 && !f.banner) {
            // ön saflar düşmana doğru sokulur, karışır
            const ew = W.toWorld(engaged.x, engaged.y);
            const dx = ew.x - tx, dz = ew.z - tz, d = Math.hypot(dx, dz) || 1;
            const push = clamp(d - (engaged.r || 40) * 0.55, 0, 40) * (1 - sl.row * 0.25);
            tx += dx / d * push + Math.sin(A.t * 1.3 + f.ph * 9) * 2.5; tz += dz / d * push + Math.cos(A.t * 1.1 + f.ph * 7) * 2.5;
          }
        }
        // hareket
        const dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz);
        const vmax = (u.state === 'rout' ? spU * 1.1 : spU * 1.25 + 3) * (U.cav ? 1 : 1);
        let sp = d > 0.6 ? Math.min(vmax, d * 2.2) : 0;
        const ux = d > 0.01 ? dx / d : 0, uz = d > 0.01 ? dz / d : 0;
        f.vx += (ux * sp - f.vx) * Math.min(1, dt * 5); f.vz += (uz * sp - f.vz) * Math.min(1, dt * 5);
        f.x += f.vx * dt; f.z += f.vz * dt;
        f.sp = Math.hypot(f.vx, f.vz);
        // yön
        let hd = f.sp > 1.2 ? Math.atan2(f.vx, f.vz) : head;
        if (engaged && !f.banner) { const ew = W.toWorld(engaged.x, engaged.y); hd = Math.atan2(ew.x - f.x, ew.z - f.z); }
        let dh = hd - f.h; while (dh > Math.PI) dh -= Math.PI * 2; while (dh < -Math.PI) dh += Math.PI * 2;
        f.h += dh * Math.min(1, dt * 6);
        // klip
        let clip, rate = 1;
        const K = U.K;
        const melee = engaged && (U.slots[f.i] ? U.slots[f.i].row < 3 : false) && !f.banner && f.sp < K.run * 0.6;
        if (melee) { clip = 'attack'; rate = 0.85 + f.ph * 0.4; }
        else if (U.cav && shooting && f.i % 2 === 0 && !f.banner && u.type === 'lcav') { clip = 'shoot'; rate = 1; }
        else if (f.sp < 0.8) clip = opts.victory === u.side ? 'victory' : 'idle';
        else if (f.sp < K.walk * 1.6) { clip = 'walk'; rate = clamp(f.sp / K.walk, 0.6, 1.7); }
        else { clip = 'run'; rate = clamp(f.sp / K.run, 0.55, 1.8); }
        if (clip !== f.clip) { if (f.clip) { f.pc = f.clip; f.pt0 = f.t0; f.prate = f.rate; f.tc = now; } f.clip = clip; f.t0 = now - f.ph * 3; }
        f.rate = rate;
        if (U.hitT > 0 && Math.random() < dt * 0.5) f.hit = 1;
        f.hit = Math.max(0, f.hit - dt * 5);
        // çiz
        if (hiddenFoe) continue;
        const y = W.heightAt(f.x, f.z);
        _sph.center.set(f.x, y + 4, f.z); _sph.radius = U.cav ? 9 : 6;
        if (!_fr.intersectsSphere(_sph)) continue;
        const dd = Math.hypot(f.x - cx, y - cy, f.z - cz);
        const lod = dd < 260 ? 0 : dd < 620 ? 1 : 2;
        const sc = U.K.s * (f.banner && u.commander ? 1.08 : 1);
        _m.compose(_v.set(f.x, y, f.z), _q.setFromEuler(_e.set(0, f.h, 0)), _s.set(sc, sc, sc));
        const br = U.sel ? 1.3 : 1;
        const tint = 0.9 + f.ph * 0.2;
        const fade = f.pc && now - f.tc < 0.25;
        f.B.push(lod, _m.elements, f.B.clip(f.clip), f.t0, f.rate, hiddenMine ? 0.42 : 1, f.hit, f.ph, br * tint, br * tint, br * tint, fade ? f.B.clip(f.pc) : null, f.pt0, f.prate, f.tc);
      }
      U.hitT = Math.max(0, U.hitT - dt);
    }
    // ulaklar (emir götüren atlılar)
    drawMessengers(dt, now, cx, cy, cz);
    for (const k in V.models) V.models[k].end();
  };

  function killSome(U, k, now) {
    const u = U.u;
    const enemy = u.engaged && u.engaged.length ? u.engaged[0] : null;
    const ew = enemy ? W.toWorld(enemy.x, enemy.y) : null;
    const live = U.figs.filter((f) => !f.dead && !f.banner);
    // en öndekiler (düşmana en yakın) önce düşer; ok yağmurunda rastgele
    if (ew) live.sort((a, b) => Math.hypot(a.x - ew.x, a.z - ew.z) - Math.hypot(b.x - ew.x, b.z - ew.z));
    else live.sort((a, b) => hash(a.i * 13 + A.t) - hash(b.i * 13 + A.t));
    for (let j = 0; j < k; j++) {
      const f = live[ew ? Math.min(live.length - 1, Math.floor(Math.random() * Math.min(8, live.length))) : j];
      if (!f) { // geriye yalnız sancaktar kaldı
        const b = U.figs.find((x) => x.banner && !x.dead); if (b) { kill(b, now); U.bannerDown = true; if (A.onBanner) A.onBanner(U); }
        break;
      }
      live.splice(live.indexOf(f), 1);
      kill(f, now);
    }
  }
  function kill(f, now) { f.dead = true; f.deadT = now; if (f.clip && f.clip !== 'death') { f.pc = f.clip; f.pt0 = f.t0; f.prate = f.rate || 1; f.tc = now; } f.clip = 'death'; f.t0 = now; f.vx = f.vz = 0; A.corpses++; }
  /** sancağı düşür (komutan kaçtığında) */
  A.dropBanner = function (U) {
    const b = U.figs.find((x) => x.banner && !x.dead);
    if (b) { kill(b, V.uTime.value); U.bannerDown = true; }
    return b;
  };
  function drawCorpse(f, now, cx, cy, cz, hidden) {
    if (hidden) return;
    const y = W.heightAt(f.x, f.z);
    _sph.center.set(f.x, y + 2, f.z); _sph.radius = 8;
    if (!_fr.intersectsSphere(_sph)) return;
    const dd = Math.hypot(f.x - cx, y - cy, f.z - cz);
    const lod = dd < 200 ? 0 : dd < 520 ? 1 : 2;
    const sc = f.U.K.s;
    _m.compose(_v.set(f.x, y, f.z), _q.setFromEuler(_e.set(0, f.h, 0)), _s.set(sc, sc, sc));
    const fade = f.pc && now - f.tc < 0.25;
    f.B.push(lod, _m.elements, f.B.clip('death'), f.t0, 1, 1, 0, f.ph, 0.85, 0.82, 0.78, fade ? f.B.clip(f.pc) : null, f.pt0, f.prate, f.tc);
  }

  // ---------- ulaklar ----------
  A.messenger = function (fromU, toU, dur) {
    if (!fromU || !toU || dur < 0.4) return;
    A.msgs.push({ from: fromU, to: toU, t: 0, dur, x: fromU.wx, z: fromU.wz, h: 0 });
  };
  function drawMessengers(dt, now, cx, cy, cz) {
    const B = V.models[A.MS[0].lcav]; if (!B) return;
    for (let i = A.msgs.length - 1; i >= 0; i--) {
      const m = A.msgs[i]; m.t += dt;
      const k = Math.min(1, m.t / m.dur);
      const tx = W.lerp(m.from.wx, m.to.wx, k), tz = W.lerp(m.from.wz, m.to.wz, k);
      const dx = tx - m.x, dz = tz - m.z; if (Math.hypot(dx, dz) > 0.1) m.h = Math.atan2(dx, dz);
      m.x = tx; m.z = tz;
      if (k >= 1) { A.msgs.splice(i, 1); continue; }
      const y = W.heightAt(m.x, m.z);
      _m.compose(_v.set(m.x, y, m.z), _q.setFromEuler(_e.set(0, m.h, 0)), _s.set(CAV_S, CAV_S, CAV_S));
      B.push(Math.hypot(m.x - cx, m.z - cz) < 260 ? 0 : 1, _m.elements, B.clip('run'), 0, 1.6, 1, 0, 0.3, 1.35, 1.25, 0.9);
    }
  }

  /** birlik merkezi (dünya) ve yaklaşık yarıçap: seçim ve etiket için */
  A.unitOf = (u) => A.units.find((U) => U.u === u);
  A.centerOf = function (U) {
    let x = 0, z = 0, n = 0;
    for (const f of U.figs) if (!f.dead) { x += f.x; z += f.z; n++; }
    if (!n) return { x: U.wx, z: U.wz, y: W.heightAt(U.wx, U.wz) };
    x /= n; z /= n;
    return { x, z, y: W.heightAt(x, z) };
  };
  /** toz ve çarpışma efektleri için: hızlı giden süvari figürleri */
  A.forFast = function (fn) {
    for (const f of A.figs) if (!f.dead && f.U.cav && f.sp > 8) fn(f);
  };
})(globalThis.Hamle = globalThis.Hamle || {});
