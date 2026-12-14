/* Bölüm 2 (zorluk sırası) — Ayn Calut, 3 Eylül 1260 */
(function (H) {
  // Vadi: batıda Gilboa yamaçları, doğuda tepeler. Moğollar kuzeyden (üstten) vadinin ağzına gelir.
  const terrain = [
    { kind: 'hill', x: 80, y: 1000, rx: 170, ry: 330, h: 95 },
    { kind: 'hill', x: 930, y: 1030, rx: 160, ry: 310, h: 85 },
    { kind: 'spring', x: 250, y: 1250, label: 'Calut Pınarı' },
    { kind: 'label', x: 500, y: 640, text: 'Yizreel Vadisi' },
    { kind: 'label', x: 120, y: 1360, text: 'Gilboa yamaçları', small: true },
    { kind: 'label', x: 890, y: 1360, text: 'Doğu tepeleri', small: true }
  ];
  // pusudaki birlikler kendiliğinden yalnız düşman çok yaklaşınca çıkar; erken çıkan pusu Moğolları uyarır
  const PA = { r: 170, rp: 330, maxWait: 140, huntPursuer: true };
  const L = {
    id: 'ayncalut', order: 5, title: 'Ayn Calut', year: '1260', date: '3 Eylül 1260', place: 'Ayn Calut pınarı, Celile',
    you: 'Sultan Kutuz ve Baybars', foe: 'Kitbuka Noyan', youSide: 'Memlükler', foeSide: 'Moğollar',
    youShort: 'Memlük', foeShort: 'Moğol', emblem: ['crescent', 'tug'],
    // açılış: kamera Moğol ordusunun kibirli ilerleyişine ve vadinin dar ağzına iner
    cine: {
      title: 'AYN CALUT', sub: '3 Eylül 1260', drums: 70,
      keys: [
        { t: 0, tx: -95, tz: -430, dist: 75, yaw: 2.7, pitch: 0.12, fov: 38 },
        { t: 5, tx: 0, tz: -520, dist: 110, yaw: 3.0, pitch: 0.16, fov: 38 },
        { t: 9.5, tx: 0, tz: -120, dist: 260, yaw: 0.0, pitch: 0.2, fov: 40 },
        { t: 14, tx: 0, tz: 120, dist: 330, yaw: 0.05, pitch: 0.28, fov: 40 },
        { t: 20, tx: 0, tz: 160, dist: 640, yaw: 0, pitch: 0.78, fov: 42 }
      ]
    },
    ui: {
      foeCharge: ['Kitbuka atıldı!', 'Moğol ağır süvarisi dörtnala geliyor.'],
      ambush: ['Tuzak kapanıyor!', 'Memlükler tepelerin ardından çıktı.'],
      foeCmdFall: ['Kitbuka düştü!', 'Moğol ordusu çözülüyor.'],
      myCmdFall: ['Kutuz\'un sancağı düştü!', 'Memlük ordusu dağılıyor.'],
      start: 'Moğol öncüleri vadinin ağzına geliyor.', watch: 'Kutuz ve Baybars\'ın planını izle. İstersen araya gir.',
      win: { rout: 'Moğol ordusu dağıldı.', cmd: 'Kitbuka düştü; Moğol ordusu çözüldü.' },
      lose: { rout: 'Ordun dağıldı.', cmd: 'Kutuz düştü; ordu çözülüyor.', time: 'Moğollar tuzağa düşmedi; gün bitti.' },
      noTactic: 'Kazandın, ama Baybars\'ın tuzağını kullanmadın.'
    },
    intro: 'Moğol ordusu o güne dek hiç yenilmedi; hızlı, gözü pek ve kaçan düşmanı sonuna dek kovalar.',
    forces: { you: '≈ 15.000 – 20.000', foe: '≈ 10.000 – 20.000', ratio: 0.5 },
    terrain,
    slots: [
      { id: 'ileri', x: 500, y: 900, label: 'Vadi ağzı (öncü)' },
      { id: 'sol_tepe', x: 125, y: 1010, label: 'Gilboa yamaçları (gizli)', cover: true },
      { id: 'sag_tepe', x: 885, y: 1030, label: 'Doğu tepeleri (gizli)', cover: true },
      { id: 'merkez', x: 500, y: 1180, label: 'Vadi ortası' },
      { id: 'arka', x: 500, y: 1340, label: 'Vadi gerisi' }
    ],
    covers: [{ x: 500, y: 1350, rx: 190, ry: 105, label: 'Vadi gerisi (görünmez)' }],
    timeScale: 0.17, tmax: 125, lethal: 0.45, lethalShot: 0.8, deployY: 840,
    // erken kapanan pusu: Moğolların çoğu bu çizgiyi geçmeden pusu açığa çıkarsa tuzağı sezerler
    trap: { deepY: 720, need: 0.4, text: 'Moğollar tuzağı erken sezdi! Kovalamayı bırakıp ok menziline çekiliyorlar.' },
    // hazırlıkta birlikler tepelerde hazır bekler; oyuncunun asıl hamlesi Baybars'la yapılır
    defaultOrders: { solk: 'ambush', sagk: 'ambush', kutuz: 'ambush' },
    models: {
      0: { cmd: 'mam_cmd', lcav: 'mam_lcav', hcav: 'mam_cav', cbn: 'mam_cbn', inf: 'mam_cav', ban: 'mam_cbn' },
      1: { cmd: 'mon_cmd', lcav: 'mon_cav', hcav: 'mon_hcav', cbn: 'mon_cbn', inf: 'mon_inf', ban: 'mon_ban' }
    },
    // başlangıç kadrajı: iki ordu ve vadi birlikte, alçak ve eğik açı
    frame: { deploy: { pitch: 0.62 }, battle: { pitch: 0.36, dirPitch: 0.46 }, extra: [[80, 1000], [930, 1030], [500, 520]] },
    look: {
      // Eylül sabahı: güneş doğudan, alçak; zeytinlikler, yeşilimsi kuru ot, Tabor Dağı kuzeydoğuda
      sun: [0.82, 0.34, -0.22], sunCol: '#ffe6c4', sunI: 3.0, hemiSky: '#c6d9ee', hemiGround: '#6f6a48', hemiI: 1.2, horizon: '#d3d4c6', exposure: 1.08,
      tones: { g1: [0.66, 0.6, 0.36], g2: [0.56, 0.56, 0.33], d: [0.6, 0.48, 0.34], r: [0.55, 0.52, 0.47] },
      // vadi: iki yanda yüksek sırtlar, kuzeyde daralan vadi ağzı; tepeler oyunda daha belirgin dursun diye görselde yükseltildi
      hillScale: 1.7, rocks: 1100, rockHillFrac: 0.7, rockHills: 6,
      extraHills: [
        { x: -360, z: 200, rx: 190, rz: 560, h: 115 }, { x: 370, z: 250, rx: 180, rz: 540, h: 100 },
        { x: -300, z: -380, rx: 150, rz: 240, h: 78 }, { x: 310, z: -470, rx: 160, rz: 220, h: 70 },
        { x: 600, z: -1400, rx: 300, rz: 260, h: 150 }, { x: -520, z: -900, rx: 260, rz: 300, h: 90 }
      ],
      landmark: 'spring', peak: { x: 2600, z: -4200, r: 2000, h: 900, pow: 1.3, snow: false }, mountH: 0.75, mountRock: 0.6,
      grassHue: 0.14, trees: 420
    },
    player: [
      { id: 'baybars', type: 'lcav', name: 'Baybars\'ın öncüsü', short: 'Baybars', men: 4000, mul: 1.25, moraleMul: 1.35, slot: 'ileri', params: { rallyY: 1300 } },
      { id: 'kutuz', type: 'hcav', name: 'Sultan Kutuz ve ana ordu', short: 'Kutuz', men: 7000, mul: 1.0, moraleMul: 1.25, slot: 'arka', commander: true, params: Object.assign({}, PA, { r: 150, rp: 260 }) },
      { id: 'solk', type: 'hcav', name: 'Memlük sol kanadı', short: 'Sol kanat', men: 4500, mul: 0.9, moraleMul: 1.1, slot: 'sol_tepe', params: PA },
      { id: 'sagk', type: 'hcav', name: 'Memlük sağ kanadı', short: 'Sağ kanat', men: 4500, mul: 0.9, moraleMul: 1.1, slot: 'sag_tepe', params: PA }
    ],
    enemy: [
      { id: 'kitbuka', type: 'hcav', name: 'Kitbuka Noyan ve merkez', short: 'Kitbuka', men: 6000, mul: 1.5, moraleMul: 1.7, x: 500, y: 220, ai: 'opportunist', commander: true },
      { id: 'msol', type: 'lcav', name: 'Moğol sol kanadı', short: 'Sol kanat', men: 5000, mul: 1.3, moraleMul: 1.1, x: 330, y: 330, ai: 'skirmish', delay: 1 },
      { id: 'msag', type: 'lcav', name: 'Moğol sağ kanadı', short: 'Sağ kanat', men: 5000, mul: 1.3, moraleMul: 1.1, x: 670, y: 330, ai: 'skirmish', delay: 1 },
      { id: 'yardimci', type: 'inf', name: 'Gürcü ve Ermeni yardımcılar', short: 'Yardımcılar', men: 3000, x: 500, y: 120, ai: 'advance', delay: 8 }
    ],
    events: [
      {
        id: 'vaislama', text: 'Kutuz miğferini yere fırlatıp "Vâ İslâmâ!" diye haykırıyor. Memlük safları toparlanıyor!',
        test: (S) => S.t > 5 && S.units.some((u) => u.side === 0 && u.state === 'ok' && !u.hidden && u.morale < u.morale0 * 0.4) && S.units.some((u) => u.id === 'kutuz' && u.side === 0 && u.state === 'ok'),
        run: (S) => { for (const u of S.units) if (u.side === 0 && u.state === 'ok') u.morale = Math.min(u.morale0, u.morale + 25); }
      }
    ],
    lowLoss: 16,
    foeBoost: { mul: 2.2, morale: 1.5 },
    difficulty: {
      story: 'Moğollar hiç yenilmemişti; kaçan birini görünce durmazlardı.',
      easyLine: 'Ana ordun görünmezse, düşman yalnızca öncünü görür.',
      lossHint: 'Baybars\'a "Sahte Kaçış" ver ve tepelerdeki birliklere dokunma: Moğollar vadinin derinine girmeden pusu açılırsa boşa gider.'
    },
    // Komutanın Hamlesi: Baybars Moğollarla çatışıp kaçar gibi döner, Moğollar vadiye dalar, tepelerdeki Memlükler kapanır
    script: {
      pos: { baybars: { x: 500, y: 900 }, kutuz: { x: 500, y: 1340 }, solk: { x: 125, y: 1010 }, sagk: { x: 885, y: 1030 } },
      orders: { baybars: 'skirmish', solk: 'ambush', sagk: 'ambush', kutuz: 'ambush' },
      triggers: [
        { id: 'feint', uids: ['baybars'], o: 'feint', text: 'Baybars Moğollarla çatıştı ve kaçar gibi dönüyor…',
          when: (S, H) => { const b = H.U(S, 'baybars'); return b && (S.units.some((e) => e.side === 1 && e.state === 'ok' && Math.hypot(e.x - b.x, e.y - b.y) < 320)); } },
        { id: 'kutuz', uids: ['kutuz'], o: 'charge', text: 'Sultan Kutuz ana orduyla vadiyi kapatıyor!',
          when: (S) => (S.marks.ambush || 0) >= 1 && S.trig && S.trig.feint != null && S.t > S.trig.feint + 10 }
      ]
    },
    tactic: (S) => !!S.marks.feint && !!S.marks.lured && (S.marks.ambush || 0) >= 1 && !S.trapWarned,
    tacticText: 'Baybars kaçar gibi çekildi, Moğollar vadiye daldı ve tepelerdeki Memlükler kapandı.',
    hints: [
      'Moğollar kaçan düşmanı asla bırakmaz. Bu, onların en büyük gücü mü, yoksa zaafı mı?',
      'Vadinin ağzındaki öncü kaçar gibi yaparsa Moğollar vadiye dalar. Tepelerdekiler ancak düşman içeri girince çıkmalı.'
    ],
    history: {
      title: 'Ayn Calut Zaferi',
      text: 'Ayn Calut\'ta Memlük ordusunun öncüsünü Baybars yönetiyordu; görevi Moğolları savaşa çekmekti. Baybars Moğollarla çarpıştıktan sonra geri çekildi; Kitbuka\'nın birlikleri peşine düşerek vadiye girdi. Çevredeki tepelere gizlenmiş Memlük ana kuvveti kanatlardan saldırdı. Moğol karşı hücumu Memlük sol kanadını sarstığında Sultan Kutuz\'un miğferini fırlatıp "Vâ İslâmâ!" diye haykırarak askerlerini topladığı anlatılır. Kitbuka savaşta öldü ve Moğolların batıya ilerleyişi ilk kez büyük bir meydan savaşında durduruldu.',
      simplified: 'Oyunda basitleştirildi: Savaşın ayrıntıları kaynaklarda sınırlı, birlik sayıları tahmindir. Moğol ordusunun büyük kısmı Hülagü ile doğuya dönmüştü; Kitbuka küçük bir orduyla kalmıştı. Sabahın erken saatlerindeki çatışmalar ve Memlüklerin kullandığı söylenen ilkel barutlu silahlar gösterilmedi.',
      lossHist: 10, lossText: 'Memlük kayıpları kaynaklarda kesin değil; oyunda ölçü %10.'
    }
  };
  H.addLevel(L);
})(globalThis.Hamle = globalThis.Hamle || {});
