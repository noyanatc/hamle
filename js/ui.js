/* HAMLE 4 — kampanya: tarih şeridi menü, rütbe merdiveni, zorluk, savaş içi rehber, fragman; Malazgirt ve Ayn Calut */
(function (H) {
  'use strict';
  H.VERSION = '5.0.1';
  const W = H.World, A = H.Army, V = H.VAT, F = H.FX, AU = H.Audio;
  const $ = (s, el) => (el || document).querySelector(s);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const fmt = (n) => Math.round(n).toLocaleString('tr-TR');
  const LV = (id) => H.LEVELS.find((l) => l.id === id);
  let L = LV('malazgirt');
  const KEY = 'hamle.v4';

  // ---------- kampanya ----------
  // tarih şeridi kronolojik; kilitler zorluk sırasıyla (n) açılır; sw: zorluk kılıcı (1-5)
  const CAMP = [
    { id: 'gaugamela', t: 'Gaugamela', y: 'MÖ 331', n: 7, sw: 4, who: 'Büyük İskender ↔ III. Darius' },
    { id: 'cannae', t: 'Cannae', y: 'MÖ 216', n: 6, sw: 4, who: 'Hannibal ↔ Roma' },
    { id: 'malazgirt', t: 'Malazgirt', y: '1071', n: 1, sw: 1, who: 'Alp Arslan ↔ IV. Romanos' },
    { id: 'hattin', t: 'Hattin', y: '1187', n: 4, sw: 3, who: 'Selahaddin ↔ Haçlılar' },
    { id: 'ayncalut', t: 'Ayn Calut', y: '1260', n: 2, sw: 2, who: 'Kutuz ve Baybars ↔ Kitbuka' },
    { id: 'azincourt', t: 'Azincourt', y: '1415', n: 3, sw: 2, who: 'V. Henry ↔ Fransız şövalyeleri' },
    { id: 'mohac', t: 'Mohaç', y: '1526', n: 5, sw: 3, who: 'Kanuni ↔ II. Layoş' },
    { id: 'austerlitz', t: 'Austerlitz', y: '1805', n: 8, sw: 5, who: 'Napolyon ↔ Avusturya ve Rusya' }
  ];
  const PLAYABLE = ['malazgirt', 'ayncalut'];
  const RANKS = ['Er', 'Çavuş', 'Yüzbaşı', 'Binbaşı', 'Albay', 'General', 'Mareşal', 'Başkomutan'];
  const byN = (n) => CAMP.find((c) => c.n === n);

  // ---------- kayıt ----------
  function loadP() {
    let p = null;
    try { p = JSON.parse(localStorage.getItem(KEY)); } catch (e) { p = null; }
    if (!p) { // HAMLE 3 kaydından taşı
      try { const o = JSON.parse(localStorage.getItem('hamle.v3')); if (o) p = { sound: o.sound !== false, wins: o.won ? { malazgirt: 1 } : {}, stars: o.won ? { malazgirt: o.stars || 1 } : {}, tutDone: !!o.won, seenTrailer: false }; } catch (e) { /* yok */ }
    }
    return p || {};
  }
  const P = Object.assign({ sound: true, diff: 'kolay', wins: {}, stars: {}, best: {}, plays: {}, losses: {}, tutDone: false, seenTrailer: false, seenTip: false, last: 'malazgirt' }, loadP());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* gizli mod */ } };
  const rankN = () => Object.keys(P.wins).filter((k) => P.wins[k]).length;
  const unlocked = (c) => c.n === 1 || !!P.wins[byN(c.n - 1).id];

  const UI = H.UI = { P, get L() { return L; }, CAMP, RANKS };
  const st = UI.st = {
    mode: 'load', S: null, speed: 1, paused: false, slow: 1, sel: null, radial: null,
    cine: null, cineQ: [], acc: 0, logI: 0, warnI: 0, script: false, clashT: 0, chargeT: 0,
    fps: 0, fpsN: 0, fpsT: 0, frames: 0, introT: 0, result: null, realT: 0, tut: null, tempo: 1
  };
  const diffCfg = () => H.diffCfg(L, P.diff);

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
    tug: '<path d="M14 25 V3"/><path d="M14 6 C9 9 9 15 11 19 M14 6 C19 9 19 15 17 19 M14 6 V18" stroke-width="1.8"/>',
    sword: '<path d="M6 22 L19 9 L21 4 L16 6 L3 19" fill="currentColor" stroke-width="1"/><path d="M4 16 L10 22 M3 23 L6 20" stroke-width="2"/>',
    film: '<rect x="4" y="7" width="20" height="14" rx="2"/><path d="M12 11 L17 14 L12 17 Z" fill="currentColor"/>',
    chev: '<path d="M5 12 L14 7 L23 12 M5 18 L14 13 L23 18" stroke-width="2.6"/>',
    hcav: '<path d="M4 20 L9 13 L15 12 L19 7 L22 9 L20 14 L22 20"/><path d="M15 12 L13 4" opacity=".7"/>',
    lcav: '<path d="M4 20 L9 13 L15 12 L19 7 L22 9 L20 14 L22 20"/><path d="M10 4 C15 6 15 12 10 14" opacity=".75"/>',
    cmd: '<path d="M7 25 V3"/><path d="M7 4 H22 L18 8.5 L22 13 H7" fill="currentColor"/>'
  };
  const svg = (k, cls) => `<svg class="ic ${cls || ''}" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICON[k] || ICON.cmd}</svg>`;
  UI.svg = svg;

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
      <video id="film" playsinline muted preload="auto" disablepictureinpicture hidden></video>
      <div id="hud" hidden>
        <header id="top"></header>
        <div id="pausedTag" hidden>DURAKLATILDI · emir verebilirsin</div>
        <div id="chips"></div>
        <div id="deployBar" hidden></div>
      </div>
      <div id="tut" hidden><div class="tb2"><p></p><button data-a="skipTut">Rehberi atla</button></div><i class="ring"></i><i class="hand"></i></div>
      <div id="radial" hidden></div>
      <div id="cineText" aria-live="polite"></div>
      <div id="letter" hidden><i></i><i></i></div>
      <button id="skip" hidden>Geç ›</button>
      <button id="filmSnd" hidden aria-label="Ses"></button>
      <div id="rankUp" hidden></div>
      <div id="page"></div>
      <div id="sheet" hidden></div>
    </div>`;
    el = { app: $('#app'), cv: $('#cv'), pins: $('#pins'), hud: $('#hud'), top: $('#top'), chips: $('#chips'), deploy: $('#deployBar'),
      radial: $('#radial'), cine: $('#cineText'), letter: $('#letter'), skip: $('#skip'), page: $('#page'), sheet: $('#sheet'), paused: $('#pausedTag'),
      tut: $('#tut'), rank: $('#rankUp'), film: $('#film'), filmSnd: $('#filmSnd') };
    UI.el = el;
    AU.on = P.sound;
    document.addEventListener('pointerdown', () => AU.init(), { capture: true });
    showLoader();
    boot().catch((e) => { el.page.innerHTML = `<div class="loader"><h1>HAMLE</h1><p class="err">Yüklenemedi: ${e.message}<br>Sayfayı yenile.</p></div>`; console.error(e); });
  };

  function showLoader(sub) {
    el.page.hidden = false;
    el.page.innerHTML = `<div class="loader"><div class="logo"><span>HAMLE</span><small>${sub || 'TARİHİ DEĞİŞTİREN HAMLELER'}</small></div><div class="bar"><i id="ldb"></i></div><p id="ldt">Ordular toplanıyor…</p></div>`;
  }
  const prog = (k) => { const b = $('#ldb'); if (b) b.style.width = Math.round(10 + k * 85) + '%'; };

  async function boot() {
    if (!PLAYABLE.includes(P.last) || !(CAMP.find((c) => c.id === P.last) && unlocked(CAMP.find((c) => c.id === P.last)))) P.last = 'malazgirt';
    L = LV(P.last);
    W.init(el.cv, L);
    F.init(W.scene);
    // Malazgirt takımı her zaman (fragman da onu kullanır) + açılan bölümün takımı
    const caps = Object.assign(A.caps(null), { mon_inf: 380, mon_ban: 12 }, L.models ? A.caps(L.models) : {});
    await V.load('assets/m/', W.scene, caps, prog);
    $('#ldt') && ($('#ldt').textContent = 'Ova hazırlanıyor…');
    A.setModels(L.models);
    W.resize();
    window.addEventListener('resize', () => { W.resize(); placeRadial(); });
    bindInput();
    newSim(false);
    A.build(st.S);
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!st.frozen) try { frame(dt); } catch (e) { console.error(e); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    await new Promise((r) => setTimeout(r, 60));
    prog(1);
    if (!P.seenTrailer && !/notrailer/.test(location.hash)) trailer(true); else menu();
  }

  /** bölüme geç: modelleri yükle, dünyayı kur */
  async function useLevel(id) {
    const nl = LV(id);
    if (nl === L && W.level === L) return;
    if (nl.models) {
      const need = Object.values(Object.assign({}, nl.models[0], nl.models[1])).some((n) => !V.models[n]);
      if (need) { showLoader(nl.title.toLocaleUpperCase('tr') + ' · ' + nl.year); $('#ldt').textContent = 'Ordular toplanıyor…'; await V.load('assets/m/', W.scene, A.caps(nl.models), prog); }
    }
    L = nl; P.last = id; save();
    W.setLevel(L); A.setModels(L.models); F.clear();
    newSim(false); A.build(st.S);
  }

  // ---------- simülasyon ----------
  function newSim(script) {
    st.script = !!script;
    st.S = H.Sim.create(L, script ? { script: true, diff: P.diff } : { pos: {}, orders: {}, diff: P.diff });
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
    let simRate = 0, anim = 1, figDt = dt, ts = L.timeScale;
    if (m === 'battle' || m === 'result') {
      if (st.cine) { st.cine.t += dt; if (st.cine.t >= st.cine.dur) endCine(); }
      const slow = (st.cine ? st.cine.slow : 1) * (st.tut && st.tut.active && !TUT[st.tut.i].auto ? 0.15 : 1);
      if (st.paused && m === 'battle') { anim = 0; figDt = 0; }
      else { tempo(dt); simRate = L.timeScale * st.speed * slow * st.tempo; anim = clamp(st.speed * slow, 0.22, 1.5); }
      if (m === 'battle' && !st.paused) st.realT += dt * st.speed * (st.cine ? st.cine.slow : 1);
      ts = L.timeScale * st.speed * slow * (m === 'battle' ? st.tempo : 1);
    } else if (m === 'intro') simRate = L.timeScale;
    else if (m === 'trailer') { simRate = st.trail ? st.trail.rate : 0; ts = simRate; }
    if (simRate > 0 && S && !S.ended) {
      st.acc += dt * simRate;
      let n = 0;
      while (st.acc >= H.DT && n < 40 && !S.ended) { H.Sim.step(S); st.acc -= H.DT; n++; if (m === 'battle' || m === 'result') events(S); }
      if (m === 'intro' || m === 'trailer') S.fx.length = 0;
      if (S.ended && m === 'battle') onEnd(S);
    }
    if (S && S.fx.length) { if (m === 'battle' || m === 'result') shots(S); S.fx.length = 0; }
    V.uTime.value += dt * anim;
    A.update(figDt, { timeScale: ts, victory: st.result ? (st.result.win ? 0 : 1) : -1 });
    if (figDt > 0) dustAndClash(figDt * Math.min(1, anim));
    F.update(dt * anim);
    if (m === 'menu') menuCam(dt);
    if (m === 'intro') introCam(dt);
    if (m === 'trailer') trailerFrame(dt);
    if (m === 'result' && !st.cine && !W.camBusy()) W.cam.yaw += dt * 0.03;
    if (m === 'battle') director(dt);
    // örtü parıltısı (zor seviyede gizli yerler parlamaz)
    const glowOk = diffCfg().glow || (st.tut && st.tut.glow);
    const wantCov = !glowOk ? 0 : m === 'deploy' ? 0.9 : (st.covGlow > 0 || (st.tut && st.tut.active && st.tut.glow)) ? 1 : (st.sel && m === 'battle') ? 0.45 : 0;
    st.covGlow = Math.max(0, (st.covGlow || 0) - dt);
    W.coverU.value += (wantCov * (0.75 + 0.25 * Math.sin(performance.now() / 300)) - W.coverU.value) * Math.min(1, dt * 4);
    // video tam ekranı kaplarken altındaki 3D çizilmez (pil ve ısı); son yarım saniyede geçiş için yeniden çizilir
    const fv = el.film; if (!(st.film && !fv.paused && fv.currentTime > 0.2 && fv.duration - fv.currentTime > 0.6)) W.render(dt);
    if (m === 'battle' || m === 'deploy' || m === 'result') { drawPins(); if (st.hudT === undefined || (st.hudT += dt) > 0.25) { st.hudT = 0; topBar(); chips(); } }
    if (st.tut) tutFrame(dt);
    if (st.radial && st.radial.state !== 'ok') closeRadial();
  }

  // sakin anlarda zaman hızlanır; çatışma başlayınca normale döner
  function tempo(dt) {
    const S = st.S; let calm = true, dmin = 1e9;
    for (const u of S.units) {
      if (u.state !== 'ok') continue;
      if (u.engaged.length || (u._shotSim != null && S.t - u._shotSim < 2.5)) { calm = false; break; }
      if (u.side !== 0) continue;
      for (const e of S.units) if (e.side === 1 && e.state === 'ok' && !(e.hidden && !e.revealed)) dmin = Math.min(dmin, Math.hypot(e.x - u.x, e.y - u.y));
    }
    if (dmin < 330 || (st.tut && st.tut.active)) calm = false;
    const want = calm ? 2.1 : 1;
    st.tempo += (want - st.tempo) * Math.min(1, dt * (want > st.tempo ? 0.8 : 2.5));
  }
  // yönetmen kamera: oyuncu kamerayı 8 sn ellemezse aksiyonu yumuşakça izler
  function director(dt) {
    if (st.cine || W.camBusy() || st.paused || gest) return;
    if (performance.now() - (st.userCamT || 0) < (st.tut ? 2500 : 8000)) return;
    if (st.tut && st.tut.camHold) return;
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
    // kendi görünür birliklerin de kadraja girsin (yalnız aksiyona yakınlaşıp yedekleri düğmelerin arkasına itmesin)
    for (const u of S.units) if (u.side === 0 && u.state === 'ok' && !u.hidden) { const w = W.toWorld(u.x, u.y); sp = Math.max(sp, Math.hypot(w.x - cx, w.z - cz) * 0.8 + u.r * 0.3); }
    const dist = clamp(240 + sp * 1.3, 300, 760), k = Math.min(1, dt * 0.6);
    C.tx += (cx - C.tx) * k; C.tz += (cz + 40 - C.tz) * k; C.dist += (dist - C.dist) * k * 0.6; C.pitch += (((L.frame && L.frame.battle && L.frame.battle.dirPitch) || 0.56) - C.pitch) * k * 0.4;
    let dy = -C.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; C.yaw += dy * k * 0.2;
    keepOwnVisible(dt);
  }
  // kendi birliklerin alttaki düğmelerin arkasında kalmasın: kamera onları yumuşakça yukarı alır
  function keepOwnVisible(dt) {
    let maxY = -1e9;
    for (const U of A.units) {
      const u = U.u; if (u.side !== 0 || u.state !== 'ok' || U.alive <= 0) continue;
      const c = A.centerOf(U), dz = u.r * 0.3 * Math.cos(W.cam.yaw), dx = u.r * 0.3 * Math.sin(W.cam.yaw);
      const s = W.project(c.x + dx, c.y + 3, c.z + dz); // birliğin kameraya yakın (alt) kenarı
      if (s.vis && s.x > 0 && s.x < W.w && s.y < W.h + 160) maxY = Math.max(maxY, s.y);
    }
    const over = maxY - (W.h - 150);
    if (over > 0) { pan(0, -over * Math.min(1, dt * 14)); if (maxY > W.h - 40) W.cam.dist = Math.min(W.cam.maxD, W.cam.dist * (1 + dt * 0.6)); }
  }
  const userCam = () => { st.userCamT = performance.now(); };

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
    if (near > 25 && (st.mode === 'battle' || st.mode === 'trailer')) AU.hooves();
    st.clashT -= dt;
    if (st.clashT <= 0) {
      st.clashT = 0.18;
      const S = st.S; let any = false;
      for (const u of S.units) {
        if (u.side !== 0 || u.state !== 'ok' || !u.engaged.length) continue;
        const e = u.engaged[0];
        const U = A.unitOf(u), E = A.unitOf(e); if (!U || !E) continue;
        const a = A.centerOf(U), b = A.centerOf(E);
        const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
        const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, nx = -dz / d, nz = dx / d;
        for (let i = 0; i < 2; i++) { const o = (Math.random() - 0.5) * (u.r + e.r) * 0.8; F.clash(mx + nx * o, mz + nz * o, u.chargeT > 0 || e.chargeT > 0); }
        any = true;
      }
      if (any) AU.clash();
    }
    if (st.chargeT > 0) { st.chargeT -= dt; if (st.chargeT <= 0) AU.tempo(96); }
  }

  const UIT = () => L.ui || {};
  function events(S) {
    while (st.logI < S.log.length) {
      const e = S.log[st.logI++];
      const u = e.u ? S.units.find((v) => v.id === e.u && (e.side == null || e.side < 0 || v.side === e.side)) : null;
      const T = UIT();
      if (st.tut) tutEvent(e, u);
      switch (e.kind) {
        case 'script': say(e.text, ''); break;
        case 'engage': if (u && u.commander && u.side === 1 && T.foeCharge) say(T.foeCharge[0], T.foeCharge[1], 'red'); break;
        case 'feint': if (u && u.side === 0) say('Sahte kaçış!', `${L.foeShort} peşine düşerse düzeni bozulur.`); break;
        case 'rally': if (u && u.side === 0) say(`${u.short} geri döndü!`, 'Kovalayanlar şimdi açıkta.'); break;
        case 'ambush':
          if (u && u.side === 0) {
            if (!st.crescent) { st.crescent = true; const w = W.toWorld(500, clamp(u.y, 800, 1100)); const a = T.ambush || ['Pusu!', '']; cine({ tx: 0, tz: w.z - 40, dist: 1000, pitch: 1.0, yaw: 0 }, a[0], a[1], 2.4); AU.boom(); }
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
            const t = u.side === 1 ? (T.foeCmdFall || ['Komutan düştü!', '']) : (T.myCmdFall || ['Sancağın düştü!', '']);
            cine({ tx: w.x, tz: w.z, dist: 170, pitch: 0.42, yaw: W.cam.yaw }, t[0], t[1], u.side === 1 ? 2.4 : 2.2, u.side === 1 ? '' : 'red');
            AU.boom();
          } else say(u.side === 1 ? `${L.foeShort} ${u.short.toLocaleLowerCase('tr').replace(/kanat$/, 'kanadı')} dağıldı!` : `${u.short} dağıldı!`, '', u.side === 1 ? '' : 'red');
          break;
        case 'event':
          if (e.id === 'andronikos') {
            const a = S.units.find((v) => v.id === 'andronikos');
            const w = a ? W.toWorld(a.x, a.y) : { x: 0, z: -500 };
            cine({ tx: w.x, tz: w.z, dist: 260, pitch: 0.45, yaw: Math.PI * 0.85 }, 'Andronikos geri çekiliyor!', '"İmparator yenildi" söylentisi Bizans saflarına yayılıyor.', 2.6);
          } else if (e.id === 'vaislama') {
            const k = S.units.find((v) => v.id === 'kutuz' && v.side === 0);
            const w = k ? W.toWorld(k.x, k.y) : { x: 0, z: 300 };
            cine({ tx: w.x, tz: w.z, dist: 150, pitch: 0.35, yaw: W.cam.yaw + 0.4 }, '"Vâ İslâmâ!"', 'Kutuz miğferini fırlatıyor; Memlük safları toparlanıyor.', 2.4);
            AU.horn();
          } else if (e.id === 'trapWarned') say('Tuzak sezildi!', 'Pusu çok erken açıldı; Moğollar kovalamayı bıraktı.', 'red');
          else say(e.text, '');
          break;
      }
    }
    while (st.warnI < S.warn.length) {
      const w = S.warn[st.warnI++];
      if (w.open) { st.covGlow = 3.5; say('Açık alan!', diffCfg().glow ? 'Burada gizlenemezsin. Parlayan yerlere çek.' : 'Burada gizlenemezsin. Tepelerin ardını ara.', 'red'); }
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
  const showText = (cls, html) => { el.cine.className = 'show ' + cls; el.cine.innerHTML = html; };

  // ---------- ağır çekim sinematikleri ----------
  function cine(cam, title, sub, dur, cls) {
    if (st.cine) { st.cineQ.push([cam, title, sub, dur, cls]); return; }
    const C = W.cam;
    st.cine = { t: 0, dur: dur || 2.2, slow: 0.25, back: { tx: C.tx, tz: C.tz, dist: C.dist, yaw: C.yaw, pitch: C.pitch } };
    W.camTo(cam, 0.55, 'out');
    el.letter.hidden = false; requestAnimationFrame(() => el.letter.classList.add('on'));
    el.skip.hidden = false;
    closeRadial(); tutHide();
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
  UI.skipCine = () => {
    if (st.mode === 'intro') endIntro();
    else if (st.mode === 'trailer') endTrailer();
    else if (st.cine) { endCine(true); clearSay(); }
  };
  // ---------- önceden işlenmiş ara videolar (Blender Cycles, oyundaki aynı modellerle) ----------
  const FILMS = { malazgirt: 1, ayncalut: 1, fragman: 1 };
  function filmOn(name) {
    const v = el.film;
    if (!FILMS[name] || /nofilm/.test(location.hash)) return false;
    v.poster = 'assets/v/' + name + '.jpg';
    v.src = 'assets/v/' + name + '.mp4';
    v.muted = true; v.hidden = false; v.classList.remove('off'); st.film = name;
    v.onerror = () => filmOff();
    v.onended = () => { if (st.mode === 'intro') endIntro(); else if (st.mode === 'trailer') endTrailer(); };
    const p = v.play(); if (p && p.catch) p.catch(() => filmOff());
    filmSndBtn();
    return true;
  }
  function filmOff() {
    const v = el.film; if (!st.film) return;
    st.film = null; el.filmSnd.hidden = true;
    v.classList.add('off');
    setTimeout(() => { if (!st.film) { v.pause(); v.hidden = true; v.removeAttribute('src'); v.load(); } }, 500);
  }
  function filmSndBtn() {
    const b = el.filmSnd; b.hidden = false; b.innerHTML = svg(P.sound ? 'sound' : 'mute');
    b.onclick = (e) => { e.stopPropagation(); P.sound = !P.sound; save(); AU.init(); AU.setOn(P.sound); if (P.sound) AU.startDrums(st.mode === 'trailer' ? 84 : ((L.cine && L.cine.drums) || 64)); filmSndBtn(); };
  }
  /** video oynarken sinema zamanı videonun zamanıdır: kamera ve yazılar videoyla aynı anda biter */
  function filmTime(t, dt) { const v = el.film; return st.film && !v.paused && v.currentTime > 0 ? v.currentTime : t + dt; }
  function letterOn() { el.letter.hidden = false; requestAnimationFrame(() => el.letter.classList.add('on')); el.skip.hidden = false; }
  function letterOff() { el.letter.classList.remove('on'); setTimeout(() => { if (!st.cine && st.mode !== 'intro' && st.mode !== 'trailer') el.letter.hidden = true; }, 400); el.skip.hidden = true; }

  // ---------- menü: rütbe merdiveni + tarih şeridi ----------
  function menu() {
    st.mode = 'menu'; st.result = null; st.paused = false; st.tut = null; tutHide();
    el.hud.hidden = true; el.sheet.hidden = true; el.rank.hidden = true; closeRadial(); clearSay(); letterOff(); filmOff();
    el.pins.innerHTML = ''; pinEls.clear(); F.clear();
    AU.stopDrums();
    if (!st.S || st.S.t > 0 || st.script || st.S.L !== L) { newSim(false); A.build(st.S); }
    W.camSet({ tx: 0, tz: 420, dist: 200, yaw: 0.3, pitch: 0.13, fov: 44 });
    const rn = rankN();
    const ranks = RANKS.map((r, i) => `<div class="rk ${i < rn ? 'on' : ''} ${i === rn - 1 ? 'cur' : ''}"><i>${svg('chev')}</i><b>${r}</b></div>`).join('');
    const cards = CAMP.map((c) => {
      const lv = LV(c.id), made = PLAYABLE.includes(c.id) && !!lv, open = unlocked(c);
      const sw = [1, 2, 3, 4, 5].map((i) => `<i class="${i <= c.sw ? 'on' : ''}">${svg('sword')}</i>`).join('');
      const stars = made ? [1, 2, 3].map((i) => `<i class="${(P.stars[c.id] || 0) >= i ? 'on' : ''}">${svg('star')}</i>`).join('') : '';
      const prev = c.n > 1 ? byN(c.n - 1).t : '';
      let foot;
      if (made && open) foot = `<button class="play sm" data-play="${c.id}">${P.wins[c.id] ? 'Tekrar oyna' : 'Oyna'}</button>`;
      else foot = `<p class="need">${svg('lock')}<span>Açmak için: ${prev}</span></p>`;
      return `<div class="card ${made && open ? 'open' : 'shut'} ${made ? '' : 'soon'}" data-id="${c.id}">
        <small class="yr">${c.y}</small><i class="dot"></i>
        <div class="cb"><span class="no">${c.n}. bölüm</span><h3>${c.t}</h3><p class="who">${c.who}</p>
        <div class="sw" aria-label="Zorluk ${c.sw}/5">${sw}</div>${stars ? `<div class="stars">${stars}</div>` : ''}${foot}</div>
        ${made ? '' : '<span class="seal">Yakında</span>'}
      </div>`;
    }).join('');
    const cfgs = H.DIFF_ORDER.map((d) => `<button data-d="${d}" class="${P.diff === d ? 'on' : ''}">${H.DIFF_NAME[d]}</button>`).join('');
    el.page.innerHTML = `<div class="menu">
      <div class="mtop"><div class="brand2"><h1>HAMLE</h1><p>Tarihi değiştiren hamleler</p></div>
        <button class="snd" data-a="snd" aria-label="Ses">${svg(P.sound ? 'sound' : 'mute')}</button></div>
      <div class="ranks"><p class="rt">Rütbe: <b>${rn ? RANKS[rn - 1] : 'henüz yok'}</b>${rn < RANKS.length ? `<span> · sıradaki: ${RANKS[rn]}</span>` : ''}</p><div class="rl">${ranks}</div></div>
      <div class="tl"><div class="tlin">${cards}</div></div>
      <div class="mfoot">
        <div class="diff"><span>Zorluk</span><div class="seg">${cfgs}</div></div>
        <p class="dd">${diffDesc(P.diff)}</p>
        <div class="mrow"><button class="ghost tr" data-a="trailer">${svg('film')}<span>Fragmanı izle</span></button><span class="ver">Sürüm ${H.VERSION}</span></div>
      </div>
    </div>`;
    el.page.hidden = false;
    const q = (s) => el.page.querySelector(s);
    el.page.querySelectorAll('[data-play]').forEach((b) => { b.onclick = (ev) => { ev.stopPropagation(); AU.init(); AU.tick(); play(b.dataset.play); }; });
    el.page.querySelectorAll('.card.shut').forEach((c) => { c.onclick = () => { AU.tick(); const cc = CAMP.find((x) => x.id === c.dataset.id); const made = PLAYABLE.includes(cc.id); toast(made ? `Önce ${byN(cc.n - 1).t} savaşını kazan.` : `${cc.t} yakında geliyor. Açmak için: ${byN(cc.n - 1).t}`); }; });
    el.page.querySelectorAll('[data-d]').forEach((b) => { b.onclick = () => { P.diff = b.dataset.d; save(); AU.tick(); el.page.querySelectorAll('[data-d]').forEach((x) => x.classList.toggle('on', x === b)); q('.dd').textContent = diffDesc(P.diff); }; });
    q('[data-a=snd]').onclick = (ev) => { P.sound = !P.sound; save(); AU.init(); AU.setOn(P.sound); ev.currentTarget.innerHTML = svg(P.sound ? 'sound' : 'mute'); AU.tick(); };
    q('[data-a=trailer]').onclick = () => { AU.init(); AU.tick(); trailer(false); };
    // şeridi sıradaki oynanabilir bölüme kaydır
    const tl = q('.tl'), target = q(`.card[data-id="${nextLevel()}"]`) || q('.card.open');
    if (tl && target) tl.scrollLeft = target.offsetLeft - (tl.clientWidth - target.offsetWidth) / 2;
  }
  function nextLevel() { for (let n = 1; n <= 8; n++) { const c = byN(n); if (!P.wins[c.id]) return c.id; } return 'malazgirt'; }
  function diffDesc(d) { return { kolay: 'İlk kez oynayanlar için: ek ipucu, gizlenme yerleri parlar, düşman biraz zayıf.', normal: 'Tarihteki güçler. Gizlenme yerleri parlar, yazılı ipucu yok.', zor: 'İpucu yok, gizli yerler parlamaz; düşman pusuyu erken sezer, temkinli kovalar.' }[d]; }
  function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; el.app.appendChild(d); setTimeout(() => d.remove(), 2600); }
  function menuCam(dt) {
    const C = W.cam;
    C.yaw = 0.3 + Math.sin(st.menuT = (st.menuT || 0) + dt * 0.05) * 0.45;
    C.tx = Math.sin(C.yaw) * 40; C.tz = 400;
  }
  async function play(id) {
    await useLevel(id);
    intro();
  }
  UI.play = (id, diff) => { if (diff) { P.diff = diff; save(); } return play(id); };

  // ---------- 15 sn fragman (yalnız ilk açılışta; menüden tekrar izlenir) ----------
  const MS_CANNAE = { 0: { cmd: 'sel_cmd', lcav: 'sel_cav', hcav: 'sel_gul', cbn: 'sel_cbn', inf: 'mon_inf', ban: 'mon_ban' }, 1: { cmd: 'byz_cmd', lcav: 'byz_cav', hcav: 'byz_cav', cbn: 'byz_cbn', inf: 'byz_inf', ban: 'byz_ban' } };
  const MS_HATTIN = { 0: { cmd: 'sel_cmd', lcav: 'sel_cav', hcav: 'sel_gul', cbn: 'sel_cbn', inf: 'sel_cav', ban: 'sel_cbn' }, 1: { cmd: 'byz_cmd', lcav: 'byz_cav', hcav: 'byz_cav', cbn: 'byz_cbn', inf: 'mon_inf', ban: 'mon_ban' } };
  // her çekimin kendi ışığı: Malazgirt arazisi, kale yok
  const TLOOK = [
    { landmark: null, sun: [0.55, 0.62, 0.35], sunCol: '#ffe2b0', horizon: '#dccaa6' },
    { landmark: null, sun: [-0.4, 0.22, -0.85], sunCol: '#ff9a52', sunI: 2.5, horizon: '#a48468', hemiSky: '#c7a27e', hemiI: 0.95, exposure: 0.92 },
    { landmark: null, sun: [0.7, 0.2, -0.6], sunCol: '#ffe6c4', sunI: 2.7, horizon: '#ccd3d9', hemiSky: '#d2dde8', hemiGround: '#6a7048', exposure: 1.02, grassHue: 0.2,
      tones: { g1: [0.50, 0.53, 0.32], g2: [0.44, 0.49, 0.28], d: [0.52, 0.45, 0.32], r: [0.52, 0.50, 0.46] }, trees: 260 }
  ];
  const TLV = TLOOK.map((lk, i) => ({ id: 'trailer' + i, terrain: null, look: lk }));
  const MS_AUST = { 0: { cmd: 'byz_cmd', lcav: 'byz_cav', hcav: 'byz_cav', cbn: 'byz_cbn', inf: 'byz_inf', ban: 'byz_ban' }, 1: { cmd: 'mon_inf', lcav: 'mon_inf', hcav: 'mon_inf', cbn: 'mon_ban', inf: 'mon_inf', ban: 'mon_ban' } };
  const U_ = (id, type, men, x, y, ai, extra) => Object.assign({ id, type, name: id, short: id, men, x, y, ai }, extra || {});
  const SHOTS = [
    { // Cannae: çember kapanır
      t0: 0, dur: 5, ms: MS_CANNAE, rate: 1.1, y: 'MÖ 216', t: 'CANNAE', s: 'Hannibal\'in çemberi kapanıyor.',
      p: [U_('m', 'inf', 6000, 500, 930, 'yield'), U_('l', 'inf', 5000, 330, 820, 'charge'), U_('r', 'inf', 5000, 670, 820, 'charge'), U_('c1', 'hcav', 3000, 360, 610, 'charge'), U_('c2', 'hcav', 3000, 640, 610, 'charge')],
      e: [U_('a', 'hinf', 9000, 430, 760, 'advance'), U_('b', 'hinf', 9000, 570, 760, 'advance'), U_('d', 'hinf', 7000, 500, 690, 'advance')],
      cam: [{ t: 0, tx: 0, tz: 40, dist: 330, yaw: -0.5, pitch: 1.05, fov: 40 }, { t: 5, tx: 0, tz: 40, dist: 250, yaw: 0.35, pitch: 0.92, fov: 40 }]
    },
    { // Hattin: dumanlar arasında kuşatma
      t0: 5, dur: 5, ms: MS_HATTIN, rate: 0.9, y: '1187', t: 'HATTİN', s: 'Susuz ordu dumanların içinde kuşatıldı.', smoke: true,
      p: [0, 1, 2, 3, 4, 5].map((i) => { const a = i / 6 * Math.PI * 2 + 0.3; return U_('h' + i, 'lcav', 3000, 500 + Math.cos(a) * 380, 760 + Math.sin(a) * 240, 'skirmish'); }),
      e: [U_('k', 'hcav', 6000, 480, 740, 'hold'), U_('i', 'hinf', 8000, 540, 790, 'hold')],
      cam: [{ t: 0, tx: -40, tz: 120, dist: 190, yaw: -0.2, pitch: 0.16, fov: 38 }, { t: 5, tx: 30, tz: 90, dist: 150, yaw: 0.25, pitch: 0.2, fov: 38 }]
    },
    { // Austerlitz: tepeye hücum
      t0: 10, dur: 5, ms: MS_AUST, rate: 1.0, y: '1805', t: 'AUSTERLİTZ', s: 'Sis dağılınca Pratzen tepesine hücum.',
      p: [U_('f1', 'hinf', 6000, 820, 1080, 'charge'), U_('f2', 'hinf', 6000, 920, 1110, 'charge'), U_('f3', 'hinf', 5000, 1000, 1070, 'charge')],
      e: [U_('r1', 'inf', 5000, 880, 860, 'hold'), U_('r2', 'inf', 5000, 960, 850, 'hold')],
      cam: [{ t: 0, tx: 215, tz: 420, dist: 110, yaw: 0.15, pitch: 0.08, fov: 40 }, { t: 5, tx: 215, tz: 320, dist: 160, yaw: -0.1, pitch: 0.12, fov: 40 }]
    }
  ];
  function trailer(first) {
    st.mode = 'trailer'; st.trailFirst = first; st.trailT = 0; st.trailShot = -1;
    el.page.hidden = true; el.page.innerHTML = ''; el.hud.hidden = true; el.sheet.hidden = true; closeRadial(); clearSay();
    useLevelSync('malazgirt');
    letterOn(); AU.init(); AU.startDrums(84);
    filmOn('fragman');
  }
  UI.trailer = trailer;
  function useLevelSync(id) { // fragman Malazgirt arazisinde çekilir (modeller zaten yüklü)
    if (W.level !== LV(id)) W.setLevel(LV(id));
  }
  function trailerFrame(dt) {
    st.trailT = filmTime(st.trailT, dt);
    const t = st.trailT;
    let i = SHOTS.length; for (let k = 0; k < SHOTS.length; k++) if (t >= SHOTS[k].t0 && t < SHOTS[k].t0 + SHOTS[k].dur) i = k;
    if (i !== st.trailShot) {
      st.trailShot = i;
      if (i < SHOTS.length) {
        const sh = SHOTS[i];
        const Ls = { id: 'trailer' + i, terrain: LV('malazgirt').terrain, slots: [{ id: 's', x: 500, y: 1000 }], deployY: 0, lethal: 0.6, tmax: 999, timeScale: 1, player: sh.p.map((u) => Object.assign({}, u, { slot: 's' })), enemy: sh.e };
        const pos = {}, orders = {};
        for (const u of sh.p) { pos[u.id] = { x: u.x, y: u.y }; orders[u.id] = u.ai; }
        TLV[i].terrain = LV('malazgirt').terrain;
        W.setLevel(TLV[i]); A.setModels(sh.ms); F.clear();
        st.S = H.Sim.create(Ls, { pos, orders }); st.acc = 0;
        A.build(st.S);
        st.trail = { rate: sh.rate, sh };
        showText('title tr', `<b>${sh.t}</b><span>${sh.y}</span>`);
        setTimeout(() => { if (st.mode === 'trailer' && st.trailShot === i) showText('story tr', `<b>${sh.s}</b>`); }, 1500);
        if (i === 2) AU.tempo(132);
        if (sh.smoke) for (let n = 0; n < 60; n++) F.smoke((Math.random() - 0.5) * 300, -120 + Math.random() * 220, 2.6);
        AU.whistle(4);
      } else {
        st.trail = { rate: 0.25 };
        showText('title end', '<b>Sekiz savaş.<br>Sekiz dâhi.</b><span>Sıra sende.</span>');
        AU.horn();
      }
    }
    const sh = SHOTS[i];
    if (sh) {
      const lt = t - sh.t0, a = sh.cam[0], b = sh.cam[1];
      let k = clamp(lt / sh.dur, 0, 1); k = k * k * (3 - 2 * k);
      const C = W.cam; for (const key of ['tx', 'tz', 'dist', 'yaw', 'pitch', 'fov']) C[key] = a[key] + (b[key] - a[key]) * k; C.tw = null;
      // Hattin: kuru otlar yakıldı; duman ordunun önünden ve yanlarından yükselir
      if (sh.smoke && Math.random() < dt * 22) { const sx = (Math.random() - 0.5) * 260, sz = 20 + Math.random() * 90; F.smoke(sx, sz, 2.4); if (Math.random() < 0.5) F.smoke((Math.random() - 0.5) * 300, -60 - Math.random() * 120, 3); }
      if (st.S && st.S.fx.length) st.S.fx.length = 0;
      // Cannae ve Hattin'de ok yağmuru
      if (i < 2 && Math.random() < dt * 3) { const a2 = Math.random() * 6.28; F.volley(Math.cos(a2) * 120, 10 + Math.sin(a2) * 200, (Math.random() - 0.5) * 40, 10 + (Math.random() - 0.5) * 60, 22, 18, 26); AU.whistle(2); }
    } else if (t > 18.2) endTrailer();
  }
  function endTrailer() {
    if (st.mode !== 'trailer') return;
    P.seenTrailer = true; save();
    AU.stopDrums(); clearSay(); filmOff();
    st.mode = 'menu-wait'; st.trail = null;
    A.setModels(L.models); W.setLevel(L); F.clear();
    newSim(false); A.build(st.S);
    el.letter.classList.remove('on'); setTimeout(() => { el.letter.hidden = true; }, 400); el.skip.hidden = true;
    menu();
  }

  // ---------- 20 sn açılış sineması: ipucu görüntüyle, cevap asla yazıyla değil ----------
  function intro() {
    st.mode = 'intro'; st.introT = 0;
    el.page.hidden = true; el.page.innerHTML = ''; el.sheet.hidden = true; el.hud.hidden = true;
    newSim(false); A.build(st.S); F.clear();
    letterOn(); clearSay();
    const c = L.cine, D = L.difficulty || {}, cfg = diffCfg();
    AU.init(); AU.startDrums(c.drums || 64);
    filmOn(L.id);
    const T = (ms, f) => setTimeout(() => { if (st.mode === 'intro') f(); }, ms);
    T(500, () => showText('title', `<b>${c.title}</b><span>${c.sub}</span>`));
    T(4200, () => { el.cine.className = 'hide title'; });
    T(5000, () => showText('story', `<b>${D.story}</b>`));
    T(10600, () => { el.cine.className = 'hide story'; });
    if (cfg.easyLine && D.easyLine) {
      T(11600, () => { showText('story', `<b>${D.easyLine}</b>`); AU.horn(); });
      T(17400, () => { el.cine.className = 'hide story'; });
    } else T(12000, () => AU.horn());
  }
  function introCam(dt) {
    st.introT = filmTime(st.introT, dt);
    const t = st.introT, K = L.cine.keys;
    let i = 0; while (i < K.length - 2 && t > K[i + 1].t) i++;
    const a = K[i], b = K[i + 1];
    let k = clamp((t - a.t) / (b.t - a.t), 0, 1); k = k * k * (3 - 2 * k);
    const C = W.cam;
    for (const key of ['tx', 'tz', 'dist', 'yaw', 'pitch', 'fov']) C[key] = a[key] + (b[key] - a[key]) * k;
    C.tw = null;
    if (t >= 20) endIntro();
  }
  function endIntro() {
    if (st.mode !== 'intro') return;
    clearSay(); letterOff(); filmOff();
    // ilk oynayış: hazırlık ekranı yok, rehber savaşın içinde öğretir
    if (L.id === 'malazgirt' && !P.tutDone) { st.mode = 'deploy'; newSim(false); A.build(st.S); startBattle(false, true); }
    else deploy();
  }

  // ---------- hazırlık ----------
  function deploy(script) {
    letterOff(); el.letter.hidden = true;
    st.mode = 'deploy'; st.paused = false; st.speed = 1; st.crescent = false; st.cine = null; st.cineQ = []; st.tut = null; tutHide();
    newSim(!!script); A.build(st.S); F.clear();
    el.page.hidden = true; el.sheet.hidden = true; el.rank.hidden = true; el.hud.hidden = false; el.paused.hidden = true;
    AU.startDrums(72);
    W.camTo(frameCam('deploy'), 1.2);
    el.deploy.hidden = false;
    const hintOk = P.diff !== 'zor';
    el.deploy.innerHTML = `${hintOk ? `<button class="ghost" data-a="hint" aria-label="İpucu">${svg('hint')}</button>` : ''}<button class="ghost wide" data-a="cmd">Komutanın Hamlesi</button><button class="gold" data-a="go">Savaşı Başlat</button>`;
    el.deploy.querySelector('[data-a=go]').onclick = () => startBattle(false);
    el.deploy.querySelector('[data-a=cmd]').onclick = () => cmdMove();
    if (hintOk) el.deploy.querySelector('[data-a=hint]').onclick = () => { st.hintI = ((st.hintI == null ? -1 : st.hintI) + 1) % L.hints.length; say('İpucu', L.hints[st.hintI]); st.covGlow = 4; };
    topBar(true); chips(true);
    const glow = diffCfg().glow;
    setTimeout(() => { if (st.mode === 'deploy') say('Ordunu yerleştir', P.seenTip ? 'Birliğe dokun: emir. Sürükle: yer değiştir.' : `Birliğine dokun: emir ver. Sürükle: yerini değiştir.${glow ? ' Parlayan yerler gizlenme yeri.' : ''}`); P.seenTip = true; save(); }, 700);
  }
  /** başlangıç kadrajı: kendi ordun, görünen düşman ve bölümün önemli arazisi; üst çubuk ve alt düğmelerin dışında */
  function frameCam(kind) {
    const fr = (L.frame && L.frame[kind]) || {}, pts = [];
    const add = (x, z, r) => { for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) pts.push({ x: x + a, y: W.heightAt(x + a, z + b) + 4, z: z + b }); };
    for (const u of st.S.units) {
      if (u.state === 'gone' || (u.side === 1 && u.hidden && !u.revealed)) continue;
      if (u.side === 1 && fr.ownOnly) continue;
      const w = W.toWorld(u.x, u.y); add(w.x, w.z, u.r * 0.45);
    }
    for (const [x, y] of (L.frame && L.frame.extra) || []) { const w = W.toWorld(x, y); add(w.x, w.z, 0); }
    const deployK = kind === 'deploy';
    const c = W.fitCam(pts, { pitch: fr.pitch || (deployK ? 0.9 : 0.62), yaw: fr.yaw || 0, top: 74, bottom: deployK ? 196 : 122, fill: fr.fill || 0.94 });
    return Object.assign(c, { fov: 40 });
  }
  UI.frameCam = frameCam;
  function cmdMove() { closeRadial(); st.script = true; startBattle(true); }

  // ---------- savaş ----------
  function startBattle(script, tutorial) {
    closeRadial();
    if (script) { newSim(true); A.build(st.S); }
    st.mode = 'battle'; st.paused = false; st.speed = 1; st.cine = null; st.cineQ = []; st.crescent = false;
    el.deploy.hidden = true; el.sheet.hidden = true; el.hud.hidden = false; el.paused.hidden = true;
    P.plays[L.id] = (P.plays[L.id] || 0) + 1; save();
    AU.init(); AU.horn(); AU.startDrums(96);
    W.camTo(frameCam('battle'), 1.4);
    st.userCamT = performance.now() - 8000 + 6500; // açılış kadrajı ~6 sn kalsın, sonra yönetmen kamera devralır
    const T = UIT();
    if (tutorial) tutStart();
    else say(script ? 'Komutanın Hamlesi' : 'Savaş başladı!', script ? T.watch : T.start);
    topBar(true); chips(true);
  }
  UI.startBattle = startBattle;

  function onEnd(S) {
    const r = S.result;
    st.mode = 'result'; st.result = r; closeRadial(); st.paused = false; tutEnd(false);
    AU.stopDrums();
    const stars = r.win ? 1 + (r.loss * 100 <= L.lowLoss ? 1 : 0) + (r.tactic ? 1 : 0) : 0;
    r.stars = stars;
    let rankUp = null, unlock = null;
    if (!st.script) {
      if (r.win) {
        if (!P.wins[L.id]) {
          const before = rankN(); P.wins[L.id] = 1; rankUp = RANKS[before];
          const c = CAMP.find((x) => x.id === L.id), nx = byN(c.n + 1); if (nx) unlock = nx;
        }
        P.stars[L.id] = Math.max(P.stars[L.id] || 0, stars);
        if (P.best[L.id] == null || r.loss * 100 < P.best[L.id]) P.best[L.id] = Math.round(r.loss * 100);
      } else P.losses[L.id] = (P.losses[L.id] || 0) + 1;
      save();
    }
    r.rankUp = rankUp; r.unlock = unlock;
    setTimeout(() => {
      if (r.win) AU.victory(); else AU.defeat();
      showText('big ' + (r.win ? '' : 'red'), `<b>${r.win ? 'ZAFER' : 'YENİLGİ'}</b><span>${reasonText(r)}</span>`);
      setTimeout(() => { el.cine.className = 'hide big'; if (rankUp) ceremony(rankUp, () => resultSheet(r)); else resultSheet(r); }, 2300);
    }, 300);
    W.camTo({ dist: Math.max(260, W.cam.dist * 0.8), pitch: 0.45 }, 2.5);
  }
  // rütbe töreni: nişan iner, davul hızlanır, boru çalar
  function ceremony(rank, then) {
    const n = RANKS.indexOf(rank) + 1;
    el.rank.innerHTML = `<div class="rkbox"><small>RÜTBE ATLADIN</small><div class="ins">${Array.from({ length: Math.min(n, 4) }, () => svg('chev')).join('')}</div><h2>${rank}</h2><p>${n}. basamak · ${RANKS.length} basamaklı merdiven</p></div>`;
    el.rank.hidden = false; el.rank.classList.remove('on'); void el.rank.offsetWidth; el.rank.classList.add('on');
    AU.startDrums(170); setTimeout(() => { AU.stopDrums(); AU.horn(); }, 1400);
    let done = false;
    const fin = () => { if (done) return; done = true; el.rank.hidden = true; then(); };
    el.rank.onclick = fin;
    setTimeout(fin, 3600);
  }
  function reasonText(r) {
    const T = UIT();
    if (r.win) return (T.win || {})[r.reason] || 'Meydan senin.';
    return (T.lose || {})[r.reason] || '';
  }
  function resultSheet(r) {
    if (st.mode !== 'result') return;
    el.hud.hidden = true;
    const cfg = diffCfg(), D = L.difficulty || {};
    const stars = [1, 2, 3].map((i) => `<i class="${r.stars >= i ? 'on' : ''}">${svg('star')}</i>`).join('');
    let tip = '', tipCls = 'tip';
    if (r.win) tip = r.tactic ? L.tacticText : (UIT().noTactic || '');
    else if (cfg.lossHint && D.lossHint && (P.losses[L.id] || 0) <= 2) { tip = D.lossHint; tipCls = 'tip key'; }
    else if (P.diff !== 'zor') tip = L.hints[(P.plays[L.id] || 0) % L.hints.length];
    const unl = r.unlock ? `<p class="unl">${PLAYABLE.includes(r.unlock.id) ? `Yeni bölüm açıldı: <b>${r.unlock.t}</b>` : `Sıradaki bölüm: <b>${r.unlock.t}</b> (yakında)`}</p>` : '';
    el.sheet.innerHTML = `<div class="res ${r.win ? 'win' : 'lose'}">
      <div class="stars">${stars}</div>
      <h2>${r.win ? 'Zafer' : 'Yenilgi'}${st.script ? ' · Komutanın Hamlesi' : ''}</h2>
      <p class="why">${reasonText(r)} <span class="dl">${H.DIFF_NAME[P.diff]}</span></p>
      ${unl}
      <div class="cmp"><div><small>Senin kaybın</small><b>%${Math.round(r.loss * 100)}</b></div><div><small>${L.foeShort} kaybı</small><b>%${Math.round(r.eloss * 100)}</b></div><div><small>Süre</small><b>${clock(st.realT)}</b></div></div>
      ${tip ? `<p class="${tipCls}">${tipCls.includes('key') ? '<b>İpucu: </b>' : ''}${tip}</p>` : ''}
      <div class="row"><button class="gold" data-a="again">Tekrar oyna</button><button class="ghost" data-a="hist">Gerçekte ne oldu?</button></div>
      <div class="row">${r.unlock && PLAYABLE.includes(r.unlock.id) ? `<button class="gold" data-a="next">${r.unlock.t} ›</button>` : '<button class="ghost" data-a="cmd">Komutanın Hamlesi</button>'}<button class="ghost" data-a="menu">Menü</button></div>
    </div>`;
    el.sheet.hidden = false;
    const q = (k) => el.sheet.querySelector(`[data-a=${k}]`);
    q('again').onclick = () => { AU.tick(); deploy(); };
    if (q('cmd')) q('cmd').onclick = () => { AU.tick(); deploy(); cmdMove(); };
    if (q('next')) q('next').onclick = () => { AU.tick(); el.sheet.hidden = true; play(r.unlock.id); };
    q('hist').onclick = () => { AU.tick(); historySheet(); };
    q('menu').onclick = () => { AU.tick(); menu(); };
  }
  function historySheet() {
    const h = L.history;
    el.sheet.innerHTML = `<div class="res hist">
      <small class="eyebrow">GERÇEKTE NE OLDU · ${L.date}</small>
      <h2>${h.title || L.title}</h2>
      <div class="scroll"><p>${h.text}</p><p class="muted">${h.simplified}</p></div>
      <div class="row"><button class="gold" data-a="again">Tekrar oyna</button><button class="ghost" data-a="menu">Menü</button></div>
    </div>`;
    el.sheet.hidden = false;
    el.sheet.querySelector('[data-a=again]').onclick = () => { AU.tick(); deploy(); };
    el.sheet.querySelector('[data-a=menu]').onclick = () => { AU.tick(); menu(); };
  }

  // ---------- üst çubuk ----------
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function topBar(force) {
    const S = st.S; if (!S) return;
    const p = H.Sim.strength(S, 0), e = H.Sim.strength(S, 1);
    const pk = p / S.men0[0], ek = e / S.men0[1];
    if (force || !el.top.firstChild || el.top.dataset.mode !== st.mode || el.top.dataset.lv !== L.id) {
      el.top.dataset.mode = st.mode; el.top.dataset.lv = L.id;
      const deploy = st.mode === 'deploy';
      const em = L.emblem || ['crescent', 'cross'];
      el.top.innerHTML = `
        <button class="tb" data-a="pause" aria-label="Duraklat" ${deploy ? 'disabled' : ''}>${svg(st.paused ? 'play' : 'pause')}</button>
        <div class="side me">${svg(em[0], 'em')}<div><p><b>${L.youShort}</b></p><div class="hb"><i id="hb0"></i></div><small id="tp0"></small></div></div>
        <div class="clk" id="clk">${deploy ? 'Hazırlık' : ''}</div>
        <div class="side foe"><div><p><b>${L.foeShort}</b></p><div class="hb"><i id="hb1"></i></div><small id="tp1"></small></div>${svg(em[1], 'em')}</div>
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
    if (st.tut) tutSignal(st.paused ? 'pause' : 'resume');
  }
  UI.togglePause = togglePause;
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
    if (force || el.chips.childElementCount !== us.length || el.chips.dataset.lv !== L.id) {
      el.chips.dataset.lv = L.id;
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

  // ---------- birlik işaretleri ----------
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
      items.push({ u, p, s, sel, showLabel: sel || zoomed, pr: sel ? 0 : u.side === 0 ? 1 : 2 });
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
    if (st.tut) tutSignal('select', u);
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
  function closeRadial() { st.radial = null; if (el.radial) el.radial.hidden = true; el.app && el.app.classList.remove('radOpen'); if (!sayBusy && sayQ.length) nextSay(); }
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
      if (k === 'ambush' && !H.inCover(L, u.x, u.y)) { st.covGlow = 4; say('Açık alan!', 'Burada gizlenemezsin. Birliği tepelerin ardına sürükle.', 'red'); }
      else say(ORD.find((x) => x.k === k) ? ORD.find((x) => x.k === k).name : 'Emir', orderDesc(u, k));
    } else if (st.mode === 'battle') {
      H.Sim.issue(S, [u.id], o);
      st.ordersGiven++;
      const dl = H.msgDelay(S, u);
      const cmd = S.units.find((v) => v.side === 0 && v.commander);
      if (cmd && cmd !== u && dl > 0.35) A.messenger(A.unitOf(cmd), U, dl / (L.timeScale * st.speed));
      if (k === 'ambush' && !H.inCover(L, u.x, u.y)) st.covGlow = 4;
      else if (!(st.tut && st.tut.active)) say((ORD.find((x) => x.k === k) || { name: k === 'move' ? (o.hide ? 'Gizlenmeye gidiyor' : 'Yola çıktı') : k === 'attack' ? 'Saldır!' : 'Emir' }).name, dl > 0.6 ? 'Ulak emri götürüyor…' : '');
      if (st.tut) tutSignal('order', u, o);
    }
    closeRadial();
  }
  function orderDesc(u, k) {
    return { charge: 'Savaş başlayınca en yakın düşmana atılır.', hold: 'Yerinde kalır, zor dağılır.', retreat: 'Düzenli biçimde geri çekilir.', feint: 'İleri atılır, sonra kaçar gibi döner.', ambush: 'Tepenin ardında gizlenir, düşman yaklaşınca baskın verir.', skirmish: 'Mesafeyi korur, ok yağdırır, vur-kaç yapar.' }[k] || '';
  }
  UI.order = (id, k, extra) => { const u = st.S.units.find((v) => v.side === 0 && v.id === id); if (u) order(u, k, extra); };
  UI.select = (id) => { const u = st.S.units.find((v) => v.side === 0 && v.id === id); select(u, true); };

  // ---------- savaş içi rehber (yalnız ilk oynayış, Malazgirt) ----------
  // Her adımda oyun yavaşlar, tek parlayan hedef ve tek cümle çıkar; oyuncu yapınca hemen devam eder.
  const near = (S, id, r) => { const u = H.U(S, id); return u && S.units.some((e) => e.side === 1 && e.state === 'ok' && Math.hypot(e.x - u.x, e.y - u.y) < r); };
  const TUT = [
    { text: 'Sol kanadındaki atlı okçulara dokun.', at: () => ({ unit: 'sol' }), radial: null, ok: (ev) => ev.k === 'select' && ev.u.id === 'sol' || (ev.k === 'order' && ev.u.id === 'sol') },
    { text: 'Parmağını basılı tut ve onları sol tepenin ardına sürükle.', at: () => ({ drag: ['sol', 110, 900], glow: true }), ok: (ev) => ev.k === 'order' && ev.u.id === 'sol' && ev.o.type === 'move' && ev.o.hide, bad: (ev) => ev.k === 'order' && ev.u.id === 'sol' && ev.o.type === 'move' && !ev.o.hide && 'Parlayan tepeye kadar sürükle; orada gizlenirler.' },
    { text: 'Şimdi sağ kanadı sağ tepenin ardına sürükle.', at: () => ({ drag: ['sag', 890, 900], glow: true }), ok: (ev) => ev.k === 'order' && ev.u.id === 'sag' && ev.o.type === 'move' && ev.o.hide, bad: (ev) => ev.k === 'order' && ev.u.id === 'sag' && ev.o.type === 'move' && !ev.o.hide && 'Parlayan tepeye kadar sürükle; orada gizlenirler.' },
    { text: 'Duraklat ve düşünmeden önce haritaya bak.', at: () => ({ el: '#top [data-a=pause]' }), ok: (ev) => ev.k === 'pause' },
    { text: 'Duraklatınca da emir verebilirsin. Devam etmek için ▶ düğmesine bas.', at: () => ({ el: '#top [data-a=pause]' }), ok: (ev) => ev.k === 'resume', camHold: true },
    { wait: (S) => S.t > 7, text: 'Bizans yaklaşırken: tek parmakla haritayı kaydır, iki parmakla yakınlaştır ve çevir.', at: () => ({}), auto: 6 },
    { wait: (S) => H.E(S, 'romanos').y > 420 || S.t > 22, text: 'Bizans yaklaşıyor. Alp Arslan\'a dokun ve "Okla Taciz"i seç.', at: () => ({ unit: 'alparslan', radial: 'skirmish' }), ok: (ev) => ev.k === 'order' && ev.u.id === 'alparslan' && ev.o.type === 'skirmish', mark: 'skir' },
    { wait: (S, t) => S.t > t.skir + 10 && (near(S, 'alparslan', 380) || S.t > t.skir + 16), text: 'Şimdi "Sahte Kaçış"! Alp Arslan kaçar gibi dönsün, Bizans peşine düşsün.', at: () => ({ unit: 'alparslan', radial: 'feint' }), ok: (ev) => ev.k === 'order' && ev.u.id === 'alparslan' && ev.o.type === 'feint', mark: 'feint' },
    { wait: (S, t) => (S.marks.ambush || 0) >= 1 && S.t > t.feint + 6 && !st.cine, text: 'Hilal kapandı! Gulamlarına dokun ve "Hücum" de.', at: () => ({ unit: 'gulam', radial: 'charge' }), ok: (ev) => ev.k === 'order' && ev.u.id === 'gulam' && (ev.o.type === 'charge' || ev.o.type === 'attack') },
    { text: 'Harika! Artık ordu senin. Kazanınca rütben yükselir.', at: () => ({}), auto: 3.2 }
  ];
  function tutStart() {
    st.tut = { i: -1, active: false, gap: 0.8, marks: {}, t: 0 };
    el.tut.querySelector('[data-a=skipTut]').onclick = (ev) => { ev.stopPropagation(); AU.tick(); tutEnd(true); say('Rehber kapandı', 'Menüden yeni bir oyunda istediğin zaman öğrenebilirsin.'); };
    say('Savaş başladı!', 'Sana adım adım göstereceğim.');
  }
  function tutNext() {
    const t = st.tut; t.i++; t.active = false; t.wait = true;
    if (t.i >= TUT.length) { tutEnd(true); return; }
  }
  function tutShow() {
    const t = st.tut, s = TUT[t.i];
    t.active = true; t.wait = false; t.t = 0; t.glow = !!(s.at().glow); t.camHold = !!s.camHold;
    clearSay();
    el.tut.hidden = false; el.tut.querySelector('p').textContent = s.text;
    el.tut.classList.remove('on'); void el.tut.offsetWidth; el.tut.classList.add('on');
    AU.tick();
    if (s.at().drag) { const [id, x, y] = s.at().drag; const u = H.U(st.S, id); if (u) { const a = W.toWorld((u.x + x) / 2, (u.y + y) / 2); W.camTo({ tx: a.x, tz: a.z + 60, dist: 520, pitch: 0.78, yaw: 0 }, 0.7); userCam(); } }
    if (s.at().unit && !s.at().radial) { const u = H.U(st.S, s.at().unit); if (u) { const a = W.toWorld(u.x, u.y); W.camTo({ tx: a.x, tz: a.z + 80, dist: 480, pitch: 0.7, yaw: 0 }, 0.6); userCam(); } }
  }
  function tutHide() { if (el.tut) { el.tut.hidden = true; el.tut.classList.remove('on'); } }
  function tutEnd(done) { if (!st.tut) return; st.tut = null; tutHide(); if (done) { P.tutDone = true; save(); } }
  UI.tutEnd = () => tutEnd(true);
  function tutSignal(k, u, o) {
    const t = st.tut; if (!t || !t.active) return;
    const s = TUT[t.i], ev = { k, u, o };
    if (s.ok && s.ok(ev)) { if (s.mark) t.marks[s.mark] = st.S.t; if (t.i === 0) setTimeout(closeRadial, 350); tutHide(); t.active = false; tutNext(); t.gap = 0.9; return; }
    const b = s.bad && s.bad(ev); if (b) { say('Biraz daha', b, 'red'); }
  }
  function tutEvent(e) { /* sim olayları rehberi ilerletmez; bekleme koşulları tutFrame'de */ }
  function tutFrame(dt) {
    const t = st.tut; if (!t) return;
    if (st.mode !== 'battle') { tutHide(); return; }
    if (t.i < 0) { t.gap -= dt; if (t.gap <= 0) { t.i = 0; tutShow(); } return; }
    const s = TUT[t.i];
    if (!t.active) {
      if (t.gap > 0) { t.gap -= dt; return; }
      if (st.cine) return;
      if (!s.wait || s.wait(st.S, t.marks)) tutShow();
      return;
    }
    t.t += dt;
    if (s.auto && t.t > s.auto) { tutHide(); t.active = false; tutNext(); return; }
    // hedef: parlayan halka (birlik, düğme ya da tepe) ve sürükleme eli
    const at = s.at(); const ring = el.tut.querySelector('.ring'), hand = el.tut.querySelector('.hand');
    let pt = null, h2 = null;
    if (at.radial && st.radial) { const b = el.radial.querySelector(`.ro[data-o=${at.radial}]`); if (b) { const r = b.getBoundingClientRect(); pt = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; } }
    else if (at.unit) { const b = $(`.chip[data-u=${at.unit}] .ring`); if (b) { const r = b.getBoundingClientRect(); pt = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; } }
    else if (at.el) { const b = $(at.el); if (b) { const r = b.getBoundingClientRect(); pt = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; } }
    else if (at.drag) { pt = UI.screenOf(at.drag[0], 0); h2 = UI.screenAt(at.drag[1], at.drag[2]); }
    if (pt && (pt.vis === undefined || pt.vis)) { ring.style.display = ''; ring.style.transform = `translate(${pt.x}px,${pt.y}px)`; } else ring.style.display = 'none';
    if (pt && h2) {
      const k = (t.t % 2.2) / 1.6, kk = clamp(k, 0, 1), e = kk * kk * (3 - 2 * kk);
      hand.style.display = ''; hand.style.opacity = k > 1 ? 0 : 1;
      hand.style.transform = `translate(${pt.x + (h2.x - pt.x) * e}px,${pt.y + (h2.y - pt.y) * e}px)`;
    } else hand.style.display = 'none';
  }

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
      if (st.mode === 'intro' || st.mode === 'trailer') { UI.skipCine(); return; }
      if (st.cine) { UI.skipCine(); return; }
      W.cam.vx = W.cam.vz = 0; // dokununca süzülme durur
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
      if (gest.kind === 'pan') { const C = W.cam; if (performance.now() - (pan.t || 0) < 60) { const sp = Math.hypot(C.pvx, C.pvz), mx = 2400; const kk = sp > mx ? mx / sp : 1; C.vx = C.pvx * kk; C.vz = C.pvz * kk; } C.pvx = C.pvz = 0; }
      if (gest.kind === 'tap') tap(p.x, p.y, gest);
      else if (gest.kind === 'path') endPath(gest);
      gest = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); if (gest && gest.kind === 'path') F.path(null); gest = null; });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); W.cam.tw = null; userCam(); const C = W.cam; C.zd = clamp((C.zd == null ? C.dist : C.zd) * Math.exp(e.deltaY * 0.0012), C.minD, C.maxD); }, { passive: false });
    el.skip.onclick = (e) => { e.stopPropagation(); UI.skipCine(); };
    el.radial.addEventListener('pointerdown', (e) => { if (e.target === el.radial) { closeRadial(); } });
    window.addEventListener('keydown', (e) => { if (e.key === ' ') togglePause(); if (e.key === 'Escape') { closeRadial(); UI.skipCine(); } });
  }
  function pan(dx, dy) {
    const C = W.cam; C.tw = null;
    const k = (2 * C.dist * Math.tan((W.fovEff() * Math.PI / 180) / 2)) / W.h;
    const kv = k / Math.max(0.35, Math.sin(C.pitch));
    const rx = Math.cos(C.yaw), rz = -Math.sin(C.yaw), fx = -Math.sin(C.yaw), fz = -Math.cos(C.yaw);
    const mx = -rx * dx * k + fx * dy * kv, mz = -rz * dx * k + fz * dy * kv;
    C.tx += mx; C.tz += mz; C.zd = null;
    // son hareketlerden hız tahmini (atalet için)
    const now = performance.now(), dtp = Math.max(8, now - (pan.t || 0)) / 1000; pan.t = now;
    const a = dtp > 0.1 ? 1 : 0.35; C.pvx = (C.pvx || 0) * (1 - a) + (mx / dtp) * a; C.pvz = (C.pvz || 0) * (1 - a) + (mz / dtp) * a; C.vx = C.vz = 0;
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
    if (st.sel && st.radial && st.sel.state === 'ok') {
      const gr = W.groundAt(px, py);
      if (gr) {
        if (st.mode === 'deploy') { moveDeploy(st.sel, gr); }
        else { const s = W.toSim(gr.x, gr.z); order(st.sel, 'move', { pts: [[s.x, s.y]], hide: H.inCover(L, s.x, s.y) }); F.targetRing(gr.x, gr.z, '#ffd36b'); }
        return;
      }
    }
    closeRadial(); st.sel = null; for (const U of A.units) U.sel = false;
  }
  function moveDeploy(u, gr) {
    const q = clampDeploy(gr), s = W.toSim(q.x, q.z);
    u.x = s.x; u.y = s.y; u.hx = s.x; u.hy = s.y;
    if (u.order) H.applyOrder(st.S, u, u.order, true);
    // tepenin ardına bırakılan birlik kendiliğinden gizlenir
    else if (H.inCover(L, s.x, s.y)) H.applyOrder(st.S, u, { type: 'ambush' }, true);
    F.targetRing(q.x, q.z, '#7ef0ff'); AU.place();
    closeRadial();
    if (u.order && u.order.type === 'ambush') { if (u.hidden) say('Gizlendi', `${u.short} tepenin ardında bekliyor.`); else { st.covGlow = 4; say('Açık alan!', 'Burada gizlenemezsin.', 'red'); } }
  }
  function endPath(g) {
    const u = g.u; F.path(null);
    if (!u || g.pts.length < 1) return;
    const last = g.pts[g.pts.length - 1];
    if (st.mode === 'deploy') { moveDeploy(u, last); return; }
    const pts = [];
    const step = Math.max(1, Math.floor(g.pts.length / 8));
    for (let i = step; i < g.pts.length; i += step) pts.push(g.pts[i]);
    if (pts[pts.length - 1] !== last) pts.push(last);
    const sp = pts.map((p) => { const s = W.toSim(p.x, p.z); return [s.x, s.y]; });
    const end = sp[sp.length - 1];
    order(u, 'move', { pts: sp, hide: H.inCover(L, end[0], end[1]) });
    F.targetRing(last.x, last.z, '#ffd36b');
  }

  // test kancaları
  UI.screenOf = (id, side) => { const u = st.S.units.find((v) => v.id === id && v.side === (side || 0)); const U = u && A.unitOf(u); if (!U) return null; const c = A.centerOf(U); return W.project(c.x, c.y + 3, c.z); };
  UI.screenAt = (x, y) => { const w = W.toWorld(x, y); return W.project(w.x, W.heightAt(w.x, w.z), w.z); };
  UI.sim = () => st.S;
  UI.state = () => ({ mode: st.mode, level: L.id, t: st.S ? st.S.t : 0, real: st.realT, fps: st.fps, frames: st.frames, ended: st.S && st.S.ended, result: st.result, cine: !!st.cine, tut: st.tut ? { i: st.tut.i, active: st.tut.active } : null, rank: rankN(), diff: P.diff });
  UI.menu = () => menu();
  UI.intro = () => intro();
  UI.deploy = (script) => deploy(script);
  UI.useLevel = useLevel;
  // kayıt kancaları (Blender ara videoları için): döngüyü dondur, kare kare ilerlet
  UI.freeze = (on) => { st.frozen = !!on; };
  UI.stepFrame = (dt) => frame(dt);
})(globalThis.Hamle = globalThis.Hamle || {});
