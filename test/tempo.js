// Malazgirt tempo deneyi: olayların gerçek saniye cinsinden zamanı (1× hızda)
// Kullanım: node test/tempo.js
const path = require('path');
const root = path.join(__dirname, '..');
require(path.join(root, 'js/sim.js'));
require(path.join(root, 'js/levels/_common.js'));
require(path.join(root, 'js/levels/03-malazgirt.js'));
const H = globalThis.Hamle;
const L = H.LEVELS.find((l) => l.id === 'malazgirt');
const TS = L.timeScale || 1;
function run(name, plan) {
  const S = H.Sim.create(L, plan);
  while (!S.ended) H.Sim.step(S);
  const r = S.result;
  const ev = S.log.filter((e) => !['order', 'charge'].includes(e.kind)).map((e) => (e.t / TS).toFixed(0) + 's:' + e.kind + (e.u ? ':' + e.u : ''));
  let firstShot = null, firstMelee = null;
  console.log(`${name.padEnd(14)} ${r.win ? 'ZAFER' : 'yenilgi'}(${r.reason}) süre=${(r.t / TS / 60).toFixed(1)}dk kayıp=%${(r.loss * 100).toFixed(0)} düşman=%${(r.eloss * 100).toFixed(0)} tarihî=${r.tactic}`);
  console.log('   ', ev.join('  '));
  return S;
}
run('tarihi', { script: true });
run('emirsiz', {});
run('noyan', L.noyanPlan);
run('hücum', { orders: { alparslan: 'charge', sol: 'charge', sag: 'charge', gulam: 'charge' } });
run('taciz', { orders: { alparslan: 'skirmish', sol: 'skirmish', sag: 'skirmish', gulam: 'hold' } });
