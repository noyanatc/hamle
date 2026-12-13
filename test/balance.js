// Denge testi (tam komuta): tarihi senaryo kazanmalı ve en iyi sonucu vermeli,
// rastgele emirler çoğunlukla kaybetmeli, birden fazla akıllı plan kazanabilmeli.
// Kullanım: node test/balance.js <id|all> [N] [-v]
const path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..');
require(path.join(root, 'js/sim.js'));
require(path.join(root, 'js/levels/_common.js'));
for (const f of fs.readdirSync(path.join(root, 'js/levels')).filter((f) => /^\d/.test(f)).sort()) require(path.join(root, 'js/levels', f));
const H = globalThis.Hamle;
const only = process.argv[2] || 'all';
const N = +process.argv[3] || 120;
const verbose = process.argv.includes('-v');
let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const ORD = ['charge', 'hold', 'retreat', 'feint', 'ambush', 'flank', 'skirmish', 'move', 'attack', null, null];
function randOrder(L, u) {
  const t = pick(ORD);
  if (!t) return null;
  if (t === 'move') return { type: 'move', pts: [[60 + rnd() * 880, 200 + rnd() * 1200]] };
  if (t === 'attack') return { type: 'attack', target: pick(L.enemy).id };
  return t;
}
function randPlan(L) {
  const y0 = H.deployY(L), pos = {}, orders = {}, set = {};
  for (const u of L.player) {
    pos[u.id] = rnd() < 0.5 ? (() => { const s = pick(L.slots); return { x: s.x, y: s.y }; })() : { x: 60 + rnd() * 880, y: y0 + rnd() * (1420 - y0) };
    const o = randOrder(L, u); if (o) orders[u.id] = o;
    set[u.id] = { form: pick(['line', 'line', 'column', 'wedge', 'crescent']), pace: pick(['walk', 'walk', 'run']), pursue: rnd() < 0.7 };
  }
  // savaş sırasında rastgele bir-iki emir
  const replay = [];
  const k = Math.floor(rnd() * 3);
  for (let i = 0; i < k; i++) { const u = pick(L.player); const o = randOrder(L, u); if (o) replay.push({ step: 30 + Math.floor(rnd() * 900), uids: [u.id], o: typeof o === 'string' ? { type: o } : o }); }
  replay.sort((a, b) => a.step - b.step);
  return { pos, orders, set, replay };
}
H.randPlan = randPlan;
// akıllı ama tarihi olmayan planlar
function altPlans(L) {
  const sc = L.script, out = [];
  if (!sc) return out;
  const base = { pos: Object.assign({}, sc.pos), orders: Object.assign({}, sc.orders || {}), set: JSON.parse(JSON.stringify(sc.set || {})) };
  out.push({ name: 'yalnız açılış', plan: base });
  const all = { pos: base.pos, orders: {}, set: {} }; for (const u of L.player) all.orders[u.id] = 'charge'; out.push({ name: 'topyekûn hücum', plan: all });
  const hold = { pos: base.pos, orders: {}, set: {} }; for (const u of L.player) hold.orders[u.id] = 'hold'; out.push({ name: 'herkes hattı tutar', plan: hold });
  for (const a of L.alts || []) out.push(a);
  return out;
}
const pct = (x) => (x * 100).toFixed(1);
function describe(r) { return `${r.win ? 'ZAFER' : 'yenilgi'}(${r.reason}) t=${r.t.toFixed(1)} kayıp=%${pct(r.loss)} düşman=%${pct(r.eloss)}${r.tactic ? ' ★tarihî' : ''}`; }
let fail = 0;
function check(L, label) {
  const S = H.Sim.run(L, { script: true });
  const r = S.result;
  const errs = [];
  if (!r.win) errs.push('tarihi senaryo kaybediyor');
  if (r.win && !r.tactic) errs.push('tarihi senaryo tarihî hamle sayılmıyor');
  const S0 = H.Sim.run(L, {});
  let wins = 0, minWin = 1, minPlan = null, tacticWins = 0; const wl = [];
  for (let i = 0; i < N; i++) {
    const p = randPlan(L);
    const R = H.Sim.run(L, p).result;
    if (R.win && process.argv.includes('-why')) console.log('    kazanan:', R.reason, (R.loss*100).toFixed(1), JSON.stringify(p.orders), JSON.stringify(Object.fromEntries(Object.entries(p.set).map(([k,v])=>[k,v.form]))), JSON.stringify(p.replay.map(c=>c.uids[0]+':'+c.o.type)));
    if (R.win) { wl.push(R.loss); wins++; if (R.tactic) tacticWins++; if (R.loss < minWin) { minWin = R.loss; minPlan = p; } }
  }
  const alts = altPlans(L).map((a) => ({ name: a.name, r: H.Sim.run(L, a.plan).result }));
  const smartWins = alts.filter((a) => a.r.win);
  const rate = wins / N;
  if (rate > 0.3) errs.push(`rastgele zafer oranı yüksek (%${pct(rate)})`);
  if (!smartWins.length && wins === 0) errs.push('tarihi plandan başka kazanan plan yok');
  // Tarihi plan: akıllı planların hepsinden ve rastgele zaferlerin büyük çoğunluğundan (alt çeyrek) iyi olmalı.
  // (Oyuncunun tarihten daha iyisini yapabilmesi bilerek açık bırakıldı: 'Tarihten İyi' madalyası bunun için.)
  wl.sort((a, b) => a - b);
  const q = wl.length >= 4 ? wl[Math.floor(wl.length * 0.25)] : (wl.length ? wl[0] : 1);
  const bestOther = Math.min(q, ...smartWins.filter((a) => a.name !== 'yalnız açılış').map((a) => a.r.loss));
  // Ters modlarda tarihî bir plan yok; senaryo yalnızca örnek çözüm. "En iyi" ölçüsü tarihî bölümlere uygulanır.
  if (!L.reverseOf && r.win && r.loss > bestOther + 0.01) errs.push(`tarihi plan en iyi değil (%${pct(r.loss)} > %${pct(bestOther)})`);
  console.log(`\n== ${label}`);
  console.log(`  tarihi plan : ${describe(r)} | tarih=%${L.history ? L.history.lossHist : '-'} düşük=%${L.lowLoss} işaretler=${JSON.stringify(S.marks)}`);
  console.log(`  emirsiz     : ${describe(S0.result)}`);
  console.log(`  rastgele    : ${wins}/${N} zafer (%${pct(rate)}), tarihî hamleli ${tacticWins}, en az kayıp %${pct(minWin)}, alt çeyrek %${pct(q)}`);
  for (const a of alts) console.log(`  akıllı plan : ${a.name.padEnd(20)} ${describe(a.r)}`);
  if (verbose && minPlan) console.log('  en iyi rastgele: ' + JSON.stringify(minPlan));
  if (errs.length) { fail++; console.log('  ✗ ' + errs.join('; ')); } else console.log('  ✓ geçti');
}
for (const L of H.LEVELS) {
  if (only === 'all' || only === L.id) check(L, L.title);
  if (L.reverse && (only === 'all' || only === L.reverse.id)) check(L.reverse, L.reverse.title);
}
// Noyan'ın Malazgirt planı: açık alanda pusu uyarısı savaş başlamadan görünmeli
if (only === 'all' || only === 'malazgirt' || only === 'noyan') {
  const L = H.LEVELS.find((x) => x.id === 'malazgirt');
  const S = H.Sim.create(L, L.noyanPlan);
  const warned = S.warn.filter((w) => w.open).map((w) => w.u);
  const ok = warned.includes('sol') && warned.includes('sag') && S.warn[0].text === H.WARN_OPEN;
  const R = H.Sim.run(L, L.noyanPlan).result;
  console.log(`\n== Noyan'ın Malazgirt planı: ${describe(R)} | savaş öncesi uyarı: ${ok ? 'VAR (' + warned.join(', ') + ')' : 'YOK'}`);
  if (!ok) { fail++; console.log('  ✗ açık alan uyarısı görünmüyor'); }
}
console.log(fail ? `\nBAŞARISIZ: ${fail}` : '\nTÜMÜ GEÇTİ');
process.exitCode = fail ? 1 : 0;
