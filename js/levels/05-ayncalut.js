/* Bölüm 5 — Ayn Calut, 1260 */
(function (H) {
  const terrain = [
    { kind: 'hill', x: 70, y: 1000, rx: 170, ry: 330, h: 95 },
    { kind: 'hill', x: 940, y: 1040, rx: 150, ry: 300, h: 85 },
    { kind: 'label', x: 120, y: 640, text: 'Gilboa yamaçları', small: true },
    { kind: 'label', x: 900, y: 700, text: 'Doğu tepeleri', small: true },
    { kind: 'spring', x: 230, y: 1210, label: 'Calut Pınarı' },
    { kind: 'label', x: 500, y: 600, text: 'Yizreel Vadisi' }
  ];
  const L = {
    id: 'ayncalut', order: 5, title: 'Ayn Calut', year: '1260', date: '3 Eylül 1260', place: 'Yizreel Vadisi, Celile',
    you: 'Kutuz ve Baybars', foe: 'Kitbuka Noyan', youSide: 'Memlükler', foeSide: 'Moğollar',
    intro: 'Moğol ordusu o güne dek neredeyse hiç yenilmedi; hızlı, gözü pek ve kaçan düşmanı sonuna dek kovalar. Bu cesaretlerini onlara karşı kullanabilir misin?',
    forces: { you: '≈ 15.000 – 20.000', foe: '≈ 10.000 – 20.000', ratio: 0.5 },
    terrain,
    slots: [
      { id: 'ileri', x: 500, y: 880, label: 'Vadi ağzı (ileri)' },
      { id: 'sol_tepe', x: 120, y: 1010, label: 'Gilboa yamaçları (gizli)', cover: true },
      { id: 'sag_tepe', x: 890, y: 1030, label: 'Doğu tepeleri (gizli)', cover: true },
      { id: 'merkez', x: 500, y: 1150, label: 'Vadi ortası' },
      { id: 'arka', x: 500, y: 1340, label: 'Vadi gerisi' }
    ],
    player: [
      { id: 'baybars', type: 'lcav', name: 'Baybars\'ın öncüleri', short: 'Baybars', men: 4000, mul: 1.2, moraleMul: 1.3, slot: 'merkez' },
      { id: 'kutuz', type: 'hcav', name: 'Kutuz ve Memlük ana kuvveti', short: 'Kutuz', men: 7000, mul: 1.0, moraleMul: 1.2, slot: 'ileri', commander: true },
      { id: 'solk', type: 'hcav', name: 'Memlük sol kanadı', short: 'Sol kanat', men: 4000, mul: 1.0, slot: 'sol_tepe' },
      { id: 'sagk', type: 'hcav', name: 'Memlük sağ kanadı', short: 'Sağ kanat', men: 4000, mul: 1.0, slot: 'arka' },
      { id: 'bedevi', type: 'lcav', name: 'Bedevi ve Türkmen atlıları', short: 'Bedeviler', men: 3000, slot: 'sag_tepe' }
    ],
    enemy: [
      { id: 'kitbuka', type: 'hcav', name: 'Kitbuka ve merkez', short: 'Kitbuka', men: 5000, mul: 1.3, moraleMul: 1.4, x: 500, y: 300, ai: 'reserve', commander: true },
      { id: 'msol', type: 'lcav', name: 'Moğol sol kanadı', short: 'Sol kanat', men: 5000, mul: 1.3, x: 330, y: 430, ai: 'skirmish', delay: 1 },
      { id: 'msag', type: 'lcav', name: 'Moğol sağ kanadı', short: 'Sağ kanat', men: 5000, mul: 1.3, x: 670, y: 430, ai: 'skirmish', delay: 1 },
      { id: 'yardimci', type: 'inf', name: 'Gürcü ve Ermeni yardımcılar', short: 'Yardımcılar', men: 3000, x: 500, y: 230, ai: 'advance', delay: 5 }
    ],
    events: [
      {
        id: 'vaislama', text: 'Kutuz miğferini yere fırlatıp "Vâ İslâmâ!" diye haykırıyor. Memlük safları toparlanıyor!',
        test: (S) => S.t > 5 && S.units.some((u) => u.side === 0 && u.state === 'ok' && (u.morale < u.morale0 * 0.35)) && S.units.some((u) => u.id === 'kutuz' && u.state === 'ok'),
        run: (S) => { for (const u of S.units) if (u.side === 0 && u.state === 'ok') u.morale = Math.min(u.morale0, u.morale + 25); }
      }
    ],
    lowLoss: 20,
    foeBoost: { mul: 2.0, morale: 1.4 },
    script: {
      pos: { baybars: { x: 500, y: 880 }, kutuz: { x: 500, y: 1340 }, solk: { x: 120, y: 1010 }, sagk: { x: 890, y: 1030 }, bedevi: { x: 500, y: 1150 } },
      orders: { baybars: 'feint', solk: 'ambush', sagk: 'ambush' }
    },
    tactic: (S) => !!S.marks.feint && !!S.marks.lured && (S.marks.ambush || 0) >= 1,
    tacticText: 'Baybars kaçar gibi çekildi, Moğollar vadiye daldı ve tepelerdeki Memlükler kapandı.',
    hints: [
      'Moğollar kaçan düşmanı asla bırakmaz. Bu, onların en büyük gücü mü, yoksa zaafı mı?',
      'Vadinin ağzındaki hızlı bir birlik kaçar gibi yaparsa Moğollar vadiye dalar. Vadinin iki yanındaki tepelerde kim saklanmalı?'
    ],
    history: {
      text: 'Ayn Calut\'ta Memlük ordusunun öncüsünü Baybars yönetiyordu; görevi Moğolları savaşa çekmekti. Baybars Moğollarla çarpıştıktan sonra geri çekildi; Kitbuka\'nın birlikleri peşine düşerek vadiye girdi. Vadinin çevresindeki tepelere gizlenmiş Memlük ana kuvveti kanatlardan saldırdı. Moğol karşı hücumu Memlük sol kanadını sarstığında Kutuz\'un miğferini fırlatıp "Vâ İslâmâ!" diye haykırarak askerlerini topladığı anlatılır. Kitbuka savaşta öldü ve Moğolların batıya ilerleyişi durdu.',
      simplified: 'Oyunda basitleştirildi: Savaşın ayrıntıları kaynaklarda sınırlı; birlik sayıları tahmindir. Memlüklerin el topu benzeri ateşli silahları ve sabahın erken saatlerindeki keşif çatışmaları gösterilmedi.',
      lossHist: 10, lossText: 'Memlük kayıpları kaynaklarda kesin değil; oyunda ölçü %10.'
    },
    reveal: [
      { pts: [[500, 880], [500, 1300]], side: 0, label: 'Baybars kaçar gibi çekilir' },
      { pts: [[500, 380], [500, 1080]], side: 1, label: 'Moğollar vadiye dalar' },
      { pts: [[120, 1010], [400, 1060]], side: 0, label: 'Tepelerden baskın', gold: true },
      { pts: [[890, 1030], [600, 1060]], side: 0, label: '', gold: true }
    ]
  };
  L.reverse = {
    id: 'ayncalut_r', order: 5.5, reverseOf: 'ayncalut', title: 'Ayn Calut — Tarihi Yeniden Yaz', year: '1260', date: '3 Eylül 1260', place: 'Yizreel Vadisi',
    you: 'Kitbuka Noyan', foe: 'Kutuz ve Baybars', youSide: 'Moğollar', foeSide: 'Memlükler',
    intro: 'Bu kez Moğol ordusu senin. Önündeki öncü birlik kaçacak ve vadiye girersen tepelerden baskın gelecek. Moğol cesaretini sağduyuyla birleştir.',
    forces: { you: '≈ 10.000 – 20.000', foe: '≈ 15.000 – 20.000', ratio: 0.45 },
    defaultBeh: 'advance',
    terrain: H.mirrorTerrain(terrain),
    slots: [
      { id: 'sol', x: 300, y: 1080, label: 'Sol kanat' },
      { id: 'merkez', x: 500, y: 1120, label: 'Merkez' },
      { id: 'sag', x: 700, y: 1080, label: 'Sağ kanat' },
      { id: 'arka', x: 500, y: 1280, label: 'Arka' }
    ],
    player: [
      { id: 'kitbuka', type: 'hcav', name: 'Kitbuka ve merkez', short: 'Kitbuka', men: 5000, mul: 1.3, slot: 'merkez' },
      { id: 'msol', type: 'lcav', name: 'Moğol sol kanadı', short: 'Sol kanat', men: 5000, mul: 1.3, slot: 'sol', ai: 'skirmish' },
      { id: 'msag', type: 'lcav', name: 'Moğol sağ kanadı', short: 'Sağ kanat', men: 5000, mul: 1.3, slot: 'sag', ai: 'skirmish' },
      { id: 'yardimci', type: 'inf', name: 'Gürcü ve Ermeni yardımcılar', short: 'Yardımcılar', men: 3000, slot: 'arka' }
    ],
    enemy: [
      { id: 'baybars', type: 'lcav', name: 'Baybars\'ın öncüleri', short: 'Baybars', men: 4000, mul: 1.4, moraleMul: 1.3, x: 500, y: 620, ai: 'feint' },
      { id: 'kutuz', type: 'hcav', name: 'Kutuz ve ana kuvvet', short: 'Kutuz', men: 7000, mul: 1.5, moraleMul: 1.2, x: 500, y: 160, ai: 'reserve', commander: true },
      { id: 'solk', type: 'hcav', name: 'Memlük kanadı (tepe)', short: 'Memlük', men: 4000, mul: 1.5, x: 120, y: 490, ai: 'ambush', cover: true },
      { id: 'sagk', type: 'hcav', name: 'Memlük kanadı (tepe)', short: 'Memlük', men: 4000, mul: 1.5, x: 890, y: 470, ai: 'ambush', cover: true },
      { id: 'bedevi', type: 'lcav', name: 'Bedevi atlıları', short: 'Bedeviler', men: 3000, x: 500, y: 350, ai: 'hold' }
    ],
    lowLoss: 25,
    foeBoost: { mul: 0.5, morale: 0.7 },
    script: {
      pos: { kitbuka: { x: 700, y: 1080 }, msol: { x: 500, y: 1280 }, msag: { x: 500, y: 1120 }, yardimci: { x: 300, y: 1080 } },
      set: { msol: { pursue: false }, kitbuka: { pursue: false } },
      orders: { msag: { type: 'move', pts: [[780, 900]] }, msol: { type: 'move', pts: [[230, 920]] }, kitbuka: 'hold', yardimci: 'hold' },
      triggers: [{ id: 'hucum', when: (S) => S.t > 12, uids: ['kitbuka', 'msag', 'msol', 'yardimci'], o: 'charge', text: 'Öncüler tepeleri gözetliyor; Moğollar pusuyu bilerek, dağılmadan hücumda.' }]
    },
    tactic: (S) => !S.marks.ambushed && (S.marks.scouted || 0) >= 1,
    tacticLabel: 'Tuzağı sez',
    hints: [
      'Kaçan Baybars bir yem. Peşine düşmeden önce tepelere bakan oldu mu?',
      'Kitbuka disiplinli kalırsa kaçanı kovalamaz; öncü atlılar tepelerdeki pusuyu ortaya çıkarabilir.'
    ],
    alt: 'Eğer Kitbuka kazansaydı… Suriye ve Filistin Moğol yönetiminde kalabilir, Mısır\'daki Memlük devleti daha kurulurken sarsılırdı. Ama Moğol ana ordusu Hülagü ile doğuya dönmüştü; tek bir zafer kalıcı bir egemenliği garanti etmeyebilirdi. Bu tamamen bir kurgudur.'
  };
  H.addLevel(L);
})(globalThis.Hamle = globalThis.Hamle || {});
