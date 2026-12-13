// İz: node test/trace.js <level> [best|none|rev] [aralık]
const path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..');
require(path.join(root, 'js/sim.js'));
require(path.join(root, 'js/levels/_common.js'));
for (const f of fs.readdirSync(path.join(root, 'js/levels')).filter((f) => /^\d/.test(f)).sort()) require(path.join(root, 'js/levels', f));
const H = globalThis.Hamle;
let L = H.LEVELS.find((l) => l.id === process.argv[2]);
const mode = process.argv[3] || 'best';
if (mode === 'rev' || mode === 'revnone') L = L.reverse;
const plan = mode === 'none' || mode === 'revnone' ? { place: {}, cards: {} } : (mode.startsWith('{') ? JSON.parse(mode) : L.best);
const every = +process.argv[4] || 3;
const S = H.Sim.create(L, plan);
let next = 0, li = 0;
while (!S.ended) {
  H.Sim.step(S);
  while (li < S.log.length) { const e = S.log[li++]; if (e.kind !== 'charge') console.log(`  * ${e.t.toFixed(1)} s${e.side} ${e.kind} ${e.u || e.id || ''}${e.gx ? ' gx=' + e.gx : ''}`); }
  if (S.t >= next) {
    next += every;
    console.log(`t=${S.t.toFixed(1)}`);
    for (const u of S.units) if (u.state !== 'gone') console.log(`   ${u.side} ${u.id.padEnd(12)} ${u.state.padEnd(4)} ${u.beh.padEnd(9)} ph${u.phase} men ${Math.round(u.men)}/${u.men0} mor ${Math.round(u.morale)} dis ${u.disorder.toFixed(2)} fat ${u.fatigue.toFixed(2)} (${Math.round(u.x)},${Math.round(u.y)}) r${Math.round(u.r)} eng ${u.engaged.map((e) => e.id).join(',')}`);
  }
}
console.log(S.result);
