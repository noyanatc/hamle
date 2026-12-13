/* Bölüm 6 — Azincourt, 1415 */
(function (H) {
  H.addLevel({
    id: 'azincourt', order: 6, title: 'Azincourt', year: '1415', date: '25 Ekim 1415', place: 'Artois, Kuzey Fransa',
    you: 'İngiltere Kralı V. Henry', foe: 'Fransız komutanlar (d\'Albret, Boucicaut)', youSide: 'İngilizler', foeSide: 'Fransızlar',
    intro: 'Ordun hasta, aç ve sayıca çok az; karşında Fransa\'nın ağır zırhlı soyluları var. Ama gece boyu yağan yağmur sürülmüş tarlayı bataklığa çevirdi ve iki orman alanı bir huni gibi daraltıyor.',
    forces: { you: '≈ 6.000 – 9.000', foe: '≈ 12.000 – 20.000+', ratio: 0.33 },
    terrain: [
      { kind: 'forest', x: 40, y: 820, rx: 270, ry: 640 },
      { kind: 'forest', x: 960, y: 820, rx: 270, ry: 640 },
      { kind: 'mud', x: 500, y: 800, rx: 270, ry: 190 },
      { kind: 'label', x: 110, y: 330, text: 'Azincourt ormanı', small: true },
      { kind: 'label', x: 890, y: 330, text: 'Tramecourt ormanı', small: true },
      { kind: 'label', x: 500, y: 800, text: 'Çamurlu tarla' }
    ],
    slots: [
      { id: 'sol_orman', x: 330, y: 1060, label: 'Sol (orman kenarı)' },
      { id: 'sol', x: 420, y: 1110, label: 'Sol merkez' },
      { id: 'merkez', x: 500, y: 1120, label: 'Merkez' },
      { id: 'sag', x: 580, y: 1110, label: 'Sağ merkez' },
      { id: 'sag_orman', x: 670, y: 1060, label: 'Sağ (orman kenarı)' }
    ],
    player: [
      { id: 'okcu_s', type: 'arch', name: 'Uzun yay okçuları (sol)', short: 'Okçular', men: 2800, mul: 1.5, shootMul: 4, slot: 'merkez' },
      { id: 'okcu_g', type: 'arch', name: 'Uzun yay okçuları (sağ)', short: 'Okçular', men: 2800, mul: 1.5, shootMul: 4, slot: 'sag' },
      { id: 'henry', type: 'hinf', name: 'V. Henry ve silahlı adamlar', short: 'Kral Henry', men: 900, mul: 2.6, defMul: 2.0, moraleMul: 1.3, slot: 'sol', commander: true },
      { id: 'camoys', type: 'hinf', name: 'Lord Camoys\'un silahlı adamları', short: 'Camoys', men: 500, mul: 2.6, defMul: 2.0, slot: 'sol_orman' },
      { id: 'york', type: 'hinf', name: 'York Dükü\'nün silahlı adamları', short: 'York', men: 500, mul: 2.6, defMul: 2.0, slot: 'sag_orman' }
    ],
    enemy: [
      { id: 'onsaf', type: 'hinf', name: 'Öncü saf: atından inmiş şövalyeler', short: 'Öncü saf', men: 8000, x: 500, y: 520, ai: 'push', delay: 2, moraleMul: 1.2 },
      { id: 'atli_s', type: 'hcav', name: 'Atlı şövalyeler (sol kanat)', short: 'Atlılar', men: 800, mul: 2.2, x: 330, y: 500, ai: 'charge', delay: 1 },
      { id: 'atli_g', type: 'hcav', name: 'Atlı şövalyeler (sağ kanat)', short: 'Atlılar', men: 800, mul: 2.2, x: 670, y: 500, ai: 'charge', delay: 1 },
      { id: 'ikincisaf', type: 'hinf', name: 'İkinci saf', short: 'İkinci saf', men: 6000, x: 500, y: 330, ai: 'push', delay: 8, moraleMul: 1.1 },
      { id: 'artci', type: 'hcav', name: 'Artçı (atlılar)', short: 'Artçı', men: 2000, x: 500, y: 150, ai: 'hold', commander: true }
    ],
    events: [
      { id: 'oncu', text: 'Öncü saf çöktü! Geri kaçanlar arkadaki saflara çarpıyor; Fransız ordusu cesaretini yitiriyor.', test: (S) => S.units.some((u) => u.id === 'onsaf' && u.state === 'rout'), run: (S) => { for (const u of S.units) if (u.side === 1 && u.state === 'ok') { u.morale -= 35; u.disorder = Math.min(1, u.disorder + 0.4); } } }
    ],
    cards: ['stakes', 'stakes', 'holdline', 'charge', 'flank'],
    lowLoss: 12,
    foeBoost: { mul: 1.2, morale: 1.1 },
    best: { place: { okcu_s: 'sol_orman', okcu_g: 'sag_orman', camoys: 'sol', york: 'sag', henry: 'merkez' }, cards: { okcu_s: 'stakes', okcu_g: 'stakes', henry: 'holdline' } },
    solution: function (plan, L) {
      if (H.cardOf(plan, 'okcu_s') !== 'stakes' || H.cardOf(plan, 'okcu_g') !== 'stakes') return false;
      return ['henry', 'camoys', 'york'].some((id) => H.cardOf(plan, id) === 'holdline') && !['henry', 'camoys', 'york'].some((id) => H.cardOf(plan, id) === 'charge');
    },
    hints: [
      'Sayıca çok azsın; çamura ilk giren taraf yorulur. Kim kime gelmeli?',
      'Fransız atlıları okçularına saldıracak. Okçuların önüne bir engel koyabilir misin? Zırhlı askerlerin de yerinden kıpırdamasın.'
    ],
    history: {
      text: 'Azincourt\'ta İngiliz ordusu iki ormanın arasındaki dar alanda mevzilendi; okçular önlerine sivri kazıklar çaktı. V. Henry ordusunu Fransızların menziline kadar ilerletip onları saldırmaya kışkırttı. Fransız atlıları kanatlardaki okçulara saldırdı, ama kazıklara ve ok yağmuruna takılıp geri döndü; geri dönen atlar arkadan gelen saflarda karışıklık çıkardı. Ağır zırhlı Fransız piyadesi yağmurla bataklığa dönmüş tarlada yoruldu, ormanların daralttığı alanda birbirine sıkıştı. İngiliz silahlı adamları ve okçular yorgun düşmanı göğüs göğüse savaşta yendi.',
      simplified: 'Oyunda basitleştirildi: İngilizlerin kazıkları söküp ilerletmesi, Fransızların ikinci saldırısı ve esirlerin öldürülmesi gösterilmedi. Fransız ordusunun büyüklüğü tartışmalıdır.',
      lossHist: 5, lossText: 'İngiliz kayıpları kaynaklara göre yaklaşık 100 ile birkaç yüz arası; ordunun %1–6\'sı.'
    },
    reveal: [
      { pts: [[330, 1060], [330, 990]], side: 0, label: 'Kazıklar çakılır', gold: true },
      { pts: [[330, 360], [330, 950]], side: 1, label: 'Atlılar kazıklara saplanır' },
      { pts: [[500, 380], [500, 980]], side: 1, label: 'Zırhlılar çamurda yorulur' },
      { pts: [[500, 1120], [500, 1060]], side: 0, label: 'Hat tutar, sonra vurur', gold: true }
    ]
  });
})(globalThis.Hamle = globalThis.Hamle || {});
