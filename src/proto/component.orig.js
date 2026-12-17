class Component extends DCLogic {
  constructor(p) {
    super(p);
    this.state = { tab: 'home', bView: 'map', qView: 'list', stage: 'learn', step: 0, qIdx: 0, firstTry: true, score: 0, recCount: 0, playing: false, recording: false, recorded: false, pick: null,
      streak: 6, tahap1: 30, lessonsDone: 2, y: 0, sheet: null, rule: null, word: '', tajwidOn: true, trOn: true, read: {}, tafsir: {}, seen: {}, playAyat: null, ayatToday: 12, juz: 4.2,
      navBump: false, navMin: false, fab: false, secs: 4103, carIdx: 2, carPos: 2, flipped: false, done: {},
      sholatN: 2, belajarMin: 2, sun: { qs: 1 }, sunTab: 0, latinOn: true, sedCat: 0, sedAmt: 20000, sedHide: false, sedTarget: 300000, sedDay: 17, sedDays: { 3: 1, 6: 1, 10: 1, 13: 1, 15: 1 }, mushaf: 0, arSize: 28, darkOn: false, notifOn: true, ppMode: 'petang', ppIdx: 0, ppCount: 0, ppDone: {}, tMin: 10, tDays: [1, 1, 1, 1, 1, 1, 0], kType: 0, kMonthly: 500000, coinKey: false, wkDay: 6, qSeg: 0, ayIdx: 0, ayPlay: false, bDay: 3, streakFlip: false, segSel: null, holdIdx: null, scrubIdx: null, navPress: false, bumpKey: false, seOn: false,
      sView: 'jadwal', heading: 200, kAnim: false, dzIdx: 0, dzCount: 0, dzBump: false, dzDone: false,
      seg: 1, sedekah: 150000, kurban: 1200000, toast: '', toastOn: false,
      on: { Subuh: true, Dzuhur: true, Ashar: true, Maghrib: true, Isya: false },
      logs: [{ what: 'Sedekah masjid', amt: 'Rp50.000', cat: 0, when: 'Jumat, 15 Des' }, { what: 'Setoran kurban', amt: 'Rp100.000', cat: 4, when: 'Selasa, 13 Des' }, { what: 'Sedekah umum', amt: 'Rp20.000', cat: 3, when: 'Kamis, 10 Des' }] };
    this.reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  componentDidMount() {
    this.iv = setInterval(() => this.setState((st) => ({ secs: Math.max(0, st.secs - 1) })), 1000);
    this.ct = setTimeout(() => { if (this.car) this.car.scrollLeft = 2 * 390; }, 80);
  }
  componentWillUnmount() { cancelAnimationFrame(this.craf); clearInterval(this.iv); clearTimeout(this.ct); clearTimeout(this.seT); clearTimeout(this.holdT); }
  seGo(key, action) {
    if (this.seBusy) return;
    const root = this.rootEl, layer = this.ml;
    const src = root && root.querySelector('[data-se-src="' + key + '"]');
    if (!src || !layer || !layer.animate || this.reduce) { action(); return; }
    this.seBusy = true;
    const R0 = root.getBoundingClientRect(), k = R0.width / (root.offsetWidth || 390), rr = src.getBoundingClientRect();
    const a = { x: (rr.left - R0.left) / k, y: (rr.top - R0.top) / k, w: rr.width / k, h: rr.height / k };
    const ra = getComputedStyle(src).borderRadius;
    const pin = (n, p) => { n.style.position = 'absolute'; n.style.left = '0'; n.style.top = '0'; n.style.margin = '0'; n.style.width = p.w + 'px'; n.style.height = p.h + 'px'; n.style.boxSizing = 'border-box'; n.style.transformOrigin = '0 0'; };
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:absolute;overflow:hidden;left:' + a.x + 'px;top:' + a.y + 'px;width:' + a.w + 'px;height:' + a.h + 'px;border-radius:' + ra + ';box-shadow:0 24px 60px rgba(10,30,24,.28)';
    const gA = src.cloneNode(true); gA.removeAttribute('data-se-src'); pin(gA, a);
    wrap.appendChild(gA); layer.appendChild(wrap);
    this.setState({ seOn: true });
    action();
    clearTimeout(this.seT);
    this.seT = setTimeout(() => {
      const dst = root.querySelector('[data-se="' + key + '"]');
      let b = { x: 0, y: 0, w: 390, h: 844 }, rb = '0px', gB = null;
      if (dst) {
        let x = 0, y = 0, n = dst;
        while (n && n !== root && n !== this.el) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
        if (n && (n === root || n === this.el)) { b = { x: x, y: y - (this.el ? this.el.scrollTop : 0), w: dst.offsetWidth, h: dst.offsetHeight }; rb = getComputedStyle(dst).borderRadius; gB = dst.cloneNode(true); gB.removeAttribute('data-se'); pin(gB, b); gB.style.opacity = '0'; wrap.appendChild(gB); }
      }
      const D = 580, E = 'cubic-bezier(.32,.72,0,1)';
      const box = (p, r) => ({ left: p.x + 'px', top: p.y + 'px', width: p.w + 'px', height: p.h + 'px', borderRadius: r });
      wrap.animate([box(a, ra), box(b, rb)], { duration: D, easing: E, fill: 'forwards' });
      gA.animate([{ transform: 'scale(1)', opacity: 1 }, { opacity: 0, offset: 0.45 }, { transform: 'scale(' + (b.w / a.w).toFixed(3) + ')', opacity: 0 }], { duration: D, easing: E, fill: 'forwards' });
      if (gB) gB.animate([{ transform: 'scale(' + (a.w / b.w).toFixed(3) + ')', opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: 'scale(1)', opacity: 1 }], { duration: D, easing: E, fill: 'forwards' });
      this.seT = setTimeout(() => {
        this.setState({ seOn: false });
        const f = wrap.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
        f.onfinish = () => { wrap.remove(); this.seBusy = false; };
      }, D);
    }, 60);
  }
  navIdx(el, x) {
    let best = 0, bd = 1e9;
    el.querySelectorAll('button').forEach((b, i) => { const r = b.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - x); if (r.width > 4 && d < bd) { bd = d; best = i; } });
    return best;
  }
  navDown(e) {
    const el = e.currentTarget, x = e.clientX;
    try { el.setPointerCapture(e.pointerId); } catch (err) { }
    this.nDown = { x: x, idx: this.navIdx(el, x), moved: false, held: false };
    this.setState({ navPress: true });
    clearTimeout(this.holdT);
    this.holdT = setTimeout(() => {
      const d = this.nDown; if (!d) return;
      d.held = true;
      if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(12);
      this.setState({ holdIdx: d.moved && this.state.scrubIdx !== null ? this.state.scrubIdx : d.idx });
    }, 420);
  }
  navMove(e) {
    const d = this.nDown; if (!d) return;
    if (!d.moved && Math.abs(e.clientX - d.x) > 8) d.moved = true;
    if (!d.moved) return;
    const i = this.navIdx(e.currentTarget, e.clientX);
    if (i !== this.state.scrubIdx) {
      if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(5);
      this.setState(this.state.holdIdx !== null ? { scrubIdx: i, holdIdx: i } : { scrubIdx: i });
    }
  }
  navUp() {
    const d = this.nDown; clearTimeout(this.holdT); this.nDown = null;
    if (!d) return;
    const i = d.moved && this.state.scrubIdx !== null ? this.state.scrubIdx : d.idx;
    if (d.held) { this.setState({ navPress: false, scrubIdx: null, holdIdx: i }); return; }
    this.setState({ navPress: false, scrubIdx: null });
    if (this.navGoFn) this.navGoFn(i);
  }
  navCancel() { clearTimeout(this.holdT); this.nDown = null; this.setState({ navPress: false, scrubIdx: null }); }
  renderVals() {
    const s = this.state, set = (o) => this.setState(o);
    const rp = (n) => 'Rp' + n.toLocaleString('id-ID');
    const top = () => { if (this.el) this.el.scrollTop = 0; };
    const flash = (k, ms) => { set({ [k]: true }); clearTimeout(this['t' + k]); this['t' + k] = setTimeout(() => this.setState({ [k]: false }), ms); };
    const toast = (t) => { set({ toast: t, toastOn: true }); clearTimeout(this.tt); this.tt = setTimeout(() => this.setState({ toastOn: false }), 1800); };
    const R = {
      qalqalah: { name: 'Qalqalah', color: '#2563C9', desc: 'Huruf qalqalah (ق ط ب ج د) yang mati atau diwaqafkan dibaca memantul. Di akhir ayat saat berhenti disebut qalqalah kubra, pantulannya lebih jelas.', how: 'Ucapkan huruf dal dengan sedikit pantulan, tanpa menambah harakat.', ref: 'Tuhfatul Athfal, Hidayatul Mustafid' },
      tafkhim: { name: 'Tafkhim lafzul jalalah', color: '#8A3FD1', desc: 'Lafaz Allah dibaca tebal bila didahului fathah atau dhammah, atau saat memulai bacaan.', how: 'Lam pada lafaz Allah dibaca tebal dengan mulut sedikit membulat.', ref: 'Hidayatul Mustafid' },
      syamsiyah: { name: 'Alif lam syamsiyah', color: '#7A8580', desc: 'Alif lam bertemu huruf syamsiyah (di sini ص), sehingga lam tidak dibaca dan langsung masuk ke huruf bertasydid.', how: 'Baca "ash-shamad", bukan "al-shamad".', ref: 'Hidayatul Mustafid' },
      izharSyafawi: { name: 'Izhar syafawi', color: '#0E8A5C', desc: 'Mim mati bertemu huruf selain mim dan ba, dibaca jelas tanpa dengung.', how: 'Rapatkan bibir untuk mim dengan jelas, lalu lanjut ke huruf ya.', ref: 'Tuhfatul Athfal' },
      idgham: { name: 'Idgham bilaghunnah', color: '#D2661A', desc: 'Nun mati bertemu lam atau ra, nun dileburkan ke huruf berikutnya tanpa dengung.', how: 'Baca "yakul lahu", nun tidak terdengar.', ref: 'Tuhfatul Athfal' },
      izharHalqi: { name: 'Izhar halqi', color: '#0F8FA6', desc: 'Tanwin atau nun mati bertemu huruf halqi (ء ه ع ح غ خ), dibaca jelas tanpa dengung.', how: 'Baca tanwin "an" dengan jelas sebelum "ahad".', ref: 'Tuhfatul Athfal' },
      madShilah: { name: 'Mad shilah sughra', color: '#C7356A', desc: 'Ha dhamir di antara dua huruf hidup dibaca panjang dua harakat.', how: 'Baca "lahuu" dengan panjang dua harakat.', ref: 'Hidayatul Mustafid' } };
    const W = (t, r) => ({ t: t, r: r });
    const ayatData = [
      { w: [W('قُلْ'), W('هُوَ'), W('ٱللَّهُ', 'tafkhim'), W('أَحَدٌ', 'qalqalah')], lat: 'Qul huwallahu ahad', id: 'Katakanlah, Dialah Allah, Yang Maha Esa.', tf: 'Allah memerintahkan Nabi menyatakan bahwa Allah itu Esa: satu-satunya Rabb dan satu-satunya yang berhak disembah, tidak ada sekutu bagi-Nya dalam nama dan sifat-Nya.' },
      { w: [W('ٱللَّهُ', 'tafkhim'), W('ٱلصَّمَدُ', 'syamsiyah')], lat: 'Allahush-shamad', id: 'Allah tempat bergantung segala sesuatu.', tf: 'Ash-Shamad: Rabb yang sempurna sifat-sifat-Nya, tempat seluruh makhluk bergantung dalam semua kebutuhan mereka.' },
      { w: [W('لَمْ', 'izharSyafawi'), W('يَلِدْ', 'qalqalah'), W('وَلَمْ', 'izharSyafawi'), W('يُولَدْ', 'qalqalah')], lat: 'Lam yalid wa lam yulad', id: 'Dia tidak beranak dan tidak pula diperanakkan.', tf: 'Allah tidak memiliki anak dan tidak dilahirkan. Ini menolak keyakinan siapa pun yang menisbatkan anak kepada Allah.' },
      { w: [W('وَلَمْ', 'izharSyafawi'), W('يَكُن', 'idgham'), W('لَّهُۥ', 'madShilah'), W('كُفُوًا', 'izharHalqi'), W('أَحَدٌ', 'qalqalah')], lat: 'Wa lam yakul lahu kufuwan ahad', id: 'Dan tidak ada sesuatu pun yang setara dengan Dia.', tf: 'Tidak ada satu pun yang serupa atau sebanding dengan Allah, baik dalam dzat, nama, sifat, maupun perbuatan-Nya.' }];
    const letters = [
      { ar: 'ا', name: 'Alif', tip: 'Suara keluar dari rongga mulut, terbuka' },
      { ar: 'ب', name: 'Ba', tip: 'Rapatkan kedua bibir, lalu lepaskan' },
      { ar: 'ت', name: 'Ta', tip: 'Ujung lidah menyentuh pangkal gigi atas' }];
    const quizOrder = [1, 2, 0], qOpts = [[2, 1, 0], [0, 2, 1], [1, 0, 2]];
    const go = (tab, extra) => () => { top(); if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(6); set(Object.assign({ tab: tab, y: 0, pick: null, recording: false, sheet: null, playAyat: null, navBump: !s.navBump, navMin: false, fab: false }, extra || {})); };
    const addLog = (what, n, key, cat) => { set({ [key]: s[key] + n, sedDays: key === 'sedekah' ? Object.assign({}, s.sedDays, { 17: 1 }) : s.sedDays, logs: [{ what: what, amt: rp(n), cat: cat === undefined ? (key === 'kurban' ? 4 : 3) : cat, when: 'Hari ini' }].concat(s.logs).slice(0, 6) }); toast('Tercatat ' + rp(n)); };
    const icons = { home: 'M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-4a2.5 2.5 0 0 0-5 0v4H5a1 1 0 0 1-1-1z', belajar: 'M6 21V10a6 6 0 0 1 12 0v11zM12 8.5v8M3 21h18', quran: 'M3.5 6.5c3-1.3 5.8-.9 8.5 1 2.7-1.9 5.5-2.3 8.5-1v10c-3-1.3-5.8-.9-8.5 1-2.7-1.9-5.5-2.3-8.5-1zM12 7.5v10M6 21l6-3.5 6 3.5', sholat: 'M12 3c.5 2.5 5 3.5 5 8H7c0-4.5 4.5-5.5 5-8zM5 21v-8h14v8M10 21v-3.5a2 2 0 0 1 4 0V21M3 21h18' };
    const tabs = [['home', 'Beranda'], ['belajar', 'Belajar'], ['quran', 'Quran'], ['sholat', 'Sholat']];
    const times = [['Subuh', '04:21', 'sudah lewat'], ['Dzuhur', '11:50', 'sudah lewat'], ['Ashar', '15:12', 'berikutnya'], ['Maghrib', '18:04', 'nanti'], ['Isya', '19:17', 'nanti']];
    const y = this.reduce ? 0 : s.y, clamp = (v) => Math.max(0, Math.min(1, v));
    const isLesson = s.tab === 'belajar' && s.bView === 'lesson', isSurah = s.tab === 'quran' && s.qView === 'surah';
    const titles = { profil: 'Profil', home: 'Beranda', belajar: 'Belajar', quran: 'Quran', sholat: 'Sholat', catatan: 'Catatan' };
    const kTarget = [3500000, 3200000, 22000000][s.kType], kPct = Math.min(100, Math.round(s.kurban / kTarget * 100)), khPct = s.juz / 30 * 100;
    const readCount = Object.keys(s.read).filter((k) => s.read[k]).length;
    const tabIdx = Math.max(0, tabs.findIndex((t) => t[0] === s.tab));
    const qT = letters[quizOrder[s.qIdx]], right = s.pick === qT.ar;
    const progress = s.stage === 'learn' ? (s.step + 1) / 7 : s.stage === 'quiz' ? (4 + s.qIdx) / 7 : 1;
    const startLesson = () => { top(); set({ tab: 'belajar', bView: 'lesson', stage: 'learn', step: 0, qIdx: 0, score: 0, firstTry: true, recCount: 0, recorded: false, pick: null, y: 0 }); };
    const tahap = [['Huruf hijaiyah', '29 huruf dan makhrajnya'], ['Harakat', 'Fathah, kasrah, dhammah'], ['Huruf sambung', 'Bentuk awal, tengah, akhir'], ['Tanwin, sukun, tasydid', 'Tanda baca lanjutan'], ['Mad', 'Panjang pendek bacaan'], ['Tajwid dasar', 'Nun mati, mim mati, qalqalah']];
    const dz = [
      { ar: 'سُبْحَانَ ٱللَّهِ', lat: 'Subhanallah', mean: 'Maha Suci Allah', target: 33 },
      { ar: 'ٱلْحَمْدُ لِلَّهِ', lat: 'Alhamdulillah', mean: 'Segala puji bagi Allah', target: 33 },
      { ar: 'ٱللَّهُ أَكْبَرُ', lat: 'Allahu akbar', mean: 'Allah Maha Besar', target: 33 },
      { ar: 'لَا إِلَٰهَ إِلَّا ٱللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ ٱلْمُلْكُ وَلَهُ ٱلْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ', lat: 'Laa ilaaha illallah wahdahu laa syariika lah', mean: 'Tidak ada sesembahan yang berhak disembah selain Allah semata, tiada sekutu bagi-Nya. Milik-Nya kerajaan dan pujian, dan Dia Maha Kuasa atas segala sesuatu.', target: 1 }];
    const curDz = dz[s.dzIdx], dzTotal = s.dzDone ? 100 : s.dzIdx * 33 + s.dzCount;
    const kDiff = Math.abs(((295 - s.heading + 540) % 360) - 180), kOk = kDiff <= 4, kRight = ((295 - s.heading + 360) % 360) < 180;
    const sv = (v) => () => { top(); set({ sView: v, y: 0 }); };
    const fmt = (n) => Math.floor(n / 3600) + ':' + String(Math.floor(n % 3600 / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
    const skyData = [['Subuh', '04:21', ['#3A4358', '#5E6175', '#776D79'], '#EBD9C6', 0.06, 0.8], ['Dzuhur', '11:50', ['#3C5966', '#527280', '#5F7D88'], '#F0E9D2', 0.5, 0], ['Ashar', '15:12', ['#3C5050', '#5D6558', '#72705D'], '#EAD7AE', 0.72, 0.15], ['Maghrib', '18:04', ['#433D4E', '#67575C', '#786360'], '#E8C9AE', 0.96, 0.5], ['Isya', '19:17', ['#1F2833', '#29323E', '#323D4A'], '#DCE2E8', 1.04, 1]];
    const cp = this.reduce ? s.carIdx : s.carPos, c0 = Math.min(3, Math.floor(cp)), cf = cp - c0, A = skyData[c0], B = skyData[c0 + 1];
    const hx = (h) => [1, 3, 5].map((j) => parseInt(h.slice(j, j + 2), 16)), mix = (a, b) => { const x = hx(a), z = hx(b); return '#' + x.map((v, j) => Math.round(v + (z[j] - v) * cf).toString(16).padStart(2, '0')).join(''); }, lerp = (a, b) => a + (b - a) * cf;
    const sunT = lerp(A[4], B[4]);
    const autoDone = { belajar: s.lessonsDone > 2, tilawah: s.ayatToday >= 20, dzikir: s.dzDone };
    const goalData = [['sholat', 'Sholat 5 waktu', '2/5'], ['belajar', 'Belajar 6 menit', s.lessonsDone > 2 ? 'selesai' : 'belum'], ['tilawah', 'Tilawah 20 ayat', Math.min(20, s.ayatToday) + '/20'], ['dzikir', "Dzikir ba'da sholat", (s.dzDone ? 100 : s.dzIdx * 33 + s.dzCount) + '/100'], ['sedekah', 'Sedekah hari ini', '']];
    const isDone = (k) => !!(s.done[k] || autoDone[k]);
    const nDone = goalData.filter((g) => isDone(g[0])).length;
    const navGo = (i) => { const tk = tabs[i][0]; set({ holdIdx: null }); go(tk, tk === 'belajar' ? { bView: 'map' } : tk === 'quran' ? { qView: 'list' } : tk === 'sholat' ? { sView: 'jadwal' } : {})(); };
    this.navGoFn = navGo;
    const vib = (n) => { if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(n); };
    const IC = { target: 'M12 3l2.2 3.8L18.4 6l-.8 4.2L21 12l-3.4 1.8.8 4.2-4.2-.8L12 21l-2.2-3.8-4.2.8.8-4.2L3 12l3.4-1.8L5.6 6l4.2.8z', coin: 'M9 10a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 13v6M17.5 2.5a4 4 0 1 0 3.5 6 3.2 3.2 0 0 1-3.5-6z', box: 'M4 9h16v11H4zM6 9V6h12v3M12 12.5a2 2 0 1 0 1.6 3.2 1.6 1.6 0 0 1-1.6-3.2z', play: 'M8 5v14l11-7z', map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14', book: 'M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM4 18a2 2 0 0 1 2-2h12', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', clock: icons.sholat, compass: 'M5 8l7-4 7 4v9l-7 4-7-4zM5 8l7 4 7-4M12 12v9M5 11.5l7 4 7-4', ring: 'M12 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 17v2.5M10.5 21.5h3M12 3v0M5.5 7.5v0M18.5 7.5v0', plus: 'M12 5v14M5 12h14', check: 'M5 12l5 5 9-10' };
    const holdMap = [['BERANDA', [['Profil', () => set({ tab: 'profil', y: 0 }), IC.target], ['Target hari ini', go('home'), IC.target], ['Catat sedekah', go('catatan', { seg: 1 }), IC.coin], ['Setoran kurban', go('catatan', { seg: 2 }), IC.box]]],
      ['BELAJAR', [['Lanjut pelajaran', startLesson, IC.play], ['Peta tahap', go('belajar', { bView: 'map' }), IC.map]]],
      ['QURAN', [['Lanjut Al-Ikhlas', go('quran', { qView: 'surah' }), IC.book], ['Daftar surah', go('quran', { qView: 'list' }), IC.list]]],
      ['SHOLAT', [['Jadwal sholat', go('sholat', { sView: 'jadwal' }), IC.clock], ['Arah kiblat', go('sholat', { sView: 'kiblat' }), IC.compass], ['Dzikir', go('sholat', { sView: 'tasbih' }), IC.ring], ['Dzikir pagi petang', go('sholat', { sView: 'pp' }), IC.target]]]];
    const hI = s.holdIdx === null ? 0 : s.holdIdx, hC = 20 + (hI + 0.5) * 69, hL = Math.max(16, Math.min(144, hC - 115));
    const tilN = Math.min(20, s.ayatToday), belN = s.lessonsDone > 2 ? 6 : Math.min(6, s.belajarMin);
    const dzOk = !!(s.dzDone || s.done.dzikir), sedOk = !!s.done.sedekah;
    const dayFrac = (s.sholatN / 5 + tilN / 20 + belN / 6 + (dzOk ? 1 : 0) + (sedOk ? 1 : 0)) / 5;
    const todayDone = [s.sholatN >= 5, tilN >= 20, belN >= 6, dzOk, sedOk].filter(Boolean).length;
    const segInfo = () => {
      const base = rowDef.map((r) => ({ label: r[0], color: r[1], value: r[3], done: r[4], act: r[5], pct: ({ Sholat: s.sholatN / 5, Tilawah: tilN / 20, Belajar: belN / 6 })[r[0]] }));
      const extra = [['Dzikir', '#7FA996', dzOk, 'dzikir'], ['Sedekah', '#C4A877', sedOk, 'sedekah']].map((c) => ({ label: c[0], color: c[1], value: c[2] ? 'selesai' : 'belum', done: c[2], pct: c[2] ? 1 : 0, act: () => bump({ done: Object.assign({}, s.done, { [c[3]]: !c[2] }) }, c[2] ? '' : c[0] + ' hari ini tercatat') }));
      return base.concat(extra); };
    const bump = (o, msg) => { vib(8); set(Object.assign({ bumpKey: !s.bumpKey }, o)); if (msg) toast(msg); };
    const sholatNames = ['Subuh', 'Dzuhur', 'Ashar', 'Maghrib', 'Isya'];
    const rowDef = [['Sholat', '#2F6F5A', '#F1F4F2', s.sholatN + '/5 waktu', s.sholatN >= 5, () => { if (s.sholatN < 5) bump({ sholatN: s.sholatN + 1 }, 'Sholat ' + sholatNames[s.sholatN] + ' tercatat'); }],
      ['Tilawah', '#5E8C78', '#F1F4F2', tilN + '/20 ayat', tilN >= 20, () => { if (tilN < 20) bump({ ayatToday: s.ayatToday + 4 }, '+4 ayat tilawah'); }],
      ['Belajar', '#A88B55', '#F1F4F2', belN + '/6 menit', belN >= 6, () => { if (belN < 6) this.seGo('lesson', startLesson); }]];
    return {
      heroY2: (y * 0.25).toFixed(1),
      setCar: (el) => { this.car = el; },
      onCar: (e) => { this.carX = e.currentTarget.scrollLeft; if (this.craf) return; this.craf = requestAnimationFrame(() => { this.craf = null; const p = Math.max(0, Math.min(4, this.carX / 390)); this.setState({ carPos: p, carIdx: Math.round(p) }); }); },
      skyBg: 'linear-gradient(170deg, ' + mix(A[2][0], B[2][0]) + ' 0%, ' + mix(A[2][1], B[2][1]) + ' 60%, ' + mix(A[2][2], B[2][2]) + ' 100%)', sunCol: mix(A[3], B[3]), skyStar: lerp(A[5], B[5]).toFixed(2), sunX: (295 - 70 * Math.cos(Math.PI * sunT)).toFixed(1), sunY2: (225 - 70 * Math.sin(Math.PI * sunT)).toFixed(1),
      skies: skyData.map((k, i) => ({ name: k[0], time: k[1], sx: (295 - 70 * Math.cos(Math.PI * k[4])).toFixed(1), sy: (225 - 70 * Math.sin(Math.PI * k[4])).toFixed(1), txtOp: ((1 - clamp(y / 170)) * (1 - Math.min(1, Math.abs(i - cp)) * 0.9)).toFixed(2), txtY: (-y * 0.35).toFixed(1), star: [0.8, 0, 0.15, 0.5, 1][i], label: i === 2 ? 'Sholat berikutnya · Jakarta' : 'Jakarta · jadwal contoh', chip: i < 2 ? 'sudah lewat' : i === 2 ? 'dalam ' + fmt(s.secs) : 'nanti', scale: i === s.carIdx ? 1 : 0.93 })),
      carDots: skyData.map((k, i) => { const d = Math.min(1, Math.abs(i - cp)); return { w: (6 + 14 * (1 - d)).toFixed(1) + 'px', bg: d < 0.5 ? '#FFFFFF' : 'rgba(255,255,255,.45)' }; }),
      quick: [['Kiblat', go('sholat', { sView: 'kiblat' }), '#EFE6FA', '#6B2FB0', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z'], ['Dzikir', go('sholat', { sView: 'tasbih' }), '#E5EEFB', '#1F55AD', 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'], ['Sedekah', go('catatan', { seg: 1 }), '#E4F1EB', '#0A4536', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v10M14.5 9.5h-4a1.5 1.5 0 0 0 0 3h3a1.5 1.5 0 0 1 0 3h-4'], ['Khatam', go('quran', { qView: 'list' }), '#FBF0DA', '#8A5F12', 'M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM4 18a2 2 0 0 1 2-2h12']].map((q) => ({ label: q[0], go: q[1], bg: q[2], fg: q[3], icon: q[4] })),
      goals: goalData.map((g) => { const d = isDone(g[0]); return { label: g[1], meta: g[2], cls: d ? 'pop' : '', border: d ? '#0E5E4A' : '#C9CCC6', bg: d ? '#0E5E4A' : 'transparent', chk: d ? 1 : 0, fg: d ? '#8E9590' : '#101814', toggle: () => { if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(8); set({ done: Object.assign({}, s.done, { [g[0]]: !s.done[g[0]] }) }); if (!d && nDone === 4) toast('MasyaAllah, target hari ini selesai'); } }; }),
      dayOffset: (163.4 * (1 - nDone / 5)).toFixed(1),
      flipDeg: s.flipped ? '180deg' : '0deg', flip: () => set({ flipped: !s.flipped }),
      ...(() => { const A = [['لَا يُكَلِّفُ ٱللَّهُ نَفْسًا إِلَّا وُسْعَهَا', 'Allah tidak membebani seseorang melainkan sesuai dengan kesanggupannya.', 'Pelan-pelan sesuai kemampuan, yang penting rutin.', 'QS. Al-Baqarah: 286', 'https://quran.com/2/286'], ['فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا', 'Maka sesungguhnya bersama kesulitan ada kemudahan.', 'Saat terasa berat, tetap lanjutkan sedikit demi sedikit.', 'QS. Asy-Syarh: 5', 'https://quran.com/94/5'], ['أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ', 'Ingatlah, hanya dengan mengingat Allah hati menjadi tenteram.', 'Luangkan satu menit untuk dzikir hari ini.', "QS. Ar-Ra'd: 28", 'https://quran.com/13/28']][s.ayIdx];
        return { ayLat: ['La yukallifullahu nafsan illa wus\'aha', 'Fa inna ma\'al-\'usri yusra', 'Ala bidzikrillahi tathma\'innul-qulub'][s.ayIdx], ayAr: A[0], ayId: A[1], ayNote: A[2], ayRef: A[3], ayUrl: A[4], ayNo: s.ayIdx + 1, ayCls: s.bumpKey ? 'tA' : 'tB', ayPlaying: s.ayPlay, ayIdle: !s.ayPlay,
          ayPlay: (e) => { if (e) e.stopPropagation(); flash('ayPlay', 2200); }, ayNext: (e) => { if (e) e.stopPropagation(); vib(5); set({ ayIdx: (s.ayIdx + 1) % 3, flipped: false, bumpKey: !s.bumpKey }); } }; })(),
      isJadwal: s.sView === 'jadwal', isKiblat: s.sView === 'kiblat', isTasbih: s.sView === 'tasbih', isPP: s.sView === 'pp', openPP: sv('pp'),
      openKiblat: sv('kiblat'), openTasbih: sv('tasbih'), backJadwal: sv('jadwal'),
      heading: s.heading, dialRot: -s.heading, dialEase: s.kAnim ? '1.1s cubic-bezier(.3,1.2,.4,1)' : '.12s linear',
      onHeading: (e) => set({ heading: Number(e.target.value), kAnim: false }),
      autoKiblat: () => { set({ heading: 295, kAnim: true }); setTimeout(() => toast('Sudah menghadap kiblat'), 1000); },
      kBg: kOk ? 'radial-gradient(circle at 50% 30%, #4A7E6C, #24443B)' : 'radial-gradient(circle at 50% 30%, #3E4A57, #222A33)', kPointer: kOk ? '#E3CD9A' : '#FFFFFF', kCls: kOk ? 'pop' : '', kFg: kOk ? '#0A4536' : '#101814',
      kStatus: kOk ? 'Kamu sudah menghadap kiblat' : 'Putar ' + kDiff + '° ke ' + (kRight ? 'kanan' : 'kiri'),
      dz: curDz, dzCount: s.dzCount, dzActive: !s.dzDone, dzDone: s.dzDone, dzArSize: s.dzIdx === 3 ? '22px' : '46px',
      dzOffset: (188.5 * (1 - s.dzCount / curDz.target)).toFixed(1), dzMiniOffset: (125.7 * (1 - dzTotal / 100)).toFixed(1),
      dzSub: s.dzDone ? 'Selesai, 100/100' : "Ba'da sholat · " + dzTotal + '/100',
      dzSteps: dz.map((d, i) => ({ bg: s.dzDone || i < s.dzIdx ? '#0E5E4A' : i === s.dzIdx ? '#7FC4A8' : '#DCDDD6' })),
      tapClass: s.dzBump ? 'tA' : 'tB',
      tap: () => { const c = s.dzCount + 1; if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(8); if (c >= curDz.target) { if (s.dzIdx < 3) { set({ dzIdx: s.dzIdx + 1, dzCount: 0, dzBump: !s.dzBump }); toast('Lanjut: ' + dz[s.dzIdx + 1].lat.replace(' wahdahu laa syariika lah', '')); } else set({ dzDone: true, dzCount: c }); } else set({ dzCount: c, dzBump: !s.dzBump }); },
      dzReset: () => set({ dzIdx: 0, dzCount: 0, dzDone: false }),
      mosqueY: (y * 0.15).toFixed(1),
      setScroll: (el) => { this.el = el; },
      onScroll: (e) => { const ct = e.currentTarget, v = ct.scrollTop, dy = v - (this.lastY || 0); this.lastY = v; this.atEnd = v + ct.clientHeight >= ct.scrollHeight - 12; if (Math.abs(dy) > 2) this.dir = dy; if (this.raf) return; this.raf = requestAnimationFrame(() => { this.raf = null; const st = this.state; this.setState({ y: this.lastY, navMin: this.lastY < 60 || this.atEnd ? false : this.dir > 0 ? true : this.dir < 0 ? false : st.navMin }); }); },
      navMax: s.navMin ? '232px' : '310px', navH: s.navMin ? '54px' : '64px',
      toggleFab: () => { if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(8); set({ fab: !s.fab }); }, closeFab: () => set({ fab: false }),
      setRoot: (el) => { this.rootEl = el; }, setLayer: (el) => { this.ml = el; }, rootCls: s.seOn ? 'se' : '',
      heroZoom: 1, heroFade: (1 - clamp(y / 330) * 0.45).toFixed(2), greetOp: (1 - clamp(y / 110)).toFixed(2), greetY: (-y * 0.5).toFixed(1),
      qKiblat: () => this.seGo('kiblat', go('sholat', { sView: 'kiblat' })), qDzikir: () => this.seGo('dzikir', go('sholat', { sView: 'tasbih' })),
      qSedekah: () => this.seGo('sedekah', go('catatan', { seg: 1 })), qKhatam: () => this.seGo('khatam', go('quran', { qView: 'list' })),
      r1: (364.4 * (1 - s.sholatN / 5)).toFixed(1), r2: (276.5 * (1 - tilN / 20)).toFixed(1), r3: (188.5 * (1 - belN / 6)).toFixed(1),
      ringRows: rowDef.map((r) => ({ label: r[0], color: r[1], value: r[3], cls: r[4] ? 'pop' : '', add: r[5], aria: 'Tambah ' + r[0], btnBg: r[4] ? r[1] : r[2], btnFg: r[4] ? '#FFFFFF' : '#3B4640', icon: r[4] ? IC.check : IC.plus })),
      chips: [['Dzikir', dzOk, 'dzikir'], ['Sedekah', sedOk, 'sedekah']].map((c) => ({ label: c[0], cls: c[1] ? 'pop' : '', border: c[1] ? '#0E5E4A' : '#DCDDD6', bg: c[1] ? '#E4F1EB' : '#FFFFFF', fg: c[1] ? '#0A4536' : '#101814', dot: c[1] ? '#0E5E4A' : '#DCDDD6', chk: c[1] ? 1 : 0, toggle: () => bump({ done: Object.assign({}, s.done, { [c[2]]: !c[1] }) }, c[1] ? '' : c[0] + ' hari ini tercatat') })),
      dayRing: (163.4 * (1 - dayFrac)).toFixed(1),
      ...(() => {
        const L = segInfo(), firstOpen = Math.max(0, L.findIndex((r) => !r.done)), sel = s.segSel === null ? firstOpen : s.segSel, f = L[sel], o = {};
        const hints = [s.sholatN < 5 ? 'Berikutnya ' + sholatNames[s.sholatN] + '. Ketuk setelah sholat.' : 'Lima waktu terjaga hari ini.', tilN < 20 ? (20 - tilN) + ' ayat lagi. Satu Al-Ikhlas = 4 ayat.' : 'Target tilawah tercapai.', belN < 6 ? 'Lanjut: Alif, Ba, Ta (6 menit).' : 'Pelajaran hari ini selesai.', dzOk ? 'Dzikir ba\'da sholat selesai.' : '33 tasbih, 33 tahmid, 33 takbir, 1 tahlil.', sedOk ? 'Tercatat. Semoga diterima.' : 'Catatan pribadi, nominal bebas.'];
        const btns = [s.sholatN < 5 ? 'Catat ' + sholatNames[s.sholatN] : 'Selesai', tilN < 20 ? '+4 ayat' : 'Selesai', belN < 6 ? 'Mulai belajar' : 'Selesai', dzOk ? 'Batalkan' : 'Buka penghitung', sedOk ? 'Batalkan' : 'Tandai sudah'];
        const acts = [L[0].act, L[1].act, L[2].act, dzOk ? L[3].act : () => this.seGo('dzikir', go('sholat', { sView: 'tasbih' })), L[4].act];
        const seg = 62 * 2 * Math.PI / 5, gap = 16;
        L.forEach((r, i) => { const on = i === sel; o['sgW' + i] = on ? 17 : 12; o['sgRot' + i] = (-90 + i * 72 + (gap / 2) / (62 * 2 * Math.PI) * 360 * 1.0 + 4).toFixed(1); o['sgHit' + i] = (-90 + i * 72).toFixed(1); o['sgCol' + i] = r.color; o['sgOp' + i] = on ? 1 : 0.55; o['sgDash' + i] = Math.max(0.01, (seg - gap - 2) * r.pct).toFixed(1); o['sgSel' + i] = () => { vib(5); set({ segSel: i }); }; });
        o.sgTrack = (seg - gap - 2).toFixed(1);
        o.selLabel = f.label; o.selCol = f.color; o.selValue = f.value; o.selHint = hints[sel]; o.selBtn = btns[sel]; o.selAct = acts[sel];
        o.selBtnBg = f.done ? '#F1F4F2' : '#2F6F5A'; o.selBtnFg = f.done ? '#3B4640' : '#FFFFFF'; o.selCls = s.segSel === null ? '' : (s.bumpKey ? 'tA' : 'tB');
        o.todaySum = L.filter((r) => r.done).length + ' dari 5 selesai';
        o.todayRows = L.map((r, i) => ({ label: r.label, color: r.color, value: r.value, pct: Math.round(r.pct * 100) + '%', cls: r.done ? 'pop' : '', labelFg: r.done ? '#5B6660' : '#101814', aria: (r.done ? 'Selesai: ' : 'Catat ') + r.label, bd: r.done ? r.color : '#E2E5E0', bg: r.done ? r.color : '#FFFFFF', fg: r.done ? '#FFFFFF' : '#3B4640', icon: r.done ? IC.check : IC.plus, rowBg: i === sel ? '#F4F6F3' : 'transparent', pick: () => set({ segSel: i }), actStop: (e) => { if (e) e.stopPropagation(); set({ segSel: i }); r.act(); } }));
        return o; })(),
      dayCls: s.bumpKey ? 'tA' : 'tB', dayPct: Math.round(dayFrac * 100) + '%', dayMsg: dayFrac >= 1 ? 'MasyaAllah, semua target tercapai' : todayDone + ' dari 5 selesai · ketuk + untuk mencatat',
      navDown: (e) => this.navDown(e), navMove: (e) => this.navMove(e), navUp: (e) => this.navUp(e), navCancel: () => this.navCancel(),
      navScale: s.navPress ? 1.04 : 1,
      closeHold: () => set({ holdIdx: null }), stopProp: (e) => { e.stopPropagation(); }, holdDim: s.holdIdx === null ? 0 : 1, holdEvents: s.holdIdx === null ? 'none' : 'auto', holdSc: s.holdIdx === null ? 0.6 : 1,
      holdLeft: hL + 'px', holdOrigin: (hC - hL).toFixed(0) + 'px 110%', holdTitle: holdMap[hI][0],
      holdItems: holdMap[hI][1].map((h) => ({ label: h[0], icon: h[2], go: () => { set({ holdIdx: null }); h[1](); } })),
      fabDim: s.fab ? 1 : 0, fabEvents: s.fab ? 'auto' : 'none', fabRot: s.fab ? '135deg' : '0deg', fabBg: s.fab ? '#101814' : 'rgba(255,255,255,.64)', fabFg: s.fab ? '#FFFFFF' : '#0E5E4A',
      fabItems: [['Catat sedekah', go('catatan', { seg: 1 }), '#2F6F5A', IC.coin], ['Setoran kurban', go('catatan', { seg: 2 }), '#A88B55', IC.box], ['Dzikir', go('sholat', { sView: 'tasbih' }), '#5E8C78', IC.ring], ['Arah kiblat', go('sholat', { sView: 'kiblat' }), '#4A5A66', IC.compass]].map((f, i) => ({ label: f[0], go: f[1], bg: f[2], icon: f[3], op: s.fab ? 1 : 0, ty: s.fab ? '0px' : '18px', sc: s.fab ? 1 : 0.7, delay: s.fab ? ((3 - i) * 45) + 'ms' : '0ms' })),
      isHome: s.tab === 'home', isMap: s.tab === 'belajar' && s.bView === 'map', isLesson: isLesson, isQuranList: s.tab === 'quran' && s.qView === 'list', isSurah: isSurah, isSholat: s.tab === 'sholat', isCatatan: s.tab === 'catatan', isProfil: s.tab === 'profil',
      titleOpacity: (1 - clamp(y / 70)).toFixed(2), titleScale: (1 - clamp(y / 70) * 0.08).toFixed(3),
      heroY: (y * 0.35).toFixed(1), heroScale: (1 + clamp(y / 400) * 0.12).toFixed(3), sunY: (y * 0.6).toFixed(1),
      hdrOpacity: isLesson ? 0 : clamp((y - (isSurah ? 140 : s.tab === 'home' ? 190 : 40)) / 70).toFixed(2), hdrY: isLesson ? -60 : (clamp((y - (isSurah ? 140 : s.tab === 'home' ? 190 : 40)) / 70) * 12 - 12).toFixed(1),
      hdrTitle: isSurah ? 'Al-Ikhlas · ' + readCount + '/4 ayat' : s.tab === 'home' ? 'Ashar 15:12 · dalam ' + fmt(s.secs) : titles[s.tab],
      showNav: !isLesson,
      bubbleLeft: 'calc(4px + ' + tabIdx + ' * (100% - 8px) / 4)',
      nav: tabs.map((t, ti) => ({ label: t[1], icon: icons[t[0]], go: (e) => { if (e && e.detail !== 0) return; navGo(ti); }, ...(() => { const on = s.scrubIdx !== null ? s.scrubIdx === ti : s.tab === t[0], mn = s.navMin; return { flex: on ? (mn ? '1' : '1.9') : '1', op: 1, bg: on ? 'rgba(14,94,74,.14)' : 'transparent', color: on ? '#0E5E4A' : '#4A5550', iconClass: on ? (s.navBump ? 'bA' : 'bB') : '', fill: on ? 'currentColor' : 'none', labelW: on && !mn ? '80px' : '0px', labelOp: on && !mn ? 1 : 0, dot: t[0] === 'belajar' && !on && s.lessonsDone < 3 ? 1 : 0 }; })() })),
      streak: s.streak, tahap1: s.tahap1, sholatN: s.sholatN,
      dayDots: times.map((t, i) => ({ name: t[0], bg: i < 2 ? '#FFFFFF' : i === 2 ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.3)' })),
      week: ['S', 'S', 'R', 'K', 'J', 'S', 'M'].map((d, i) => { const done = i < Math.min(7, s.streak), today = i === Math.min(6, s.streak); return { d: d, bg: done ? '#E3CD9A' : 'rgba(255,255,255,.14)', ring: today ? '0 0 0 2px rgba(227,205,154,.7)' : 'none', cls: today ? 'pulseDot' : '' }; }),
      streakDeg: s.streakFlip ? '180deg' : '0deg', flipStreak: () => { vib(6); set({ streakFlip: !s.streakFlip }); },
      lessonDots: [['ا', 0], ['ب', 1], ['ت', 2]].map((l) => ({ ar: l[0], bg: l[1] === 0 ? '#2F6F5A' : '#F1F4F2', fg: l[1] === 0 ? '#FFFFFF' : '#5B6660' })),
      lessonRing: (157.1 * (1 - s.tahap1 / 100)).toFixed(1),
      juzShort: s.juz.toFixed(1).replace('.', ','),
      juzCells: Array.from({ length: 30 }, (_, i) => ({ bg: i < Math.floor(s.juz) ? '#2F6F5A' : i === Math.floor(s.juz) ? '#9DBFAF' : '#EEF0EC' })),
      sedCls: s.bumpKey ? 'tA' : 'tB',
      sedBars: [['M1', 50000], ['M2', 20000], ['M3', 30000], ['M4', Math.max(0, s.sedekah - 100000)]].map((b, i, a) => { const mx = Math.max.apply(null, a.map((x) => x[1]).concat([50000])); return { l: b[0], h: Math.max(4, Math.round(b[1] / mx * 34)) + 'px', bg: i === 3 ? '#C4A877' : '#E8E1CF' }; }),
      sedQuick: [10000, 20000, 50000].map((n) => ({ label: '+' + (n / 1000) + 'rb', add: () => { vib(8); set({ bumpKey: !s.bumpKey }); addLog('Sedekah umum', n, 'sedekah', 3); } })),
      openLesson: () => this.seGo('lesson', startLesson), goKhatam: go('quran', { qView: 'list' }), goSedekah: go('catatan', { seg: 1 }), goQuran: go('quran', { qView: 'list' }),
      goSurah: go('quran', { qView: 'surah' }),
      khatamPct: khPct.toFixed(0) + '%', khatamOffset: (163.4 * (1 - khPct / 100)).toFixed(1), juzText: s.juz.toFixed(1).replace('.', ',') + ' juz', ayatToday: s.ayatToday,
      kurbanPct: kPct + '%', sedekahText: rp(s.sedekah), kurbanText: rp(s.kurban), ringOffset: (163.4 * (1 - kPct / 100)).toFixed(1),
      journeyPct: Math.round(s.tahap1 / 6) + '%', journeyOff: (226.2 * (1 - s.tahap1 / 600)).toFixed(1),
      ...(() => { const D = [['S', 4], ['S', 6], ['R', 0], ['K', 8], ['J', 5], ['S', 6], ['M', s.lessonsDone > 2 ? 6 : 2]], mx = 8, full = ['Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu', 'Minggu'];
        return { bDays: D.map((d, i) => ({ d: d[0], aria: full[i] + ' ' + d[1] + ' menit', h: Math.max(6, Math.round(d[1] / mx * 52)) + 'px', bg: i === s.bDay ? '#E3CD9A' : i === 6 ? 'rgba(227,205,154,.55)' : 'rgba(255,255,255,.18)', fg: i === s.bDay ? '#E3CD9A' : '#CFE0D8', pick: () => { vib(4); set({ bDay: i, bumpKey: !s.bumpKey }); } })), bDayText: full[s.bDay] + ': ' + (D[s.bDay][1] ? D[s.bDay][1] + ' menit' : 'libur, tidak apa'), bDayCls: s.bumpKey ? 'tA' : 'tB' }; })(),
      lessonsDone: s.lessonsDone, accuracy: s.lessonsDone > 2 ? '93%' : '90%', minutes: s.lessonsDone > 2 ? 18 : 12,
      tahapList: tahap.map((t, i) => { const p = i === 0 ? s.tahap1 : 0, open = i === 0; return { lineOp: i === 5 ? 0 : 1, nodeCls: open ? 'pulseNode' : '', nodeBg: open ? '#2F6F5A' : '#EEF0EC', nodeFg: open ? '#FFFFFF' : '#8E9590', nodeSh: open ? '0 8px 18px rgba(47,111,90,.3)' : 'none', lockD: open ? 'none' : 'block', noD: open ? 'block' : 'none', barD: open ? 'block' : 'none', pctW: p + '%', se: open ? 'lesson' : '', no: i + 1, name: t[0], sub: t[1], offset: (163.4 * (1 - p / 100)).toFixed(1), opacity: open ? 1 : 0.55, indent: '0px', tag: open ? 'Lanjut' : 'Terkunci', tagBg: open ? '#2F6F5A' : '#EDEDE8', tagFg: open ? '#FFFFFF' : '#5B6660', open: open ? () => this.seGo('lesson', startLesson) : () => toast('Selesaikan tahap sebelumnya dulu') }; }),
      closeLesson: () => { top(); set({ bView: 'map', y: 0, recording: false }); },
      lessonPct: (progress * 100).toFixed(0) + '%',
      isLearn: s.stage === 'learn', isQuiz: s.stage === 'quiz', isResult: s.stage === 'result',
      stepNo: s.step + 1, letter: letters[s.step],
      playing: s.playing, notPlaying: !s.playing, play: () => flash('playing', 1500),
      recording: s.recording, recordLabel: s.recording ? 'Berhenti merekam' : 'Rekam suaramu',
      recordDot: s.recording ? '24px' : '30px', recordRadius: s.recording ? '6px' : '50%',
      record: () => set(s.recording ? { recording: false, recorded: true, recCount: s.recCount + 1 } : { recording: true, recorded: false }),
      replay: () => { if (s.recorded) flash('playing', 1500); },
      replayBg: s.recorded ? '#E4F1EB' : '#EDEDE8', replayFg: s.recorded ? '#0E5E4A' : '#8E9590',
      recordHint: s.recording ? 'Merekam… ketuk lagi untuk berhenti' : s.recorded ? 'Tersimpan di HP. Putar dan bandingkan dengan contoh.' : 'Dengar contoh, lalu tirukan dan rekam suaramu',
      nextLabel: s.step < 2 ? 'Huruf berikutnya' : 'Lanjut ke kuis',
      next: () => set(s.step < 2 ? { step: s.step + 1, recorded: false, recording: false, playing: false } : { stage: 'quiz', qIdx: 0, pick: null, firstTry: true, recording: false }),
      qNo: s.qIdx + 1, qTarget: qT.name,
      quiz: qOpts[s.qIdx].map((li) => { const l = letters[li], picked = s.pick === l.ar, ok = l.ar === qT.ar; return { ar: l.ar, name: l.name, pick: () => { if (right) return; set({ pick: l.ar, score: s.score + (ok && s.firstTry ? 1 : 0), firstTry: ok ? s.firstTry : false }); }, border: picked ? (ok ? '#0E5E4A' : '#D93A2B') : '#FFFFFF', bg: picked ? (ok ? '#E4F1EB' : '#FCEAE8') : '#FFFFFF' }; }),
      quizRight: right,
      quizMsg: s.pick === null ? 'Pilih salah satu' : right ? 'Benar, itu huruf ' + qT.name : 'Belum tepat, coba lagi ya',
      quizBg: s.pick === null ? '#EDEDE8' : right ? '#E4F1EB' : '#FCEAE8', quizColor: s.pick === null ? '#5B6660' : right ? '#0A4536' : '#A62B1F',
      nextQLabel: s.qIdx < 2 ? 'Soal berikutnya' : 'Lihat hasil',
      nextQ: () => { if (s.qIdx < 2) set({ qIdx: s.qIdx + 1, pick: null, firstTry: true }); else { set({ stage: 'result', streak: s.streak + 1, lessonsDone: s.lessonsDone + 1, tahap1: 30 }); setTimeout(() => this.setState({ tahap1: 45 }), 350); } },
      scoreText: s.score + '/3', scoreOffset: (163.4 * (1 - s.score / 3)).toFixed(1), recCount: s.recCount,
      juzStrip: Array.from({ length: 30 }, (_, i) => ({ h: i < Math.floor(s.juz) ? '18px' : i === Math.floor(s.juz) ? '12px' : '8px', bg: i < Math.floor(s.juz) ? '#E3CD9A' : i === Math.floor(s.juz) ? 'rgba(227,205,154,.6)' : 'rgba(255,255,255,.16)' })),
      nextAyat: Math.min(4, readCount + 1), goSurah2: () => this.seGo('surah', () => { top(); set({ qView: 'surah', y: 0 }); }),
      qSegX: 'calc(' + s.qSeg + ' * 100%)', qSegs: ['Surah', 'Juz', 'Tersimpan'].map((l, i) => ({ label: l, fg: i === s.qSeg ? '#101814' : '#5B6660', go: () => { vib(4); set({ qSeg: i }); } })),
      qRows: (() => { const soon = () => toast('Di prototype baru Al-Ikhlas yang bisa dibuka');
        const mk = (no, name, sub, ar, pct, open, se) => ({ no: no, name: name, sub: sub, ar: ar, pct: pct + '%', open: open, se: se || '', badgeBg: pct >= 100 ? '#2F6F5A' : '#F4F6F3', badgeBd: pct >= 100 ? '#2F6F5A' : '#C9D6CF', badgeFg: pct >= 100 ? '#FFFFFF' : '#2F6F5A' });
        const ikhlas = () => this.seGo('surah', () => { top(); set({ qView: 'surah', y: 0 }); });
        if (s.qSeg === 1) return [[1, 'Juz 1', 'Al-Fatihah 1 – Al-Baqarah 141', 100], [2, 'Juz 2', 'Al-Baqarah 142 – 252', 100], [3, 'Juz 3', "Al-Baqarah 253 – Ali 'Imran 92", 100], [4, 'Juz 4', "Ali 'Imran 93 – An-Nisa 23", 100], [5, 'Juz 5', 'An-Nisa 24 – 147', 20], [30, "Juz 30 ('Amma)", "An-Naba' 1 – An-Nas 6", 35]].map((j) => mk(j[0], j[1], j[2], '', j[3], soon));
        if (s.qSeg === 2) return [['2', 'Ayat Kursi', 'Al-Baqarah 255', 'البقرة', 100], ['2', 'Penutup Al-Baqarah', 'Al-Baqarah 285 – 286', 'البقرة', 100], ['18', 'Awal Al-Kahfi', 'Al-Kahfi 1 – 10', 'الكهف', 40]].map((b) => mk(b[0], b[1], b[2], b[3], b[4], soon));
        return [['1', 'Al-Fatihah', 'Makkiyah · 7 ayat', 'الفاتحة', 100], ['112', 'Al-Ikhlas', 'Makkiyah · 4 ayat · lanjutkan', 'الإخلاص', readCount * 25], ['113', 'Al-Falaq', 'Makkiyah · 5 ayat', 'الفلق', 0], ['114', 'An-Nas', 'Makkiyah · 6 ayat', 'الناس', 0]].map((r) => mk(r[0], r[1], r[2], r[3], r[4], r[1] === 'Al-Ikhlas' ? ikhlas : soon, r[1] === 'Al-Ikhlas' ? 'surah' : '')); })(),
      surahs: [['1', 'Al-Fatihah', '7 ayat · selesai dibaca', 'الفاتحة'], ['112', 'Al-Ikhlas', '4 ayat · lanjutkan', 'الإخلاص'], ['113', 'Al-Falaq', '5 ayat', 'الفلق'], ['114', 'An-Nas', '6 ayat', 'الناس']].map((r) => ({ se: r[1] === 'Al-Ikhlas' ? 'surah' : '', no: r[0], name: r[1], sub: r[2], ar: r[3], open: r[1] === 'Al-Ikhlas' ? () => this.seGo('surah', () => { top(); set({ qView: 'surah', y: 0 }); }) : () => toast('Di prototype baru Al-Ikhlas yang bisa dibuka') })),
      readPct: (readCount / 4 * 100) + '%', readText: readCount + ' dari 4 ayat ditandai dibaca',
      tajwidOn: s.tajwidOn, trOn: s.trOn,
      toggleTajwid: () => set({ tajwidOn: !s.tajwidOn }), toggleTr: () => set({ trOn: !s.trOn }),
      tajwidBg: s.tajwidOn ? '#0E5E4A' : '#EDEDE8', tajwidFg: s.tajwidOn ? '#FFFFFF' : '#3B4640', trBg: s.trOn ? '#0E5E4A' : '#EDEDE8', trFg: s.trOn ? '#FFFFFF' : '#3B4640',
      playAll: () => set({ playAyat: 'all' }),
      legend: ['qalqalah', 'tafkhim', 'syamsiyah', 'izharSyafawi', 'idgham', 'izharHalqi', 'madShilah'].map((k) => ({ name: R[k].name, color: R[k].color, open: () => set({ sheet: 'rule', rule: k, word: '', seen: Object.assign({}, s.seen, { [k]: 1 }) }) })),
      ayat: ayatData.map((a, i) => { const rd = !!s.read[i], op = !!s.tafsir[i]; return {
        id: a.id, lat: a.lat, tafsir: a.tf, bg: s.playAyat === i ? '#EEF7F2' : '#FFFFFF',
        badge: rd ? '#0E5E4A' : '#F3F3EF', badgeFg: rd ? '#FFFFFF' : '#3B4640', badgeText: rd ? '✓' : String(i + 1), markLabel: 'Tandai ayat ' + (i + 1),
        mark: () => { set({ read: Object.assign({}, s.read, { [i]: !rd }), ayatToday: s.ayatToday + (rd ? -1 : 1) }); },
        play: () => set({ playAyat: i }),
        toggleTafsir: () => set({ tafsir: Object.assign({}, s.tafsir, { [i]: !op }) }), tafsirLabel: op ? 'Tutup tafsir' : 'Tafsir ringkas', tafsirMax: op ? '320px' : '0px',
        words: a.w.map((w) => { const r = w.r && s.tajwidOn ? R[w.r] : null; return { t: w.t, color: r ? r.color : '#101814', line: r ? r.color + '55' : 'transparent', open: () => { if (w.r) set({ sheet: 'rule', rule: w.r, word: w.t, seen: Object.assign({}, s.seen, { [w.r]: 1 }) }); } }; }) }; }),
      finishRead: () => { const add = 4 - readCount; set({ read: { 0: true, 1: true, 2: true, 3: true }, ayatToday: s.ayatToday + add, juz: s.juz + 0.1, sheet: 'result' }); },
      readCount: readCount, tajwidSeen: Object.keys(s.seen).length,
      showPlayer: isSurah && s.playAyat !== null, playerText: s.playAyat === 'all' ? 'semua ayat' : 'ayat ' + ((s.playAyat || 0) + 1), stopAyat: () => set({ playAyat: null }),
      sheetRule: s.sheet === 'rule', sheetResult: s.sheet === 'result', sheetCoffee: s.sheet === 'coffee', rule: R[s.rule || 'qalqalah'], sheetWord: s.word,
      sheetY: s.sheet ? '0%' : '115%', dimOpacity: s.sheet ? 1 : 0, dimEvents: s.sheet ? 'auto' : 'none', closeSheet: () => set({ sheet: null }),
      ...(() => { const PI = { Subuh: 'M3 18h18M7 18a5 5 0 0 1 10 0M12 7v3M5.6 11.6l1.6 1.6M18.4 11.6l-1.6 1.6', Dzuhur: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5', Ashar: 'M15 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM3 20h18M15 3v2M8.5 6.5L10 8M21 12h-1', Maghrib: 'M3 17h18M7 17a5 5 0 0 1 10 0M6 21h12M12 8v3M5 12l1.4 1.4M19 12l-1.4 1.4', Isya: 'M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5zM17 3l.6 1.4L19 5l-1.4.6L17 7l-.6-1.4L15 5l1.4-.6z' };
        const frac = [0.02, 0.49, 0.70, 0.88, 0.96], nowF = 0.63, P = (f) => [161 - 145 * Math.cos(Math.PI * f), 100 - 82 * Math.sin(Math.PI * f)];
        const o = {}; frac.forEach((f, i) => { const p = P(f), done = i < s.sholatN, next = i === s.sholatN; o['pd' + i + 'x'] = p[0].toFixed(1); o['pd' + i + 'y'] = p[1].toFixed(1); o['pd' + i + 'ty'] = (p[1] - 13).toFixed(1); o['pd' + i + 'r'] = next ? 7 : 5; o['pd' + i + 'c'] = done ? '#E3CD9A' : next ? '#FFFFFF' : 'rgba(255,255,255,.35)'; });
        const np = P(nowF), st = P(0); o.nowX = np[0].toFixed(1); o.nowY = np[1].toFixed(1); o.arcDone = 'M' + st[0].toFixed(1) + ' ' + st[1].toFixed(1) + 'A145 82 0 0 1 ' + o.nowX + ' ' + o.nowY; o.countdown = fmt(s.secs);
        const pastWeek = [5, 4, 5, 3, 5, 4], wkData = pastWeek.map((n) => [0, 1, 2, 3, 4].map((k) => k < n)).concat([[0, 1, 2, 3, 4].map((k) => k < s.sholatN)]);
        o.weekDone = pastWeek.reduce((a, b) => a + b, 0) + s.sholatN;
        const dn = ['S', 'S', 'R', 'K', 'J', 'S', 'M'], pn = ['Subuh', 'Dzuhur', 'Ashar', 'Maghrib', 'Isya'], full = ['Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu', 'Hari ini'];
        const g = [{ t: '', h: '16px', bg: 'transparent', bd: '0', jc: 'flex-start', cur: 'default', pick: () => {} }].concat(dn.map((d, k) => ({ t: d, h: '16px', bg: 'transparent', bd: '0', jc: 'center', cur: 'pointer', pick: () => set({ wkDay: k, bumpKey: !s.bumpKey }) })));
        pn.forEach((p, r) => { g.push({ t: p, h: '20px', bg: 'transparent', bd: '0', jc: 'flex-start', cur: 'default', pick: () => {} }); dn.forEach((d, k) => { const ok = wkData[k][r], today = k === 6, future = today && r >= s.sholatN; g.push({ t: '', h: '20px', bg: ok ? (k === s.wkDay ? '#2F6F5A' : '#7FA996') : future ? '#FFFFFF' : '#EEF0EC', bd: future ? '1.5px dashed #D3DDD7' : k === s.wkDay ? '0' : '0', jc: 'center', cur: 'pointer', pick: () => set({ wkDay: k, bumpKey: !s.bumpKey }) }); }); });
        o.wkGrid = g; o.wkText = full[s.wkDay] + ': ' + wkData[s.wkDay].filter(Boolean).length + '/5 tepat waktu'; o.wkCls = s.bumpKey ? 'tA' : 'tB';
        o.prayers = times.map((tt, i) => { const on = s.on[tt[0]], done = i < s.sholatN, next = i === s.sholatN; return { name: tt[0], time: tt[1], note: done ? 'Sudah sholat · alhamdulillah' : next ? 'Berikutnya · dalam ' + fmt(s.secs) : 'Nanti', noteFg: next ? '#2F6F5A' : '#5B6660', icon: PI[tt[0]], icBg: next ? '#2F6F5A' : done ? '#E6EDE8' : '#F3F3EF', icFg: next ? '#FFFFFF' : done ? '#2F6F5A' : '#8E9590', rowBg: next ? '#F4F6F3' : 'transparent', aria: 'Pengingat ' + tt[0] + (on ? ' aktif' : ' mati'), bellFg: on ? '#2F6F5A' : '#B9C4BE', bellFill: on ? 'currentColor' : 'none', bellIcon: on ? 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0' : 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0M4 4l16 16', toggle: () => { vib(5); set({ on: Object.assign({}, s.on, { [tt[0]]: !on }) }); toast('Pengingat ' + tt[0] + (on ? ' dimatikan' : ' dinyalakan')); },
          checkAria: done ? tt[0] + ' sudah' : 'Tandai ' + tt[0] + ' sudah', chkBd: done ? '#2F6F5A' : '#D3DDD7', chkBg: done ? '#2F6F5A' : '#FFFFFF', chkOp: done ? 1 : 0, chkCls: done ? 'pop' : '', check: () => { vib(8); if (next) { set({ sholatN: s.sholatN + 1, bumpKey: !s.bumpKey }); toast(tt[0] + ' tercatat, semoga diterima'); } else if (!done) toast('Sholat ' + pn[s.sholatN] + ' dulu ya'); } }; });
        return o; })(),
      ...(() => { const pg = s.ppMode === 'pagi';
        const D = [
          { title: 'Ayat Kursi', lat: 'Allahu la ilaha illa huwal-hayyul-qayyum, la ta\'khudzuhu sinatuw wa la naum', ar: 'ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ ۚ لَا تَأْخُذُهُۥ سِنَةٌ وَلَا نَوْمٌ', id: 'Allah, tidak ada sesembahan yang berhak disembah selain Dia, Yang Maha Hidup lagi terus-menerus mengurus makhluk-Nya; tidak mengantuk dan tidak tidur. (Baca sampai akhir ayat 255.)', n: 1, c: [['QS. Al-Baqarah 255', 'https://quran.com/2/255']], g: 'HR. An-Nasa\'i, Al-Hakim · shahih' },
          { title: 'Al-Ikhlas, Al-Falaq, An-Nas', lat: 'Qul huwallahu ahad · Qul a\'udzu birabbil-falaq · Qul a\'udzu birabbin-nas', ar: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ · قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ · قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ', id: 'Baca ketiga surat lengkap, masing-masing 3 kali. "Cukup bagimu dari segala sesuatu."', n: 3, c: [['Abu Dawud 5082', 'https://sunnah.com/abudawud:5082'], ['Tirmidzi 3575', 'https://sunnah.com/tirmidhi:3575']], g: 'Hasan' },
          { title: pg ? 'Ashbahna' : 'Amsaina', lat: (pg ? 'Ashbahna wa ashbahal-mulku lillah, wal-hamdu lillah, la ilaha illallahu wahdahu la syarika lah' : 'Amsaina wa amsal-mulku lillah, wal-hamdu lillah, la ilaha illallahu wahdahu la syarika lah'), ar: pg ? 'أَصْبَحْنَا وَأَصْبَحَ ٱلْمُلْكُ لِلَّهِ، وَٱلْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا ٱللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ' : 'أَمْسَيْنَا وَأَمْسَى ٱلْمُلْكُ لِلَّهِ، وَٱلْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا ٱللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ', id: (pg ? 'Kami memasuki waktu pagi' : 'Kami memasuki waktu petang') + ' dan kerajaan hanya milik Allah, segala puji bagi Allah. Tidak ada sesembahan yang berhak disembah selain Allah semata, tiada sekutu bagi-Nya. (Lanjutan lengkap di buku.)', n: 1, c: [['Muslim 2723', 'https://sunnah.com/muslim:2723']], g: 'Shahih' },
          { title: 'Sayyidul istighfar', lat: 'Allahumma anta rabbi la ilaha illa anta, khalaqtani wa ana \'abduka, wa ana \'ala \'ahdika wa wa\'dika mastatha\'tu, a\'udzu bika min syarri ma shana\'tu, abu\'u laka bini\'matika \'alayya, wa abu\'u bidzanbi faghfir li, fa innahu la yaghfirudz-dzunuba illa anta', ar: 'ٱللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا ٱسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَٱغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ ٱلذُّنُوبَ إِلَّا أَنْتَ', id: 'Ya Allah, Engkau Rabbku, tidak ada sesembahan yang berhak disembah selain Engkau. Engkau menciptakanku dan aku hamba-Mu. Aku di atas perjanjian dan janji-Mu semampuku. Aku berlindung kepada-Mu dari keburukan perbuatanku. Aku mengakui nikmat-Mu kepadaku dan mengakui dosaku, maka ampunilah aku. Tidak ada yang mengampuni dosa selain Engkau.', n: 1, c: [['Bukhari 6306', 'https://sunnah.com/bukhari:6306']], g: 'Shahih' },
          { title: 'Bismillahilladzi', lat: 'Bismillahilladzi la yadhurru ma\'asmihi syai\'un fil-ardhi wa la fis-sama\', wa huwas-sami\'ul-\'alim', ar: 'بِسْمِ ٱللَّهِ ٱلَّذِي لَا يَضُرُّ مَعَ ٱسْمِهِ شَيْءٌ فِي ٱلْأَرْضِ وَلَا فِي ٱلسَّمَاءِ وَهُوَ ٱلسَّمِيعُ ٱلْعَلِيمُ', id: 'Dengan nama Allah yang bersama nama-Nya tidak ada sesuatu pun di bumi dan di langit yang dapat membahayakan, dan Dia Maha Mendengar lagi Maha Mengetahui.', n: 3, c: [['Abu Dawud 5088', 'https://sunnah.com/abudawud:5088'], ['Tirmidzi 3388', 'https://sunnah.com/tirmidhi:3388']], g: 'Hasan shahih' },
          { title: 'Tasbih dan tahmid', lat: 'Subhanallahi wa bihamdih', ar: 'سُبْحَانَ ٱللَّهِ وَبِحَمْدِهِ', id: 'Maha Suci Allah dan segala puji bagi-Nya. Dibaca 100 kali.', n: 100, c: [['Muslim 2692', 'https://sunnah.com/muslim:2692']], g: 'Shahih' }];
        const i = s.ppIdx, d = D[i], doneN = D.filter((x, k) => s.ppDone[k]).length;
        const advance = () => { const nx = D.findIndex((x, k) => k > i && !s.ppDone[k]); return nx === -1 ? i : nx; };
        return { ppSub: doneN + ' dari 6 selesai · ' + (pg ? 'setelah Subuh' : 'setelah Ashar'), ppTileSub: (pg ? 'Pagi' : 'Petang') + ' · ' + doneN + '/6 selesai', ppSegX: pg ? '0%' : '100%',
          ppPagi: () => set({ ppMode: 'pagi', ppIdx: 0, ppCount: 0, ppDone: {} }), ppPetang: () => set({ ppMode: 'petang', ppIdx: 0, ppCount: 0, ppDone: {} }),
          ppSteps: D.map((x, k) => ({ bg: s.ppDone[k] ? '#2F6F5A' : k === i ? '#9DBFAF' : '#DCDDD6', go: () => set({ ppIdx: k, ppCount: 0 }) })),
          ppLat: d.lat, ppNo: (i + 1) + '/6', ppTitle: d.title.toUpperCase(), ppTimes: d.n + 'x', ppAr: d.ar, ppId: d.id, ppSize: d.ar.length > 120 ? '20px' : d.ar.length > 60 ? '25px' : '32px', ppCls: s.bumpKey ? 'tA' : 'tB', ppGrade: d.g,
          ppC1: d.c[0][0], ppU1: d.c[0][1], ppD1: 'inline-flex', ppC2: d.c[1] ? d.c[1][0] : '', ppU2: d.c[1] ? d.c[1][1] : '#', ppD2: d.c[1] ? 'inline-flex' : 'none',
          ppCount: s.ppDone[i] ? d.n : s.ppCount, ppRing: (263.9 * (1 - (s.ppDone[i] ? 1 : s.ppCount / d.n))).toFixed(1), ppTapCls: s.dzBump ? 'tA' : 'tB',
          ppHint: s.ppDone[i] ? 'Selesai. Ketuk Lewati untuk lanjut.' : d.n === 1 ? 'Baca sekali, lalu ketuk.' : 'Ketuk setiap selesai membaca. ' + (d.n - s.ppCount) + ' lagi.',
          ppTap: () => { if (s.ppDone[i]) return; vib(8); const c = s.ppCount + 1; if (c >= d.n) { const nd = Object.assign({}, s.ppDone, { [i]: true }), all = Object.keys(nd).length === 6; set({ ppDone: nd, ppCount: 0, dzBump: !s.dzBump, bumpKey: !s.bumpKey, ppIdx: all ? i : (D.findIndex((x, k) => k > i && !nd[k]) === -1 ? i : D.findIndex((x, k) => k > i && !nd[k])) }); toast(all ? 'MasyaAllah, dzikir ' + s.ppMode + ' selesai' : d.title + ' selesai'); } else set({ ppCount: c, dzBump: !s.dzBump }); },
          ppPrev: () => set({ ppIdx: Math.max(0, i - 1), ppCount: 0, bumpKey: !s.bumpKey }), ppNext: () => set({ ppIdx: Math.min(5, i + 1), ppCount: 0, bumpKey: !s.bumpKey }),
          ppList: D.map((x, k) => ({ title: x.title, meta: x.n + 'x · ' + x.c.map((c) => c[0]).join(', '), mark: s.ppDone[k] ? '✓' : String(k + 1), dot: s.ppDone[k] ? '#2F6F5A' : 'transparent', bd: s.ppDone[k] ? '#2F6F5A' : k === i ? '#2F6F5A' : '#D3DDD7', bg: k === i ? '#F4F6F3' : 'transparent', go: () => { set({ ppIdx: k, ppCount: 0 }); top(); } })) }; })(),
      ...(() => { const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], base = Date.UTC(2026, 11, 17), DAY = 86400000;
        const fmtD = (ms) => { const d = new Date(ms); return d.getUTCDate() + ' ' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };
        const nDays = s.tDays.filter(Boolean).length, weekly = s.tMin * nDays, remain = 6 * 120 - s.tahap1 * 1.2;
        const days = weekly ? Math.ceil(remain / weekly * 7) : 9999, fin = base + days * DAY, ram = Date.UTC(2027, 1, 8), end = Date.UTC(2027, 4, 31);
        const span = end - base, before = fin <= ram;
        const dn = ['S', 'S', 'R', 'K', 'J', 'S', 'M'], full = ['Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu', 'Minggu'];
        return { tMin: s.tMin, tDaysN: nDays, onTMin: (e) => set({ tMin: Number(e.target.value), bumpKey: !s.bumpKey }),
          tDayList: dn.map((d, k) => ({ d: d, aria: full[k] + (s.tDays[k] ? ' aktif' : ' libur'), bd: s.tDays[k] ? '#2F6F5A' : '#E2E5E0', bg: s.tDays[k] ? '#2F6F5A' : '#FFFFFF', fg: s.tDays[k] ? '#FFFFFF' : '#5B6660', toggle: () => { vib(4); const a = s.tDays.slice(); a[k] = a[k] ? 0 : 1; set({ tDays: a, bumpKey: !s.bumpKey }); } })),
          tbDate: weekly ? fmtD(fin) : 'pilih minimal 1 hari', tbFill: Math.min(100, Math.max(3, (fin - base) / span * 100)).toFixed(1) + '%', tbRam: ((ram - base) / span * 100).toFixed(1) + '%',
          tbBadge: !weekly ? 'Belum diatur' : before ? 'Sebelum Ramadhan' : 'Setelah Ramadhan', tbBadgeBg: before && weekly ? '#E6EDE8' : '#F4EEE2', tbBadgeFg: before && weekly ? '#2F6F5A' : '#8A6A2E', tbCls: s.bumpKey ? 'tA' : 'tB',
          tbNote: !weekly ? '' : before ? weekly + ' menit/pekan. Tahap 6 selesai sebelum Ramadhan, insya Allah.' : 'Mau selesai sebelum Ramadhan? Coba ' + Math.ceil(remain / ((ram - base) / DAY / 7) / Math.max(1, nDays) / 5) * 5 + ' menit/hari.',
          tbSave: () => { vib(8); toast('Target tersimpan · pengingat ' + nDays + ' hari/pekan'); } }; })(),
      ...(() => { const rem = Math.max(0, kTarget - s.kurban), months = 5, need = Math.ceil(rem / months / 50000) * 50000, mNeeded = s.kMonthly ? Math.ceil(rem / s.kMonthly) : 99;
        const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], finM = (11 + mNeeded) % 12, finY = 2026 + Math.floor((11 + mNeeded) / 12), ok = mNeeded <= months;
        return { kWeeks: 21, kTargetText: rp(kTarget), kRemainText: rp(rem), jarY: (40 + 92 * (1 - kPct / 100)).toFixed(1), kCls2: s.coinKey ? 'tA' : 'tB', coinCls: s.coinKey ? 'coinA' : 'coinB',
          kTypes: [['Kambing', 'Rp3,5 jt'], ['Patungan sapi', '1/7 · Rp3,2 jt'], ['Sapi', 'Rp22 jt']].map((k, i) => ({ name: k[0], price: k[1], bd: i === s.kType ? '#A88B55' : '#EEE8DA', bg: i === s.kType ? '#FAF7EF' : '#FFFFFF', pick: () => { vib(5); set({ kType: i }); } })),
          kMiles: [25, 50, 75].map((m) => ({ l: m + '%', bg: kPct >= m ? '#FFFFFF' : '#E2D8C2' })),
          kMonthly: s.kMonthly, kMonthlyText: rp(s.kMonthly), onKMonthly: (e) => set({ kMonthly: Number(e.target.value) }),
          kPlan: rem === 0 ? 'Alhamdulillah, target tercapai' : ok ? 'Tercapai ± ' + MON[finM] + ' ' + finY + ', sebelum Idul Adha' : 'Belum cukup. Butuh ' + rp(need) + '/bulan agar tercapai', kPlanFg: rem === 0 || ok ? '#2F6F5A' : '#A8642E', kPlanCls: ok ? '' : '',
          kQuick: [100000, 250000, 500000].map((n) => ({ label: '+' + (n >= 1000000 ? n / 1000000 + 'jt' : n / 1000 + 'rb'), add: () => { vib(10); set({ coinKey: !s.coinKey }); addLog('Setoran kurban', n, 'kurban'); } })) }; })(),
      ...(() => { const CAT = [['Masjid', 'M12 3c.5 2.5 5 3.5 5 8H7c0-4.5 4.5-5.5 5-8zM5 21v-8h14v8M10 21v-3.5a2 2 0 0 1 4 0V21', '#2F6F5A', '#E6EDE8'], ['Anak yatim', 'M4 11l8-6 8 6v9H4zM12 13.5a2 2 0 1 0 1.6 3.2 1.6 1.6 0 0 1-1.6-3.2z', '#A88B55', '#F2EDE2'], ['Keluarga', 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-5h4v5', '#5E8C78', '#ECF1EE'], ['Umum', 'M9 10a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 13v6M17.5 2.5a4 4 0 1 0 3.5 6 3.2 3.2 0 0 1-3.5-6z', '#8A6A2E', '#F4EEE2'], ['Kurban', 'M4 9h16v11H4zM6 9V6h12v3M12 12.5a2 2 0 1 0 1.6 3.2 1.6 1.6 0 0 1-1.6-3.2z', '#A88B55', '#F2EDE2']];
        const mask = (txt) => s.sedHide ? 'Rp •••••' : txt, pct = Math.min(100, Math.round(s.sedekah / s.sedTarget * 100));
        const amtByDay = { 3: 'Rp20.000 · Umum', 6: 'Rp30.000 · Keluarga', 10: 'Rp20.000 · Umum', 13: 'Rp30.000 · Anak yatim', 15: 'Rp50.000 · Masjid', 17: 'Hari ini' };
        const cal = ['S', 'S', 'R', 'K', 'J', 'S', 'M'].map((d) => ({ t: d, bg: 'transparent', fg: '#CFE0D8', bd: '0', op: 1, aria: d, pick: () => {} })).concat([{ t: '', bg: 'transparent', fg: '#FFFFFF', bd: '0', op: 0, aria: '', pick: () => {} }]);
        for (let dd = 1; dd <= 31; dd++) { const has = !!s.sedDays[dd], fut = dd > 17, sel = dd === s.sedDay; cal.push({ t: String(dd), aria: dd + ' Desember' + (has ? ', ada sedekah' : ''), bg: has ? (sel ? '#E3CD9A' : 'rgba(227,205,154,.45)') : sel ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.07)', fg: has && sel ? '#24443B' : '#FFFFFF', bd: dd === 17 ? '1.5px solid #E3CD9A' : '0', op: fut ? 0.35 : 1, pick: () => { if (!fut) { vib(4); set({ sedDay: dd, bumpKey: !s.bumpKey }); } } }); }
        const presets = [10000, 20000, 50000, 100000];
        return { sedRing: (245 * (1 - pct / 100)).toFixed(1), sedPct: pct + '%', sedShow: mask(rp(s.sedekah)), sedEye: s.sedHide ? 'M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.5 6.6C3.8 8.3 2 12 2 12s3.5 7 10 7c1.7 0 3.2-.4 4.5-1' : 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', sedHideAria: s.sedHide ? 'Tampilkan nominal' : 'Sembunyikan nominal', sedHideT: () => set({ sedHide: !s.sedHide }),
          sedTargetText: rp(s.sedTarget), sedTMinus: () => set({ sedTarget: Math.max(50000, s.sedTarget - 50000) }), sedTPlus: () => set({ sedTarget: s.sedTarget + 50000 }),
          sedCal: cal, sedDayText: s.sedDays[s.sedDay] ? s.sedDay + ' Des: ' + (amtByDay[s.sedDay] || 'tercatat') : s.sedDay + ' Des: belum ada catatan', sedDayCls: s.bumpKey ? 'tA' : 'tB',
          sedCats: CAT.slice(0, 4).map((c, i) => ({ label: c[0], icon: c[1], ic: c[2], bd: i === s.sedCat ? c[2] : '#EEF0EC', bg: i === s.sedCat ? c[3] : '#FFFFFF', pick: () => { vib(4); set({ sedCat: i }); } })),
          sedAmtText: rp(s.sedAmt), sedAmtCls: s.bumpKey ? 'tA' : 'tB', sedCatName: CAT[s.sedCat][0],
          sedMinus: () => set({ sedAmt: Math.max(5000, s.sedAmt - 5000), bumpKey: !s.bumpKey }), sedPlus: () => set({ sedAmt: s.sedAmt + 5000, bumpKey: !s.bumpKey }),
          sedPresets: presets.map((n) => ({ label: n / 1000 + 'rb', bd: n === s.sedAmt ? '#2F6F5A' : '#E2E5E0', bg: n === s.sedAmt ? '#E6EDE8' : '#FFFFFF', fg: n === s.sedAmt ? '#2F6F5A' : '#3B4640', pick: () => set({ sedAmt: n, bumpKey: !s.bumpKey }) })),
          sedSave: () => { vib(10); set({ bumpKey: !s.bumpKey, sedDay: 17 }); addLog('Sedekah ' + CAT[s.sedCat][0].toLowerCase(), s.sedAmt, 'sedekah', s.sedCat); },
          logRows: s.logs.map((l) => { const c = CAT[l.cat === undefined ? 3 : l.cat]; return { what: l.what, when: l.when || '', amt: mask(l.amt), icon: c[1], ic: c[2], bg: c[3] }; }) }; })(),
      ...(() => { const B = [['7 hari istiqamah', 'M12 3l2.2 3.8L18.4 6l-.8 4.2L21 12l-3.4 1.8.8 4.2-4.2-.8L12 21l-2.2-3.8-4.2.8.8-4.2L3 12l3.4-1.8L5.6 6l4.2.8z', s.streak >= 7], ['Khatam juz 1', 'M3.5 6.5c3-1.3 5.8-.9 8.5 1 2.7-1.9 5.5-2.3 8.5-1v10c-3-1.3-5.8-.9-8.5 1-2.7-1.9-5.5-2.3-8.5-1zM12 7.5v10', true], ['Tahap 1 selesai', 'M6 21V10a6 6 0 0 1 12 0v11zM12 8.5v8', s.tahap1 >= 100], ['Dzikir 100', 'M12 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 17v3', !!s.dzDone], ['Pagi petang', 'M3 18h18M7 18a5 5 0 0 1 10 0M12 7v3', Object.keys(s.ppDone).length === 6], ['Sedekah rutin', 'M9 10a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 13v6', Object.keys(s.sedDays).length >= 5], ['Sholat 5 waktu', 'M12 3c.5 2.5 5 3.5 5 8H7c0-4.5 4.5-5.5 5-8zM5 21v-8h14v8', s.sholatN >= 5]];
        const got = B.filter((b) => b[2]).length, sw = (on, k) => ({ [k + 'Track']: on ? '#2F6F5A' : '#DCDDD6', [k + 'Knob']: on ? '22px' : '2px' });
        const cof = [[1, 'Rp15.000'], [2, 'Rp25.000'], [3, 'Rp50.000']], ci = s.cofIdx === undefined ? 1 : s.cofIdx;
        return Object.assign({ openProfil: () => { vib(5); top(); set({ tab: 'profil', y: 0, navMin: false }); }, goHome: go('home'),
          badges: B.map((b) => ({ name: b[0], icon: b[1], op: b[2] ? 1 : 0.45, fill: b[2] ? '#E6EDE8' : '#F3F3EF', stroke: b[2] ? '#2F6F5A' : '#D3DDD7', ic: b[2] ? '#2F6F5A' : '#8E9590', pick: () => { vib(5); set({ bumpKey: !s.bumpKey }); toast(b[2] ? 'Lencana: ' + b[0] : 'Belum terbuka: ' + b[0]); } })),
          badgeText: got + ' dari ' + B.length + ' terbuka', badgeCls: s.bumpKey ? 'tA' : 'tB',
          mushafX: s.mushaf ? '100%' : '0%', mushafId: () => set({ mushaf: 0 }), mushafMd: () => set({ mushaf: 1 }),
          arSize: s.arSize, arSizePx: s.arSize + 'px', onArSize: (e) => set({ arSize: Number(e.target.value) }),
          darkT: () => { set({ darkOn: !s.darkOn }); toast(s.darkOn ? 'Mode terang' : 'Mode gelap belum ada di prototype'); }, notifT: () => { set({ notifOn: !s.notifOn }); toast(s.notifOn ? 'Notifikasi dimatikan' : 'Notifikasi dinyalakan'); },
          soonToast: () => toast('Belum ada di prototype'), logoutToast: () => toast('Di aplikasi asli: keluar dari akun Google'),
          openCoffee: () => { vib(6); set({ sheet: 'coffee' }); },
          coffeeOpts: cof.map((c, i) => ({ cups: c[0] + ' kopi', price: c[1], bd: i === ci ? '#2F6F5A' : '#EEF0EC', bg: i === ci ? '#E6EDE8' : '#FFFFFF', pick: () => set({ cofIdx: i }) })), coffeePrice: cof[ci][1],
          coffeeGo: () => { set({ sheet: null }); toast('Jazakallahu khairan! Di aplikasi asli diarahkan ke halaman dukungan'); } }, sw(s.darkOn, 'dark'), sw(s.notifOn, 'notif')); })(),
      latinOn: s.latinOn, latD: s.latinOn ? 'block' : 'none', bismLat: 'Bismillahir-rahmanir-rahim', latBg: s.latinOn ? '#0E5E4A' : '#EDEDE8', latFg: s.latinOn ? '#FFFFFF' : '#3B4640', latTrack: s.latinOn ? '#2F6F5A' : '#DCDDD6', latKnob: s.latinOn ? '22px' : '2px', latinT: () => { vib(5); set({ latinOn: !s.latinOn }); toast(s.latinOn ? 'Latin disembunyikan' : 'Latin ditampilkan'); },
      ...(() => { const RW = [['qs', 'Qabliyah Subuh', 2], ['qd', 'Qabliyah Dzuhur', 4], ['bd', "Ba'diyah Dzuhur", 2], ['bm', "Ba'diyah Maghrib", 2], ['bi', "Ba'diyah Isya", 2]];
        const n = RW.reduce((a, r) => a + (s.sun[r[0]] ? r[2] : 0), 0), tg = (k, label) => () => { vib(8); const on = !s.sun[k]; set({ sun: Object.assign({}, s.sun, { [k]: on }), bumpKey: !s.bumpKey }); if (on) toast(label + ' tercatat'); };
        const OT = [['dh', 'Dhuha', 'Setelah matahari naik, sebelum Dzuhur · min. 2 rakaat', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 6.5L19 5', '#F2EDE2', '#A88B55'], ['wt', 'Qiyamul lail & witir', 'Setelah Isya sampai sebelum Subuh', 'M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5zM17 3l.6 1.4L19 5l-1.4.6L17 7l-.6-1.4L15 5l1.4-.6z', '#E6EBEF', '#4A5A66']];
        const INFO = [['Rawatib', 'Siapa yang sholat 12 rakaat sunnah dalam sehari semalam, Allah bangunkan untuknya rumah di surga. Rinciannya: 2 sebelum Subuh, 4 sebelum Dzuhur, 2 sesudahnya, 2 sesudah Maghrib, 2 sesudah Isya.', [['HR. Muslim 728', 'https://sunnah.com/muslim:728'], ['HR. Tirmidzi 415', 'https://sunnah.com/tirmidhi:415']]], ['Dhuha', 'Setiap persendian wajib bersedekah setiap pagi, dan dua rakaat dhuha sudah mencukupi semua itu.', [['HR. Muslim 720', 'https://sunnah.com/muslim:720']]], ['Witir', 'Jadikanlah akhir sholat malam kalian witir. Sholat paling utama setelah sholat wajib adalah sholat malam.', [['HR. Bukhari 998', 'https://sunnah.com/bukhari:998'], ['HR. Muslim 1163', 'https://sunnah.com/muslim:1163']]]];
        const inf = INFO[s.sunTab];
        return { rwN: n, rwRing: (169.6 * (1 - n / 12)).toFixed(1), rwCls: s.bumpKey ? 'tA' : 'tB',
          rawatib: RW.map((r) => { const on = !!s.sun[r[0]]; return { name: r[1], rk: r[2], aria: r[1] + (on ? ' sudah' : ' belum'), bd: on ? '#A88B55' : '#EEF0EC', bg: on ? '#FAF7EF' : '#FFFFFF', dot: on ? '#A88B55' : '#FFFFFF', chk: on ? 1 : 0, cls: on ? 'pop' : '', toggle: tg(r[0], r[1]) }; }),
          sunOther: OT.map((o) => { const on = !!s.sun[o[0]]; return { name: o[1], meta: o[2], icon: o[3], icBg: o[4], icFg: o[5], aria: o[1] + (on ? ' sudah' : ' belum'), bd: on ? o[5] : '#D3DDD7', bg: on ? o[5] : '#FFFFFF', chk: on ? 1 : 0, cls: on ? 'pop' : '', toggle: tg(o[0], o[1]) }; }),
          sunTabs: INFO.map((x, i) => ({ label: 'Keutamaan ' + x[0].toLowerCase(), bg: i === s.sunTab ? '#2F6F5A' : '#F1F4F2', fg: i === s.sunTab ? '#FFFFFF' : '#3B4640', pick: () => set({ sunTab: i, bumpKey: !s.bumpKey }) })),
          sunText: inf[1], sunCls: s.bumpKey ? 'tA' : 'tB', sunC1: inf[2][0][0], sunU1: inf[2][0][1], sunD1: 'inline-flex', sunC2: inf[2][1] ? inf[2][1][0] : '', sunU2: inf[2][1] ? inf[2][1][1] : '#', sunD2: inf[2][1] ? 'inline-flex' : 'none' }; })(),
      isSeg1: s.seg === 1, isSeg2: s.seg === 2, segLeft: s.seg === 1 ? '3px' : '50%',
      segSedekah: () => set({ seg: 1 }), segKurban: () => set({ seg: 2 }),
      add10: () => addLog('Sedekah', 10000, 'sedekah'), add20: () => addLog('Sedekah', 20000, 'sedekah'), add50: () => addLog('Sedekah', 50000, 'sedekah'),
      setor: () => addLog('Setoran kurban', 100000, 'kurban'), logs: s.logs,
      toast: s.toast, toastY: s.toastOn ? '0px' : '-90px'
    };
  }
}
