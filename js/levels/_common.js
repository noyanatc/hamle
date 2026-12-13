/* HAMLE — bölüm kayıt defteri ve yardımcılar */
(function (H) {
  'use strict';
  H.LEVELS = H.LEVELS || [];
  H.addLevel = function (L) {
    H.LEVELS.push(L);
    H.LEVELS.sort((a, b) => a.order - b.order);
  };
  // Haritayı dikeyde ayna (ters mod için)
  H.mirrorTerrain = function (terrain) {
    const Hh = 1500;
    return terrain.map((t) => {
      const c = Object.assign({}, t);
      if (c.y != null) c.y = Hh - c.y;
      if (c.pts) c.pts = c.pts.map((p) => [p[0], Hh - p[1]]);
      if (c.lx != null && c.ly != null) c.ly = Hh - c.ly;
      return c;
    });
  };
  // ZORLUK: her bölüm L.difficulty içinde ipucu cümlelerini ve isterse kendi ayarlarını taşır; eksikler bu varsayılandan gelir.
  //  mul/morale: düşman gücü ve morali · sense: düşmanın pusuyu sezme yarıçapı · caution: kovalarken temkin (0..1)
  //  glow: gizli yerler parlar mı · easyLine: kolay seviyede ikinci cümle · lossHint: ilk yenilgide cevaba yaklaştıran ipucu
  H.DIFF_ORDER = ['kolay', 'normal', 'zor'];
  H.DIFF_NAME = { kolay: 'Kolay', normal: 'Normal', zor: 'Zor' };
  H.DIFF0 = {
    kolay: { mul: 0.8, morale: 0.85, sense: 90, caution: 0, glow: true, easyLine: true, lossHint: true },
    normal: { mul: 1, morale: 1, sense: 90, caution: 0, glow: true, easyLine: false, lossHint: false },
    zor: { mul: 1.1, morale: 1.08, sense: 230, caution: 0.5, glow: false, easyLine: false, lossHint: false }
  };
  H.diffCfg = function (L, d) {
    d = d || 'normal';
    const own = (L.difficulty && L.difficulty[d]) || {};
    return Object.assign({ id: d }, H.DIFF0[d] || H.DIFF0.normal, own);
  };
  H.mirrorPoint = (p) => Object.assign({}, p, { y: 1500 - p.y });
  // Plan yardımcıları
  H.slotOf = (plan, L, uid) => (plan.place && plan.place[uid]) || L.player.find((u) => u.id === uid).slot;
  H.cardOf = (plan, uid) => (plan.cards && plan.cards[uid]) || null;
  H.unitAt = (plan, L, slotId) => {
    for (const u of L.player) if (H.slotOf(plan, L, u.id) === slotId) return u;
    return null;
  };
})(globalThis.Hamle = globalThis.Hamle || {});
