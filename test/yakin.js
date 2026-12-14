// En yakın zoom'da askerler, atlar, ağaçlar ve kayalar: node test/yakin.js <onek> [kök_klasör]
// Çıktı: shots/supercell/<onek>_<bölüm>_<çekim>.png
const { open, sleep, root } = require('./_serve');
const path = require('path'), fs = require('fs');
const onek = process.argv[2] || 'sonra', kok = process.argv[3] ? path.resolve(process.argv[3]) : root;
const OUT = path.join(root, 'shots', 'supercell'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const o = await open({ viewport: { width: 430, height: 932 }, hash: '#notrailer#nofilm', root: kok });
  const p = o.page;
  await p.waitForFunction(() => window.Hamle && Hamle.UI && Hamle.UI.state && Hamle.UI.state().mode === 'menu', null, { timeout: 120000 });
  await p.evaluate(() => localStorage.setItem('hamle.v4', JSON.stringify({ wins: { malazgirt: 1 }, tutDone: true, seenTrailer: true, seenTip: true, diff: 'kolay', sound: false })));
  await p.reload();
  await p.waitForFunction(() => window.Hamle && Hamle.UI && Hamle.UI.state && Hamle.UI.state().mode === 'menu', null, { timeout: 120000 });
  const shots = { ayncalut: [['asker', 'baybars', 0], ['dusman', 'kitbuka', 1], ['tepe', null]], malazgirt: [['asker', 'alparslan', 0], ['dusman', null, 1], ['kale', 'fort']] };
  for (const id of ['ayncalut', 'malazgirt']) {
    await p.evaluate((i) => Hamle.UI.play(i), id);
    await p.waitForFunction(() => Hamle.UI.state().mode === 'intro', null, { timeout: 60000 });
    await sleep(800); await p.evaluate(() => Hamle.UI.skipCine()); await sleep(1500);
    await p.evaluate(() => Hamle.UI.startBattle(false)); await sleep(6000);
    for (const [ad, hedef, side] of shots[id]) {
      await p.evaluate(([h, sd]) => {
        const W = Hamle.World, S = Hamle.UI.sim(), C = W.cam; Hamle.UI.st.userCamT = performance.now() + 60000;
        let x = 0, z = 0;
        if (h === 'fort' && W.fort) { x = W.fort.x; z = W.fort.z + 60; }
        else if (h || sd != null) { const u = S.units.find((v) => (h ? v.id === h : true) && v.side === sd && v.state !== 'gone') || S.units.find((v) => v.side === sd); const w = W.toWorld(u.x, u.y); x = w.x; z = w.z; }
        else { const hl = W.hills ? W.hills[0] : null; x = hl ? hl.x : -360; z = hl ? hl.z : 200; }
        C.tw = null; C.tx = x; C.tz = z; C.dist = h === 'fort' || (!h && sd == null) ? 140 : 62; C.pitch = 0.32; C.yaw = 0.35;
      }, [hedef, side]);
      await sleep(900);
      await p.screenshot({ path: path.join(OUT, `${onek}_${id}_${ad}.png`) });
    }
    const fps = await p.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 4000) requestAnimationFrame(f); else res(n / 4); }; requestAnimationFrame(f); }));
    console.log(onek, id, 'FPS (yakın)', fps.toFixed(1));
    await p.evaluate(() => Hamle.UI.menu()); await sleep(800);
  }
  if (o.errors.length) console.log(o.errors.slice(0, 6).join('\n'));
  await o.close();
})().catch((e) => { console.error(e); process.exit(1); });
