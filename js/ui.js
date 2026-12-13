/* HAMLE — arayüz: menü, giriş, planlama, hücum, sonuç, tarih kartı, meydan okuma */
(function (H) {
  'use strict';
  const R = H.R, A = H.Audio;
  const $ = (s, el) => (el || document).querySelector(s);
  const KEY = 'hamle.v1';
  const fmt = (n) => Math.round(n).toLocaleString('tr-TR');
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

  // ---------- kayıt ----------
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  const P = Object.assign({ levels: {}, rev: {}, sound: true, name: '', seenHelp: false }, load());
  function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* gizli mod vb. */ } }
  const rec = (L) => { const b = L.reverseOf ? P.rev : P.levels; return (b[L.id] = b[L.id] || { won: false, stars: 0, bestLoss: null, medal: false, fails: 0, plays: 0 }); };
  const mainIndex = (L) => H.LEVELS.indexOf(L.reverseOf ? H.LEVELS.find((x) => x.id === L.reverseOf) : L);
  const unlocked = (i) => i === 0 || !!(P.levels[H.LEVELS[i - 1].id] && P.levels[H.LEVELS[i - 1].id].won);
  function findLevel(id) {
    for (const L of H.LEVELS) { if (L.id === id) return L; if (L.reverse && L.reverse.id === id) return L.reverse; }
    return null;
  }

  const UI = H.UI = { P };
  const cur = { screen: null, L: null, plan: null, S: null, sel: null, pend: null, battle: null, frame: null, plans: {}, challenge: null };
  UI.cur = cur;

  // ---------- iskelet ----------
  let el = {};
  function setTop(html) { el.top.innerHTML = html || ''; el.top.hidden = !html; }
  function setBottom(html, cls) { el.bottom.innerHTML = html || ''; el.bottom.hidden = !html; el.bottom.className = cls || ''; }
  function setPage(html, cls) { el.page.innerHTML = html || ''; el.page.hidden = !html; el.page.className = cls || ''; el.page.scrollTop = 0; }
  function showStage(v) { el.stage.hidden = !v; if (v) requestAnimationFrame(() => R.resize()); }
  function modal(html, cls) {
    el.modal.innerHTML = `<div class="sheet ${cls || ''}">${html}</div>`;
    el.modal.hidden = false;
    requestAnimationFrame(() => el.modal.classList.add('in'));
  }
  function closeModal() { el.modal.classList.remove('in'); el.modal.hidden = true; el.modal.innerHTML = ''; }
  function on(root, sel, fn) { root.querySelectorAll(sel).forEach((b) => b.addEventListener('click', (e) => { A.init(); A.click(); fn(e, b); })); }
  const recent = {};
  function toast(text, kind, ms) {
    const now = Date.now();
    if (recent[text] && now - recent[text] < 3500) return;
    recent[text] = now;
    const t = document.createElement('div');
    t.className = 'toast ' + (kind || '');
    t.textContent = text;
    el.toasts.appendChild(t);
    while (el.toasts.children.length > 2) el.toasts.firstChild.remove();
    requestAnimationFrame(() => t.classList.add('in'));
    setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 400); }, ms || 2600);
  }
  UI.toast = toast;
  const stars = (n, max) => { let s = ''; for (let i = 0; i < (max || 3); i++) s += `<i class="st ${i < n ? 'on' : ''}">★</i>`; return s; };
  const soundIcon = () => P.sound ? '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6" fill="none"/></svg>';
  function toggleSound() { P.sound = !P.sound; save(); A.setOn(P.sound); document.querySelectorAll('.snd').forEach((b) => (b.innerHTML = soundIcon())); if (P.sound && cur.screen === 'battle' && cur.battle && !cur.battle.S.ended) A.startDrums(); }

  // ---------- MENÜ ----------
  function menu() {
    cur.screen = 'menu'; cur.frame = null; stopBattle(); R.stopReveal();
    showStage(false); setTop(''); setBottom(''); closeModal();
    let rows = '';
    H.LEVELS.forEach((L, i) => {
      const r = P.levels[L.id] || {};
      const open = unlocked(i);
      rows += `<button class="lv ${open ? '' : 'locked'} ${r.won ? 'won' : ''}" data-id="${L.id}" ${open ? '' : 'aria-disabled="true"'}>
        <span class="num">${ROMAN[i]}</span>
        <span class="lvt"><b>${L.title}</b><small>${L.year} · ${L.you}</small></span>
        <span class="lvs">${open ? stars(r.stars || 0) : '<i class="lock"></i>'}${r.medal ? '<i class="medal" title="Tarihten İyi"></i>' : ''}</span>
      </button>`;
      if (L.reverse && r.stars === 3) {
        const rr = P.rev[L.reverse.id] || {};
        rows += `<button class="lv rev ${rr.won ? 'won' : ''}" data-id="${L.reverse.id}">
          <span class="num">✦</span>
          <span class="lvt"><b>Tarihi Yeniden Yaz</b><small>${L.reverse.you} olarak</small></span>
          <span class="lvs">${rr.won ? '<i class="seal">Kurgu</i>' : ''}</span>
        </button>`;
      }
    });
    const total = H.LEVELS.reduce((a, L) => a + ((P.levels[L.id] || {}).stars || 0), 0);
    setPage(`
      <div class="menu">
        <header class="brand">
          <div class="crest"><svg viewBox="0 0 64 64"><path d="M32 4l6 14 15 2-11 10 3 15-13-7-13 7 3-15L11 20l15-2z" fill="none"/><circle cx="32" cy="28" r="5"/></svg></div>
          <h1>HAMLE</h1>
          <p>Tarihi Değiştiren Dâhi Taktikler</p>
          <div class="rule"></div>
        </header>
        <div class="levels">${rows}</div>
        <footer class="mfoot">
          <span class="tally">${stars(1, 1)} ${total} / ${H.LEVELS.length * 3}</span>
          <button class="ghost sm" data-a="help">Nasıl oynanır?</button>
          <button class="icon snd" data-a="snd" aria-label="Ses">${soundIcon()}</button>
        </footer>
      </div>`, 'pg-menu');
    on(el.page, '.lv:not(.locked)', (e, b) => intro(findLevel(b.dataset.id)));
    on(el.page, '.lv.locked', () => toast('Bu bölüm, bir önceki savaşı kazanınca açılır.', 'gold'));
    on(el.page, '[data-a=help]', help);
    on(el.page, '[data-a=snd]', toggleSound);
    if (!P.seenHelp) { P.seenHelp = true; save(); setTimeout(help, 350); }
  }

  function help() {
    modal(`
      <h2>Nasıl oynanır?</h2>
      <ol class="steps">
        <li><b>Planla.</b> Birliklerini haritada sürükleyip altın çemberlere bırak. Göz işaretli noktalar gizlidir; orada bekleyen birliği düşman görmez.</li>
        <li><b>Emir ver.</b> Bir birliğe dokun, alttaki emir kartlarından birini seç. Her kart işe yaramaz; bazıları yanıltmak için oradadır.</li>
        <li><b>Hücum.</b> Savaş kendiliğinden işler. Sen yalnızca izlersin; plan iyiyse sonuç da iyi olur.</li>
        <li><b>Yıldızlar.</b> Kazanmak bir yıldız, az kayıpla kazanmak iki, tarihte gerçekten kullanılan hamleyi bulmak üç yıldız.</li>
      </ol>
      <button class="primary wide" data-a="ok">Anladım</button>`);
    on(el.modal, '[data-a=ok]', closeModal);
  }

  // ---------- GİRİŞ ----------
  function intro(L) {
    cur.screen = 'intro'; cur.L = L; stopBattle(); R.stopReveal(); closeModal();
    setPage('');
    showStage(true);
    R.setLevel(L);
    cur.plan = cur.plans[L.id] || { place: {}, cards: {} };
    cur.S = H.Sim.create(L, cur.plan);
    cur.frame = (dt) => R.draw(cur.S.units, cur.S, dt, { mode: 'static', labels: true });
    const rev = !!L.reverseOf;
    const i = mainIndex(L);
    setTop(`<button class="back" data-a="menu" aria-label="Menü">‹</button><div class="tt"><small>${rev ? 'TARİHİ YENİDEN YAZ' : 'BÖLÜM ' + ROMAN[i]}</small><b>${L.title.replace(' — Tarihi Yeniden Yaz', '')}</b></div><button class="icon snd" data-a="snd">${soundIcon()}</button>`);
    const f = L.forces;
    const ch = cur.challenge && cur.challenge.l === L.id ? `<div class="chal">${chalText(cur.challenge)}</div>` : '';
    setBottom(`
      <div class="intro">
        ${ch}
        <p class="when">${L.date} · ${L.place}</p>
        <div class="sides"><div class="you"><small>Sen</small><b>${L.you}</b><em>${L.youSide}</em></div><div class="vs">karşı</div><div class="foe"><small>Karşında</small><b>${L.foe}</b><em>${L.foeSide}</em></div></div>
        <p class="lead">${L.intro}</p>
        <div class="forces"><div class="fb"><span class="fy" style="width:${Math.round(f.ratio * 100)}%"></span></div><div class="fl"><span>${f.you}</span><span>${f.foe}</span></div></div>
        <button class="primary wide" data-a="plan">Plana geç</button>
      </div>`, 'sheet-b');
    on(el.top, '[data-a=menu]', menu); on(el.top, '[data-a=snd]', toggleSound);
    on(el.bottom, '[data-a=plan]', planScreen);
  }

  // ---------- PLANLAMA ----------
  const behText = { hold: 'yerinde bekler, menzildeki düşmana ateş eder', advance: 'en yakın düşmana yürür', skirmish: 'atlı okçu usulüyle mesafe koruyarak ok atar' };
  function planScreen() {
    const L = cur.L;
    cur.screen = 'plan'; cur.sel = null; cur.pend = null; stopBattle(); R.stopReveal(); closeModal(); setPage('');
    showStage(true);
    rebuildPlanState();
    cur.frame = (dt) => {
      const occ = {}; for (const u of L.player) occ[H.slotOf(cur.plan, L, u.id)] = true;
      R.selected = cur.sel;
      R.draw(cur.S.units, cur.S, dt, { mode: 'plan', slots: L.slots, occupied: occ });
    };
    setTop(`<button class="back" data-a="intro" aria-label="Geri">‹</button><div class="tt"><small>PLANLAMA</small><b>${L.title.replace(' — Tarihi Yeniden Yaz', '')}</b></div><button class="icon snd" data-a="snd">${soundIcon()}</button>`);
    setBottom(`<div class="plan"><div class="info"></div><div class="hand"></div><div class="row"><button class="ghost" data-a="reset">Sıfırla</button><button class="primary go" data-a="go">Hücum</button></div></div>`, 'sheet-b');
    on(el.top, '[data-a=intro]', () => intro(L)); on(el.top, '[data-a=snd]', toggleSound);
    on(el.bottom, '[data-a=go]', startBattle);
    on(el.bottom, '[data-a=reset]', () => { cur.plan = { place: {}, cards: {} }; cur.plans[L.id] = cur.plan; cur.sel = null; cur.pend = null; rebuildPlanState(); renderPlanUI(); });
    renderPlanUI();
  }
  function rebuildPlanState() { cur.S = H.Sim.create(cur.L, cur.plan); cur.plans[cur.L.id] = cur.plan; }
  function handState() {
    const L = cur.L, used = {};
    const chips = L.cards.map((c, i) => ({ c, i, unit: null }));
    for (const u of L.player) {
      const c = cur.plan.cards[u.id];
      if (!c) continue;
      const chip = chips.find((x) => x.c === c && !x.unit);
      if (chip) chip.unit = u;
    }
    return chips;
  }
  const allowed = (c, u) => { const d = H.CARDS[c]; return !d.types || d.types.includes(u.type); };
  function renderPlanUI() {
    const L = cur.L, info = $('.info', el.bottom), hand = $('.hand', el.bottom);
    if (!info) return;
    const selU = cur.sel ? L.player.find((u) => u.id === cur.sel) : null;
    const selE = cur.selE ? cur.S.units.find((u) => u.side === 1 && u.id === cur.selE) : null;
    if (cur.pend != null) {
      const c = L.cards[cur.pend], d = H.CARDS[c];
      info.innerHTML = `<b class="cn">${d.name}</b><p>${d.desc}</p><p class="hint-l">Şimdi bu emri verecek birliğe dokun.${d.types ? ' <i>Yalnızca: ' + d.types.map((t) => H.TYPES[t].label).join(', ') + '</i>' : ''}</p>`;
    } else if (selU) {
      const c = cur.plan.cards[selU.id];
      const beh = selU.ai || L.defaultBeh || 'hold';
      info.innerHTML = `<b>${selU.name}</b><span class="meta">${H.TYPES[selU.type].label} · ${fmt(selU.men)} asker</span>` +
        (c ? `<p><span class="tag">${H.CARDS[c].name}</span> ${H.CARDS[c].desc}</p>` : `<p class="muted">Emir yok: ${behText[beh] || 'kendi bildiğini yapar'}. Aşağıdan bir emir kartı seç.</p>`);
    } else if (selE) {
      info.innerHTML = `<b class="foe">${selE.name}</b><span class="meta">${H.TYPES[selE.type].label} · ${fmt(selE.men0)} asker${selE.commander ? ' · Komutan' : ''}</span><p class="muted">${selE.commander ? 'Komutan kaçarsa ordusu dağılır.' : 'Düşman birliği.'}</p>`;
    } else {
      info.innerHTML = `<p class="muted">Birliklerini sürükleyip altın çemberlere yerleştir. Sonra bir birliğe dokun ve ona bir emir kartı ver.</p>`;
    }
    const chips = handState();
    hand.innerHTML = chips.map((x) => {
      const d = H.CARDS[x.c];
      const dim = selU && !allowed(x.c, selU) ? 'dim' : '';
      const mine = selU && x.unit && x.unit.id === selU.id ? 'mine' : '';
      return `<button class="card ${x.unit ? 'used' : ''} ${dim} ${mine} ${cur.pend === x.i ? 'pend' : ''}" data-i="${x.i}"><b>${d.name}</b><small>${x.unit ? '→ ' + x.unit.short : (d.types ? d.types.map((t) => H.TYPES[t].label).join(', ') : 'Her birlik')}</small></button>`;
    }).join('');
    hand.querySelectorAll('.card').forEach((b) => b.addEventListener('click', () => { A.init(); tapCard(+b.dataset.i); }));
  }
  function tapCard(i) {
    const L = cur.L, chips = handState(), chip = chips[i];
    const selU = cur.sel ? L.player.find((u) => u.id === cur.sel) : null;
    if (selU) {
      if (chip.unit && chip.unit.id === selU.id) { delete cur.plan.cards[selU.id]; A.click(); }
      else if (!allowed(chip.c, selU)) { toast(`“${H.CARDS[chip.c].name}” emri ${H.TYPES[selU.type].label.toLowerCase()} için değil.`, 'warn'); return; }
      else { if (chip.unit) delete cur.plan.cards[chip.unit.id]; cur.plan.cards[selU.id] = chip.c; A.card(); }
      rebuildPlanState(); renderPlanUI(); return;
    }
    if (chip.unit) { cur.sel = chip.unit.id; cur.pend = null; A.click(); renderPlanUI(); return; }
    cur.pend = cur.pend === i ? null : i; A.click();
    renderPlanUI();
  }
  function assignPending(u) {
    const L = cur.L, chips = handState(), chip = chips[cur.pend];
    if (!allowed(chip.c, u)) { toast(`“${H.CARDS[chip.c].name}” emri ${H.TYPES[u.type].label.toLowerCase()} için değil.`, 'warn'); return; }
    if (chip.unit) delete cur.plan.cards[chip.unit.id];
    cur.plan.cards[u.id] = chip.c; cur.pend = null; cur.sel = u.id; A.card();
    rebuildPlanState(); renderPlanUI();
  }

  // işaretçi (sürükle-bırak)
  let drag = null;
  function hit(wx, wy, side) {
    let best = null, bd = 1e9;
    for (const u of cur.S.units) {
      if (u.side !== side || u.state === 'gone') continue;
      if (side === 1 && u.hidden && !u.revealed) continue;
      const d = Math.hypot((u.x - wx) / 1.4, u.y - wy);
      const lim = Math.max(u.r * 1.25, 26 / R.s);
      if (d < lim && d < bd) { bd = d; best = u; }
    }
    return best;
  }
  function nearestSlot(wx, wy) {
    let best = null, bd = 1e9;
    for (const s of cur.L.slots) { const d = Math.hypot(s.x - wx, s.y - wy); if (d < bd) { bd = d; best = s; } }
    return bd < Math.max(110, 40 / R.s) ? best : null;
  }
  function pdown(e) {
    if (cur.screen !== 'plan') return;
    A.init();
    const r = el.cv.getBoundingClientRect();
    const w = R.toWorld(e.clientX - r.left, e.clientY - r.top);
    const u = hit(w.x, w.y, 0);
    drag = { sx: e.clientX, sy: e.clientY, u, moved: false, w };
    if (u) el.cv.setPointerCapture(e.pointerId);
  }
  function pmove(e) {
    if (!drag || cur.screen !== 'plan') return;
    const r = el.cv.getBoundingClientRect();
    const w = R.toWorld(e.clientX - r.left, e.clientY - r.top);
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) drag.moved = true;
    if (drag.moved && drag.u) {
      const su = cur.S.units.find((x) => x.side === 0 && x.id === drag.u.id);
      su.x = w.x; su.y = w.y;
      R.dragging = su;
      const s = nearestSlot(w.x, w.y);
      R.hoverSlot = s ? s.id : null;
    }
  }
  function pup(e) {
    if (!drag || cur.screen !== 'plan') { drag = null; return; }
    const L = cur.L;
    if (drag.moved && drag.u) {
      const s = R.hoverSlot && L.slots.find((x) => x.id === R.hoverSlot);
      if (s) {
        const from = H.slotOf(cur.plan, L, drag.u.id);
        const other = H.unitAt(cur.plan, L, s.id);
        if (other && other.id !== drag.u.id) cur.plan.place[other.id] = from;
        cur.plan.place[drag.u.id] = s.id;
        A.place();
      }
      cur.sel = drag.u.id; cur.selE = null;
      rebuildPlanState(); renderPlanUI();
    } else if (!drag.moved) {
      const u = drag.u;
      if (u) {
        if (cur.pend != null) assignPending(L.player.find((x) => x.id === u.id));
        else { cur.sel = cur.sel === u.id ? null : u.id; cur.selE = null; A.click(); renderPlanUI(); }
      } else {
        const e1 = hit(drag.w.x, drag.w.y, 1);
        cur.selE = e1 ? e1.id : null; cur.sel = null;
        if (cur.pend == null || e1) cur.pend = null;
        renderPlanUI();
      }
    }
    R.dragging = null; R.hoverSlot = null; drag = null;
  }

  // ---------- HÜCUM ----------
  function startBattle() {
    const L = cur.L;
    cur.screen = 'battle'; closeModal(); setPage(''); R.stopReveal();
    showStage(true);
    cur.sel = null; R.selected = null;
    const S = H.Sim.create(L, cur.plan);
    R.resetDots();
    const r = rec(L); r.plays = (r.plays || 0) + 1; save();
    cur.battle = { S, acc: 0, speed: cur.battle ? cur.battle.speed : 1, logN: 0, shown: false, endWait: 0, seen: {}, plan: JSON.parse(JSON.stringify(cur.plan)) };
    setTop(`<div class="hud"><div class="hs you"><small>${L.youSide}</small><div class="bar"><span></span></div></div><div class="clock">0:00</div><div class="hs foe"><small>${L.foeSide}</small><div class="bar"><span></span></div></div></div>`);
    setBottom(`<div class="ctrl"><button class="ghost" data-a="plan">‹ Plan</button><button class="ghost" data-a="replay">↺ Baştan</button><button class="ghost spd" data-a="spd">${cur.battle.speed}×</button><button class="icon snd" data-a="snd">${soundIcon()}</button></div>`, 'bar-b');
    on(el.bottom, '[data-a=plan]', () => { stopBattle(); planScreen(); });
    on(el.bottom, '[data-a=replay]', () => { stopBattle(); startBattle(); });
    on(el.bottom, '[data-a=spd]', (e, b) => { cur.battle.speed = cur.battle.speed === 1 ? 2 : 1; b.textContent = cur.battle.speed + '×'; });
    on(el.bottom, '[data-a=snd]', toggleSound);
    A.init(); A.horn(); A.startDrums(L.tempo || 92);
    toast('Hücum!', 'gold', 1400);
    cur.frame = battleFrame;
  }
  function stopBattle() { A.stopDrums(); }
  function battleFrame(dt) {
    const B = cur.battle; if (!B) return;
    const S = B.S;
    if (!S.ended) {
      B.acc += dt * B.speed;
      let n = 0;
      while (B.acc >= H.DT && n < 16 && !S.ended) { H.Sim.step(S); B.acc -= H.DT; n++; }
      processLog(B);
    }
    R.draw(S.units, S, Math.min(0.1, dt * B.speed), { mode: 'battle' });
    const a = H.Sim.strength(S, 0) / S.men0[0], b = H.Sim.strength(S, 1) / S.men0[1];
    const bars = el.top.querySelectorAll('.bar span');
    if (bars.length) { bars[0].style.width = (a * 100).toFixed(1) + '%'; bars[1].style.width = (b * 100).toFixed(1) + '%'; }
    const ck = $('.clock', el.top); if (ck) { const t = Math.min(S.t, H.TMAX); ck.textContent = Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); }
    if (S.ended && !B.shown) { B.endWait += dt; if (B.endWait > 0.7) { B.shown = true; result(); } }
  }
  function uname(S, id, side) { const u = S.units.find((x) => x.id === id && (side == null || x.side === side)); return u ? u.short : ''; }
  function processLog(B) {
    const S = B.S;
    while (B.logN < S.log.length) {
      const e = S.log[B.logN++];
      const nm = e.u ? uname(S, e.u, e.side) : '';
      const k = e.kind + ':' + (e.u || e.id || '') + ':' + e.side;
      if (e.kind === 'charge') { A.hooves(); continue; }
      if (B.seen[k] && e.kind !== 'rout') continue;
      B.seen[k] = 1;
      const sd = e.side === 0 ? 'you' : e.side === 1 ? 'foe' : 'gold';
      let t = null;
      switch (e.kind) {
        case 'ambush': t = `Pusu! ${nm} gizlendiği yerden çıktı.`; break;
        case 'feint': t = `${nm} kaçıyormuş gibi geri çekiliyor…`; break;
        case 'rally': t = `${nm} toparlandı, geri dönüyor!`; break;
        case 'pincer': t = `Kıskaç kapanıyor: ${nm} yandan vuruyor.`; break;
        case 'gap': t = `Hatta boşluk açıldı! ${nm} içeri dalıyor.`; break;
        case 'water': t = `${nm} su kaynağını tuttu.`; break;
        case 'fire': t = 'Çalılar tutuştu; duman rüzgârla yayılıyor.'; break;
        case 'seize': t = `${nm} tepeye yöneldi.`; break;
        case 'stakes': if (!B.seen.stk) { B.seen.stk = 1; t = 'Süvari kazıklara saplandı!'; } break;
        case 'reveal': t = 'Keşif: gizli bir birlik ortaya çıktı.'; break;
        case 'rout': t = e.commander ? `Komutan kaçıyor: ${e.name}!` : `${e.name} dağıldı.`; break;
        case 'event': t = e.text; break;
      }
      if (t) { toast(t, sd, e.kind === 'event' ? 3600 : 2400); if (e.kind === 'event' || e.kind === 'ambush' || e.commander) A.event(); }
    }
  }

  // ---------- SONUÇ ----------
  const reasonText = {
    win: { rout: 'Düşman ordusu dağıldı.', cmd: 'Düşman komutanı savaş alanını terk etti.' },
    loss: { rout: 'Ordun dağıldı.', cmd: 'Komutanın düştü; ordu çözülüyor.', time: 'Akşam çöktü, düşman hâlâ ayakta. Kesin bir sonuç alamadın.' }
  };
  function result() {
    const L = cur.L, B = cur.battle, S = B.S, res = S.result;
    A.stopDrums();
    const r = rec(L);
    const loss = Math.round(res.loss * 100), eloss = Math.round(res.eloss * 100);
    const rev = !!L.reverseOf;
    let st = 0, sol = false, medal = false, newRev = false;
    if (res.win) {
      sol = L.solution ? !!L.solution(B.plan, L) : false;
      st = 1 + (loss <= L.lowLoss ? 1 : 0) + (sol ? 1 : 0);
      medal = !rev && L.history && loss < L.history.lossHist;
      const before = r.stars || 0;
      r.won = true; r.stars = Math.max(before, st); r.medal = r.medal || medal;
      r.bestLoss = r.bestLoss == null ? loss : Math.min(r.bestLoss, loss);
      if (!rev && L.reverse && before < 3 && r.stars === 3) newRev = true;
      A.victory();
    } else { r.fails = (r.fails || 0) + 1; A.defeat(); }
    save();
    cur.last = { win: res.win, loss, st, sol, medal };
    const ch = cur.challenge && cur.challenge.l === L.id ? cur.challenge : null;
    let html = `<div class="res ${res.win ? 'win' : 'lose'}">
      <p class="eyebrow">${L.title.replace(' — Tarihi Yeniden Yaz', '')} · ${L.year}</p>
      <h2>${res.win ? 'Zafer' : 'Yenilgi'}</h2>
      <p class="why">${(res.win ? reasonText.win : reasonText.loss)[res.reason] || ''}</p>`;
    if (res.win) {
      html += `<div class="stars3">${stars(st)}</div>
        <ul class="crit"><li class="${st >= 1 ? 'ok' : ''}">Zafer</li><li class="${loss <= L.lowLoss ? 'ok' : ''}">Kayıp en çok %${L.lowLoss}</li><li class="${sol ? 'ok' : ''}">${rev ? L.solutionLabel : 'Tarihî hamle'}</li></ul>`;
    }
    html += `<div class="nums"><div><small>Kaybın</small><b>%${loss}</b></div><div><small>Düşman kaybı</small><b>%${eloss}</b></div>${!rev && L.history ? `<div><small>Tarihte</small><b>%${L.history.lossHist}</b></div>` : ''}</div>`;
    if (medal) html += `<div class="medalrow"><i class="medal big"></i><div><b>Tarihten İyi</b><small>Gerçek savaştakinden daha az kayıp verdin.</small></div></div>`;
    if (ch && res.win) html += `<div class="chal">${ch.n} %${ch.k} kayıpla kazanmıştı. Sen %${loss}: ${loss < ch.k ? '<b>meydan okumayı geçtin!</b>' : loss === ch.k ? '<b>berabere.</b>' : 'bir daha dene.'}</div>`;
    if (newRev) html += `<div class="unlock"><small>Gizli mod açıldı</small><b>Tarihi Yeniden Yaz</b><span>Bu kez ${L.reverse.you} sensin. Kaybeden tarafı zafere taşıyabilir misin?</span></div>`;
    if (res.win && !sol && !rev) html += `<p class="note">Üçüncü yıldız için o gün gerçekten yapılan hamleyi bulmalısın.</p>`;
    if (!res.win) {
      const hi = (r.fails || 0) >= 2 ? 1 : 0;
      html += `<div class="hint"><small>İpucu${hi ? ' · daha açık' : ''}</small><p>${L.hints[hi]}</p></div>`;
    }
    html += `<div class="btns">`;
    if (res.win && !rev) html += `<button class="primary wide" data-a="hist">Gerçekte ne oldu?</button>`;
    if (res.win && rev) html += `<button class="primary wide" data-a="alt">Alternatif tarih</button>`;
    if (!res.win) html += `<button class="primary wide" data-a="plan">Planı değiştir</button>`;
    html += `<div class="row">`;
    if (res.win) html += `<button class="ghost" data-a="share">Arkadaşına meydan oku</button>`;
    html += `<button class="ghost" data-a="${res.win ? 'plan' : 'replay'}">${res.win ? 'Yeniden planla' : 'Tekrar izle'}</button><button class="ghost" data-a="menu">Menü</button></div></div></div>`;
    modal(html, 'res-sheet');
    on(el.modal, '[data-a=hist]', history);
    on(el.modal, '[data-a=alt]', altHistory);
    on(el.modal, '[data-a=plan]', () => { closeModal(); planScreen(); });
    on(el.modal, '[data-a=replay]', () => { closeModal(); startBattle(); });
    on(el.modal, '[data-a=menu]', menu);
    on(el.modal, '[data-a=share]', share);
  }

  // ---------- GERÇEKTE NE OLDU ----------
  function history() {
    const L = cur.L; closeModal();
    cur.screen = 'history'; setPage(''); showStage(true);
    R.setLevel(L);
    const S = H.Sim.create(L, L.best);
    R.startReveal(L.reveal || []);
    cur.frame = (dt) => R.draw(S.units, S, dt, { mode: 'history' });
    const h = L.history, r = rec(L);
    const i = mainIndex(L), next = H.LEVELS[i + 1];
    setTop(`<button class="back" data-a="menu" aria-label="Menü">‹</button><div class="tt"><small>GERÇEKTE NE OLDU</small><b>${L.title} · ${L.year}</b></div><button class="icon" data-a="again" aria-label="Tekrar oynat">↺</button>`);
    setBottom(`<div class="hist">
      <p class="when">${L.date} · ${L.place}</p>
      <p class="body">${h.text}</p>
      <p class="simp">${h.simplified}</p>
      <div class="cmp"><div><small>Tarihte</small><b>${h.lossText}</b></div><div><small>Senin en iyin</small><b>%${r.bestLoss != null ? r.bestLoss : '–'} kayıp ${r.medal ? '<i class="medal"></i>' : ''}</b></div></div>
      <div class="row">${next ? `<button class="primary" data-a="next">Sonraki: ${next.title}</button>` : `<button class="primary" data-a="menu">Seferi tamamla</button>`}<button class="ghost" data-a="menu">Menü</button></div>
    </div>`, 'sheet-b tall');
    on(el.top, '[data-a=menu]', menu);
    on(el.top, '[data-a=again]', () => R.startReveal(L.reveal || []));
    on(el.bottom, '[data-a=menu]', () => { if (!next) toast('Sekiz savaşın hepsi tamam. Şimdi yıldızların peşine düş.', 'gold', 3200); menu(); });
    on(el.bottom, '[data-a=next]', () => intro(next));
  }
  function altHistory() {
    const L = cur.L; closeModal();
    modal(`<div class="alt">
      <p class="eyebrow">Alternatif Tarih</p>
      <h2>${L.you} kazansaydı</h2>
      <div class="fiction">Bu bölüm bir kurgudur; gerçekte böyle olmadı.</div>
      <p class="body">${L.alt}</p>
      <div class="row"><button class="ghost" data-a="share">Arkadaşına meydan oku</button><button class="primary" data-a="menu">Menü</button></div>
    </div>`, 'alt-sheet');
    on(el.modal, '[data-a=menu]', menu);
    on(el.modal, '[data-a=share]', share);
  }

  // ---------- MEYDAN OKUMA ----------
  function b64e(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function b64d(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); }
  function chalText(c) {
    const L = findLevel(c.l);
    const t = L ? L.title.replace(' — Tarihi Yeniden Yaz', '') : '';
    return `<b>${c.n}</b> ${t}${suffix(t)} %${c.k} kayıpla ${c.s ? stars(c.s) : ''} kazandı. Sen geçebilir misin?`;
  }
  // Türkçe belirtme durumu eki (ünlü uyumu)
  function suffix(w) {
    const v = (w.toLowerCase().match(/[aeıioöuü](?=[^aeıioöuü]*$)/) || ['a'])[0];
    const last = w.slice(-1).toLowerCase();
    const vowelEnd = /[aeıioöuü]/.test(last);
    const e = { a: 'ı', ı: 'ı', o: 'u', u: 'u', e: 'i', i: 'i', ö: 'ü', ü: 'ü' }[v];
    return "'" + (vowelEnd ? 'y' : '') + e;
  }
  function share() {
    const L = cur.L, c = cur.last;
    const go = (name) => {
      const data = { l: L.id, s: c.st, k: c.loss, n: name };
      const url = location.origin + location.pathname + '#m=' + b64e(JSON.stringify(data));
      const text = `${name}, ${L.title.replace(' — Tarihi Yeniden Yaz', '')}${suffix(L.title.replace(' — Tarihi Yeniden Yaz', ''))} %${c.loss} kayıpla kazandı. Sen geçebilir misin?`;
      if (navigator.share) navigator.share({ title: 'HAMLE', text, url }).catch(() => {});
      else if (navigator.clipboard) navigator.clipboard.writeText(text + ' ' + url).then(() => toast('Bağlantı kopyalandı.', 'gold'), () => prompt('Bağlantıyı kopyala:', url));
      else prompt('Bağlantıyı kopyala:', url);
    };
    if (P.name) return go(P.name);
    const prev = el.modal.innerHTML;
    const back = () => { if (cur.screen === 'battle') result(); else closeModal(); };
    modal(`<h2>Adın ne?</h2><p class="muted">Arkadaşın, meydan okumayı kimin gönderdiğini görsün.</p>
      <input id="nm" maxlength="20" autocomplete="given-name" placeholder="Adın" value="">
      <div class="row"><button class="ghost" data-a="x">Vazgeç</button><button class="primary" data-a="ok">Gönder</button></div>`);
    const inp = $('#nm', el.modal); setTimeout(() => inp.focus(), 50);
    on(el.modal, '[data-a=x]', back);
    on(el.modal, '[data-a=ok]', () => { const n = inp.value.trim().slice(0, 20); if (!n) { inp.focus(); return; } P.name = n; save(); back(); go(n); });
  }
  function readChallenge() {
    const m = /#m=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (!m) return null;
    try {
      const c = JSON.parse(b64d(m[1]));
      if (!c || !findLevel(c.l)) return null;
      c.n = String(c.n || 'Bir arkadaşın').replace(/[<>&"]/g, '').slice(0, 20);
      c.k = Math.max(0, Math.min(100, Math.round(+c.k || 0))); c.s = Math.max(0, Math.min(3, Math.round(+c.s || 0)));
      return c;
    } catch (e) { return null; }
  }
  function challengeModal(c) {
    modal(`<p class="eyebrow">Meydan okuma</p><h2>Sıra sende</h2><p class="lead">${chalText(c)}</p>
      <div class="row"><button class="ghost" data-a="x">Menü</button><button class="primary" data-a="ok">Kabul et</button></div>`);
    on(el.modal, '[data-a=x]', () => { closeModal(); });
    on(el.modal, '[data-a=ok]', () => { closeModal(); intro(findLevel(c.l)); });
  }

  // ---------- başlat ----------
  let lastT = 0;
  function loop(ts) {
    const dt = lastT ? Math.min(0.05, (ts - lastT) / 1000) : 0.016;
    lastT = ts;
    if (cur.frame && !el.stage.hidden) cur.frame(dt);
    requestAnimationFrame(loop);
  }
  UI.start = function () {
    el = { top: $('#top'), bottom: $('#bottom'), stage: $('#stage'), cv: $('#cv'), page: $('#page'), modal: $('#modal'), toasts: $('#toasts') };
    R.attach(el.cv);
    A.on = P.sound;
    if (window.ResizeObserver) new ResizeObserver(() => R.resize()).observe(el.stage);
    window.addEventListener('resize', () => R.resize());
    el.cv.addEventListener('pointerdown', pdown);
    el.cv.addEventListener('pointermove', pmove);
    el.cv.addEventListener('pointerup', pup);
    el.cv.addEventListener('pointercancel', () => { drag = null; R.dragging = null; R.hoverSlot = null; });
    el.modal.addEventListener('click', (e) => { if (e.target === el.modal && cur.screen !== 'battle') closeModal(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) A.stopDrums(); else if (cur.screen === 'battle' && cur.battle && !cur.battle.S.ended) A.startDrums(cur.L.tempo || 92); });
    menu();
    const c = readChallenge();
    if (c) { cur.challenge = c; P.seenHelp = true; save(); closeModal(); challengeModal(c); history_clear(); }
    requestAnimationFrame(loop);
  };
  function history_clear() { try { window.history.replaceState(null, '', location.pathname); } catch (e) { /* yok */ } }

  // ---------- test kancaları (görünmez tarayıcı testleri için) ----------
  UI.debug = {
    menu, help, intro: (id) => intro(findLevel(id)), plan: (id, p) => { const L = findLevel(id); cur.L = L; R.setLevel(L); if (p) cur.plan = JSON.parse(JSON.stringify(p)); else cur.plan = { place: {}, cards: {} }; cur.plans[L.id] = cur.plan; planScreen(); },
    select: (uid) => { cur.sel = uid; renderPlanUI(); },
    battle: () => startBattle(),
    advance: (sec) => { const B = cur.battle; const n = Math.round(sec / H.DT); for (let i = 0; i < n && !B.S.ended; i++) H.Sim.step(B.S); processLog(B); },
    finish: () => { const B = cur.battle; while (!B.S.ended) H.Sim.step(B.S); B.endWait = 1; },
    history: () => history(), alt: () => altHistory(), challenge: (c) => challengeModal(c), encode: (o) => '#m=' + b64e(JSON.stringify(o)),
    progress: (p) => { Object.assign(P, p); save(); }, state: () => cur
  };
})(globalThis.Hamle = globalThis.Hamle || {});
