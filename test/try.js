// Hızlı deneme: node test/try.js <bölüm> '<planJSON>'  (plan içinde "script":true da olabilir)
const path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..');
require(path.join(root, 'js/sim.js'));
require(path.join(root, 'js/levels/_common.js'));
for (const f of fs.readdirSync(path.join(root, 'js/levels')).filter((f) => /^\d/.test(f)).sort()) require(path.join(root, 'js/levels', f));
const H = globalThis.Hamle;
const id = process.argv[2];
const L = H.LEVELS.find((x) => x.id === id) || H.LEVELS.map((x) => x.reverse).find((x) => x && x.id === id);
for (const a of process.argv.slice(3)) {
  const S = H.Sim.run(L, JSON.parse(a));
  const r = S.result;
  console.log(`${r.win ? 'ZAFER' : 'yenilgi'}(${r.reason}) t=${r.t.toFixed(1)} kayıp=%${(r.loss * 100).toFixed(1)} düşman=%${(r.eloss * 100).toFixed(1)} tarihî=${r.tactic} ${JSON.stringify(S.marks)} olay=${Object.keys(S.evDone)}`);
}
