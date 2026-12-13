/* Bölüm 4 — Hattin, 1187 */
(function (H) {
  H.addLevel({
    id: 'hattin', order: 4, title: 'Hattin', year: '1187', date: '4 Temmuz 1187', place: 'Taberiye Gölü batısı, Celile',
    you: 'Selahaddin Eyyubi', foe: 'Kudüs Kralı Lüzinyanlı Guy', youSide: 'Eyyubiler', foeSide: 'Haçlılar',
    intro: 'Temmuz sıcağında Haçlı ordusu zırhlarının içinde göle, suya doğru ilerliyor. Ağır şövalyelerin hücumu korkunç; ama susuz bir ordu ne kadar dayanabilir?',
    forces: { you: '≈ 30.000', foe: '≈ 18.000 – 20.000', ratio: 0.6 },
    terrain: [
      { kind: 'lake', x: 860, y: 1400, rx: 260, ry: 160 },
      { kind: 'label', x: 840, y: 1420, text: 'Taberiye Gölü', small: true },
      { kind: 'hill', x: 640, y: 560, rx: 120, ry: 70, h: 105, peak: true },
      { kind: 'hill', x: 790, y: 540, rx: 95, ry: 60, h: 90, peak: true },
      { kind: 'label', x: 715, y: 470, text: 'Hattin Boynuzları', small: true },
      { kind: 'brush', x: 560, y: 560, rx: 380, ry: 200 },
      { kind: 'spring', x: 140, y: 760, label: 'Pınarlar' },
      { kind: 'label', x: 500, y: 90, text: 'Saffuriye yolu', small: true }
    ],
    points: {
      water: { x: 140, y: 760 },
      fire: { x: 900, y: 640, zx: 520, zy: 520, rx: 380, ry: 220 }
    },
    slots: [
      { id: 'sol_ileri', x: 170, y: 930, label: 'Sol ileri' },
      { id: 'sol', x: 300, y: 1080, label: 'Sol' },
      { id: 'merkez', x: 500, y: 1110, label: 'Göl yolu (merkez)' },
      { id: 'sag', x: 700, y: 1080, label: 'Sağ' },
      { id: 'sag_ileri', x: 860, y: 900, label: 'Sağ ileri' }
    ],
    player: [
      { id: 'selahaddin', type: 'hcav', name: 'Selahaddin ve muhafızlar', short: 'Selahaddin', men: 6000, mul: 1.3, moraleMul: 1.2, slot: 'sag', commander: true },
      { id: 'takiyuddin', type: 'hcav', name: 'Takiyyüddin\'in süvarisi', short: 'Takiyyüddin', men: 6000, mul: 1.3, slot: 'sol' },
      { id: 'gokbori', type: 'lcav', name: 'Gökböri\'nin atlı okçuları', short: 'Gökböri', men: 5000, mul: 1.3, slot: 'sag_ileri' },
      { id: 'okcular', type: 'lcav', name: 'Atlı okçular', short: 'Atlı okçular', men: 5000, mul: 1.3, slot: 'sol_ileri' },
      { id: 'piyade', type: 'inf', name: 'Gönüllü piyade', short: 'Piyade', men: 8000, slot: 'merkez' }
    ],
    enemy: [
      { id: 'guy', type: 'hcav', name: 'Kral Guy ve şövalyeler', short: 'Kral Guy', men: 1500, mul: 3.6, moraleMul: 1.2, x: 470, y: 330, ai: 'advance', delay: 6, commander: true },
      { id: 'raymond', type: 'hcav', name: 'Trablus Kontu Raymond (öncü)', short: 'Raymond', men: 1000, mul: 3.6, x: 640, y: 380, ai: 'charge', delay: 4 },
      { id: 'tapinak', type: 'hcav', name: 'Tapınak ve Hastane şövalyeleri (artçı)', short: 'Tarikatlar', men: 1000, mul: 3.6, moraleMul: 1.3, x: 330, y: 300, ai: 'advance', delay: 8 },
      { id: 'piyade', type: 'inf', name: 'Haçlı piyadesi', short: 'Piyade', men: 15000, x: 480, y: 450, ai: 'push', delay: 3, moraleMul: 1.1 },
      { id: 'turkopol', type: 'lcav', name: 'Turkopoller', short: 'Turkopoller', men: 2500, x: 260, y: 420, ai: 'advance', delay: 3 }
    ],
    lowLoss: 15,
    foeBoost: { mul: 1.8, morale: 1.45 },
    script: {
      pos: {},
      orders: { okcular: { type: 'move', pts: [[140, 760]] }, gokbori: { type: 'move', pts: [[900, 640]] }, selahaddin: 'retreat', piyade: 'retreat', takiyuddin: 'retreat' },
      triggers: [
        { id: 'oksaldir', when: (S) => S.flags.water && S.t - S.flags.water.t > 10, uids: ['okcular'], o: 'charge' },
        { id: 'goksaldir', when: (S) => S.flags.fire && S.t - S.flags.fire.t > 10, uids: ['gokbori'], o: 'charge' }
      ]
    },
    tactic: (S) => !!S.marks.water && !!S.marks.fire,
    tacticText: 'Su kaynağı tutuldu, kuru çalılar tutuşturuldu; susuz ve dumanlı Haçlı ordusu çözüldü.',
    hints: [
      'Haçlıların gücü ağır şövalyelerinde, zaafı ise bu sıcakta. Onları savaşmadan önce yıpratabilir misin?',
      'Haçlılar suya ulaşmak için ilerliyor. Pınarları kim tutuyor? Ve rüzgârın estiği yönde kuru çalılar var.'
    ],
    history: {
      text: 'Haçlı ordusu 3 Temmuz\'da Saffuriye\'deki sulardan ayrılıp Taberiye\'ye doğru kavurucu sıcakta yürüdü. Selahaddin\'in atlı okçuları yürüyüşü durmadan taciz etti ve ordu geceyi susuz bir düzlükte geçirdi. Sabah Müslüman askerler rüzgârın estiği yöndeki kuru çalıları tutuşturdu; duman ve sıcak Haçlıları bitkin düşürdü. Raymond\'un şövalyeleri hücum edince Takiyyüddin safları açıp onları geçirdi; geri kalanlar Hattin Boynuzları\'nda kuşatıldı. Kral Guy esir alındı ve Kudüs aynı yıl Selahaddin\'e teslim oldu.',
      simplified: 'Oyunda basitleştirildi: İki güne yayılan yürüyüş ve gece kuşatması tek bir sahneye indirildi; Haçlıların susuzluğu "Suyu Kes" kartıyla, çalı yangınları tek bir ateşle gösterildi.',
      lossHist: 8, lossText: 'Eyyubi kayıpları kaynaklarda kesin değil, ama hafif olduğu kabul edilir; oyunda ölçü %8.'
    },
    reveal: [
      { pts: [[170, 930], [140, 760]], side: 0, label: 'Pınarlar tutulur', gold: true },
      { pts: [[860, 900], [520, 640]], side: 0, label: 'Çalılar tutuşur', gold: true },
      { pts: [[480, 450], [640, 560]], side: 1, label: 'Haçlılar Boynuzlar\'a sıkışır' },
      { pts: [[300, 1080], [80, 700], [300, 250], [460, 330]], side: 0, label: 'Çember kapanır', gold: true }
    ]
  });
})(globalThis.Hamle = globalThis.Hamle || {});
