// Tek savaşın olay günlüğü: node test/iz.js <id> <plan-json> [diff]
const path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..');
require(path.join(root, 'js/sim.js'));
require(path.join(root, 'js/levels/_common.js'));
for (const f of fs.readdirSync(path.join(root, 'js/levels')).filter((f) => /^\d/.test(f)).sort()) require(path.join(root, 'js/levels', f));
const H = globalThis.Hamle;
const L = H.LEVELS.find((l) => l.id === process.argv[2]);
const plan = Object.assign(JSON.parse(process.argv[3] || '{}'), { diff: process.argv[4] || 'normal' });
const S = H.Sim.create(L, plan);
let k = 0, nextP = 0;
while (!S.ended && S.step < 20000) {
  H.Sim.step(S);
  while (k < S.log.length) { const e = S.log[k++]; if (e.kind !== 'order') console.log(e.t.toFixed(1).padStart(6), e.kind, e.u || e.id || '', e.text ? e.text.slice(0, 60) : ''); }
  if (S.t >= nextP) { nextP += 5; console.log('   t=' + S.t.toFixed(0) + ' ' + S.units.map((u) => `${u.id}:${u.state[0]}${Math.round(u.x)},${Math.round(u.y)} m${Math.round(u.morale)} n${Math.round(u.men)}${u.engaged.length ? '⚔' : ''}${u.pursuing ? '»' : ''}${u.hidden ? 'h' : ''}`).join(' ')); }
}
console.log(JSON.stringify(S.result));
