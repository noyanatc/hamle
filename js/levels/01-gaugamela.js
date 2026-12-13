/* Bölüm 1 — Gaugamela, MÖ 331 */
(function (H) {
  H.addLevel({
    id: 'gaugamela', order: 1, title: 'Gaugamela', year: 'MÖ 331', date: '1 Ekim MÖ 331', place: 'Erbil yakınları, Kuzey Irak',
    you: 'Büyük İskender', foe: 'III. Dareios', youSide: 'Makedonlar', foeSide: 'Persler',
    intro: 'Dareios ovayı arabaları için düzleştirdi; Pers hattı seninkinden çok daha uzun ve seni kanatlardan sarabilir. Onu yenmenin yolu, ordusunu değil kendisini kırmaktan geçebilir.',
    forces: { you: '≈ 47.000', foe: '≈ 50.000 – 100.000+', ratio: 0.38 },
    terrain: [
      { kind: 'hill', x: 70, y: 1330, rx: 140, ry: 90, decor: true },
      { kind: 'hill', x: 940, y: 150, rx: 120, ry: 80, decor: true },
      { kind: 'river', pts: [[0, 1440], [260, 1410], [520, 1450], [780, 1420], [1000, 1460]], w: 14, decor: true },
      { kind: 'label', x: 500, y: 760, text: 'Gaugamela Ovası' },
      { kind: 'label', x: 520, y: 1480, text: 'Bumodos Çayı', small: true }
    ],
    slots: [
      { id: 'sol_kanat', x: 190, y: 1000, label: 'Sol kanat' },
      { id: 'sol_merkez', x: 350, y: 1010, label: 'Sol merkez' },
      { id: 'merkez', x: 510, y: 1015, label: 'Merkez' },
      { id: 'sag_merkez', x: 665, y: 1010, label: 'Sağ merkez' },
      { id: 'sag_kanat', x: 810, y: 1000, label: 'Sağ kanat' },
      { id: 'ikinci', x: 510, y: 1200, label: 'İkinci hat' }
    ],
    player: [
      { id: 'hetairoi', type: 'hcav', name: 'Hetairoi (Yoldaş Süvarileri)', short: 'Hetairoi', men: 2100, mul: 4.5, moraleMul: 1.3, slot: 'sol_merkez' },
      { id: 'falanks', type: 'hinf', name: 'Makedon falanksı', short: 'Falanks', men: 16000, mul: 1.4, moraleMul: 1.5, slot: 'merkez' },
      { id: 'tesalya', type: 'hcav', name: 'Tesalya süvarisi (Parmenion)', short: 'Tesalya', men: 3000, mul: 3.5, moraleMul: 1.5, slot: 'sol_kanat' },
      { id: 'prodromoi', type: 'lcav', name: 'Öncü ve paralı süvari', short: 'Öncüler', men: 1800, mul: 2.5, moraleMul: 1.3, slot: 'sag_merkez' },
      { id: 'agrian', type: 'arch', name: 'Agrianlı ciritçiler ve okçular', short: 'Agrianlar', men: 3000, slot: 'sag_kanat' },
      { id: 'yunan', type: 'inf', name: 'Müttefik Yunan piyadesi', short: 'Yunanlar', men: 7000, slot: 'ikinci' }
    ],
    enemy: [
      { id: 'bessos', type: 'hcav', name: 'Baktriya ve İskit süvarisi (Bessos)', short: 'Bessos', men: 9000, x: 800, y: 470, ai: 'shadow', params: { side: 1, from: 845 } },
      { id: 'solmerkez', type: 'inf', name: 'Pers sol merkez piyadesi', short: 'Pers piyadesi', men: 14000, mul: 1.2, moraleMul: 1.2, x: 625, y: 470, ai: 'push', delay: 11 },
      { id: 'dareios', type: 'hinf', name: 'Dareios ve Ölümsüzler', short: 'Dareios', men: 9000, x: 470, y: 380, ai: 'hold', commander: true },
      { id: 'sagmerkez', type: 'inf', name: 'Pers sağ merkez piyadesi', short: 'Pers piyadesi', men: 14000, mul: 1.2, moraleMul: 1.2, x: 300, y: 470, ai: 'push', delay: 9 },
      { id: 'mazaios', type: 'hcav', name: 'Mazaios süvarisi', short: 'Mazaios', men: 7000, x: 130, y: 470, ai: 'advance', delay: 6 },
      { id: 'araba', type: 'lcav', name: 'Tırpanlı savaş arabaları', short: 'Arabalar', men: 1500, x: 510, y: 600, ai: 'charge', moraleMul: 0.55 }
    ],
    lowLoss: 12,
    foeBoost: { mul: 1.3, morale: 1.15 },
    script: {
      pos: { hetairoi: { x: 665, y: 1010 }, prodromoi: { x: 810, y: 1000 }, agrian: { x: 350, y: 1010 }, falanks: { x: 510, y: 1015 }, tesalya: { x: 190, y: 1000 }, yunan: { x: 510, y: 1200 } },
      set: { hetairoi: { form: 'wedge' } },
      orders: { prodromoi: { type: 'move', pts: [[940, 850]] } },
      triggers: [
        { id: 'gap', when: (S, H) => !!H.Sim.findGap(S, H.U(S, 'hetairoi')), uids: ['hetairoi'], o: (S, H) => { const g = H.Sim.findGap(S, H.U(S, 'hetairoi')); return { type: 'move', pts: [[g.x, g.y], [g.x, g.y - 190]] }; }, text: 'Pers hattında boşluk açıldı: Yoldaş Süvarileri kama düzeninde içeri dalıyor.' },
        { id: 'dareios', when: (S, H) => S.trig.gap && H.arrived(S, 'hetairoi'), uids: ['hetairoi'], o: { type: 'attack', target: 'dareios' } },
        { id: 'sag', when: (S) => S.t > 17, uids: ['prodromoi'], o: 'charge' }
      ]
    },
    tactic: (S) => !!S.marks.wedgeCmd && S.pendingRes && S.pendingRes.reason === 'cmd',
    tacticText: 'Kama düzenindeki süvari Pers hattındaki boşluktan geçip Dareios\'u kaçırdı.',
    hints: [
      'Pers hattı seninkinden çok daha uzun; önden çarpışmak onların işine yarar. Onları yerinden oynatabilir misin?',
      'En sağdaki birliğin yana kayarsa karşısındaki Pers süvarisi peşinden gelir. O zaman Pers hattında ne açılır ve en güçlü süvarin bunu bekliyor mu?'
    ],
    history: {
      text: 'Gaugamela\'da Pers ordusu Makedon hattından çok daha uzundu ve İskender\'i kanatlardan sarabilirdi. İskender ordusunu eğik bir düzende sağa doğru kaydırdı; Pers sol kanadındaki Baktriya ve İskit süvarileri onu izlemek için yana uzandı. Bu hareket Pers hattının sol merkezinde bir boşluk açtı. İskender Yoldaş Süvarilerini kama düzeninde bu boşluğa sürdü ve doğrudan Dareios\'a yöneldi; Dareios savaş alanından kaçtı. Sol kanatta Parmenion ağır baskı altındaydı ama dayandı ve Pers ordusu çözüldü.',
      simplified: 'Oyunda basitleştirildi: Birlik sayıları yuvarlandı. Tırpanlı arabalar tek birlik olarak gösterildi; Pers süvarisinin Makedon kampına baskını ve İskender\'in Parmenion\'a yardıma dönüşü oyunda yok.',
      lossHist: 4, lossText: 'Antik kaynaklara göre Makedon kaybı birkaç yüz ile birkaç bin arası; yaklaşık %2–4.'
    },
    reveal: [
      { pts: [[810, 1080], [930, 960]], side: 0, label: 'Sağ kanat yana kayar' },
      { pts: [[800, 420], [930, 440]], side: 1, label: 'Bessos peşinden uzanır' },
      { pts: [[665, 1090], [740, 700], [760, 420], [560, 360]], side: 0, label: 'Kama boşluktan Dareios\'a', gold: true },
      { pts: [[470, 360], [380, 120]], side: 1, label: 'Dareios kaçar' }
    ]
  });
})(globalThis.Hamle = globalThis.Hamle || {});
