// Tarihi senaryonun alanlarını geçici değiştirip dene: node test/tryscript.js <bölüm> '<{pos,set,orders} üzerine yazılacak JSON>' ...
const path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..');
require(path.join(root, 'js/sim.js'));
require(path.join(root, 'js/levels/_common.js'));
for (const f of fs.readdirSync(path.join(root, 'js/levels')).filter((f) => /^\d/.test(f)).sort()) require(path.join(root, 'js/levels', f));
const H = globalThis.Hamle;
const id = process.argv[2];
const L = H.LEVELS.find((x) => x.id === id) || H.LEVELS.map((x) => x.reverse).find((x) => x && x.id === id);
const orig = L.script;
for (const a of process.argv.slice(3)) {
  const o = JSON.parse(a);
  L.script = Object.assign({}, orig);
  for (const k of ['pos', 'set', 'orders']) if (o[k]) L.script[k] = Object.assign({}, orig[k] || {}, o[k]);
  if (o.drop) L.script.triggers = orig.triggers.filter((t) => !o.drop.includes(t.id));
  if (o.uids) L.script.triggers = (L.script.triggers || orig.triggers).map((t) => o.uids[t.id] ? Object.assign({}, t, { uids: o.uids[t.id] }) : t);
  if (o.add) L.script.triggers = (L.script.triggers || orig.triggers || []).concat(o.add.map((a) => ({ id: a.id, uids: a.uids, o: a.o, when: (S) => S.t > a.t })));
  const S = H.Sim.run(L, { script: true });
  const r = S.result;
  console.log(`${r.win ? 'ZAFER' : 'yenilgi'}(${r.reason}) t=${r.t.toFixed(1)} kayıp=%${(r.loss * 100).toFixed(1)} düşman=%${(r.eloss * 100).toFixed(1)} tarihî=${r.tactic} ${JSON.stringify(S.marks)}`);
}
