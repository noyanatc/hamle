/* HAMLE 3 — Malazgirt dikey dilimi: menü, açılış sineması, hazırlık, radyal emir menüsü, savaş, sonuç */
(function (H) {
  'use strict';
  H.VERSION = '3.0.0';
  const W = H.World, A = H.Army, V = H.VAT, F = H.FX, AU = H.Audio;
  const $ = (s, el) => (el || document).querySelector(s);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const fmt = (n) => Math.round(n).toLocaleString('tr-TR');
  const L = H.LEVELS.find((l) => l.id === 'malazgirt');
  const KEY = 'hamle.v3';

  // ---------- kayıt ----------
  function loadP() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  const P = Object.assign({ sound: true, won: false, stars: 0, best: null, plays: 0, seenTip: false }, loadP());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* gizli mod */ } };

  const UI = H.UI = { P, L };
  const st = UI.st = {
    mode: 'load', S: null, speed: 1, paused: false, slow: 1, sel: null, radial: null,
    cine: null, cineQ: [], acc: 0, logI: 0, warnI: 0, script: false, clashT: 0, chargeT: 0,
    fps: 0, fpsN: 0, fpsT: 0, frames: 0, introS: null, introT: 0, result: null, realT: 0
  };

  // ---------- simgeler ----------
  const ICON = {
    charge: '<path d="M5 19 L15 9 M15 9 h-5 M15 9 v5"/><path d="M11 21 L21 11 M21 11 h-5 M21 11 v5" opacity=".55"/>',
    hold: '<path d="M14 3 L23 6 V13 C23 19 19 23 14 25 C9 23 5 19 5 13 V6 Z"/><path d="M14 8 V20 M9 13 H19" opacity=".6"/>',
    retreat: '<path d="M22 8 H10 a5 5 0 0 0 0 10 H18"/><path d="M14 4 L10 8 L14 12"/>',
    feint: '<path d="M7 22 V11 a6 6 0 0 1 12 0 V18"/><path d="M15 14 L19 18 L23 14"/>',
    ambush: '<path d="M3 20 L10 11 L14 16 L18 9 L25 20 Z"/><circle cx="18" cy="5" r="1.6" fill="currentColor"/>',
    skirmish: '<path d="M7 4 C15 7 15 21 7 24"/><path d="M7 4 V24" opacity=".5"/><path d="M5 14 H24 M20 10 L24 14 L20 18"/>',
    move: '<path d="M6 22 C10 12 16 18 22 6"/><circle cx="22" cy="6" r="2" fill="currentColor"/>',
    pause: '<path d="M9 6 V22 M19 6 V22"/>', play: '<path d="M9 5 L22 14 L9 23 Z" fill="currentColor"/>',
    menu: '<path d="M5 8 H23 M5 14 H23 M5 20 H23"/>', sound: '<path d="M5 11 H9 L15 6 V22 L9 17 H5 Z"/><path d="M19 10 a5 5 0 0 1 0 8"/>',
    mute: '<path d="M5 11 H9 L15 6 V22 L9 17 H5 Z"/><path d="M19 11 L24 17 M24 11 L19 17"/>', lock: '<rect x="7" y="12" width="14" height="11" rx="2"/><path d="M10 12 V9 a4 4 0 0 1 8 0 V12"/>',
    hint: '<path d="M14 4 a7 7 0 0 1 4 12.7 V20 H10 V16.7 A7 7 0 0 1 14 4 Z"/><path d="M11 24 H17"/>',
    crescent: '<path d="M16 4.2 A10 10 0 1 0 16 23.8 A11 11 0 0 1 16 4.2 Z" fill="currentColor" stroke="none"/>',
    cross: '<path d="M14 3 V25 M6 10 H22" stroke-width="3.4"/>', star: '<path d="M14 3 L17.2 10 L25 10.8 L19 16 L20.8 24 L14 20 L7.2 24 L9 16 L3 10.8 L10.8 10 Z" fill="currentColor" stroke="none"/>',
    hcav: '<path d="M4 20 L9 13 L15 12 L19 7 L22 9 L20 14 L22 20"/><path d="M15 12 L13 4" opacity=".7"/>',
    lcav: '<path d="M4 20 L9 13 L15 12 L19 7 L22 9 L20 14 L22 20"/><path d="M10 4 C15 6 15 12 10 14" opacity=".75"/>',
    cmd: '<path d="M7 25 V3"/><path d="M7 4 H22 L18 8.5 L22 13 H7" fill="currentColor"/>'
  };
  const svg = (k, cls) => `<svg class="ic ${cls || ''}" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;
  UI.svg = svg;

  // radyal menü emirleri
  const ORD = [
    { k: 'charge', name: 'Hücum' }, { k: 'hold', name: 'Hattı Tut' }, { k: 'retreat', name: 'Geri Çekil' },
    { k: 'feint', name: 'Sahte Kaçış' }, { k: 'ambush', name: 'Pusu' }, { k: 'skirmish', name: 'Okla Taciz' }
  ];

  // ---------- iskelet ----------
  let el = {};
  UI.start = function () {
    document.body.innerHTML = `
    <div id="app">
      <canvas id="cv"></canvas>
      <div id="vignette"></div>
      <div id="pins"></div>
      <div id="hud" hidden>
        <header id="top"></header>
        <div id="pausedTag" hidden>DURAKLATILDI · emir verebilirsin</div>
        <div id="chips"></div>
        <div id="deployBar" hidden></div>
      </div>
      <div id="radial" hidden></div>
      <div id="cineText" aria-live="polite"></div>
      <div id="letter" hidden><i></i><i></i></div>
      <button id="skip" hidden>Geç ›</button>
      <div id="page"></div>
      <div id="sheet" hidden></div>
    </div>`;
    el = { app: $('#app'), cv: $('#cv'), pins: $('#pins'), hud: $('#hud'), top: $('#top'), chips: $('#chips'), deploy: $('#deployBar'),
      radial: $('#radial'), cine: $('#cineText'), letter: $('#letter'), skip: $('#skip'), page: $('#page'), sheet: $('#sheet'), paused: $('#pausedTag') };
    UI.el = el;
    AU.on = P.sound;
    document.addEventListener('pointerdown', () => AU.init(), { capture: true });
    showLoader();
    boot().catch((e) => { el.page.innerHTML = `<div class="loader"><h1>HAMLE</h1><p class="err">Yüklenemedi: ${e.message}<br>Sayfayı yenile.</p></div>`; console.error(e); });
  };

  function showLoader() {
    el.page.innerHTML = `<div class="loader"><div class="logo"><span>HAMLE</span><small>MALAZGİRT · 1071</small></div><div class="bar"><i id="ldb"></i></div><p id="ldt">Ordular toplanıyor…</p></div>`;
  }

  async function boot() {
    W.init(el.cv, L);
    F.init(W.scene);
    const caps = { byz_inf: 380, byz_ban: 12, byz_cav: 300, byz_cbn: 12, byz_cmd: 4, sel_cav: 440, sel_cbn: 12, sel_gul: 200, sel_cmd: 4 };
    await V.load('assets/m/', W.scene, caps, (k) => { const b = $('#ldb'); if (b) b.style.width = Math.round(10 + k * 85) + '%'; });
    $('#ldt') && ($('#ldt').textContent = 'Ova hazırlanıyor…');
    W.resize();
    window.addEventListener('resize', () => { W.resize(); placeRadial(); });
    bindInput();
    // menü arka planı: iki ordu karşı karşıya, kamera ağır ağır döner
    newSim(false);
    A.build(st.S);
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      try { frame(dt); } catch (e) { console.error(e); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    // ilk kareler gölge/derleme ile ağır olabilir: bir kare bekle
    await new Promise((r) => setTimeout(r, 60));
    const b = $('#ldb'); if (b) b.style.width = '100%';
    menu();
  }

  // ---------- simülasyon ----------
  function newSim(script) {
    st.script = !!script;
    st.S = H.Sim.create(L, script ? { script: true } : { pos: {}, orders: {} });
    st.acc = 0; st.logI = 0; st.warnI = 0; st.result = null; st.realT = 0;
    st.ordersGiven = 0;
    if (el.pins) { el.pins.innerHTML = ''; pinEls.clear(); }
    st.sel = null;
    return st.S;
  }
  const own = (S) => S.units.filter((u) => u.side === 0);

  // ---------- ana döngü ----------
  function frame(dt) {
    st.frames++; st.fpsT += dt; st.fpsN++;
    if (st.fpsT >= 1) { st.fps = st.fpsN / st.fpsT; st.fpsT = 0; st.fpsN = 0; }
    const S = st.S, m = st.mode;
    let simRate = 0, anim = 1, figDt = dt;
    if (m === 'battle' || m === 'result') {
      if (st.cine) { st.cine.t += dt; if (st.cine.t >= st.cine.dur) endCine(); }
      const slow = st.cine ? st.cine.slow : 1;
      if (st.paused && m === 'battle') { anim = 0; figDt = 0; }
      else { tempo(dt); simRate = L.timeScale * st.speed * slow * st.tempo; anim = clamp(st.speed * slow, 0.22, 1.5); }
      if (m === 'battle' && !st.paused) st.realT += dt * st.speed * slow;
    } else if (m === 'intro') {
      simRate = L.timeScale; // açılışta Bizans ağır ağır yürür (atılacak bir sim)
    }
    if (simRate > 0 && S && !S.ended) {
      st.acc += dt * simRate;
      let n = 0;
      while (st.acc >= H.DT && n < 30 && !S.ended) { H.Sim.step(S); st.acc -= H.DT; n++; if (m !== 'intro') events(S); }
      if (m === 'intro') { S.fx.length = 0; }
      if (S.ended && m === 'battle') onEnd(S);
    }
    if (S && S.fx.length) { if (m === 'battle' || m === 'result') shots(S); S.fx.length = 0; }
    V.uTime.value += dt * anim;
    const ts = (m === 'battle' || m === 'result') ? L.timeScale * st.speed * (st.cine ? st.cine.slow : 1) * (m === 'battle' ? st.tempo : 1) : L.timeScale;
    A.update(figDt, { timeScale: ts, victory: st.result ? (st.result.win ? 0 : 1) : -1 });
    if (figDt > 0) dustAndClash(figDt * Math.min(1, anim));
    F.update(dt * anim);
    if (m === 'menu') menuCam(dt);
    if (m === 'intro') introCam(dt);
    if (m === 'result' && !st.cine && !W.camBusy()) W.cam.yaw += dt * 0.03;
    if (m === 'battle') director(dt);
    // örtü parıltısı
    const wantCov = m === 'deploy' ? 0.9 : st.covGlow > 0 ? 1 : (st.sel && m === 'battle') ? 0.45 : 0;
    st.covGlow = Math.max(0, (st.covGlow || 0) - dt);
    W.coverU.value += (wantCov * (0.75 + 0.25 * Math.sin(performance.now() / 300)) - W.coverU.value) * Math.min(1, dt * 4);
    W.render(dt);
    if (m === 'battle' || m === 'deploy' || m === 'result') { drawPins(); if (st.hudT === undefined || (st.hudT += dt) > 0.25) { st.hudT = 0; topBar(); chips(); } }
    if (st.radial && st.radial.state !== 'ok') closeRadial();
  }

  // sakin anlarda (ok yok, çarpışma yok, ordular uzak) zaman hızlanır; çatışma başlayınca normale döner
  st.tempo = 1;
  function tempo(dt) {
    const S = st.S; let calm = true, dmin = 1e9;
    for (const u of S.units) {
      if (u.state !== 'ok') continue;
      if (u.engaged.length || (u._shotSim != null && S.t - u._shotSim < 2.5)) { calm = false; break; }
      if (u.side !== 0) continue;
      for (const e of S.units) if (e.side === 1 && e.state === 'ok' && !(e.hidden && !e.revealed)) dmin = Math.min(dmin, Math.hypot(e.x - u.x, e.y - u.y));
    }
    if (dmin < 330) calm = false;
    const want = calm ? 2.1 : 1;
    st.tempo += (want - st.tempo) * Math.min(1, dt * (want > st.tempo ? 0.8 : 2.5));
  }
  // yönetmen kamera: oyuncu kamerayı 8 sn ellemezse aksiyonu yumuşakça izler
  function director(dt) {
    if (st.cine || W.camBusy() || st.paused || gest) return;
    if (performance.now() - (st.userCamT || 0) < 8000) return;
    const S = st.S, C = W.cam; let sx = 0, sz = 0, sw = 0; const pts = [];
    for (const u of S.units) {
      if (u.state === 'gone' || (u.side === 1 && u.hidden && !u.revealed)) continue;
      let wg = u.state === 'rout' ? 0.15 : u.hidden ? 0.2 : 0.5;
      if (u.engaged.length) wg = 4; else if (u._shotSim != null && S.t - u._shotSim < 3) wg = 2.2;
      const w = W.toWorld(u.x, u.y); sx += w.x * wg; sz += w.z * wg; sw += wg; pts.push([w.x, w.z, wg]);
    }
    if (!sw) return;
    const cx = sx / sw, cz = sz / sw;
    let sp = 0; for (const [x, z, wg] of pts) if (wg >= 2) sp = Math.max(sp, Math.hypot(x - cx, z - cz));
    const dist = clamp(240 + sp * 1.3, 300, 600), k = Math.min(1, dt * 0.6);
    C.tx += (cx - C.tx) * k; C.tz += (cz + 40 - C.tz) * k; C.dist += (dist - C.dist) * k * 0.6; C.pitch += (0.56 - C.pitch) * k * 0.4;
    let dy = -C.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; C.yaw += dy * k * 0.2;
  }
  const userCam = () => { st.userCamT = performance.now(); };

  // sim olaylarını sahneye çevir
  function shots(S) {
    for (const e of S.fx) {
      if (e.k !== 'arrow') continue;
      const a = W.toWorld(e.x, e.y), b = W.toWorld(e.tx, e.ty);
      const sh = S.units.find((u) => Math.abs(u.x - e.x) < 0.01 && Math.abs(u.y - e.y) < 0.01);
      if (sh) sh._shotSim = S.t;
      F.volley(a.x, a.z, b.x, b.z, 26, sh ? sh.r * 0.55 : 25, 30);
      const d = Math.hypot(b.x - W.cam.tx, b.z - W.cam.tz);
      if (d < W.cam.dist * 1.4) AU.whistle(3);
    }
  }
  function dustAndClash(dt) {
    let near = 0;
    A.forFast((f) => {
      if (Math.random() < dt * 1.8) F.hoofDust(f.x, f.z, f.vx, f.vz, 1);
      if (Math.abs(f.x - W.cam.tx) < W.cam.dist * 0.8 && Math.abs(f.z - W.cam.tz) < W.cam.dist * 0.8) near++;
    });
    if (near > 25 && st.mode === 'battle') AU.hooves();
    st.clashT -= dt;
    if (st.clashT <= 0) {
      st.clashT = 0.18;
      const S = st.S; let any = false;
      for (const u of S.units) {
        if (u.side !== 0 || u.state !== 'ok' || !u.engaged.length) continue;
        const e = u.engaged[0];
        const U = A.unitOf(u), E = A.unitOf(e); if (!U || !E) continue;
        const a = A.centerOf(U), b = A.centerOf(E);
        const k = 0.5, mx = a.x + (b.x - a.x) * k, mz = a.z + (b.z - a.z) * k;
        const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, nx = -dz / d, nz = dx / d;
        for (let i = 0; i < 2; i++) { const o = (Math.random() - 0.5) * (u.r + e.r) * 0.8; F.clash(mx + nx * o, mz + nz * o, u.chargeT > 0 || e.chargeT > 0); }
        any = true;
      }
      if (any) AU.clash();
    }
    if (st.chargeT > 0) { st.chargeT -= dt; if (st.chargeT <= 0) AU.tempo(96); }
  }

  function events(S) {
    while (st.logI < S.log.length) {
      const e = S.log[st.logI++];
      const u = e.u ? S.units.find((v) => v.id === e.u && (e.side == null || e.side < 0 || v.side === e.side)) : null;
      switch (e.kind) {
        case 'script': say(e.text, ''); break;
        case 'engage': if (u && u.commander && u.side === 1) say('Romanos hücuma kalktı!', 'Bizans ağır piyadesi ileri atılıyor.', 'red'); break;
        case 'feint': if (u && u.side === 0) say('Sahte kaçış!', 'Bizans peşine düşerse düzeni bozulur.'); break;
        case 'rally': if (u && u.side === 0) say(`${u.short} geri döndü!`, 'Kovalayanlar şimdi açıkta.'); break;
        case 'ambush':
          if (u && u.side === 0) {
            if (!st.crescent) { st.crescent = true; const w = W.toWorld(500, clamp(u.y, 800, 1100)); cine({ tx: 0, tz: w.z - 40, dist: 1000, pitch: 1.0, yaw: 0 }, 'Hilal kapanıyor!', 'Tepelerdeki atlı okçular pusudan çıktı.', 2.4); AU.boom(); }
          } else if (u) say('Pusu!', `${u.short} gizlendiği yerden saldırdı.`, 'red');
          break;
        case 'reveal': if (u && u.side === 0) say('Pusun fark edildi!', 'Düşman gizlendiğin yeri gördü.', 'red'); break;
        case 'charge':
          if (u) {
            const w = W.toWorld(u.x, u.y);
            if (Math.hypot(w.x - W.cam.tx, w.z - W.cam.tz) < W.cam.dist * 1.2) W.shake(u.type === 'hcav' ? 0.9 : 0.6);
            AU.tempo(138); st.chargeT = 6; AU.hooves();
          }
          break;
        case 'rout':
          if (!u) break;
          if (u.commander) {
            const U = A.unitOf(u); if (U) A.dropBanner(U);
            const w = W.toWorld(u.x, u.y);
            if (u.side === 1) cine({ tx: w.x, tz: w.z, dist: 170, pitch: 0.42, yaw: W.cam.yaw }, 'Romanos\'un sancağı düştü!', 'İmparatorun ordusu çözülüyor.', 2.4);
            else cine({ tx: w.x, tz: w.z, dist: 170, pitch: 0.42, yaw: W.cam.yaw }, 'Alp Arslan\'ın sancağı düştü!', 'Ordun dağılıyor.', 2.2, 'red');
            AU.boom();
          } else say(u.side === 1 ? `Bizans ${u.short.toLocaleLowerCase('tr').replace(/kanat$/, 'kanadı')} dağıldı!` : `${u.short} dağıldı!`, '', u.side === 1 ? '' : 'red');
          break;
        case 'event':
          if (e.id === 'andronikos') {
            const a = S.units.find((v) => v.id === 'andronikos');
            const w = a ? W.toWorld(a.x, a.y) : { x: 0, z: -500 };
            cine({ tx: w.x, tz: w.z, dist: 260, pitch: 0.45, yaw: Math.PI * 0.85 }, 'Andronikos geri çekiliyor!', '"İmparator yenildi" söylentisi Bizans saflarına yayılıyor.', 2.6);
          } else say(e.text, '');
          break;
      }
    }
    while (st.warnI < S.warn.length) {
      const w = S.warn[st.warnI++];
      if (w.open) { st.covGlow = 3.5; say('Açık alan!', 'Burada gizlenemezsin. Parlayan tepelere çek.', 'red'); }
      else say(w.text, '', 'red');
    }
  }

  // ---------- sinematik yazı ----------
  let sayQ = [], sayBusy = 0;
  function say(t, sub, cls) {
    if (sayQ.length > 2) sayQ.shift();
    sayQ.push({ t, sub, cls });
    if (!sayBusy) nextSay();
  }
  function nextSay() {
    if (st.radial && sayQ.length) { sayBusy = 1; clearTimeout(st.sayT); st.sayT = setTimeout(nextSay, 300); return; }
    const it = sayQ.shift();
    if (!it) { sayBusy = 0; return; }
    sayBusy = 1;
    el.cine.className = 'show ' + (it.cls || '');
    el.cine.innerHTML = `<b>${it.t}</b>${it.sub ? `<span>${it.sub}</span>` : ''}`;
    clearTimeout(st.sayT);
    st.sayT = setTimeout(() => { el.cine.className = 'hide ' + (it.cls || ''); st.sayT = setTimeout(nextSay, 380); }, it.sub ? 2600 : 1900);
  }
  function clearSay() { sayQ = []; clearTimeout(st.sayT); sayBusy = 0; el.cine.className = ''; el.cine.innerHTML = ''; }
  UI.say = say;

  // ---------- ağır çekim sinematikleri ----------
  function cine(cam, title, sub, dur, cls) {
    if (st.cine) { st.cineQ.push([cam, title, sub, dur, cls]); return; }
    const C = W.cam;
    st.cine = { t: 0, dur: dur || 2.2, slow: 0.25, back: { tx: C.tx, tz: C.tz, dist: C.dist, yaw: C.yaw, pitch: C.pitch } };
    W.camTo(cam, 0.55, 'out');
    el.letter.hidden = false; requestAnimationFrame(() => el.letter.classList.add('on'));
    el.skip.hidden = false;
    closeRadial();
    clearSay(); say(title, sub, cls);
  }
  function endCine(skip) {
    const c = st.cine; if (!c) return;
    st.cine = null;
    if (st.cineQ.length) { const q = st.cineQ.shift(); cine.apply(null, q); st.cine.back = c.back; return; }
    if (st.mode === 'battle') W.camTo(c.back, skip ? 0.35 : 0.8);
    el.letter.classList.remove('on'); setTimeout(() => { if (!st.cine) el.letter.hidden = true; }, 400);
    if (!st.cine) el.skip.hidden = true;
  }
  UI.skipCine = () => { if (st.mode === 'intro') endIntro(); else if (st.cine) { endCine(true); clearSay(); } };

  // ---------- menü ----------
  const SOON = [
    { t: 'Gaugamela', y: 'MÖ 331' }, { t: 'Kannai', y: 'MÖ 216' }, { t: 'Hattin', y: '1187' }, { t: 'Ayn Calut', y: '1260' },
    { t: 'Azincourt', y: '1415' }, { t: 'Mohaç', y: '1526' }, { t: 'Austerlitz', y: '1805' }
  ];
  function menu() {
    st.mode = 'menu'; st.result = null; st.paused = false;
    el.hud.hidden = true; el.sheet.hidden = true; closeRadial(); clearSay();
    el.pins.innerHTML = ''; F.clear();
    AU.stopDrums();
    if (!st.S || st.S.t > 0 || st.script) { newSim(false); A.build(st.S); }
    W.camSet({ tx: 0, tz: 420, dist: 200, yaw: 0.3, pitch: 0.13, fov: 44 });
    const stars = [1, 2, 3].map((i) => `<i class="${P.stars >= i ? 'on' : ''}">${svg('star')}</i>`).join('');
    el.page.innerHTML = `<div class="menu">
      <div class="brand"><h1>HAMLE</h1><p>Tarihi değiştiren hamleler</p></div>
      <button class="snd" data-a="snd" aria-label="Ses">${svg(P.sound ? 'sound' : 'mute')}</button>
      <div class="msheet">
        <div class="hero">
          <div class="hl"><small>BÖLÜM I · 26 AĞUSTOS 1071</small><h2>Malazgirt</h2><p>Alp Arslan ↔ IV. Romanos Diogenes</p><div class="stars">${stars}</div></div>
          <button class="play" data-a="play">${P.plays ? 'Savaşa dön' : 'Oyna'}</button>
        </div>
        <div class="soonT"><span>Yakında</span><i></i></div>
        <div class="soon">${SOON.map((s) => `<div class="sc">${svg('lock')}<b>${s.t}</b><small>${s.y}</small></div>`).join('')}
          <div class="sc rev">${svg('lock')}<b>Tarihi Yeniden Yaz</b><small>Bizans olarak</small></div></div>
        <p class="ver">Sürüm ${H.VERSION}</p>
      </div>
    </div>`;
    el.page.hidden = false;
    el.page.querySelector('[data-a=play]').onclick = () => { AU.init(); AU.tick(); intro(); };
    el.page.querySelector('[data-a=snd]').onclick = (ev) => { P.sound = !P.sound; save(); AU.init(); AU.setOn(P.sound); ev.currentTarget.innerHTML = svg(P.sound ? 'sound' : 'mute'); AU.tick(); };
  }
  function menuCam(dt) {
    const C = W.cam;
    C.yaw = 0.3 + Math.sin(st.menuT = (st.menuT || 0) + dt * 0.05) * 0.45;
    C.tx = Math.sin(C.yaw) * 40; C.tz = 400;
  }

  // ---------- 20 sn açılış sineması ----------
  const INTRO = [
    // t, kamera
    { t: 0, tx: -120, tz: -540, dist: 170, yaw: -0.35, pitch: 0.15, fov: 40 },
    { t: 6.5, tx: 110, tz: -545, dist: 205, yaw: 0.3, pitch: 0.2, fov: 40 },
    { t: 12, tx: 0, tz: 40, dist: 620, yaw: 0.08, pitch: 0.74, fov: 42 },
    { t: 17.5, tx: 0, tz: 470, dist: 150, yaw: -0.12, pitch: 0.3, fov: 40 },
    { t: 20, tx: 0, tz: 480, dist: 135, yaw: -0.16, pitch: 0.28, fov: 40 }
  ];
  function intro() {
    st.mode = 'intro'; st.introT = 0; st.introStep = 0;
    el.page.hidden = true; el.page.innerHTML = '';
    newSim(false); A.build(st.S); F.clear();
    // açılışta Bizans ağır yürüyüşte, Selçuklu yerinde
    el.letter.hidden = false; requestAnimationFrame(() => el.letter.classList.add('on'));
    el.skip.hidden = false;
    clearSay();
    AU.init(); AU.startDrums(64);
    setTimeout(() => { if (st.mode === 'intro') { el.cine.className = 'show title'; el.cine.innerHTML = '<b>MALAZGİRT</b><span>26 Ağustos 1071</span>'; } }, 500);
    setTimeout(() => { if (st.mode === 'intro') { el.cine.className = 'hide title'; } }, 4200);
    setTimeout(() => { if (st.mode === 'intro') { el.cine.className = 'show story'; el.cine.innerHTML = '<b>İmparator Romanos, ağır zırhlı dev ordusuyla ovaya yürüyor.</b>'; } }, 5000);
    setTimeout(() => { if (st.mode === 'intro') { el.cine.className = 'hide story'; } }, 10200);
    setTimeout(() => { if (st.mode === 'intro') { el.cine.className = 'show story'; el.cine.innerHTML = '<b>Sultan Alp Arslan\'ın atlıları sayıca az ama rüzgâr kadar hızlı.</b>'; AU.horn(); } }, 11400);
    setTimeout(() => { if (st.mode === 'intro') { el.cine.className = 'hide story'; } }, 17600);
  }
  function introCam(dt) {
    st.introT += dt;
    const t = st.introT;
    let i = 0; while (i < INTRO.length - 2 && t > INTRO[i + 1].t) i++;
    const a = INTRO[i], b = INTRO[i + 1];
    let k = clamp((t - a.t) / (b.t - a.t), 0, 1); k = k * k * (3 - 2 * k);
    const C = W.cam;
    for (const key of ['tx', 'tz', 'dist', 'yaw', 'pitch', 'fov']) C[key] = a[key] + (b[key] - a[key]) * k;
    C.tw = null;
    if (t >= 20) endIntro();
  }
  function endIntro() {
    if (st.mode !== 'intro') return;
    clearSay();
    el.letter.classList.remove('on'); setTimeout(() => { el.letter.hidden = true; }, 400);
    el.skip.hidden = true;
    deploy();
  }

  // ---------- hazırlık ----------
  function deploy(script) {
    el.letter.classList.remove('on'); el.letter.hidden = true; el.skip.hidden = true;
    st.mode = 'deploy'; st.paused = false; st.speed = 1; st.crescent = false; st.cine = null; st.cineQ = [];
    newSim(!!script); A.build(st.S); F.clear();
    el.page.hidden = true; el.sheet.hidden = true; el.hud.hidden = false; el.paused.hidden = true;
    AU.startDrums(72);
    W.camTo({ tx: 0, tz: 330, dist: 800, yaw: 0, pitch: 0.9, fov: 40 }, 1.2);
    el.deploy.hidden = false;
    el.deploy.innerHTML = `<button class="ghost" data-a="hint" aria-label="İpucu">${svg('hint')}</button><button class="ghost wide" data-a="cmd">Komutanın Hamlesi</button><button class="gold" data-a="go">Savaşı Başlat</button>`;
    el.deploy.querySelector('[data-a=go]').onclick = () => startBattle(false);
    el.deploy.querySelector('[data-a=cmd]').onclick = () => cmdMove();
    el.deploy.querySelector('[data-a=hint]').onclick = () => { st.hintI = ((st.hintI == null ? -1 : st.hintI) + 1) % L.hints.length; say('İpucu', L.hints[st.hintI]); st.covGlow = 4; };
    topBar(true); chips(true);
    setTimeout(() => { if (st.mode === 'deploy') say('Ordunu yerleştir', P.seenTip ? 'Birliğe dokun: emir. Sürükle: yer değiştir.' : 'Birliğine dokun: emir ver. Sürükle: yerini değiştir. Parlayan tepeler gizlenme yeri.'); P.seenTip = true; save(); }, 700);
  }
  function cmdMove() {
    closeRadial();
    st.script = true;
    startBattle(true);
  }

  // ---------- savaş ----------
  function startBattle(script) {
    closeRadial();
    if (script) { newSim(true); A.build(st.S); }
    st.mode = 'battle'; st.paused = false; st.speed = 1; st.cine = null; st.cineQ = []; st.crescent = false;
    el.deploy.hidden = true; el.sheet.hidden = true;
    P.plays++; save();
    AU.init(); AU.horn(); AU.startDrums(96);
    W.camTo({ tx: 0, tz: 120, dist: 560, yaw: 0, pitch: 0.62, fov: 40 }, 1.4);
    say(script ? 'Komutanın Hamlesi' : 'Savaş başladı!', script ? 'Alp Arslan\'ın planını izle. İstersen araya gir.' : 'Bizans ordusu ağır ağır yaklaşıyor.');
    topBar(true); chips(true);
  }
  UI.startBattle = startBattle;

  function onEnd(S) {
    const r = S.result;
    st.mode = 'result'; st.result = r; closeRadial(); st.paused = false;
    AU.stopDrums();
    const stars = r.win ? 1 + (r.loss * 100 <= L.lowLoss ? 1 : 0) + (r.tactic ? 1 : 0) : 0;
    r.stars = stars;
    if (!st.script) {
      if (r.win) P.won = true;
      P.stars = Math.max(P.stars, stars);
      if (r.win && (P.best == null || r.loss * 100 < P.best)) P.best = Math.round(r.loss * 100);
      save();
    }
    setTimeout(() => {
      if (r.win) AU.victory(); else AU.defeat();
      el.cine.className = 'show big ' + (r.win ? '' : 'red');
      el.cine.innerHTML = `<b>${r.win ? 'ZAFER' : 'YENİLGİ'}</b><span>${reasonText(r)}</span>`;
      setTimeout(() => { el.cine.className = 'hide big'; resultSheet(r); }, 2300);
    }, 300);
    W.camTo({ dist: Math.max(260, W.cam.dist * 0.8), pitch: 0.45 }, 2.5);
  }
  function reasonText(r) {
    if (r.win) return { rout: 'Bizans ordusu dağıldı.', cmd: 'Romanos kaçtı; Bizans ordusu çözüldü.', hold: 'Ova senin.' }[r.reason] || 'Ova senin.';
    return { rout: 'Ordun dağıldı.', cmd: 'Alp Arslan düştü; ordu çözülüyor.', time: 'Akşam çöktü, Bizans hâlâ ayakta.' }[r.reason] || '';
  }
  function resultSheet(r) {
    if (st.mode !== 'result') return;
    el.hud.hidden = true;
    const stars = [1, 2, 3].map((i) => `<i class="${r.stars >= i ? 'on' : ''}">${svg('star')}</i>`).join('');
    const tips = r.win ? (r.tactic ? L.tacticText : 'Kazandın, ama Alp Arslan\'ın dâhice hamlesini kullanmadın.') : L.hints[(P.plays + 1) % L.hints.length];
    el.sheet.innerHTML = `<div class="res ${r.win ? 'win' : 'lose'}">
      <div class="stars">${stars}</div>
      <h2>${r.win ? 'Zafer' : 'Yenilgi'}${st.script ? ' · Komutanın Hamlesi' : ''}</h2>
      <p class="why">${reasonText(r)}</p>
      <div class="cmp"><div><small>Senin kaybın</small><b>%${Math.round(r.loss * 100)}</b></div><div><small>Bizans kaybı</small><b>%${Math.round(r.eloss * 100)}</b></div><div><small>Süre</small><b>${clock(st.realT)}</b></div></div>
      <p class="tip">${tips}</p>
      <div class="row"><button class="gold" data-a="again">Tekrar oyna</button><button class="ghost" data-a="hist">Tarihte ne oldu?</button></div>
      <div class="row"><button class="ghost" data-a="cmd">Komutanın Hamlesi</button><button class="ghost" data-a="menu">Menü</button></div>
    </div>`;
    el.sheet.hidden = false;
    el.sheet.querySelector('[data-a=again]').onclick = () => { AU.tick(); deploy(); };
    el.sheet.querySelector('[data-a=cmd]').onclick = () => { AU.tick(); deploy(); cmdMove(); };
    el.sheet.querySelector('[data-a=hist]').onclick = () => { AU.tick(); historySheet(); };
    el.sheet.querySelector('[data-a=menu]').onclick = () => { AU.tick(); menu(); };
  }
  function historySheet() {
    const h = L.history;
    el.sheet.innerHTML = `<div class="res hist">
      <small class="eyebrow">GERÇEKTE NE OLDU · ${L.date}</small>
      <h2>Malazgirt Zaferi</h2>
      <div class="scroll"><p>${h.text}</p><p class="muted">${h.simplified}</p></div>
      <div class="row"><button class="gold" data-a="again">Tekrar oyna</button><button class="ghost" data-a="menu">Menü</button></div>
    </div>`;
    el.sheet.querySelector('[data-a=again]').onclick = () => { AU.tick(); deploy(); };
    el.sheet.querySelector('[data-a=menu]').onclick = () => { AU.tick(); menu(); };
  }

  // ---------- üst çubuk ----------
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function topBar(force) {
    const S = st.S; if (!S) return;
    const p = H.Sim.strength(S, 0), e = H.Sim.strength(S, 1);
    const pk = p / S.men0[0], ek = e / S.men0[1];
    if (force || !el.top.firstChild || el.top.dataset.mode !== st.mode) {
      el.top.dataset.mode = st.mode;
      const deploy = st.mode === 'deploy';
      el.top.innerHTML = `
        <button class="tb" data-a="pause" aria-label="Duraklat" ${deploy ? 'disabled' : ''}>${svg(st.paused ? 'play' : 'pause')}</button>
        <div class="side me">${svg('crescent', 'em')}<div><p><b>Selçuklu</b></p><div class="hb"><i id="hb0"></i></div><small id="tp0"></small></div></div>
        <div class="clk" id="clk">${deploy ? 'Hazırlık' : ''}</div>
        <div class="side foe"><div><p><b>Bizans</b></p><div class="hb"><i id="hb1"></i></div><small id="tp1"></small></div>${svg('cross', 'em')}</div>
        <button class="tb spd" data-a="spd" aria-label="Hız" ${deploy ? 'disabled' : ''}>${st.speed === 0.5 ? '½×' : st.speed + '×'}</button>
        <button class="tb" data-a="menu" aria-label="Menü">${svg('menu')}</button>`;
      el.top.querySelector('[data-a=pause]').onclick = togglePause;
      el.top.querySelector('[data-a=spd]').onclick = cycleSpeed;
      el.top.querySelector('[data-a=menu]').onclick = pauseMenu;
    }
    $('#tp0').textContent = fmt(p); $('#tp1').textContent = fmt(e);
    $('#hb0').style.width = (pk * 100).toFixed(1) + '%'; $('#hb1').style.width = (ek * 100).toFixed(1) + '%';
    if (st.mode !== 'deploy') $('#clk').textContent = clock(st.realT);
  }
  function togglePause() {
    if (st.mode !== 'battle') return;
    st.paused = !st.paused; AU.tick();
    el.paused.hidden = !st.paused;
    el.top.querySelector('[data-a=pause]').innerHTML = svg(st.paused ? 'play' : 'pause');
    if (st.paused) AU.stopDrums(); else AU.startDrums(96);
  }
  function cycleSpeed() {
    if (st.mode !== 'battle') return;
    st.speed = st.speed === 1 ? 2 : st.speed === 2 ? 0.5 : 1; AU.tick();
    el.top.querySelector('[data-a=spd]').textContent = st.speed === 0.5 ? '½×' : st.speed + '×';
  }
  UI.setSpeed = (s) => { st.speed = s; };
  function pauseMenu() {
    AU.tick();
    if (st.mode === 'battle' && !st.paused) togglePause();
    el.sheet.innerHTML = `<div class="res pm"><h2>Duraklatıldı</h2>
      <button class="gold" data-a="go">Devam et</button>
      <button class="ghost" data-a="restart">Yeniden başlat</button>
      <button class="ghost" data-a="cmd">Komutanın Hamlesi</button>
      <button class="ghost" data-a="snd">Ses: ${P.sound ? 'açık' : 'kapalı'}</button>
      <button class="ghost" data-a="menu">Ana menü</button></div>`;
    el.sheet.hidden = false;
    const q = (k) => el.sheet.querySelector(`[data-a=${k}]`);
    q('go').onclick = () => { el.sheet.hidden = true; if (st.mode === 'battle' && st.paused) togglePause(); };
    q('restart').onclick = () => { el.sheet.hidden = true; deploy(); };
    q('cmd').onclick = () => { el.sheet.hidden = true; deploy(); cmdMove(); };
    q('snd').onclick = () => { P.sound = !P.sound; save(); AU.setOn(P.sound); q('snd').textContent = 'Ses: ' + (P.sound ? 'açık' : 'kapalı'); if (P.sound && st.mode === 'battle' && !st.paused) AU.startDrums(96); };
    q('menu').onclick = () => { el.sheet.hidden = true; menu(); };
  }

  // ---------- birlik çipleri ----------
  function chips(force) {
    const S = st.S; if (!S) return;
    const us = own(S);
    if (force || el.chips.childElementCount !== us.length) {
      el.chips.innerHTML = us.map((u) => `<button class="chip" data-u="${u.id}"><span class="ring"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18"/><circle class="v" cx="20" cy="20" r="18"/></svg>${svg(u.commander ? 'cmd' : u.type)}</span><b>${u.short}</b><i class="msg"></i></button>`).join('');
      el.chips.querySelectorAll('.chip').forEach((b) => { b.onclick = () => { const u = S.units.find((v) => v.side === 0 && v.id === b.dataset.u); if (u) { AU.tick(); focusThen(u); } }; });
    }
    for (const b of el.chips.children) {
      const u = S.units.find((v) => v.side === 0 && v.id === b.dataset.u); if (!u) continue;
      const k = u.men / u.men0;
      b.querySelector('.v').style.strokeDashoffset = (113.1 * (1 - k)).toFixed(1);
      b.classList.toggle('sel', st.sel === u);
      b.classList.toggle('out', u.state !== 'ok');
      b.classList.toggle('hid', !!u.hidden);
      b.classList.toggle('wait', !!(u.pending && u.pending.length));
    }
  }

  // ---------- birlik işaretleri (etiket yalnız yakınken ya da seçiliyken) ----------
  const pinEls = new Map();
  function drawPins() {
    const S = st.S; if (!S) return;
    const placed = [];
    const zoomed = W.cam.dist < 330;
    const items = [];
    for (const U of A.units) {
      const u = U.u;
      let p = pinEls.get(u);
      if (!p) { p = document.createElement('div'); p.className = 'pin ' + (u.side === 0 ? 'me' : 'foe'); el.pins.appendChild(p); pinEls.set(u, p); p._k = ''; }
      const hiddenFoe = u.side === 1 && u.hidden && !u.revealed;
      if (u.state === 'gone' || hiddenFoe || (U.alive <= 0)) { p.style.display = 'none'; continue; }
      const c = A.centerOf(U);
      const s = W.project(c.x, c.y + U.labelY, c.z);
      if (!s.vis || s.x < -40 || s.x > W.w + 40 || s.y < 30 || s.y > W.h + 20) { p.style.display = 'none'; continue; }
      const sel = st.sel === u;
      const showLabel = sel || zoomed;
      items.push({ u, p, s, sel, showLabel, pr: sel ? 0 : u.side === 0 ? 1 : 2 });
    }
    items.sort((a, b) => a.pr - b.pr);
    for (const it of items) {
      const { u, p, s, sel } = it;
      let label = it.showLabel;
      const wdt = label ? Math.max(70, u.short.length * 7.2 + 24) : 20, hgt = label ? 34 : 20;
      const r = { x0: s.x - wdt / 2, x1: s.x + wdt / 2, y0: s.y - hgt, y1: s.y };
      if (label && placed.some((q) => !(r.x1 < q.x0 || r.x0 > q.x1 || r.y1 < q.y0 || r.y0 > q.y1))) label = false;
      if (label) placed.push(r);
      const pend = u.pending && u.pending.length;
      const key = (label ? 'L' : 'p') + (sel ? 's' : '') + (u.state === 'rout' ? 'r' : '') + (pend ? 'w' : '') + (u.hidden ? 'h' : '');
      if (key !== p._k) {
        p._k = key;
        p.className = 'pin ' + (u.side === 0 ? 'me' : 'foe') + (sel ? ' sel' : '') + (label ? ' lab' : '') + (u.state === 'rout' ? ' rout' : '') + (pend ? ' wait' : '') + (u.hidden ? ' hid' : '');
        p.innerHTML = label ? `<b>${u.short}</b><small>${u.state === 'rout' ? 'kaçıyor' : pend ? 'emir yolda…' : u.hidden ? 'gizli' : fmt(u.men)}</small>` : '<i></i>';
      } else if (label && !pend && u.state === 'ok' && !u.hidden) { const sm = p.querySelector('small'); if (sm) sm.textContent = fmt(u.men); }
      p.style.display = '';
      p.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`;
    }
    for (const U of A.units) { const sel = st.sel === U.u && U.u.state === 'ok'; if (sel) { const c = A.centerOf(U); F.selRing('sel', c.x, c.z, U.u.r * 0.55 + 8, '#7ef0ff', true); } }
    if (!st.sel || st.sel.state !== 'ok') F.selRing('sel', 0, 0, 0, null, false);
  }

  // ---------- seçim ve radyal menü ----------
  function select(u, openMenu) {
    if (!u || u.side !== 0) { st.sel = null; closeRadial(); return; }
    st.sel = u;
    for (const U of A.units) U.sel = U.u === u;
    if (u.state !== 'ok') { closeRadial(); say(u.short, 'Bu birlik dağıldı; emir alamaz.', 'red'); return; }
    if (openMenu) openRadial(u);
  }
  function focusThen(u) {
    const U = A.unitOf(u); if (!U) return select(u, true);
    const c = A.centerOf(U), s = W.project(c.x, c.y + 3, c.z);
    const ok = s.vis && s.x > 90 && s.x < W.w - 90 && s.y > 150 && s.y < W.h - 170;
    if (ok || u.state !== 'ok') return select(u, true);
    userCam(); st.sel = u; for (const V2 of A.units) V2.sel = V2.u === u; closeRadial();
    W.camTo({ tx: c.x, tz: c.z + W.cam.dist * 0.25 }, 0.4, 'out');
    setTimeout(() => { if (st.sel === u && (st.mode === 'battle' || st.mode === 'deploy')) select(u, true); }, 430);
  }
  function openRadial(u) {
    const cur = u.order ? u.order.type : null;
    const inCov = H.inCover(L, u.x, u.y);
    st.radial = u;
    if (sayBusy) { clearTimeout(st.sayT); el.cine.className = ''; sayBusy = 0; }
    el.radial.innerHTML = `<div class="rc"><b>${u.short}</b><small>${H.TYPES[u.type].label} · ${fmt(u.men)}</small></div>` +
      ORD.map((o, i) => {
        const dis = o.k === 'skirmish' && !u.T.range;
        const warn = o.k === 'ambush' && !inCov;
        return `<button class="ro${cur === o.k ? ' cur' : ''}${dis ? ' dis' : ''}${warn ? ' warn' : ''}" data-o="${o.k}" style="--a:${(i / ORD.length) * 360 - 90}deg">${svg(o.k)}<span>${o.name}</span></button>`;
      }).join('');
    el.radial.hidden = false; el.app.classList.add('radOpen');
    el.radial.classList.remove('on'); void el.radial.offsetWidth; el.radial.classList.add('on');
    el.radial.querySelectorAll('.ro').forEach((b) => { b.onclick = (ev) => { ev.stopPropagation(); order(u, b.dataset.o); }; });
    placeRadial();
  }
  function placeRadial() {
    const u = st.radial; if (!u) return;
    const U = A.unitOf(u); if (!U) return;
    const c = A.centerOf(U), s = W.project(c.x, c.y + 6, c.z);
    const R = Math.min(118, W.w * 0.3);
    const x = clamp(s.x, R + 36, W.w - R - 36), y = clamp(s.y, R + 100, W.h - R - 124);
    el.radial.style.setProperty('--R', R + 'px');
    el.radial.style.transform = `translate(${x}px,${y}px)`;
  }
  function closeRadial() { st.radial = null; el.radial.hidden = true; el.app && el.app.classList.remove('radOpen'); if (!sayBusy && sayQ.length) nextSay(); }
  UI.closeRadial = closeRadial;

  /** emir ver: hazırlıkta hemen uygulanır, savaşta haberciyle gider */
  function order(u, k, extra) {
    const S = st.S;
    if (k === 'skirmish' && !u.T.range) { AU.tick(); say(`${u.short} atıcı değil`, 'Okla taciz yalnız atlı okçularla olur.', 'red'); return; }
    AU.order();
    const o = Object.assign({ type: k }, extra || {});
    const U = A.unitOf(u);
    if (U) { const c = A.centerOf(U); F.targetRing(c.x, c.z, '#ffd36b'); }
    if (st.mode === 'deploy') {
      H.applyOrder(S, u, o, true);
      if (k === 'ambush' && !H.inCover(L, u.x, u.y)) { st.covGlow = 4; say('Açık alan!', 'Burada gizlenemezsin. Birliği parlayan tepelere sürükle.', 'red'); }
      else say(ORD.find((x) => x.k === k) ? ORD.find((x) => x.k === k).name : 'Emir', orderDesc(u, k));
    } else if (st.mode === 'battle') {
      H.Sim.issue(S, [u.id], o);
      st.ordersGiven++;
      const dl = H.msgDelay(S, u);
      const cmd = S.units.find((v) => v.side === 0 && v.commander);
      if (cmd && cmd !== u && dl > 0.35) A.messenger(A.unitOf(cmd), U, dl / (L.timeScale * st.speed));
      if (k === 'ambush' && !H.inCover(L, u.x, u.y)) st.covGlow = 4;
      else say((ORD.find((x) => x.k === k) || { name: k === 'move' ? 'Yola çıktı' : k === 'attack' ? 'Saldır!' : 'Emir' }).name, dl > 0.6 ? 'Ulak emri götürüyor…' : '');
    }
    closeRadial();
  }
  function orderDesc(u, k) {
    return { charge: 'Savaş başlayınca en yakın düşmana atılır.', hold: 'Yerinde kalır, zor dağılır.', retreat: 'Düzenli biçimde geri çekilir.', feint: 'İleri atılır, sonra kaçar gibi döner.', ambush: 'Tepenin ardında gizlenir, düşman yaklaşınca baskın verir.', skirmish: 'Mesafeyi korur, ok yağdırır, vur-kaç yapar.' }[k] || '';
  }
  UI.order = (id, k, extra) => { const u = st.S.units.find((v) => v.side === 0 && v.id === id); if (u) order(u, k, extra); };
  UI.select = (id) => { const u = st.S.units.find((v) => v.side === 0 && v.id === id); select(u, true); };

  // ---------- dokunma: seçim, yol çizme, kamera ----------
  function hitUnit(px, py, side) {
    let best = null, bd = 1e9;
    for (const U of A.units) {
      const u = U.u;
      if (side != null && u.side !== side) continue;
      if (u.state === 'gone' || U.alive <= 0 || (u.side === 1 && u.hidden && !u.revealed)) continue;
      const c = A.centerOf(U);
      const s = W.project(c.x, c.y + 3, c.z); if (!s.vis) continue;
      const e = W.project(c.x + u.r * 0.8, c.y + 3, c.z);
      const rpx = Math.max(34, Math.hypot(e.x - s.x, e.y - s.y) * 1.05);
      const d = Math.hypot(px - s.x, py - s.y);
      if (d < rpx && d / rpx < bd) { bd = d / rpx; best = u; }
    }
    return best;
  }
  const ptrs = new Map();
  let gest = null;
  function bindInput() {
    const cv = el.cv;
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId);
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
      if (st.mode === 'intro') { UI.skipCine(); return; }
      if (st.cine) { UI.skipCine(); return; }
      if (ptrs.size === 1) {
        const own0 = (st.mode === 'deploy' || st.mode === 'battle') ? hitUnit(e.clientX, e.clientY, 0) : null;
        gest = { kind: 'tap', u: own0 && own0.state === 'ok' ? own0 : null, pts: [], btn: e.button, t0: performance.now() };
      } else if (ptrs.size === 2) {
        if (gest && gest.kind === 'path') F.path(null);
        const [a, b] = [...ptrs.values()];
        gest = { kind: 'two', d0: Math.hypot(a.x - b.x, a.y - b.y), a0: Math.atan2(b.y - a.y, b.x - a.x), my0: (a.y + b.y) / 2, mx0: (a.x + b.x) / 2, dist0: W.cam.dist, yaw0: W.cam.yaw, pitch0: W.cam.pitch };
      }
    });
    cv.addEventListener('pointermove', (e) => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (!gest) return;
      if (gest.kind === 'two' && ptrs.size >= 2) {
        const [a, b] = [...ptrs.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(b.y - a.y, b.x - a.x), my = (a.y + b.y) / 2;
        W.cam.tw = null; userCam();
        W.cam.dist = clamp(gest.dist0 * gest.d0 / Math.max(20, d), W.cam.minD, W.cam.maxD);
        let da = ang - gest.a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        W.cam.yaw = gest.yaw0 - da;
        W.cam.pitch = clamp(gest.pitch0 + (my - gest.my0) * 0.004, 0.22, 1.25);
        return;
      }
      const moved = Math.hypot(p.x - p.x0, p.y - p.y0);
      if (gest.kind === 'tap' && moved > 10) {
        if (gest.btn === 2) gest.kind = 'rot';
        else if (gest.u) { gest.kind = 'path'; closeRadial(); select(gest.u, false); const g = W.groundAt(p.x0, p.y0); if (g) gest.pts.push(g); }
        else { gest.kind = 'pan'; }
      }
      if (gest.kind === 'pan') { pan(dx, dy); userCam(); }
      else if (gest.kind === 'rot') { userCam(); W.cam.yaw -= dx * 0.006; W.cam.pitch = clamp(W.cam.pitch + dy * 0.004, 0.22, 1.25); }
      else if (gest.kind === 'path') {
        const g = W.groundAt(p.x, p.y);
        if (g) {
          const last = gest.pts[gest.pts.length - 1];
          if (!last || Math.hypot(g.x - last.x, g.z - last.z) > 12) gest.pts.push(g);
          if (st.mode === 'deploy') { const q = clampDeploy(g); F.path([gest.pts[0], q], '#7ef0ff'); }
          else F.path(gest.pts, '#ffd36b');
        }
      }
    });
    const up = (e) => {
      const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId);
      if (!gest || !p) return;
      if (gest.kind === 'two') { if (ptrs.size === 0) gest = null; return; }
      if (gest.kind === 'tap') tap(p.x, p.y, gest);
      else if (gest.kind === 'path') endPath(gest);
      gest = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); if (gest && gest.kind === 'path') F.path(null); gest = null; });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); W.cam.tw = null; userCam(); W.cam.dist = clamp(W.cam.dist * Math.exp(e.deltaY * 0.0012), W.cam.minD, W.cam.maxD); }, { passive: false });
    el.skip.onclick = (e) => { e.stopPropagation(); UI.skipCine(); };
    el.radial.addEventListener('pointerdown', (e) => { if (e.target === el.radial) { closeRadial(); } });
    window.addEventListener('keydown', (e) => { if (e.key === ' ') togglePause(); if (e.key === 'Escape') { closeRadial(); UI.skipCine(); } });
  }
  function pan(dx, dy) {
    const C = W.cam; C.tw = null;
    const k = (2 * C.dist * Math.tan((W.fovEff() * Math.PI / 180) / 2)) / W.h;
    const kv = k / Math.max(0.35, Math.sin(C.pitch));
    const rx = Math.cos(C.yaw), rz = -Math.sin(C.yaw), fx = -Math.sin(C.yaw), fz = -Math.cos(C.yaw);
    C.tx += -rx * dx * k + fx * dy * kv;
    C.tz += -rz * dx * k + fz * dy * kv;
  }
  function clampDeploy(g) {
    const s = W.toSim(g.x, g.z);
    const y = clamp(s.y, H.deployY(L) + 10, H.HGT - 60), x = clamp(s.x, 40, H.W - 40);
    const w = W.toWorld(x, y); return { x: w.x, z: w.z };
  }
  function tap(px, py, g) {
    if (st.mode !== 'deploy' && st.mode !== 'battle') return;
    const mine = hitUnit(px, py, 0);
    if (mine) { AU.tick(); if (st.radial === mine) { closeRadial(); return; } select(mine, true); return; }
    const foe = hitUnit(px, py, 1);
    if (foe) {
      if (st.sel && st.sel.state === 'ok' && st.mode === 'battle') { AU.tick(); order(st.sel, 'attack', { target: foe.id }); const U = A.unitOf(foe); if (U) { const c = A.centerOf(U); F.targetRing(c.x, c.z, '#ff6b5b'); } return; }
      AU.tick(); say(foe.name, `${H.TYPES[foe.type].label} · ${fmt(foe.men)} asker${foe.commander ? ' · Komutan düşerse ordusu çözülür' : ''}`, 'red');
      return;
    }
    // boş zemin: seçili birlik varsa oraya gider
    if (st.sel && st.radial && st.sel.state === 'ok') {
      const gr = W.groundAt(px, py);
      if (gr) {
        if (st.mode === 'deploy') { moveDeploy(st.sel, gr); }
        else { const s = W.toSim(gr.x, gr.z); order(st.sel, 'move', { pts: [[s.x, s.y]] }); F.targetRing(gr.x, gr.z, '#ffd36b'); }
        return;
      }
    }
    closeRadial(); st.sel = null; for (const U of A.units) U.sel = false;
  }
  function moveDeploy(u, gr) {
    const q = clampDeploy(gr), s = W.toSim(q.x, q.z);
    u.x = s.x; u.y = s.y; u.hx = s.x; u.hy = s.y;
    if (u.order) H.applyOrder(st.S, u, u.order, true);
    // figürleri yeni yere taşı (kısa koşu)
    F.targetRing(q.x, q.z, '#7ef0ff'); AU.place();
    closeRadial();
    if (u.order && u.order.type === 'ambush') { if (u.hidden) say('Gizlendi', `${u.short} tepenin ardında bekliyor.`); else { st.covGlow = 4; say('Açık alan!', 'Burada gizlenemezsin.', 'red'); } }
  }
  function endPath(g) {
    const u = g.u; F.path(null);
    if (!u || g.pts.length < 1) return;
    const last = g.pts[g.pts.length - 1];
    if (st.mode === 'deploy') { moveDeploy(u, last); return; }
    // seyrek yol: en fazla 8 nokta
    const pts = [];
    const step = Math.max(1, Math.floor(g.pts.length / 8));
    for (let i = step; i < g.pts.length; i += step) pts.push(g.pts[i]);
    if (pts[pts.length - 1] !== last) pts.push(last);
    order(u, 'move', { pts: pts.map((p) => { const s = W.toSim(p.x, p.z); return [s.x, s.y]; }) });
    F.targetRing(last.x, last.z, '#ffd36b');
  }

  // test kancaları
  UI.screenOf = (id, side) => { const u = st.S.units.find((v) => v.id === id && v.side === (side || 0)); const U = u && A.unitOf(u); if (!U) return null; const c = A.centerOf(U); return W.project(c.x, c.y + 3, c.z); };
  UI.screenAt = (x, y) => { const w = W.toWorld(x, y); return W.project(w.x, W.heightAt(w.x, w.z), w.z); };
  UI.sim = () => st.S;
  UI.state = () => ({ mode: st.mode, t: st.S ? st.S.t : 0, real: st.realT, fps: st.fps, frames: st.frames, ended: st.S && st.S.ended, result: st.result, cine: !!st.cine });
  UI.menu = () => menu();
  UI.intro = () => intro();
  UI.deploy = (script) => deploy(script);
})(globalThis.Hamle = globalThis.Hamle || {});
