// Malazgirt rehberinin öğrettiği adımlar (kanatlar tepeye, Alp Arslan taciz → sahte kaçış, pusu sonrası gulam hücumu)
// kolay ve normalde kazandırmalı. node test/rehber_sim.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
require(path.join(root, 'js/sim.js')); require(path.join(root, 'js/levels/_common.js'));
for (const f of fs.readdirSync(path.join(root, 'js/levels')).filter((f) => /^\d/.test(f)).sort()) require(path.join(root, 'js/levels', f));
const H = globalThis.Hamle;
const L0 = H.LEVELS.find((l) => l.id === 'malazgirt');
const near = (S, id, r) => { const u = H.U(S, id); return u && S.units.some((e) => e.side === 1 && e.state === 'ok' && Math.hypot(e.x - u.x, e.y - u.y) < r); };
let bad = 0;
for (const lag of [0, 4, 9]) for (const d of ['kolay', 'normal']) {
  const L = Object.assign({}, L0, { script: { pos: {}, orders: {}, triggers: [
    { id: 'a', uids: ['sol'], o: { type: 'move', pts: [[110, 900]], hide: true }, when: (S) => S.t > 2 + lag },
    { id: 'b', uids: ['sag'], o: { type: 'move', pts: [[890, 900]], hide: true }, when: (S) => S.t > 4 + lag },
    { id: 'c', uids: ['alparslan'], o: 'skirmish', when: (S, H) => H.E(S, 'romanos').y > 420 || S.t > 24 },
    { id: 'd', uids: ['alparslan'], o: 'feint', when: (S) => S.trig && S.trig.c != null && S.t > S.trig.c + 10 + lag && (near(S, 'alparslan', 380) || S.t > S.trig.c + 16 + lag) },
    { id: 'e', uids: ['gulam'], o: 'charge', when: (S) => (S.marks.ambush || 0) >= 1 && S.t > S.trig.d + 3 + lag }
  ] } });
  const S = H.Sim.run(L, { script: true, diff: d }); const r = S.result;
  if (process.argv[2] === '-v' && lag === 0 && d === 'kolay') for (const e of S.log) if (e.kind !== 'order') console.log('   ', e.t.toFixed(1), e.kind, e.u || e.id || '');
  if (!r.win) bad++;
  console.log('gecikme', lag, d.padEnd(7), r.win ? 'ZAFER' : 'yenilgi', r.reason, 't=' + r.t.toFixed(0), 'kayıp %' + (r.loss * 100).toFixed(0), r.tactic ? '★' : '');
}
console.log(bad ? 'SORUN: ' + bad : 'REHBER PLANI KAZANIYOR');
