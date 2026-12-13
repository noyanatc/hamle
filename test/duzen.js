// Düzen testi: iki ekran boyunda her ekranı çeker; taşan/kesilen yazıyı ve çakışan düğmeleri arar.
// node test/duzen.js
const { open, sleep } = require('./_serve');
const SIZES = [[375, 667], [430, 932]];
const CHECK = () => {
  const out = [];
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05 && !e.closest('[hidden]'); };
  // kesilen yazı
  for (const e of document.querySelectorAll('button, b, small, span, p, h1, h2, .clk')) {
    if (!vis(e) || e.closest('.soon') || e.closest('#pins')) continue;
    const inTl = !!e.closest('.tl');
    if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible') out.push('KESİK: ' + (e.textContent || '').trim().slice(0, 40));
    const r = e.getBoundingClientRect();
    if ((e.textContent || '').trim() && (r.right > innerWidth + 1 || r.left < -1) && !e.closest('#cineText') && !inTl) out.push('EKRAN DIŞI: ' + (e.textContent || '').trim().slice(0, 40) + ` [${Math.round(r.left)}-${Math.round(r.right)}]`);
  }
  // çakışan düğmeler (radyal ve çipler dahil)
  const btns = [...document.querySelectorAll('button')].filter(vis).filter((b) => !b.closest('.soon')).filter((b) => { if (!b.closest('.tl')) return true; const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; });
  const R = (b) => { const r = b.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
  for (let i = 0; i < btns.length; i++) for (let j = i + 1; j < btns.length; j++) {
    const a = R(btns[i]), b = R(btns[j]);
    const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l), oy = Math.min(a.b, b.b) - Math.max(a.t, b.t);
    if (ox > 2 && oy > 2 && !btns[i].contains(btns[j]) && !btns[j].contains(btns[i])) out.push(`ÇAKIŞMA: "${btns[i].textContent.trim().slice(0, 18)}" × "${btns[j].textContent.trim().slice(0, 18)}"`);
  }
  // sinematik yazı düğmelerin üstüne gelmesin
  const ct = document.querySelector('#cineText');
  if (ct && vis(ct) && ct.textContent.trim()) { const c = R(ct); for (const b of btns) { const r = R(b); if (Math.min(c.r, r.r) - Math.max(c.l, r.l) > 2 && Math.min(c.b, r.b) - Math.max(c.t, r.t) > 2) out.push('YAZI DÜĞME ÜSTÜNDE: ' + b.textContent.trim().slice(0, 20)); } }
  // yazılar birbirinin üstüne binmesin (üst çubuk, çipler, kartlar)
  const txt = [...document.querySelectorAll('#top b, #top small, #top .clk, #top .em, .chip b, .res b, .res small, .hl small, .hl h2, .hl p, .rc b, .ro span, .rk b, .rt, .cb h3, .cb .who, .cb .no, .need span, .seg button, .dd, #tut p')].filter(vis);
  for (let i = 0; i < txt.length; i++) for (let j = i + 1; j < txt.length; j++) {
    if (txt[i].contains(txt[j]) || txt[j].contains(txt[i])) continue;
    const a = R(txt[i]), b = R(txt[j]);
    if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1) out.push('YAZI ÇAKIŞMASI: ' + (txt[i].textContent || txt[i].className.baseVal || '').trim().slice(0, 16) + ' × ' + (txt[j].textContent || txt[j].className.baseVal || '').trim().slice(0, 16));
  }
  return out;
};
(async () => {
  let bad = 0;
  for (const [w, h] of SIZES) {
    const o = await open({ viewport: { width: w, height: h } });
    const p = o.page;
    const step = async (name) => { await sleep(700); const r = await p.evaluate(CHECK); await p.screenshot({ path: `shots/duzen_${w}_${name}.png` }); console.log(`${w}x${h} ${name}: ${r.length ? r.join(' | ') : 'temiz'}`); bad += r.length; };
    await p.waitForFunction(() => window.Hamle && Hamle.UI && Hamle.UI.state && Hamle.UI.state().mode === 'trailer', null, { timeout: 90000 });
    await sleep(2000); await step('fragman');
    await sleep(15500); await step('fragman_son');
    await p.waitForFunction(() => Hamle.UI.state().mode === 'menu', null, { timeout: 20000 });
    await sleep(1200); await step('menu');
    await p.click('.seg [data-d=zor]'); await step('menu_zor'); await p.click('.seg [data-d=kolay]');
    // ilk oynayış: açılış + rehber
    await p.click('[data-play=malazgirt]'); await sleep(6000); await step('acilis');
    await p.evaluate(() => Hamle.UI.skipCine());
    await p.waitForFunction(() => { const s = Hamle.UI.state(); return s.tut && s.tut.active; }, null, { timeout: 20000 });
    await sleep(1000); await step('rehber0');
    await p.click('.chip[data-u=sol]'); await sleep(1800); await step('rehber1');
    await p.click('#tut [data-a=skipTut]'); await sleep(400);
    await p.evaluate(() => Hamle.UI.deploy()); await sleep(1600); await step('hazirlik');
    for (const id of ['sol', 'alparslan']) { await p.evaluate((i) => Hamle.UI.select(i), id); await sleep(500); await step('radyal_' + id); await p.evaluate(() => Hamle.UI.closeRadial()); }
    await p.evaluate(() => Hamle.UI.startBattle(false)); await sleep(2500); await step('savas');
    await p.click('#top [data-a=pause]'); await step('duraklat');
    await p.click('#top [data-a=menu]'); await step('duraklat_menu');
    await p.click('#sheet [data-a=go]'); await sleep(300);
    // kazan: tören ve sonuç
    await p.evaluate(() => { Hamle.UI.setSpeed(2); const S = Hamle.UI.sim(); for (const u of S.units) if (u.side === 1) { u.men *= 0.05; u.morale = 1; } });
    await p.waitForFunction(() => Hamle.UI.state().mode === 'result', null, { timeout: 120000 });
    await sleep(3400); await step('toren');
    await p.waitForSelector('#sheet:not([hidden]) .res', { timeout: 8000 }); await sleep(600); await step('sonuc');
    await p.click('#sheet [data-a=hist]'); await step('tarih');
    await p.click('#sheet [data-a=menu]'); await sleep(1200); await step('menu_er');
    // Ayn Calut
    await p.click('[data-play=ayncalut]');
    await p.waitForFunction(() => Hamle.UI.state().mode === 'intro', null, { timeout: 60000 });
    await sleep(6000); await step('ayn_acilis');
    await p.evaluate(() => Hamle.UI.skipCine()); await sleep(1800); await step('ayn_hazirlik');
    await p.evaluate(() => Hamle.UI.select('kutuz')); await sleep(500); await step('ayn_radyal'); await p.evaluate(() => Hamle.UI.closeRadial());
    await p.evaluate(() => Hamle.UI.startBattle(false)); await sleep(2500); await step('ayn_savas');
    await p.evaluate(() => { Hamle.UI.setSpeed(2); const S = Hamle.UI.sim(); for (const u of S.units) if (u.side === 0) u.men *= 0.05; });
    await p.waitForFunction(() => Hamle.UI.state().mode === 'result', null, { timeout: 120000 });
    await sleep(3400); await step('ayn_yenilgi');
    if (o.errors.length) console.log(o.errors.slice(0, 10).join('\n'));
    await o.close();
  }
  console.log(bad ? `SORUN: ${bad}` : 'DÜZEN TEMİZ');
})().catch((e) => { console.error(e); process.exit(1); });
