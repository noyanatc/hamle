// Akış testi (görünmez tarayıcı): kendi planınla savaş → sonuç → "Senin savaşın" tekrarı (aynı sonuç mu?) →
// "Komutanın gerçek hamlesi" → Gerçekte ne oldu; Komutanın Hamlesi ile madalya verilmiyor mu; Eğitim Sahası baştan sona.
const path = require('path'), fs = require('fs');
const { open, sleep, root } = require('./_serve');
const out = path.join(root, 'shots'); fs.mkdirSync(out, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fails++; };
(async () => {
  const t = await open();
  const { page } = t;
  const ev = (fn, a) => page.evaluate(fn, a);
  const shot = (n) => page.screenshot({ path: path.join(out, n + '.png') });
  try {
    await sleep(800);
    await ev(() => { const b = document.querySelector('#modal [data-a=x]'); if (b) b.click(); });
    // 1) kendi planı: Malazgirt, birkaç emir savaş içinde
    await ev(() => { const L = Hamle.LEVELS.find((x) => x.id === 'malazgirt'); const s = L.script; Hamle.UI.debug.plan('malazgirt', { pos: s.pos || {}, orders: s.orders || {}, set: s.set || {} }); });
    await sleep(500);
    await ev(() => Hamle.UI.debug.start()); await sleep(600);
    await ev(() => { const g = document.querySelector('#modal [data-a=go]'); if (g) g.click(); });
    await sleep(500);
    ok(await ev(() => Hamle.UI.debug.screen() === 'battle'), 'kendi planınla savaş başladı');
    await ev(() => Hamle.UI.debug.advance(6));
    await ev(() => { Hamle.UI.debug.select(['gulam']); Hamle.UI.debug.order('feint'); });
    await ev(() => Hamle.UI.debug.advance(3));
    await ev(() => Hamle.UI.debug.finish()); await sleep(2600);
    const res1 = await ev(() => { const S = Hamle.UI.debug.state().battle.S; return { w: S.result.win, t: S.result.t.toFixed(2), loss: S.result.loss, scr: Hamle.UI.debug.screen(), cmds: (Hamle.UI.debug.state().lastPlan || {}).cmds }; });
    ok(res1.scr === 'result', 'savaş bitince sonuç ekranı açıldı');
    ok(Array.isArray(res1.cmds) && res1.cmds.length >= 1, `savaş içi emirler tekrar için kaydedildi (${res1.cmds ? res1.cmds.length : 0})`);
    const hasBtns = await ev(() => !!document.querySelector('[data-a=mine]') && !!document.querySelector('[data-a=real]'));
    ok(hasBtns, 'sonuçta "Senin savaşın" ve "Komutanın gerçek hamlesi" düğmeleri var');
    await shot('f1-sonuc');
    // 2) Senin savaşın: aynı sonuç
    await ev(() => document.querySelector('[data-a=mine]').click()); await sleep(1500);
    ok(await ev(() => Hamle.UI.debug.screen() === 'replay'), '"Senin savaşın" 3D tekrarı oynuyor');
    await shot('f2-tekrar');
    const rep = await ev(() => new Promise((res) => { const iv = setInterval(() => { if (Hamle.UI.debug.screen() !== 'replay') { clearInterval(iv); res(Hamle.UI.debug.state().lastReplay || null); } }, 200); setTimeout(() => { clearInterval(iv); res('zaman aşımı'); }, 120000); }));
    ok(rep && rep.w === res1.w && rep.t === res1.t && rep.loss === res1.loss, `tekrar aynı sonucu verdi (gerçek ${res1.w}/${res1.t}s/%${res1.loss} · tekrar ${rep && rep.w}/${rep && rep.t}s/%${rep && rep.loss})`);
    // 3) Komutanın gerçek hamlesi
    await ev(() => document.querySelector('[data-a=real]').click()); await sleep(1500);
    ok(await ev(() => Hamle.UI.debug.screen() === 'replay' && document.querySelector('#top').textContent.includes('Komutanın gerçek hamlesi')), '"Komutanın gerçek hamlesi" aynı haritada oynuyor');
    await shot('f3-gercek');
    await ev(() => document.querySelector('[data-a=skip]').click()); await sleep(800);
    ok(await ev(() => Hamle.UI.debug.screen() === 'result'), '"Geç" ile sonuca dönülüyor');
    // 4) Komutanın Hamlesi → madalya yok
    await ev(() => { Hamle.UI.debug.plan('austerlitz'); }); await sleep(400);
    await ev(() => document.querySelector('#bottom [data-a=hist]').click()); await sleep(500);
    ok(await ev(() => document.querySelector('#modal').textContent.includes('yalnızca kendi planınla')), 'Komutanın Hamlesi penceresi madalya kuralını önceden söylüyor');
    await ev(() => document.querySelector('#modal [data-a=ok]').click()); await sleep(800);
    ok(await ev(() => Hamle.UI.debug.screen() === 'battle'), '"Komutanın Hamlesi" düğmesi tarihi dizilişle savaşı başlatıyor');
    await ev(() => Hamle.UI.debug.finish()); await sleep(2600);
    const medTxt = await ev(() => document.querySelector('#modal').textContent);
    ok(!(await ev(() => !!document.querySelector('#modal .medalrow'))) && medTxt.includes('yalnızca kendi planınla'), 'Austerlitz: Komutanın Hamlesi tarihten az kayıpla kazansa da madalya yok, nedeni yazıyor');
    // 5) Eğitim Sahası
    await ev(() => Hamle.UI.debug.tutorial()); await sleep(1000);
    ok(await ev(() => !document.querySelector('#tut').hidden), 'Eğitim Sahası açıldı');
    for (let i = 0; i < 3; i++) { await ev(() => document.querySelector('[data-t=next]').click()); await sleep(200); }
    ok(await ev(() => document.querySelector('#tut').textContent.includes('ormana')), 'pusu adımı geldi');
    // açıkta pusu → uyarı; ormanda pusu → gizlenir ve adım kendiliğinden geçer
    await ev(() => { Hamle.UI.debug.select(['suvari']); Hamle.UI.debug.order('ambush'); }); await sleep(300);
    ok(await ev(() => document.querySelector('#toasts').textContent.includes('Burası açık alan')), 'eğitimde açıkta pusu → uyarı');
    await ev(() => { const S = Hamle.UI.debug.state().battle.S; const L = Hamle.TUTORIAL; const f = L.terrain.find((x) => x.kind === 'forest'); const u = S.units.find((x) => x.side === 0 && x.id === 'suvari'); u.x = f.x; u.y = f.y; u.pending = []; Hamle.UI.debug.select(['suvari']); Hamle.UI.debug.order('ambush'); });
    let adv = false;
    for (let k = 0; k < 30 && !adv; k++) { await ev(() => Hamle.UI.debug.advance(0.5)); await sleep(150); adv = await ev(() => document.querySelector('#tut').textContent.includes('Kamera')); }
    ok(adv, 'ormanda pusuya yatınca adım kendiliğinden geçti');
    await shot('f4-egitim');
    await ev(() => document.querySelector('[data-t=skip]').click()); await sleep(500);
    ok(await ev(() => document.querySelector('#modal').textContent.includes('Eğitim')), 'eğitim bitiş özeti çıktı');
  } catch (e) { console.log('HATA', e.stack); fails++; }
  const errs = [...new Set(t.errors)].filter((x) => !/Blit feedback/.test(x));
  console.log(errs.length ? 'KONSOL:\n' + errs.join('\n') : 'konsol hatası yok');
  console.log(fails ? `BAŞARISIZ: ${fails}` : 'TÜMÜ GEÇTİ');
  await t.close();
  process.exit(fails ? 1 : 0);
})();
