/* Bölüm 3 — Malazgirt, 1071 */
(function (H) {
  const terrain = [
    { kind: 'hill', x: 90, y: 860, rx: 150, ry: 210, h: 75 },
    { kind: 'hill', x: 910, y: 860, rx: 150, ry: 210, h: 75 },
    { kind: 'hill', x: 500, y: 1420, rx: 260, ry: 70, decor: true },
    { kind: 'fort', x: 500, y: 70, label: 'Malazgirt Kalesi' },
    { kind: 'label', x: 500, y: 760, text: 'Malazgirt Ovası' },
    { kind: 'label', x: 110, y: 1095, text: 'Tepeler', small: true },
    { kind: 'label', x: 890, y: 1095, text: 'Tepeler', small: true }
  ];
  const L = {
    id: 'malazgirt', order: 3, title: 'Malazgirt', year: '1071', date: '26 Ağustos 1071', place: 'Malazgirt Ovası, Muş',
    you: 'Sultan Alp Arslan', foe: 'İmparator IV. Romanos Diogenes', youSide: 'Selçuklular', foeSide: 'Bizanslılar',
    intro: 'Bizans ordusu kalabalık, ağır zırhlı ve göğüs göğüse savaşa hazır. Senin atlı okçuların hızlı ama göğüs göğüse savaşta onlara denk değil; savaşı nerede ve nasıl yapacağını sen seçmelisin.',
    forces: { you: '≈ 20.000 – 30.000', foe: '≈ 40.000 – 60.000', ratio: 0.38 },
    terrain,
    slots: [
      { id: 'sol_tepe', x: 110, y: 900, label: 'Sol tepeler (gizli)', cover: true },
      { id: 'sol_kanat', x: 260, y: 1040, label: 'Sol kanat' },
      { id: 'merkez', x: 500, y: 1000, label: 'Merkez' },
      { id: 'sag_kanat', x: 740, y: 1040, label: 'Sağ kanat' },
      { id: 'sag_tepe', x: 890, y: 900, label: 'Sağ tepeler (gizli)', cover: true },
      { id: 'arka', x: 500, y: 1250, label: 'Arka' }
    ],
    player: [
      { id: 'alparslan', type: 'lcav', name: 'Alp Arslan ve merkez atlı okçular', short: 'Alp Arslan', men: 6000, mul: 1.4, moraleMul: 1.3, slot: 'arka', commander: true },
      { id: 'sol', type: 'lcav', name: 'Sol kanat atlı okçuları', short: 'Sol kanat', men: 5000, mul: 1.4, moraleMul: 1.2, slot: 'sol_kanat' },
      { id: 'sag', type: 'lcav', name: 'Sağ kanat atlı okçuları', short: 'Sağ kanat', men: 5000, mul: 1.4, moraleMul: 1.2, slot: 'sag_kanat' },
      { id: 'gulam', type: 'hcav', name: 'Gulam ağır süvarisi', short: 'Gulamlar', men: 4000, mul: 1.6, moraleMul: 1.3, slot: 'merkez' }
    ],
    enemy: [
      { id: 'romanos', type: 'hinf', name: 'Romanos ve merkez kolu', short: 'Romanos', men: 16000, x: 500, y: 380, ai: 'advance', delay: 1, commander: true, moraleMul: 1.1 },
      { id: 'bsol', type: 'hcav', name: 'Bizans sol kanadı (Bryennios)', short: 'Sol kanat', men: 8000, x: 250, y: 420, ai: 'advance', delay: 1 },
      { id: 'bsag', type: 'hcav', name: 'Bizans sağ kanadı (Aluattes)', short: 'Sağ kanat', men: 8000, x: 750, y: 420, ai: 'advance', delay: 1 },
      { id: 'andronikos', type: 'hinf', name: 'Artçı: Andronikos Dukas', short: 'Artçı', men: 12000, x: 500, y: 170, ai: 'hold', moraleMul: 1.1 }
    ],
    events: [
      {
        id: 'andronikos', text: 'Andronikos Dukas artçıyla birlikte geri çekiliyor! Bizans saflarında "İmparator yenildi" söylentisi yayılıyor.',
        test: (S) => {
          const r = S.units.find((u) => u.id === 'romanos'), a = S.units.find((u) => u.id === 'andronikos');
          if (!r || !a || a.state !== 'ok' || a.loyal) return false;
          return S.t > 8 && (r.disorder > 0.35 || r.y > 820 || S.units.some((u) => u.side === 1 && u.state === 'rout'));
        },
        run: (S) => {
          for (const u of S.units) {
            if (u.id === 'andronikos') { u.beh = 'withdraw'; u.withdrawn = true; }
            else if (u.side === 1 && u.state === 'ok') u.morale -= 14;
          }
        }
      }
    ],
    lowLoss: 15,
    foeBoost: { mul: 1.3, morale: 1.2 },
    script: {
      pos: { alparslan: { x: 500, y: 1000 }, gulam: { x: 500, y: 1250 }, sol: { x: 110, y: 900 }, sag: { x: 890, y: 900 } },
      orders: { alparslan: 'feint', sol: 'ambush', sag: 'ambush' }
    },
    tactic: (S) => !!S.marks.feint && !!S.marks.lured && (S.marks.ambush || 0) >= 1,
    tacticText: 'Merkez kaçar gibi çekildi, Bizanslılar peşine düştü ve tepelerdeki pusu kapandı.',
    noyanPlan: { pos: { sol: { x: 260, y: 1040 }, sag: { x: 740, y: 1040 }, gulam: { x: 500, y: 1000 }, alparslan: { x: 500, y: 1250 } }, orders: { sol: 'ambush', sag: 'ambush', gulam: 'feint', alparslan: 'charge' } },
    hints: [
      'Bizans ağır birlikleri göğüs göğüse savaşta seni ezer. Onları hiç ezemeyecekleri bir yere çekebilir misin?',
      'Merkezin kaçıyormuş gibi yaparsa Bizanslılar peşine düşer. Peki iki yandaki tepelerde kim bekliyor olmalı?'
    ],
    history: {
      text: 'Malazgirt\'te Alp Arslan, ağır zırhlı Bizans ordusuyla göğüs göğüse çarpışmaktan kaçındı. Selçuklu merkezi gün boyu geri çekilerek Bizanslıları ovanın içlerine çekti, atlı okçular kanatlardan yıpratıcı ok yağmuru sürdürdü. Akşama doğru Romanos kampına dönmek için ordusunu çevirince düzen bozuldu; artçıyı komuta eden Andronikos Dukas imparatoru beklemeden çekildi. Selçuklular hilal biçiminde kapandı ve Bizans ordusu dağıldı. IV. Romanos Diogenes esir düştü; bir Bizans imparatorunun Müslüman bir hükümdara esir düşmesi bir ilkti.',
      simplified: 'Oyunda basitleştirildi: Bir günü aşkın süren çatışma birkaç dakikaya indirildi. Bizans ordusundaki Uz ve Peçenek paralı askerlerin saf değiştirmesi ve Ahlat yöresindeki ön çarpışmalar gösterilmedi.',
      lossHist: 8, lossText: 'Selçuklu kayıpları kaynaklarda net değil, ama Bizans\'a göre çok hafif olduğu kabul edilir; oyunda ölçü %8.'
    },
    reveal: [
      { pts: [[500, 1000], [500, 1280]], side: 0, label: 'Merkez kaçar gibi çekilir' },
      { pts: [[500, 380], [500, 1080]], side: 1, label: 'Bizans peşine düşer' },
      { pts: [[110, 900], [400, 1050]], side: 0, label: 'Hilal kapanır', gold: true },
      { pts: [[890, 900], [600, 1050]], side: 0, label: '', gold: true },
      { pts: [[500, 170], [500, 20]], side: 1, label: 'Artçı çekilir' }
    ]
  };

  // TARİHİ YENİDEN YAZ — Romanos olarak
  L.reverse = {
    id: 'malazgirt_r', order: 3.5, reverseOf: 'malazgirt', title: 'Malazgirt — Tarihi Yeniden Yaz', year: '1071', date: '26 Ağustos 1071', place: 'Malazgirt Ovası',
    you: 'IV. Romanos Diogenes', foe: 'Sultan Alp Arslan', youSide: 'Bizanslılar', foeSide: 'Selçuklular',
    intro: 'Bu kez Bizans ordusunu sen yönetiyorsun. Selçuklu merkezi kaçar gibi yapacak, tepelerde pusu var ve arkandaki Andronikos\'a güvenemezsin. Romanos\'un kaderini değiştir.',
    forces: { you: '≈ 40.000 – 60.000', foe: '≈ 20.000 – 30.000', ratio: 0.62 },
    defaultBeh: 'advance',
    terrain: H.mirrorTerrain(terrain),
    slots: [
      { id: 'sol', x: 250, y: 1070, label: 'Sol kanat' },
      { id: 'merkez', x: 500, y: 1100, label: 'Merkez' },
      { id: 'sag', x: 750, y: 1070, label: 'Sağ kanat' },
      { id: 'arka', x: 500, y: 1320, label: 'Artçı' }
    ],
    player: [
      { id: 'romanos', type: 'hinf', name: 'Romanos ve merkez kolu', short: 'Romanos', men: 16000, slot: 'merkez', moraleMul: 1.1 },
      { id: 'bsol', type: 'hcav', name: 'Sol kanat (Bryennios)', short: 'Sol kanat', men: 8000, slot: 'sol' },
      { id: 'bsag', type: 'hcav', name: 'Sağ kanat (Aluattes)', short: 'Sağ kanat', men: 8000, slot: 'sag' },
      { id: 'andronikos', type: 'hinf', name: 'Artçı: Andronikos Dukas', short: 'Artçı', men: 12000, slot: 'arka', moraleMul: 1.1 }
    ],
    enemy: [
      { id: 'alparslan', type: 'lcav', name: 'Alp Arslan ve merkez', short: 'Alp Arslan', men: 6000, mul: 1.4, moraleMul: 1.3, x: 500, y: 500, ai: 'feint', commander: true },
      { id: 'sol', type: 'lcav', name: 'Atlı okçular (tepe)', short: 'Atlı okçular', men: 5000, mul: 1.4, moraleMul: 1.2, x: 110, y: 600, ai: 'ambush', cover: true },
      { id: 'sag', type: 'lcav', name: 'Atlı okçular (tepe)', short: 'Atlı okçular', men: 5000, mul: 1.4, moraleMul: 1.2, x: 890, y: 600, ai: 'ambush', cover: true },
      { id: 'gulam', type: 'hcav', name: 'Gulam ağır süvarisi', short: 'Gulamlar', men: 4000, mul: 1.6, moraleMul: 1.3, x: 500, y: 250, ai: 'reserve' }
    ],
    events: [
      {
        id: 'andronikos', text: 'Andronikos Dukas artçıyla birlikte geri çekiliyor! Saflarında "İmparator yenildi" söylentisi yayılıyor.',
        test: (S) => { const a = S.units.find((u) => u.id === 'andronikos'); return S.t > 9 && a && a.state === 'ok' && !(a.order && ['charge', 'hold', 'attack', 'flank'].includes(a.order.type)); },
        run: (S) => { for (const u of S.units) { if (u.id === 'andronikos') { u.beh = 'withdraw'; u.withdrawn = true; } else if (u.side === 0 && u.state === 'ok') u.morale -= 14; } }
      }
    ],
    lowLoss: 25,
    foeBoost: { mul: 2.6, morale: 1.6 },
    script: {
      pos: {},
      set: { romanos: { pursue: false }, bsol: { pursue: false }, bsag: { pursue: false }, andronikos: { pursue: false } },
      orders: { romanos: 'hold', bsol: 'hold', bsag: 'hold', andronikos: 'hold' }
    },
    tactic: (S) => !S.evDone.andronikos,
    tacticLabel: 'Artçıyı bağla',
    hints: [
      'Kaçan düşmanın peşine düşen her birlik tuzağa yürür. Peki arkanı kime emanet ettin?',
      'Disiplinli birlikler kaçanı kovalamaz. Tepelerde ne olduğunu öğrenmek için öncü gönder; Andronikos\'u da savaşa bağla.'
    ],
    alt: 'Eğer Romanos kazansaydı… Selçuklu akınları Anadolu\'nun doğusunda bir süre daha sınır çatışması olarak kalabilirdi. Bizans, iç çekişmelere rağmen doğu sınırını toparlamak için zaman kazanır; Anadolu\'nun Türkleşmesi belki daha yavaş ve farklı bir yoldan ilerlerdi. Bu tamamen bir kurgudur.'
  };
  H.addLevel(L);
})(globalThis.Hamle = globalThis.Hamle || {});
