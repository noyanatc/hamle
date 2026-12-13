/* Bölüm 8 — Austerlitz, 1805 */
(function (H) {
  H.addLevel({
    id: 'austerlitz', order: 8, title: 'Austerlitz', year: '1805', date: '2 Aralık 1805', place: 'Slavkov u Brna, Moravya',
    you: 'Napolyon Bonapart', foe: 'Çar I. Aleksandr ve Kutuzov', youSide: 'Fransızlar', foeSide: 'Rus-Avusturya ordusu',
    intro: 'Müttefikler Pratzen tepesini tutuyor ve sayıca üstün. Onları o tepeden indirmek için zorla saldırmak yerine kendileri inmek isteyecekleri bir neden verebilir misin?',
    forces: { you: '≈ 65.000 – 75.000', foe: '≈ 85.000 – 90.000', ratio: 0.45 },
    terrain: [
      { kind: 'hill', x: 520, y: 470, rx: 270, ry: 160 },
      { kind: 'label', x: 520, y: 350, text: 'Pratzen Tepesi', small: true },
      { kind: 'river', pts: [[0, 830], [250, 860], [520, 830], [760, 880], [1000, 850]], w: 16, decor: true },
      { kind: 'label', x: 160, y: 820, text: 'Goldbach deresi', small: true },
      { kind: 'lake', x: 900, y: 330, rx: 120, ry: 70 },
      { kind: 'label', x: 900, y: 420, text: 'Satschan gölleri', small: true },
      { kind: 'hill', x: 120, y: 1020, rx: 110, ry: 80 },
      { kind: 'label', x: 120, y: 1120, text: 'Santon', small: true },
      { kind: 'fog', x: 520, y: 960, rx: 420, ry: 150 }
    ],
    points: { hill: { x: 520, y: 470, r: 250, emptyMen: 6000 } },
    slots: [
      { id: 'sol', x: 150, y: 1010, label: 'Santon tepesi (sol)' },
      { id: 'sol_merkez', x: 330, y: 1070, label: 'Sol merkez' },
      { id: 'vadi', x: 540, y: 950, label: 'Goldbach vadisi (sisli, gizli)', cover: true },
      { id: 'sag', x: 840, y: 990, label: 'Sağ kanat (zayıf)' },
      { id: 'yedek', x: 500, y: 1280, label: 'Yedek' }
    ],
    player: [
      { id: 'lannes', type: 'inf', name: 'Lannes kolordusu', short: 'Lannes', men: 13000, mul: 1.2, slot: 'yedek' },
      { id: 'murat', type: 'hcav', name: 'Murat\'nın süvarisi', short: 'Murat', men: 7000, mul: 1.3, slot: 'sol_merkez' },
      { id: 'soult', type: 'inf', name: 'Soult kolordusu', short: 'Soult', men: 23000, mul: 1.3, moraleMul: 1.2, slot: 'sag' },
      { id: 'davout', type: 'inf', name: 'Davout kolordusu (yorgun, az)', short: 'Davout', men: 7000, mul: 1.4, moraleMul: 1.7, slot: 'vadi' },
      { id: 'muhafiz', type: 'hinf', name: 'İmparatorluk Muhafızları', short: 'Muhafızlar', men: 5500, mul: 1.5, moraleMul: 1.5, slot: 'sol', commander: true }
    ],
    enemy: [
      { id: 'kol1', type: 'inf', name: 'Buxhowden\'in kolları (Pratzen)', short: 'Buxhowden', men: 16000, x: 620, y: 520, ai: 'lured', delay: 3 },
      { id: 'kol2', type: 'inf', name: 'Langeron ve Przybyszewski', short: 'Langeron', men: 14000, x: 450, y: 520, ai: 'lured', delay: 5 },
      { id: 'kolowrat', type: 'inf', name: 'Kolowrat (Pratzen merkezi)', short: 'Kolowrat', men: 16000, x: 520, y: 400, ai: 'lured', delay: 8 },
      { id: 'bagration', type: 'hcav', name: 'Bagration ve Liechtenstein', short: 'Bagration', men: 13000, x: 170, y: 520, ai: 'push', delay: 6, noBait: true },
      { id: 'rusmuhafiz', type: 'hinf', name: 'Rus İmparatorluk Muhafızları', short: 'Rus muhafızları', men: 8500, x: 360, y: 260, ai: 'reserve', commander: true }
    ],
    events: [
      {
        id: 'pratzen', text: 'Sis dağılıyor, "Austerlitz güneşi" doğuyor: Pratzen Tepesi düştü! Müttefik ordusu ikiye bölündü.',
        test: (S) => S.flags.hill && S.flags.hill.side === 0,
        run: (S) => { for (const u of S.units) if (u.side === 1 && u.state === 'ok') u.morale -= 26; }
      }
    ],
    cards: ['bait', 'seize', 'holdline', 'charge', 'flank'],
    lowLoss: 25,
    foeBoost: { mul: 1.25, morale: 1.15 },
    best: { place: { davout: 'sag', soult: 'vadi', lannes: 'sol_merkez', murat: 'sol', muhafiz: 'yedek' }, cards: { davout: 'bait', soult: 'seize', lannes: 'holdline' } },
    solution: function (plan, L) {
      const cards = L.player.map((u) => H.cardOf(plan, u.id));
      return cards.includes('bait') && cards.includes('seize');
    },
    hints: [
      'Pratzen\'e doğrudan saldırmak, tepedeki kalabalık orduya karşı yokuş yukarı savaşmak demek. Tepeyi kendileri boşaltsa?',
      'Sağ kanadın zayıf görünürse Müttefikler oraya akar. O zaman tepe kimde kalır, ve sisin içinde kim bekliyor olmalı?'
    ],
    history: {
      text: 'Austerlitz\'ten önce Napolyon sağ kanadını bilerek zayıf bıraktı ve Pratzen tepesini düşmana terk etti. Müttefikler bu kanadı ezip Fransızların Viyana yolunu kesmek için tepeden güneye, sağ kanada doğru büyük kollar indirdi; Davout\'nun kolordusu, uzun bir zorlu yürüyüşün ardından bu baskıyı inatla karşıladı. Sabah sisi dağılırken vadide gizli bekleyen Soult\'un tümenleri Pratzen\'e tırmandı ve neredeyse boşalmış tepeyi aldı. Müttefik ordusu ikiye bölündü; güneydeki kollar dondurulmuş göllerin çevresinde sıkıştı. Bu zafer Üçüncü Koalisyon\'u dağıttı.',
      simplified: 'Oyunda basitleştirildi: Kolordular tek birlik olarak gösterildi; Santon tepesindeki ve kuzeydeki çarpışmalar ile göllerdeki buzun kırılması hikâyesi ayrıntılı gösterilmedi.',
      lossHist: 12, lossText: 'Fransız kaybı yaklaşık 9.000 (ölü, yaralı, esir); ordunun %12 kadarı.'
    },
    reveal: [
      { pts: [[840, 990], [840, 1060]], side: 0, label: 'Zayıf sağ kanat: yem' },
      { pts: [[620, 520], [800, 900]], side: 1, label: 'Müttefikler tepeden iner' },
      { pts: [[540, 1060], [520, 480]], side: 0, label: 'Soult Pratzen\'i alır', gold: true },
      { pts: [[520, 470], [760, 820]], side: 0, label: 'Ordu ikiye bölünür', gold: true }
    ]
  });
})(globalThis.Hamle = globalThis.Hamle || {});
