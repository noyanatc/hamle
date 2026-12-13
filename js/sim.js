/* HAMLE — sim: deterministik savaş simülasyonu (sabit adım, rastgelelik yok) */
(function (H) {
  'use strict';
  const W = 1000, HGT = 1500, DT = 1 / 30, TMAX = 60;
  H.W = W; H.HGT = HGT; H.DT = DT; H.TMAX = TMAX;

  const TYPES = H.TYPES = {
    inf:  { label: 'Piyade',       speed: 34, melee: 1.0,  def: 1.0,  morale: 62, r: 44, range: 0,   shoot: 0,    charge: 1.0, turn: 1.6, armour: 1.0, sym: 'inf' },
    hinf: { label: 'Ağır piyade',  speed: 30, melee: 1.25, def: 1.35, morale: 74, r: 46, range: 0,   shoot: 0,    charge: 1.0, turn: 1.3, armour: 0.75, sym: 'hinf' },
    jan:  { label: 'Yeniçeri',     speed: 28, melee: 1.1,  def: 1.15, morale: 78, r: 42, range: 160, shoot: 0.6,  charge: 1.0, turn: 1.6, armour: 1.0, sym: 'jan' },
    arch: { label: 'Okçu',         speed: 30, melee: 0.5,  def: 0.65, morale: 54, r: 40, range: 250, shoot: 0.62, charge: 1.0, turn: 2.0, armour: 1.1, sym: 'arch' },
    hcav: { label: 'Ağır süvari',  speed: 80, melee: 1.3,  def: 1.1,  morale: 72, r: 40, range: 0,   shoot: 0,    charge: 2.4, turn: 2.4, armour: 0.7, sym: 'hcav' },
    lcav: { label: 'Hafif süvari', speed: 86, melee: 0.75, def: 0.75, morale: 60, r: 38, range: 190, shoot: 0.34, charge: 1.4, turn: 3.0, armour: 1.0, sym: 'lcav' },
    art:  { label: 'Topçu',        speed: 8,  melee: 0.2,  def: 0.5,  morale: 58, r: 32, range: 440, shoot: 1.05, charge: 1.0, turn: 0.8, armour: 1.0, sym: 'art' }
  };
  const isCav = (u) => u.type === 'hcav' || u.type === 'lcav';
  const isHeavy = (u) => u.type === 'hinf' || u.type === 'hcav';

  // Emir kartları (davranış = id)
  H.CARDS = {
    feint:     { name: 'Sahte Geri Çekil', desc: 'İleri atılır, sonra kaçıyormuş gibi geri döner. Peşine düşen düşman dağılır; birlik toparlanıp geri saldırır.', types: null },
    ambush:    { name: 'Pusu', desc: 'Gizli bekler, düşman yaklaşınca baskın verir. Yalnızca gizli noktalarda (orman, tepe ardı) işe yarar.', types: null },
    yield:     { name: 'Merkezi İncelt', desc: 'Hat genişler ve incelir. Baskı gelince dağılmadan, adım adım geri esner.', types: ['inf', 'hinf', 'jan'] },
    cutwater:  { name: 'Suyu Kes', desc: 'Hızla su kaynağını tutar. Düşman susuz kalır, her saniye yıpranır.', types: ['lcav', 'hcav'] },
    stakes:    { name: 'Kazık Çak', desc: 'Önüne sivri kazıklar dikilir. Üstüne gelen süvari saplanır, hücumu kırılır.', types: ['arch'] },
    flank:     { name: 'Kanattan Dolan', desc: 'Geniş bir yay çizip düşmanın arkasına dolanır, oradan vurur.', types: null },
    oblique:   { name: 'Eğik İlerle', desc: 'Dümdüz değil, çaprazdan kanada doğru kayarak ilerler. Düşman hattı peşinden uzanır.', types: null },
    bait:      { name: 'Yem Bırak', desc: 'Zayıf görünür ve inatla tutunur. Düşman ona doğru yönelir.', types: null },
    wedge:     { name: 'Kama Hücumu', desc: 'Bekler; düşman hattında bir boşluk açılınca içinden geçip komutanı hedef alır.', types: ['hcav', 'hinf', 'inf'] },
    pincer:    { name: 'Kıskaç', desc: 'Yerinde bekler; düşman yanından içeri dalınca dönüp yandan kapatır.', types: ['inf', 'hinf', 'jan'] },
    charge:    { name: 'Hücum Et', desc: 'Hiç beklemeden en yakın düşmana tüm gücüyle saldırır.', types: null },
    holdline:  { name: 'Hattı Tut', desc: 'Yerinden kıpırdamaz, zor dağılır. Düşman yorulunca ileri atılır.', types: null },
    fire:      { name: 'Çalıları Tutuştur', desc: 'Rüzgârın estiği yöndeki kuru çalıları ateşe verir. Duman düşmanı boğar.', types: null },
    wagonfort: { name: 'Zincirli Toplar', desc: 'Toplar zincirli arabaların ardına dizilir. Üstüne gelen birlik ağır ateş yer.', types: ['art'] },
    seize:     { name: 'Tepeyi Al', desc: 'Bekler; tepe boşalınca hızla tutar ve düşman ordusunu ikiye böler.', types: null },
    discipline:{ name: 'Disiplin', desc: 'Kaçan düşmanın peşine düşmez, düzenini bozmaz. Baskına karşı soğukkanlıdır.', types: null },
    scout:     { name: 'Keşif', desc: 'Öne ve yana açılır; yakındaki pusuları ortaya çıkarır.', types: ['lcav', 'hcav'] },
    guardflank:{ name: 'Kanadı Koru', desc: 'Yönünü tehdide çevirir; yandan ve arkadan gelen saldırının etkisini kırar.', types: null },
    reserve:   { name: 'Yedekte Tut', desc: 'Geride bekler; düşman hatların içine sızınca onu karşılar.', types: null },
    loyal:     { name: 'Artçıyı Bağla', desc: 'Artçı komutanı sadakate bağlanır; savaş alanını terk etmez, sonra ileri atılır.', types: null }
  };

  // Tam komuta: oyuncu emirleri (ekrandaki adlarıyla)
  H.ORDERS = {
    charge:   { name: 'Hücum', desc: 'En yakın düşmana tüm gücüyle saldırır.' },
    hold:     { name: 'Hattı Tut', desc: 'Yerinde kalır, zor dağılır; yorulan düşmana atılır. Okçular kazık çakar, toplar zincirlenir, hilal düzenindeki piyade esneyerek geri çekilir.' },
    retreat:  { name: 'Geri Çekil', desc: 'Düzenli biçimde geriye çekilir ve orada tutunur.' },
    feint:    { name: 'Sahte Geri Çekil', desc: 'İleri atılır, sonra kaçıyormuş gibi döner. Peşine düşen düşman dağılır; birlik toparlanıp geri saldırır.' },
    ambush:   { name: 'Pusuda Bekle', desc: 'Saklanır ve düşman yaklaşınca baskın verir. Yalnızca tepe, orman ya da sisin ardında gizlenebilir; açıkta düşman seni görür.' },
    flank:    { name: 'Kanattan Dolan', desc: 'Geniş bir yay çizip düşmanın arkasına dolanır, oradan vurur.' },
    skirmish: { name: 'Okla Taciz Et', desc: 'Mesafeyi korur, ok atar, yaklaşılınca geri kaçar (vur-kaç). Yalnızca atıcı birlikler.' },
    move:     { name: 'Git', desc: 'Gösterilen yere ya da çizilen yoldan gider ve orada durur.' },
    attack:   { name: 'Saldır', desc: 'Seçilen düşman birliğine saldırır.' }
  };
  H.FORMS = { line: 'Geniş hat', column: 'Dar kol', wedge: 'Kama', crescent: 'Hilal' };
  H.WARN_OPEN = 'Burası açık alan, düşman seni görür; tepe ya da ormanın arkasına çek.';

  // --- yardımcılar ---
  const hyp = Math.hypot;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  function inEll(t, x, y, pad) { const dx = (x - t.x) / (t.rx + (pad || 0)), dy = (y - t.y) / (t.ry + (pad || 0)); return dx * dx + dy * dy <= 1; }
  function distSeg(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
    return hyp(px - ax - t * dx, py - ay - t * dy);
  }
  function onRiver(t, x, y) {
    for (let i = 0; i < t.pts.length - 1; i++) {
      const a = t.pts[i], b = t.pts[i + 1];
      if (distSeg(x, y, a[0], a[1], b[0], b[1]) < t.w) return true;
    }
    return false;
  }
  function terrainAt(S, x, y) {
    const r = { hill: false, forest: false, mud: false, river: false, lake: null, marsh: false };
    for (const t of S.L.terrain) {
      if (t.kind === 'hill' && inEll(t, x, y)) r.hill = true;
      else if (t.kind === 'forest' && inEll(t, x, y)) r.forest = true;
      else if (t.kind === 'mud' && inEll(t, x, y)) r.mud = true;
      else if (t.kind === 'marsh' && inEll(t, x, y)) r.marsh = true;
      else if (t.kind === 'river' && !t.decor && onRiver(t, x, y)) r.river = true;
      else if (t.kind === 'lake' && inEll(t, x, y)) r.lake = t;
    }
    return r;
  }
  H.terrainAt = terrainAt;

  // gizlenebilen yerler: orman, bölümün gizli noktaları (tepe ardı, sisli vadi)
  function coverZones(L) {
    if (L._covers) return L._covers;
    const z = [];
    for (const s of L.slots || []) if (s.cover) z.push({ x: s.x, y: s.y, rx: 125, ry: 110, label: s.label });
    for (const t of L.terrain) if (t.kind === 'forest') z.push({ x: t.x, y: t.y, rx: t.rx, ry: t.ry, forest: true });
    for (const c of L.covers || []) z.push(c);
    L._covers = z;
    return z;
  }
  H.coverZones = coverZones;
  H.inCover = (L, x, y) => coverZones(L).some((c) => inEll(c, x, y));

  function makeUnit(S, d, side, idx) {
    const T = TYPES[d.type];
    const u = {
      id: d.id, idx, side, type: d.type, T, name: d.name, short: d.short || d.name, men: d.men, men0: d.men,
      x: d.x, y: d.y, hx: d.x, hy: d.y,
      facing: side === 0 ? -Math.PI / 2 : Math.PI / 2,
      morale: T.morale * (d.moraleMul || 1), morale0: T.morale * (d.moraleMul || 1),
      state: 'ok', beh: d.beh, card: d.card || null, params: Object.assign({}, d.params || {}), baseParams: d.params || {}, delay: d.delay != null ? d.delay : 0,
      phase: 0, ptime: 0, hidden: false, revealed: false, cover: !!d.cover, shock: false, commander: !!d.commander,
      disorder: 0, fatigue: 0, chargeT: 0, moving: 0, engaged: [], target: null, goal: null,
      fleeing: false, yielding: false, pursuing: false, loyal: false, disciplined: false,
      dmgIn: 0, morIn: 0, seen: new Set(), shotT: 0, fired: 0, lastShot: null, kills: 0,
      yielded: 0, fwd: side === 0 ? -1 : 1, aiSide: side === 1, mul: d.mul || 1, smul: d.shootMul || d.mul || 1, defMul: d.defMul || 1
    };
    if (d.speedMul) u.spdMul = d.speedMul;
    const scale = clamp(0.82 + 0.55 * Math.sqrt(d.men / S.maxMen), 0.8, 1.4);
    u.r = T.r * scale;
    if (u.beh === 'yield') u.r *= 1.18;
    if (u.beh === 'ambush') { u.hidden = u.cover; u.shock = u.cover; }
    if (u.beh === 'discipline') u.disciplined = true;
    if (d.noPursue || u.disciplined) u.noPursue = true;
    if (d.noBait) u.noBait = true;
    if (u.beh === 'loyal') u.loyal = true;
    if (u.beh === 'guardflank' || u.beh === 'holdline' || u.beh === 'bait') u.steady = true;
    return u;
  }

  function defaultBeh(type) { return (type === 'arch' || type === 'art') ? 'hold' : 'advance'; }
  H.defaultBeh = defaultBeh;

  /** Oyuncu birliğinin başlangıç yeri (plan.pos yoksa bölümün varsayılan noktası) */
  function startPos(L, plan, d) {
    const p = plan.pos && plan.pos[d.id];
    if (p) return { x: clamp(p.x, 30, W - 30), y: clamp(p.y, deployY(L), HGT - 30) };
    const s = L.slots.find((x) => x.id === d.slot) || L.slots[0];
    return { x: s.x, y: s.y };
  }
  H.startPos = startPos;
  function deployY(L) { return L.deployY != null ? L.deployY : Math.min.apply(null, L.slots.map((s) => s.y)) - 90; }
  H.deployY = deployY;
  const normOrder = (o) => (typeof o === 'string' ? { type: o } : o);

  /** level: bölüm verisi; plan: {pos:{uid:{x,y}}, orders:{uid:emir}, set:{uid:{form,pace,pursue}}, script:bool} */
  function create(L, plan) {
    plan = plan || {};
    const S = { L, t: 0, units: [], flags: {}, log: [], fx: [], ended: false, result: null, step: 0, evDone: {}, marks: {}, cmds: [], warn: [] };
    const all = L.player.concat(L.enemy);
    S.maxMen = Math.max.apply(null, all.map((d) => d.men));
    S.script = !!plan.script;
    if (S.script && L.script) plan = Object.assign({}, L.script, { script: true, diff: plan.diff });
    S.plan = plan;
    S.replay = plan.replay || null;
    let idx = 0;
    for (const d of L.player) {
      const p = startPos(L, plan, d);
      const u = makeUnit(S, Object.assign({}, d, { x: p.x, y: p.y, beh: d.ai || L.defaultBeh || 'hold', cover: false }), 0, idx++);
      u.ai = d.ai || null;
      const st = (plan.set && plan.set[d.id]) || {};
      u.form = st.form || 'line'; u.pace = st.pace || 'walk'; u.pursue = st.pursue !== false;
      applySettings(u);
      const o = (plan.orders && plan.orders[d.id]) || (!S.script && !plan.noDefault && L.defaultOrders && L.defaultOrders[d.id]);
      if (o) applyOrder(S, u, normOrder(o), true);
      else u.delay = d.delay != null ? d.delay : 1.2;
      S.units.push(u);
    }
    S.hq = { x: 0, y: 0 };
    for (const u of S.units) { S.hq.x += u.x / S.units.length; S.hq.y = Math.max(S.hq.y, u.y); }
    const fb = L.foeBoost || {};
    const dc = S.diff = H.diffCfg ? H.diffCfg(L, plan.diff) : { mul: 1, morale: 1, sense: 90, caution: 0 };
    for (const d of L.enemy) S.units.push(makeUnit(S, Object.assign({}, d, { beh: d.ai || defaultBeh(d.type), card: d.ai, mul: (d.mul || 1) * (fb.mul || 1) * dc.mul, shootMul: (d.shootMul || d.mul || 1) * (fb.mul || 1) * dc.mul, moraleMul: (d.moraleMul || 1) * (fb.morale || 1) * dc.morale }), 1, idx++));
    S.men0 = [0, 0];
    for (const u of S.units) S.men0[u.side] += u.men0;
    S.planKey = JSON.stringify(plan);
    return S;
  }

  // --- hedefleme ---
  function targetable(S, u, e) {
    if (e.side === u.side || e.state !== 'ok') return false;
    if (e.hidden && !e.revealed) return false;
    return true;
  }
  function nearestEnemy(S, u, opts) {
    opts = opts || {};
    let best = null, bd = 1e9;
    for (const e of S.units) {
      if (!targetable(S, u, e)) continue;
      if (opts.notFleeing && e.fleeing) continue;
      let d = hyp(e.x - u.x, e.y - u.y);
      if (opts.bait && e.beh === 'bait') d -= 420;
      if (opts.score) d = opts.score(e, d);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  function pickTarget(S, u, opts) {
    const n = nearestEnemy(S, u, opts);
    if (u.target && targetable(S, u, u.target) && !(opts && opts.notFleeing && u.target.fleeing)) {
      if (!n) return u.target;
      const dk = hyp(u.target.x - u.x, u.target.y - u.y), dn = hyp(n.x - u.x, n.y - u.y);
      if (dk < dn + 140) return u.target;
    }
    u.target = n;
    return n;
  }
  const goTo = (u, x, y, spd) => { u.goal = { x, y, spd: spd || 1 }; };

  // --- davranışlar ---
  const B = {};
  function holdShoot(S, u) {
    u.goal = null;
    // yakına gelen düşmanla göğüs göğüse
    const n = nearestEnemy(S, u);
    if (n && hyp(n.x - u.x, n.y - u.y) < u.r + n.r + 30 && u.type !== 'art') goTo(u, n.x, n.y, 0.6);
  }
  B.hold = holdShoot;

  B.advance = function (S, u, spdMul) {
    if (S.t < u.delay) return holdShoot(S, u);
    const lure = u.aiSide && !u.disciplined && !u.noBait;
    const t = pickTarget(S, u, { notFleeing: u.noPursue, bait: lure });
    if (!t) { u.goal = null; u.pursuing = false; return; }
    if (t.fleeing && !u.noPursue) {
      u.pursuing = true; if (u.side === 1 && t.side === 0 && t.beh === 'feint') S.marks.lured = (S.marks.lured || 0) + 1;
      const cz = u.side === 1 && S.diff ? S.diff.caution : 0;
      u.disorder = Math.min(1, u.disorder + 0.085 * DT * (1 - cz * 0.6));
      goTo(u, t.x, t.y, 1.2 - cz * 0.25);
    } else {
      u.pursuing = false;
      // ateşli birlikler menzilde durup ateş eder
      if (u.T.range && u.type !== 'lcav' && hyp(t.x - u.x, t.y - u.y) < u.T.range * 0.8 && !u.params.melee) { u.goal = null; return; }
      goTo(u, t.x, t.y, spdMul || 1);
    }
  };
  B.charge = function (S, u) { u.delay = 0; B.advance(S, u, 1.1); };
  B.discipline = function (S, u) { B.advance(S, u, 0.9); };
  B.loyal = function (S, u) { if (u.delay < 5) u.delay = 5; B.advance(S, u); };

  B.feint = function (S, u) {
    if (S.t < u.delay) return holdShoot(S, u);
    if (u.phase === 0) {
      const t = pickTarget(S, u);
      if (!t) return;
      const d = hyp(t.x - u.x, t.y - u.y);
      goTo(u, t.x, t.y, 0.9);
      if (d < u.r + t.r + 45 || u.engaged.length || S.t > u.delay + 9) {
        u.phase = 1; u.ptime = S.t; u.fleeing = true;
        const ry = u.params.rallyY != null ? u.params.rallyY : clamp(u.hy - u.fwd * 340, 120, HGT - 90);
        u.rally = { x: u.params.rallyX != null ? u.params.rallyX : u.hx, y: ry };
        S.log.push({ t: S.t, side: u.side, kind: 'feint', u: u.id });
        if (u.side === 0) S.marks.feint = (S.marks.feint || 0) + 1;
      }
    } else if (u.phase === 1) {
      goTo(u, u.rally.x, u.rally.y, 1.0);
      if (hyp(u.rally.x - u.x, u.rally.y - u.y) < 30 || S.t - u.ptime > 9) {
        u.phase = 2; u.fleeing = false; u.morale = Math.max(u.morale, u.morale0 * 0.8);
        S.log.push({ t: S.t, side: u.side, kind: 'rally', u: u.id });
        if (u.side === 1) S.feintEnd = S.t;
      }
    } else if (u.side === 0 && u.T.range && u.type === 'lcav') { u.delay = 0; B.skirmish(S, u); } // atlı okçu dönünce yine ok yağdırır
    else { u.delay = 0; B.advance(S, u, 1.05); }
  };

  B.ambush = function (S, u) {
    if (u.phase === 0) {
      u.goal = null;
      let trig = S.t > (u.params.maxWait || 34);
      for (const e of S.units) {
        if (e.side === u.side || e.state !== 'ok') continue;
        const d = hyp(e.x - u.x, e.y - u.y);
        if (d < (u.params.r || 300) || (e.pursuing && d < (u.params.rp || 460))) { trig = true; break; }
      }
      if (trig) {
        u.phase = 1; u.hidden = false; u.delay = 0;
        if (u.cover && !u.revealed) { u.shock = true; S.log.push({ t: S.t, side: u.side, kind: 'ambush', u: u.id }); if (u.side === 0) S.marks.ambush = (S.marks.ambush || 0) + 1; else S.marks.ambushed = (S.marks.ambushed || 0) + 1; }
        else u.shock = false;
      }
      return;
    }
    // pusudan çıkan birlik önce kovalayan (düzeni bozulmuş) düşmanı vurur
    if (u.params.huntPursuer && S.t >= u.delay) {
      const t = pickTarget(S, u, { score: (e, d) => d - (e.pursuing || e.disorder > 0.25 ? 260 : 0) - (e.commander ? 80 : 0) });
      if (t) { goTo(u, t.x, t.y, 1.1); return; }
    }
    B.advance(S, u, 1.1);
  };

  B.yield = function (S, u) {
    if (u.phase === 0) {
      holdShoot(S, u);
      if (u.engaged.length) { u.phase = 1; u.yielding = true; }
    } else if (u.phase === 1) {
      const max = u.params.yieldMax || 230;
      if (u.engaged.length && u.yielded < max) {
        const sp = 11 * DT;
        u.y -= u.fwd * sp; u.yielded += sp; u.goal = null;
        if (u.side === 0 && u.yielded > 60) S.marks.yield = true;
      } else if (u.yielded >= max) { u.phase = 2; u.yielding = false; u.steady = true; }
      else u.goal = null;
    } else holdShoot(S, u);
  };

  B.pincer = function (S, u) {
    if (u.phase === 0) {
      u.goal = null;
      let tg = null, bd = 1e9;
      for (const e of S.units) {
        if (!targetable(S, u, e) || !e.engaged.length) continue;
        const deep = u.side === 0 ? e.y > u.y - 150 : e.y < u.y + 150;
        const d = Math.abs(e.x - u.x);
        if (deep && d < 440 && d < bd) { bd = d; tg = e; }
      }
      if (tg) { u.phase = 1; u.target = tg; u.delay = 0; u.shock = true; S.log.push({ t: S.t, side: u.side, kind: 'pincer', u: u.id }); }
      else if (S.t > (u.params.maxWait || 30)) { u.phase = 1; u.delay = 0; }
      else if (u.engaged.length) { u.phase = 1; u.delay = 0; }
      return;
    }
    B.advance(S, u, 1.0);
  };

  function enemyRearY(S, u) {
    let m = u.side === 0 ? 1e9 : -1e9;
    for (const e of S.units) if (e.side !== u.side && e.state === 'ok') m = u.side === 0 ? Math.min(m, e.y) : Math.max(m, e.y);
    if (Math.abs(m) > 1e8) m = u.side === 0 ? 300 : 1200;
    return clamp(m - u.fwd * -1 * 0 + (u.side === 0 ? -150 : 150), 70, HGT - 70);
  }
  B.flank = function (S, u) {
    if (S.t < u.delay) return holdShoot(S, u);
    const sx = u.params.sideX != null ? u.params.sideX : (u.hx < W / 2 ? 70 : W - 70);
    if (u.engaged.length) { u.goal = null; return; }
    if (u.phase === 0) {
      goTo(u, sx, u.hy + u.fwd * 220, 1);
      if (Math.abs(u.x - sx) < 40) u.phase = 1;
    } else if (u.phase === 1) {
      const ry = enemyRearY(S, u);
      goTo(u, sx, ry, 1);
      if (Math.abs(u.y - ry) < 50) u.phase = 2;
    } else {
      const anyEng = S.units.some((e) => e.side !== u.side && e.state === 'ok' && e.engaged.length);
      if (!anyEng && S.t < (u.params.maxWait || 30)) { u.goal = null; return; }
      const t = pickTarget(S, u, { score: (e, d) => d - (e.engaged.length ? 320 : 0) - (e.commander ? 150 : 0) });
      if (!t) { u.goal = null; return; }
      if (!u.struck) { u.struck = true; u.shock = true; if (u.side === 0) S.marks.flank = (S.marks.flank || 0) + 1; }
      approach(u, t, 1.1);
    }
  };

  // hedefe arkasından yaklaş
  function approach(u, t, spd) {
    const k = t.r + u.r + 40;
    const bx = t.x - Math.cos(t.facing) * k, by = t.y - Math.sin(t.facing) * k;
    const ahead = (u.x - t.x) * Math.cos(t.facing) + (u.y - t.y) * Math.sin(t.facing);
    if (ahead > -t.r * 0.5 && hyp(bx - u.x, by - u.y) > 50) goTo(u, bx, by, spd); else goTo(u, t.x, t.y, spd);
  }
  B.oblique = function (S, u) {
    if (S.t < u.delay) return holdShoot(S, u);
    const dir = u.params.dir || (u.hx >= W / 2 ? 1 : -1);
    if (u.phase === 0) {
      const tx = clamp(u.hx + dir * (u.params.dist || 330), 60, W - 60), ty = u.hy + u.fwd * (u.params.fwdDist || 150);
      goTo(u, tx, ty, 0.8);
      if (hyp(tx - u.x, ty - u.y) < 25) { u.phase = 1; u.ptime = S.t; }
    } else if (u.phase === 1) {
      holdShoot(S, u);
      if (S.t - u.ptime > (u.params.stay || 14)) u.phase = 2;
    } else { u.delay = 0; B.advance(S, u, 0.9); }
  };

  function findGap(S, u) {
    const es = S.units.filter((e) => e.side !== u.side && e.state === 'ok' && !(e.hidden && !e.revealed));
    if (es.length < 2) return null;
    let ly = 0; for (const e of es) ly += e.y; ly /= es.length;
    const line = es.filter((e) => Math.abs(e.y - ly) < 240).sort((a, b) => a.x - b.x);
    let best = null;
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i], b = line[i + 1];
      const gap = (b.x - b.r) - (a.x + a.r);
      const gx = (a.x + a.r + b.x - b.r) / 2;
      if (gap > (u.params.gapMin || 160) && Math.abs(gx - u.x) < (u.params.gapWin || 300)) {
        if (!best || gap > best.gap) best = { gap, x: gx, y: (a.y + b.y) / 2 };
      }
    }
    return best;
  }
  B.wedge = function (S, u) {
    if (u.phase === 0) {
      holdShoot(S, u);
      if (S.step % 6 === 0) {
        const g = findGap(S, u);
        if (g) { u.phase = 1; u.gap = g; u.thruGap = true; S.log.push({ t: S.t, side: u.side, kind: 'gap', u: u.id, gx: Math.round(g.x) + ',' + Math.round(g.y) }); }
        else if (S.t > (u.params.maxWait || 17)) u.phase = 2;
      }
      return;
    }
    if (u.engaged.length) { u.goal = null; return; }
    if (u.phase === 1) {
      const far = Math.abs(u.y - u.gap.y) > 120;
      if (far && S.step % 6 === 0) { const g = findGap(S, u); if (g) u.gap = g; }
      const gy = u.gap.y + u.fwd * 190;
      goTo(u, u.gap.x, gy, 1.05);
      if (hyp(u.gap.x - u.x, gy - u.y) < 40) u.phase = 2;
      return;
    }
    const cmd = S.units.find((e) => e.side !== u.side && e.commander && e.state === 'ok');
    const t = cmd || pickTarget(S, u);
    if (t) { u.target = t; approach(u, t, 1.1); } else u.goal = null;
  };

  // kazıklı okçular: bekle, ateş et; düşman çökünce yayları bırakıp saldır
  B.stakes = function (S, u) {
    if (u.phase === 0) {
      holdShoot(S, u);
      if (S.step % 10 === 0) for (const e of S.units) {
        if (e.side === u.side || e.state !== 'ok') continue;
        if (!isCav(e) && hyp(e.x - u.x, e.y - u.y) < u.r + e.r + 110 && (e.morale < e.morale0 * 0.3 || e.fatigue > 0.9)) { u.phase = 1; u.params = Object.assign({}, u.params, { melee: true }); u.delay = 0; break; }
      }
      return;
    }
    B.advance(S, u, 0.9);
  };
  B.wagonfort = holdShoot;
  B.bait = holdShoot;
  B.guardflank = function (S, u) { B.advance(S, u, 0.85); };
  B.holdline = function (S, u) {
    if (u.phase === 0) {
      holdShoot(S, u);
      if (S.step % 10 === 0) {
        let go = S.t > 34;
        for (const e of S.units) {
          if (e.side === u.side || e.state !== 'ok') continue;
          if (hyp(e.x - u.x, e.y - u.y) < u.r + e.r + 120 && (e.fatigue > 0.45 || e.disorder > 0.5 || e.morale < e.morale0 * 0.35)) go = true;
        }
        if ((go && S.t > 8) || u.engaged.length) { u.phase = 1; u.delay = 0; }
      }
      return;
    }
    B.advance(S, u, 0.9);
  };
  B.reserve = function (S, u) {
    if (u.phase === 0) {
      holdShoot(S, u);
      for (const e of S.units) {
        if (!targetable(S, u, e)) continue;
        const deep = u.side === 0 ? e.y > u.y - 260 : e.y < u.y + 260;
        if (hyp(e.x - u.x, e.y - u.y) < 380 || deep) { u.phase = 1; u.delay = 0; u.target = e; break; }
      }
      return;
    }
    B.advance(S, u);
  };
  // fırsatçı komutan: kanatlarının ardında bekler, yalnız kaçan, dağınık ya da yıpranmış hedefe atılır
  B.opportunist = function (S, u) {
    if (S.t < u.delay) return holdShoot(S, u);
    if (u.engaged.length) { const t = u.engaged[0]; goTo(u, t.x, t.y, 0.9); return; }
    let best = null, bd = 1e9;
    for (const e of S.units) {
      if (!targetable(S, u, e)) continue;
      const d = hyp(e.x - u.x, e.y - u.y);
      const weak = (e.fleeing && !u.noPursue) || e.disorder > 0.45 || e.morale < e.morale0 * 0.4;
      if (weak && d < 520 && d < bd) { bd = d; best = e; }
    }
    if (best) {
      if (best.fleeing) { u.pursuing = true; if (best.beh === 'feint') S.marks.lured = (S.marks.lured || 0) + 1; u.disorder = Math.min(1, u.disorder + 0.07 * DT); }
      else u.pursuing = false;
      goTo(u, best.x, best.y, 1.1); return;
    }
    u.pursuing = false;
    // kanatların ardında, onların ortalamasının biraz gerisinde
    let sx = 0, sy = 0, n = 0;
    for (const v of S.units) if (v.side === u.side && v !== u && v.state === 'ok' && isCav(v)) { sx += v.x; sy += v.y; n++; }
    if (n) goTo(u, sx / n, sy / n - u.fwd * -230, 0.8); else u.goal = null;
  };
  // tuzağı sezen birlik: geri çekilip toparlanır, düşman yaklaşırsa karşılık verir
  B.regroup = function (S, u) {
    const n = nearestEnemy(S, u);
    if (n && hyp(n.x - u.x, n.y - u.y) < u.r + n.r + 40) { goTo(u, n.x, n.y, 0.8); return; }
    const ry = u.params.regroupY != null ? u.params.regroupY : 360;
    if (Math.abs(u.y - ry) > 25) goTo(u, u.x + (500 - u.x) * 0.02, ry, 0.9); else u.goal = null;
  };
  B.scout = function (S, u) {
    if (u.phase === 0) {
      const tx = clamp(u.hx + (u.hx < W / 2 ? -110 : 110), 60, W - 60), ty = u.hy + u.fwd * 280;
      goTo(u, tx, ty, 1);
      if (hyp(tx - u.x, ty - u.y) < 30) u.phase = 1;
    } else holdShoot(S, u);
  };
  function pointBeh(flag) {
    return function (S, u) {
      if (u.phase === 0) {
        const p = S.L.points && S.L.points[flag];
        if (!p) { u.phase = 2; return; }
        goTo(u, p.x, p.y, 1);
        if (hyp(p.x - u.x, p.y - u.y) < 45) {
          u.phase = 1; S.flags[flag] = { side: u.side, t: S.t, x: p.zx != null ? p.zx : p.x, y: p.zy != null ? p.zy : p.y, rx: p.rx || 0, ry: p.ry || 0 };
          S.log.push({ t: S.t, side: u.side, kind: flag, u: u.id });
        }
        if (u.engaged.length) u.goal = null;
      } else if (u.phase === 1) {
        holdShoot(S, u);
        if (S.t - S.flags[flag].t > (u.params.stay || 10)) { u.phase = 2; u.delay = 0; }
      } else B.advance(S, u);
    };
  }
  B.cutwater = pointBeh('water');
  B.fire = pointBeh('fire');
  B.seize = function (S, u) {
    const p = S.L.points && S.L.points.hill;
    if (!p) return B.advance(S, u);
    if (u.phase === 0) {
      holdShoot(S, u);
      if (S.step % 6 === 0) {
        let n = 0;
        for (const e of S.units) if (e.side !== u.side && e.state === 'ok' && hyp(e.x - p.x, e.y - p.y) < (p.r || 220)) n += e.men;
        if (n < (p.emptyMen || 1500) && S.t > 2) { u.phase = 1; u.thruGap = true; S.log.push({ t: S.t, side: u.side, kind: 'seize', u: u.id }); }
        else if (S.t > (u.params.maxWait || 22)) u.phase = 1;
      }
      return;
    }
    if (u.phase === 1) {
      if (u.engaged.length) { u.goal = null; return; }
      goTo(u, p.x, p.y, 1.3);
      if (hyp(p.x - u.x, p.y - u.y) < 50) { u.phase = 2; if (!S.flags.hill) { S.flags.hill = { side: u.side, t: S.t }; } }
      return;
    }
    u.delay = 0; B.advance(S, u);
  };
  // yapay zekâya özel
  B.shadow = function (S, u) {
    const n = nearestEnemy(S, u);
    if (n && hyp(n.x - u.x, n.y - u.y) < u.r + n.r + (u.params.engage || 30)) { goTo(u, n.x, n.y, 1); return; }
    const side = u.params.side || 1;
    let mx = null;
    for (const e of S.units) {
      if (e.side === u.side || e.state !== 'ok' || (e.hidden && !e.revealed)) continue;
      if (side > 0 ? e.x > (u.params.from || 600) : e.x < (u.params.from || 400)) mx = mx == null ? e.x : (side > 0 ? Math.max(mx, e.x) : Math.min(mx, e.x));
    }
    if (mx == null || S.t < (u.params.wait || 0)) { goTo(u, u.hx, u.hy, 0.6); return; }
    goTo(u, clamp(mx + side * 50, 60, W - 60), u.hy, 0.85);
  };
  // ağır yürüyüş (Malazgirt Bizans ordusu): düzenli ve yavaş ilerler; düşman yaklaşınca, vurulunca ya da süre dolunca saldırıya geçer
  B.march = function (S, u) {
    if (u.phase === 0) {
      let near = 1e9;
      for (const e of S.units) if (e.side !== u.side && e.state === 'ok' && !(e.hidden && !e.revealed)) near = Math.min(near, hyp(e.x - u.x, e.y - u.y));
      const hurt = u.men < u.men0 * (u.params.hurt || 0.9);
      const lead = u.params.with && S.units.find((v) => v.side === u.side && v.id === u.params.with);
      const follow = lead && lead.phase >= 1 && S.t > (u.params.withDelay || 0) + (lead.engageT || 0);
      if (lead && lead.phase >= 1 && lead.engageT == null) lead.engageT = S.t;
      if (near < (u.params.engage || 230) || u.engaged.length || hurt || follow || S.t > (u.params.maxMarch || 999)) {
        u.phase = 1; u.delay = 0; S.log.push({ t: S.t, side: u.side, kind: 'engage', u: u.id });
      } else {
        const stop = u.params.stopY;
        if (stop != null && (u.y - stop) * u.fwd > 0) { u.goal = null; return; }
        goTo(u, u.hx, u.y + u.fwd * 200, u.params.spd || 0.45);
        return;
      }
    }
    B.advance(S, u, u.params.chargeSpd || 1);
  };
  B.withdraw = function (S, u) {
    goTo(u, u.x, u.side === 0 ? HGT + 200 : -200, 0.9);
  };
  // yalnızca önündeki düşmana yürür (ağır piyade kütleleri)
  B.push = function (S, u) {
    if (S.t < u.delay) return holdShoot(S, u);
    const t = pickTarget(S, u, { notFleeing: u.noPursue, bait: !u.disciplined && !u.noBait, score: (e, d) => ((e.y - u.y) * u.fwd < -30 ? d + 2000 : d + Math.abs(e.x - u.x) * (u.params.lane || 0.6)) });
    if (!t || (t.y - u.y) * u.fwd < -30) { goTo(u, u.x, u.y + u.fwd * 200, 0.7); u.pursuing = false; return; }
    if (t.fleeing && !u.noPursue) { u.pursuing = true; if (u.side === 1 && t.side === 0 && t.beh === 'feint') S.marks.lured = (S.marks.lured || 0) + 1; u.disorder = Math.min(1, u.disorder + 0.085 * DT); goTo(u, t.x, t.y, 1.15); return; }
    u.pursuing = false;
    goTo(u, t.x, t.y, u.params.spd || 1);
  };
  // atlı okçu: mesafeyi koru, ok at; kaçanı kovala, zayıflayanı ez
  B.skirmish = function (S, u) {
    if (S.t < u.delay) return holdShoot(S, u);
    const t = pickTarget(S, u, { notFleeing: u.noPursue });
    if (!t) { u.goal = null; return; }
    const d = hyp(t.x - u.x, t.y - u.y);
    if (t.fleeing && !u.noPursue) { u.pursuing = true; if (u.side === 1 && t.side === 0 && t.beh === 'feint') S.marks.lured = (S.marks.lured || 0) + 1; u.disorder = Math.min(1, u.disorder + 0.085 * DT); goTo(u, t.x, t.y, 1.2); return; }
    u.pursuing = false;
    if (t.morale < t.morale0 * 0.3 || t.disorder > 0.5 || t.state !== 'ok') { goTo(u, t.x, t.y, 1.1); return; }
    const R = u.T.range || 180;
    // mesafe kenardan kenara ölçülür (yoksa okçular farkında olmadan göğüs göğüse savaşa girer)
    const de = d - u.r - t.r;
    if (de > R * 0.8) goTo(u, t.x, t.y, 0.9);
    else if (de < R * 0.45) goTo(u, u.x - (t.x - u.x) / d * 90, u.y - (t.y - u.y) / d * 90, 1.0);
    else u.goal = null;
  };
  B.lured = function (S, u) {
    // zayıf görünüp tutunan birliğe yönelir (yem)
    if (S.t < u.delay) return holdShoot(S, u);
    const t = pickTarget(S, u, { notFleeing: u.noPursue, score: (e, d) => d - (e.order && e.order.type === 'hold' && e.men < 10000 && !e.hidden ? 420 : 0) });
    if (!t) { u.goal = null; return; }
    goTo(u, t.x, t.y, 1);
  };
  // --- oyuncu emirleri ---
  B.goto = function (S, u) {
    const pts = u.path;
    if (pts && u.pi < pts.length) {
      if (u.engaged.length && u.state === 'ok') { u.goal = null; return; }
      const p = pts[u.pi];
      goTo(u, p[0], p[1], 1);
      if (hyp(p[0] - u.x, p[1] - u.y) < 18) u.pi++;
      return;
    }
    // yol gizlenme yerinde bittiyse birlik varınca kendiliğinden pusuya yatar
    if (u.order && u.order.hide && H.inCover(S.L, u.x, u.y)) { applyOrder(S, u, { type: 'ambush' }); return; }
    holdShoot(S, u);
  };
  B.attack = function (S, u) {
    const t = S.units.find((e) => e.side !== u.side && e.id === u.order.target);
    if (!t || t.state !== 'ok' || (t.hidden && !t.revealed)) { u.order = { type: 'charge' }; u.beh = 'charge'; return B.charge(S, u); }
    u.target = t;
    if (u.T.range && u.type !== 'lcav' && !u.params.melee && hyp(t.x - u.x, t.y - u.y) < u.T.range * 0.8) { u.goal = null; return; }
    goTo(u, t.x, t.y, 1.05);
  };
  B.retreat = function (S, u) {
    if (u.phase === 0) {
      if (!u.rally) u.rally = { x: u.x, y: clamp(u.y - u.fwd * 300, 80, HGT - 80) };
      goTo(u, u.rally.x, u.rally.y, 0.9);
      if (hyp(u.rally.x - u.x, u.rally.y - u.y) < 25) u.phase = 1;
    } else holdShoot(S, u);
  };
  H.BEH = B;

  // --- ayarlar ve emirler ---
  function applySettings(u) {
    u.noPursue = !u.pursue || u.forceNoPursue; u.disciplined = !u.pursue;
  }
  function holdBeh(S, u) {
    const L = S.L;
    if (u.type === 'arch' && L.stakes) return 'stakes';
    if (u.type === 'art' && L.wagons) return 'wagonfort';
    if ((u.type === 'inf' || u.type === 'hinf' || u.type === 'jan') && u.form === 'crescent') return 'yield';
    return 'holdline';
  }
  /** emri birliğe hemen uygula (gecikme bittikten sonra) */
  function applyOrder(S, u, o, initial) {
    if (o.type === 'set') {
      if (o.form) u.form = o.form;
      if (o.pace) u.pace = o.pace;
      if (o.pursue != null) u.pursue = o.pursue;
      applySettings(u);
      if (u.order && u.order.type === 'hold') u.beh = holdBeh(S, u);
      return;
    }
    u.order = o; u.ordered = true;
    u.phase = 0; u.ptime = S.t; u.delay = 0; u.struck = false; u.fleeing = false; u.yielding = false; u.yielded = 0;
    u.rally = null; u.path = null; u.pi = 0; u.goal = null; u.hx = u.x; u.hy = u.y; u.shock = false; u.steady = false;
    if (u.hidden && o.type !== 'ambush') { u.hidden = false; }
    u.params = Object.assign({}, u.baseParams || {});
    switch (o.type) {
      case 'move': u.beh = 'goto'; u.path = (o.pts || []).map((p) => [clamp(p[0], 20, W - 20), clamp(p[1], 20, HGT - 20)]); break;
      case 'attack': u.beh = 'attack'; break;
      case 'hold': u.beh = holdBeh(S, u); u.steady = true; break;
      case 'skirmish': u.beh = u.T.range ? 'skirmish' : 'advance'; if (!u.T.range) S.warn.push({ t: S.t, u: u.id, text: `${u.short} atıcı değil; okla taciz edemez, ileri atılacak.` }); break;
      case 'ambush':
        u.beh = 'ambush';
        if (H.inCover(S.L, u.x, u.y)) { u.hidden = true; u.cover = true; u.revealed = false; }
        else { u.hidden = false; u.cover = false; S.warn.push({ t: S.t, u: u.id, text: H.WARN_OPEN, open: true }); }
        break;
      default: u.beh = o.type;
    }
    if (u.beh === 'yield') u.steady = true;
    if (!initial) S.log.push({ t: S.t, side: u.side, kind: 'order', u: u.id, o: o.type });
  }
  H.applyOrder = applyOrder;
  /** haberci gecikmesi: komutandan uzaktaki birliğe emir geç ulaşır */
  function msgDelay(S, u) {
    const c = S.units.find((v) => v.side === u.side && v.commander);
    if (c && c.state !== 'ok') return 2.5;
    if (c === u) return 0;
    const hx = c ? c.x : S.hq.x, hy = c ? c.y : S.hq.y;
    const d = hyp(u.x - hx, u.y - hy);
    return d < 220 ? 0.3 : Math.min(2, 1 + (d - 220) / 600);
  }
  H.msgDelay = msgDelay;
  /** savaş sırasında emir ver (kayıt edilir, tekrar oynatmada aynı adımda uygulanır) */
  function issue(S, uids, o, noRecord) {
    o = normOrder(o);
    if (!noRecord) S.cmds.push({ step: S.step, uids: uids.slice(), o: JSON.parse(JSON.stringify(o)) });
    for (const id of uids) {
      const u = S.units.find((v) => v.side === 0 && v.id === id);
      if (!u || u.state !== 'ok') continue;
      if (o.type === 'ambush' && !H.inCover(S.L, u.x, u.y)) S.warn.push({ t: S.t, u: u.id, text: H.WARN_OPEN, open: true });
      const dl = msgDelay(S, u);
      u.pending = u.pending || [];
      const last = u.pending.length ? u.pending[u.pending.length - 1].at : 0;
      u.pending.push({ o, at: Math.max(last, S.t + dl), from: S.t });
    }
  }

  // --- savaş ---
  function flankFactor(def, att) {
    const ax = att.x - def.x, ay = att.y - def.y, l = hyp(ax, ay) || 1;
    const c = (ax * Math.cos(def.facing) + ay * Math.sin(def.facing)) / l;
    let f = c > 0.45 ? 1 : c > -0.35 ? 1.7 : 2.3;
    if (def.beh === 'guardflank') f = Math.min(f, 1.1);
    if (def.form === 'crescent') f = Math.min(f, 1.25);
    if (def.form === 'column' && f > 1) f *= 1.1;
    return f;
  }
  const KM = 0.012, KR = 0.0045, KMOR = 1.3;

  const REF = 8000;
  const eff = (n) => Math.sqrt(Math.max(n, 1) * REF);
  function moraleMul(u) {
    let m = 1;
    if (u.yielding) m *= 0.4;
    if (u.beh === 'holdline' && u.phase === 0) m *= 0.55;
    if (u.beh === 'bait') m *= 0.5;
    if (u.steady) m *= 0.8;
    if (u.disciplined) m *= 0.85;
    if (u.fleeing) m *= 0.25;
    m *= (1 + 0.8 * u.disorder) * (1 + 0.6 * u.fatigue);
    return m;
  }

  function onContact(S, a, e, f) {
    // a, e'ye ilk kez temas ediyor
    if (a.state !== 'ok') return;
    if (e.beh === 'stakes' && e.state === 'ok' && f === 1) {
      if (isCav(a)) { a.dmgIn += a.men * 0.16; a.morIn += 34; a.disorder = Math.min(1, a.disorder + 0.5); a.chargeT = 0; a.noCharge = 1.5; S.fx.push({ k: 'stakes', x: (a.x + e.x) / 2, y: (a.y + e.y) / 2, t: S.t }); if (e.side === 0) S.marks.stakes = (S.marks.stakes || 0) + 1; S.log.push({ t: S.t, side: e.side, kind: 'stakes', u: e.id }); return; }
      a.dmgIn += a.men * 0.03; a.morIn += 6;
    }
    if (e.beh === 'wagonfort' && e.state === 'ok' && f < 2) {
      if (a.side === 0) { S.marks.wagonHit = (S.marks.wagonHit || 0) + 1; if (a.pursuing || S.t < (S.feintEnd || 0) + 8) S.marks.wagonTrap = (S.marks.wagonTrap || 0) + 1; }
      a.dmgIn += a.men * 0.1; a.morIn += 22; a.disorder = Math.min(1, a.disorder + 0.3); a.chargeT = 0; a.noCharge = 1.5;
      S.fx.push({ k: 'boom', x: e.x, y: e.y, t: S.t }); if (e.side === 0) S.marks.wagon = (S.marks.wagon || 0) + 1; return;
    }
    if (a.moving > 1.0 && isCav(a) && !(a.noCharge > 0)) {
      a.chargeT = 2.6;
      e.morIn += 5 * a.T.charge * f * (e.disciplined ? 0.7 : 1);
      S.log.push({ t: S.t, side: a.side, kind: 'charge', u: a.id });
    }
    if (a.shock) {
      const k = e.disciplined ? 0.35 : 1;
      e.morIn += 24 * f * k; e.disorder = Math.min(1, e.disorder + 0.4 * k);
      a.shock = false; a.chargeT = Math.max(a.chargeT, 2.0);
    }
    if (f >= 1.7 && !e.fleeing) e.morIn += 7 * f * (e.disciplined ? 0.7 : 1);
    if (a.thruGap && e.commander) { e.morIn += 16; a.thruGap = false; }
    if (a.form === 'wedge' && a.side === 0 && a.moving > 0.6 && a.type !== 'arch' && a.type !== 'art' && a.type !== 'lcav') { e.morIn += e.commander ? 14 : 5; e.disorder = Math.min(1, e.disorder + 0.2); if (e.commander) S.marks.wedgeCmd = true; }
  }

  function terrainSpeed(S, u) {
    const tr = u.tr;
    let m = 1;
    if (tr.mud) m *= isHeavy(u) ? 0.55 : 0.75;
    if (tr.marsh) m *= isCav(u) ? 0.35 : 0.5;
    if (tr.forest) m *= isCav(u) ? 0.5 : 0.78;
    if (tr.river) m *= 0.45;
    if (tr.hill) m *= 0.86;
    return m;
  }

  function step(S) {
    if (S.ended) return;
    S.t += DT; S.step++;
    const U = S.units;
    for (const u of U) { if (u.state !== 'gone') u.tr = terrainAt(S, u.x, u.y); u.engaged.length = 0; }
    // temaslar
    for (let i = 0; i < U.length; i++) {
      const a = U[i]; if (a.state === 'gone' || (a.hidden && !a.revealed)) continue;
      for (let j = i + 1; j < U.length; j++) {
        const b = U[j]; if (b.side === a.side || b.state === 'gone' || (b.hidden && !b.revealed)) continue;
        if (a.state === 'rout' && b.state === 'rout') continue;
        const d = hyp(a.x - b.x, a.y - b.y);
        if (d < a.r + b.r + 6) { a.engaged.push(b); b.engaged.push(a); }
      }
    }
    // tekrar oynatma ve komutanın hamlesi (senaryo)
    if (S.replay) for (const c of S.replay) if (c.step === S.step) issue(S, c.uids, c.o, true);
    if (S.script && S.L.script && S.L.script.triggers) {
      S.trig = S.trig || {};
      for (const tr of S.L.script.triggers) {
        if (S.trig[tr.id]) continue;
        let ok = false; try { ok = tr.when(S, H); } catch (e) { ok = false; }
        if (ok) { S.trig[tr.id] = S.t; issue(S, tr.uids, typeof tr.o === 'function' ? tr.o(S, H) : tr.o, true); if (tr.text) S.log.push({ t: S.t, kind: 'script', text: tr.text, side: 0 }); }
      }
    }
    // ulaşan emirler
    for (const u of U) while (u.pending && u.pending.length && S.t >= u.pending[0].at) { const o = u.pending.shift().o; if (u.state === 'ok') applyOrder(S, u, o); }
    // keşif: pusuları açığa çıkar (hafif süvari uzağı, herkes yakını görür; düşman pusuyu yalnızca çok yakından sezer)
    for (const s of U) {
      if (s.state !== 'ok' || (s.hidden && !s.revealed)) continue;
      const rr = s.side === 0 ? (s.type === 'lcav' ? 420 : s.type === 'hcav' ? 260 : 150) : (s.beh === 'scout' ? 560 : (S.diff ? S.diff.sense : 90));
      for (const e of U) if (e.side !== s.side && e.hidden && !e.revealed && hyp(e.x - s.x, e.y - s.y) < rr) {
        e.revealed = true; e.shock = false; S.log.push({ t: S.t, side: s.side, kind: 'reveal', u: e.id });
        if (s.side === 0) S.marks.scouted = (S.marks.scouted || 0) + 1;
        // düşman pusuyu fark edince bir an duraksar
        if (s.side === 1) for (const v of U) if (v.side === 1 && v.state === 'ok' && hyp(v.x - e.x, v.y - e.y) < 350) v.hesitate = S.t + 2.5;
      }
    }
    // haritadaki noktalar: su kaynağı, kuru çalılar, tepe — oyuncu birliği oraya varınca
    const pts = S.L.points || {};
    if (pts.hill && !S.hillEmptied && S.t > 3 && S.step % 6 === 0) {
      let n = 0;
      for (const e of U) if (e.side === 1 && e.state === 'ok' && hyp(e.x - pts.hill.x, e.y - pts.hill.y) < (pts.hill.r || 220)) n += e.men;
      if (n < (pts.hill.emptyMen || 1500)) { S.hillEmptied = S.t; S.log.push({ t: S.t, side: 1, kind: 'hillEmpty' }); }
    }
    for (const u of U) {
      if (u.side !== 0 || u.state !== 'ok') continue;
      for (const k of ['water', 'fire']) {
        const p = pts[k];
        if (p && !S.flags[k] && hyp(p.x - u.x, p.y - u.y) < 55) {
          S.flags[k] = { side: 0, t: S.t, x: p.zx != null ? p.zx : p.x, y: p.zy != null ? p.zy : p.y, rx: p.rx || 0, ry: p.ry || 0 };
          S.log.push({ t: S.t, side: 0, kind: k, u: u.id }); S.marks[k] = true;
        }
      }
      const hp = pts.hill;
      if (hp && !S.flags.hill && hyp(hp.x - u.x, hp.y - u.y) < 70) {
        if (S.hillEmptied) { S.flags.hill = { side: 0, t: S.t }; S.marks.hill = true; S.log.push({ t: S.t, side: 0, kind: 'seize', u: u.id }); }
        else if (!u.hillWarn) { u.hillWarn = true; S.warn.push({ t: S.t, u: u.id, text: 'Tepede hâlâ düşman var; tepe ancak düşman onu boşaltınca alınabilir.' }); }
      }
    }
    // erken kapanan pusu: Moğollar vadinin derinine girmeden gizli birlik açığa çıkarsa tuzağı sezerler
    if (S.L.trap && !S.trapDone) {
      for (const u of U) {
        if (u.side !== 0 || u.state !== 'ok') continue;
        if (u.hidden && !u.revealed) { u.wasHidden = true; continue; }
        if (!u.wasHidden) continue;
        let deep = 0, all = 0;
        for (const e of U) if (e.side === 1 && e.state === 'ok') { all += e.men; if (e.y > S.L.trap.deepY) deep += e.men; }
        S.trapDone = true;
        if (all && deep / all < S.L.trap.need) {
          S.trapWarned = true;
          for (const e of U) if (e.side === 1 && e.state === 'ok') { e.noPursue = true; e.forceNoPursue = true; e.pursuing = false; e.disorder *= 0.4; e.beh = e.T.range ? 'skirmish' : 'regroup'; e.phase = 1; }
          S.log.push({ t: S.t, kind: 'event', id: 'trapWarned', text: S.L.trap.text, side: -1 });
        } else S.marks.trapSprung = true;
        break;
      }
    }
    // olaylar
    if (S.L.events) for (const ev of S.L.events) {
      if (S.evDone[ev.id]) continue;
      if (ev.test(S, H)) { S.evDone[ev.id] = S.t; ev.run(S, H); S.log.push({ t: S.t, kind: 'event', id: ev.id, text: ev.text, side: -1 }); }
    }
    // davranışlar
    for (const u of U) {
      if (u.state === 'gone') continue;
      if (u.state === 'rout') { goTo(u, u.x + (u.x < W / 2 ? -0.2 : 0.2) * 100, u.side === 0 ? HGT + 300 : -300, 1.05); continue; }
      if (u.side === 1 && u.hesitate > S.t && !u.engaged.length) { u.goal = null; continue; }
      const f = B[u.beh] || B.advance;
      f(S, u);
    }
    // muharebe
    for (const u of U) { u.dmgIn = u.dmgIn || 0; }
    for (const a of U) {
      if (a.state === 'gone' || (a.hidden && !a.revealed)) continue;
      if (a.side === 1 && a.state === 'ok' && a.engaged.length >= 2 && S.step % 15 === 0) {
        let fl = 0; for (const p of a.engaged) if (p.side === 0 && flankFactor(a, p) >= 1.7) fl++;
        if (fl >= 1) S.marks.encircle = (S.marks.encircle || 0) + 0.5;
      }
      if (a.side === 0 && a.state === 'ok' && a.engaged.length >= 2 && S.step % 15 === 0) {
        let fl = 0; for (const p of a.engaged) if (p.side === 1 && flankFactor(a, p) >= 1.7) fl++;
        if (fl >= 1) S.marks.enc0 = (S.marks.enc0 || 0) + 0.5;
      }
      if (a.engaged.length) {
        const n = a.engaged.length;
        for (const e of a.engaged) {
          const f = flankFactor(e, a);
          const key = e.idx;
          if (!a.seen.has(key)) { a.seen.add(key); onContact(S, a, e, f); }
          let m = eff(a.men) * a.T.melee * KM * a.mul / (e.T.def * e.defMul) / n;
          if (a.chargeT > 0) m *= a.T.charge;
          if (a.form === 'wedge') m *= (a.type === 'hcav' || a.type === 'hinf') ? 1.1 : 1; else if (a.form === 'column') m *= 0.75;
          if (e.form === 'wedge') m *= 1.12; else if (e.form === 'column') m *= 1.15;
          m *= f;
          // saldıran da düşmanına önünü dönmemişse zayıf vurur
          const fa = flankFactor(a, e);
          if (fa > 1 && a.beh !== 'guardflank') m *= fa > 2 ? 0.35 : 0.6;
          if (f > 1 && !e.fleeing && e.state === 'ok') { const g = (e.disciplined ? 0.6 : 1) * (e.beh === 'guardflank' ? 0.3 : 1); e.morIn += (f - 1) * 5 * DT * g; e.disorder = Math.min(1, e.disorder + (f - 1) * 0.05 * DT * g); }
          m *= 1 + e.disorder;
          m *= 1 - 0.55 * a.fatigue;
          m *= 1 - 0.45 * a.disorder;
          if (e.tr.hill && !a.tr.hill) m *= 0.75;
          { const hp = S.L.points && S.L.points.hill; if (hp && hp.fort && !S.hillEmptied && e.side === 1 && Math.hypot(e.x - hp.x, e.y - hp.y) < (hp.r || 220)) m *= hp.fort; }
          if (isCav(a) && (a.tr.forest || a.tr.marsh)) m *= 0.6;
          if (e.yielding) m *= 0.55;
          if (e.beh === 'bait') m *= 0.7;
          if (e.beh === 'wagonfort') m *= 0.55;
          if (e.beh === 'stakes' && isCav(a) && f === 1) m *= 0.45;
          if (a.fleeing) m *= 0.25;
          if (a.state === 'rout') m *= 0.15;
          if (e.state === 'rout') m *= 1.9;
          if (e.fleeing) m *= 1.25;
          if (S.flags.water && S.flags.water.side !== a.side) m *= 0.8;
          m *= DT * (S.L.lethal || 1);
          e.dmgIn += m;
          e.morIn += (m / eff(e.men)) * 100 * KMOR * (f > 1 ? f * 0.9 : 1) * moraleMul(e);
          a.kills += m;
        }
      }
      // atış
      if (a.T.range && a.state === 'ok' && !a.engaged.length && !a.fleeing || (a.fleeing && a.type === 'lcav')) {
        if (a.state !== 'ok' || a.engaged.length) continue;
        a.shotT -= DT;
        const t = nearestEnemy(S, a);
        if (t) {
          const d = hyp(t.x - a.x, t.y - a.y);
          const moving = a.goal && hyp(a.goal.x - a.x, a.goal.y - a.y) > 5;
          if (d < a.T.range + t.r && !(a.type === 'art' && moving)) {
            let m = eff(a.men) * a.T.shoot * KR * a.smul * (1 - 0.45 * d / a.T.range) * t.T.armour;
            if (moving) m *= a.type === 'lcav' ? 0.85 : 0.55;
            if (a.type === 'art' && (t.type === 'inf' || t.type === 'hinf')) m *= 1.2;
            if (a.beh === 'wagonfort') m *= 1.55;
            if (t.engaged.length) m *= 0.6;
            if (t.tr.forest) m *= 0.5;
            if (t.tr.hill && !a.tr.hill) m *= 0.85;
            m *= 1 + 0.5 * t.disorder;
            m *= DT * (S.L.lethalShot || S.L.lethal || 1);
            t.dmgIn += m;
            t.morIn += (m / eff(t.men)) * 100 * KMOR * (a.type === 'art' ? 2.4 : 1.05) * moraleMul(t);
            a.lastShot = t; a.fired += DT;
            if (a.shotT <= 0) { a.shotT = a.type === 'art' ? 1.4 : 0.35; S.fx.push({ k: a.type === 'art' ? 'shot' : (a.type === 'jan' ? 'musket' : 'arrow'), x: a.x, y: a.y, tx: t.x, ty: t.y, t: S.t, side: a.side }); }
          } else a.lastShot = null;
        } else a.lastShot = null;
      }
    }
    // çevresel yıpranma
    const wf = S.flags.water, ff = S.flags.fire;
    for (const u of U) {
      if (u.state !== 'ok') continue;
      if (wf && wf.side !== u.side) { u.dmgIn += u.men * 0.005 * DT; u.morIn += 2.0 * DT; u.fatigue = Math.min(1, u.fatigue + 0.03 * DT); }
      if (ff && ff.side !== u.side) { u.dmgIn += u.men * 0.004 * DT; u.morIn += 1.8 * DT; u.disorder = Math.min(1, u.disorder + 0.02 * DT); }
    }
    // uygula
    const routed = [];
    for (const u of U) {
      if (u.state === 'gone') { u.dmgIn = 0; u.morIn = 0; continue; }
      u.men = Math.max(0, u.men - u.dmgIn);
      if (u.state === 'ok') {
        u.morale -= u.morIn;
        if (!u.engaged.length && u.morIn < 0.01 && !u.fleeing) u.morale = Math.min(u.morale0 * 0.9, u.morale + 1.0 * DT);
        if (u.morale <= 0 || u.men < u.men0 * 0.22) routed.push(u);
      }
      u.dmgIn = 0; u.morIn = 0;
      u.chargeT = Math.max(0, u.chargeT - DT);
      if (u.noCharge) u.noCharge = Math.max(0, u.noCharge - DT);
      if (!u.pursuing && !u.engaged.length) u.disorder = Math.max(0, u.disorder - 0.035 * DT);
      // kalabalık sıkışması
      if (u.engaged.length && u.state === 'ok') {
        let c = 0;
        for (const v of U) if (v !== u && v.side === u.side && v.state === 'ok' && hyp(v.x - u.x, v.y - u.y) < (u.r + v.r) * 1.25) c++;
        if (c >= 2) u.disorder = Math.min(1, u.disorder + 0.03 * (c - 1) * DT);
      }
      // yorgunluk
      if (u.tr && u.tr.mud && isHeavy(u)) u.fatigue = Math.min(1, u.fatigue + (u.engaged.length ? 0.03 : 0.04) * DT);
      else if (!S.flags.water || S.flags.water.side === u.side) u.fatigue = Math.max(0, u.fatigue - 0.006 * DT);
    }
    for (const u of routed) rout(S, u);
    // hareket
    for (const u of U) {
      if (u.state === 'gone') continue;
      const lockMelee = u.engaged.length && u.state === 'ok' && !u.fleeing && !(u.beh === 'withdraw');
      let mv = false;
      if (u.goal && !lockMelee) {
        const dx = u.goal.x - u.x, dy = u.goal.y - u.y, d = hyp(dx, dy);
        if (d > 1) {
          let sp = u.T.speed * (u.spdMul || 1) * u.goal.spd * terrainSpeed(S, u) * (1 - 0.45 * u.fatigue) * formSpeed(u);
          if (u.side === 0 && u.pace === 'run' && u.state === 'ok') { sp *= 1.35; u.fatigue = Math.min(1, u.fatigue + 0.05 * DT); }
          if (u.state === 'rout') sp = u.T.speed * 1.0 * terrainSpeed(S, u);
          const s = Math.min(d, sp * DT);
          u.x += dx / d * s; u.y += dy / d * s;
          mv = s > u.T.speed * 0.5 * DT;
          if (!u.yielding) turnTo(u, Math.atan2(dy, dx));
        }
      }
      if (lockMelee || !mv) {
        // en yakın düşmana dön
        const o = u.engaged[0] || (u.lastShot && u.lastShot.state !== 'gone' ? u.lastShot : null) || (u.target && u.target.state === 'ok' ? u.target : null);
        if (o && !u.yielding) turnTo(u, Math.atan2(o.y - u.y, o.x - u.x));
      }
      u.moving = mv ? u.moving + DT : 0;
    }
    // ayrışma
    for (let i = 0; i < U.length; i++) {
      const a = U[i]; if (a.state === 'gone') continue;
      for (let j = i + 1; j < U.length; j++) {
        const b = U[j]; if (b.state === 'gone') continue;
        if ((a.hidden && !a.revealed) !== (b.hidden && !b.revealed) && a.side !== b.side) continue;
        if (a.state === 'rout' || b.state === 'rout') { if (a.side === b.side) continue; }
        const dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy) || 0.01;
        const min = a.side === b.side ? (a.r + b.r) * 0.92 : (a.r + b.r);
        if (d < min) {
          const p = (min - d) / 2, nx = dx / d, ny = dy / d;
          const wa = a.yielding || a.fleeing ? 0.3 : 0.5, wb = 1 - wa;
          // yanlara itiş daha kolay
          a.x -= nx * p * wa * 2; a.y -= ny * p * wa * 2;
          b.x += nx * p * wb * 2 * (b.yielding || b.fleeing ? 0.6 : 1); b.y += ny * p * wb * 2 * (b.yielding || b.fleeing ? 0.6 : 1);
        }
      }
    }
    for (const u of U) {
      if (u.state === 'gone') continue;
      if (u.state !== 'rout' && u.beh !== 'withdraw') { u.x = clamp(u.x, 20, W - 20); u.y = clamp(u.y, 20, HGT - 20); }
      else u.x = clamp(u.x, 10, W - 10);
      if (u.tr && u.tr.lake) { const t = u.tr.lake; const dx = u.x - t.x, dy = u.y - t.y; const k = 1 / Math.sqrt((dx * dx) / (t.rx * t.rx) + (dy * dy) / (t.ry * t.ry)); u.x = t.x + dx * k * 1.01; u.y = t.y + dy * k * 1.01; }
      if (u.y < -150 || u.y > HGT + 150) { if (u.state === 'rout' || u.beh === 'withdraw') { u.state = 'gone'; u.goneT = S.t; } }
    }
    endCheck(S);
  }
  const FS = { line: 1, column: 1.3, wedge: 1.05, crescent: 0.85 };
  function formSpeed(u) { return u.side === 0 ? (FS[u.form] || 1) : 1; }
  function turnTo(u, a) {
    const d = angDiff(u.facing, a), mx = u.T.turn * DT;
    u.facing += clamp(d, -mx, mx);
  }
  function rout(S, u) {
    if (u.state !== 'ok') return;
    u.state = 'rout'; u.routT = S.t; u.fleeing = false; u.hidden = false; u.yielding = false;
    S.log.push({ t: S.t, side: u.side, kind: 'rout', u: u.id, name: u.name, commander: u.commander });
    for (const v of S.units) {
      if (v === u || v.side !== u.side || v.state !== 'ok') continue;
      if (u.commander) v.morale -= 45 * (v.disciplined ? 0.6 : 1);
      else if (hyp(v.x - u.x, v.y - u.y) < 280) v.morale -= 10 * (v.steady ? 0.6 : 1);
    }
  }
  H.rout = rout;

  function strength(S, side) {
    let m = 0;
    for (const u of S.units) if (u.side === side && u.state === 'ok') m += u.men;
    return m;
  }
  H.strength = strength;
  function losses(S, side) {
    let l = 0;
    for (const u of S.units) if (u.side === side) l += u.men0 - u.men;
    return l / S.men0[side];
  }
  function endCheck(S) {
    if (S.t < 3) return;
    const p = strength(S, 0) / S.men0[0], e = strength(S, 1) / S.men0[1];
    const ecmd = S.units.find((u) => u.side === 1 && u.commander);
    const pcmd = S.units.find((u) => u.side === 0 && u.commander);
    let res = null;
    const thr = S.L.breakAt || 0.3;
    if (e < thr) res = { win: true, reason: 'rout' };
    else if (ecmd && ecmd.state !== 'ok') res = { win: true, reason: 'cmd' };
    else if (p < thr) res = { win: false, reason: 'rout' };
    else if (pcmd && pcmd.state !== 'ok') res = { win: false, reason: 'cmd' };
    else if (S.t >= (S.L.tmax || TMAX)) res = (S.L.timeWin && losses(S, 0) < losses(S, 1) * S.L.timeWin) ? { win: true, reason: 'hold' } : { win: false, reason: 'time' };
    if (res && !S.endT) { S.endT = S.t; S.pendingRes = res; }
    if (S.endT && (S.t - S.endT > 2.2 || S.t >= (S.L.tmax || TMAX) + 2.3)) {
      const r = S.pendingRes;
      r.t = S.endT; r.loss = losses(S, 0); r.eloss = losses(S, 1);
      r.tactic = !!(r.win && S.L.tactic && S.L.tactic(S, H)); r.script = S.script;
      S.result = r; S.ended = true;
    }
  }

  function run(L, plan, maxSteps) {
    const S = create(L, plan);
    let n = 0;
    while (!S.ended && n++ < (maxSteps || 200000)) step(S);
    return S;
  }

  H.U = (S, id) => S.units.find((u) => u.side === 0 && u.id === id);
  H.E = (S, id) => S.units.find((u) => u.side === 1 && u.id === id);
  H.arrived = (S, id) => { const u = H.U(S, id); return !!u && !(u.pending && u.pending.length) && u.beh === 'goto' && u.path && u.pi >= u.path.length; };
  H.Sim = { create, step, run, losses, strength, findGap, issue, applyOrder };
})(globalThis.Hamle = globalThis.Hamle || {});
