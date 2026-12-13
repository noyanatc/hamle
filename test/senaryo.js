// Bölüm senaryoları × zorluk: node test/senaryo.js <id> [-v]
// Beklenen: tarihi hamle her zorlukta kazanır; emirsiz, topyekûn hücum ve erken pusu kaybeder (kolayda zorlanarak kazanabilir).
const path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..');
require(path.join(root, 'js/sim.js'));
require(path.join(root, 'js/levels/_common.js'));
for (const f of fs.readdirSync(path.join(root, 'js/levels')).filter((f) => /^\d/.test(f)).sort()) require(path.join(root, 'js/levels', f));
const H = globalThis.Hamle;
const id = process.argv[2] || 'ayncalut';
const L = H.LEVELS.find((l) => l.id === id);
const pct = (x) => (x * 100).toFixed(0);
const d = (r, S) => `${r.win ? 'ZAFER ' : 'yenilgi'}(${r.reason}) t=${r.t.toFixed(0)} kayıp=%${pct(r.loss)} düşman=%${pct(r.eloss)}${r.tactic ? ' ★' : ''}${S.trapWarned ? ' [sezildi]' : ''}`;
const plans = {
  'tarihi (senaryo)': { script: true },
  'emirsiz (varsayılan)': {},
  'öncü sahte kaçış': { orders: Object.assign({}, L.defaultOrders || {}, { [L.player[0].id]: 'feint' }) },
  'öncü okla taciz': { orders: Object.assign({}, L.defaultOrders || {}, { [L.player[0].id]: 'skirmish' }) },
  'topyekûn hücum': { orders: Object.fromEntries(L.player.map((u) => [u.id, 'charge'])) },
  'herkes hattı tutar': { orders: Object.fromEntries(L.player.map((u) => [u.id, 'hold'])) },
  'erken pusu (öncü kaçar, kanatlar 3 sn sonra hücum)': { orders: Object.assign({}, L.defaultOrders || {}, { [L.player[0].id]: 'feint' }), replay: [{ step: 90, uids: L.player.slice(1).map((u) => u.id), o: { type: 'charge' } }] }
};
for (const df of H.DIFF_ORDER) {
  console.log('== ' + df.toUpperCase());
  for (const [name, p] of Object.entries(plans)) {
    const S = H.Sim.run(L, Object.assign({ diff: df }, JSON.parse(JSON.stringify(p)), p.script ? { script: true } : {}));
    console.log('  ' + name.padEnd(52) + d(S.result, S));
  }
}
