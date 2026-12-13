// Plan uzayını tara: node test/search.js <level> [rev] [limit]
const path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..');
require(path.join(root, 'js/sim.js'));
require(path.join(root, 'js/levels/_common.js'));
for (const f of fs.readdirSync(path.join(root, 'js/levels')).filter((f) => /^\d/.test(f)).sort()) require(path.join(root, 'js/levels', f));
const H = globalThis.Hamle;
let L = H.LEVELS.find((l) => l.id === process.argv[2]);
if (process.argv[3] === 'rev') L = L.reverse;
const limit = +process.argv[4] || 4000;
let seed = 99; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const res = [];
for (let i = 0; i < limit; i++) {
  const slots = L.slots.map((s) => s.id).sort(() => rnd() - 0.5);
  const place = {}; L.player.forEach((u, k) => (place[u.id] = slots[k]));
  const cards = {}; const units = L.player.slice().sort(() => rnd() - 0.5);
  for (const c of L.cards) {
    if (rnd() < 0.2) continue;
    const def = H.CARDS[c];
    const cand = units.filter((u) => !cards[u.id] && (!def.types || def.types.includes(u.type)));
    if (cand.length) cards[cand[Math.floor(rnd() * cand.length)].id] = c;
  }
  const p = { place, cards };
  const S = H.Sim.run(L, p);
  if (S.result.win) res.push({ loss: S.result.loss, t: S.result.t, sol: L.solution ? L.solution(p, L) : null, p });
}
res.sort((a, b) => a.loss - b.loss);
console.log(`${res.length}/${limit} zafer; çözümlü ${res.filter((r) => r.sol).length}`);
for (const r of res.slice(0, 8)) console.log(`%${(r.loss * 100).toFixed(1)} t=${r.t.toFixed(0)} çözüm=${r.sol}`, JSON.stringify(r.p));
const sols = res.filter((r) => r.sol);
if (sols.length) console.log('en iyi çözümlü: %' + (sols[0].loss * 100).toFixed(1), JSON.stringify(sols[0].p));
