/* HAMLE — render: parşömen harita, mürekkep arazi, nokta orduları (Canvas 2D) */
(function (H) {
  'use strict';
  const W = H.W, HG = H.HGT;
  const C = H.COLORS = {
    paper: '#ebdfc3', paper2: '#e2d3b2', ink: '#2b241a', inkSoft: 'rgba(43,36,26,0.55)', inkFaint: 'rgba(43,36,26,0.22)',
    blue: '#1b2a52', blueLight: '#3a4f86', red: '#86261b', redLight: '#b0493a', gold: '#b48a35', goldLight: '#d9b866',
    water: 'rgba(86,110,128,0.28)', night: '#0f1729'
  };
  // deterministik rastgele
  function prng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  H.prng = prng;

  const R = {
    cv: null, ctx: null, dpr: 1, cw: 0, ch: 0, s: 1, ox: 0, oy: 0,
    bg: null, bgKey: '', L: null, dots: new Map(), time: 0, fx: [], sparks: [], smoke: [],
    dragging: null, hoverSlot: null, selected: null, reveal: null, showLabels: true
  };
  H.R = R;

  R.attach = function (cv) { R.cv = cv; R.ctx = cv.getContext('2d'); R.resize(); };
  R.resize = function () {
    const cv = R.cv; if (!cv) return;
    const r = cv.getBoundingClientRect();
    R.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    R.cw = Math.max(10, r.width); R.ch = Math.max(10, r.height);
    cv.width = Math.round(R.cw * R.dpr); cv.height = Math.round(R.ch * R.dpr);
    const pad = 4;
    R.s = Math.min((R.cw - pad * 2) / W, (R.ch - pad * 2) / HG);
    R.ox = (R.cw - W * R.s) / 2; R.oy = (R.ch - HG * R.s) / 2;
    R.bgKey = '';
  };
  R.toWorld = (px, py) => ({ x: (px - R.ox) / R.s, y: (py - R.oy) / R.s });
  R.toScreen = (x, y) => ({ x: R.ox + x * R.s, y: R.oy + y * R.s });

  // ---------- arka plan: parşömen + arazi ----------
  function wob(rnd, a) { return (rnd() - 0.5) * a; }
  function inkEllipse(g, x, y, rx, ry, rnd, jit) {
    g.beginPath();
    const n = 46;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * 2;
      const k = 1 + Math.sin(t * 3 + x) * 0.03 + wob(rnd, jit || 0.02);
      const px = x + Math.cos(t) * rx * k, py = y + Math.sin(t) * ry * k;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath();
  }
  function drawTerrain(g, L, rnd) {
    const s = 1; // dünya birimiyle çiziyoruz (dönüşüm dışarıda)
    for (const t of L.terrain) {
      g.save();
      if (t.kind === 'lake') {
        inkEllipse(g, t.x, t.y, t.rx, t.ry, rnd, 0.02);
        g.fillStyle = 'rgba(88,112,128,0.30)'; g.fill();
        g.strokeStyle = C.inkSoft; g.lineWidth = 2.2; g.stroke();
        g.strokeStyle = 'rgba(43,36,26,0.25)'; g.lineWidth = 1.2;
        for (let i = -4; i <= 4; i++) {
          const yy = t.y + i * t.ry * 0.2; const half = Math.sqrt(Math.max(0, 1 - (i * 0.2) ** 2)) * t.rx * 0.8;
          for (let k = -half; k < half; k += 46) { g.beginPath(); g.moveTo(t.x + k, yy); g.quadraticCurveTo(t.x + k + 10, yy - 4, t.x + k + 22, yy); g.stroke(); }
        }
      } else if (t.kind === 'river') {
        const pts = t.pts;
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.strokeStyle = 'rgba(88,112,128,0.30)'; g.lineWidth = t.w * 2;
        g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
        for (const sgn of [-1, 1]) {
          g.strokeStyle = C.inkSoft; g.lineWidth = 1.8;
          g.beginPath();
          for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
            for (let k = 0; k <= 10; k++) {
              const f = k / 10, w = t.w * (0.9 + 0.15 * Math.sin((i * 10 + k) * 0.9));
              const px = a[0] + dx * f + nx * w * sgn, py = a[1] + dy * f + ny * w * sgn;
              (i === 0 && k === 0) ? g.moveTo(px, py) : g.lineTo(px, py);
            }
          }
          g.stroke();
        }
      } else if (t.kind === 'hill') {
        g.strokeStyle = C.inkSoft;
        for (let k = 0; k < 4; k++) {
          const f = 1 - k * 0.24;
          inkEllipse(g, t.x, t.y, t.rx * f, t.ry * f, rnd, 0.03);
          g.lineWidth = k === 0 ? 1.6 : 1.1; g.globalAlpha = k === 0 ? 0.85 : 0.55; g.stroke();
        }
        g.globalAlpha = 0.5; g.lineWidth = 1;
        // tarama çizgileri (hachure)
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * Math.PI * 2;
          const x1 = t.x + Math.cos(a) * t.rx, y1 = t.y + Math.sin(a) * t.ry;
          const x2 = t.x + Math.cos(a) * t.rx * 0.82, y2 = t.y + Math.sin(a) * t.ry * 0.82;
          g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        }
        g.globalAlpha = 1;
      } else if (t.kind === 'forest') {
        const n = Math.round((t.rx * t.ry) / 900);
        g.lineWidth = 1.2;
        const trees = [];
        for (let i = 0; i < n * 3 && trees.length < n; i++) {
          const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd());
          const x = t.x + Math.cos(a) * r * t.rx, y = t.y + Math.sin(a) * r * t.ry;
          if (x < -10 || x > W + 10) continue;
          trees.push([x, y, 9 + rnd() * 7]);
        }
        trees.sort((a, b) => a[1] - b[1]);
        for (const [x, y, rr] of trees) {
          g.fillStyle = 'rgba(60,72,46,0.18)';
          g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill();
          g.strokeStyle = 'rgba(43,36,26,0.55)';
          g.beginPath(); g.arc(x, y - 2, rr * 0.85, Math.PI * 0.95, Math.PI * 2.05); g.stroke();
          g.beginPath(); g.moveTo(x, y + rr * 0.2); g.lineTo(x, y + rr * 0.9); g.stroke();
        }
      } else if (t.kind === 'mud') {
        g.fillStyle = 'rgba(92,72,44,0.10)'; inkEllipse(g, t.x, t.y, t.rx, t.ry, rnd, 0.05); g.fill();
        g.strokeStyle = 'rgba(70,52,30,0.45)'; g.lineWidth = 1.1;
        for (let i = 0; i < 260; i++) {
          const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd());
          const x = t.x + Math.cos(a) * r * t.rx, y = t.y + Math.sin(a) * r * t.ry;
          if (rnd() < 0.6) { g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 5, y); g.stroke(); }
          else { g.fillStyle = 'rgba(70,52,30,0.5)'; g.fillRect(x, y, 2, 2); }
        }
      } else if (t.kind === 'marsh') {
        g.fillStyle = 'rgba(88,112,100,0.14)'; inkEllipse(g, t.x, t.y, t.rx, t.ry, rnd, 0.06); g.fill();
        g.strokeStyle = 'rgba(43,56,36,0.5)'; g.lineWidth = 1;
        for (let i = 0; i < 70; i++) {
          const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd());
          const x = t.x + Math.cos(a) * r * t.rx, y = t.y + Math.sin(a) * r * t.ry;
          g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.moveTo(x, y); g.lineTo(x - 3, y - 8); g.moveTo(x, y); g.lineTo(x + 3, y - 9); g.moveTo(x, y); g.lineTo(x, y - 10); g.stroke();
        }
      } else if (t.kind === 'brush') {
        g.strokeStyle = 'rgba(80,66,40,0.45)'; g.lineWidth = 1;
        for (let i = 0; i < 120; i++) {
          const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd());
          const x = t.x + Math.cos(a) * r * t.rx, y = t.y + Math.sin(a) * r * t.ry;
          g.beginPath(); g.moveTo(x - 4, y + 2); g.lineTo(x - 1, y - 4); g.lineTo(x + 1, y + 1); g.lineTo(x + 4, y - 3); g.stroke();
        }
      } else if (t.kind === 'spring') {
        g.strokeStyle = C.ink; g.lineWidth = 1.5; g.fillStyle = 'rgba(88,112,128,0.35)';
        g.beginPath(); g.arc(t.x, t.y, 13, 0, Math.PI * 2); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(t.x - 7, t.y); g.quadraticCurveTo(t.x - 3, t.y - 4, t.x, t.y); g.quadraticCurveTo(t.x + 3, t.y + 4, t.x + 7, t.y); g.stroke();
        if (t.label) label(g, t.label, t.x, t.y + 34, true);
      } else if (t.kind === 'fort') {
        g.strokeStyle = C.ink; g.lineWidth = 1.6; g.fillStyle = 'rgba(43,36,26,0.12)';
        g.beginPath(); g.rect(t.x - 40, t.y - 14, 80, 28); g.fill(); g.stroke();
        for (let i = -40; i < 40; i += 12) g.strokeRect(t.x + i, t.y - 22, 6, 8);
        if (t.label) label(g, t.label, t.x, t.y + 46, true);
      } else if (t.kind === 'label') {
        g.save(); g.translate(t.x, t.y); if (t.rot) g.rotate(t.rot);
        label(g, t.text, 0, 0, t.small); g.restore();
      }
      g.restore();
    }
  }
  function label(g, text, x, y, small) {
    g.save();
    g.fillStyle = small ? 'rgba(43,36,26,0.62)' : 'rgba(43,36,26,0.38)';
    g.font = `italic ${small ? 26 : 44}px ${H.SERIF}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (!small) { g.letterSpacing = '6px'; }
    g.fillText(text, x, y);
    g.restore();
  }
  H.SERIF = '"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,"Times New Roman",serif';

  function buildBg() {
    const L = R.L; if (!L) return;
    const key = L.id + ':' + R.cv.width + 'x' + R.cv.height;
    if (R.bgKey === key) return;
    R.bgKey = key;
    const c = R.bg || document.createElement('canvas');
    c.width = R.cv.width; c.height = R.cv.height;
    const g = c.getContext('2d');
    const d = R.dpr, s = R.s;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    // kâğıt
    g.setTransform(d, 0, 0, d, 0, 0);
    const x0 = R.ox, y0 = R.oy, w = W * s, h = HG * s;
    g.fillStyle = C.paper; g.fillRect(x0, y0, w, h);
    const rnd = prng(hash(L.id));
    // lekeler ve lifler
    for (let i = 0; i < 90; i++) {
      const x = x0 + rnd() * w, y = y0 + rnd() * h, r = 8 + rnd() * 50;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(150,118,70,${0.03 + rnd() * 0.05})`); gr.addColorStop(1, 'rgba(150,118,70,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(120,96,60,0.07)'; g.lineWidth = 0.6;
    for (let i = 0; i < 220; i++) {
      const x = x0 + rnd() * w, y = y0 + rnd() * h, l = 6 + rnd() * 20, a = rnd() * Math.PI;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = `rgba(90,70,40,${rnd() * 0.08})`;
      g.fillRect(x0 + rnd() * w, y0 + rnd() * h, 1, 1);
    }
    // vinyet
    const vg = g.createRadialGradient(x0 + w / 2, y0 + h / 2, Math.min(w, h) * 0.35, x0 + w / 2, y0 + h / 2, Math.max(w, h) * 0.72);
    vg.addColorStop(0, 'rgba(120,90,50,0)'); vg.addColorStop(1, 'rgba(110,80,40,0.28)');
    g.fillStyle = vg; g.fillRect(x0, y0, w, h);
    // arazi (dünya koordinatlarıyla)
    g.save();
    g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    g.setTransform(d * s, 0, 0, d * s, d * x0, d * y0);
    drawTerrain(g, L, prng(hash(L.id + 't')));
    g.restore();
    // çerçeve
    g.setTransform(d, 0, 0, d, 0, 0);
    g.strokeStyle = 'rgba(43,36,26,0.7)'; g.lineWidth = 1.2; g.strokeRect(x0 + 5.5, y0 + 5.5, w - 11, h - 11);
    g.strokeStyle = 'rgba(180,138,53,0.85)'; g.lineWidth = 0.8; g.strokeRect(x0 + 8.5, y0 + 8.5, w - 17, h - 17);
    // pusula
    compass(g, x0 + w - 30, y0 + 34, 13);
    R.bg = c;
  }
  function compass(g, x, y, r) {
    g.save(); g.translate(x, y);
    g.strokeStyle = 'rgba(43,36,26,0.6)'; g.fillStyle = 'rgba(180,138,53,0.85)'; g.lineWidth = 0.8;
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(0, -r - 5); g.lineTo(3, 0); g.lineTo(0, r * 0.6); g.lineTo(-3, 0); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = 'rgba(43,36,26,0.7)'; g.font = `9px ${H.SERIF}`; g.textAlign = 'center'; g.fillText('K', 0, -r - 8);
    g.restore();
  }
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  // ---------- noktalar ----------
  function dotsFor(u) {
    let D = R.dots.get(u.id + ':' + u.side);
    if (D) return D;
    const per = R.menPerDot || 40;
    const n = Math.max(26, Math.min(260, Math.round(u.men0 / per)));
    const rnd = prng(hash(u.id + u.side));
    const cav = u.type === 'hcav' || u.type === 'lcav';
    const ratio = cav ? 2.2 : (u.type === 'art' ? 3.2 : 3.4);
    const rows = Math.max(2, Math.round(Math.sqrt(n / ratio)));
    const cols = Math.ceil(n / rows);
    const pts = [];
    for (let i = 0; i < n; i++) {
      const c = i % cols, r = Math.floor(i / cols);
      const ox = (cols > 1 ? c / (cols - 1) : 0.5) * 2 - 1, oy = (rows > 1 ? r / (rows - 1) : 0.5) * 2 - 1;
      pts.push({ ox: ox + (rnd() - 0.5) * (1.6 / cols), oy: oy + (rnd() - 0.5) * (1.4 / rows), x: null, y: null, ph: rnd() * 6.28, k: 2.2 + rnd() * 3.4, sx: (rnd() - 0.5) * 2, sy: (rnd() - 0.5) * 2, ord: rnd() });
    }
    // kayıp sırasında rastgele noktalar söner
    const order = pts.map((p, i) => i).sort((a, b) => pts[a].ord - pts[b].ord);
    D = { pts, order, n, cav };
    R.dots.set(u.id + ':' + u.side, D);
    return D;
  }
  R.resetDots = function () { R.dots.clear(); R.fx.length = 0; R.sparks.length = 0; R.smoke.length = 0; };

  function formationSize(u) {
    let hw = u.r * 1.45, hd = u.r * 0.5;
    if (u.type === 'hcav' || u.type === 'lcav') { hw = u.r * 1.2; hd = u.r * 0.6; }
    if (u.type === 'art') { hw = u.r * 1.5; hd = u.r * 0.35; }
    if (u.yielding || u.beh === 'yield') { hw *= 1.18; hd *= 0.75; }
    return [hw, hd];
  }

  function updateDots(u, dt, instant) {
    const D = dotsFor(u);
    const f = u.facing, fx = Math.cos(f), fy = Math.sin(f), rx = -fy, ry = fx;
    const [hw, hd] = formationSize(u);
    const alive = u.state === 'gone' ? 0 : Math.ceil(D.n * Math.max(0, u.men) / u.men0);
    const t = R.time;
    const rout = u.state === 'rout';
    const dis = (u.disorder || 0) + (u.fleeing ? 0.35 : 0) + (u.pursuing ? 0.2 : 0);
    for (let j = 0; j < D.n; j++) {
      const i = D.order[j];
      const p = D.pts[i];
      p.alive = j < alive;
      let ox = p.ox * hw, oy = p.oy * hd;
      if (dis > 0) { ox += Math.sin(t * 1.3 + p.ph) * dis * u.r * 0.5 * p.sx; oy += Math.cos(t * 1.1 + p.ph) * dis * u.r * 0.45 * p.sy; }
      if (rout) { const k = Math.min(3, (u.routAge || 0) * 0.9); ox += p.sx * u.r * k; oy += p.sy * u.r * k * 1.6; }
      const tx = u.x + rx * ox + fx * oy, ty = u.y + ry * ox + fy * oy;
      if (p.x == null || instant) { p.x = tx; p.y = ty; continue; }
      const a = 1 - Math.exp(-dt * p.k * (rout ? 0.7 : 1));
      p.x += (tx - p.x) * a; p.y += (ty - p.y) * a;
    }
    return D;
  }

  // ---------- birim işaretleri ----------
  function glyph(g, type, x, y, sz, col) {
    g.save(); g.translate(x, y);
    const w = sz * 1.5, h = sz;
    g.fillStyle = col; g.strokeStyle = C.goldLight; g.lineWidth = 1.1;
    g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.fill(); g.stroke();
    g.strokeStyle = '#f3ead6'; g.lineWidth = 1.2; g.fillStyle = '#f3ead6';
    g.beginPath();
    const a = w / 2 - 2, b = h / 2 - 2;
    if (type === 'inf' || type === 'hinf' || type === 'jan') { g.moveTo(-a, -b); g.lineTo(a, b); g.moveTo(a, -b); g.lineTo(-a, b); }
    if (type === 'hinf') { g.moveTo(-a, 0); g.lineTo(a, 0); }
    if (type === 'hcav' || type === 'lcav') { g.moveTo(-a, b); g.lineTo(a, -b); }
    if (type === 'arch') { g.moveTo(-a * 0.2, -b); g.quadraticCurveTo(a * 0.9, 0, -a * 0.2, b); g.moveTo(-a * 0.2, -b); g.lineTo(-a * 0.2, b); }
    g.stroke();
    if (type === 'lcav') { g.beginPath(); g.arc(-a * 0.45, -b * 0.3, 1.4, 0, 6.3); g.fill(); }
    if (type === 'art' || type === 'jan') { g.beginPath(); g.arc(0, 0, type === 'art' ? 2.4 : 1.6, 0, 6.3); g.fill(); }
    g.restore();
  }
  R.glyph = glyph;

  // ---------- efektler ----------
  function addFx(S) {
    if (!S || !S.fx.length) return;
    for (const f of S.fx) {
      if (f.k === 'arrow' || f.k === 'musket') {
        const n = f.k === 'arrow' ? 3 : 1;
        for (let i = 0; i < n; i++) R.fx.push({ k: f.k, x: f.x + (Math.random() - 0.5) * 30, y: f.y + (Math.random() - 0.5) * 16, tx: f.tx + (Math.random() - 0.5) * 50, ty: f.ty + (Math.random() - 0.5) * 30, t: 0, life: f.k === 'arrow' ? 0.7 : 0.25, side: f.side });
        if (f.k === 'musket') R.smoke.push({ x: f.x, y: f.y, r: 10, a: 0.35, t: 0 });
      } else if (f.k === 'shot') {
        R.fx.push({ k: 'ball', x: f.x, y: f.y, tx: f.tx, ty: f.ty, t: 0, life: 0.45 });
        for (let i = 0; i < 3; i++) R.smoke.push({ x: f.x + (Math.random() - 0.5) * 30, y: f.y + (Math.random() - 0.5) * 16, r: 14, a: 0.5, t: 0 });
      } else if (f.k === 'boom' || f.k === 'stakes') {
        for (let i = 0; i < (f.k === 'boom' ? 6 : 10); i++) R.sparks.push({ x: f.x + (Math.random() - 0.5) * 60, y: f.y + (Math.random() - 0.5) * 30, t: 0, life: 0.5 + Math.random() * 0.4 });
        if (f.k === 'boom') for (let i = 0; i < 4; i++) R.smoke.push({ x: f.x + (Math.random() - 0.5) * 50, y: f.y, r: 18, a: 0.5, t: 0 });
      }
      if (H.Audio) H.Audio.fx(f.k);
    }
    S.fx.length = 0;
  }

  function drawFx(g, dt) {
    // duman
    for (let i = R.smoke.length - 1; i >= 0; i--) {
      const s = R.smoke[i]; s.t += dt; s.r += dt * 16; s.y -= dt * 6; s.a -= dt * 0.22;
      if (s.a <= 0) { R.smoke.splice(i, 1); continue; }
      const sg = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      sg.addColorStop(0, `rgba(120,112,100,${s.a * 0.55})`); sg.addColorStop(1, 'rgba(120,112,100,0)');
      g.fillStyle = sg; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 6.3); g.fill();
    }
    // oklar
    g.lineWidth = 1.3;
    for (let i = R.fx.length - 1; i >= 0; i--) {
      const f = R.fx[i]; f.t += dt;
      const p = f.t / f.life;
      if (p >= 1) { R.fx.splice(i, 1); continue; }
      const x = f.x + (f.tx - f.x) * p, y = f.y + (f.ty - f.y) * p - Math.sin(p * Math.PI) * (f.k === 'arrow' ? 40 : 6);
      if (f.k === 'ball') { g.fillStyle = C.ink; g.beginPath(); g.arc(x, y, 3, 0, 6.3); g.fill(); continue; }
      const p2 = Math.max(0, p - 0.08);
      const x2 = f.x + (f.tx - f.x) * p2, y2 = f.y + (f.ty - f.y) * p2 - Math.sin(p2 * Math.PI) * (f.k === 'arrow' ? 40 : 6);
      g.strokeStyle = f.k === 'musket' ? 'rgba(200,150,60,0.8)' : 'rgba(43,36,26,0.75)';
      g.beginPath(); g.moveTo(x2, y2); g.lineTo(x, y); g.stroke();
    }
    // kıvılcımlar
    for (let i = R.sparks.length - 1; i >= 0; i--) {
      const s = R.sparks[i]; s.t += dt;
      if (s.t > s.life) { R.sparks.splice(i, 1); continue; }
      g.fillStyle = `rgba(217,184,102,${1 - s.t / s.life})`;
      g.fillRect(s.x - 1.5, s.y - 1.5, 3, 3);
    }
  }

  // ---------- ana çizim ----------
  R.setLevel = function (L) { R.L = L; R.bgKey = ''; R.resetDots(); R.menPerDot = Math.max(30, (L.player.concat(L.enemy).reduce((a, u) => a + u.men, 0)) / 2600); };

  /** mode: 'plan' | 'battle' | 'static'; S: sim durumu ya da plan için sahte birimler */
  R.draw = function (units, S, dt, opts) {
    opts = opts || {};
    const g = R.ctx; if (!g || !R.L) return;
    R.time += dt;
    R.labels = [];
    buildBg();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, R.cv.width, R.cv.height);
    g.drawImage(R.bg, 0, 0);
    const d = R.dpr, s = R.s;
    g.save();
    g.setTransform(d * s, 0, 0, d * s, d * R.ox, d * R.oy);
    g.beginPath(); g.rect(0, 0, W, HG); g.clip();
    // bayrak/olay işaretleri
    if (S) drawFlags(g, S, dt);
    // planlama yuvaları
    if (opts.slots) drawSlots(g, opts.slots, opts);
    if (opts.zones) drawZones(g, opts.zones);
    addFx(S);
    // kazıklar
    for (const u of units) if (u.beh === 'stakes' && u.state !== 'gone' && u.state !== 'rout' && !opts.noStakes) drawStakes(g, u);
    // noktalar
    for (const u of units) {
      if (u.state === 'gone') continue;
      if (u.state === 'rout') u.routAge = (u.routAge || 0) + dt; else u.routAge = 0;
      const hiddenEnemy = u.side === 1 && u.hidden && !u.revealed;
      if (hiddenEnemy && !opts.showAll) continue;
      const D = updateDots(u, dt, opts.instant);
      const col = u.side === 0 ? C.blue : C.red;
      let alpha = (u.hidden && !u.revealed) ? 0.38 : 1;
      if (u.state === 'rout') alpha *= Math.max(0.15, 1 - (u.routAge || 0) * 0.18);
      g.globalAlpha = alpha;
      g.fillStyle = col;
      const sz = Math.max(3, 2.1 / s);
      for (const p of D.pts) if (p.alive) g.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
      g.globalAlpha = 1;
      // çatışma kıvılcımı
      if (u.engaged && u.engaged.length && Math.random() < 0.25 * dt * 60) {
        const e = u.engaged[0];
        R.sparks.push({ x: (u.x + e.x) / 2 + (Math.random() - 0.5) * 50, y: (u.y + e.y) / 2 + (Math.random() - 0.5) * 30, t: 0, life: 0.35 });
      }
    }
    drawFx(g, dt);
    // işaretler ve etiketler
    for (const u of units) {
      if (u.state === 'gone') continue;
      const hiddenEnemy = u.side === 1 && u.hidden && !u.revealed;
      if (hiddenEnemy && !opts.showAll) continue;
      drawMarker(g, u, opts);
    }
    if (R.reveal) drawReveal(g, R.reveal, dt);
    g.restore();
  };

  function drawMarker(g, u, opts) {
    const s = R.s;
    const k = 1 / s; // ekran pikselini dünya birimine çevir
    const col = u.side === 0 ? C.blue : C.red;
    const fy = u.side === 0 ? -1 : 1;
    const my = u.y - u.r * 0.65 - 12 * k;
    let a = u.state === 'rout' ? Math.max(0, 0.8 - (u.routAge || 0) * 0.3) : 1;
    if (a <= 0) return;
    g.globalAlpha = a;
    if (opts.mode === 'plan' && u.side === 0) {
      // seçili / sürüklenen halkası
      if (R.selected === u.id || (R.dragging && R.dragging.id === u.id)) {
        g.strokeStyle = C.gold; g.lineWidth = 2.2 * k;
        g.setLineDash([6 * k, 4 * k]);
        g.beginPath(); g.ellipse(u.x, u.y, u.r * 1.65, u.r * 0.95, 0, 0, 6.3); g.stroke(); g.setLineDash([]);
      }
    }
    glyph(g, u.type, u.x, my, 9 * k, col);
    if (u.commander) {
      g.fillStyle = C.goldLight; g.strokeStyle = C.ink; g.lineWidth = 0.8 * k;
      star(g, u.x + 10 * k, my - 9 * k, 3.6 * k); g.fill(); g.stroke();
    }
    const showName = opts.mode === 'plan' || opts.mode === 'static' || opts.labels;
    if (showName) {
      g.font = `${opts.mode === 'plan' && u.side === 0 ? 600 : 400} ${11 * k}px ${H.SERIF}`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const txt = u.short || u.name;
      const hasTag = u.side === 0 && u.card && opts.mode === 'plan';
      g.font = (opts.mode === 'plan' && u.side === 0 ? '600 ' : '400 ') + (11 * k) + 'px ' + H.SERIF;
      const tw = g.measureText(txt).width;
      const ty = placeLabel(u.x, u.y + u.r * 0.6 + 12 * k, Math.max(tw, hasTag ? 90 * k : 0), (hasTag ? 32 : 15) * k, k, u.side === 0 && opts.mode === 'plan');
      if (ty == null) { g.globalAlpha = 1; return; }
      g.lineWidth = 3 * k; g.strokeStyle = 'rgba(235,223,195,0.92)'; g.strokeText(txt, u.x, ty);
      g.fillStyle = u.side === 0 ? C.blue : C.red; g.fillText(txt, u.x, ty);
      if (hasTag) {
        const cn = H.CARDS[u.card].name;
        g.font = `italic ${10.5 * k}px ${H.SERIF}`;
        const w = g.measureText(cn).width + 12 * k;
        const by = ty + 15 * k;
        g.fillStyle = 'rgba(180,138,53,0.95)';
        roundRect(g, u.x - w / 2, by - 8 * k, w, 16 * k, 8 * k); g.fill();
        g.fillStyle = '#1a1408'; g.fillText(cn, u.x, by + 0.5 * k);
      }
      if (u.hidden && u.side === 0) {
        g.font = `italic ${10 * k}px ${H.SERIF}`; g.fillStyle = C.inkSoft; g.fillText('gizli', u.x, my - 14 * k);
      }
    }
    g.globalAlpha = 1;
  }
  // basit etiket yerleştirme: çakışırsa aşağı/yukarı kaydır, olmazsa atla
  function placeLabel(x, y, w, h, k, force) {
    const tries = [0, 14 * k, -14 * k, 28 * k];
    for (const o of tries) {
      const r = { x0: x - w / 2 - 2 * k, x1: x + w / 2 + 2 * k, y0: y + o - 8 * k, y1: y + o - 8 * k + h };
      if (!R.labels.some((q) => r.x0 < q.x1 && r.x1 > q.x0 && r.y0 < q.y1 && r.y1 > q.y0)) { R.labels.push(r); return y + o; }
    }
    if (force) { R.labels.push({ x0: x - w / 2, x1: x + w / 2, y0: y - 8 * k, y1: y - 8 * k + h }); return y; }
    return null;
  }
  R.placeLabel = placeLabel;
  function star(g, x, y, r) {
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath();
  }
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  R.roundRect = roundRect;

  function drawStakes(g, u) {
    const f = u.facing, fx = Math.cos(f), fy = Math.sin(f), rx = -fy, ry = fx;
    const hw = u.r * 1.6;
    g.strokeStyle = 'rgba(70,48,20,0.85)'; g.lineWidth = 2;
    for (let o = -hw; o <= hw; o += 13) {
      const x = u.x + rx * o + fx * (u.r * 0.85), y = u.y + ry * o + fy * (u.r * 0.85);
      g.beginPath(); g.moveTo(x - fx * 4 - rx * 3, y - fy * 4 - ry * 3); g.lineTo(x + fx * 9, y + fy * 9); g.stroke();
    }
  }

  function drawSlots(g, slots, opts) {
    const k = 1 / R.s;
    for (const sl of slots) {
      const occ = opts.occupied && opts.occupied[sl.id];
      const hot = R.hoverSlot === sl.id;
      g.save();
      g.strokeStyle = hot ? C.gold : 'rgba(180,138,53,0.8)';
      g.lineWidth = (hot ? 2.4 : 1.4) * k;
      g.setLineDash([5 * k, 5 * k]);
      g.beginPath(); g.ellipse(sl.x, sl.y, 62, 34, 0, 0, 6.3); g.stroke();
      g.setLineDash([]);
      if (hot) { g.fillStyle = 'rgba(217,184,102,0.18)'; g.fill(); }
      if (!occ) {
        g.font = `italic ${10.5 * k}px ${H.SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = 'rgba(43,36,26,0.6)';
        g.fillText(sl.label, sl.x, sl.y);
      }
      if (sl.cover) {
        // göz simgesi (gizli nokta)
        const x = sl.x + 52, y = sl.y - 26;
        g.strokeStyle = 'rgba(43,36,26,0.7)'; g.lineWidth = 1.2 * k;
        g.beginPath(); g.ellipse(x, y, 9, 5, 0, 0, 6.3); g.stroke();
        g.beginPath(); g.moveTo(x - 10, y + 6); g.lineTo(x + 10, y - 6); g.stroke();
      }
      g.restore();
    }
  }
  function drawZones() {}

  function drawFlags(g, S, dt) {
    const fl = S.flags;
    if (fl.fire) {
      const f = fl.fire;
      const age = S.t - f.t;
      const a = Math.min(1, age / 3);
      // duman bulutları, kayan
      for (let i = 0; i < 9; i++) {
        const ph = i * 1.7;
        const x = f.x + Math.sin(R.time * 0.2 + ph) * f.rx * 0.6 + (i - 4) * f.rx * 0.12;
        const y = f.y + Math.cos(R.time * 0.17 + ph) * f.ry * 0.5;
        const r = 70 + 30 * Math.sin(R.time * 0.5 + ph);
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, `rgba(150,140,128,${0.30 * a})`); gr.addColorStop(1, 'rgba(150,140,128,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill();
      }
      const p = S.L.points.fire;
      for (let i = 0; i < 5; i++) {
        const x = p.x + (i - 2) * 16, y = p.y + Math.sin(R.time * 9 + i) * 3;
        g.fillStyle = 'rgba(196,96,30,0.85)';
        g.beginPath(); g.moveTo(x - 5, y + 6); g.quadraticCurveTo(x, y - 14 - 5 * Math.sin(R.time * 11 + i), x + 5, y + 6); g.fill();
      }
    }
    if (fl.water) {
      const p = S.L.points.water;
      g.strokeStyle = fl.water.side === 0 ? C.blue : C.red; g.lineWidth = 3;
      g.beginPath(); g.arc(p.x, p.y, 26 + Math.sin(R.time * 3) * 2, 0, 6.3); g.stroke();
    }
    if (fl.hill && S.L.points && S.L.points.hill) {
      const p = S.L.points.hill;
      g.strokeStyle = C.ink; g.lineWidth = 2;
      g.beginPath(); g.moveTo(p.x, p.y - 110); g.lineTo(p.x, p.y - 160); g.stroke();
      g.fillStyle = fl.hill.side === 0 ? C.blue : C.red;
      g.beginPath(); g.moveTo(p.x, p.y - 160); g.lineTo(p.x + 30, p.y - 150); g.lineTo(p.x, p.y - 140); g.fill();
    }
    // sis (Austerlitz): zaman içinde kalkar
    for (const t of S.L.terrain) if (t.kind === 'fog') {
      const a = Math.max(0, 0.55 - S.t * 0.025) * (fl.hill ? 0.3 : 1);
      if (a <= 0.01) continue;
      for (let i = 0; i < 6; i++) {
        const x = t.x + (i - 2.5) * t.rx * 0.35 + Math.sin(R.time * 0.15 + i) * 20, y = t.y + Math.cos(R.time * 0.12 + i * 2) * t.ry * 0.3;
        const gr = g.createRadialGradient(x, y, 0, x, y, t.rx * 0.45);
        gr.addColorStop(0, `rgba(245,242,236,${a})`); gr.addColorStop(1, 'rgba(245,242,236,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, t.rx * 0.45, 0, 6.3); g.fill();
      }
    }
  }

  // ---------- "Gerçekte ne oldu" oklar ----------
  R.startReveal = function (arrows) { arrows.forEach((a) => { a._ly = null; }); R.reveal = { arrows, t: 0 }; };
  R.stopReveal = function () { R.reveal = null; };
  function drawReveal(g, rv, dt) {
    rv.t += dt;
    const k = 1 / R.s;
    rv.arrows.forEach((a, i) => {
      const start = i * 1.1, p = Math.max(0, Math.min(1, (rv.t - start) / 1.2));
      if (p <= 0) return;
      const pts = a.pts;
      // polilinin uzunluğu
      let tot = 0; const seg = [];
      for (let j = 0; j < pts.length - 1; j++) { const l = Math.hypot(pts[j + 1][0] - pts[j][0], pts[j + 1][1] - pts[j][1]); seg.push(l); tot += l; }
      let rem = tot * ease(p);
      const col = a.gold ? C.gold : (a.side === 0 ? C.blue : C.red);
      g.strokeStyle = col; g.lineWidth = (a.gold ? 5 : 3.5) * k * 1.6; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      let ex = pts[0][0], ey = pts[0][1], ang = 0;
      for (let j = 0; j < seg.length; j++) {
        const l = Math.min(seg[j], rem);
        const dx = pts[j + 1][0] - pts[j][0], dy = pts[j + 1][1] - pts[j][1];
        ex = pts[j][0] + dx * (l / seg[j]); ey = pts[j][1] + dy * (l / seg[j]); ang = Math.atan2(dy, dx);
        g.lineTo(ex, ey);
        rem -= l; if (rem <= 0) break;
      }
      g.globalAlpha = 0.9; g.stroke();
      // ok ucu
      const hl = 22;
      g.fillStyle = col;
      g.beginPath(); g.moveTo(ex + Math.cos(ang) * 6, ey + Math.sin(ang) * 6);
      g.lineTo(ex - Math.cos(ang - 0.45) * hl, ey - Math.sin(ang - 0.45) * hl);
      g.lineTo(ex - Math.cos(ang + 0.45) * hl, ey - Math.sin(ang + 0.45) * hl); g.closePath(); g.fill();
      g.globalAlpha = 1;
      if (a.label && p > 0.6) {
        const mid = pts[Math.floor((pts.length - 1) / 2)];
        const lx = (mid[0] + ex) / 2; let ly = (mid[1] + ey) / 2;
        g.font = `italic 600 ${12.5 * k}px ${H.SERIF}`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.globalAlpha = Math.min(1, (p - 0.6) * 3);
        const w = g.measureText(a.label).width + 14 * k;
        let lx2 = Math.max(w / 2 + 10, Math.min(W - w / 2 - 10, lx));
        if (!a._ly) { a._ly = placeLabel(lx2, ly, w, 22 * k, k, true); a._rect = R.labels[R.labels.length - 1]; } else R.labels.push(a._rect);
        ly = a._ly;
        g.fillStyle = 'rgba(235,223,195,0.93)'; roundRect(g, lx2 - w / 2, ly - 10 * k, w, 20 * k, 4 * k); g.fill();
        g.strokeStyle = col; g.lineWidth = 1 * k; g.stroke();
        g.fillStyle = C.ink; g.fillText(a.label, lx2, ly);
        g.globalAlpha = 1;
      }
    });
  }
  const ease = (p) => 1 - Math.pow(1 - p, 3);
})(globalThis.Hamle = globalThis.Hamle || {});
