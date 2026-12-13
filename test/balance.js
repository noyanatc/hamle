// Denge testi: doğru plan kazanmalı, rastgele planlar çoğunlukla kaybetmeli
const path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..');
require(path.join(root, 'js/sim.js'));
require(path.join(root, 'js/levels/_common.js'));
for (const f of fs.readdirSync(path.join(root, 'js/levels')).filter((f) => /^\d/.test(f)).sort()) require(path.join(root, 'js/levels', f));
const H = globalThis.Hamle;
const only = process.argv[2];
const N = +process.argv[3] || 200;
let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
function randPlan(L) {
  const slots = L.slots.map((s) => s.id).sort(() => rnd() - 0.5);
  const place = {}; L.player.forEach((u, i) => (place[u.id] = slots[i]));
  const cards = {}; const units = L.player.slice().sort(() => rnd() - 0.5);
  for (const c of L.cards) {
    if (rnd() < 0.25) continue;
    const def = H.CARDS[c];
    const cand = units.filter((u) => !cards[u.id] && (!def.types || def.types.includes(u.type)));
    if (cand.length) cards[cand[Math.floor(rnd() * cand.length)].id] = c;
  }
  return { place, cards };
}
function describe(S) { const r = S.result; return `${r.win ? 'ZAFER' : 'yenilgi'}(${r.reason}) t=${r.t.toFixed(1)} kayıp=%${(r.loss * 100).toFixed(1)} düşman=%${(r.eloss * 100).toFixed(1)}`; }
let fail = 0;
const verbose = process.argv.includes('-v');
function check(L, label) {
  const S = H.Sim.run(L, L.best);
  const sol = L.solution ? L.solution(L.best, L) : true;
  if (!S.result.win) fail++;
  const S0 = H.Sim.run(L, { place: {}, cards: {} });
  let wins = 0, tri = 0, nearWins = [];
  for (let i = 0; i < N; i++) {
    const p = randPlan(L); const R = H.Sim.run(L, p);
    if (R.result.win) { wins++; if (L.solution && L.solution(p, L)) tri++; else nearWins.push(JSON.stringify(p)); }
  }
  console.log(`\n== ${label}`);
  console.log(`  en iyi plan: ${describe(S)} çözüm=${sol} | tarih=%${L.history ? L.history.lossHist : '-'} düşük=%${L.lowLoss}`);
  console.log(`  varsayılan : ${describe(S0)}`);
  console.log(`  rastgele   : ${wins}/${N} zafer (%${(100 * wins / N).toFixed(0)}), çözümlü ${tri}`);
  if (verbose) {
    nearWins.slice(0, 6).forEach((w) => console.log('    çözümsüz zafer:', w));
    for (const e of S.log.filter((e) => e.kind !== 'charge')) console.log('    ', e.t.toFixed(1), e.side, e.kind, e.u || e.id || '');
    for (const u of S.units) console.log('    ', u.side, u.id.padEnd(12), u.state.padEnd(5), Math.round(u.men) + '/' + u.men0, 'mor', Math.round(u.morale), 'pos', Math.round(u.x), Math.round(u.y));
  }
  const nonSol = (wins - tri) / N;
  console.log('  çözümsüz zafer oranı: %' + (100 * nonSol).toFixed(0));
  if (nonSol > 0.25) fail++;
}
for (const L of H.LEVELS) {
  if (only && only !== 'all' && L.id !== only) continue;
  check(L, L.title);
  if (L.reverse) check(L.reverse, L.title + ' (ters)');
}
console.log(fail ? `\nBAŞARISIZ: ${fail}` : '\nTÜMÜ GEÇTİ');
process.exitCode = fail ? 1 : 0;
