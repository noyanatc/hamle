// İz: node test/trace.js <bölüm> [script|none|<planJSON>] [aralık]
const path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..');
require(path.join(root, 'js/sim.js'));
require(path.join(root, 'js/levels/_common.js'));
for (const f of fs.readdirSync(path.join(root, 'js/levels')).filter((f) => /^\d/.test(f)).sort()) require(path.join(root, 'js/levels', f));
const H = globalThis.Hamle;
const id = process.argv[2];
let L = H.LEVELS.find((x) => x.id === id) || H.LEVELS.map((x) => x.reverse).find((x) => x && x.id === id);
const arg = process.argv[3] || 'script';
const plan = arg === 'script' ? { script: true } : arg === 'none' ? {} : JSON.parse(arg);
const iv = +process.argv[4] || 3;
const S = H.Sim.create(L, plan);
let next = 0, li = 0;
while (!S.ended) {
  H.Sim.step(S);
  while (li < S.log.length) { const e = S.log[li++]; if (e.kind !== 'charge') console.log(`  ${e.t.toFixed(1)} [${e.side}] ${e.kind} ${e.u || e.id || ''} ${e.o || ''}`); }
  if (S.t >= next) {
    next += iv;
    console.log(`t=${S.t.toFixed(1)}`);
    for (const u of S.units) if (u.state !== 'gone') console.log(`   ${u.side} ${u.id.padEnd(11)} ${u.beh.padEnd(10)} ${u.state} x=${u.x.toFixed(0)} y=${u.y.toFixed(0)} men=${u.men.toFixed(0)} mor=${u.morale.toFixed(0)} eng=${u.engaged.length}${u.hidden ? ' gizli' : ''}${u.pursuing ? ' kovala' : ''}${u.fleeing ? ' kaç' : ''}`);
  }
}
console.log(S.result, S.marks);
