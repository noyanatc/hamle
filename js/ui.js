/* HAMLE 2.0 — arayüz: menü, giriş, planlama, tam komuta savaşı, sonuç, tekrar izleme, eğitim, meydan okuma */
(function (H) {
  'use strict';
  const R = H.R, A = H.Audio;
  const $ = (s, el) => (el || document).querySelector(s);
  const KEY = 'hamle.v1';
  const fmt = (n) => Math.round(n).toLocaleString('tr-TR');
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  const W = H.W;
  H.VERSION = '2.0.0';

  // ---------- kayıt ----------
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  const P = Object.assign({ levels: {}, rev: {}, sound: true, name: '', seenHelp: false, tutDone: false, ver: '' }, load());
  function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* gizli mod vb. */ } }
  const rec = (L) => { const b = L.reverseOf ? P.rev : P.levels; return (b[L.id] = b[L.id] || { won: false, stars: 0, bestLoss: null, medal: false, fails: 0, plays: 0 }); };
  const mainIndex = (L) => H.LEVELS.indexOf(L.reverseOf ? H.LEVELS.find((x) => x.id === L.reverseOf) : L);
  const unlocked = (i) => i === 0 || !!(P.levels[H.LEVELS[i - 1].id] && P.levels[H.LEVELS[i - 1].id].won);
  function findLevel(id) {
    if (H.TUTORIAL && id === H.TUTORIAL.id) return H.TUTORIAL;
    for (const L of H.LEVELS) { if (L.id === id) return L; if (L.reverse && L.reverse.id === id) return L.reverse; }
    return null;
  }
  const cleanTitle = (L) => L.title.replace(' — Tarihi Yeniden Yaz', '');

  const UI = H.UI = { P };
  const cur = { screen: null, L: null, plan: null, S: null, sel: [], selE: null, battle: null, frame: null, plans: {}, challenge: null, pathArm: false };
  UI.cur = cur;

  // ---------- iskelet ----------
  let el = {};
  function setTop(html) { el.top.innerHTML = html || ''; el.top.hidden = !html; }
  function setBottom(html, cls) { el.bottom.innerHTML = html || ''; el.bottom.hidden = !html; el.bottom.className = cls || ''; }
  function setPage(html, cls) { el.page.innerHTML = html || ''; el.page.hidden = !html; el.page.className = cls || ''; el.page.scrollTop = 0; }
  function setFab(html) { el.fab.innerHTML = html || ''; el.fab.hidden = !html; }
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
  function toggleSound() { P.sound = !P.sound; save(); A.setOn(P.sound); document.querySelectorAll('.snd').forEach((b) => (b.innerHTML = soundIcon())); if (P.sound && cur.screen === 'battle' && cur.battle && !cur.battle.S.ended && !cur.battle.paused) A.startDrums(cur.L.tempo || 92); }
  function clearLabels() { el.labels.innerHTML = ''; if (R.labels) R.labels.clear(); R.points = null; }
  function enterLevel(L) { if (R.L !== L) { R.setLevel(L); } clearLabels(); }

  // ---------- MENÜ ----------
  function menu() {
    cur.screen = 'menu'; cur.frame = null; stopBattle(); tutEnd(true);
    showStage(false); setTop(''); setBottom(''); setFab(''); closeModal();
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
        <button class="lv tut ${P.tutDone ? 'won' : ''}" data-a="tut">
          <span class="num">⚑</span>
          <span class="lvt"><b>Eğitim Sahası</b><small>1 dakikada kontroller: seçim, yol, duraklatma, pusu, kamera</small></span>
          <span class="lvs">${P.tutDone ? '<i class="seal">Tamam</i>' : '<i class="seal new">Başla</i>'}</span>
        </button>
        <div class="levels">${rows}</div>
        <footer class="mfoot">
          <span class="tally">${stars(1, 1)} ${total} / ${H.LEVELS.length * 3}</span>
          <button class="ghost sm" data-a="help">Nasıl oynanır?</button>
          <button class="icon snd" data-a="snd" aria-label="Ses">${soundIcon()}</button>
        </footer>
        <p class="ver">Sürüm ${H.VERSION}</p>
      </div>`, 'pg-menu');
    on(el.page, '.lv[data-id]:not(.locked)', (e, b) => intro(findLevel(b.dataset.id)));
    on(el.page, '.lv.locked', () => toast('Bu bölüm, bir önceki savaşı kazanınca açılır.', 'gold'));
    on(el.page, '[data-a=tut]', tutorial);
    on(el.page, '[data-a=help]', help);
    on(el.page, '[data-a=snd]', toggleSound);
    if (!P.seenHelp) { P.seenHelp = true; save(); setTimeout(firstRun, 350); }
  }
  function firstRun() {
    modal(`<p class="eyebrow">Hoş geldin, komutan</p><h2>Önce bir dakikalık talim?</h2>
      <p class="lead">Artık bütün birliklerini istediğin an yönetiyorsun. Eğitim Sahası'nda seçmeyi, yol çizmeyi, duraklatmayı, pusuyu ve kamerayı bir dakikada öğren.</p>
      <div class="row"><button class="ghost" data-a="x">Sonra</button><button class="primary" data-a="ok">Eğitime başla</button></div>`);
    on(el.modal, '[data-a=x]', closeModal);
    on(el.modal, '[data-a=ok]', () => { closeModal(); tutorial(); });
  }
  function help() {
    modal(`
      <h2>Nasıl oynanır?</h2>
      <ol class="steps">
        <li><b>Seç.</b> Birliğine dokun. Birden fazlası için boş yere basılı tut ve parmağını kaydır, ya da alttaki <i>Tümü · Sol kanat · Sağ kanat · Süvariler</i> düğmelerini kullan.</li>
        <li><b>Yönet.</b> Haritaya dokun: oraya gider. <i>Yol çiz</i>e bas ya da seçili birlikten parmağını sürükle: çizdiğin yolu izler. Düşmana dokun: ona saldırır.</li>
        <li><b>Emir ver.</b> Alttaki çubuk: <i>Hücum, Hattı Tut, Geri Çekil, Sahte Geri Çekil, Pusuda Bekle, Kanattan Dolan, Okla Taciz Et</i>. Düzen, Koş/Yürü ve Kovala/Kovalama da orada.</li>
        <li><b>Zaman.</b> ‖ ile duraklat (duraklatınca da emir verebilirsin), hızı 0,5× · 1× · 2× yap. Komutandan uzak birliklere emir haberciyle geç ulaşır; etiketteki halka dolunca emir yerine ulaşmıştır.</li>
        <li><b>Kamera.</b> Tek parmak kaydırır, iki parmak yakınlaştırır ve döndürür, iki parmağı birlikte yukarı-aşağı kaydırmak eğer. Birliğe çift dokun: kamera onu izler. <i>Kuşbakışı</i> tüm alanı gösterir.</li>
        <li><b>Yıldızlar.</b> Kazanmak bir, az kayıpla kazanmak iki, o gün gerçekten yapılan hamleyi savaşta gerçekten uygulamak üç yıldız.</li>
      </ol>
      <button class="primary wide" data-a="ok">Anladım</button>`);
    on(el.modal, '[data-a=ok]', closeModal);
  }

  // ---------- GİRİŞ ----------
  function intro(L) {
    cur.screen = 'intro'; cur.L = L; stopBattle(); closeModal(); tutEnd(true);
    setPage(''); setFab('');
    showStage(true);
    enterLevel(L);
    cur.plan = cur.plans[L.id] || { pos: {}, orders: {}, set: {} };
    cur.S = H.Sim.create(L, cur.plan);
    cur.sel = []; cur.selE = null;
    cur.frame = (dt) => R.draw(cur.S, dt, { mode: 'static' });
    const rev = !!L.reverseOf;
    const i = mainIndex(L);
    setTop(`<button class="back" data-a="menu" aria-label="Menü">‹</button><div class="tt"><small>${rev ? 'TARİHİ YENİDEN YAZ' : 'BÖLÜM ' + ROMAN[i]}</small><b>${cleanTitle(L)}</b></div><button class="icon snd" data-a="snd">${soundIcon()}</button>`);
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

  // ---------- KOMUTA PANELİ (planlama ve savaşta ortak) ----------
  const ORDER_BTNS = ['charge', 'hold', 'retreat', 'feint', 'ambush', 'flank', 'skirmish'];
  const FORM_CYCLE = ['line', 'column', 'wedge', 'crescent'];
  function panelHtml(extra) {
    const ob = ORDER_BTNS.map((k) => `<button class="ob" data-o="${k}">${H.ORDERS[k].name}</button>`).join('');
    return `<div class="cmd">
      <div class="info"></div>
      <div class="grp"><button data-g="all">Tümü</button><button data-g="left">Sol kanat</button><button data-g="right">Sağ kanat</button><button data-g="cav">Süvariler</button></div>
      <div class="ords"><button class="ob path" data-o="path">Yol çiz</button>${ob}</div>
      <div class="sets"><button data-s="form">Düzen: <b>Geniş hat</b></button><button data-s="pace"><b>Yürü</b></button><button data-s="pursue"><b>Kovala</b></button></div>
      ${extra || ''}
    </div>`;
  }
  function bindPanel() {
    el.bottom.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => { A.init(); A.click(); selectGroup(b.dataset.g); }));
    el.bottom.querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => { A.init(); orderBtn(b.dataset.o); }));
    el.bottom.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => { A.init(); A.click(); settingBtn(b.dataset.s); }));
  }
  function liveS() { return cur.screen === 'battle' || cur.screen === 'tutorial' ? cur.battle && cur.battle.S : cur.S; }
  function myUnits() { const S = liveS(); return S ? S.units.filter((u) => u.side === 0 && u.state === 'ok') : []; }
  function unitById(id) { const S = liveS(); return S && S.units.find((u) => u.side === 0 && u.id === id); }
  function selectGroup(g) {
    const us = myUnits();
    let pick = [];
    if (g === 'all') pick = us;
    else if (g === 'left') pick = us.filter((u) => u.x < W * 0.42);
    else if (g === 'right') pick = us.filter((u) => u.x > W * 0.58);
    else if (g === 'cav') pick = us.filter((u) => u.type === 'hcav' || u.type === 'lcav');
    if (!pick.length) { toast({ left: 'Sol kanatta birliğin yok.', right: 'Sağ kanatta birliğin yok.', cav: 'Süvarin yok.', all: 'Seçilecek birlik yok.' }[g], 'warn'); return; }
    cur.sel = pick.map((u) => u.id); cur.selE = null;
    renderPanel();
  }
  function curOrderOf(u) {
    if (cur.screen === 'plan') { const o = cur.plan.orders[u.id]; return o ? (typeof o === 'string' ? { type: o } : o) : null; }
    const pd = u.pending && u.pending.length ? u.pending[u.pending.length - 1].o : null;
    return pd && pd.type !== 'set' ? pd : u.order;
  }
  function setOf(u) {
    if (cur.screen === 'plan') { const s = cur.plan.set[u.id] || {}; return { form: s.form || u.form || 'line', pace: s.pace || u.pace || 'walk', pursue: s.pursue != null ? s.pursue : u.pursue !== false }; }
    return { form: u.form || 'line', pace: u.pace || 'walk', pursue: u.pursue !== false };
  }
  function giveOrder(uids, o) {
    if (!uids.length) return;
    if (cur.screen === 'plan') {
      for (const id of uids) {
        if (o.type === 'set') { const s = cur.plan.set[id] = cur.plan.set[id] || {}; for (const k of ['form', 'pace', 'pursue']) if (o[k] != null) s[k] = o[k]; }
        else cur.plan.orders[id] = o.type === 'move' || o.type === 'attack' ? o : o.type;
      }
      rebuildPlanState();
    } else {
      const B = cur.battle; if (!B || B.S.ended) return;
      H.Sim.issue(B.S, uids, o);
      const far = uids.map(unitById).filter((u) => u && u.pending && u.pending.length && u.pending[u.pending.length - 1].at - B.S.t > 0.9);
      if (far.length && o.type !== 'set') toast(`Haberci yolda: ${far.map((u) => u.short).join(', ')} emri ${(far[0].pending[far[0].pending.length - 1].at - B.S.t).toFixed(1).replace('.', ',')} sn sonra alacak.`, 'gold', 2200);
    }
    if (o.type === 'ambush') {
      const S = liveS();
      const open = uids.map(unitById).filter((u) => u && !H.inCover(S.L, u.x, u.y));
      if (open.length) { toast(H.WARN_OPEN, 'warn', 5200); A.event(); cur.coverFlash = performance.now() + 7000; }
      else toast(`${uids.map(unitById).filter(Boolean).map((u) => u.short).join(', ')} gizlendi. Düşman yaklaşınca baskın verecek.`, 'you', 2600);
    }
    if (o.type === 'skirmish') {
      const bad = uids.map(unitById).filter((u) => u && !u.T.range);
      if (bad.length) toast(`${bad.map((u) => u.short).join(', ')} atıcı değil; okla taciz edemez, ileri atılacak.`, 'warn', 4000);
    }
    A.card();
    renderPanel();
  }
  function orderBtn(k) {
    if (k === 'path') {
      if (!cur.sel.length) { toast('Önce yol çizilecek birliği seç.', 'warn'); return; }
      cur.pathArm = !cur.pathArm; A.click();
      if (cur.pathArm) toast('Şimdi haritada parmağınla yolu çiz.', 'gold', 2000);
      renderPanel(); return;
    }
    if (!cur.sel.length) { toast('Önce bir birlik seç: birliğe dokun ya da alttan bir grup seç.', 'warn'); return; }
    if (k === 'ambush') cur.coverFlash = performance.now() + 6000;
    giveOrder(cur.sel.slice(), { type: k });
  }
  function settingBtn(k) {
    if (!cur.sel.length) { toast('Önce bir birlik seç.', 'warn'); return; }
    const u0 = unitById(cur.sel[0]); if (!u0) return;
    const s = setOf(u0);
    let o;
    if (k === 'form') o = { type: 'set', form: FORM_CYCLE[(FORM_CYCLE.indexOf(s.form) + 1) % FORM_CYCLE.length] };
    else if (k === 'pace') o = { type: 'set', pace: s.pace === 'run' ? 'walk' : 'run' };
    else o = { type: 'set', pursue: !s.pursue };
    giveOrder(cur.sel.slice(), o);
    const msg = k === 'form' ? `Düzen: ${H.FORMS[o.form]}` : k === 'pace' ? (o.pace === 'run' ? 'Koşar adım: daha hızlı ama çabuk yorulur.' : 'Yürüyüş: yavaş ama dinç.') : (o.pursue ? 'Kaçanı kovalar.' : 'Kovalamaz: kaçan düşmanın peşine düşmez, düzenini bozmaz.');
    toast(msg, 'gold', 1800);
  }
  const FORM_TIP = { line: 'geniş cephe', column: 'hızlı ama yandan savunmasız', wedge: 'yarma gücü yüksek', crescent: 'kanatlar öne, merkez esner' };
  function renderPanel() {
    const info = $('.cmd .info', el.bottom); if (!info) return;
    const S = liveS(); if (!S) return;
    cur.sel = cur.sel.filter((id) => { const u = unitById(id); return u && u.state === 'ok'; });
    if (!cur.sel.length) cur.pathArm = false;
    const sel = cur.sel.map(unitById).filter(Boolean);
    const plan = cur.screen === 'plan';
    let h = '';
    if (sel.length === 1) {
      const u = sel[0], o = curOrderOf(u), st = setOf(u);
      const pd = u.pending && u.pending.length ? u.pending[u.pending.length - 1] : null;
      h = `<b>${u.name}</b><span class="meta">${H.TYPES[u.type].label} · ${fmt(u.men)} asker${u.commander ? ' · Komutan' : ''}</span>`;
      h += `<p>${o ? `<span class="tag">${(H.ORDERS[o.type] || {}).name || o.type}</span> ${o.type === 'move' ? 'Gösterilen yere gider.' : o.type === 'attack' ? 'Seçilen düşmana saldırır.' : (H.ORDERS[o.type] || {}).desc || ''}` : `<span class="muted">${plan ? 'Emir yok: yerinde bekler. Alttan bir emir seç ya da haritaya dokun.' : 'Emir yok.'}</span>`}</p>`;
      if (pd && !plan) h += `<p class="msg">Haberci yolda: emir ${Math.max(0, pd.at - S.t).toFixed(1).replace('.', ',')} sn sonra ulaşacak.</p>`;
      const w = warnFor(u, o); if (w) h += `<p class="warnl">${w}</p>`;
      h += `<p class="setl">${H.FORMS[st.form]} (${FORM_TIP[st.form]}) · ${st.pace === 'run' ? 'Koşar' : 'Yürür'} · ${st.pursue ? 'Kovalar' : 'Kovalamaz'}</p>`;
    } else if (sel.length > 1) {
      h = `<b>${sel.length} birlik seçili</b><span class="meta">${sel.map((u) => u.short).join(', ')}</span>`;
      const ws = sel.map((u) => warnFor(u, curOrderOf(u))).filter(Boolean);
      if (ws.length) h += `<p class="warnl">${ws[0]}</p>`;
      else h += `<p class="muted">Haritaya dokun: hepsi oraya gider. Düşmana dokun: hepsi saldırır.</p>`;
    } else if (cur.selE) {
      const e = S.units.find((u) => u.side === 1 && u.id === cur.selE);
      if (e) h = `<b class="foe">${e.name}</b><span class="meta">${H.TYPES[e.type].label} · ${fmt(e.men)} asker${e.commander ? ' · Komutan' : ''}</span><p class="muted">${e.commander ? 'Komutan kaçarsa ya da düşerse ordusu çözülür.' : 'Düşman birliği. Önce kendi birliğini seç, sonra buna dokun: saldırır.'}</p>`;
    } else {
      h = plan ? `<p class="muted">Birliklerini <b>sarı alanda</b> sürükleyip yerleştir. Birliğe dokun, sonra emir ver; haritaya dokunursan oraya gider. Yeşil parlayan yerler gizlenmeye uygundur.</p>`
        : `<p class="muted">Birliğe dokun ya da boş yere basılı tutup alan seç. Haritaya dokun: git. Düşmana dokun: saldır.</p>`;
    }
    info.innerHTML = h;
    // düğme durumları
    const u0 = sel[0];
    el.bottom.querySelectorAll('.ob').forEach((b) => {
      const k = b.dataset.o;
      b.classList.toggle('dim', !sel.length);
      if (k === 'path') b.classList.toggle('on', cur.pathArm);
      else b.classList.toggle('on', !!u0 && sel.every((u) => { const o = curOrderOf(u); return o && o.type === k; }));
      if (k === 'skirmish') b.classList.toggle('na', !!u0 && sel.every((u) => !u.T.range));
    });
    const st = u0 ? setOf(u0) : { form: 'line', pace: 'walk', pursue: true };
    const sb = el.bottom.querySelectorAll('[data-s]');
    if (sb.length) {
      sb[0].innerHTML = `Düzen: <b>${H.FORMS[st.form]}</b>`;
      sb[1].innerHTML = `<b>${st.pace === 'run' ? 'Koş' : 'Yürü'}</b>`;
      sb[2].innerHTML = `<b>${st.pursue ? 'Kovala' : 'Kovalama'}</b>`;
      sb.forEach((b) => b.classList.toggle('dim', !sel.length));
    }
  }
  function warnFor(u, o) {
    const S = liveS();
    if (o && o.type === 'ambush' && !(u.hidden || H.inCover(S.L, u.x, u.y))) return H.WARN_OPEN;
    if (o && o.type === 'skirmish' && !u.T.range) return `${u.short} atıcı değil; okla taciz edemez, ileri atılacak.`;
    return '';
  }

  // ---------- PLANLAMA ----------
  function planScreen() {
    const L = cur.L;
    cur.screen = 'plan'; cur.sel = []; cur.selE = null; cur.pathArm = false; stopBattle(); closeModal(); setPage('');
    showStage(true); enterLevel(L);
    if (!cur.plan || cur.plan.cards) cur.plan = { pos: {}, orders: {}, set: {} };
    rebuildPlanState();
    cur.frame = (dt) => R.draw(cur.S, dt, frameOpts('plan'));
    setTop(`<button class="back" data-a="intro" aria-label="Geri">‹</button><div class="tt"><small>PLANLAMA</small><b>${cleanTitle(L)}</b></div><button class="icon snd" data-a="snd">${soundIcon()}</button>`);
    setBottom(panelHtml(`<div class="row go"><button class="ghost" data-a="hist">Komutanın Hamlesi</button><button class="primary" data-a="go">Savaşı başlat</button></div>`), 'sheet-b cmdsheet');
    stageFab();
    on(el.top, '[data-a=intro]', () => intro(L)); on(el.top, '[data-a=snd]', toggleSound);
    on(el.bottom, '[data-a=go]', tryStart);
    on(el.bottom, '[data-a=hist]', commanderMove);
    bindPanel();
    renderPanel();
  }
  function frameOpts(mode) {
    const flash = cur.coverFlash && performance.now() < cur.coverFlash;
    const anyAmb = cur.sel.some((id) => { const u = unitById(id); const o = u && curOrderOf(u); return o && o.type === 'ambush'; });
    return { mode, sel: cur.sel, selE: cur.selE, covers: mode === 'plan' || flash || anyAmb || cur.sel.length > 0, coversStrong: flash || anyAmb, drawPath: drag && drag.path, box: null };
  }
  function rebuildPlanState() { cur.S = H.Sim.create(cur.L, cur.plan); cur.plans[cur.L.id] = cur.plan; }
  function stageFab() {
    setFab(`<button class="fb" data-f="bird">Kuşbakışı</button><button class="fb sm" data-f="reset" aria-label="Görünümü sıfırla">⟲</button><button class="fb sm follow" data-f="unfollow" hidden>Takibi bırak</button>`);
    on(el.fab, '[data-f=bird]', () => { if (R.isBirdsEye()) R.resetView(); else R.birdsEye(); tutMark('cam'); });
    on(el.fab, '[data-f=reset]', () => { R.resetView(); });
    on(el.fab, '[data-f=unfollow]', () => { R.stopFollow(); });
  }
  function openAmbushes(S) {
    return S.units.filter((u) => u.side === 0 && u.order && u.order.type === 'ambush' && !u.hidden).map((u) => u.short);
  }
  function tryStart() {
    const open = openAmbushes(cur.S);
    if (!open.length) return startBattle(cur.plan);
    A.event();
    modal(`<p class="eyebrow">Savaştan önce</p><h2>Pusu açıkta kalacak</h2>
      <p class="warnbox">${H.WARN_OPEN}</p>
      <p class="lead">Açık alanda pusu kuranlar: <b>${open.join(', ')}</b>. Bu birlikler gizlenemez; düşman onları görür ve baskın işe yaramaz. Yeşil parlayan yerler gizlenmeye uygundur.</p>
      <div class="row"><button class="ghost" data-a="go">Yine de başlat</button><button class="primary" data-a="fix">Düzelt</button></div>`);
    on(el.modal, '[data-a=fix]', () => { closeModal(); cur.sel = cur.S.units.filter((u) => u.side === 0 && u.order && u.order.type === 'ambush' && !u.hidden).map((u) => u.id); cur.coverFlash = performance.now() + 8000; renderPanel(); });
    on(el.modal, '[data-a=go]', () => { closeModal(); startBattle(cur.plan); });
  }
  function commanderMove() {
    const L = cur.L;
    modal(`<p class="eyebrow">Komutanın Hamlesi</p><h2>${L.reverseOf ? 'Örnek çözümü izle' : L.you + ' ne yaptı?'}</h2>
      <p class="lead">Birlikler ${L.reverseOf ? 'örnek çözümdeki' : 'tarihteki'} gibi dizilir ve emirler o günkü sırayla verilir. İstersen yalnızca izle, istersen araya girip kendi emirlerini ver.</p>
      <p class="note">Bu yolla kazanırsan üç yıldız alabilirsin; ama <b>Tarihten İyi</b> madalyası yalnızca kendi planınla kazanılır.</p>
      <div class="row"><button class="ghost" data-a="x">Vazgeç</button><button class="primary" data-a="ok">Başlat</button></div>`);
    on(el.modal, '[data-a=x]', closeModal);
    on(el.modal, '[data-a=ok]', () => { closeModal(); startBattle({ script: true }); });
  }

  // ---------- dokunma ve fare (seçim, yol, kamera) ----------
  const ptr = new Map();
  let drag = null, two = null, lastTap = null;
  function local(e) { const r = el.cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function interactive() { return cur.screen === 'plan' || cur.screen === 'battle' || cur.screen === 'tutorial'; }
  function camOnly() { return cur.screen === 'intro' || cur.screen === 'replay' || cur.screen === 'history'; }
  function pdown(e) {
    if (!interactive() && !camOnly()) return;
    A.init();
    try { el.cv.setPointerCapture(e.pointerId); } catch (_) {}
    const p = local(e);
    ptr.set(e.pointerId, p);
    if (ptr.size === 2) {
      if (drag && drag.lp) clearTimeout(drag.lp);
      drag = null; hideBox();
      const [a, b] = [...ptr.values()];
      two = { d: Math.hypot(b.x - a.x, b.y - a.y), ang: Math.atan2(b.y - a.y, b.x - a.x), my: (a.y + b.y) / 2, mx: (a.x + b.x) / 2 };
      return;
    }
    if (ptr.size > 2) return;
    const S = liveS();
    const own = interactive() && S ? R.hitUnit(S, p.x, p.y, 0) : null;
    drag = { sx: p.x, sy: p.y, x: p.x, y: p.y, t: performance.now(), own, moved: false, mode: null, path: null };
    if (interactive()) drag.lp = setTimeout(() => { if (drag && !drag.moved) { drag.mode = drag.own ? 'addsel' : 'box'; if (drag.mode === 'box') { showBox(drag.sx, drag.sy, drag.sx, drag.sy); navigator.vibrate && navigator.vibrate(12); } else toggleSel(drag.own.id); } }, 450);
  }
  function pmove(e) {
    if (!ptr.has(e.pointerId)) return;
    const p = local(e), prev = ptr.get(e.pointerId);
    ptr.set(e.pointerId, p);
    if (two && ptr.size >= 2) {
      const [a, b] = [...ptr.values()];
      const d = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x), my = (a.y + b.y) / 2;
      if (two.d > 10) R.camZoom(d / two.d);
      let da = ang - two.ang; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      R.camRotate(-da);
      R.camTilt((my - two.my) * 0.005);
      two.d = d; two.ang = ang; two.my = my;
      tutMark('cam');
      return;
    }
    if (!drag) return;
    drag.x = p.x; drag.y = p.y;
    if (!drag.moved && Math.hypot(p.x - drag.sx, p.y - drag.sy) > 9) {
      drag.moved = true;
      if (drag.lp) clearTimeout(drag.lp);
      if (!drag.mode) {
        const ownSel = drag.own && cur.sel.includes(drag.own.id);
        if (cur.screen === 'plan' && drag.own && !cur.pathArm) drag.mode = 'deploy';
        else if (cur.pathArm && cur.sel.length) drag.mode = 'path';
        else if ((cur.screen === 'battle' || cur.screen === 'tutorial') && ownSel) drag.mode = 'path';
        else drag.mode = 'pan';
        if (drag.mode === 'path') { const w = R.toWorld(drag.sx, drag.sy); drag.path = w ? [[w.x, w.y]] : []; }
        if (drag.mode === 'deploy') { cur.sel = [drag.own.id]; renderPanel(); }
      }
    }
    if (!drag.moved && drag.mode !== 'box') return;
    if (drag.mode === 'pan') { R.camPan(p.x - prev.x, p.y - prev.y); tutMark('cam'); }
    else if (drag.mode === 'box') showBox(drag.sx, drag.sy, p.x, p.y);
    else if (drag.mode === 'path') {
      const w = R.toWorld(p.x, p.y);
      if (w) { const l = drag.path[drag.path.length - 1]; if (!l || Math.hypot(w.x - l[0], w.y - l[1]) > 22) drag.path.push([w.x, w.y]); }
    } else if (drag.mode === 'deploy') {
      const w = R.toWorld(p.x, p.y); if (!w) return;
      const u = cur.S.units.find((x) => x.side === 0 && x.id === drag.own.id);
      const dy = H.deployY(cur.L);
      u.x = Math.max(30, Math.min(W - 30, w.x)); u.y = Math.max(dy, Math.min(H.HGT - 30, w.y));
      drag.dropped = { x: u.x, y: u.y };
    }
  }
  function pup(e) {
    if (!ptr.has(e.pointerId)) return;
    ptr.delete(e.pointerId);
    if (two) { if (ptr.size < 2) { two = null; drag = null; } return; }
    const d = drag; drag = null;
    if (!d) return;
    if (d.lp) clearTimeout(d.lp);
    const S = liveS();
    if (d.mode === 'box') {
      hideBox();
      const ids = R.unitsInRect(S, d.sx, d.sy, d.x, d.y);
      if (ids.length) { cur.sel = ids; cur.selE = null; tutMark('sel'); A.click(); }
      else toast('Bu alanda birliğin yok.', 'warn', 1500);
      renderPanel(); return;
    }
    if (d.mode === 'addsel') { renderPanel(); return; }
    if (d.mode === 'deploy') {
      if (d.dropped) { cur.plan.pos[d.own.id] = { x: Math.round(d.dropped.x), y: Math.round(d.dropped.y) }; A.place(); }
      rebuildPlanState(); renderPanel(); return;
    }
    if (d.mode === 'path') {
      cur.pathArm = false;
      if (d.path && d.path.length >= 2) { giveOrder(cur.sel.slice(), { type: 'move', pts: simplify(d.path) }); tutMark('path'); }
      renderPanel(); return;
    }
    if (d.mode === 'pan') return;
    if (!interactive()) return;
    // dokunma
    tap(d.sx, d.sy);
  }
  function simplify(pts) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) { const l = out[out.length - 1]; if (Math.hypot(pts[i][0] - l[0], pts[i][1] - l[1]) > 28 || i === pts.length - 1) out.push([Math.round(pts[i][0]), Math.round(pts[i][1])]); }
    if (out.length > 1 && cur.sel.length) out.shift();
    return out.slice(0, 24);
  }
  function toggleSel(id) {
    const i = cur.sel.indexOf(id);
    if (i >= 0) cur.sel.splice(i, 1); else cur.sel.push(id);
    cur.selE = null; A.click(); navigator.vibrate && navigator.vibrate(10); renderPanel(); tutMark('sel');
  }
  function tap(px, py) {
    const S = liveS(); if (!S) return;
    const now = performance.now();
    const own = R.hitUnit(S, px, py, 0), foe = R.hitUnit(S, px, py, 1);
    const hitU = own || foe;
    if (hitU && lastTap && lastTap.key === hitU.side + ':' + hitU.id && now - lastTap.t < 420) {
      R.followUnit(hitU.side + ':' + hitU.id); toast(`Kamera ${hitU.short} birliğini izliyor.`, 'gold', 1600); lastTap = null; tutMark('cam');
      const f = $('[data-f=unfollow]', el.fab); if (f) f.hidden = false;
      return;
    }
    lastTap = hitU ? { key: hitU.side + ':' + hitU.id, t: now } : null;
    if (own) {
      if (cur.sel.length === 1 && cur.sel[0] === own.id) { /* zaten seçili */ }
      else { cur.sel = [own.id]; cur.selE = null; A.click(); }
      cur.pathArm = false; renderPanel(); tutMark('sel'); return;
    }
    if (foe) {
      if (cur.sel.length) { giveOrder(cur.sel.slice(), { type: 'attack', target: foe.id }); toast(`${cur.sel.map(unitById).filter(Boolean).map((u) => u.short).join(', ')} → ${foe.short} birliğine saldır.`, 'you', 1800); }
      else { cur.selE = foe.id; renderPanel(); }
      return;
    }
    const w = R.toWorld(px, py);
    if (!w) return;
    if (cur.sel.length) {
      // grup halinde, aralarındaki düzeni koruyarak git
      const us = cur.sel.map(unitById).filter(Boolean);
      const cx = us.reduce((a, u) => a + u.x, 0) / us.length, cy = us.reduce((a, u) => a + u.y, 0) / us.length;
      if (us.length === 1) giveOrder([us[0].id], { type: 'move', pts: [[Math.round(w.x), Math.round(w.y)]] });
      else for (const u of us) giveOrder([u.id], { type: 'move', pts: [[Math.round(w.x + (u.x - cx) * 0.8), Math.round(w.y + (u.y - cy) * 0.8)]] });
      ripple(px, py);
      tutMark('path');
    } else { cur.selE = null; renderPanel(); }
  }
  function ripple(x, y) { const r = document.createElement('i'); r.className = 'rip'; r.style.left = x + 'px'; r.style.top = y + 'px'; el.stage.appendChild(r); setTimeout(() => r.remove(), 600); }
  function showBox(x0, y0, x1, y1) { const b = el.box; b.hidden = false; b.style.left = Math.min(x0, x1) + 'px'; b.style.top = Math.min(y0, y1) + 'px'; b.style.width = Math.abs(x1 - x0) + 'px'; b.style.height = Math.abs(y1 - y0) + 'px'; }
  function hideBox() { el.box.hidden = true; }
  function wheel(e) { if (!interactive() && !camOnly()) return; e.preventDefault(); if (e.ctrlKey) R.camZoom(Math.exp(-e.deltaY * 0.01)); else if (e.shiftKey) R.camRotate(e.deltaY * 0.003); else R.camZoom(Math.exp(-e.deltaY * 0.0015)); }

  // ---------- SAVAŞ ----------
  function startBattle(plan, opts) {
    const L = cur.L;
    opts = opts || {};
    cur.screen = opts.tutorial ? 'tutorial' : 'battle'; closeModal(); setPage('');
    showStage(true); enterLevel(L);
    cur.sel = []; cur.selE = null; cur.pathArm = false;
    const S = H.Sim.create(L, plan);
    if (!opts.tutorial) { const r = rec(L); r.plays = (r.plays || 0) + 1; save(); }
    cur.battle = { S, acc: 0, speed: opts.tutorial ? 0.5 : (cur.battle && cur.battle.speed) || 1, paused: false, logN: 0, warnN: 0, shown: false, endWait: 0, seen: {}, plan: JSON.parse(JSON.stringify(plan)), script: !!plan.script };
    setTop(`<button class="icon pz" data-a="pause" aria-label="Duraklat">‖</button><div class="hud"><div class="hs you"><small>${L.youSide}</small><div class="bar"><span></span></div></div><div class="clock">0:00</div><div class="hs foe"><small>${L.foeSide}</small><div class="bar"><span></span></div></div></div><button class="icon spd" data-a="spd" aria-label="Hız">${cur.battle.speed === 0.5 ? '½×' : cur.battle.speed + '×'}</button><button class="icon" data-a="more" aria-label="Menü">☰</button>`);
    setBottom(panelHtml(), 'sheet-b cmdsheet battle');
    stageFab();
    on(el.top, '[data-a=pause]', () => setPause(!cur.battle.paused));
    on(el.top, '[data-a=spd]', (e, b) => { const B = cur.battle; B.speed = B.speed === 1 ? 2 : B.speed === 2 ? 0.5 : 1; b.textContent = B.speed === 0.5 ? '½×' : B.speed + '×'; toast(B.speed === 0.5 ? 'Yavaş: 0,5×' : B.speed === 2 ? 'Hızlı: 2×' : 'Normal hız', 'gold', 1000); });
    on(el.top, '[data-a=more]', battleMenu);
    bindPanel(); renderPanel();
    if (!opts.tutorial) { A.init(); A.horn(); A.startDrums(L.tempo || 92); toast(plan.script ? 'Komutanın hamlesi başlıyor. İstersen araya gir.' : 'Hücum!', 'gold', 1600); }
    cur.frame = battleFrame;
  }
  function setPause(v) {
    const B = cur.battle; if (!B || B.S.ended) return;
    B.paused = v;
    const b = $('[data-a=pause]', el.top); if (b) { b.textContent = v ? '▶' : '‖'; b.classList.toggle('on', v); }
    el.pauseBanner.hidden = !v;
    if (v) { A.stopDrums(); tutMark('pause'); } else if (P.sound && cur.screen === 'battle') A.startDrums(cur.L.tempo || 92);
  }
  function battleMenu() {
    const was = cur.battle.paused; setPause(true);
    modal(`<h2>Savaş durdu</h2><p class="muted">Duraklatılmışken de emir verebilirsin.</p>
      <div class="col"><button class="primary wide" data-a="go">Devam et</button><button class="ghost wide" data-a="again">Baştan başlat</button><button class="ghost wide" data-a="plan">Plana dön</button><button class="ghost wide" data-a="help">Kontroller</button><button class="ghost wide" data-a="menu">Menü</button></div>`);
    on(el.modal, '[data-a=go]', () => { closeModal(); setPause(was && false); });
    on(el.modal, '[data-a=again]', () => { closeModal(); el.pauseBanner.hidden = true; stopBattle(); startBattle(cur.battle.plan); });
    on(el.modal, '[data-a=plan]', () => { closeModal(); el.pauseBanner.hidden = true; planScreen(); });
    on(el.modal, '[data-a=help]', help);
    on(el.modal, '[data-a=menu]', () => { el.pauseBanner.hidden = true; menu(); });
  }
  function stopBattle() { A.stopDrums(); if (el.pauseBanner) el.pauseBanner.hidden = true; }
  let panelT = 0;
  function battleFrame(dt) {
    const B = cur.battle; if (!B) return;
    const S = B.S;
    if (!S.ended && !B.paused) {
      B.acc += dt * B.speed;
      let n = 0;
      while (B.acc >= H.DT && n < 16 && !S.ended) { H.Sim.step(S); B.acc -= H.DT; n++; }
    }
    processLog(B);
    R.draw(S, B.paused ? 0 : Math.min(0.1, dt * B.speed), frameOpts('battle'));
    const a = H.Sim.strength(S, 0) / S.men0[0], b = H.Sim.strength(S, 1) / S.men0[1];
    const bars = el.top.querySelectorAll('.bar span');
    if (bars.length) { bars[0].style.width = (a * 100).toFixed(1) + '%'; bars[1].style.width = (b * 100).toFixed(1) + '%'; }
    const ck = $('.clock', el.top); if (ck) { const t = Math.min(S.t, H.TMAX); ck.textContent = Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); }
    panelT += dt; if (panelT > 0.25) { panelT = 0; renderPanel(); }
    if (cur.screen === 'tutorial') return tutFrame(dt);
    if (S.ended && !B.shown) { B.endWait += dt; if (B.endWait > 0.9) { B.shown = true; result(); } }
  }
  function uname(S, id, side) { const u = S.units.find((x) => x.id === id && (side == null || x.side === side)); return u ? u.short : ''; }
  function processLog(B, quiet) {
    const S = B.S;
    while (B.warnN < S.warn.length) { const w = S.warn[B.warnN++]; if (!quiet && S.t > 0.05) { toast(w.text, 'warn', 4200); if (w.open) cur.coverFlash = performance.now() + 6000; } }
    while (B.logN < S.log.length) {
      const e = S.log[B.logN++];
      const nm = e.u ? uname(S, e.u, e.side) : '';
      const k = e.kind + ':' + (e.u || e.id || '') + ':' + e.side;
      if (e.kind === 'charge') { if (!quiet) A.hooves(); continue; }
      if (e.kind === 'order') continue;
      if (B.seen[k] && e.kind !== 'rout' && e.kind !== 'script') continue;
      B.seen[k] = 1;
      const sd = e.side === 0 ? 'you' : e.side === 1 ? 'foe' : 'gold';
      let t = null;
      switch (e.kind) {
        case 'ambush': t = e.side === 0 ? `Pusu! ${nm} gizlendiği yerden çıktı.` : `Düşman pususu! ${nm} gizlendiği yerden saldırdı.`; break;
        case 'feint': t = `${nm} kaçıyormuş gibi geri çekiliyor…`; break;
        case 'rally': t = `${nm} toparlandı, geri dönüyor!`; break;
        case 'pincer': t = `Kıskaç kapanıyor: ${nm} yandan vuruyor.`; break;
        case 'gap': t = `Hatta boşluk açıldı! ${nm} içeri dalıyor.`; break;
        case 'water': t = `${nm} su kaynağını tuttu; düşman susuz kaldı.`; break;
        case 'fire': t = 'Kuru çalılar tutuştu; duman rüzgârla düşmanın üstüne yayılıyor.'; break;
        case 'seize': t = S.L.points && S.L.points.hill ? `${nm} tepeyi aldı!` : `${nm} boşluğa yöneldi.`; break;
        case 'hillEmpty': t = 'Tepe boşaldı! Düşman kolları tepeden indi; şimdi tepeyi alabilirsin.'; break;
        case 'stakes': if (!B.seen.stk) { B.seen.stk = 1; t = 'Süvari kazıklara saplandı!'; } break;
        case 'reveal': t = e.side === 0 ? `Keşif: ${nm} gizli bir düşman birliği gördü.` : `Düşman ${nm} birliğini fark etti.`; break;
        case 'rout': t = e.commander ? `Komutan kaçıyor: ${e.name}! Ordusu çözülüyor.` : `${e.name} dağıldı.`; break;
        case 'event': t = e.text; break;
        case 'script': t = e.text; break;
      }
      if (t && !quiet) { toast(t, sd, e.kind === 'event' || e.kind === 'script' ? 3800 : 2400); if (e.kind === 'event' || e.kind === 'ambush' || e.commander) A.event(); }
    }
  }

  // ---------- SONUÇ ----------
  const reasonText = {
    win: { rout: 'Düşman ordusu dağıldı.', cmd: 'Düşman komutanı savaş alanını terk etti; ordusu çözüldü.', hold: 'Akşam çöktü. Hattın sağlam kaldı, düşman çok daha fazla kayıp verip çekildi.' },
    loss: { rout: 'Ordun dağıldı.', cmd: 'Komutanın düştü; ordu çözülüyor.', time: 'Akşam çöktü, düşman hâlâ ayakta. Kesin bir sonuç alamadın.' }
  };
  function result() {
    const L = cur.L, B = cur.battle, S = B.S, res = S.result;
    A.stopDrums();
    const r = rec(L);
    const loss = Math.round(res.loss * 100), eloss = Math.round(res.eloss * 100);
    const rev = !!L.reverseOf;
    const scripted = !!B.script;
    let st = 0, tac = false, medal = false, newRev = false;
    if (res.win) {
      tac = !!res.tactic;
      st = 1 + (loss <= L.lowLoss ? 1 : 0) + (tac ? 1 : 0);
      medal = !rev && !scripted && L.history && loss < L.history.lossHist;
      const before = r.stars || 0;
      r.won = true; r.stars = Math.max(before, st); r.medal = r.medal || medal;
      if (!scripted) r.bestLoss = r.bestLoss == null ? loss : Math.min(r.bestLoss, loss);
      if (!rev && L.reverse && before < 3 && r.stars === 3) newRev = true;
      A.victory();
    } else { r.fails = (r.fails || 0) + 1; A.defeat(); }
    save();
    cur.last = { win: res.win, loss, st, tac, medal, scripted };
    cur.lastPlan = { plan: B.plan, cmds: S.cmds.slice() };
    const ch = cur.challenge && cur.challenge.l === L.id ? cur.challenge : null;
    let html = `<div class="res ${res.win ? 'win' : 'lose'}">
      <p class="eyebrow">${cleanTitle(L)} · ${L.year}${scripted ? ' · Komutanın Hamlesi' : ''}</p>
      <h2>${res.win ? 'Zafer' : 'Yenilgi'}</h2>
      <p class="why">${(res.win ? reasonText.win : reasonText.loss)[res.reason] || ''}</p>`;
    if (res.win) {
      html += `<div class="stars3">${stars(st)}</div>
        <ul class="crit"><li class="ok">Zafer</li><li class="${loss <= L.lowLoss ? 'ok' : ''}">Kayıp en çok %${L.lowLoss}</li><li class="${tac ? 'ok' : ''}">${rev ? L.tacticLabel || 'Tuzağa düşme' : 'Tarihî hamle uygulandı'}</li></ul>`;
      if (tac && !rev && L.tacticText) html += `<p class="tac">✔ ${L.tacticText}</p>`;
    }
    html += `<div class="nums"><div><small>Kaybın</small><b>%${loss}</b></div><div><small>Düşman kaybı</small><b>%${eloss}</b></div>${!rev && L.history ? `<div><small>Tarihte</small><b>%${L.history.lossHist}</b></div>` : ''}</div>`;
    if (medal) html += `<div class="medalrow"><i class="medal big"></i><div><b>Tarihten İyi</b><small>Kendi planınla gerçek savaştakinden daha az kayıp verdin.</small></div></div>`;
    else if (res.win && scripted && !rev && L.history && loss < L.history.lossHist) html += `<p class="note">Tarihten İyi madalyası yalnızca kendi planınla kazanılır.</p>`;
    if (ch && res.win) html += `<div class="chal">${ch.n} %${ch.k} kayıpla kazanmıştı. Sen %${loss}: ${loss < ch.k ? '<b>meydan okumayı geçtin!</b>' : loss === ch.k ? '<b>berabere.</b>' : 'bir daha dene.'}</div>`;
    if (newRev) html += `<div class="unlock"><small>Gizli mod açıldı</small><b>Tarihi Yeniden Yaz</b><span>Bu kez ${L.reverse.you} sensin. Kaybeden tarafı zafere taşıyabilir misin?</span></div>`;
    if (res.win && !tac && !rev) html += `<p class="note">Üçüncü yıldız için o gün gerçekten yapılan hamleyi savaşta uygulamalısın.</p>`;
    if (!res.win) {
      const hi = (r.fails || 0) >= 2 ? 1 : 0;
      if (L.hints && L.hints[hi]) html += `<div class="hint"><small>İpucu${hi ? ' · daha açık' : ''}</small><p>${L.hints[hi]}</p></div>`;
    }
    html += `<div class="replays"><button class="rp" data-a="mine"><b>▶ Senin savaşın</b><small>Kısa 3D tekrar</small></button><button class="rp" data-a="real"><b>▶ ${rev ? 'Örnek çözüm' : 'Komutanın gerçek hamlesi'}</b><small>Aynı haritada</small></button></div>`;
    html += `<div class="btns">`;
    if (res.win && !rev) html += `<button class="primary wide" data-a="hist">Gerçekte ne oldu?</button>`;
    if (res.win && rev) html += `<button class="primary wide" data-a="alt">Alternatif tarih</button>`;
    if (!res.win) html += `<button class="primary wide" data-a="plan">Planı değiştir</button>`;
    html += `<div class="row">`;
    if (res.win && !scripted) html += `<button class="ghost" data-a="share">Meydan oku</button>`;
    html += `<button class="ghost" data-a="${res.win ? 'plan' : 'again'}">${res.win ? 'Yeniden planla' : 'Tekrar dene'}</button><button class="ghost" data-a="menu">Menü</button></div></div></div>`;
    cur.resultHtml = html;
    showResult();
  }
  function showResult() {
    cur.screen = 'result';
    modal(cur.resultHtml, 'res-sheet');
    on(el.modal, '[data-a=hist]', history);
    on(el.modal, '[data-a=alt]', altHistory);
    on(el.modal, '[data-a=plan]', () => { closeModal(); planScreen(); });
    on(el.modal, '[data-a=again]', () => { closeModal(); startBattle(cur.lastPlan.plan); });
    on(el.modal, '[data-a=menu]', menu);
    on(el.modal, '[data-a=share]', share);
    on(el.modal, '[data-a=mine]', () => replay('mine'));
    on(el.modal, '[data-a=real]', () => replay('real'));
  }

  // ---------- 3D TEKRAR: "Senin savaşın" ve "Komutanın gerçek hamlesi" ----------
  function replay(kind, then) {
    const L = cur.L; closeModal();
    cur.screen = 'replay';
    const plan = kind === 'mine' ? Object.assign({}, cur.lastPlan.plan, { replay: cur.lastPlan.cmds }) : { script: true };
    const S = H.Sim.create(L, plan);
    R.setLevel(L); clearLabels();
    const B = { S, logN: 0, warnN: 0, seen: {} };
    const title = kind === 'mine' ? 'Senin savaşın' : (L.reverseOf ? 'Örnek çözüm' : 'Komutanın gerçek hamlesi');
    setTop(`<div class="tt"><small>TEKRAR</small><b>${title}</b></div><button class="ghost sm skip" data-a="skip">Geç ›</button>`);
    setBottom(`<div class="rpbar"><p>${kind === 'real' && !L.reverseOf ? L.tacticText || '' : kind === 'real' ? 'Tuzaktan kaçınan örnek plan.' : 'Senin emirlerinle, aynı savaş baştan.'}</p><div class="prog"><span></span></div></div>`, 'bar-b');
    setFab(''); stageFab();
    let acc = 0, wait = 0;
    const done = () => { if (then) then(); else showResult(); };
    on(el.top, '[data-a=skip]', done);
    cur.frame = (dt) => {
      if (!S.ended) { acc += dt * 3; let n = 0; while (acc >= H.DT && n < 40 && !S.ended) { H.Sim.step(S); acc -= H.DT; n++; } }
      else { wait += dt; if (wait > 1.6 && cur.screen === 'replay') { cur.lastReplay = { kind, w: S.result.win, t: S.result.t.toFixed(2), loss: S.result.loss }; cur.screen = 'result'; done(); } }
      processLog(B, kind === 'mine');
      R.draw(S, Math.min(0.1, dt * 3), { mode: 'replay', sel: [] });
      const pg = $('.prog span', el.bottom); if (pg) pg.style.width = Math.min(100, S.t / H.TMAX * 100 * (S.ended ? 100 : 1)) + '%';
    };
  }

  // ---------- GERÇEKTE NE OLDU ----------
  function history() {
    const L = cur.L; closeModal();
    cur.screen = 'history'; setPage(''); showStage(true); enterLevel(L);
    const S = H.Sim.create(L, { script: true });
    let acc = 0;
    cur.frame = (dt) => { if (!S.ended) { acc += dt * 1.5; let n = 0; while (acc >= H.DT && n < 20 && !S.ended) { H.Sim.step(S); acc -= H.DT; n++; } } R.draw(S, dt * 1.5, { mode: 'replay', sel: [] }); };
    const h = L.history, r = rec(L);
    const i = mainIndex(L), next = H.LEVELS[i + 1];
    setFab(''); stageFab();
    setTop(`<button class="back" data-a="menu" aria-label="Menü">‹</button><div class="tt"><small>GERÇEKTE NE OLDU</small><b>${L.title} · ${L.year}</b></div><button class="icon" data-a="again" aria-label="Tekrar oynat">↺</button>`);
    setBottom(`<div class="hist">
      <p class="when">${L.date} · ${L.place}</p>
      <p class="body">${h.text}</p>
      <p class="simp">${h.simplified}</p>
      <div class="cmp"><div><small>Tarihte</small><b>${h.lossText}</b></div><div><small>Senin en iyin</small><b>%${r.bestLoss != null ? r.bestLoss : '–'} kayıp ${r.medal ? '<i class="medal"></i>' : ''}</b></div></div>
      <div class="row">${next ? `<button class="primary" data-a="next">Sonraki: ${next.title}</button>` : `<button class="primary" data-a="menu">Seferi tamamla</button>`}<button class="ghost" data-a="menu">Menü</button></div>
    </div>`, 'sheet-b tall');
    on(el.top, '[data-a=menu]', menu);
    on(el.top, '[data-a=again]', history);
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
      <div class="row"><button class="ghost" data-a="share">Meydan oku</button><button class="primary" data-a="menu">Menü</button></div>
    </div>`, 'alt-sheet');
    on(el.modal, '[data-a=menu]', menu);
    on(el.modal, '[data-a=share]', share);
  }

  // ---------- EĞİTİM SAHASI ----------
  const TUT_STEPS = [
    { id: 'sel', text: 'Bir birliğine <b>dokun</b>: seçilir ve altın halka çıkar. Birden fazlası için boş yere <b>basılı tut</b> ve kaydır.' },
    { id: 'path', text: 'Seçili birlikten parmağını <b>sürükleyerek yol çiz</b> (ya da alttaki <b>Yol çiz</b>). Haritaya tek dokunuş da olur: oraya gider.' },
    { id: 'pause', text: 'Üstteki <b>‖</b> ile savaşı <b>duraklat</b>. Duraklatınca da emir verebilirsin; hızı yanındaki düğmeyle değiştir.' },
    { id: 'amb', text: '<b>Süvari</b>yi yeşil parlayan <b>ormana</b> götür, sonra <b>Pusuda Bekle</b>. Açık alanda pusu işe yaramaz; oyun seni uyarır.' },
    { id: 'cam', text: '<b>Kamera</b>: tek parmak kaydırır, iki parmak yakınlaştırır ve döndürür. Sağ üstteki <b>Kuşbakışı</b> tüm alanı gösterir.' }
  ];
  const tut = { on: false, i: 0, t: 0, marks: {} };
  function tutorial() {
    const L = H.TUTORIAL;
    cur.L = L; closeModal(); setPage('');
    tut.on = true; tut.i = 0; tut.t = 0; tut.marks = {};
    startBattle({ pos: {}, orders: {}, set: {} }, { tutorial: true });
    cur.battle.speed = 0.5;
    const sb = $('[data-a=spd]', el.top); if (sb) sb.textContent = '½×';
    el.tut.hidden = false;
    renderTut();
  }
  function tutMark(id) { if (!tut.on) return; tut.marks[id] = true; }
  function renderTut() {
    const s = TUT_STEPS[tut.i];
    el.tut.innerHTML = `<div class="tc"><div class="tdots">${TUT_STEPS.map((x, i) => `<i class="${i < tut.i ? 'done' : i === tut.i ? 'cur' : ''}"></i>`).join('')}</div><p>${s.text}</p><div class="trow"><span class="ttime"></span><button class="ghost sm" data-t="next">İleri</button><button class="ghost sm" data-t="skip">Eğitimi geç</button></div></div>`;
    on(el.tut, '[data-t=next]', () => tutNext());
    on(el.tut, '[data-t=skip]', () => tutFinish(true));
  }
  function tutNext() { tut.i++; if (tut.i >= TUT_STEPS.length) return tutFinish(false); A.event(); renderTut(); }
  function tutFrame(dt) {
    if (!tut.on) return;
    tut.t += dt;
    const s = TUT_STEPS[tut.i];
    let ok = false;
    if (s.id === 'amb') { const u = unitById('suvari'); ok = !!(u && u.hidden && u.order && u.order.type === 'ambush'); }
    else ok = !!tut.marks[s.id];
    if (ok) { tut.marks = {}; tutNext(); return; }
    const tt = $('.ttime', el.tut); if (tt) tt.textContent = Math.max(0, Math.ceil(60 - tut.t)) + ' sn';
    if (tut.t > 75) tutFinish(false);
  }
  function tutEnd(silent) { if (!tut.on) return; tut.on = false; if (el.tut) { el.tut.hidden = true; el.tut.innerHTML = ''; } }
  function tutFinish(skipped) {
    tutEnd(); P.tutDone = true; save(); stopBattle();
    modal(`<p class="eyebrow">Eğitim Sahası</p><h2>${skipped ? 'Eğitim geçildi' : 'Hazırsın, komutan'}</h2>
      <ul class="steps sm"><li>Dokun: seç · basılı tut ve kaydır: çoklu seçim</li><li>Haritaya dokun: git · sürükle ya da <i>Yol çiz</i>: yol</li><li>Düşmana dokun: saldır · ‖ duraklat · ½× yavaşlat</li><li><i>Pusuda Bekle</i> yalnızca orman, tepe ardı ya da sisin içinde gizler</li><li>Tek parmak kaydır · iki parmak yakınlaştır, döndür, eğ · <i>Kuşbakışı</i></li></ul>
      <button class="primary wide" data-a="ok">İlk savaşa geç</button><button class="ghost wide" data-a="menu" style="margin-top:8px">Menü</button>`);
    on(el.modal, '[data-a=ok]', () => intro(H.LEVELS[0]));
    on(el.modal, '[data-a=menu]', menu);
  }

  // ---------- MEYDAN OKUMA ----------
  function b64e(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function b64d(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); }
  function chalText(c) {
    const L = findLevel(c.l);
    const t = L ? cleanTitle(L) : '';
    return `<b>${c.n}</b> ${t}${suffix(t)} %${c.k} kayıpla ${c.s ? stars(c.s) : ''} kazandı. Sen geçebilir misin?`;
  }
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
      const text = `${name}, ${cleanTitle(L)}${suffix(cleanTitle(L))} %${c.loss} kayıpla kazandı. Sen geçebilir misin?`;
      if (navigator.share) navigator.share({ title: 'HAMLE', text, url }).catch(() => {});
      else if (navigator.clipboard) navigator.clipboard.writeText(text + ' ' + url).then(() => toast('Bağlantı kopyalandı.', 'gold'), () => prompt('Bağlantıyı kopyala:', url));
      else prompt('Bağlantıyı kopyala:', url);
    };
    if (P.name) return go(P.name);
    modal(`<h2>Adın ne?</h2><p class="muted">Arkadaşın, meydan okumayı kimin gönderdiğini görsün.</p>
      <input id="nm" maxlength="20" autocomplete="given-name" placeholder="Adın" value="">
      <div class="row"><button class="ghost" data-a="x">Vazgeç</button><button class="primary" data-a="ok">Gönder</button></div>`);
    const inp = $('#nm', el.modal); setTimeout(() => inp.focus(), 50);
    on(el.modal, '[data-a=x]', showResult);
    on(el.modal, '[data-a=ok]', () => { const n = inp.value.trim().slice(0, 20); if (!n) { inp.focus(); return; } P.name = n; save(); showResult(); go(n); });
  }
  function readChallenge() {
    const m = /#m=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (!m) return null;
    try {
      const c = JSON.parse(b64d(m[1]));
      if (!c || !findLevel(c.l) || c.l === 'egitim') return null;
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
    el = { top: $('#top'), bottom: $('#bottom'), stage: $('#stage'), cv: $('#cv'), page: $('#page'), modal: $('#modal'), toasts: $('#toasts'), labels: $('#labels'), fab: $('#fab'), box: $('#boxsel'), tut: $('#tut'), pauseBanner: $('#paused') };
    try { R.init(el.cv, el.labels); }
    catch (e) {
      setPage(`<div class="menu"><header class="brand"><h1>HAMLE</h1><p>Bu cihaz 3D çizimi (WebGL) desteklemiyor ya da kapalı.</p><p class="muted">Tarayıcıyı güncelleyip yeniden dene.</p></header></div>`, 'pg-menu');
      return;
    }
    A.on = P.sound;
    if (window.ResizeObserver) new ResizeObserver(() => R.resize()).observe(el.stage);
    window.addEventListener('resize', () => R.resize());
    el.cv.addEventListener('pointerdown', pdown);
    el.cv.addEventListener('pointermove', pmove);
    el.cv.addEventListener('pointerup', pup);
    el.cv.addEventListener('pointercancel', (e) => { ptr.delete(e.pointerId); two = null; if (drag && drag.lp) clearTimeout(drag.lp); drag = null; hideBox(); });
    el.cv.addEventListener('wheel', wheel, { passive: false });
    el.cv.addEventListener('contextmenu', (e) => e.preventDefault());
    el.modal.addEventListener('click', (e) => { if (e.target === el.modal && cur.screen !== 'battle' && cur.screen !== 'result' && cur.screen !== 'tutorial') closeModal(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { A.stopDrums(); if (cur.screen === 'battle' && cur.battle && !cur.battle.S.ended) setPause(true); } });
    R.onQuality = () => {};
    menu();
    // yeni sürüm bildirimi
    const wasOld = P.ver ? P.ver !== H.VERSION : !!(P.seenHelp || Object.keys(P.levels || {}).length);
    if (wasOld) setTimeout(() => toast(`Yeni sürüm yüklendi: Hamle ${H.VERSION}. Artık tam komuta ve 3D savaş alanı var.`, 'gold', 5200), 600);
    if (P.ver !== H.VERSION) { P.ver = H.VERSION; save(); }
    const c = readChallenge();
    if (c) { cur.challenge = c; P.seenHelp = true; save(); closeModal(); challengeModal(c); history_clear(); }
    requestAnimationFrame(loop);
  };
  function history_clear() { try { window.history.replaceState(null, '', location.pathname); } catch (e) { /* yok */ } }

  // ---------- test kancaları (görünmez tarayıcı testleri için) ----------
  UI.debug = {
    menu, help, tutorial, intro: (id) => intro(findLevel(id)),
    plan: (id, p) => { const L = findLevel(id); cur.L = L; cur.plan = p ? JSON.parse(JSON.stringify(Object.assign({ pos: {}, orders: {}, set: {} }, p))) : { pos: {}, orders: {}, set: {} }; cur.plans[L.id] = cur.plan; planScreen(); },
    select: (ids) => { cur.sel = [].concat(ids); renderPanel(); },
    order: (k) => orderBtn(k), setting: (k) => settingBtn(k), group: (g) => selectGroup(g),
    start: () => tryStart(), battle: (p) => startBattle(p || cur.plan), commander: () => startBattle({ script: true }),
    pause: (v) => setPause(v),
    advance: (sec) => { const B = cur.battle; const n = Math.round(sec / H.DT); for (let i = 0; i < n && !B.S.ended; i++) H.Sim.step(B.S); processLog(B, true); },
    finish: () => { const B = cur.battle; while (!B.S.ended) H.Sim.step(B.S); B.endWait = 5; },
    replay: (k) => replay(k), history: () => history(), alt: () => altHistory(), challenge: (c) => challengeModal(c), encode: (o) => '#m=' + b64e(JSON.stringify(o)),
    progress: (p) => { Object.assign(P, p); save(); }, state: () => cur, screen: () => cur.screen,
    toScreen: (x, y) => R.toScreen(x, y, 10), unitScreen: (id, side) => { const S = liveS(); const u = S.units.find((v) => v.id === id && v.side === (side || 0)); return R.toScreen(u.x, u.y, 10); },
    birds: () => R.birdsEye(), cam: () => Object.assign({}, R.cam)
  };
})(globalThis.Hamle = globalThis.Hamle || {});
