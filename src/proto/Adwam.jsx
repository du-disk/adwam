// @ts-nocheck
// The approved prototype's screen logic, kept as close to the original as possible,
// with its sample data replaced by the user's real data (props.d) and real actions.
import { TAHAP } from '../content/seed/curriculum'
import { DEMO } from '../lib/supabase'
import { fetchWeather, wxKind, wxLabel } from '../lib/weather'
import { DOA_HUJAN } from '../content/hujan'
import { db, save, softDelete, uid, today } from '../lib/db'
import { bumpActivity } from '../lib/hooks'
import { completeLesson, nextLesson, tahapUnlocked } from '../lib/learn'
import { WAJIB, PRAYER_LABEL, hhmm, qiblaDirection } from '../lib/prayer'
import { BASMALAH, fetchSurah, peekSurah, savedSurahs, savedKemenag, downloadQuran, fetchTafsir, fetchKemenagText, TAFSIR_SOURCE, fetchSurahNames, ayahAudio, QARI, globalAyah, juzOf, JUZ_START } from '../lib/quran'
import { SURAH, TOTAL_AYAT } from '../lib/surahs'
import { findSurahs, parseRef, searchAyat } from '../lib/search'
import { parseTajweed } from '../lib/tajweed'
import { ANIMALS, rupiahShort } from '../lib/habits'
import { nextIdulAdha, nextRamadhan, toHijri, HIJRI_MONTHS } from '../lib/hijri'
import { playAudio, stopAudio, speakArabic, hasArabicVoice } from '../lib/recorder'
import { enablePush, syncReminderPrefs } from '../lib/push'
import { CITIES } from '../screens/LocationPicker'
import { SOUNDS, soundById } from '../content/sounds'
import { isNative, platform } from '../lib/native'
import { Browser } from '@capacitor/browser'
import { dayInfo, mainKind, monthGrid, ramadhanSpan, dayKey, fromKey, addDays, fastsInLast, FAST_LABEL, FORBID_LABEL, FAST_COLOR } from '../lib/puasa'
import { FADHILAH, FORBID, JUMAT, SAHUR, SEGERA, QADHA, DOA_BERBUKA, PUASA_REVIEW_NOTE } from '../content/puasa'
import { useSettings } from '../state/settings'
import { DCLogic, parse } from './dc'
import TPL from './template.html?raw'

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const MONTH = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const DAYN = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu']
const KAABA = [21.4225, 39.8262]
const TIL_TARGET = 20
/** tajwid tags for letters that are simply not pronounced: coloured, but not underlined */
const SILENT = new Set(['h', 's', 'l'])
const setS = (p) => useSettings.getState().set(p)
const hijriOfYear = (d) => toHijri(d).year

// Vertical shift that puts a glyph's visible ink (letter + harakat) in the middle of its line box.
const glyphShiftCache = new Map()
const glyphShift = (text, px) => {
  if (typeof document === 'undefined' || !text) return '0px'
  const ready = !document.fonts || document.fonts.status === 'loaded', key = text + '|' + px
  if (ready && glyphShiftCache.has(key)) return glyphShiftCache.get(key)
  try {
    const c = glyphShift.c || (glyphShift.c = document.createElement('canvas').getContext('2d'))
    c.font = px + "px 'Amiri', serif"; c.direction = 'rtl'
    const m = c.measureText(text)
    const v = (((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) - (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent)) / 2).toFixed(1) + 'px'
    if (ready) glyphShiftCache.set(key, v)
    return v
  } catch { return '0px' }
}

const dayMs = 86400000
const isoDay = (d) => today(d)
const atNoon = (s) => new Date(s + 'T12:00:00')
const shortSrc = (l) => l.replace(/^HR\.\s*(Al-)?/, '').replace(/\s*no\.\s*/, ' ').replace(/\s*\(.*\)$/, '')
const srcList = (item, short) => (item ? item.sources.filter((x) => x.url).map((x) => ({ url: x.url, label: x.label.replace(/\s*no\.\s*/, ' '), short: shortSrc(x.label), grade: x.grade || '' })) : [])
/** font size so a letter, a letter with harakat, or a short word fits its box */
// Shrink the home greeting so "Assalamu'alaikum, <name>" never runs under the profile button.
let measureCtx = null;
const greetSize = (text) => {
  const max = 24, min = 18, room = 286;
  try {
    measureCtx = measureCtx || document.createElement('canvas').getContext('2d');
    measureCtx.font = "800 " + max + "px -apple-system, BlinkMacSystemFont, 'SF Pro Text', Inter, system-ui, sans-serif";
    const w = measureCtx.measureText(text).width * 0.98;
    return Math.max(min, Math.min(max, Math.floor(max * room / w))) + 'px';
  } catch { return (text.length > 22 ? 21 : max) + 'px'; }
};
// Short app tips shown while a surah downloads (tap to cycle).
const LOAD_TIPS = [
  { text: 'Pilih mode baca: Belajar, Mushaf, Hafalan, atau Terjemah.', icon: 'M4 6h16M4 12h16M4 18h10' },
  { text: 'Ketuk kata berwarna untuk melihat hukum tajwidnya.', icon: 'M4 20l4-1 11-11-3-3L5 16l-1 4zM14 6l3 3' },
  { text: 'Ketuk nomor ayat untuk menandai ayat yang sudah dibaca.', icon: 'M20 6L9 17l-5-5' },
  { text: 'Tekan tombol putar untuk mendengar contoh bacaan per ayat.', icon: 'M8 5v14l11-7z' },
  { text: 'Ketuk Tafsir di bawah ayat untuk memahami maknanya.', icon: 'M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13' },
];
// Arabic letter names, so the device voice says "ba'" for a bare ب instead of nothing.
const LETTER_NAME = { 'ا': 'أَلِف', 'ب': 'بَاء', 'ت': 'تَاء', 'ث': 'ثَاء', 'ج': 'جِيم', 'ح': 'حَاء', 'خ': 'خَاء', 'د': 'دَال', 'ذ': 'ذَال', 'ر': 'رَاء', 'ز': 'زَاي', 'س': 'سِين', 'ش': 'شِين', 'ص': 'صَاد', 'ض': 'ضَاد', 'ط': 'طَاء', 'ظ': 'ظَاء', 'ع': 'عَيْن', 'غ': 'غَيْن', 'ف': 'فَاء', 'ق': 'قَاف', 'ك': 'كَاف', 'ل': 'لَام', 'م': 'مِيم', 'ن': 'نُون', 'و': 'وَاو', 'ه': 'هَاء', 'ء': 'هَمْزَة', 'ي': 'يَاء', 'لا': 'لَام أَلِف' };
const vibrate = (n) => { if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(n); };
const glyphSize = (ar, big, small) => { const base = (ar || '').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\s]/g, '').length, marks = (ar || '').length - base; const f = base <= 1 ? (marks ? 0.78 : 1) : base === 2 ? 0.7 : base === 3 ? 0.62 : 0.5; return Math.max(small, Math.round(big * f)) + 'px'; };
const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

export default class Adwam extends DCLogic {
  constructor(p) {
    super(p);
    const d = p.d, now = d.now, nextIdx = Math.max(0, WAJIB.indexOf(d.next.key)), mondayIdx = (now.getDay() + 6) % 7;
    this.state = { tab: 'home', bView: 'map', qView: 'list', stage: 'learn', step: 0, qIdx: 0, firstTry: true, score: 0, recCount: 0, playing: false, recording: false, recorded: false, pick: null,
      y: 0, sheet: null, rule: null, word: '', tafsir: {}, seen: {}, playAyat: null,
      navBump: false, navMin: false, fab: false, carIdx: nextIdx, carPos: nextIdx, rainMore: false, refUrl: null, refLabel: '', refLoaded: false, wx: null, wxDemo: -1, wxFail: false, flipped: false,
      sunTab: 0, badgeSel: null, tEdit: false, sedTEdit: false, sedCat: 0, sedAmt: 20000, sedDay: now.getDate(), ppMode: now.getHours() < 15 ? 'pagi' : 'petang', ppIdx: 0, ppCount: 0, ppDone: {}, wkDay: mondayIdx, qSeg: 0, ayIdx: 0, ayPlay: false, bDay: mondayIdx, streakFlip: false, segSel: null, holdIdx: null, scrubIdx: null, navPress: false, bumpKey: false, seOn: false,
      sView: 'jadwal', heading: 0, hCont: 0, kAnim: false, compass: false, kNoComp: false, kGot: false, kAsk: false, dzIdx: 0, dzCount: 0, dzBump: false, dzDone: false,
      seg: 1, toast: '', toastOn: false, coinKey: false, cofIdx: 1,
      lessonId: null, quizSet: [], t0: 0, lessonTime: '0:00', surahN: 1, surahData: null, names: null, locBusy: false };
    this.reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  componentDidMount() {
    this.onOnline = () => { if (this.state.qView === 'surah' && this.state.surahErr && this.state.tab === 'quran') { this.toastMsg && this.toastMsg('Internet kembali, membuka surat…'); this.openSurah(this.state.surahN); } };
    if (typeof window !== 'undefined') window.addEventListener('online', this.onOnline);
    this.refreshOffline();
    if (typeof document !== 'undefined' && document.fonts) document.fonts.ready.then(() => { if (!this.dead) this.forceUpdate(); });
    this.ct = setTimeout(() => { if (this.car) this.car.scrollLeft = this.state.carIdx * 390; }, 80);
    fetchSurahNames().then((names) => this.setState({ names })).catch(() => {});
    // In-app history: every view change is a history entry (with its scroll position), so the
    // phone's back gesture and the on-screen back buttons both return to the previous screen.
    this.hIdx = 0;
    this.onPop = (e) => {
      const st = e.state, v = st && st.adwam; if (!v) return;
      if (this.mr && this.mr.state === 'recording') this.mr.stop();
      stopAudio(); this.stopCompass();
      this.hIdx = st.i || 0; this.fromPop = true; this.popTop = st.top || 0;
      this.setState(Object.assign({ y: this.popTop, sheet: null, fab: false, holdIdx: null, playAyat: null, recording: false, playing: false, compass: false, mSel: null }, v));
      if (v.qView === 'surah' && (!this.state.surahData || this.state.surahData.number !== v.surahN)) this.openSurah(v.surahN);
    };
    window.addEventListener('popstate', this.onPop);
    // Every hadith/Quran reference opens inside the app: a native sheet in the app, a drawer on the web.
    this.onDocClick = (e) => {
      const a = e.target && e.target.closest ? e.target.closest('a[href]') : null; if (!a) return;
      const h = a.getAttribute('href') || ''; if (!/^https:\/\/(www\.)?(sunnah\.com|quran\.com)\//.test(h)) return;
      e.preventDefault(); const own = Array.from(a.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim(), gr = a.querySelector('span'); this.openRef(h, (a.getAttribute('aria-label') || own || a.textContent || '').trim() + (gr && own ? ' · ' + gr.textContent.trim() : ''));
    };
    document.addEventListener('click', this.onDocClick, true);
    history.replaceState({ adwam: this.viewKey(this.state), i: 0, top: 0 }, '');
    // Android widgets open a screen through com.adwam.app://buka/... (see lib/widget.ts)
    this.onOpen = (e) => this.openRoute(e.detail);
    window.addEventListener('adwam:open', this.onOpen);
    if (window.__adwamOpen) this.openRoute(window.__adwamOpen);
  }
  openRoute(r) {
    window.__adwamOpen = null; if (!r) return;
    stopAudio();
    if (this.el) this.el.scrollTop = 0;
    const base = { y: 0, sheet: null, fab: false, pick: null, playAyat: null, recording: false, navMin: false };
    const ib = (v, x) => this.setState(Object.assign(base, { tab: 'sholat', sView: v }, x || {}));
    if (r.to === 'quran' && r.s) this.openSurah(r.s, r.a);
    else if (r.to === 'quran') this.setState(Object.assign(base, { tab: 'quran', qView: 'list' }));
    else if (r.to === 'ibadah') ib('jadwal');
    else if (r.to === 'tasbih') ib('tasbih');
    else if (r.to === 'pp') ib('pp', { ppMode: r.m === 'petang' ? 'petang' : 'pagi', ppIdx: 0, ppCount: 0, ppDone: {} });
    else if (r.to === 'puasa') ib('puasa', { fmOff: 0 });
    else if (r.to === 'belajar') this.setState(Object.assign(base, { tab: 'belajar', bView: 'map' }));
    else if (r.to === 'profil') this.setState(Object.assign(base, { tab: 'profil' }));
    else this.setState(Object.assign(base, { tab: 'home' }));
  }
  componentDidUpdate(pp, ps) {
    const inK = (x) => x.tab === 'sholat' && x.sView === 'kiblat';
    if (inK(this.state) && !inK(ps)) this.startCompass(true);
    else if (!inK(this.state) && inK(ps) && this.state.compass) { this.stopCompass(); this.setState({ compass: false }); }
    if (ps.pg !== this.state.pg && this.state.qView === 'surah' && this.state.surahData && this.pageFirst) { const a = this.pageFirst[this.state.pg || 0]; if (a) this.saveReadPos(a); }
    const a = JSON.stringify(this.viewKey(ps)), b = JSON.stringify(this.viewKey(this.state));
    if (a === b) return;
    if (this.fromPop) {
      this.fromPop = false; const t = this.popTop || 0;
      requestAnimationFrame(() => { if (this.el) this.el.scrollTop = t; });
      return;
    }
    history.replaceState(Object.assign({}, history.state, { top: ps.y || 0 }), '');
    this.hIdx += 1;
    history.pushState({ adwam: this.viewKey(this.state), i: this.hIdx, top: 0 }, '');
  }
  /** Back to the previous screen; if the app was opened directly here, go to the fallback. */
  back(fallback) {
    stopAudio();
    if (this.hIdx > 0) history.back(); else fallback();
  }
  componentWillUnmount() { this.dead = true; cancelAnimationFrame(this.craf); cancelAnimationFrame(this.curlRaf); clearTimeout(this.ct); clearTimeout(this.seT); clearTimeout(this.holdT); window.removeEventListener('popstate', this.onPop); window.removeEventListener('adwam:open', this.onOpen); window.removeEventListener('online', this.onOnline); document.removeEventListener('click', this.onDocClick, true); this.stopCompass(); stopAudio(); }
  viewKey(s) { return { tab: s.tab, bView: s.bView, qView: s.qView, sView: s.sView, seg: s.seg, surahN: s.surahN }; }
  seGo(key, action, dstKey) {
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
      const dst = root.querySelector('[data-se="' + (dstKey || key) + '"]');
      let b = { x: 0, y: 0, w: 390, h: root.offsetHeight || 844 }, rb = '0px', gB = null;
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

  // ---- real actions -------------------------------------------------------
  toastMsg(t) { this.setState({ toast: t, toastOn: true }); clearTimeout(this.tt); this.tt = setTimeout(() => this.setState({ toastOn: false }), 1800); }
  async setPrayer(key, on) { const date = this.props.d.date; await save(db.prayer_log, { id: date + ':' + key, date, key, done: on }); }
  async setManual(k, v) { const key = 'manual:' + this.props.d.date, cur = (await db.meta.get(key))?.value || {}; await db.meta.put({ key, value: Object.assign({}, cur, { [k]: v }) }); }
  async addSedekah(amount, catIdx) { const cat = ['masjid', 'yatim', 'keluarga', 'umum'][catIdx === undefined ? 3 : catIdx]; await save(db.sedekah, { id: uid(), date: today(), amount, category: cat, note: '' }); }
  async addKurban(amount) {
    const d = this.props.d;
    if (!d.plan) await this.saveKurbanType(0);
    await save(db.kurban_deposit, { id: uid(), date: today(), amount, note: '' });
  }
  async saveKurbanType(i) {
    const animal = ['kambing', 'sapi-1-7', 'sapi'][i], eid = nextIdulAdha(this.props.d.now);
    await save(db.kurban_plan, { id: 'plan', animal, target: ANIMALS[animal].price, eid_date: isoDay(eid) });
  }
  async toggleRead(n, on) {
    if (on) { if (await db.read_ayah.get(n)) return; await db.read_ayah.put({ number: n, date: today() }); await bumpActivity((a) => ({ ayat: a.ayat + 1 })); }
    else { if (!(await db.read_ayah.get(n))) return; await db.read_ayah.delete(n); await bumpActivity((a) => ({ ayat: Math.max(0, a.ayat - 1) })); }
  }
  openSurah(n, ayah) {
    if (this.el) this.el.scrollTop = 0;
    const mem = peekSurah(n), have = !!mem || (this.state.surahData && this.state.surahData.number === n);
    stopAudio();
    this.setState({ tab: 'quran', qView: 'surah', surahN: n, y: 0, tafsir: {}, playAyat: null, surahErr: false, surahSlow: false, surahOffline: [], pg: 0, pgDir: 0, mSel: null, peek: {}, hfShow: false, flashAy: ayah && ayah > 1 ? ayah : null, surahData: mem || (have ? this.state.surahData : null) });
    clearTimeout(this.slowT); clearInterval(this.tipT);
    if (have) this.loadTafsir(n);
    if (!have) {
      // Only show the loader when it is not instant (cached surahs open at once).
      this.slowT = setTimeout(() => { if (this.state.surahN === n && !this.state.surahData) this.setState({ surahSlow: true }); }, 160);
      this.tipT = setInterval(() => { if (this.state.surahData || this.state.surahErr) { clearInterval(this.tipT); return; } this.setState({ tipIdx: (this.state.tipIdx || 0) + 1 }); }, 3200);
    }
    this.loadKemText(n);
    fetchSurah(n).then((data) => { clearTimeout(this.slowT); clearInterval(this.tipT); if (this.state.surahN === n) { const pages = []; data.ayahs.forEach((a) => { if (pages[pages.length - 1] !== a.page) pages.push(a.page); }); const ta = ayah ? data.ayahs[Math.min(ayah, data.ayahs.length) - 1] : null; this.refreshOffline(); this.setState({ surahData: data, surahSlow: false, pg: ta ? Math.max(0, pages.indexOf(ta.page)) : 0 }); this.loadTafsir(n); const nx = n < 114 ? n + 1 : 0; if (nx) setTimeout(() => fetchSurah(nx).catch(() => {}), 1500); } if (ayah && ayah > 1) setTimeout(() => { const el = this.rootEl && this.rootEl.querySelector('[data-ayah="' + ayah + '"]'); if (el && this.el) this.el.scrollTop = el.offsetTop - 120; }, 120); })
      .catch(() => { clearTimeout(this.slowT); clearInterval(this.tipT); if (this.state.surahN === n) { this.setState({ surahErr: true, surahSlow: false, surahOnline: typeof navigator === 'undefined' || navigator.onLine !== false }); savedSurahs().then((l) => { if (this.state.surahN === n) this.setState({ surahOffline: l.filter((x) => x !== n).sort((a, b) => a - b) }); }).catch(() => {}); } });
  }
  refreshOffline() {
    Promise.all([savedSurahs(), savedKemenag()]).then(([a, k]) => {
      const ks = new Set(k), full = a.filter((x) => ks.has(x));
      this.setState({ offSaved: full.length, offSet: full });
    }).catch(() => {});
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then((e) => this.setState({ offMB: Math.max(0.1, (e.usage || 0) / 1048576) })).catch(() => {});
  }
  startDownload() {
    if (this.state.dlRun) { this.dlCtl.stop = true; this.setState({ dlRun: false }); this.toastMsg('Dijeda. Ketuk lanjutkan kapan saja.'); return; }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { this.toastMsg('Butuh internet untuk menyimpan'); return; }
    const ctl = { stop: false }; this.dlCtl = ctl; let last = 0;
    this.setState({ dlRun: true });
    downloadQuran(ctl, (done) => { const t = Date.now(); if (t - last > 250 || done === 114) { last = t; this.setState({ offSaved: done }); } })
      .then((r) => { if (ctl.stop) return; this.setState({ dlRun: false }); this.refreshOffline(); this.toastMsg(r.failed ? r.failed + ' surat gagal, ketuk lanjutkan untuk mencoba lagi' : 'Alhamdulillah, seluruh Al-Quran tersimpan'); });
  }
  runSearch(q) {
    clearTimeout(this.qsT);
    this.qsT = setTimeout(() => {
      this.setState({ qRes: { q, hits: (this.state.qRes && this.state.qRes.hits) || [], busy: true } });
      searchAyat(q).then((r) => { if (this.state.qSearch === q) this.setState({ qRes: { q, ...r, busy: false } }); }).catch(() => { if (this.state.qSearch === q) this.setState({ qRes: { q, hits: [], searched: 0, busy: false } }); });
    }, 220);
  }
  loadKemText(n) {
    if (this.state.kemText && this.state.kemText.n === n) return;
    fetchKemenagText(n).then((list) => { if (this.state.surahN === n) this.setState({ kemText: { n, list } }); }).catch(() => {});
  }
  loadTafsir(n) {
    if (this.state.tafsirData && this.state.tafsirData.n === n && this.state.tafsirData.list) return;
    this.setState({ tafsirData: { n, list: null, err: false } });
    fetchTafsir(n).then((list) => { if (this.state.surahN === n) this.setState({ tafsirData: { n, list, err: false } }); })
      .catch(() => { if (this.state.surahN === n) this.setState({ tafsirData: { n, list: null, err: true } }); });
  }
  // ---- page turning for the paged mushaf (RTL book: drag to the right turns to the next page).
  // While dragging, the page is moved directly on the DOM so it follows the finger without re-rendering.
  pgPaint(rot, anim, after) {
    if (!this.reduce && this.curlBuild()) return this.curlPaint(rot, anim, after);
    const el = this.topPageEl, ts = this.topShadeEl, us = this.underShadeEl;
    const tr = anim ? 'transform .55s cubic-bezier(.22,.75,.25,1)' : 'none', ot = anim ? 'opacity .55s cubic-bezier(.22,.75,.25,1)' : 'none';
    const prog = Math.min(1, Math.abs(rot) / 180);
    if (el) { el.style.transition = tr; el.style.transform = 'rotateY(' + rot.toFixed(1) + 'deg)'; }
    // past 90 degrees we see the back of the sheet: plain paper instead of mirrored text
    const bk = this.topBackEl, past = Math.abs(rot) > 90;
    if (bk) {
      if (anim) { const from = bk.style.opacity === '1', to = past; if (from !== to) { bk.style.transition = 'opacity 0s linear .17s'; } else bk.style.transition = 'none'; }
      else bk.style.transition = 'none';
      bk.style.opacity = past ? '1' : '0';
    }
    if (ts) { ts.style.transition = ot; ts.style.opacity = (Math.sin(Math.min(180, Math.abs(rot)) * Math.PI / 180) * 0.55).toFixed(3); }
    if (us) { us.style.transition = ot; us.style.opacity = ((1 - prog) * 0.5).toFixed(3); }
    clearTimeout(this.pgT);
    if (after) this.pgT = setTimeout(after, anim && !this.reduce ? 560 : 0);
  }
  // ---- paper curl: the turning page is cut into vertical strips chained from the spine (right)
  // to the free edge (left). Each strip bends a little more than the one before, so the sheet
  // curves like real paper while it turns, and every strip shows plain paper on its back.
  curlBuild() {
    const src = this.topPageEl;
    if (!src || !src.parentElement) return false;
    if (this.curl && this.curl.src === src && this.curl.box.isConnected) return true;
    this.curlDrop();
    const page = src.firstElementChild; if (!page) return false;
    const Wd = src.offsetWidth, Hd = src.offsetHeight; if (!Wd || !Hd) return false;
    const N = 14, w = Wd / N;
    const box = document.createElement('div');
    box.style.cssText = 'position:absolute;inset:0;transform-style:preserve-3d;pointer-events:none;z-index:2';
    const strips = []; let parent = box;
    for (let k = 0; k < N; k++) {
      const st = document.createElement('div');
      st.style.cssText = 'position:absolute;top:0;height:' + Hd + 'px;width:' + (w + 0.6) + 'px;left:' + (k === 0 ? Wd - w : -w) + 'px;transform-origin:right center;transform-style:preserve-3d;will-change:transform';
      const front = document.createElement('div');
      front.style.cssText = 'position:absolute;inset:0;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden';
      const clone = page.cloneNode(true);
      clone.style.width = Wd + 'px'; clone.style.right = 'auto'; clone.style.left = -(Wd - (k + 1) * w) + 'px';
      clone.style.boxShadow = 'none';
      const shade = document.createElement('div');
      shade.style.cssText = 'position:absolute;inset:0';
      front.append(clone, shade);
      const back = document.createElement('div');
      back.style.cssText = 'position:absolute;inset:0;transform:rotateY(180deg);backface-visibility:hidden;-webkit-backface-visibility:hidden;background:#F4EBD6';
      const bshade = document.createElement('div');
      bshade.style.cssText = 'position:absolute;inset:0';
      back.append(bshade);
      st.append(front, back);
      parent.append(st); parent = st;
      strips.push({ st, shade, bshade });
    }
    src.parentElement.append(box);
    src.style.visibility = 'hidden';
    this.curl = { src, box, strips, rot: null };
    return true;
  }
  curlDrop() {
    if (!this.curl) return;
    cancelAnimationFrame(this.curlRaf);
    this.curl.box.remove();
    if (this.curl.src) this.curl.src.style.visibility = '';
    this.curl = null;
  }
  curlSet(rot) {
    const c = this.curl, N = c.strips.length;
    // most bend half-way through the turn, none when the page lies flat
    const bend = Math.sin(Math.min(180, Math.max(0, rot)) * Math.PI / 180) * 75;
    let prev = 0, prevDark = null;
    const dark = (a) => 1 - Math.abs(Math.cos(a * Math.PI / 180));
    c.strips.forEach((sp, k) => {
      const t = k / (N - 1), ang = Math.min(180, Math.max(0, rot + bend * (Math.pow(t, 1.7) - 0.35)));
      sp.st.style.transform = 'rotateY(' + (ang - prev).toFixed(2) + 'deg)';
      // light falls from the front: shade each strip with a gradient from its right edge to its left
      // edge so the paper looks smoothly curved, not banded
      const d0 = prevDark === null ? dark(ang) : prevDark, d1 = dark(ang);
      sp.shade.style.background = 'linear-gradient(270deg, rgba(60,40,10,' + (d0 * 0.5).toFixed(3) + '), rgba(60,40,10,' + (d1 * 0.5).toFixed(3) + '))';
      sp.bshade.style.background = 'linear-gradient(90deg, rgba(60,40,10,' + (d0 * 0.32).toFixed(3) + '), rgba(60,40,10,' + (d1 * 0.32).toFixed(3) + '))';
      prev = ang; prevDark = d1;
    });
    const us = this.underShadeEl, prog = Math.min(1, Math.abs(rot) / 180);
    if (us) { us.style.transition = 'none'; us.style.opacity = ((1 - prog) * 0.5).toFixed(3); }
    c.rot = rot;
  }
  curlPaint(rot, anim, after) {
    const c = this.curl;
    cancelAnimationFrame(this.curlRaf); clearTimeout(this.pgT);
    const done = () => { if (after) after(); };
    if (!anim || c.rot === null) { this.curlSet(rot); if (!anim) { if (after) this.pgT = setTimeout(done, 0); return; } }
    const from = c.rot, t0 = performance.now(), D = 550;
    const ease = (x) => 1 - Math.pow(1 - x, 3);
    const step = (now) => {
      const x = Math.min(1, (now - t0) / D);
      this.curlSet(from + (rot - from) * ease(x));
      if (x < 1) this.curlRaf = requestAnimationFrame(step); else done();
    };
    this.curlRaf = requestAnimationFrame(step);
  }
  pgNudge(px, anim) {
    const el = this.topPageEl; if (!el) return;
    el.style.transition = anim ? 'transform .35s cubic-bezier(.3,1.4,.5,1)' : 'none';
    el.style.transform = 'translateX(' + px.toFixed(1) + 'px)';
  }
  pgFinish(dir, commit) {
    const pg = this.state.pg || 0;
    this.pgPaint(dir > 0 ? (commit ? 180 : 0) : (commit ? 0 : 90), true, () => {
      this.pgBusy = false;
      this.setState(commit ? { pg: pg + dir, pgDir: 0, mSel: null } : { pgDir: 0 }, () => requestAnimationFrame(() => this.curlDrop()));
    });
  }
  turnPage(dir) {
    const pg = this.state.pg || 0, total = this.pgTotal || 1;
    if (this.pgBusy) return;
    if ((dir > 0 && pg >= total - 1) || (dir < 0 && pg <= 0)) { this.pgNudge(dir * 14, false); requestAnimationFrame(() => this.pgNudge(0, true)); return; }
    this.pgBusy = true; vibrate(5);
    this.setState({ pgDir: dir, mSel: null }, () => requestAnimationFrame(() => { this.pgPaint(dir > 0 ? 0 : 90, false); requestAnimationFrame(() => this.pgFinish(dir, true)); }));
  }
  // ---- pinch with two fingers on the surah (or the zoom sheet) to make the ayat bigger or smaller
  // iOS can reset the prayer carousel's horizontal scroll (sticky hero) without a scroll event: put it back on the current slide
  carFix() {
    const el = this.car; if (!el || !el.isConnected || this.craf) return;
    const w = el.clientWidth || 390, want = this.state.carIdx * w;
    if (Math.abs(el.scrollLeft - want) > w * 0.5) el.scrollLeft = want;
  }
  pinchStart(e) {
    if (!e.touches || e.touches.length !== 2) return;
    const [a, b] = e.touches, d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    // a second finger ends any page drag that had started
    const p = this.pd; this.pd = null;
    if (p && p.mode === 'h' && p.dir && !this.pgBusy) { this.pgBusy = true; this.pgFinish(p.dir, false); } else if (p && p.mode === 'h') this.pgNudge(0, true);
    const zoomSheet = this.state.sheet === 'zoom';
    this.pinch = { d0: Math.max(20, d), size0: zoomSheet ? (this.state.zoomSize || 48) : (useSettings.getState().arabicSize || 30), zoomSheet, last: 0, t: 0 };
  }
  pinchMove(e) {
    const pz = this.pinch; if (!pz || !e.touches || e.touches.length !== 2) return;
    const [a, b] = e.touches, d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    const [lo, hi, stp] = pz.zoomSheet ? [28, 80, 4] : [22, 48, 2];
    const size = Math.max(lo, Math.min(hi, Math.round((pz.size0 * d) / pz.d0 / stp) * stp)), now = performance.now();
    if (size === pz.last || now - pz.t < 80) return;
    pz.last = size; pz.t = now; vibrate(3);
    if (pz.zoomSheet) this.setState({ zoomSize: size });
    else { useSettings.getState().set({ arabicSize: size }); this.toastMsg('Ukuran ayat ' + size + ' px'); }
  }
  pinchEnd(e) {
    if (this.pinch && (!e.touches || e.touches.length < 2)) { this.pinch = null; this.pgDragged = true; setTimeout(() => { this.pgDragged = false; }, 80); }
  }
  pgDown(e) {
    if (this.pgBusy || this.pinch || e.isPrimary === false || (e.button !== undefined && e.button > 0)) return;
    const r = e.currentTarget.getBoundingClientRect(), now = performance.now();
    this.pd = { x: e.clientX, y: e.clientY, t: now, mode: null, el: e.currentTarget, id: e.pointerId, rx: (e.clientX - r.left) / r.width, hist: [[now, 0]] };
  }
  pgMove(e) {
    const p = this.pd; if (!p || this.pinch) return;
    const k = this.rootEl ? this.rootEl.getBoundingClientRect().width / (this.rootEl.offsetWidth || 390) : 1;
    const dx = (e.clientX - p.x) / k, dy = (e.clientY - p.y) / k;
    if (!p.mode) {
      // lock to a horizontal drag early: 6px and more sideways than up/down
      if (Math.abs(dx) > 6 && Math.abs(dx) >= Math.abs(dy)) {
        p.mode = 'h'; try { p.el.setPointerCapture(p.id); } catch { /* ignore */ } try { const sl = window.getSelection(); if (sl && !sl.isCollapsed) sl.removeAllRanges(); } catch { /* ignore */ }
        const pg = this.state.pg || 0, total = this.pgTotal || 1, dir = dx > 0 ? 1 : -1;
        p.dir = (dir > 0 && pg < total - 1) || (dir < 0 && pg > 0) ? dir : 0;
        if (p.dir) this.setState({ pgDir: p.dir, mSel: null });
      } else if (Math.abs(dy) > 18) { p.mode = 'v'; return; } else return;
    }
    if (p.mode !== 'h') return;
    p.dx = dx;
    const now = performance.now();
    p.hist.push([now, dx]); while (p.hist.length > 2 && now - p.hist[0][0] > 100) p.hist.shift();
    const W = this.bookW || 350;
    if (!p.dir) { this.pgNudge(dx * 0.18, false); return; }
    // the page follows the finger 1:1 (edge under the finger), not slower
    const prog = Math.max(0, Math.min(1, (dx * p.dir) / (W * 0.8)));
    this.pgPaint(p.dir > 0 ? prog * 180 : 90 - prog * 90, false);
  }
  pgUp() {
    const p = this.pd; this.pd = null;
    if (!p) return;
    try { p.el.releasePointerCapture(p.id); } catch { /* ignore */ }
    if (p.mode !== 'h') {
      // a tap near the outer edges turns the page, like a book
      if (!p.mode && performance.now() - p.t < 350 && (p.rx < 0.2 || p.rx > 0.86)) { this.pgDragged = true; setTimeout(() => { this.pgDragged = false; }, 60); this.turnPage(p.rx < 0.2 ? 1 : -1); }
      return;
    }
    this.pgDragged = true; setTimeout(() => { this.pgDragged = false; }, 60);
    if (!p.dir) { this.pgNudge(0, true); return; }
    const W = this.bookW || 350, dx = (p.dx || 0) * p.dir;
    // speed over the last ~100ms, so a short quick flick counts even after a slow start
    const h0 = p.hist[0], h1 = p.hist[p.hist.length - 1], v = ((h1[1] - h0[1]) * p.dir) / Math.max(1, h1[0] - h0[0]);
    const commit = v > 0.25 || (dx > W * 0.18 && v > -0.15);
    this.pgBusy = true;
    this.pgFinish(p.dir, commit);
    if (commit) vibrate(5);
  }
  /** Remember where the reader is: the first ayah at the top of the screen (list modes). */
  trackReading() {
    const s = this.state, mode = useSettings.getState().readMode || 'belajar';
    if (s.tab !== 'quran' || s.qView !== 'surah' || !s.surahData || mode === 'mushaf' || !this.rootEl || !this.el) return;
    clearTimeout(this.trackT);
    this.trackT = setTimeout(() => {
      const top = this.el.getBoundingClientRect().top + 90;
      const els = this.rootEl.querySelectorAll('[data-ayah]');
      for (const el of els) { if (el.getBoundingClientRect().bottom > top) { this.saveReadPos(Number(el.getAttribute('data-ayah'))); break; } }
    }, 500);
  }
  saveReadPos(ayah) {
    const n = this.state.surahN, cur = useSettings.getState().quranLast;
    if (!ayah || ayah < 1) return;
    if (cur && cur.surah === n && cur.ayah === ayah - 1) return;
    useSettings.getState().set({ quranLast: { surah: n, ayah: ayah - 1 } });
  }
  followPage(idx) {
    const p = this.pageOfIdx && this.pageOfIdx[idx];
    if (p !== undefined && p !== (this.state.pg || 0) && !this.pd && !this.pgBusy) this.setState({ pg: p, pgDir: 0 });
  }
  playSeq(list, i) {
    if (i >= list.length) { this.setState({ playAyat: null }); return; }
    this.seq = list; this.seqI = i;
    this.setState({ playAyat: list[i].idx }); this.followPage(list[i].idx);
    if ((useSettings.getState().readMode || 'belajar') !== 'mushaf') setTimeout(() => { const el = this.rootEl && this.rootEl.querySelector('[data-ayah="' + (list[i].idx + 1) + '"]'); if (el && this.el) this.el.scrollTo({ top: Math.max(0, el.offsetTop - 140), behavior: 'smooth' }); }, 60);
    playAudio(ayahAudio(list[i].n), () => { if (this.state.playAyat === list[i].idx || this.state.playAyat === 'all') this.playSeq(list, i + 1); });
  }
  startLessonFor(lesson) {
    if (!lesson) { this.toastMsg('Pelajaran belum tersedia'); return; }
    const L = lesson.data, units = L.units || [];
    if (units.length < 2 && L.surah) { this.pendingLesson = lesson; this.openSurah(L.surah.number); return; }
    const n = Math.min(3, units.length), targets = shuffle(units.map((u, i) => i)).slice(0, n);
    const quizSet = targets.map((t) => ({ t, opts: shuffle([t].concat(shuffle(units.map((u, i) => i).filter((i) => i !== t)).slice(0, 2))) }));
    if (this.el) this.el.scrollTop = 0;
    this.setState({ tab: 'belajar', bView: 'lesson', lessonId: lesson.id, stage: 'learn', step: 0, qIdx: 0, score: 0, firstTry: true, recCount: 0, recorded: false, recording: false, playing: false, pick: null, y: 0, quizSet, t0: Date.now() });
    this.loadRec(lesson.id + ':0');
  }
  loadRec(id) {
    this.recId = id; if (this.recUrl) { URL.revokeObjectURL(this.recUrl); this.recUrl = null; }
    db.recordings.get(id).then((r) => { if (r && this.recId === id) { this.recUrl = URL.createObjectURL(r.blob); this.setState({ recorded: true }); } });
  }
  async recToggle() {
    if (this.mr && this.mr.state === 'recording') { this.mr.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream), chunks = [], id = this.recId;
      mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        await db.recordings.put({ id, blob, created_at: new Date().toISOString() });
        if (this.recUrl) URL.revokeObjectURL(this.recUrl);
        this.recUrl = URL.createObjectURL(blob);
        this.setState((s) => ({ recording: false, recorded: true, recCount: s.recCount + 1 }));
      };
      mr.start(); this.mr = mr;
      this.setState({ recording: true, recorded: false });
      setTimeout(() => mr.state === 'recording' && mr.stop(), 20000);
    } catch (e) { this.setState({ recording: false }); this.toastMsg('Mikrofon belum diizinkan. Izinkan di pengaturan browser.'); }
  }
  openRef(url, label) {
    vibrate(5);
    if (isNative) { Browser.open({ url, presentationStyle: 'popover' }).catch(() => window.open(url, '_blank')); return; }
    this.setState({ refUrl: url, refLabel: label, refLoaded: false });
  }
  startCompass(quiet) {
    if (this.state.compass) { if (quiet) return; this.stopCompass(); this.setState({ compass: false }); return; }
    // Smooth the raw heading and keep it continuous (no 359 -> 0 jump), so the dial never spins the long way round.
    const on = (e) => {
      const h = typeof e.webkitCompassHeading === 'number' ? e.webkitCompassHeading : e.absolute && e.alpha != null ? 360 - e.alpha : null;
      if (h == null) return; this.gotHeading = true;
      const prev = this.state.hCont, dl = ((h - prev) % 360 + 540) % 360 - 180;
      const hCont = prev + dl * 0.35, heading = Math.round(((hCont % 360) + 360) % 360) % 360;
      this.kAlignFeedback(heading);
      this.setState({ heading, hCont, kAnim: false, kNoComp: false, kGot: true, kAsk: false });
    };
    const begin = () => {
      this.compassFn = on; this.gotHeading = false;
      window.addEventListener('deviceorientationabsolute', on); window.addEventListener('deviceorientation', on);
      this.setState({ compass: true, kGot: false, kAsk: false });
      setTimeout(() => { if (!this.gotHeading && this.state.compass) { this.stopCompass(); this.setState({ compass: false, kNoComp: true }); if (!quiet) this.toastMsg('Kompas tidak terbaca di perangkat ini. Putar lingkaran dengan jari.'); } }, 2500);
    };
    const DOE = window.DeviceOrientationEvent;
    if (DOE && typeof DOE.requestPermission === 'function') { if (quiet) { DOE.requestPermission().then((r) => { if (r === 'granted') { if (!this.state.compass) begin(); } else this.setState({ kAsk: true }); }).catch(() => this.setState({ kAsk: true })); return; } DOE.requestPermission().then((r) => { if (r === 'granted') begin(); else { this.setState({ kAsk: false, kNoComp: true }); this.toastMsg('Izin kompas ditolak'); } }).catch(() => { this.setState({ kAsk: false, kNoComp: true }); this.toastMsg('Izin kompas ditolak'); }); }
    else if (DOE) begin(); else { this.setState({ kNoComp: true }); if (!quiet) this.toastMsg('Kompas tidak tersedia di perangkat ini'); }
  }
  stopCompass() { if (this.compassFn) { window.removeEventListener('deviceorientationabsolute', this.compassFn); window.removeEventListener('deviceorientation', this.compassFn); this.compassFn = null; } }
  /** One short buzz when the phone comes onto the qibla (not on every reading while it stays there). */
  kAlignFeedback(heading) {
    const q = this.kQibla; if (q == null) return;
    const diff = Math.abs(((q - heading + 540) % 360) - 180);
    if (diff <= 4 && !this.kWasOk) { this.kWasOk = true; vibrate([18, 60, 18]); }
    else if (diff > 8) this.kWasOk = false;
  }
  kDown(e) {
    if (this.state.compass) return;
    const r = e.currentTarget.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    this.kDrag = { cx, cy, a0: Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI, h0: this.state.hCont };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
  }
  kMove(e) {
    const k = this.kDrag; if (!k) return;
    const a = Math.atan2(e.clientY - k.cy, e.clientX - k.cx) * 180 / Math.PI;
    let dl = a - k.a0; dl = ((dl % 360) + 540) % 360 - 180; k.a0 = a; k.h0 -= dl;
    const heading = Math.round(((k.h0 % 360) + 360) % 360) % 360;
    this.kAlignFeedback(heading);
    this.setState({ hCont: k.h0, heading, kAnim: false });
  }
  kUp() { this.kDrag = null; }
  locate() {
    if (!navigator.geolocation) { this.toastMsg('Lokasi tidak didukung di perangkat ini'); return; }
    this.setState({ locBusy: true });
    navigator.geolocation.getCurrentPosition((pos) => {
      const { latitude: lat, longitude: lng } = pos.coords; let best = CITIES[0], bd = Infinity;
      for (const c of CITIES) { const dd = (c[1] - lat) ** 2 + (c[2] - lng) ** 2; if (dd < bd) { bd = dd; best = c; } }
      const name = bd < 0.5 ? best[0] : 'Lokasi saya';
      setS({ place: { lat, lng, name }, placeFromGps: true }); syncReminderPrefs();
      this.setState({ locBusy: false, sheet: null }); this.toastMsg('Lokasi: ' + name);
    }, () => { this.setState({ locBusy: false }); this.toastMsg('Izin lokasi ditolak. Pilih kota manual.'); }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 3600000 });
  }

  renderVals() {
    const d = this.props.d, st = d.settings, now = d.now;
    const s = this.state, set = (o) => this.setState(o);
    const rp = (n) => 'Rp' + Math.round(n).toLocaleString('id-ID');
    const top = () => { if (this.el) this.el.scrollTop = 0; };
    const flash = (k, ms) => { set({ [k]: true }); clearTimeout(this['t' + k]); this['t' + k] = setTimeout(() => this.setState({ [k]: false }), ms); };
    const toast = (t) => this.toastMsg(t);
    const vib = (n) => { if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(n); };
    const dur = (n) => { const h = Math.floor(n / 3600), m = Math.floor(n % 3600 / 60), x = n % 60; return h ? h + ' jam' + (m ? ' ' + m + ' mnt' : '') : m >= 10 ? m + ' menit' : m ? m + ' mnt ' + x + ' dtk' : x + ' detik'; };
    const fmt = (n) => Math.floor(n / 3600) + ':' + String(Math.floor(n % 3600 / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
    const y = this.reduce ? 0 : s.y, clamp = (v) => Math.max(0, Math.min(1, v));
    const item = (id) => d.byId.get(id);
    const tafsirNote = 'Tafsir per ayat sementara memakai Tafsir Kemenag RI dan belum diperiksa ustadz.';

    // ---- prayer data
    const date = d.date, todayRows = d.prayerWeek.filter((r) => r.date === date), doneSet = new Set(todayRows.map((r) => r.key));
    const sholatNames = WAJIB.map((k) => PRAYER_LABEL[k]);
    const sholatN = WAJIB.filter((k) => doneSet.has(k)).length;
    const nextIdx = WAJIB.indexOf(d.next.key), nextTomorrow = d.next.at.getDate() !== now.getDate();
    const secs = Math.max(0, Math.round((d.next.at - now) / 1000));
    const times = WAJIB.map((k) => [PRAYER_LABEL[k], hhmm(d.times[k])]);
    const passed = (i) => d.times[WAJIB[i]] <= now;
    const firstOpen = WAJIB.findIndex((k, i) => passed(i) && !doneSet.has(k));
    const toLog = firstOpen >= 0 ? firstOpen : -1;
    const city = d.place.name;
    const wxKey = d.place.lat.toFixed(2) + ',' + d.place.lng.toFixed(2);
    if (wxKey !== this.wxKey) { this.wxKey = wxKey; fetchWeather(d.place.lat, d.place.lng).then((w) => { if (!this.dead) this.setState({ wx: w, wxFail: false }); }).catch(() => { if (!this.dead) this.setState({ wxFail: true }); }); }
    const qibla = Math.round(qiblaDirection(d.place));
    const km = (() => { const R = 6371, r = (x) => x * Math.PI / 180, [la1, lo1] = [d.place.lat, d.place.lng], [la2, lo2] = KAABA; const a = Math.sin(r(la2 - la1) / 2) ** 2 + Math.cos(r(la1)) * Math.cos(r(la2)) * Math.sin(r(lo2 - lo1) / 2) ** 2; return Math.round(2 * R * Math.asin(Math.sqrt(a)) / 100) * 100; })();

    // ---- learning data
    const lessons = d.lessons, doneL = d.done, startTahap = st.startTahap || 1;
    const cur = nextLesson(lessons, doneL, startTahap);
    const curTahap = cur ? cur.data.tahap : 6, tahapInfo = TAHAP[curTahap - 1];
    const inTahap = (t) => lessons.filter((l) => l.data.tahap === t);
    const tahapPct = (t) => { const L = inTahap(t); return L.length ? Math.round(L.filter((l) => doneL.has(l.id)).length / L.length * 100) : 0; };
    const tahap1 = tahapPct(curTahap);
    const lessonsDone = lessons.filter((l) => doneL.has(l.id)).length;
    const scores = d.progress.filter((p) => p.done);
    const accuracy = scores.length ? Math.round(scores.reduce((a, p) => a + p.score, 0) / scores.length) + '%' : '-';
    const totalMin = d.activity.reduce((a, r) => a + (r.learn_minutes || 0), 0);
    const lesson = s.lessonId ? lessons.find((l) => l.id === s.lessonId) : null;
    const units = lesson ? lesson.data.units : [], isT1 = lesson ? lesson.data.tahap === 1 : true;
    const unit = units[s.step] || { ar: '', latin: '' };
    const qTotal = s.quizSet.length || 1, qq = s.quizSet[s.qIdx] || { t: 0, opts: [] }, qT = units[qq.t] || { ar: '', latin: '' };
    const right = s.pick === qT.ar;
    const steps = units.length + qTotal + 1;
    const progress = s.stage === 'learn' ? (s.step + 1) / steps : s.stage === 'quiz' ? (units.length + 1 + s.qIdx) / steps : 1;
    const startLesson = () => this.startLessonFor(cur);
    const belTarget = st.dailyMinutes || 10;
    const belN = Math.min(belTarget, d.act.learn_minutes || 0);

    // ---- quran data
    const readSet = new Set(d.readKeys), readN = d.readKeys.length;
    const juz = readN / TOTAL_AYAT * 30, khPct = readN / TOTAL_AYAT * 100;
    const juzRead = (() => { const c = new Array(30).fill(0); d.readKeys.forEach((n) => c[juzOf(n) - 1]++); return c; })();
    const juzSize = JUZ_START.map((js, i) => (i < 29 ? globalAyah(...JUZ_START[i + 1]) : TOTAL_AYAT + 1) - globalAyah(...js));
    const last = st.quranLast || { surah: 1, ayah: 0 };
    const lastSurah = last.surah, lastSurahName = SURAH[lastSurah - 1][0];
    const nextAyat = Math.min(SURAH[lastSurah - 1][2], (last.ayah || 0) + 1);
    const ayatToday = d.act.ayat || 0, tilN = Math.min(TIL_TARGET, ayatToday);
    const tilawahDays = (() => { const by = new Map(d.activity.map((r) => [r.date, r])); let n = 0; const c = new Date(now); c.setHours(12); if (!(by.get(isoDay(c)) || {}).ayat) c.setDate(c.getDate() - 1); while ((by.get(isoDay(c)) || {}).ayat > 0) { n++; c.setDate(c.getDate() - 1); } return n; })();
    const ram = nextRamadhan(now), daysToRam = Math.max(1, Math.ceil((ram - now) / dayMs));
    const pagesPerDay = Math.max(1, Math.ceil((TOTAL_AYAT - readN) / (TOTAL_AYAT / 604) / daysToRam));
    const surahN = s.surahN, sInfo = SURAH[surahN - 1], sd = s.surahData && s.surahData.number === surahN ? s.surahData : null;
    const surahGlobal = (a) => globalAyah(surahN, a);
    const readCount = sd ? sd.ayahs.filter((a) => readSet.has(a.number)).length : 0;
    const names = s.names || [];
    const rules = d.content.filter((c) => c.kind === 'tajwid');
    const ruleByCode = {}; rules.forEach((r) => (r.data.codes || []).forEach((c) => { ruleByCode[c] = r; }));
    const R = (id) => { const r = rules.find((x) => x.id === id); return r ? { name: r.title, color: r.data.color, desc: r.body || '', how: r.data.how || '', ref: r.sources.map((x) => x.label).join(', ') } : { name: '', color: '#101814', desc: '', how: '', ref: '' }; };

    // ---- notes data
    const mk = (dt) => dt.slice(0, 7), month = mk(date);
    const sedMonth = d.sedekah.filter((r) => r.date.startsWith(month));
    const sedekah = sedMonth.reduce((a, r) => a + r.amount, 0);
    const sedToday = d.sedekah.some((r) => r.date === date);
    const plan = d.plan, kTypeIdx = plan ? Math.max(0, ['kambing', 'sapi-1-7', 'sapi'].indexOf(plan.animal === 'domba' ? 'kambing' : plan.animal)) : 0;
    const kTarget = plan ? plan.target : ANIMALS.kambing.price;
    const kurban = d.deposits.reduce((a, r) => a + r.amount, 0);
    const kPct = Math.min(100, Math.round(kurban / kTarget * 100));

    // ---- today targets
    const dzOk = (d.act.dzikir_bada || 0) > 0 || !!d.manual.dzikir, sedOk = sedToday || !!d.manual.sedekah;
    const tabs = [['home', 'Beranda'], ['belajar', 'Belajar'], ['quran', 'Quran'], ['sholat', 'Ibadah']];
    const isLesson = s.tab === 'belajar' && s.bView === 'lesson', isSurah = s.tab === 'quran' && s.qView === 'surah';
    const titles = { profil: 'Profil', home: 'Beranda', belajar: 'Belajar', quran: 'Quran', sholat: 'Ibadah', catatan: 'Catatan' };
    const tabIdx = Math.max(0, tabs.findIndex((t) => t[0] === s.tab));
    const go = (tab, extra) => () => { top(); vib(6); set(Object.assign({ tab: tab, y: 0, pick: null, recording: false, sheet: null, playAyat: null, navBump: !s.navBump, navMin: false, fab: false }, extra || {})); };
    const icons = { home: 'M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-4a2.5 2.5 0 0 0-5 0v4H5a1 1 0 0 1-1-1z', belajar: 'M6 21V10a6 6 0 0 1 12 0v11zM12 8.5v8M3 21h18', quran: 'M3.5 6.5c3-1.3 5.8-.9 8.5 1 2.7-1.9 5.5-2.3 8.5-1v10c-3-1.3-5.8-.9-8.5 1-2.7-1.9-5.5-2.3-8.5-1zM12 7.5v10M6 21l6-3.5 6 3.5', sholat: 'M12 3c.5 2.5 5 3.5 5 8H7c0-4.5 4.5-5.5 5-8zM5 21v-8h14v8M10 21v-3.5a2 2 0 0 1 4 0V21M3 21h18' };
    const sv = (v) => () => { top(); set({ sView: v, y: 0 }); };
    const skyPal = [[['#3A4358', '#5E6175', '#776D79'], '#EBD9C6', 0.06, 0.8], [['#3C5966', '#527280', '#5F7D88'], '#F0E9D2', 0.5, 0], [['#3C5050', '#5D6558', '#72705D'], '#EAD7AE', 0.72, 0.15], [['#433D4E', '#67575C', '#786360'], '#E8C9AE', 0.96, 0.5], [['#1F2833', '#29323E', '#323D4A'], '#DCE2E8', 1.04, 1]];
    // per slide: sun weight, moon weight, moon x, moon y (Subuh = thin fading moon, Isya = crescent with glow)
    const moonPal = [[0, 0.55, 330, 120], [1, 0, 345, 150], [1, 0, 345, 150], [1, 0, 250, 150], [0, 1, 300, 130]];
    const skyData = times.map((t, i) => [t[0], t[1]].concat(skyPal[i], moonPal[i]));
    const cp = this.reduce ? s.carIdx : s.carPos, c0 = Math.min(3, Math.floor(cp)), cf = cp - c0, A = skyData[c0], B = skyData[c0 + 1];
    const hx = (h) => [1, 3, 5].map((j) => parseInt(h.slice(j, j + 2), 16)), mix = (a, b) => { const x = hx(a), z = hx(b); return '#' + x.map((v, j) => Math.round(v + (z[j] - v) * cf).toString(16).padStart(2, '0')).join(''); }, lerp = (a, b) => a + (b - a) * cf;
    const sunT = lerp(A[4], B[4]);
    const navGo = (i) => { const tk = tabs[i][0]; set({ holdIdx: null }); go(tk, tk === 'belajar' ? { bView: 'map' } : tk === 'quran' ? { qView: 'list' } : tk === 'sholat' ? { sView: 'jadwal' } : {})(); };
    this.navGoFn = navGo;
    const openSurahSe = (n, ayah) => this.seGo('q' + n, () => this.openSurah(n, ayah), 'surah');
    const IC = { moon: 'M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5z', target: 'M12 3l2.2 3.8L18.4 6l-.8 4.2L21 12l-3.4 1.8.8 4.2-4.2-.8L12 21l-2.2-3.8-4.2.8.8-4.2L3 12l3.4-1.8L5.6 6l4.2.8z', coin: 'M9 10a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 13v6M17.5 2.5a4 4 0 1 0 3.5 6 3.2 3.2 0 0 1-3.5-6z', box: 'M4 9h16v11H4zM6 9V6h12v3M12 12.5a2 2 0 1 0 1.6 3.2 1.6 1.6 0 0 1-1.6-3.2z', play: 'M8 5v14l11-7z', map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14', book: 'M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM4 18a2 2 0 0 1 2-2h12', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', clock: icons.sholat, compass: 'M5 8l7-4 7 4v9l-7 4-7-4zM5 8l7 4 7-4M12 12v9M5 11.5l7 4 7-4', ring: 'M12 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 17v2.5M10.5 21.5h3M12 3v0M5.5 7.5v0M18.5 7.5v0', plus: 'M12 5v14M5 12h14', check: 'M5 12l5 5 9-10' };
    const holdMap = [['BERANDA', [['Target hari ini', go('home'), IC.target], ['Sedekah & kurban', go('catatan', { seg: 1 }), IC.coin], ['Profil & pengaturan', () => set({ tab: 'profil', y: 0, holdIdx: null }), IC.list]]],
      ['BELAJAR', [['Lanjut pelajaran', startLesson, IC.play], ['Peta tahap', go('belajar', { bView: 'map' }), IC.map]]],
      ['QURAN', [['Lanjut ' + lastSurahName, () => this.openSurah(lastSurah, nextAyat), IC.book], ['Daftar surah', go('quran', { qView: 'list' }), IC.list]]],
      ['IBADAH', [['Jadwal sholat', go('sholat', { sView: 'jadwal' }), IC.clock], ['Dzikir', go('sholat', { sView: 'tasbih' }), IC.ring], ['Dzikir pagi petang', go('sholat', { sView: 'pp' }), IC.target], ['Puasa', go('sholat', { sView: 'puasa', fmOff: 0 }), IC.moon], ['Arah kiblat', go('sholat', { sView: 'kiblat' }), IC.compass]]]];
    const hI = s.holdIdx === null ? 0 : s.holdIdx, hC = 20 + (hI + 0.5) * 69, hL = Math.max(16, Math.min(144, hC - 115));
    const dayFrac = (sholatN / 5 + tilN / TIL_TARGET + belN / belTarget + (dzOk ? 1 : 0) + (sedOk ? 1 : 0)) / 5;
    const todayDone = [sholatN >= 5, tilN >= TIL_TARGET, belN >= belTarget, dzOk, sedOk].filter(Boolean).length;
    const bump = (o, msg) => { vib(8); set(Object.assign({ bumpKey: !s.bumpKey }, o || {})); if (msg) toast(msg); };
    const logPrayer = () => { if (toLog >= 0) { this.setPrayer(WAJIB[toLog], true); bump({}, 'Sholat ' + sholatNames[toLog] + ' tercatat'); } else toast('Belum masuk waktu ' + PRAYER_LABEL[d.next.key]); };
    const rowDef = [['Sholat', '#2F6F5A', '#F1F4F2', sholatN + '/5 waktu', sholatN >= 5, () => { if (sholatN < 5) logPrayer(); }],
      ['Tilawah', '#5E8C78', '#F1F4F2', tilN + '/' + TIL_TARGET + ' ayat', tilN >= TIL_TARGET, () => { if (tilN < TIL_TARGET) this.openSurah(lastSurah, nextAyat); }],
      ['Belajar', '#A88B55', '#F1F4F2', belN + '/' + belTarget + ' menit', belN >= belTarget, () => { if (belN < belTarget) this.seGo('lesson', startLesson); }]];
    const segInfo = () => {
      const base = rowDef.map((r) => ({ label: r[0], color: r[1], value: r[3], done: r[4], act: r[5], pct: ({ Sholat: sholatN / 5, Tilawah: tilN / TIL_TARGET, Belajar: belN / belTarget })[r[0]] }));
      const extra = [['Dzikir', '#7FA996', dzOk, 'dzikir'], ['Sedekah', '#C4A877', sedOk, 'sedekah']].map((c) => ({ label: c[0], color: c[1], value: c[2] ? 'selesai' : 'belum', done: c[2], pct: c[2] ? 1 : 0, act: () => { this.setManual(c[3], !c[2]); bump({}, c[2] ? '' : c[0] + ' hari ini tercatat'); } }));
      return base.concat(extra); };
    const hourGreet = now.getHours() < 11 ? 'Selamat pagi' : now.getHours() < 15 ? 'Selamat siang' : now.getHours() < 18 ? 'Selamat sore' : 'Selamat malam';
    const hj = toHijri(now);
    const firstName = ((d.profile && d.profile.name) || 'Sahabat').split(' ')[0];
    const motiv = d.content.filter((c) => c.kind === 'ayat' && c.group === 'motivasi');
    const ayIdx = motiv.length ? s.ayIdx % motiv.length : 0, ay = motiv[ayIdx];
    const weekStart = (() => { const m = new Date(now); m.setHours(12, 0, 0, 0); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; })();
    const weekDates = Array.from({ length: 7 }, (_, i) => { const x = new Date(weekStart); x.setDate(weekStart.getDate() + i); return isoDay(x); });
    const actBy = new Map(d.activity.map((r) => [r.date, r]));
    const todayWi = (now.getDay() + 6) % 7;
    const streak = d.streak.current;
    const cofSel = s.cofIdx;
    const role = d.profile ? d.profile.role : 'user';

    return {
      // ---- hero sky carousel
      heroY2: (y * 0.25).toFixed(1),
      setCar: (el) => { if (!el || el === this.car) return; this.car = el; requestAnimationFrame(() => { if (this.car === el) el.scrollLeft = this.state.carIdx * (el.clientWidth || 390); }); },
      onCar: (e) => { this.carX = e.currentTarget.scrollLeft; this.carW = e.currentTarget.clientWidth || 390; if (this.craf) return; this.craf = requestAnimationFrame(() => { this.craf = null; const p = Math.max(0, Math.min(4, this.carX / this.carW)); this.setState({ carPos: p, carIdx: Math.round(p) }); }); },
      skyBg: 'linear-gradient(170deg, ' + mix(A[2][0], B[2][0]) + ' 0%, ' + mix(A[2][1], B[2][1]) + ' 60%, ' + mix(A[2][2], B[2][2]) + ' 100%)', sunCol: mix(A[3], B[3]), skyStar: lerp(A[5], B[5]).toFixed(2), sunX: (295 - 70 * Math.cos(Math.PI * sunT)).toFixed(1), sunY2: (225 - 70 * Math.sin(Math.PI * sunT)).toFixed(1), sunOp: lerp(A[6], B[6]).toFixed(2), sunGlowOp: lerp(A[6], B[6]).toFixed(2), moonOp: lerp(A[7], B[7]).toFixed(2), moonGlowOp: (0.22 * lerp(A[7], B[7])).toFixed(3), moonTf: 'translate(' + lerp(A[8], B[8]).toFixed(1) + ' ' + (lerp(A[9], B[9]) + (1 - lerp(A[7], B[7])) * 18).toFixed(1) + ') rotate(-20)', starMore: (lerp(A[7], B[7]) * lerp(A[5], B[5])).toFixed(2),
      skies: skyData.map((k, i) => ({ name: k[0], time: k[1], sx: (295 - 70 * Math.cos(Math.PI * k[4])).toFixed(1), sy: (225 - 70 * Math.sin(Math.PI * k[4])).toFixed(1), txtOp: ((1 - clamp(y / 170)) * (1 - Math.min(1, Math.abs(i - cp)) * 0.9)).toFixed(2), txtY: (-y * 0.35).toFixed(1), star: [0.8, 0, 0.15, 0.5, 1][i], label: i === nextIdx ? 'Sholat berikutnya · ' + city : 'Jadwal ' + (nextTomorrow ? 'besok' : 'hari ini') + ' · ' + city, chip: i === nextIdx ? 'Adzan ' + dur(secs) + ' lagi' : !nextTomorrow && i < nextIdx ? (doneSet.has(WAJIB[i]) ? 'Sudah sholat ✓' : 'Sudah masuk · belum dicatat') : nextTomorrow ? 'Besok' : 'Adzan ' + dur(Math.max(0, Math.round((d.times[WAJIB[i]] - now) / 1000))) + ' lagi', scale: i === s.carIdx ? 1 : 0.93 })),
      carDots: skyData.map((k, i) => { const dd = Math.min(1, Math.abs(i - cp)); return { w: (6 + 14 * (1 - dd)).toFixed(1) + 'px', bg: dd < 0.5 ? '#FFFFFF' : 'rgba(255,255,255,.45)', name: k[0], op: (1 - dd * 0.5).toFixed(2), fw: dd < 0.5 ? 800 : 600, nx: i === nextIdx && !nextTomorrow, go: () => { vib(4); const el = this.car; if (el) el.scrollTo({ left: i * (el.clientWidth || 390), behavior: this.reduce ? 'auto' : 'smooth' }); } }; }),
      ...(() => {
        // Weather on the hero. Demo mode (and the preview, where the weather service can't be reached) can cycle through looks by tapping the chip.
        const DEMO_WX = [{ code: 63, temp: 26 }, { code: 95, temp: 25 }, { code: 3, temp: 28 }, { code: 0, temp: 31 }];
        const w = s.wxDemo >= 0 ? DEMO_WX[s.wxDemo] : s.wx;
        const kind = w ? wxKind(w.code) : 'clear', wet = kind === 'rain' || kind === 'storm' || kind === 'drizzle';
        const n = kind === 'storm' ? 70 : kind === 'rain' ? 55 : kind === 'drizzle' ? 28 : 0;
        const drops = this.reduce ? [] : Array.from({ length: n }, (_, i) => { const r = (x) => ((Math.sin(i * 12.9898 + x * 78.233) * 43758.5453) % 1 + 1) % 1; return { l: (r(1) * 104 - 2).toFixed(1) + '%', dl: (-r(2) * 1.2).toFixed(2) + 's', du: ((kind === 'drizzle' ? 1.1 : 0.55) + r(3) * 0.35).toFixed(2) + 's', h: Math.round((kind === 'drizzle' ? 8 : 14) + r(4) * 12) + 'px', op: (0.25 + r(5) * 0.45).toFixed(2) }; });
        const icon = kind === 'storm' ? 'M7 15a4 4 0 0 1 .5-8A5.5 5.5 0 0 1 18 8.5a3.5 3.5 0 0 1-.5 6.5M12.5 13l-2 4h3l-2 4' : wet ? 'M7 14a4 4 0 0 1 .5-8A5.5 5.5 0 0 1 18 7.5a3.5 3.5 0 0 1-.5 6.5M8 17l-1 3M12 17l-1 3M16 17l-1 3' : kind === 'cloud' || kind === 'fog' ? 'M7 18a4.5 4.5 0 0 1 .5-9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z' : 'M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z';
        return {
          wxOn: !!w || DEMO, wxRain: n > 0, wxDrops: drops, wxStorm: kind === 'storm' && !this.reduce, wxCloud: kind !== 'clear', wxDim: wet ? (kind === 'storm' ? .42 : .28) : kind === 'cloud' || kind === 'fog' ? .14 : 0,
          wxIcon: icon, wxText: w ? w.temp + '° · ' + wxLabel(w.code) : s.wxFail ? 'Coba cuaca' : 'Memuat cuaca…',
          wxTap: () => { if (!DEMO) return; vib(4); set({ wxDemo: (s.wxDemo + 1) % DEMO_WX.length }); },
          ...(() => {
            const heavy = w && [55, 65, 67, 82, 95, 96, 99].includes(w.code);
            const order = kind === 'storm' ? ['petir', 'turun', 'lebat', 'reda'] : heavy ? ['turun', 'lebat', 'reda', 'petir'] : ['turun', 'reda', 'lebat', 'petir'];
            const main = kind === 'storm' || heavy ? 2 : 1;
            const mk = (k) => { const x = DOA_HUJAN[k]; return { title: x.title, ar: x.ar, lat: x.lat, id: x.id, src: x.sources.map((c) => ({ label: c.label, grade: c.grade || '', url: c.url || '', link: !!c.url, plain: !c.url })) }; };
            const list = order.slice(0, s.rainMore ? 4 : main).map(mk);
            return { rainOn: wet, rainTitle: kind === 'storm' ? 'Hujan petir' : heavy ? 'Hujan lebat' : kind === 'drizzle' ? 'Gerimis' : 'Sedang hujan', rainDoas: list,
              rainMoreOn: !s.rainMore, rainMoreTxt: 'Lihat ' + (4 - main) + ' doa lainnya', rainMoreTap: () => { vib(4); set({ rainMore: true }); }, rainLessOn: !!s.rainMore, rainLessTap: () => set({ rainMore: false }) };
          })(),
        };
      })(),
      greetTop: hourGreet + ' · ' + hj.day + ' ' + HIJRI_MONTHS[hj.month - 1], firstName, greetSize: greetSize("Assalamu'alaikum, " + firstName), initial: firstName.charAt(0).toUpperCase(), avRing: (147.7 * (1 - Math.min(1, sholatN / 5))).toFixed(1), avCls: s.bumpKey ? 'tA' : 'tB', avChip: streak + ' hari', avDot: !(st.coachSeen || {}).profileOpened || !(WAJIB.some((k) => st.notify[k]) || st.notify.ngaji), avAria: 'Buka profil · ' + sholatN + ' dari 5 sholat hari ini · ' + streak + ' hari istiqamah',
      quick: [],
      dayOffset: (163.4 * (1 - todayDone / 5)).toFixed(1),
      flipDeg: s.flipped ? '180deg' : '0deg', flip: () => set({ flipped: !s.flipped }),
      ayLat: ay ? ay.latin || '' : '', ayAr: ay ? ay.arabic : '', ayId: ay ? ay.translation : 'Ayat pilihan sedang diperiksa ustadz.', ayNote: ay ? ay.body || '' : '', ayRef: ay ? ay.sources[0].label : '', ayUrl: ay && ay.sources[0] ? ay.sources[0].url : '#', ayNo: ayIdx + 1, ayTotal: Math.max(1, motiv.length), ayCls: s.bumpKey ? 'tA' : 'tB', ayPlaying: s.ayPlay, ayIdle: !s.ayPlay,
      ayPlayLabel: s.ayPlay ? 'Hentikan audio' : 'Dengarkan ayat', ayPlay: (e) => { if (e) e.stopPropagation(); const m = ay && /quran\.com\/(\d+)\/(\d+)/.exec(ay.sources[0].url || ''); if (!m) return; if (s.ayPlay) { stopAudio(); set({ ayPlay: false }); return; } set({ ayPlay: true }); playAudio(ayahAudio(globalAyah(+m[1], +m[2])), () => this.setState({ ayPlay: false })).then((a) => { if (!a) { this.setState({ ayPlay: false }); toast('Audio butuh internet'); } }); },
      ayNext: (e) => { if (e) e.stopPropagation(); vib(5); if (s.ayPlay) stopAudio(); set({ ayIdx: (ayIdx + 1) % Math.max(1, motiv.length), flipped: false, ayPlay: false, bumpKey: !s.bumpKey }); },
      txt: { adw: item('hadith.adwamuha') ? '"' + item('hadith.adwamuha').translation + '"' : 'Menunggu pemeriksaan ustadz.', terb: item('hadith.terbata-bata') ? item('hadith.terbata-bata').translation : '', fad: item('fadhilah.' + surahN) ? item('fadhilah.' + surahN).translation : '', sed: item('hadith.sedekah-tidak-mengurangi') ? '"' + item('hadith.sedekah-tidak-mengurangi').translation + '"' : '', bada: item('dzikir.bada.subhanallah') ? 'Tasbih 33, tahmid 33, takbir 33, lalu ditutup tahlil sehingga genap 100.' : '' },
      src: { adw: srcList(item('hadith.adwamuha')), terb: srcList(item('hadith.terbata-bata')), fad: srcList(item('fadhilah.' + surahN)), sed: srcList(item('hadith.sedekah-tidak-mengurangi')), bada: srcList(item('dzikir.bada.subhanallah')) },
      hasFad: !!item('fadhilah.' + surahN), tafsirNote,
      // ---- sholat sub views
      isJadwal: s.sView === 'jadwal', isKiblat: s.sView === 'kiblat', isTasbih: s.sView === 'tasbih', isPP: s.sView === 'pp', openPP: sv('pp'),
      openKiblat: sv('kiblat'), openTasbih: sv('tasbih'), backJadwal: () => { this.stopCompass(); set({ compass: false }); this.back(() => sv('jadwal')()); },
      ...(() => {
        this.kQibla = qibla;
        const rel = ((qibla - s.heading + 540) % 360) - 180, kDiff = Math.abs(Math.round(rel)), kInfo = !(s.compass && !s.kGot) && !(!s.compass && s.kAsk), kOk = kDiff <= 4 && kInfo, kNear = kDiff <= 20;
        const C = 2 * Math.PI * 118, P8 = ['utara', 'timur laut', 'timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut'];
        const card = [['utara', 0], ['timur', 90], ['selatan', 180], ['barat', 270], ['utara', 360]].reduce((m, x) => Math.abs(qibla - x[1]) < Math.abs(qibla - m[1]) ? x : m);
        const off = qibla - card[1];
        const guide = Math.abs(off) < 3 ? 'Hadap lurus ke ' + card[0] + '.' : 'Hadap ke ' + card[0] + ', lalu serong ' + Math.abs(off) + '° ke ' + (off > 0 ? 'kanan' : 'kiri') + '.';
        return { heading: s.heading, dialRot: -s.hCont, dialEase: s.kAnim ? '1.1s cubic-bezier(.3,1.2,.4,1)' : this.kDrag ? '0s' : s.compass ? '.2s linear' : '.12s linear',
          kDown: (e) => this.kDown(e), kMove: (e) => this.kMove(e), kUp: () => this.kUp(),
          autoKiblat: () => this.startCompass(),
          kBg: kOk ? 'radial-gradient(circle at 50% 30%, #4A7E6C, #24443B)' : 'radial-gradient(circle at 50% 30%, #3E4A57, #222A33)', kPointer: kOk ? '#E3CD9A' : '#FFFFFF', kCls: kOk ? 'pop' : '', kFg: kOk ? '#0A4536' : '#101814',
          kOk, kNotOk: !kOk, kLeft: !kOk && rel < 0, kRight: !kOk && rel > 0,
          kRel: Math.round(rel), kArc: (kDiff / 360 * C).toFixed(1) + ' ' + C.toFixed(1), kArcRot: -90 + Math.min(0, rel), kArcCol: kNear ? '#E3CD9A' : 'rgba(255,255,255,.55)',
          kDeg: kDiff + '°', kTurn: kNear ? 'Sedikit lagi ke ' + (rel < 0 ? 'kiri' : 'kanan') : 'Putar ke ' + (rel < 0 ? 'kiri' : 'kanan'),
          kStatus: kOk ? 'Sudah menghadap kiblat' : 'Putar ' + kDiff + '° ke ' + (rel < 0 ? 'kiri' : 'kanan'),
          kHint: s.compass && !s.kGot ? 'Pegang HP datar sebentar…' : !s.compass && s.kAsk ? 'Izinkan kompas agar arah ikut gerakan HP' : kOk ? 'Ka\'bah tepat di depanmu. Silakan sholat.' : s.compass ? 'Putar badan pelan-pelan, ikuti panah' : 'Putar lingkaran dengan jari sampai U menunjuk utara',
          kWait: s.compass && !s.kGot, kAskOn: !s.compass && s.kAsk, kArrowOn: !kOk && kInfo,
          kNoComp: s.kNoComp && !s.compass, kInfoOn: kInfo,
          kMode: s.compass ? (s.kGot ? 'Kompas aktif' : 'Mencari arah…') : s.kAsk ? 'Kompas belum aktif' : 'Mode manual', kModeDot: s.compass ? (s.kGot ? '#7FD3A8' : '#E3CD9A') : s.kAsk ? '#E3CD9A' : '#C9D1E8',
          kSwitch: s.compass ? 'Putar manual' : s.kAsk ? 'Manual' : 'Pakai kompas', kSwitchAct: () => { if (s.compass || s.kAsk) { this.stopCompass(); set({ compass: false, kAsk: false, kNoComp: false }); } else this.startCompass(); },
          qiblaDeg: qibla, qiblaName: P8[Math.round(qibla / 45) % 8], kCard: card[0], kCardCap: card[0][0].toUpperCase() + card[0].slice(1), kQx: (42 + 30 * Math.sin(qibla * Math.PI / 180)).toFixed(1), kQy: (42 - 30 * Math.cos(qibla * Math.PI / 180)).toFixed(1), kWx: (42 + 30 * Math.sin(card[1] * Math.PI / 180)).toFixed(1), kWy: (42 - 30 * Math.cos(card[1] * Math.PI / 180)).toFixed(1), kKx: (42 + 34 * Math.sin(qibla * Math.PI / 180) - 5).toFixed(1), kKy: (42 - 34 * Math.cos(qibla * Math.PI / 180) - 5).toFixed(1), kRoseRot: qibla, kOffArc: (Math.abs(off) / 360 * 2 * Math.PI * 22).toFixed(1) + ' 200', kOffRot: -90 + Math.min(card[1], qibla), kOffTxt: Math.abs(off) < 3 ? 'lurus' : Math.abs(off) + '° ' + (off > 0 ? 'ke kanan' : 'ke kiri'), kCity: city, kKm: '±' + km.toLocaleString('id-ID'), kGuide: guide,
          qiblaLine: city + ' · ' + qibla + '° dari utara · ±' + km.toLocaleString('id-ID') + " km ke Ka'bah",
          compassBtn: s.compass ? 'Matikan kompas' : 'Pakai kompas HP', kOpenLoc: () => set({ sheet: 'loc' }) };
      })(),
      ...(() => {
        // The latest prayer whose time has come decides the Subuh/Maghrib-only item.
        let lastI = -1; WAJIB.forEach((k, i) => { if (passed(i)) lastI = i; });
        const lastKey = lastI < 0 ? 'isya' : WAJIB[lastI];
        const dz = d.content.filter((c) => c.kind === 'dzikir' && c.group === 'bada-sholat' && (!c.data.after || c.data.after.includes(lastKey)))
          .map((c) => ({ title: c.title, ar: c.arabic || '', lat: c.latin || '', mean: c.translation || '', target: c.data.count || 1, after: c.data.after, src: (c.sources || []).map((x) => ({ label: x.label, grade: x.grade || '', url: x.url || '', link: !!x.url, plain: !x.url })) }));
        if (!dz.length) dz.push({ title: 'Dzikir', ar: '', lat: '', mean: 'Dzikir sedang diperiksa ustadz.', target: 1, src: [] });
        const total = dz.reduce((a, x) => a + x.target, 0), dzIdx = Math.min(s.dzIdx, dz.length - 1), curDz = dz[dzIdx];
        const before = dz.slice(0, dzIdx).reduce((a, x) => a + x.target, 0), dzTotal = s.dzDone ? total : before + s.dzCount;
        const len = curDz.ar.length, multi = curDz.target > 1;
        const goStep = (i) => { vib(6); set({ dzIdx: i, dzCount: 0, dzBump: !s.dzBump }); };
        const next = () => { vibrate([14, 50, 14]); if (dzIdx < dz.length - 1) goStep(dzIdx + 1); else { set({ dzDone: true, dzCount: curDz.target }); bumpActivity((a) => ({ dzikir_bada: (a.dzikir_bada || 0) + 1 })); } };
        const tap = () => { if (s.dzDone) return; const c = s.dzCount + 1; if (c >= curDz.target) next(); else { vib(8); set({ dzCount: c, dzBump: !s.dzBump }); } };
        return { dz: curDz, dzCount: s.dzCount, dzActive: !s.dzDone, dzDone: s.dzDone,
          dzArSize: len > 300 ? '21px' : len > 120 ? '23px' : len > 40 ? '27px' : '46px', dzArLh: len > 40 ? '2' : '1.6', dzLong: len > 300,
          dzMulti: multi, dzSingle: !multi, dzRep: curDz.target + '×', dzStep: (dzIdx + 1) + ' dari ' + dz.length, dzLeft: multi ? (curDz.target - s.dzCount) + ' lagi' : '',
          dzAfterNote: curDz.after ? 'Khusus setelah Subuh dan Maghrib' : '', dzAfterOn: !!curDz.after,
          dzPrevOn: dzIdx > 0 && !s.dzDone, dzPrev: (e) => { if (e) e.stopPropagation(); goStep(dzIdx - 1); }, dzSkip: (e) => { if (e) e.stopPropagation(); next(); },
          dzCardTap: () => { if (multi) tap(); },
          dzOffset: (188.5 * (1 - s.dzCount / curDz.target)).toFixed(1), dzMiniOffset: (125.7 * (1 - dzTotal / total)).toFixed(1),
          dzSub: dzOk ? 'Selesai hari ini' : "Ba'da sholat · " + Math.round(dzTotal / total * 100) + '%', dzShort: dzOk ? 'Selesai' : Math.round(dzTotal / total * 100) + '%',
          dzSteps: dz.map((x, i) => ({ bg: s.dzDone || i < dzIdx ? '#0E5E4A' : i === dzIdx ? '#7FC4A8' : '#DCDDD6' })),
          tapClass: s.dzBump ? 'tA' : 'tB', tap: (e) => { if (e) e.stopPropagation(); tap(); },
          dzReset: () => set({ dzIdx: 0, dzCount: 0, dzDone: false }) };
      })(),
      mosqueY: (y * 0.15).toFixed(1),
      setScroll: (el) => { this.el = el; },
      onScroll: (e) => { this.trackReading(); this.carFix(); const ct = e.currentTarget, v = ct.scrollTop, dy = v - (this.lastY || 0); this.lastY = v; this.atEnd = v + ct.clientHeight >= ct.scrollHeight - 12; if (Math.abs(dy) > 2) this.dir = dy; if (this.raf) return; this.raf = requestAnimationFrame(() => { this.raf = null; const sst = this.state; this.setState({ y: this.lastY, navMin: this.lastY < 60 || this.atEnd ? false : this.dir > 0 ? true : this.dir < 0 ? false : sst.navMin }); }); },
      navMax: s.navMin ? '232px' : '310px', navH: s.navMin ? '54px' : '64px',
      toggleFab: () => { vib(8); set({ fab: !s.fab }); }, closeFab: () => set({ fab: false }),
      setRoot: (el) => { this.rootEl = el; }, setLayer: (el) => { this.ml = el; }, rootCls: s.seOn ? 'se' : '',
      heroZoom: 1, heroFade: (1 - clamp(y / 330) * 0.45).toFixed(2), greetOp: (1 - clamp(y / 110)).toFixed(2), greetY: (-y * 0.5).toFixed(1),
      qKiblat: () => this.seGo('kiblat', go('sholat', { sView: 'kiblat' })), qDzikir: () => this.seGo('dzikir', go('sholat', { sView: 'tasbih' })),
      qSedekah: () => this.seGo('sedekah', go('catatan', { seg: 1 })), qKhatam: () => this.seGo('khatam', go('quran', { qView: 'list' })), qPuasa: go('sholat', { sView: 'puasa', fmOff: 0 }),
      r1: (364.4 * (1 - sholatN / 5)).toFixed(1), r2: (276.5 * (1 - tilN / TIL_TARGET)).toFixed(1), r3: (188.5 * (1 - belN / belTarget)).toFixed(1),
      dayRing: (163.4 * (1 - dayFrac)).toFixed(1),
      ...(() => {
        const L = segInfo(), firstO = Math.max(0, L.findIndex((r) => !r.done)), sel = s.segSel === null ? firstO : s.segSel, f = L[sel], o = {};
        const nm = toLog >= 0 ? sholatNames[toLog] : PRAYER_LABEL[d.next.key];
        const hints = [sholatN < 5 ? (toLog >= 0 ? nm + ' belum dicatat. Ketuk bila sudah sholat.' : 'Berikutnya ' + nm + ' ' + hhmm(d.next.at) + '.') : 'Lima waktu terjaga hari ini.', tilN < TIL_TARGET ? (TIL_TARGET - tilN) + ' ayat lagi. Lanjut ' + lastSurahName + ' ayat ' + nextAyat + '.' : 'Target tilawah tercapai.', belN < belTarget ? (cur ? 'Lanjut: ' + cur.title + ' (' + cur.data.minutes + ' menit).' : 'Semua pelajaran selesai.') : 'Target belajar hari ini tercapai.', dzOk ? "Dzikir ba'da sholat selesai." : '33 tasbih, 33 tahmid, 33 takbir, 1 tahlil.', sedOk ? 'Tercatat. Semoga diterima.' : 'Catatan pribadi, nominal bebas.'];
        const btns = [sholatN < 5 ? (toLog >= 0 ? 'Catat ' + nm : 'Belum waktunya') : 'Selesai', tilN < TIL_TARGET ? 'Lanjut baca' : 'Selesai', belN < belTarget ? 'Mulai belajar' : 'Selesai', dzOk ? 'Batalkan' : 'Buka penghitung', sedOk ? 'Batalkan' : 'Tandai sudah'];
        const acts = [L[0].act, L[1].act, L[2].act, dzOk ? L[3].act : () => this.seGo('dzikir', go('sholat', { sView: 'tasbih' })), sedToday ? () => go('catatan', { seg: 1 })() : L[4].act];
        const seg = 62 * 2 * Math.PI / 5, gap = 16;
        L.forEach((r, i) => { const on = i === sel; o['sgW' + i] = on ? 17 : 12; o['sgRot' + i] = (-90 + i * 72 + (gap / 2) / (62 * 2 * Math.PI) * 360 * 1.0 + 4).toFixed(1); o['sgHit' + i] = (-90 + i * 72).toFixed(1); o['sgCol' + i] = r.color; o['sgOp' + i] = on ? 1 : 0.55; o['sgDash' + i] = Math.max(0.01, (seg - gap - 2) * r.pct).toFixed(1); });
        o.sgTrack = (seg - gap - 2).toFixed(1);
        o.selLabel = f.label; o.selCol = f.color; o.selValue = f.value; o.selHint = hints[sel]; o.selBtn = btns[sel]; o.selAct = acts[sel];
        o.selBtnBg = f.done ? '#F1F4F2' : '#2F6F5A'; o.selBtnFg = f.done ? '#3B4640' : '#FFFFFF'; o.selCls = s.segSel === null ? '' : (s.bumpKey ? 'tA' : 'tB');
        o.todaySum = L.filter((r) => r.done).length + ' dari 5 selesai';
        // ---- redesigned "Hari ini" card: one number, 5 capsules, rows with a clear action each
        const doneN = L.filter((r) => r.done).length;
        o.tdCount = doneN; o.tdMsg = doneN >= 5 ? 'MasyaAllah, semua target hari ini tercapai.' : doneN === 0 ? 'Mulai dari yang paling dekat waktunya.' : (5 - doneN) + ' lagi untuk hari ini. Sedikit tapi rutin.';
        o.tdCaps = L.map((r) => ({ w: Math.round(Math.min(1, r.pct) * 100) + '%', c: r.color }));
        const TINT = ['#E4EEE9', '#E6EFEA', '#F2EDE2', '#E9F0EC', '#F4EEE2'];
        const ICN = [IC.clock, IC.book, 'M3 9l9-5 9 5-9 5zM7 11v5c3 2 7 2 10 0v-5', IC.ring, IC.coin];
        const nxt = PRAYER_LABEL[d.next.key] + ' ' + hhmm(d.next.at);
        const subs = [null, tilN >= TIL_TARGET ? 'Target tercapai · ' + tilN + ' ayat' : tilN + '/' + TIL_TARGET + ' ayat · lanjut ' + lastSurahName + ' ' + nextAyat, belN >= belTarget ? 'Target tercapai · ' + belN + ' menit' : belN + '/' + belTarget + ' menit' + (cur ? ' · ' + cur.title : ''), dzOk ? "Dzikir ba'da sholat selesai" : '33 tasbih · 33 tahmid · 33 takbir', sedOk ? 'Tercatat hari ini' : 'Catatan pribadi, nominal bebas'];
        const btnL = [toLog >= 0 ? 'Catat ' + sholatNames[toLog] : '', 'Baca', 'Mulai', 'Mulai', 'Catat'];
        const firstOpenRow = L.findIndex((r, i) => !r.done && !(i === 0 && toLog < 0));
        o.tdRows = L.map((r, i) => {
          const isS = i === 0, wait = isS && !r.done && toLog < 0, canUndo = i >= 3 && r.done;
          return { label: r.label, tint: TINT[i], col: r.color, icon: ICN[i], isS, notS: !isS, sub: subs[i] || '',
            dots: isS ? WAJIB.map((k, j) => { const dn = doneSet.has(k), ps = passed(j); return { t: ['S', 'D', 'A', 'M', 'I'][j], bg: dn ? r.color : '#FFFFFF', fg: dn ? '#FFFFFF' : ps ? '#A0663C' : '#A3AAA5', bd: dn ? r.color : ps ? '#E8C9A8' : '#E2E5E0', aria: sholatNames[j] + (dn ? ' sudah dicatat' : ps ? ' belum dicatat' : ' belum waktunya'), tap: (e) => { if (e) e.stopPropagation(); if (!ps && !dn) { toast('Belum masuk waktu ' + sholatNames[j]); return; } vib(8); this.setPrayer(k, !dn); bump({}, dn ? '' : 'Sholat ' + sholatNames[j] + ' tercatat'); } }; }) : [],
            btnBg: i === firstOpenRow ? '#2F6F5A' : '#E4EEE9', btnFg: i === firstOpenRow ? '#FFFFFF' : '#2F6F5A',
            doneOn: r.done, btnOn: !r.done && !wait, waitOn: wait, waitT: nxt, btn: btnL[i], aria: (r.done ? 'Selesai: ' : '') + r.label,
            act: (e) => { if (e) e.stopPropagation(); acts[i](); },
            doneTap: (e) => { if (e) e.stopPropagation(); if (canUndo) acts[i](); }, doneCur: canUndo ? 'pointer' : 'default' };
        });
        o.todayRows = L.map((r, i) => ({ label: r.label, color: r.color, value: r.value, pct: Math.round(r.pct * 100) + '%', cls: r.done ? 'pop' : '', labelFg: r.done ? '#5B6660' : '#101814', aria: (r.done ? 'Selesai: ' : 'Catat ') + r.label, bd: r.done ? r.color : '#E2E5E0', bg: r.done ? r.color : '#FFFFFF', fg: r.done ? '#FFFFFF' : '#3B4640', icon: r.done ? IC.check : IC.plus, rowBg: i === sel ? '#F4F6F3' : 'transparent', pick: () => set({ segSel: i }), actStop: (e) => { if (e) e.stopPropagation(); set({ segSel: i }); acts[i](); } }));
        return o; })(),
      dayCls: s.bumpKey ? 'tA' : 'tB', dayPct: Math.round(dayFrac * 100) + '%', dayMsg: dayFrac >= 1 ? 'MasyaAllah, semua target tercapai' : todayDone + ' dari 5 selesai · ketuk + untuk mencatat',
      navDown: (e) => this.navDown(e), navMove: (e) => this.navMove(e), navUp: (e) => this.navUp(e), navCancel: () => this.navCancel(),
      navScale: s.navPress ? 1.04 : 1,
      refOn: !!s.refUrl, refY: s.refUrl ? '0%' : '105%', refDim: s.refUrl ? 1 : 0, refEvents: s.refUrl ? 'auto' : 'none', refSrc: s.refUrl || 'about:blank',
      refTitle: s.refLabel || 'Rujukan', refHost: s.refUrl ? s.refUrl.replace(/^https:\/\/(www\.)?/, '').replace(/\/.*$/, '') : '', refLoading: !!s.refUrl && !s.refLoaded,
      refClose: () => set({ refUrl: null }), refLoad: () => { if (s.refUrl) this.setState({ refLoaded: true }); },
      refOpenOut: () => { if (s.refUrl) window.open(s.refUrl, '_blank', 'noopener'); },
      closeHold: () => set({ holdIdx: null }), stopProp: (e) => { e.stopPropagation(); }, holdDim: s.holdIdx === null ? 0 : 1, holdEvents: s.holdIdx === null ? 'none' : 'auto', holdSc: s.holdIdx === null ? 0.6 : 1,
      holdLeft: hL + 'px', holdOrigin: (hC - hL).toFixed(0) + 'px 110%', holdTitle: holdMap[hI][0],
      holdItems: holdMap[hI][1].map((h) => ({ label: h[0], icon: h[2], go: () => { set({ holdIdx: null }); h[1](); } })),
      fabDim: s.fab ? 1 : 0, fabEvents: s.fab ? 'auto' : 'none', fabRot: s.fab ? '135deg' : '0deg', fabBg: s.fab ? '#101814' : 'rgba(255,255,255,.64)', fabFg: s.fab ? '#FFFFFF' : '#0E5E4A',
      fabItems: [['Catat sholat', () => { set({ fab: false }); logPrayer(); }, '#2F6F5A', IC.check], ['Catat sedekah', go('catatan', { seg: 1 }), '#5E8C78', IC.coin], ['Setoran kurban', go('catatan', { seg: 2 }), '#A88B55', IC.box], ['Catat puasa', go('sholat', { sView: 'puasa', fmOff: 0, sheet: 'fast', fastSel: null }), '#4A5A66', IC.moon]].map((f, i) => ({ label: f[0], go: f[1], bg: f[2], icon: f[3], op: s.fab ? 1 : 0, ty: s.fab ? '0px' : '18px', sc: s.fab ? 1 : 0.7, delay: s.fab ? ((3 - i) * 45) + 'ms' : '0ms' })),
      isHome: s.tab === 'home', isMap: s.tab === 'belajar' && s.bView === 'map', isLesson: isLesson, isQuranList: s.tab === 'quran' && s.qView === 'list', isSurah: isSurah, isSholat: s.tab === 'sholat', isCatatan: s.tab === 'catatan', isProfil: s.tab === 'profil',
      titleOpacity: (1 - clamp(y / 70)).toFixed(2), titleScale: (1 - clamp(y / 70) * 0.08).toFixed(3),
      heroY: (y * 0.35).toFixed(1), heroScale: (1 + clamp(y / 400) * 0.12).toFixed(3), sunY: (y * 0.6).toFixed(1),
      hdrOpacity: isLesson ? 0 : clamp((y - (isSurah ? 140 : s.tab === 'home' ? 190 : 40)) / 70).toFixed(2), hdrY: isLesson ? -60 : (clamp((y - (isSurah ? 140 : s.tab === 'home' ? 190 : 40)) / 70) * 12 - 12).toFixed(1),
      hdrTitle: isSurah ? sInfo[0] + ' · ' + readCount + '/' + sInfo[2] + ' ayat' : s.tab === 'home' ? PRAYER_LABEL[d.next.key] + ' ' + hhmm(d.next.at) + ' · ' + dur(secs) + ' lagi' : titles[s.tab],
      showNav: !isLesson && !isSurah && !(s.tab === 'sholat' && s.sView === 'tasbih'),
      scrollPb: isSurah ? ((st.readMode || 'belajar') === 'mushaf' ? '20px' : s.playAyat !== null && s.playAyat !== undefined ? '120px' : '40px') : '130px',
      bubbleLeft: 'calc(4px + ' + tabIdx + ' * (100% - 8px) / 4)',
      nav: tabs.map((t, ti) => ({ label: t[1], icon: icons[t[0]], go: (e) => { if (e && e.detail !== 0) return; navGo(ti); }, ...(() => { const on = s.scrubIdx !== null ? s.scrubIdx === ti : s.tab === t[0], mn = s.navMin; return { flex: on ? (mn ? '1' : '1.9') : '1', op: 1, bg: on ? 'rgba(14,94,74,.14)' : 'transparent', color: on ? '#0E5E4A' : '#4A5550', iconClass: on ? (s.navBump ? 'bA' : 'bB') : '', fill: on ? 'currentColor' : 'none', labelW: on && !mn ? '80px' : '0px', labelOp: on && !mn ? 1 : 0, dot: t[0] === 'belajar' && !on && !(d.act.lessons > 0) ? 1 : 0 }; })() })),
      streak: streak, tahap1: tahap1, sholatN: sholatN,
      dayDots: times.map((t, i) => ({ name: t[0], bg: doneSet.has(WAJIB[i]) ? '#FFFFFF' : i === nextIdx ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.3)' })),
      week: ['S', 'S', 'R', 'K', 'J', 'S', 'M'].map((dn, i) => { const a = actBy.get(weekDates[i]), done = !!a && (a.learn_minutes > 0 || a.lessons > 0 || a.ayat > 0), isT = i === todayWi; return { d: dn, bg: done ? '#E3CD9A' : 'rgba(255,255,255,.14)', ring: isT ? '0 0 0 2px rgba(227,205,154,.7)' : 'none', cls: isT ? 'pulseDot' : '' }; }),
      streakDeg: s.streakFlip ? '180deg' : '0deg', flipStreak: () => { vib(6); set({ streakFlip: !s.streakFlip }); },
      lessonDots: (cur ? cur.data.units.slice(0, 3) : []).map((u, i) => ({ ar: u.ar, y: glyphShift(u.ar, 16), bg: i === 0 ? '#2F6F5A' : '#F1F4F2', fg: i === 0 ? '#FFFFFF' : '#5B6660' })),
      ...(() => { const g = cur && cur.data.units[0] ? cur.data.units[0].ar : 'ق', n = g.replace(/[\u064B-\u065F\u0670\s]/g, '').length, px = n <= 1 ? 44 : n === 2 ? 34 : n === 3 ? 27 : 22; return { lessonGlyph: g, lessonGlyphPx: px + 'px', lessonGlyphY: glyphShift(g, px) }; })(), curTahap, curTahapName: tahapInfo.title, lessonTitle: cur ? cur.title : 'Semua pelajaran selesai', lessonMin: cur ? cur.data.minutes : 0,
      tahapPctW: Math.max(3, tahap1) + '%', tahapPctT: tahap1 + '% tahap ini', tEditT: () => { vib(4); set({ sheet: 'target' }); }, tEditLabel: 'Ubah',
      tahapHint: cur ? 'lanjut ' + cur.data.minutes + ' menit lagi' : 'selesai, alhamdulillah',
      lessonRing: (157.1 * (1 - tahap1 / 100)).toFixed(1),
      juzShort: juz.toFixed(1).replace('.', ','),
      juzCells: juzSize.map((n, i) => ({ bg: juzRead[i] >= n ? '#2F6F5A' : juzRead[i] > 0 ? '#9DBFAF' : '#EEF0EC' })),
      khatamHint: '± ' + pagesPerDay + ' halaman/hari sampai Ramadhan',
      sedCls: s.bumpKey ? 'tA' : 'tB',
      sedBars: (() => { const wk = [0, 0, 0, 0]; sedMonth.forEach((r) => { wk[Math.min(3, Math.floor((+r.date.slice(8) - 1) / 7))] += r.amount; }); const mx = Math.max(50000, ...wk); const cw = Math.min(3, Math.floor((now.getDate() - 1) / 7)); return wk.map((v, i) => ({ l: 'M' + (i + 1), h: Math.max(4, Math.round(v / mx * 34)) + 'px', bg: i === cw ? '#C4A877' : '#E8E1CF' })); })(),
      sedQuick: [10000, 20000, 50000].map((n) => ({ label: '+' + (n / 1000) + 'rb', add: () => { vib(8); set({ bumpKey: !s.bumpKey }); this.addSedekah(n, 3); toast('Tercatat ' + rp(n)); } })),
      openLesson: () => this.seGo('lesson', startLesson), goKhatam: go('quran', { qView: 'list' }), goTilawah: () => this.openSurah(lastSurah, nextAyat), lastSurahName, nextAyat, goSedekah: go('catatan', { seg: 1 }), goQuran: () => this.back(() => go('quran', { qView: 'list' })()), goQuranList: () => { stopAudio(); go('quran', { qView: 'list' })(); },
      goSurah: () => { const nx = nextLesson(lessons, doneL, startTahap); if (nx) this.startLessonFor(nx); else go('belajar', { bView: 'map' })(); },
      khatamPct: khPct.toFixed(khPct < 10 ? 1 : 0).replace('.', ',') + '%', khatamOffset: (163.4 * (1 - khPct / 100)).toFixed(1), juzText: juz.toFixed(1).replace('.', ',') + ' juz', ayatToday: ayatToday,
      kurbanPct: kPct + '%', sedekahText: st.hideAmounts ? 'Rp •••••' : rp(sedekah), kurbanText: st.hideAmounts ? 'Rp •••••' : rp(kurban), ringOffset: (163.4 * (1 - kPct / 100)).toFixed(1),
      journeyPct: (lessons.length ? Math.round(lessonsDone / lessons.length * 100) : 0) + '%', journeyOff: (226.2 * (1 - (lessons.length ? lessonsDone / lessons.length : 0))).toFixed(1),
      ...(() => { const full = ['Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu', 'Minggu'], D = weekDates.map((dt, i) => [['S', 'S', 'R', 'K', 'J', 'S', 'M'][i], (actBy.get(dt) || {}).learn_minutes || 0]), mx = Math.max(8, ...D.map((x) => x[1]));
        return { bDays: D.map((x, i) => ({ d: x[0], aria: full[i] + ' ' + x[1] + ' menit', h: Math.max(6, Math.round(x[1] / mx * 52)) + 'px', bg: i === s.bDay ? '#E3CD9A' : i === todayWi ? 'rgba(227,205,154,.55)' : 'rgba(255,255,255,.18)', fg: i === s.bDay ? '#E3CD9A' : '#CFE0D8', pick: () => { vib(4); set({ bDay: i, bumpKey: !s.bumpKey }); } })), bDayText: full[s.bDay] + ': ' + (D[s.bDay][1] ? D[s.bDay][1] + ' menit' : s.bDay >= todayWi ? 'belum' : 'libur, tidak apa'), bDayCls: s.bumpKey ? 'tA' : 'tB' }; })(),
      lessonsDone: lessonsDone, accuracy: accuracy, minutes: totalMin,
      tahapList: TAHAP.map((t, i) => { const no = i + 1, p = tahapPct(no), open = tahapUnlocked(no, lessons, doneL, startTahap), isCur = no === curTahap, L = inTahap(no); return { lineOp: i === 5 ? 0 : 1, nodeCls: isCur ? 'pulseNode' : '', nodeBg: open ? '#2F6F5A' : '#EEF0EC', nodeFg: open ? '#FFFFFF' : '#8E9590', nodeSh: open ? '0 8px 18px rgba(47,111,90,.3)' : 'none', lockD: open ? 'none' : 'block', noD: open ? 'block' : 'none', barD: open ? 'block' : 'none', pctW: p + '%', se: isCur ? 'lesson' : '', no: no, name: t.title, sub: t.sub, offset: (163.4 * (1 - p / 100)).toFixed(1), opacity: open ? 1 : 0.55, indent: '0px', tag: p >= 100 ? 'Selesai' : isCur ? 'Lanjut' : open ? 'Buka' : 'Terkunci', tagBg: open ? '#2F6F5A' : '#EDEDE8', tagFg: open ? '#FFFFFF' : '#5B6660', open: open ? () => { const l = L.find((x) => !doneL.has(x.id)) || L[0]; isCur ? this.seGo('lesson', () => this.startLessonFor(l)) : this.startLessonFor(l); } : () => toast('Selesaikan tahap sebelumnya dulu') }; }),
      closeLesson: () => { if (this.mr && this.mr.state === 'recording') this.mr.stop(); stopAudio(); set({ recording: false, playing: false }); this.back(() => { top(); set({ bView: 'map', y: 0 }); }); },
      lessonToMap: () => { top(); if (this.mr && this.mr.state === 'recording') this.mr.stop(); stopAudio(); set({ bView: 'map', y: 0, recording: false, playing: false }); },
      lessonPct: (progress * 100).toFixed(0) + '%',
      isLearn: s.stage === 'learn', isQuiz: s.stage === 'quiz', isResult: s.stage === 'result',
      stepNo: s.step + 1, stepTotal: units.length, stepWord: isT1 ? 'Huruf' : 'Bacaan', letter: { ar: unit.ar, size: glyphSize(unit.ar, 150, 54), name: unit.latin, tip: unit.note || (isT1 ? 'Dengar contoh, lalu tirukan bunyi huruf ' + unit.latin : 'Dibaca "' + unit.latin + '"') }, learnTitle: isT1 ? 'Kenali huruf ' + unit.latin : 'Baca: ' + unit.latin,
      playing: s.playing, notPlaying: !s.playing, play: () => { if (s.sheet === 'rule') { if (s.ruleAyah) playAudio(ayahAudio(s.ruleAyah)).then((a) => { if (!a) toast('Audio butuh internet'); }); else toast('Ketuk kata berwarna di ayat untuk mendengar contohnya'); return; } if (unit.audio) { set({ playing: true }); playAudio(unit.audio, () => this.setState({ playing: false })); } else { set({ playing: true }); const ok = speakArabic(LETTER_NAME[(unit.ar || '').trim()] || unit.ar, () => this.setState({ playing: false })); if (!ok || !hasArabicVoice()) { toast('HP ini belum punya suara bahasa Arab'); } else if (!this.ttsToast) { this.ttsToast = true; toast('Suara sementara dari HP. Rekaman ustadz menyusul.'); } } },
      recording: s.recording, recordLabel: s.recording ? 'Berhenti merekam' : 'Rekam suaramu',
      recordDot: s.recording ? '24px' : '30px', recordRadius: s.recording ? '6px' : '50%',
      record: () => this.recToggle(),
      replay: () => { if (s.recorded && this.recUrl) { set({ playing: true }); playAudio(this.recUrl, () => this.setState({ playing: false })); } },
      replayBg: s.recorded ? '#E4F1EB' : '#EDEDE8', replayFg: s.recorded ? '#0E5E4A' : '#8E9590',
      recordHint: s.recording ? 'Merekam… ketuk lagi untuk berhenti' : s.recorded ? 'Tersimpan di HP. Putar dan bandingkan dengan contoh.' : 'Dengar contoh, lalu tirukan dan rekam suaramu',
      nextLabel: s.step < units.length - 1 ? (isT1 ? 'Huruf berikutnya' : 'Bacaan berikutnya') : 'Lanjut ke kuis',
      next: () => { if (this.mr && this.mr.state === 'recording') this.mr.stop(); if (s.step < units.length - 1) { set({ step: s.step + 1, recorded: false, recording: false, playing: false }); this.loadRec(lesson.id + ':' + (s.step + 1)); } else set({ stage: 'quiz', qIdx: 0, pick: null, firstTry: true, recording: false }); },
      qNo: s.qIdx + 1, qTotal: qTotal, qTarget: qT.latin, quizQ: isT1 ? 'Mana huruf ' + qT.latin + '?' : 'Mana bacaan "' + qT.latin + '"?',
      quiz: qq.opts.map((li) => { const l = units[li], picked = s.pick === l.ar, ok = l.ar === qT.ar; return { ar: l.ar, size: glyphSize(l.ar, 60, 26), name: l.latin, pick: () => { if (right) return; vib(ok ? 8 : 20); set({ pick: l.ar, score: s.score + (ok && s.firstTry ? 1 : 0), firstTry: ok ? s.firstTry : false }); }, border: picked ? (ok ? '#0E5E4A' : '#D93A2B') : '#FFFFFF', bg: picked ? (ok ? '#E4F1EB' : '#FCEAE8') : '#FFFFFF' }; }),
      quizRight: right,
      quizMsg: s.pick === null ? 'Pilih salah satu' : right ? 'Benar, itu ' + (isT1 ? 'huruf ' : '') + qT.latin : 'Belum tepat, coba lagi ya',
      quizBg: s.pick === null ? '#EDEDE8' : right ? '#E4F1EB' : '#FCEAE8', quizColor: s.pick === null ? '#5B6660' : right ? '#0A4536' : '#A62B1F',
      nextQLabel: s.qIdx < qTotal - 1 ? 'Soal berikutnya' : 'Lihat hasil',
      nextQ: () => { if (s.qIdx < qTotal - 1) set({ qIdx: s.qIdx + 1, pick: null, firstTry: true }); else { const ms = Date.now() - s.t0, mins = Math.max(1, Math.min(lesson.data.minutes + 5, Math.round(ms / 60000))); set({ stage: 'result', lessonTime: Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0') }); completeLesson(lesson, Math.round(s.score / qTotal * 100), mins); } },
      scoreText: s.score + '/' + qTotal, scoreOffset: (163.4 * (1 - s.score / qTotal)).toFixed(1), recCount: s.recCount,
      unitsN: units.length, unitsLabel: isT1 ? 'huruf baru' : 'bacaan baru', lessonTime: s.lessonTime,
      tomorrowText: (() => { const nx = nextLesson(lessons, doneL, startTahap); return nx ? 'Berikutnya: ' + nx.title + '.' : 'Semua tahap selesai, alhamdulillah.'; })(),
      resultCta: (() => { const nx = nextLesson(lessons, doneL, startTahap); return nx ? 'Lanjut: ' + nx.title : 'Kembali ke peta'; })(),
      // ---- quran
      juzStrip: juzSize.map((n, i) => ({ h: juzRead[i] >= n ? '18px' : juzRead[i] > 0 ? '12px' : '8px', bg: juzRead[i] >= n ? '#E3CD9A' : juzRead[i] > 0 ? 'rgba(227,205,154,.6)' : 'rgba(255,255,255,.16)' })),
      nextAyat: nextAyat, lastSurahName, tilawahDays, pagesPerDay: '± ' + pagesPerDay,
      goSurah2: () => this.seGo('surah', () => this.openSurah(lastSurah, nextAyat)),
      qSegX: 'calc(' + s.qSeg + ' * 100%)', qSegs: ['Surah', 'Juz', 'Tersimpan'].map((l, i) => ({ label: l, fg: i === s.qSeg ? '#101814' : '#5B6660', go: () => { vib(4); set({ qSeg: i }); } })),
      qRows: (() => {
        const mkRow = (no, name, sub, ar, pct, open, se) => ({ no: no, name: name, sub: sub, ar: ar, pct: pct + '%', open: open, se: se || '', badgeBg: pct >= 100 ? '#2F6F5A' : '#F4F6F3', badgeBd: pct >= 100 ? '#2F6F5A' : '#C9D6CF', badgeFg: pct >= 100 ? '#FFFFFF' : '#2F6F5A' });
        const sPct = (n) => { const g0 = globalAyah(n, 1), c = SURAH[n - 1][2]; let r = 0; for (let k = 0; k < c; k++) if (readSet.has(g0 + k)) r++; return Math.round(r / c * 100); };
        if (s.qSeg === 1) return JUZ_START.map((js, i) => { const nx = i < 29 ? JUZ_START[i + 1] : [114, 7]; const endS = nx[1] > 1 ? nx[0] : nx[0] - 1, endA = nx[1] > 1 ? nx[1] - 1 : SURAH[nx[0] - 2][2]; const sub = SURAH[js[0] - 1][0] + ' ' + js[1] + ' – ' + (endS === js[0] ? '' : SURAH[endS - 1][0] + ' ') + endA; return mkRow(i + 1, 'Juz ' + (i + 1) + (i === 29 ? " ('Amma)" : ''), sub, '', Math.round(juzRead[i] / juzSize[i] * 100), () => this.openSurah(js[0], js[1])); });
        if (s.qSeg === 2) {
          const fmtD = (t) => { const d = new Date(t); return d.getDate() + ' ' + MON[d.getMonth()]; };
          const lastRow = st.quranLast ? [mkRow(lastSurah, 'Terakhir dibaca', SURAH[lastSurah - 1][0] + ' ayat ' + nextAyat, names[lastSurah - 1] || '', sPct(lastSurah), () => this.openSurah(lastSurah, nextAyat))] : [];
          const mine = (st.bookmarks || []).map((b) => mkRow(b.s, SURAH[b.s - 1][0] + ' : ' + b.a, 'Disimpan ' + fmtD(b.t), names[b.s - 1] || '', sPct(b.s), () => this.openSurah(b.s, b.a)));
          if (mine.length || lastRow.length) return lastRow.concat(mine);
        }
        if (s.qSeg === 2) return [[2, 255, 'Ayat Kursi', 'Al-Baqarah 255'], [2, 285, 'Penutup Al-Baqarah', 'Al-Baqarah 285 – 286'], [18, 1, 'Awal Al-Kahfi', 'Al-Kahfi 1 – 10'], [67, 1, 'Al-Mulk', '30 ayat']].map((b) => mkRow(b[0], b[2], b[3], names[b[0] - 1] || '', sPct(b[0]), () => this.openSurah(b[0], b[1])));
        return SURAH.map((r, i) => { const n = i + 1, p = sPct(n); return mkRow(n, r[0], (r[3] ? 'Makkiyah' : 'Madaniyah') + ' · ' + r[2] + ' ayat' + (n === lastSurah && p < 100 ? ' · lanjutkan' : ''), names[i] || '', p, () => openSurahSe(n, n === lastSurah ? nextAyat : 1), 'q' + n); }); })(),
      surahAr: names[surahN - 1] || '', surahName: sInfo[0], surahMeta: 'Surat ke-' + surahN + ' · ' + (sInfo[3] ? 'Makkiyah' : 'Madaniyah') + ' · ' + sInfo[2] + ' ayat', surahAyat: sInfo[2],
      readPct: sd ? (readCount / sInfo[2] * 100) + '%' : s.surahErr ? '0%' : '35%', barClass: sd || s.surahErr ? '' : 'loadbar',
      readText: sd ? readCount + ' dari ' + sInfo[2] + ' ayat ditandai dibaca' : s.surahErr ? 'Menunggu koneksi' : 'Menyiapkan ' + sInfo[2] + ' ayat…',
      surahLoading: isSurah && !sd && !s.surahErr && !!s.surahSlow, surahErr: isSurah && !sd && !!s.surahErr,
      loadSub: 'Teks Arab, warna tajwid, dan terjemahan. Setelah sekali dibuka, surat ini tersimpan dan bisa dibaca tanpa internet.',
      retrySurah: () => { vib(6); this.openSurah(surahN); },
      ...(() => { const q = s.qSearch || '', qt = q.trim(), on = !!qt; const names = s.names || [];
        const openAt = (n, a) => () => { vib(5); this.openSurah(n, a); if (a > 1) setTimeout(() => this.setState({ flashAy: null }), 2600); };
        const sr = on ? findSurahs(qt).slice(0, 8) : [], ref = on ? parseRef(qt) : null, R = s.qRes && s.qRes.q === q ? s.qRes : null;
        const hits = R ? R.hits : [], busy = on && (!R || R.busy), searched = R ? R.searched || 0 : 0;
        const textable = qt.length >= 3 && !/^\d+$/.test(qt);
        return { qsVal: q, qsOn: on, qsOff: !on,
          onQSearch: (e) => { const v = e.target.value; set({ qSearch: v }); if (v.trim().length >= 2) this.runSearch(v); },
          qsClear: () => { vib(4); set({ qSearch: '', qRes: null }); },
          qsChips: [['Yasin', 'yasin'], ['Al-Kahfi', 'kahfi'], ['Al-Mulk', 'mulk'], ['Ayat Kursi', '2:255'], ["Al-Waqi'ah", 'waqiah'], ['sabar', 'sabar']].map((c) => ({ label: c[0], go: () => { vib(4); set({ qSearch: c[1] }); this.runSearch(c[1]); } })),
          qsRefOn: !!ref, qsRefTitle: ref ? SURAH[ref.s - 1][0] + ' ayat ' + ref.a : '', qsRefSub: ref ? 'Surat ke-' + ref.s + ' · buka langsung ke ayat ini' : '', qsRefGo: ref ? openAt(ref.s, ref.a) : () => {},
          qsSurOn: sr.length > 0, qsSur: sr.map((n) => ({ no: String(n), name: SURAH[n - 1][0], sub: SURAH[n - 1][1] + ' · ' + SURAH[n - 1][2] + ' ayat · ' + (SURAH[n - 1][3] ? 'Makkiyah' : 'Madaniyah'), ar: names[n - 1] || '', open: openAt(n, 0) })),
          qsHitOn: hits.length > 0, qsHitHead: hits.length + (R && R.more ? '+' : '') + ' ayat menyebut “' + qt + '”',
          qsHits: hits.map((h) => { const t = h.text, st = h.start; const a0 = st < 0 ? 0 : Math.max(0, st - 60), cut = st < 0 ? '' : t.slice(a0, st); return { ref: SURAH[h.s - 1][0] + ' · ' + h.s + ':' + h.a, ar: h.start < 0 ? h.arabic : '', arOn: h.start < 0, pre: (a0 > 0 ? '…' : '') + cut, mark: st < 0 ? '' : t.slice(st, st + h.len), post: st < 0 ? t.slice(0, 140) + (t.length > 140 ? '…' : '') : t.slice(st + h.len, st + h.len + 110) + (t.length > st + h.len + 110 ? '…' : ''), open: openAt(h.s, h.a) }; }),
          qsBusy: on && textable && busy, qsNote: textable && !busy ? (searched >= 114 ? 'Dicari di seluruh Al-Quran' : 'Dicari di ' + searched + ' surat yang tersimpan di HP ini') : '', qsNoteOn: on && textable && !busy, qsPartial: on && textable && !busy && searched < 114,
          qsEmpty: on && !sr.length && !ref && !hits.length && !(textable && busy),
          qsEmptyText: textable ? 'Coba kata lain, nama surat (mis. “kahfi”), atau nomor ayat seperti “2:255”.' : 'Ketik nama surat, nomor surat, “2:255”, atau kata dalam terjemah (min. 3 huruf).' }; })(),
      ...(() => { const n = s.offSaved || 0, run = !!s.dlRun, full = n >= 114;
        return { offTitle: full ? 'Seluruh Al-Quran tersimpan' : run ? 'Menyimpan Al-Quran…' : 'Baca tanpa internet', offSub: full ? '114 surat siap dibaca offline' + (s.offMB ? ' · ±' + (s.offMB < 10 ? s.offMB.toFixed(1) : Math.round(s.offMB)) + ' MB terpakai' : '') : run ? n + ' dari 114 surat · boleh tetap membaca' : n ? n + ' dari 114 surat sudah tersimpan' : 'Simpan teks Arab, tajwid, terjemah, latin & tafsir',
          offPct: (n / 114 * 100).toFixed(1) + '%', offFull: full, offNotFull: !full, offRunCls: '', offBtn: run ? 'Jeda' : n ? 'Lanjutkan' : 'Simpan', offBtnBg: run ? '#EDEDE8' : '#0E5E4A', offBtnFg: run ? '#3B4640' : '#FFFFFF',
          offTap: () => { vib(6); this.startDownload(); }, offSaveAll: () => { vib(6); go('quran', { qView: 'list' })(); setTimeout(() => this.startDownload(), 300); } }; })(),
      errTitle: s.surahOnline === false ? 'Kamu sedang offline' : sInfo[0] + ' belum bisa dimuat',
      errText: s.surahOnline === false ? sInfo[0] + ' belum tersimpan di HP ini. Begitu internet kembali, surat ini dibuka otomatis.' : 'Server Quran sedang lambat atau tidak merespons. Coba lagi sebentar.',
      errIcon: s.surahOnline === false ? 'M2 8.8a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01M3 3l18 18' : 'M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
      offOn: (s.surahOffline || []).length > 0, offNone: !(s.surahOffline || []).length,
      offList: (s.surahOffline || []).slice(0, 8).map((k) => ({ name: SURAH[k - 1][0], no: String(k), go: () => { vib(4); this.openSurah(k); } })),
      offMore: (s.surahOffline || []).length > 8 ? '+' + ((s.surahOffline || []).length - 8) + ' surat lain' : '',
      ...(() => { const pa = s.playAyat, on = isSurah && sd && pa !== null && pa !== undefined && pa !== 'all'; const L = this.seq || [], i = this.seqI || 0;
        return { plOn: !!on, plTitle: on ? sInfo[0] + ' · ayat ' + (pa + 1) : '', plSub: on ? (L.length > 1 ? 'Ayat ' + (i + 1) + ' dari ' + L.length : 'Satu ayat') + ' · ' + (QARI.find((q) => q.id === (st.qari || 'ar.alafasy')) || QARI[0]).name : '', plPct: on && L.length ? ((i + 1) / L.length * 100) + '%' : '0%',
          plPrevOp: on && L.length > 1 && i > 0 ? 1 : 0.35, plNextOp: on && L.length > 1 && i < L.length - 1 ? 1 : 0.35,
          plPrev: () => { if (L.length > 1 && i > 0) { vib(4); stopAudio(); this.playSeq(L, i - 1); } }, plNext: () => { if (L.length > 1 && i < L.length - 1) { vib(4); stopAudio(); this.playSeq(L, i + 1); } },
          plStop: () => { vib(5); stopAudio(); this.seq = null; set({ playAyat: null }); } }; })(),
      bHintOn: !(st.coachSeen || {}).belajarHint, bHintClose: () => { vib(4); setS({ coachSeen: Object.assign({}, st.coachSeen, { belajarHint: true }) }); },
      ...(() => { const T = LOAD_TIPS, k = (s.tipIdx || 0) % T.length; return { tip: T[k], tipKey: 'tip' + (s.tipIdx || 0), nextTip: () => { vib(4); clearInterval(this.tipT); set({ tipIdx: (s.tipIdx || 0) + 1 }); }, tipDots: T.map((_, i) => ({ w: i === k ? '18px' : '5px', bg: i === k ? '#A88B55' : 'rgba(168,139,85,.3)' })) }; })(),
      skel: [{ a: '86%', b: '54%', c: '64%', op: 1 }, { a: '72%', b: '40%', c: '48%', op: .7 }, { a: '90%', b: '62%', c: '58%', op: .45 }],
      tajwidOn: st.tajwidOn, trOn: st.translationOn,
      toggleTajwid: () => { setS({ tajwidOn: !st.tajwidOn }); if (!st.tajwidOn && st.mushafStyle !== 'madinah') toast((st.readMode || 'belajar') === 'belajar' ? 'Warna tajwid memakai teks gaya Madinah' : 'Warna tajwid hanya di mode Belajar untuk gaya Indonesia'); }, toggleTr: () => setS({ translationOn: !st.translationOn }),
      tajwidBg: st.tajwidOn ? '#0E5E4A' : '#EDEDE8', tajwidFg: st.tajwidOn ? '#FFFFFF' : '#3B4640', trBg: st.translationOn ? '#0E5E4A' : '#EDEDE8', trFg: st.translationOn ? '#FFFFFF' : '#3B4640',
      playAll: () => { if (!sd) return; if (s.playAyat !== null) { stopAudio(); set({ playAyat: null }); return; } const list = sd.ayahs.map((a, i) => ({ n: a.number, idx: i })); this.setState({ playAyat: 'all' }); this.playSeq(list, 0); },
      readerAr: (st.arabicSize || 30) + 'px', readerArSm: Math.max(20, (st.arabicSize || 30) - 6) + 'px', pinchStart: (e) => this.pinchStart(e), pinchMove: (e) => this.pinchMove(e), pinchEnd: (e) => this.pinchEnd(e),
      ...(() => {
        const M = [['belajar', 'Belajar', 'M12 3l9 4.5-9 4.5-9-4.5L12 3zM6 9.5V15c0 1.5 2.7 3 6 3s6-1.5 6-3V9.5'], ['mushaf', 'Mushaf', 'M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13'], ['hafalan', 'Hafalan', 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z'], ['terjemah', 'Terjemah', 'M4 5h7M7.5 3v2M5.5 5c.5 3 2.5 5.5 5 6.5M9.5 5c-.5 3-2.5 5.5-5 6.5M13 20l4-9 4 9M14.5 17h5']];
        const mode = st.readMode || 'belajar', mi = Math.max(0, M.findIndex((m) => m[0] === mode));
        const HINT = { belajar: 'Warna tajwid, terjemahan, dan tafsir per ayat.', mushaf: 'Per halaman seperti mushaf. Geser untuk membalik, ketuk ayat untuk terjemah dan audio.', hafalan: 'Ayat disamarkan. Ucapkan dulu, lalu ketuk untuk mengintip.', terjemah: 'Fokus memahami makna: terjemahan dulu, lalu ayatnya.' };
        const hafalN = sd ? sd.ayahs.filter((a) => (st.hafal || {})[a.number]).length : 0;
        const selA = sd && s.mSel !== null && s.mSel !== undefined ? sd.ayahs[s.mSel] : null;
        return {
          modes: M.map((m, i) => ({ label: m[1], icon: m[2], fg: i === mi ? '#0E5E4A' : '#5B6660', go: () => { if (i === mi) return; vib(4); setS({ readMode: m[0] }); set({ mSel: null }); if (this.el) this.el.scrollTop = 0; } })),
          modeX: 'calc(' + mi + ' * 100%)', modeHint: HINT[mode],
          mBelajar: mode === 'belajar' && !!sd, mMushaf: mode === 'mushaf' && !!sd, notMushaf: mode !== 'mushaf', notMushafReady: mode !== 'mushaf' && !!sd, toolsOn: !!s.mTools, toolsFg: s.mTools ? '#0E5E4A' : '#101814', toggleTools: () => { vib(4); set({ mTools: !s.mTools }); },
          bookH: 'calc(var(--adwam-h, 844px) - ' + (s.mTools ? 300 : 250) + 'px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))', mHafalan: mode === 'hafalan' && !!sd, mTerjemah: mode === 'terjemah' && !!sd, skelMushaf: mode === 'mushaf', showAyat: !!sd,
          arSmaller: () => { vib(4); setS({ arabicSize: Math.max(22, (st.arabicSize || 30) - 2) }); }, arBigger: () => { vib(4); setS({ arabicSize: Math.min(48, (st.arabicSize || 30) + 2) }); }, sizeBarOn: !!s.mTools && mode !== 'mushaf',
          hafalN, hafalPct: sd ? (hafalN / sd.ayahs.length * 100) + '%' : '0%', hfAllLabel: s.hfShow ? 'Samarkan semua' : 'Tampilkan semua', hfAll: () => { vib(4); set({ hfShow: !s.hfShow, peek: {} }); },
          hasSel: !!selA, selNo: selA ? selA.numberInSurah : '', selTr: selA ? selA.translation : '',
          selRead: selA ? readSet.has(selA.number) : false, selReadLabel: selA && readSet.has(selA.number) ? 'Sudah dibaca ✓' : 'Tandai dibaca',
          selPlayLabel: s.playAyat === s.mSel && s.mSel !== null ? 'Berhenti' : 'Putar',
          closeSel: () => set({ mSel: null }),
        };
      })(),
      ...(() => {
        const kemList = s.kemText && sd && s.kemText.n === sd.number ? s.kemText.list : null, kemOn = !!kemList && st.mushafStyle !== 'madinah', useKem = kemOn && !((st.readMode || 'belajar') === 'belajar' && st.tajwidOn);
        const used = new Set(); const ayat = sd ? sd.ayahs.map((a, i) => {
          const rd = readSet.has(a.number), op = !!s.tafsir[i], tf = item('tafsir.' + surahN + '.' + a.numberInSurah);
          const tk = s.tafsirData && s.tafsirData.n === surahN ? s.tafsirData : null;
          const tKem = tk && tk.list ? tk.list[i] : '', tText = tf ? tf.body || tf.translation : tKem || (tk && tk.err ? 'Tafsir belum bisa dimuat. Periksa internet lalu buka lagi.' : 'Memuat tafsir…');
          const hf = !!(st.hafal || {})[a.number], shown = s.hfShow || !!(s.peek || {})[i], playing = s.playAyat === i, sel = s.mSel === i;
          const words = []; let wcur = null;
          const kemAr = kemOn ? kemList[i] : '';
          if (useKem && kemAr) kemAr.split(' ').forEach((p) => { if (p) words.push({ segs: [{ t: p, r: null }], r: null }); });
          else parseTajweed(a.tajweed).forEach((sg) => { const parts = sg.text.split(' '); parts.forEach((p, k) => { if (k > 0) { if (wcur) words.push(wcur); wcur = null; } if (!p) return; if (!wcur) wcur = { segs: [], r: null }; const r = sg.code && ruleByCode[sg.code]; if (r) { used.add(r.id); if (!SILENT.has(sg.code) && (!wcur.r || SILENT.has(wcur.code))) { wcur.r = r; wcur.code = sg.code; } else if (!wcur.r) { wcur.r = r; wcur.code = sg.code; } } wcur.segs.push({ t: p, r }); }); });
          if (wcur) words.push(wcur);
          return { no: a.numberInSurah, id: a.translation, lat: a.latin, tafsir: tText, tafsirSrc: tf ? 'Telah diperiksa ustadz' : TAFSIR_SOURCE + ' · belum dicek ustadz',
            noAr: String(a.numberInSurah).replace(/[0-9]/g, (dg) => '٠١٢٣٤٥٦٧٨٩'[dg]), arPlain: kemAr || a.arabic,
            mbg: playing ? 'rgba(127,224,180,.38)' : sel ? 'rgba(184,151,90,.24)' : 'transparent',
            select: () => { if (this.pgDragged) return; vib(4); set({ mSel: sel ? null : i }); },
            ...(() => { const bms = st.bookmarks || [], on = bms.some((b) => b.s === surahN && b.a === a.numberInSurah); return { bm: on, bmBg: on ? '#FBF1DC' : '#F3F3EF', bmFg: on ? '#A87A1E' : '#5B6660', bmFill: on ? 'currentColor' : 'none', bmLabel: on ? 'Hapus simpanan ayat ' + a.numberInSurah : 'Simpan ayat ' + a.numberInSurah, bmText: on ? 'Tersimpan' : 'Simpan', bmCls: on ? 'pop' : '',
              bmToggle: () => { vib(on ? 4 : [6, 30, 8]); const rest = bms.filter((b) => !(b.s === surahN && b.a === a.numberInSurah)); setS({ bookmarks: on ? rest : [{ s: surahN, a: a.numberInSurah, t: Date.now() }].concat(rest) }); toast(on ? 'Simpanan dihapus' : sInfo[0] + ' ayat ' + a.numberInSurah + ' disimpan'); } }; })(),
            hafal: hf, hfBg: hf ? '#0E5E4A' : '#F3F3EF', hfFg: hf ? '#FFFFFF' : '#0A4536', hfLabel: hf ? 'Sudah hafal ✓' : 'Tandai hafal',
            toggleHafal: () => { vib(hf ? 4 : [6, 40, 10]); const h = Object.assign({}, st.hafal || {}); if (hf) delete h[a.number]; else h[a.number] = 1; setS({ hafal: h }); if (!hf) toast('Masya Allah, ayat ' + a.numberInSurah + ' ditandai hafal'); },
            peek: () => { vib(4); set({ peek: Object.assign({}, s.peek || {}, { [i]: !(s.peek || {})[i] }) }); }, shown: shown, peekLabel: shown ? 'Tutup lagi' : 'Intip ayat',
            arBlur: shown ? '0px' : '7px', arOp: shown ? 1 : 0.55,
            bg: s.playAyat === i ? '#EEF7F2' : s.flashAy === i + 1 ? '#FBF3DC' : '#FFFFFF',
            badge: rd ? '#0E5E4A' : '#F3F3EF', badgeFg: rd ? '#FFFFFF' : '#3B4640', badgeText: rd ? '✓' : String(a.numberInSurah), markLabel: 'Tandai ayat ' + a.numberInSurah,
            mark: () => { vib(6); this.toggleRead(a.number, !rd); setS({ quranLast: { surah: surahN, ayah: a.numberInSurah } }); if (!rd && this.pendingLesson && this.pendingLesson.data.surah.number === surahN && sd.ayahs.every((x) => x.number === a.number || readSet.has(x.number))) { completeLesson(this.pendingLesson, 100, this.pendingLesson.data.minutes); this.pendingLesson = null; } },
            play: () => { if (s.playAyat === i) { stopAudio(); set({ playAyat: null }); return; } this.seq = [{ n: a.number, idx: i }]; this.seqI = 0; set({ playAyat: i }); playAudio(ayahAudio(a.number), () => { if (this.state.playAyat === i) this.setState({ playAyat: null }); }).then((au) => { if (!au) toast('Audio butuh internet'); }); },
            zoom: () => { vib(5); set({ sheet: 'zoom', zoomI: i, zoomSize: s.zoomSize || Math.max(44, (st.arabicSize || 30) + 14) }); }, zoomLabel: 'Perbesar ayat ' + a.numberInSurah,
            toggleTafsir: () => set({ tafsir: Object.assign({}, s.tafsir, { [i]: !op }) }), tafsirLabel: op ? 'Tutup tafsir' : 'Tafsir', tafsirMax: op ? '4000px' : '0px',
            words: words.map((w, wi) => { const on = st.tajwidOn && w.r && !SILENT.has(w.code); return { t: '', segs: w.segs.map((x, si) => ({ t: x.t + (si === w.segs.length - 1 ? ' ' : ''), c: st.tajwidOn && x.r ? x.r.data.color : '#101814' })), blur: shown || wi === 0 ? '0px' : '7px', color: on ? w.r.data.color : '#101814', line: on ? w.r.data.color + '55' : 'transparent', open: () => { if (w.r) set({ sheet: 'rule', rule: w.r.id, word: w.segs.map((x) => x.t).join(''), ruleAyah: a.number, seen: Object.assign({}, s.seen, { [w.r.id]: 1 }) }); } }; }) }; }) : [];
        // ---- paged mushaf: group ayat by their Madinah mushaf page, plus a closing page
        const book = (() => {
          if (!sd) return { pgTop: [], pgUnder: [], pgHead: '' };
          const groups = []; this.pageOfIdx = {};
          sd.ayahs.forEach((a, i) => { const g = groups[groups.length - 1]; if (!g || g.page !== a.page) groups.push({ page: a.page, idx: [] }); groups[groups.length - 1].idx.push(i); this.pageOfIdx[i] = groups.length - 1; });
          const total = groups.length + 1, H = this.bookH || 560, base = st.arabicSize || 30;
          this.pgTotal = total; this.pageFirst = groups.map((g) => sd.ayahs[g.idx[0]].numberInSurah);
          const nx = surahN < 114 ? surahN + 1 : 0;
          const mk = (k) => {
            if (k < 0 || k >= total) return null;
            if (k === groups.length) return { key: 'end', isEnd: true, isPage: false, first: false, ayat: [], pageNo: '', juz: '', font: base + 'px', endTitle: 'Selesai ' + sInfo[0], nextLabel: nx ? 'Lanjut ke ' + SURAH[nx - 1][0] : 'Kembali ke daftar surat', goNext: () => { if (nx) this.openSurah(nx, 1); else go('quran', { qView: 'list' })(); } };
            const g = groups[k], items = g.idx.map((i) => ayat[i]);
            const chars = g.idx.reduce((n, i) => n + sd.ayahs[i].arabic.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\s]/g, '').length + 3, 0) + (k === 0 ? 40 : 0);
            const fit = Math.floor(Math.sqrt(((H - 110) * 290) / (0.95 * Math.max(chars, 1))));
            return { key: 'p' + g.page, isEnd: false, isPage: true, first: k === 0, bism: k === 0 && surahN !== 1 && surahN !== 9, ayat: items, pageNo: String(g.page).replace(/[0-9]/g, (dg) => '٠١٢٣٤٥٦٧٨٩'[dg]), juz: 'Juz ' + sd.ayahs[g.idx[0]].juz, font: Math.max(18, Math.min(base, fit)) + 'px' };
          };
          const pg = Math.min(s.pg || 0, total - 1), dir = s.pgDir || 0;
          const top = dir < 0 ? mk(pg - 1) : mk(pg), under = dir > 0 ? mk(pg + 1) : dir < 0 ? mk(pg) : null;
          const cur = groups[Math.min(pg, groups.length - 1)];
          return {
            pgTop: top ? [top] : [], pgUnder: under ? [under] : [], pgTopKey: 'top-' + (top ? top.key : '') + '-' + dir, pgRot: dir < 0 ? 90 : 0,
            pgHead: pg >= groups.length ? 'Akhir surat' : 'Juz ' + sd.ayahs[cur.idx[0]].juz + ' · Halaman ' + cur.page,
            pgLabel: pg >= groups.length ? 'Akhir surat' : 'Halaman ' + (pg + 1) + ' dari ' + groups.length, pgPct: Math.round((pg + 1) / total * 100) + '%',
            pgNextOp: pg < total - 1 ? 1 : 0.35, pgPrevOp: pg > 0 ? 1 : 0.35,
            pgNext: () => this.turnPage(1), pgPrev: () => this.turnPage(-1),
            setBook: (el) => { if (el) { this.bookEl = el; this.bookH = el.clientHeight || this.bookH; this.bookW = el.clientWidth || this.bookW; } },
            setTopPage: (el) => { this.topPageEl = el; }, setTopShade: (el) => { this.topShadeEl = el; }, setTopBack: (el) => { this.topBackEl = el; }, pgBackOp: 0, setUnderShade: (el) => { this.underShadeEl = el; },
            noMenu: (e) => e.preventDefault(), pgDown: (e) => this.pgDown(e), pgMove: (e) => this.pgMove(e), pgUp: (e) => this.pgUp(e), pgCancel: () => this.pgUp(null),
          };
        })();
        const sa = s.mSel !== null && s.mSel !== undefined ? ayat[s.mSel] : null;
        const selActs = { selBm: () => sa && sa.bmToggle(), selBmLabel: sa ? sa.bmLabel : '', selBmBg: sa ? sa.bmBg : '#F3F3EF', selBmFg: sa ? sa.bmFg : '#5B6660', selBmFill: sa ? sa.bmFill : 'none', selPlay: () => sa && sa.play(), selMark: () => sa && sa.mark(), selTafsirOpen: !!(sa && s.tafsir[s.mSel]), selTafsir: sa ? sa.tafsir : '', selTafsirSrc: sa ? sa.tafsirSrc : '', selTafsirToggle: () => sa && sa.toggleTafsir(), selTafsirLabel: sa && s.tafsir[s.mSel] ? 'Tutup tafsir' : 'Tafsir' , selZoom: () => sa && sa.zoom() };
        const zi = s.zoomI || 0, za = s.sheet === 'zoom' ? ayat[zi] : null, zs = s.zoomSize || 48;
        Object.assign(selActs, { sheetZoom: !!za, zoomTitle: za ? sInfo[0].toUpperCase() + ' · AYAT ' + za.no : '', zoomAr: za ? za.arPlain : '', zoomId: za ? za.id : '', zoomPx: zs + 'px', zoomSize: zs,
          onZoomSize: (e) => set({ zoomSize: Number(e.target.value) }), zoomSmaller: () => { vib(4); set({ zoomSize: Math.max(28, zs - 4) }); }, zoomBigger: () => { vib(4); set({ zoomSize: Math.min(80, zs + 4) }); },
          zoomPrevOp: zi > 0 ? 1 : 0.35, zoomNextOp: zi < ayat.length - 1 ? 1 : 0.35,
          zoomPrev: () => { if (zi > 0) { vib(4); set({ zoomI: zi - 1 }); } }, zoomNext: () => { if (zi < ayat.length - 1) { vib(4); set({ zoomI: zi + 1 }); } },
          zoomPlay: () => za && za.play(), zoomPlayLabel: s.playAyat === zi ? 'Berhenti' : 'Putar ayat' });
        return { ...book, ...selActs, ayat, legend: rules.filter((r) => used.has(r.id)).map((r) => ({ name: r.title, color: r.data.color, open: () => set({ sheet: 'rule', rule: r.id, word: '', ruleAyah: 0, seen: Object.assign({}, s.seen, { [r.id]: 1 }) }) })) }; })(),
      finishRead: () => { if (!sd) return; sd.ayahs.forEach((a) => this.toggleRead(a.number, true)); setS({ quranLast: { surah: surahN, ayah: sInfo[2] } }); if (this.pendingLesson && this.pendingLesson.data.surah.number === surahN) { completeLesson(this.pendingLesson, 100, this.pendingLesson.data.minutes); this.pendingLesson = null; } set({ sheet: 'result' }); },
      readCount: sd ? Math.max(readCount, s.sheet === 'result' ? sInfo[2] : 0) : 0, tajwidSeen: Object.keys(s.seen).length,
      showPlayer: false, playerText: s.playAyat === 'all' ? 'semua ayat' : 'ayat ' + ((s.playAyat || 0) + 1), stopAyat: () => { stopAudio(); set({ playAyat: null }); },
      sheetRule: s.sheet === 'rule', sheetResult: s.sheet === 'result', sheetCoffee: s.sheet === 'coffee', sheetLoc: s.sheet === 'loc', sheetQari: s.sheet === 'qari', sheetTarget: s.sheet === 'target',
      wThemeOn: platform === 'android',
      wThemes: [['adwam', 'Adwam'], ['wallpaper', 'Ikut HP']].map(([k, label]) => { const on = (st.widgetTheme || 'adwam') === k; return { label, on: on ? 'true' : 'false', bg: on ? '#2F6F5A' : '#FFFFFF', fg: on ? '#FFFFFF' : '#3B4640', bd: on ? '#2F6F5A' : '#E2E5E0', pick: () => { vib(5); setS({ widgetTheme: k }); if (!on) toast(k === 'wallpaper' ? 'Widget ikut warna wallpaper (Android 12 ke atas)' : 'Widget pakai warna Adwam'); } }; }),
      openQari: () => { vib(5); set({ sheet: 'qari' }); }, replayCoach: () => { vib(5); setS({ coachSeen: {} }); toast('Panduan muncul lagi di Beranda dan mushaf'); }, sheetSound: s.sheet === 'sound', openSound: () => { vib(5); set({ sheet: 'sound' }); }, soundShort: soundById(st.notifSound).name, soundNote: isNative ? 'Dipakai untuk pengingat sholat di HP ini. Ketuk putar untuk mendengar.' : 'Berlaku di aplikasi Android. Di website, bunyi notifikasi mengikuti browser.',
      sounds: SOUNDS.map((so) => { const on = so.id === soundById(st.notifSound).id, pl = s.qariPlay === 'snd:' + so.id; return { name: so.name, desc: so.desc + (so.credit ? ' · ' + so.credit : ''), bg: on ? '#F1F7F4' : '#FFFFFF', ring: on ? '#0E5E4A' : '#C9D6CF', dot: on ? '#0E5E4A' : 'transparent', playBg: pl ? '#0E5E4A' : '#F3F3EF', playFg: pl ? '#FFFFFF' : '#0E5E4A', icon: pl ? 'M7 5h4v14H7zM13 5h4v14h-4z' : so.file ? 'M8 5v14l11-7z' : 'M7 4h10v16H7zM4 8v8M20 8v8', sampleLabel: 'Contoh ' + so.name, pick: () => { vib(6); setS({ notifSound: so.id }); toast('Suara pengingat: ' + so.name); }, sample: () => { if (!so.file) { stopAudio(); set({ qariPlay: null }); if (so.vibrate) { if (navigator.vibrate) navigator.vibrate([0, 400, 200, 400]); toast('Bergetar saat waktu sholat'); } else toast('Tanpa suara dan getar'); return; } if (pl) { stopAudio(); set({ qariPlay: null }); return; } set({ qariPlay: 'snd:' + so.id }); playAudio(import.meta.env.BASE_URL + 'sounds/' + so.file, () => { if (this.state.qariPlay === 'snd:' + so.id) this.setState({ qariPlay: null }); }); } }; }), qariShort: (QARI.find((q) => q.id === (st.qari || 'ar.alafasy')) || QARI[0]).name.split(' ').slice(-1)[0],
      qaris: QARI.map((q) => { const on = q.id === (st.qari || 'ar.alafasy'), pl = s.qariPlay === q.id; return { name: q.name, bg: on ? '#F1F7F4' : '#FFFFFF', ring: on ? '#0E5E4A' : '#C9D6CF', dot: on ? '#0E5E4A' : 'transparent', playBg: pl ? '#0E5E4A' : '#F3F3EF', playFg: pl ? '#FFFFFF' : '#0E5E4A', icon: pl ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M8 5v14l11-7z', sampleLabel: 'Contoh suara ' + q.name, pick: () => { vib(6); setS({ qari: q.id }); toast('Qari: ' + q.name); }, sample: () => { if (pl) { stopAudio(); set({ qariPlay: null }); return; } set({ qariPlay: q.id }); playAudio(ayahAudio(1, q.id), () => { if (this.state.qariPlay === q.id) this.setState({ qariPlay: null }); }).then((au) => { if (!au) toast('Audio butuh internet'); }); } }; }), rule: R(s.rule), sheetWord: s.word,
      sheetY: s.sheet ? '0%' : '115%', dimOpacity: s.sheet ? 1 : 0, dimEvents: s.sheet ? 'auto' : 'none', closeSheet: () => { if (s.qariPlay) { stopAudio(); } set({ sheet: null, qariPlay: null }); },
      // ---- sholat
      ...(() => { const PI = { Subuh: 'M3 18h18M7 18a5 5 0 0 1 10 0M12 7v3M5.6 11.6l1.6 1.6M18.4 11.6l-1.6 1.6', Dzuhur: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5', Ashar: 'M15 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM3 20h18M15 3v2M8.5 6.5L10 8M21 12h-1', Maghrib: 'M3 17h18M7 17a5 5 0 0 1 10 0M6 21h12M12 8v3M5 12l1.4 1.4M19 12l-1.4 1.4', Isya: 'M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5zM17 3l.6 1.4L19 5l-1.4.6L17 7l-.6-1.4L15 5l1.4-.6z' };
        const AN = [[d.times.subuh.getTime() - 40 * 60000, 0], [d.times.subuh.getTime(), 0.02], [d.times.dzuhur.getTime(), 0.49], [d.times.ashar.getTime(), 0.70], [d.times.maghrib.getTime(), 0.88], [d.times.isya.getTime(), 0.96], [d.times.isya.getTime() + 3 * 3600000, 1]];
        const fr = (t) => { if (t <= AN[0][0]) return 0; for (let k = 1; k < AN.length; k++) if (t <= AN[k][0]) return AN[k - 1][1] + (AN[k][1] - AN[k - 1][1]) * (t - AN[k - 1][0]) / (AN[k][0] - AN[k - 1][0]); return 1; };
        const nowF = fr(now.getTime()), P = (f) => [161 - 145 * Math.cos(Math.PI * f), 100 - 82 * Math.sin(Math.PI * f)];
        const o = {}; WAJIB.forEach((k, i) => { const p = P(fr(d.times[k].getTime())), done = doneSet.has(k), nx = i === nextIdx && !nextTomorrow; o['pd' + i + 'x'] = p[0].toFixed(1); o['pd' + i + 'y'] = p[1].toFixed(1); const prev = i > 0 ? P(fr(d.times[WAJIB[i - 1]].getTime())) : null, close = prev && Math.hypot(p[0] - prev[0], p[1] - prev[1]) < 34; o['pd' + i + 'ty'] = (close ? p[1] + 20 : p[1] - 13).toFixed(1); o['pd' + i + 'r'] = nx ? 7 : 5; o['pd' + i + 'c'] = done ? '#E3CD9A' : nx ? '#FFFFFF' : 'rgba(255,255,255,.35)'; });
        const np = P(nowF), sp = P(0); o.nowX = np[0].toFixed(1); o.nowY = np[1].toFixed(1); o.arcDone = 'M' + sp[0].toFixed(1) + ' ' + sp[1].toFixed(1) + 'A145 82 0 0 1 ' + o.nowX + ' ' + o.nowY; o.countdown = fmt(secs);
        { const hh = Math.floor(secs / 3600), mm = Math.floor((secs % 3600) / 60), ss = secs % 60;
          o.cdBig = hh ? hh + ':' + String(mm).padStart(2, '0') : String(mm); o.cdUnit = hh ? 'jam' : 'menit'; o.cdSec = String(ss).padStart(2, '0') + ' dtk';
          o.cdSub = 'menuju adzan ' + PRAYER_LABEL[d.next.key] + (nextTomorrow ? ' besok' : '');
          const tt = (k) => d.times[k].getTime(), x = now.getTime();
          let cur = null, from = 0, to = 0, label = '';
          if (x < tt('subuh')) { cur = 'isya'; from = tt('isya') - 86400000; to = tt('subuh'); label = 'Masih waktu Isya'; }
          else if (x < tt('terbit')) { cur = 'subuh'; from = tt('subuh'); to = tt('terbit'); label = 'Waktu Subuh · sampai terbit ' + hhmm(d.times.terbit); }
          else if (x < tt('dzuhur')) { cur = null; from = tt('terbit'); to = tt('dzuhur'); label = 'Waktu dhuha · menuju Dzuhur'; }
          else if (x < tt('ashar')) { cur = 'dzuhur'; from = tt('dzuhur'); to = tt('ashar'); label = 'Waktu Dzuhur · sampai ' + hhmm(d.times.ashar); }
          else if (x < tt('maghrib')) { cur = 'ashar'; from = tt('ashar'); to = tt('maghrib'); label = 'Waktu Ashar · sampai ' + hhmm(d.times.maghrib); }
          else if (x < tt('isya')) { cur = 'maghrib'; from = tt('maghrib'); to = tt('isya'); label = 'Waktu Maghrib · sampai ' + hhmm(d.times.isya); }
          else { cur = 'isya'; from = tt('isya'); to = tt('subuh') + 86400000; label = 'Waktu Isya · sampai sebelum Subuh'; }
          const done = cur && doneSet.has(cur);
          o.winLabel = label; o.winPct = Math.max(2, Math.min(100, (x - from) / (to - from) * 100)).toFixed(1) + '%';
          o.winFrom = hhmm(new Date(from)); o.winTo = hhmm(new Date(to));
          o.winDone = !!done; o.winTodo = !!cur && !done; o.winNone = !cur;
          o.winCatat = () => { if (cur) { vib([8, 40, 12]); this.setPrayer(cur, true); set({ bumpKey: !s.bumpKey }); toast(PRAYER_LABEL[cur] + ' tercatat · alhamdulillah'); } };
          o.winDoneText = cur ? PRAYER_LABEL[cur] + ' sudah dicatat' : ''; o.winTodoText = cur ? 'Sudah sholat ' + PRAYER_LABEL[cur] + '?' : ''; }
        o.nextName = PRAYER_LABEL[d.next.key]; o.nextTime = hhmm(d.next.at); o.placeSub = city + ' · Kemenag RI';
        const wk = weekDates.map((dt) => new Set(d.prayerWeek.filter((r) => r.date === dt).map((r) => r.key)));
        o.weekDone = wk.reduce((a, set2) => a + WAJIB.filter((k) => set2.has(k)).length, 0);
        const dn = ['S', 'S', 'R', 'K', 'J', 'S', 'M'], full = ['Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu', 'Minggu'].map((x, i) => (i === todayWi ? 'Hari ini' : x));
        const g = [{ t: '', h: '16px', bg: 'transparent', bd: '0', jc: 'flex-start', cur: 'default', pick: () => {} }].concat(dn.map((x, k) => ({ t: x, h: '16px', bg: 'transparent', bd: '0', jc: 'center', cur: 'pointer', pick: () => set({ wkDay: k, bumpKey: !s.bumpKey }) })));
        sholatNames.forEach((p, r) => { g.push({ t: p, h: '20px', bg: 'transparent', bd: '0', jc: 'flex-start', cur: 'default', pick: () => {} }); dn.forEach((x, k) => { const ok = wk[k].has(WAJIB[r]), future = k > todayWi || (k === todayWi && !ok && !passed(r)); g.push({ t: '', h: '20px', bg: ok ? (k === s.wkDay ? '#2F6F5A' : '#7FA996') : future ? '#FFFFFF' : '#EEF0EC', bd: future ? '1.5px dashed #D3DDD7' : '0', jc: 'center', cur: 'pointer', pick: () => set({ wkDay: k, bumpKey: !s.bumpKey }) }); }); });
        o.wkGrid = g; o.wkOpen = !!s.wkOpen; o.wkRot = s.wkOpen ? '180deg' : '0deg'; o.wkT = () => { vib(4); set({ wkOpen: !s.wkOpen }); }; o.wkText = s.wkOpen ? full[s.wkDay] + ': ' + WAJIB.filter((k) => wk[s.wkDay].has(k)).length + '/5 tercatat' : wk.reduce((a, d) => a + WAJIB.filter((k) => d.has(k)).length, 0) + '/35 sholat tercatat'; o.wkCls = s.bumpKey ? 'tA' : 'tB';
        o.prayers = times.map((tt, i) => { const key = WAJIB[i], on = !!st.notify[key], done = doneSet.has(key), nx = i === nextIdx && !nextTomorrow, ps = passed(i); return { name: tt[0], time: tt[1], note: done ? 'Sudah sholat · alhamdulillah' : nx ? 'Berikutnya · adzan ' + dur(secs) + ' lagi' : ps ? 'Belum dicatat' : 'Nanti', noteFg: nx || (ps && !done) ? '#2F6F5A' : '#5B6660', icon: PI[tt[0]], icBg: nx ? '#2F6F5A' : done ? '#E6EDE8' : '#F3F3EF', icFg: nx ? '#FFFFFF' : done ? '#2F6F5A' : '#8E9590', rowBg: nx ? '#F4F6F3' : 'transparent', aria: 'Pengingat ' + tt[0] + (on ? ' aktif' : ' mati'), bellFg: on ? '#2F6F5A' : '#B9C4BE', bellFill: on ? 'currentColor' : 'none', bellIcon: on ? 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0' : 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0M4 4l16 16',
          toggle: async () => { vib(5); setS({ notify: Object.assign({}, st.notify, { [key]: !on }) }); if (!on) { const r = await enablePush(); if (r === 'denied') toast('Izin notifikasi ditolak di browser'); } syncReminderPrefs(); toast('Pengingat ' + tt[0] + (on ? ' dimatikan' : ' dinyalakan')); },
          checkAria: done ? tt[0] + ' sudah' : 'Tandai ' + tt[0] + ' sudah', chkBd: done ? '#2F6F5A' : '#D3DDD7', chkBg: done ? '#2F6F5A' : '#FFFFFF', chkOp: done ? 1 : 0, chkCls: done ? 'pop' : '', check: () => { vib(8); if (done) { this.setPrayer(key, false); set({ bumpKey: !s.bumpKey }); } else if (ps) { this.setPrayer(key, true); set({ bumpKey: !s.bumpKey }); toast(tt[0] + ' tercatat, semoga diterima'); } else toast('Belum masuk waktu ' + tt[0]); } }; });
        return o; })(),
      // ---- puasa (fasting): home card, Puasa view in the Sholat tab, day sheet
      ...(() => {
        const P = Object.assign({ plan: {}, done: {}, qadha: 0, qadhaHide: false, hijriOffset: 0, remind: true }, st.puasa || {}), off = P.hijriOffset || 0;
        const setP = (o) => setS({ puasa: Object.assign({}, P, o) });
        const DAYN = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], MONN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
        const srcs = (list) => list.map((x) => ({ url: x.url, label: x.label.replace(/\s*no\.\s*/, ' ').replace(/^HR\.\s*/, ''), grade: x.grade || '' }));
        const hLabel = (h) => h.day + ' ' + HIJRI_MONTHS[h.month - 1] + ' ' + h.year + ' H';
        const ti = dayInfo(now, off), tm = dayInfo(addDays(now, 1), off), tk = ti.key, tmk = tm.key;
        const kindOf = (inf) => mainKind(inf.kinds);
        const labelOf = (inf, k) => (k ? FAST_LABEL[k] : 'Puasa');
        const tnow = now.getTime(), subuhT = d.times.subuh.getTime(), maghribT = d.times.maghrib.getTime(), asharT = d.times.ashar.getTime();
        const fastingToday = !ti.forbid && (!!P.plan[tk] || ti.kinds.includes('ramadhan')), doneToday = !!P.done[tk];
        const todayKind = P.plan[tk] && P.plan[tk] !== 'lain' ? P.plan[tk] : kindOf(ti);
        const plan = (inf) => { vib([6, 30, 8]); const k = kindOf(inf) || 'lain'; setP({ plan: Object.assign({}, P.plan, { [inf.key]: k }) }); toast('Insya Allah puasa ' + DAYN[inf.date.getDay()] + '. Sahur sampai adzan Subuh.'); };
        const unplan = (inf) => { vib(4); const pl = Object.assign({}, P.plan); delete pl[inf.key]; setP({ plan: pl }); toast('Rencana puasa dibatalkan'); };
        const markDone = (inf, kind) => { vib([8, 40, 12]); setP({ done: Object.assign({}, P.done, { [inf.key]: kind || P.plan[inf.key] || kindOf(inf) || 'lain' }) }); set({ bumpKey: !s.bumpKey }); };
        const unDone = (inf) => { vib(4); const dn = Object.assign({}, P.done); delete dn[inf.key]; setP({ done: dn }); };
        const openPuasa = (extra) => go('sholat', Object.assign({ sView: 'puasa', fmOff: 0 }, extra || {}));
        // home card phase
        let ph = null;
        if (fastingToday && tnow < subuhT && !doneToday) ph = 'sahur';
        else if (fastingToday && tnow >= subuhT && tnow < maghribT && !doneToday) ph = 'during';
        else if (fastingToday && tnow >= maghribT && !doneToday) ph = 'berbuka';
        else if (fastingToday && doneToday && tnow >= maghribT) ph = 'done';
        else if (tnow >= asharT && !tm.forbid && (tm.kinds.length || P.plan[tmk])) ph = P.plan[tmk] || tm.kinds.includes('ramadhan') ? 'planned' : 'invite';
        const tmKind = kindOf(tm), dayPct = Math.max(0, Math.min(100, ((tnow - subuhT) / (maghribT - subuhT)) * 100));
        const secsTo = (t) => Math.max(0, Math.round((t - tnow) / 1000));
        const ram = ramadhanSpan(now, off), ramDays = Math.max(0, Math.round((ram.start.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12).getTime()) / 86400000));
        const homeFast = {
          fastOn: !!ph, fastDuring: ph === 'during', fastBerbuka: ph === 'berbuka', fastSimple: ph === 'sahur' || ph === 'done' || ph === 'invite' || ph === 'planned',
          fastTag: ph === 'invite' || ph === 'planned' ? 'Besok ' + DAYN[tm.date.getDay()] + ' · ' + labelOf(tm, tmKind) : labelOf(ti, todayKind) + (ti.kinds.includes('ramadhan') ? ' · hari ke-' + ram.dayNo : ''),
          fastTitle: ph === 'sahur' ? 'Waktu sahur' : ph === 'done' ? 'Puasa hari ini selesai' : ph === 'planned' ? 'Insya Allah puasa besok' : ph === 'invite' ? 'Mau ikut puasa besok?' : '',
          fastSub: ph === 'sahur' ? 'Sahur sampai adzan Subuh ' + hhmm(d.times.subuh) + ' · ' + fmt(secsTo(subuhT)) + ' lagi' : ph === 'done' ? 'Semoga Allah menerima puasamu. ' + fastsInLast(P.done, now) + ' hari puasa dalam 30 hari terakhir.' : ph === 'planned' ? 'Sahur sampai adzan Subuh ± ' + hhmm(d.times.subuh) + '. Pengingat sahur aktif di aplikasi Android.' : ph === 'invite' ? (FADHILAH[tmKind] ? FADHILAH[tmKind].text.replace(/^"|"$/g, '').slice(0, 92) + '…' : '') : '',
          fastBtn: ph === 'invite' ? 'Ikut puasa' : ph === 'planned' ? 'Detail' : ph === 'sahur' ? 'Detail' : 'Lihat',
          fastBtnBg: ph === 'invite' ? '#2F6F5A' : 'rgba(255,255,255,.75)', fastBtnFg: ph === 'invite' ? '#FFFFFF' : '#2F6F5A',
          fastCardBg: ph === 'sahur' || ph === 'planned' || ph === 'invite' ? 'linear-gradient(135deg, #E6E9EF 0%, #F3F3EF 100%)' : 'linear-gradient(135deg, #E4EEE9 0%, #F3F3EF 100%)',
          fastBtnAct: (e) => { if (e) e.stopPropagation(); if (ph === 'invite') plan(tm); else openPuasa()(); },
          fastOpen: openPuasa(),
          fastCount: fmt(secsTo(maghribT)), fastPct: dayPct.toFixed(1) + '%', fastMaghrib: 'Maghrib ' + hhmm(d.times.maghrib), fastSubuh: 'Subuh ' + hhmm(d.times.subuh),
          doaAr: DOA_BERBUKA.ar, doaLat: DOA_BERBUKA.lat, doaId: DOA_BERBUKA.id, doaNote: DOA_BERBUKA.note, doaSrc: srcs(DOA_BERBUKA.sources),
          fastFinish: (e) => { if (e) e.stopPropagation(); markDone(ti, todayKind || 'lain'); toast('Alhamdulillah. Semoga puasamu diterima.'); },
          fastSegera: SEGERA.text,
        };
        // calendar
        const fm = s.fmOff || 0, base = new Date(now.getFullYear(), now.getMonth() + fm, 1, 12);
        const grid = monthGrid(base.getFullYear(), base.getMonth(), off);
        const hFirst = grid.find(Boolean).hijri, hLast = grid.filter(Boolean).slice(-1)[0].hijri;
        const cells = grid.map((c, i) => {
          if (!c) return { blank: true, cell: false, key: 'b' + i };
          const k = kindOf(c), isT = c.key === tk, done = !!P.done[c.key], planned = !!P.plan[c.key];
          return { blank: false, cell: true, key: c.key, num: c.date.getDate(), hd: c.hijri.day === 1 ? c.hijri.day + ' ' + HIJRI_MONTHS[c.hijri.month - 1].slice(0, 3) : String(c.hijri.day),
            bg: done ? '#2F6F5A' : c.forbid ? '#F6E9E4' : 'transparent', fg: done ? '#FFFFFF' : c.forbid ? '#A0523C' : c.date.getDay() === 0 ? '#8E9590' : '#101814', hfg: done ? 'rgba(255,255,255,.75)' : '#8E9590',
            ring: isT ? '2px solid #101814' : planned && !done ? '2px dashed #2F6F5A' : '2px solid transparent', dot: k ? FAST_COLOR[k] : 'transparent', dotOp: k && !done ? 1 : 0,
            label: c.date.getDate() + ' ' + MONN[c.date.getMonth()] + (k ? ', ' + FAST_LABEL[k] : '') + (c.forbid ? ', dilarang puasa' : '') + (done ? ', sudah puasa' : planned ? ', direncanakan' : ''),
            tap: () => { vib(5); set({ sheet: 'fast', fastSel: c.key }); } };
        });
        const plannedSoon = Object.keys(P.plan).filter((k) => k >= tk && !P.done[k]).sort().slice(0, 3).map((k) => { const inf = dayInfo(fromKey(k), off); return { label: DAYN[inf.date.getDay()] + ', ' + inf.date.getDate() + ' ' + MONN[inf.date.getMonth()].slice(0, 3), kind: P.plan[k] === 'lain' ? 'Puasa lain' : FAST_LABEL[P.plan[k]] || 'Puasa', tap: () => { vib(5); set({ sheet: 'fast', fastSel: k }); } }; });
        const ramGrid = Array.from({ length: ram.days }, (_, i) => { const dd = addDays(ram.start, i), k = dayKey(dd), done = !!P.done[k], isT = k === tk; return { n: i + 1, bg: done ? '#2F6F5A' : isT ? '#FFFFFF' : 'rgba(255,255,255,.12)', fg: done ? '#FFFFFF' : isT ? '#24443B' : 'rgba(255,255,255,.75)', tap: () => { vib(5); set({ sheet: 'fast', fastSel: k }); } }; });
        const ramDone = ramGrid.filter((x) => x.bg === '#2F6F5A').length;
        const view = {
          openPuasa: openPuasa(), puasaShort: ti.kinds.includes('ramadhan') ? 'Hari ke-' + ram.dayNo : fastingToday ? 'Hari ini' : tm.kinds.length && !tm.forbid ? 'Besok' : 'H-' + ramDays, backPuasa: () => this.back(() => sv('jadwal')()), isPuasa: s.sView === 'puasa',
          puasaSub: hLabel(ti.hijri) + (off ? ' (disesuaikan ' + (off > 0 ? '+' : '') + off + ')' : ''),
          puasaTile: ti.kinds.includes('ramadhan') ? 'Ramadhan hari ke-' + ram.dayNo : fastingToday ? 'Hari ini ' + labelOf(ti, todayKind).toLowerCase() : tm.kinds.length && !tm.forbid ? 'Besok ' + DAYN[tm.date.getDay()] + ' · ' + labelOf(tm, tmKind).replace('Puasa ', '') : 'Ramadhan ± ' + ramDays + ' hari lagi',
          inRam: ram.inRamadhan, notRam: !ram.inRamadhan, ramTitle: ram.inRamadhan ? 'Ramadhan hari ke-' + ram.dayNo : 'Ramadhan ' + (hijriOfYear(ram.start)) + ' H',
          ramSub: ram.inRamadhan ? ramDone + ' dari ' + ram.days + ' hari sudah ditandai' : '± ' + ramDays + ' hari lagi · perkiraan mulai ' + DAYN[ram.start.getDay()] + ', ' + ram.start.getDate() + ' ' + MONN[ram.start.getMonth()] + ' ' + ram.start.getFullYear(),
          ramNote: ram.inRamadhan ? 'Ketuk hari untuk menandai. Sahur sampai adzan Subuh, segerakan berbuka saat Maghrib.' : 'Pemanasan: biasakan puasa Senin-Kamis dari sekarang. Tanggal pastinya menunggu sidang isbat.',
          ramPct: (ram.inRamadhan ? (ramDone / ram.days) * 100 : Math.max(4, 100 - Math.min(100, ramDays / 0.6))).toFixed(1) + '%', ramGrid,
          calTitle: MONN[base.getMonth()] + ' ' + base.getFullYear(), calHijri: HIJRI_MONTHS[hFirst.month - 1] + (hLast.month !== hFirst.month ? ' – ' + HIJRI_MONTHS[hLast.month - 1] : '') + ' ' + hLast.year + ' H',
          calPrev: () => { vib(4); set({ fmOff: fm - 1 }); }, calNext: () => { vib(4); set({ fmOff: fm + 1 }); }, calToday: () => { vib(4); set({ fmOff: 0 }); }, calTodayOn: fm !== 0, cells,
          fastLegend: [['senin', 'Senin/Kamis'], ['bidh', 'Ayyamul Bidh'], ['arafah', 'Arafah'], ['asyura', "Asyura/Tasu'a"], ['syawal', 'Syawal'], ['ramadhan', 'Ramadhan']].map((x) => ({ c: FAST_COLOR[x[0]], t: x[1] })),
          plannedSoon, hasPlanned: plannedSoon.length > 0,
          ...(() => {
            // Upcoming sunnah fasts (and any planned day) in the next 45 days, nearest first.
            const out = []; const SH = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
            for (let i = 0; i < 45 && out.length < 5; i++) {
              const inf = i === 0 ? ti : dayInfo(addDays(now, i), off), k = kindOf(inf), pl = P.plan[inf.key], dn = P.done[inf.key];
              if (inf.forbid || k === 'ramadhan' || (!k && !pl) || (i === 0 && (dn || tnow >= subuhT && !pl))) continue;
              const kk = pl && pl !== 'lain' ? pl : k, last = out[out.length - 1];
              // Consecutive days of the same fast (Ayyamul Bidh, Tasu'a-Asyura, Syawal) become one row.
              if (last && last.kk === kk && last.lastI === i - 1 && kk !== 'senin' && kk !== 'kamis') { last.infs.push(inf); last.lastI = i; continue; }
              out.push({ kk, infs: [inf], i, lastI: i });
            }
            const rows = out.slice(0, 4).map((g) => {
              const f = g.infs[0], l = g.infs[g.infs.length - 1], all = g.infs.every((x) => P.plan[x.key]), n = g.infs.length;
              const range = n > 1 ? f.date.getDate() + '–' + l.date.getDate() + ' ' + MONN[l.date.getMonth()].slice(0, 3) + ' · ' : '';
              return { dow: SH[f.date.getDay()], dnum: String(f.date.getDate()), mon: MONN[f.date.getMonth()].slice(0, 3), label: (g.kk ? FAST_LABEL[g.kk] : 'Puasa'), col: g.kk ? FAST_COLOR[g.kk] : '#2F6F5A',
                sub: range + (g.i === 0 ? 'Hari ini' : g.i === 1 ? 'Besok' : g.i + ' hari lagi'), on: all, off: !all, btn: all ? 'Direncanakan' : 'Ikut puasa',
                tg: (e) => { if (e) e.stopPropagation(); vib([6, 30, 8]); const pl = Object.assign({}, P.plan); if (all) g.infs.forEach((x) => delete pl[x.key]); else g.infs.forEach((x) => { pl[x.key] = kindOf(x) || 'lain'; }); setP({ plan: pl }); toast(all ? 'Rencana puasa dibatalkan' : 'Insya Allah puasa ' + (n > 1 ? n + ' hari' : DAYN[f.date.getDay()]) + '. Sahur sampai adzan Subuh.'); },
                open: () => { vib(5); set({ sheet: 'fast', fastSel: f.key }); } };
            });
            const used = new Set(grid.filter(Boolean).map((c) => kindOf(c)).filter(Boolean));
            const forbidHere = grid.some((c) => c && c.forbid);
            return { upList: rows, upOn: rows.length > 0, upNone: rows.length === 0,
              legendLite: [['senin', 'Senin/Kamis', ['senin', 'kamis']], ['bidh', 'Ayyamul Bidh', ['bidh']], ['arafah', 'Arafah', ['arafah']], ['asyura', "Asyura/Tasu'a", ['asyura', 'tasua']], ['syawal', 'Syawal', ['syawal']], ['ramadhan', 'Ramadhan', ['ramadhan']]].filter((x) => x[2].some((k) => used.has(k))).map((x) => ({ c: FAST_COLOR[x[0]], t: x[1] })),
              forbidHere };
          })(),
          qadhaN: P.qadhaHide ? '••' : String(P.qadha || 0), qadhaSub: !P.qadha ? 'Tidak ada utang puasa. Alhamdulillah.' : 'hari yang perlu diganti sebelum Ramadhan berikutnya',
          qadhaMinus: () => { vib(4); setP({ qadha: Math.max(0, (P.qadha || 0) - 1) }); }, qadhaPlus: () => { vib(4); setP({ qadha: (P.qadha || 0) + 1 }); },
          qadhaEye: () => { vib(4); setP({ qadhaHide: !P.qadhaHide }); }, qadhaEyeLabel: P.qadhaHide ? 'Tampilkan jumlah' : 'Sembunyikan jumlah', qadhaEyeIcon: P.qadhaHide ? 'M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A9.6 9.6 0 0 1 12 5c5 0 9 4.5 10 7-.4 1-1.2 2.3-2.4 3.5M6.3 6.3C4.3 7.6 2.8 9.6 2 12c1 2.5 5 7 10 7 1.8 0 3.4-.5 4.8-1.3' : 'M2 12c1-2.5 5-7 10-7s9 4.5 10 7c-1 2.5-5 7-10 7S3 14.5 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
          qadhaText: QADHA.text, qadhaSrc: srcs(QADHA.sources),
          offSegX: ((off + 1) * 100) + '%', offM: () => { vib(4); setP({ hijriOffset: -1 }); }, off0: () => { vib(4); setP({ hijriOffset: 0 }); }, offP: () => { vib(4); setP({ hijriOffset: 1 }); },
          fRemindTrack: P.remind ? '#2F6F5A' : '#DCDDD6', fRemindKnob: P.remind ? '22px' : '2px', fRemindT: () => { vib(5); setP({ remind: !P.remind }); toast(P.remind ? 'Pengingat puasa dimatikan' : 'Pengingat sahur & berbuka dinyalakan'); },
          fRemindNote: isNative ? 'Sahur 45 menit sebelum Subuh dan saat Maghrib, untuk hari yang direncanakan dan Ramadhan.' : 'Berlaku di aplikasi Android. Di website, lihat kartu di Beranda.',
          sahurText: SAHUR.text, sahurSrc: srcs(SAHUR.sources), puasaReview: PUASA_REVIEW_NOTE,
        };
        // day sheet
        const sel = s.fastSel ? dayInfo(fromKey(s.fastSel), off) : ti, sk = kindOf(sel), selPast = sel.key < tk, selFuture = sel.key > tk, selDone = !!P.done[sel.key], selPlan = !!P.plan[sel.key];
        const fad = sel.forbid ? FORBID[sel.forbid] : sk ? FADHILAH[sk] : sel.fridayAlone ? JUMAT : null;
        const sheet = {
          sheetFast: s.sheet === 'fast', fsDate: DAYN[sel.date.getDay()] + ', ' + sel.date.getDate() + ' ' + MONN[sel.date.getMonth()] + ' ' + sel.date.getFullYear(), fsHijri: hLabel(sel.hijri),
          fsTitle: sel.forbid ? FORBID_LABEL[sel.forbid] + ' · dilarang berpuasa' : sk ? FAST_LABEL[sk] : sel.fridayAlone ? 'Jumat' : 'Tidak ada puasa khusus',
          fsKinds: sel.kinds.slice(1).map((k) => ({ t: FAST_LABEL[k], c: FAST_COLOR[k] })), fsTitleColor: sel.forbid ? '#A0523C' : '#101814', fsDot: sk ? FAST_COLOR[sk] : sel.forbid ? '#C77E68' : '#C9D0CB',
          fsHasFad: !!fad, fsText: fad ? fad.text : '', fsNote: fad && fad.note ? fad.note : sel.fridayAlone ? 'Bila ingin puasa hari Jumat, iringi dengan Kamis atau Sabtu.' : '', fsSrc: fad ? srcs(fad.sources) : [],
          fsNoFad: !fad && !sel.forbid, fsPlain: 'Hari biasa. Tetap bisa dipakai untuk mengganti utang puasa (qadha).',
          fsCanAct: !sel.forbid, fsStatus: selDone ? 'Sudah puasa' + (P.done[sel.key] === 'qadha' ? ' (qadha)' : '') : selPlan ? 'Direncanakan' : '', fsStatusOn: selDone || selPlan,
          fsPlanOn: !sel.forbid && !selPast && !selDone, fsPlanLabel: selPlan ? 'Batalkan rencana' : sel.key === tk ? 'Saya puasa hari ini' : 'Rencanakan puasa', fsPlanBg: selPlan ? '#F3F3EF' : '#2F6F5A', fsPlanFg: selPlan ? '#3B4640' : '#FFFFFF',
          fsPlan: () => (selPlan ? unplan(sel) : plan(sel)),
          fsDoneOn: !sel.forbid && !selFuture, fsDoneLabel: selDone ? 'Hapus tanda' : 'Tandai sudah puasa', fsDone: () => { if (selDone) unDone(sel); else { markDone(sel); toast('Alhamdulillah, tercatat'); } },
          fsQadhaOn: !sel.forbid && !selFuture && !selDone && (P.qadha || 0) > 0, fsQadha: () => { markDone(sel, 'qadha'); setS({ puasa: Object.assign({}, useSettings.getState().puasa, { qadha: Math.max(0, (P.qadha || 0) - 1) }) }); toast('Qadha tercatat. Sisa ' + Math.max(0, (P.qadha || 0) - 1) + ' hari.'); },
        };
        return Object.assign(homeFast, view, sheet);
      })(),
      ...(() => { const pg = s.ppMode === 'pagi';
        const D = d.content.filter((c) => c.kind === 'dzikir' && c.group === 'pagi-petang' && (c.data.when === 'both' || c.data.when === s.ppMode)).map((c) => { const v = !pg && c.data.petang ? c.data.petang : {}; const srcs = c.sources; return { title: v.title || c.title, lat: v.latin || c.latin || '', ar: v.arabic || c.arabic || '', id: v.translation || c.translation || '', n: c.data.count, c: srcs.filter((x) => x.url).map((x) => [x.label, x.url]), g: (srcs.find((x) => x.grade) || {}).grade || '', lbl: srcs.map((x) => x.label) }; });
        if (!D.length) D.push({ title: 'Menunggu pemeriksaan ustadz', lat: '', ar: '', id: 'Dzikir pagi dan petang akan tampil setelah diperiksa ustadz.', n: 1, c: [], g: '', lbl: [] });
        const N = D.length, i = Math.min(s.ppIdx, N - 1), dd = D[i], doneN = D.filter((x, k) => s.ppDone[k]).length;
        const markDay = () => bumpActivity(() => (pg ? { dzikir_pagi: true } : { dzikir_petang: true }));
        // home card: dzikir pagi from Subuh until Dzuhur, dzikir petang from Ashar until Isya (display window only)
        const tn = now.getTime(), hm = tn >= d.times.subuh.getTime() && tn < d.times.dzuhur.getTime() ? 'pagi' : tn >= d.times.ashar.getTime() && tn < d.times.isya.getTime() ? 'petang' : null;
        const hN = hm ? d.content.filter((c) => c.kind === 'dzikir' && c.group === 'pagi-petang' && (c.data.when === 'both' || c.data.when === hm)).length : 0;
        const hDone = hm ? !!(hm === 'pagi' ? d.act.dzikir_pagi : d.act.dzikir_petang) : false, hSame = s.ppMode === hm;
        const hCnt = hDone ? hN : hSame ? Object.keys(s.ppDone).length : 0;
        const homePP = { homePPOn: !!hm && hN > 0, homePPTitle: hm === 'pagi' ? 'Dzikir pagi' : 'Dzikir petang', homePPSub: hDone ? 'Sudah dibaca hari ini. Barakallahu fiik.' : hCnt ? hCnt + ' dari ' + hN + ' bacaan · lanjutkan' : hN + ' bacaan · ' + (hm === 'pagi' ? 'sebelum Dzuhur' : 'sebelum Isya'),
          homePPBtn: hDone ? 'Selesai' : hCnt ? 'Lanjut' : 'Mulai', homePPBtnBg: hDone ? '#E4EEE9' : '#2F6F5A', homePPBtnFg: hDone ? '#2F6F5A' : '#FFFFFF', homePPW: (hN ? Math.round((hCnt / hN) * 100) : 0) + '%', homePPProg: hCnt > 0 && !hDone, homePPPad: hCnt > 0 && !hDone ? '14px 14px 16px' : '14px',
          homePPBg: hm === 'pagi' ? 'linear-gradient(135deg, #FBF3E2 0%, #F3F3EF 100%)' : 'linear-gradient(135deg, #E8ECEF 0%, #F3F3EF 100%)',
          openHomePP: go('sholat', Object.assign({ sView: 'pp', ppMode: hm || 'pagi' }, hSame ? {} : { ppIdx: 0, ppCount: 0, ppDone: {} })) };
        return { ...homePP, ppShort: ((pg ? d.act.dzikir_pagi : d.act.dzikir_petang) ? 'Selesai' : (pg ? 'Pagi ' : 'Petang ') + doneN + '/' + N), ppSub: doneN + ' dari ' + N + ' selesai · ' + (pg ? 'setelah Subuh' : 'setelah Ashar'), ppTileSub: (pg ? 'Pagi' : 'Petang') + ' · ' + ((pg ? d.act.dzikir_pagi : d.act.dzikir_petang) ? 'selesai hari ini' : doneN + '/' + N + ' selesai'), ppSegX: pg ? '0%' : '100%',
          ppPagi: () => set({ ppMode: 'pagi', ppIdx: 0, ppCount: 0, ppDone: {} }), ppPetang: () => set({ ppMode: 'petang', ppIdx: 0, ppCount: 0, ppDone: {} }),
          ppSteps: D.map((x, k) => ({ bg: s.ppDone[k] ? '#2F6F5A' : k === i ? '#9DBFAF' : '#DCDDD6', go: () => set({ ppIdx: k, ppCount: 0 }) })),
          ppLat: dd.lat, ppNo: (i + 1) + '/' + N, ppTitle: dd.title.toUpperCase(), ppTimes: dd.n + 'x', ppAr: dd.ar, ppId: dd.id, ppSize: dd.ar.length > 120 ? '20px' : dd.ar.length > 60 ? '25px' : '32px', ppCls: s.bumpKey ? 'tA' : 'tB', ppGrade: dd.g,
          ppC1: dd.c[0] ? dd.c[0][0] : '', ppU1: dd.c[0] ? dd.c[0][1] : '#', ppD1: dd.c[0] ? 'inline-flex' : 'none', ppC2: dd.c[1] ? dd.c[1][0] : '', ppU2: dd.c[1] ? dd.c[1][1] : '#', ppD2: dd.c[1] ? 'inline-flex' : 'none',
          ppCount: s.ppDone[i] ? dd.n : s.ppCount, ppRing: (263.9 * (1 - (s.ppDone[i] ? 1 : s.ppCount / dd.n))).toFixed(1), ppTapCls: s.dzBump ? 'tA' : 'tB',
          ppHint: s.ppDone[i] ? 'Selesai. Ketuk Lewati untuk lanjut.' : dd.n === 1 ? 'Baca sekali, lalu ketuk.' : 'Ketuk setiap selesai membaca. ' + (dd.n - s.ppCount) + ' lagi.',
          ppTap: () => { if (s.ppDone[i]) return; vib(8); const c = s.ppCount + 1; if (c >= dd.n) { const nd = Object.assign({}, s.ppDone, { [i]: true }), all = Object.keys(nd).length === N, nx = D.findIndex((x, k) => k > i && !nd[k]); set({ ppDone: nd, ppCount: 0, dzBump: !s.dzBump, bumpKey: !s.bumpKey, ppIdx: all || nx === -1 ? i : nx }); if (all) markDay(); toast(all ? 'MasyaAllah, dzikir ' + s.ppMode + ' selesai' : dd.title + ' selesai'); } else set({ ppCount: c, dzBump: !s.dzBump }); },
          ppPrev: () => set({ ppIdx: Math.max(0, i - 1), ppCount: 0, bumpKey: !s.bumpKey }), ppNext: () => set({ ppIdx: Math.min(N - 1, i + 1), ppCount: 0, bumpKey: !s.bumpKey }),
          ppList: D.map((x, k) => ({ title: x.title, meta: x.n + 'x · ' + x.lbl.map(shortSrc).join(', '), mark: s.ppDone[k] ? '✓' : String(k + 1), dot: s.ppDone[k] ? '#2F6F5A' : 'transparent', bd: s.ppDone[k] ? '#2F6F5A' : k === i ? '#2F6F5A' : '#D3DDD7', bg: k === i ? '#F4F6F3' : 'transparent', go: () => { set({ ppIdx: k, ppCount: 0 }); top(); } })),
          ppNote: 'Baru ' + N + ' dzikir yang tampil. Teks lengkap dan urutannya disalin dari buku setelah diperiksa ustadz.' }; })(),
      // ---- learning target planner
      ...(() => {
        const tDays = st.learnDays || [1, 1, 1, 1, 1, 1, 1], tMin = st.dailyMinutes || 10;
        const nDays = tDays.filter(Boolean).length, weekly = tMin * nDays;
        const remain = lessons.filter((l) => !doneL.has(l.id)).reduce((a, l) => a + l.data.minutes, 0);
        const base = now.getTime(), days = weekly ? Math.ceil(remain / weekly * 7) : 9999, fin = base + days * dayMs, ramT = ram.getTime(), end = ramT + 112 * dayMs;
        const span = end - base, before = fin <= ramT, endD = new Date(end);
        const fmtD = (ms) => { const x = new Date(ms); return x.getDate() + ' ' + MON[x.getMonth()] + ' ' + x.getFullYear(); };
        const dn = ['S', 'S', 'R', 'K', 'J', 'S', 'M'], full = ['Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu', 'Minggu'];
        return { tMin: tMin, tDaysN: nDays, onTMin: (e) => { setS({ dailyMinutes: Number(e.target.value) }); set({ bumpKey: !s.bumpKey }); },
          tDayList: dn.map((x, k) => ({ d: x, aria: full[k] + (tDays[k] ? ' aktif' : ' libur'), bd: tDays[k] ? '#2F6F5A' : '#E2E5E0', bg: tDays[k] ? '#2F6F5A' : '#FFFFFF', fg: tDays[k] ? '#FFFFFF' : '#5B6660', toggle: () => { vib(4); const a = tDays.slice(); a[k] = a[k] ? 0 : 1; setS({ learnDays: a, daysPerWeek: a.filter(Boolean).length }); set({ bumpKey: !s.bumpKey }); } })),
          tbDate: !remain ? 'sudah selesai' : weekly ? fmtD(fin) : 'pilih minimal 1 hari', tbFill: Math.min(100, Math.max(3, (fin - base) / span * 100)).toFixed(1) + '%', tbRam: ((ramT - base) / span * 100).toFixed(1) + '%',
          ramLabel: 'Ramadhan ± ' + ram.getDate() + ' ' + MON[ram.getMonth()], endLabel: MON[endD.getMonth()] + ' ' + endD.getFullYear(),
          tbBadge: !weekly ? 'Belum diatur' : before ? 'Sebelum Ramadhan' : 'Setelah Ramadhan', tbBadgeBg: before && weekly ? '#E6EDE8' : '#F4EEE2', tbBadgeFg: before && weekly ? '#2F6F5A' : '#8A6A2E', tbCls: s.bumpKey ? 'tA' : 'tB',
          tbNote: !weekly ? '' : before ? weekly + ' menit/pekan. Tahap 6 selesai sebelum Ramadhan, insya Allah.' : 'Mau selesai sebelum Ramadhan? Coba ' + Math.ceil(remain / ((ramT - base) / dayMs / 7) / Math.max(1, nDays) / 5) * 5 + ' menit/hari.',
          tbSave: async () => { vib(8); set({ sheet: null }); setS({ notify: Object.assign({}, st.notify, { ngaji: true }) }); const r = await enablePush(); syncReminderPrefs(cur ? cur.title : undefined); toast(r === 'ok' || r === 'no-server' ? 'Target tersimpan · pengingat ' + nDays + ' hari/pekan' : 'Target tersimpan. Izinkan notifikasi untuk pengingat.'); } }; })(),
      // ---- kurban
      ...(() => { const rem = Math.max(0, kTarget - kurban), eid = plan ? atNoon(plan.eid_date) : nextIdulAdha(now), months = Math.max(1, Math.floor((eid - now) / (30.44 * dayMs))), need = Math.ceil(rem / months / 50000) * 50000, kMonthly = st.kurbanMonthly || 500000, mNeeded = kMonthly ? Math.ceil(rem / kMonthly) : 99;
        const finD = new Date(now.getFullYear(), now.getMonth() + mNeeded, 1), ok = mNeeded <= months, eh = toHijri(eid);
        return { kWeeks: Math.max(0, Math.ceil((eid - now) / (7 * dayMs))), kTargetText: rp(kTarget), kRemainText: rp(rem), jarY: (40 + 92 * (1 - kPct / 100)).toFixed(1), kCls2: s.coinKey ? 'tA' : 'tB', coinCls: s.coinKey ? 'coinA' : 'coinB',
          eidLabel: 'Idul Adha ' + eh.year + ' H · ± ' + eid.getDate() + ' ' + MON[eid.getMonth()] + ' ' + eid.getFullYear(),
          kTypes: [['kambing', 'Kambing'], ['sapi-1-7', 'Patungan sapi'], ['sapi', 'Sapi']].map((k, i) => ({ name: k[1], price: (i === 1 ? '1/7 · ' : '') + rupiahShort(ANIMALS[k[0]].price).replace(' ', ''), bd: i === kTypeIdx ? '#A88B55' : '#EEE8DA', bg: i === kTypeIdx ? '#FAF7EF' : '#FFFFFF', pick: () => { vib(5); this.saveKurbanType(i); } })),
          kEidShort: '± ' + eid.getDate() + ' ' + MON[eid.getMonth()] + ' ' + eid.getFullYear(), kWeeksText: Math.max(0, Math.ceil((eid - now) / (7 * dayMs))) + ' pekan', kNeedText: rem === 0 ? 'Tercapai' : rp(need) + '/bulan', kTypeName: ['Kambing', 'Patungan sapi (1/7)', 'Sapi'][kTypeIdx],
          kMiles: [25, 50, 75].map((m) => ({ l: m + '%', bg: kPct >= m ? '#FFFFFF' : '#E2D8C2' })),
          kMonthly: kMonthly, kMonthlyText: rp(kMonthly), onKMonthly: (e) => setS({ kurbanMonthly: Number(e.target.value) }),
          kPlan: rem === 0 ? 'Alhamdulillah, target tercapai' : ok ? 'Tercapai ± ' + MON[finD.getMonth()] + ' ' + finD.getFullYear() + ', sebelum Idul Adha' : 'Belum cukup. Butuh ' + rp(need) + '/bulan agar tercapai', kPlanFg: rem === 0 || ok ? '#2F6F5A' : '#A8642E', kPlanCls: '',
          kQuick: [100000, 250000, 500000].map((n) => ({ label: '+' + (n >= 1000000 ? n / 1000000 + 'jt' : n / 1000 + 'rb'), add: () => { vib(10); set({ coinKey: !s.coinKey }); this.addKurban(n); toast('Tercatat ' + rp(n)); } })) }; })(),
      // ---- sedekah
      ...(() => { const CAT = [['Masjid', 'M12 3c.5 2.5 5 3.5 5 8H7c0-4.5 4.5-5.5 5-8zM5 21v-8h14v8M10 21v-3.5a2 2 0 0 1 4 0V21', '#2F6F5A', '#E6EDE8'], ['Anak yatim', 'M4 11l8-6 8 6v9H4zM12 13.5a2 2 0 1 0 1.6 3.2 1.6 1.6 0 0 1-1.6-3.2z', '#A88B55', '#F2EDE2'], ['Keluarga', 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-5h4v5', '#5E8C78', '#ECF1EE'], ['Umum', 'M9 10a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 13v6M17.5 2.5a4 4 0 1 0 3.5 6 3.2 3.2 0 0 1-3.5-6z', '#8A6A2E', '#F4EEE2'], ['Kurban', 'M4 9h16v11H4zM6 9V6h12v3M12 12.5a2 2 0 1 0 1.6 3.2 1.6 1.6 0 0 1-1.6-3.2z', '#A88B55', '#F2EDE2']];
        const catIdx = { masjid: 0, yatim: 1, keluarga: 2, umum: 3 };
        const hide = st.hideAmounts, mask = (txt) => (hide ? 'Rp •••••' : txt), target = st.sedekahMonthlyTarget || 300000, pct = Math.min(100, Math.round(sedekah / target * 100));
        const byDay = {}; sedMonth.forEach((r) => { const dd = +r.date.slice(8); (byDay[dd] = byDay[dd] || []).push(r); });
        const y0 = now.getFullYear(), m0 = now.getMonth(), nDays = new Date(y0, m0 + 1, 0).getDate(), lead = (new Date(y0, m0, 1).getDay() + 6) % 7, todayD = now.getDate();
        const cal = ['S', 'S', 'R', 'K', 'J', 'S', 'M'].map((x) => ({ t: x, bg: 'transparent', fg: '#8E9590', bd: '0', op: 1, aria: x, dot: 'transparent', pick: () => {} }));
        for (let k = 0; k < lead; k++) cal.push({ t: '', bg: 'transparent', fg: '#FFFFFF', bd: '0', op: 0, aria: '', dot: 'transparent', pick: () => {} });
        for (let dd = 1; dd <= nDays; dd++) { const has = !!byDay[dd], fut = dd > todayD, sel = dd === s.sedDay; cal.push({ t: String(dd), aria: dd + ' ' + MONTH[m0] + (has ? ', ada sedekah' : ''), bg: sel ? '#2F6F5A' : has ? '#E1EEE7' : '#F5F5F1', fg: sel ? '#FFFFFF' : has ? '#1F5A48' : '#3B4640', bd: dd === todayD && !sel ? '1.5px solid #2F6F5A' : '0', op: fut ? 0.35 : 1, dot: has ? (sel ? '#E3CD9A' : '#2F6F5A') : 'transparent', pick: () => { if (!fut) { vib(4); set({ sedDay: dd, bumpKey: !s.bumpKey }); } } }); }
        const presets = [10000, 20000, 50000, 100000];
        const dayRows = byDay[s.sedDay] || [], dayTxt = dayRows.length ? s.sedDay + ' ' + MON[m0] + ': ' + mask(rp(dayRows.reduce((a, r) => a + r.amount, 0))) + ' · ' + dayRows.map((r) => CAT[catIdx[r.category]][0]).join(', ') : s.sedDay + ' ' + MON[m0] + ': belum ada catatan';
        const whenL = (dt) => (dt === date ? 'Hari ini' : (() => { const x = atNoon(dt); return DAYN[x.getDay()] + ', ' + x.getDate() + ' ' + MON[x.getMonth()]; })());
        const logs = d.sedekah.map((r) => ({ what: 'Sedekah ' + CAT[catIdx[r.category]][0].toLowerCase(), amt: r.amount, cat: catIdx[r.category], date: r.date, at: r.updated_at, id: r.id, t: 'sedekah' })).concat(d.deposits.map((r) => ({ what: 'Setoran kurban', amt: r.amount, cat: 4, date: r.date, at: r.updated_at, id: r.id, t: 'kurban' }))).sort((a, b) => (b.date + b.at).localeCompare(a.date + a.at)).slice(0, 30);
        return { monthLabel: MONTH[m0].toUpperCase() + ' ' + y0, sedRing: (245 * (1 - pct / 100)).toFixed(1), sedPct: pct + '%', sedShow: mask(rp(sedekah)), sedEye: hide ? 'M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.5 6.6C3.8 8.3 2 12 2 12s3.5 7 10 7c1.7 0 3.2-.4 4.5-1' : 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', sedHideAria: hide ? 'Tampilkan nominal' : 'Sembunyikan nominal', sedHideT: () => setS({ hideAmounts: !hide }),
          sedTargetText: rp(target), sedTMinus: () => setS({ sedekahMonthlyTarget: Math.max(50000, target - 50000) }), sedTPlus: () => setS({ sedekahMonthlyTarget: target + 50000 }),
          sedCal: cal, sedDayText: dayTxt, sedDayCls: s.bumpKey ? 'tA' : 'tB',
          sedBarW: Math.max(2, pct) + '%', sedTargetLine: hide ? pct + '% dari target' : pct + '% dari target ' + rp(target), sedRemain: sedekah >= target ? 'Target bulan ini tercapai, alhamdulillah' : hide ? 'Terus semangat bersedekah' : 'Kurang ' + rp(target - sedekah) + ' lagi',
          sedTEditOn: !!s.sedTEdit, sedTEditT: () => { vib(4); set({ sedTEdit: !s.sedTEdit }); }, sedTEditLabel: s.sedTEdit ? 'Selesai' : 'Ubah target',
          sedDaysN: Object.keys(byDay).length + ' hari', sedCountN: sedMonth.length + ' kali', sedTopCat: (() => { const m = {}; sedMonth.forEach((r) => { m[r.category] = (m[r.category] || 0) + r.amount; }); const k = Object.keys(m).sort((a, b) => m[b] - m[a])[0]; return k ? CAT[catIdx[k]][0] : '-'; })(),
          ...(() => { const lastS = d.sedekah.slice().sort((a, b) => (b.date + b.updated_at).localeCompare(a.date + a.updated_at))[0]; return { sedRepeatOn: !!lastS, sedRepeatText: lastS ? 'Ulangi ' + (lastS.amount >= 1000000 ? (lastS.amount / 1000000).toLocaleString('id-ID') + 'jt' : Math.round(lastS.amount / 1000) + 'rb') + ' · ' + CAT[catIdx[lastS.category]][0] : '', sedRepeat: () => { if (!lastS) return; vib(10); set({ bumpKey: !s.bumpKey, sedDay: todayD }); this.addSedekah(lastS.amount, catIdx[lastS.category]); toast('Tercatat ' + rp(lastS.amount)); } }; })(),
          sedCats: CAT.slice(0, 4).map((c, i) => ({ label: c[0], icon: c[1], ic: c[2], bd: i === s.sedCat ? c[2] : '#EEF0EC', bg: i === s.sedCat ? c[3] : '#FFFFFF', pick: () => { vib(4); set({ sedCat: i }); } })),
          sedAmtText: rp(s.sedAmt), sedAmtCls: s.bumpKey ? 'tA' : 'tB', sedCatName: CAT[s.sedCat][0],
          sedMinus: () => set({ sedAmt: Math.max(5000, s.sedAmt - 5000), bumpKey: !s.bumpKey }), sedPlus: () => set({ sedAmt: s.sedAmt + 5000, bumpKey: !s.bumpKey }),
          sedPresets: presets.map((n) => ({ label: n / 1000 + 'rb', bd: n === s.sedAmt ? '#2F6F5A' : '#E2E5E0', bg: n === s.sedAmt ? '#E6EDE8' : '#FFFFFF', fg: n === s.sedAmt ? '#2F6F5A' : '#3B4640', pick: () => set({ sedAmt: n, bumpKey: !s.bumpKey }) })),
          sedSave: () => { vib(10); set({ bumpKey: !s.bumpKey, sedDay: todayD }); this.addSedekah(s.sedAmt, s.sedCat); toast('Tercatat ' + rp(s.sedAmt)); },
          logRows: logs.filter((l) => (s.seg === 2 ? l.t === 'kurban' : l.t === 'sedekah')).map((l) => { const c = CAT[l.cat]; return { what: l.what, when: whenL(l.date), amt: mask(rp(l.amt)), icon: c[1], ic: c[2], bg: c[3] }; }),
          logEmpty: !logs.some((l) => (s.seg === 2 ? l.t === 'kurban' : l.t === 'sedekah')), logEmptyText: s.seg === 2 ? 'Belum ada setoran. Mulai dari yang kecil, insya Allah.' : 'Belum ada catatan sedekah bulan ini.',
          logs: logs }; })(),
      // ---- profile
      ...(() => {
        const allAct = d.activity, t1 = inTahap(1), juz1 = juzRead[0] >= juzSize[0];
        const sholat5 = weekDates.some((dt) => WAJIB.every((k) => d.prayerWeek.some((r) => r.date === dt && r.key === k)));
        const sedDays = new Set(sedMonth.map((r) => r.date)).size;
        const B = [['7 hari istiqamah', 'M12 3l2.2 3.8L18.4 6l-.8 4.2L21 12l-3.4 1.8.8 4.2-4.2-.8L12 21l-2.2-3.8-4.2.8.8-4.2L3 12l3.4-1.8L5.6 6l4.2.8z', d.streak.best >= 7], ['Khatam juz 1', 'M3.5 6.5c3-1.3 5.8-.9 8.5 1 2.7-1.9 5.5-2.3 8.5-1v10c-3-1.3-5.8-.9-8.5 1-2.7-1.9-5.5-2.3-8.5-1zM12 7.5v10', juz1], ['Tahap 1 selesai', 'M6 21V10a6 6 0 0 1 12 0v11zM12 8.5v8', t1.length > 0 && t1.every((l) => doneL.has(l.id))], ['Dzikir 100', 'M12 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 17v3', allAct.some((a) => a.dzikir_bada > 0)], ['Pagi petang', 'M3 18h18M7 18a5 5 0 0 1 10 0M12 7v3', allAct.some((a) => a.dzikir_pagi && a.dzikir_petang)], ['Sedekah rutin', 'M9 10a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 13v6', sedDays >= 5], ['Sholat 5 waktu', 'M12 3c.5 2.5 5 3.5 5 8H7c0-4.5 4.5-5.5 5-8zM5 21v-8h14v8', sholat5]];
        const got = B.filter((b) => b[2]).length, sw = (on, k) => ({ [k + 'Track']: on ? '#2F6F5A' : '#DCDDD6', [k + 'Knob']: on ? '22px' : '2px' });
        const cof = [[1, 15000], [2, 25000], [3, 50000]], ci = cofSel;
        const notifOn = WAJIB.some((k) => st.notify[k]) || st.notify.ngaji;
        return Object.assign({ openProfil: () => { vib(5); top(); if (!(st.coachSeen || {}).profileOpened) setS({ coachSeen: Object.assign({}, st.coachSeen, { profileOpened: true }) }); set({ tab: 'profil', y: 0, navMin: false }); }, pSholat: go('sholat', { sView: 'jadwal' }), pJuz: go('quran', { qView: 'list' }), pLesson: go('belajar', { bView: 'map' }), goHome: go('home'), backProfil: () => this.back(go('home')),
          fullName: (d.profile && d.profile.name) || 'Sahabat Adwam', accountLine: DEMO ? 'Mode coba · data tersimpan di HP ini' : 'Akun Google',
          ...(() => {
            const maxDay = Math.max(0, ...weekDates.map((dt) => WAJIB.filter((k) => d.prayerWeek.some((r) => r.date === dt && r.key === k)).length));
            // [current, target, unit, how to earn, where to go]
            const P = [
              [Math.min(7, d.streak.best), 7, 'hari', 'Belajar, membaca, atau berdzikir 7 hari berturut-turut.', go('belajar', { bView: 'map' })],
              [Math.min(juzSize[0], juzRead[0]), juzSize[0], 'ayat', 'Baca seluruh ayat juz 1 di tab Quran.', go('quran', { qView: 'list' })],
              [t1.filter((l) => doneL.has(l.id)).length, Math.max(1, t1.length), 'pelajaran', 'Selesaikan semua pelajaran Tahap 1 (huruf hijaiyah).', go('belajar', { bView: 'map' })],
              [allAct.some((a) => a.dzikir_bada > 0) ? 1 : 0, 1, 'kali', 'Selesaikan dzikir setelah sholat sekali.', go('sholat', { sView: 'tasbih' })],
              [allAct.some((a) => a.dzikir_pagi && a.dzikir_petang) ? 1 : 0, 1, 'hari', 'Baca dzikir pagi dan petang di hari yang sama.', go('sholat', { sView: 'pp' })],
              [Math.min(5, sedDays), 5, 'hari', 'Catat sedekah di 5 hari berbeda dalam sebulan.', go('catatan', { seg: 1 })],
              [Math.min(5, maxDay), 5, 'sholat', 'Catat kelima sholat wajib dalam satu hari.', go('sholat', { sView: 'jadwal' })]];
            const list = B.map((b, i) => { const p = P[i], r = b[2] ? 1 : Math.min(1, p[0] / p[1]); return { i, name: b[0], icon: b[1], got: b[2], r, cur: b[2] ? p[1] : p[0], max: p[1], unit: p[2], how: p[3], go: p[4] }; });
            const near = list.filter((x) => !x.got).sort((a, b) => b.r - a.r)[0];
            const sel = s.badgeSel != null ? list[s.badgeSel] : null;
            return {
              badges: list.map((b) => ({ name: b.name, icon: b.icon, op: b.got ? 1 : 0.6, fill: b.got ? '#E6EDE8' : '#F3F3EF', stroke: b.got ? '#2F6F5A' : '#D3DDD7', ic: b.got ? '#2F6F5A' : '#8E9590',
                barW: Math.max(4, b.r * 100).toFixed(0) + '%', barBg: b.got ? '#2F6F5A' : '#C9B37E', prog: b.got ? 'Terbuka' : b.cur + '/' + b.max,
                pick: () => { vib(5); set({ badgeSel: b.i, sheet: 'badge' }); } })),
              nearOn: !!near, nearName: near ? near.name : '', nearProg: near ? near.cur + ' dari ' + near.max + ' ' + near.unit : '', nearW: near ? Math.max(4, near.r * 100).toFixed(0) + '%' : '0%', nearIcon: near ? near.icon : '', nearTap: () => { if (near) { vib(5); set({ badgeSel: near.i, sheet: 'badge' }); } },
              sheetBadge: s.sheet === 'badge' && !!sel, bsName: sel ? sel.name : '', bsIcon: sel ? sel.icon : '', bsGot: !!(sel && sel.got), bsNot: !!(sel && !sel.got), bsHow: sel ? sel.how : '',
              bsProg: sel ? (sel.got ? 'Alhamdulillah, lencana ini sudah terbuka.' : sel.cur + ' dari ' + sel.max + ' ' + sel.unit) : '', bsW: sel ? Math.max(4, sel.r * 100).toFixed(0) + '%' : '0%',
              bsGo: () => { if (sel) { set({ sheet: null }); sel.go(); } },
            };
          })(),
          badgeText: got + ' dari ' + B.length + ' terbuka', badgeCls: s.bumpKey ? 'tA' : 'tB',
          ...(() => { const md = st.mushafStyle === 'madinah'; const C = (on) => ({ bd: on ? '#2F6F5A' : '#E2E5E0', bg: on ? '#F1F7F4' : '#FFFFFF', chk: on ? 1 : 0, cls: on ? 'pop' : '' });
            const id = C(!md), mm = C(md);
            return { msIdBd: id.bd, msIdBg: id.bg, msIdChk: id.chk, msIdCls: id.cls, msMdBd: mm.bd, msMdBg: mm.bg, msMdChk: mm.chk, msMdCls: mm.cls,
              pvAr: md ? 'ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ' : 'اَللّٰهُ لَآ اِلٰهَ اِلَّا هُوَۚ اَلْحَيُّ الْقَيُّوْمُ',
              pvStyle: md ? 'Madinah' : 'Indonesia',
              msDiffs: [['Alif di awal kata', 'اَللّٰهُ', 'ٱللَّهُ'], ['Hamzah di bawah alif', 'اِلٰهَ', 'إِلَٰهَ'], ['Sukun di huruf panjang', 'الْقَيُّوْمُ', 'ٱلْقَيُّومُ']].map((x) => ({ label: x[0], id: x[1], md: x[2], idFg: md ? '#8E9590' : '#1F4F40', mdFg: md ? '#1F4F40' : '#8E9590', idBg: md ? 'transparent' : '#EAF3EE', mdBg: md ? '#EAF3EE' : 'transparent' })) }; })(),
          mushafX: st.mushafStyle === 'madinah' ? '100%' : '0%', mushafId: () => { if (st.mushafStyle === 'madinah') { vib(5); setS({ mushafStyle: 'indonesia' }); toast('Mushaf: Indonesia (Kemenag)'); } }, mushafMd: () => { if (st.mushafStyle !== 'madinah') { vib(5); setS({ mushafStyle: 'madinah' }); toast('Mushaf: Madinah'); } },
          arSize: st.arabicSize, arSizePx: st.arabicSize + 'px', onArSize: (e) => setS({ arabicSize: Number(e.target.value) }),
          arSizeName: st.arabicSize <= 26 ? 'Kecil' : st.arabicSize <= 32 ? 'Sedang' : st.arabicSize <= 40 ? 'Besar' : 'Sangat besar',
          arDec: () => { vib(4); setS({ arabicSize: Math.max(22, st.arabicSize - 2) }); }, arInc: () => { vib(4); setS({ arabicSize: Math.min(48, st.arabicSize + 2) }); },
          notifOnS: notifOn,
          notifSub: (() => { const n = WAJIB.filter((k) => st.notify[k]).length; if (!notifOn) return 'Mati · ketuk untuk diingatkan tiap waktu sholat'; return (n === 5 ? 'Semua waktu sholat' : n + ' waktu sholat') + (st.notify.ngaji ? ' + ngaji' : ''); })(),
          notifChips: [['subuh', 'Subuh'], ['dzuhur', 'Dzuhur'], ['ashar', 'Ashar'], ['maghrib', 'Maghrib'], ['isya', 'Isya'], ['ngaji', 'Ngaji']].map(([k, nm]) => { const on = !!st.notify[k]; return { name: nm, aria: 'Pengingat ' + nm + (on ? ' aktif' : ' mati'), bd: on ? '#2F6F5A' : '#DCE2DE', bg: on ? '#EEF5F1' : '#FFFFFF', fg: on ? '#1F4F40' : '#8E9590', fill: on ? 'currentColor' : 'none', icon: on ? 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0' : 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0M4 4l16 16', toggle: () => { vib(4); setS({ notify: Object.assign({}, st.notify, { [k]: !on }) }); syncReminderPrefs(); toast('Pengingat ' + nm + (on ? ' dimatikan' : ' dinyalakan')); } }; }),
          darkT: () => toast('Mode gelap menyusul, insya Allah'),
          notifT: async () => { if (notifOn) { setS({ notify: { subuh: false, dzuhur: false, ashar: false, maghrib: false, isya: false, ngaji: false } }); syncReminderPrefs(); toast('Notifikasi dimatikan'); } else { const r = await enablePush(); if (r === 'ok' || r === 'no-server') { setS({ notify: { subuh: true, dzuhur: true, ashar: true, maghrib: true, isya: true, ngaji: true } }); syncReminderPrefs(); toast('Notifikasi dinyalakan'); } else toast(r === 'denied' ? 'Izin notifikasi ditolak di browser' : 'Pasang Adwam ke layar utama dulu agar bisa memberi notifikasi'); } },
          soonToast: () => toast('Segera hadir, insya Allah'), placeName: city,
          openLoc: () => { vib(5); set({ sheet: 'loc' }); }, gpsLabel: s.locBusy ? 'Mencari lokasi…' : 'Pakai lokasi HP', useGps: () => this.locate(),
          cities: CITIES.map((c) => ({ name: c[0], meta: c[0] === city ? 'dipilih' : '', bg: c[0] === city ? '#F4F6F3' : '#FFFFFF', pick: () => { vib(4); setS({ place: { lat: c[1], lng: c[2], name: c[0] }, placeFromGps: false }); syncReminderPrefs(); set({ sheet: null }); toast('Lokasi: ' + c[0]); } })),
          methodInfo: () => toast('Kemenag RI: Subuh 20°, Isya 18°, ihtiyat 2 menit'), privacyInfo: () => toast('Catatanmu pribadi. Rekaman suara hanya di HP ini.'),
          goRujukan: () => d.navigate('/rujukan'), goUstadz: () => d.navigate('/ustadz'), goAdmin: () => d.navigate('/admin'),
          isReviewer: role === 'ustadz' || role === 'admin', isAdmin: role === 'admin', demo: DEMO, roleName: role, cycleRole: () => { const nx = { user: 'ustadz', ustadz: 'admin', admin: 'user' }[role]; d.setRole(nx); toast('Peran: ' + nx); },
          logout: () => { if (confirm('Keluar dari akun?')) d.signOut(); }, version: __APP_VERSION__,
          openCoffee: () => { vib(6); set({ sheet: 'coffee' }); },
          coffeeOpts: cof.map((c, i) => ({ cups: c[0] + ' kopi', price: rp(c[1]), bd: i === ci ? '#2F6F5A' : '#EEF0EC', bg: i === ci ? '#E6EDE8' : '#FFFFFF', pick: () => set({ cofIdx: i }) })), coffeePrice: rp(cof[ci][1]),
          coffeeGo: () => { const u = d.coffee.coffee_url; set({ sheet: null }); if (u) window.open(u, '_blank', 'noopener'); else toast('Halaman dukungan belum diatur admin'); } }, sw(false, 'dark'), sw(notifOn, 'notif')); })(),
      latinOn: st.latinOn, latD: st.latinOn ? 'block' : 'none', bismLat: 'Bismillahir-rahmanir-rahim', latBg: st.latinOn ? '#0E5E4A' : '#EDEDE8', latFg: st.latinOn ? '#FFFFFF' : '#3B4640', latTrack: st.latinOn ? '#2F6F5A' : '#DCDDD6', latKnob: st.latinOn ? '22px' : '2px', latinT: () => { vib(5); setS({ latinOn: !st.latinOn }); toast(st.latinOn ? 'Latin disembunyikan' : 'Latin ditampilkan'); },
      // ---- sunnah prayers
      ...(() => { const RW = [['qs', 'Qabliyah Subuh', 2, 'Subuh', 'sebelum'], ['qd', 'Qabliyah Dzuhur', 4, 'Dzuhur', 'sebelum'], ['bd', "Ba'diyah Dzuhur", 2, 'Dzuhur', 'sesudah'], ['bm', "Ba'diyah Maghrib", 2, 'Maghrib', 'sesudah'], ['bi', "Ba'diyah Isya", 2, 'Isya', 'sesudah']];
        const has = (k) => doneSet.has(k);
        const n = RW.reduce((a, r) => a + (has('rawatib-' + r[0]) ? r[2] : 0), 0), tg = (k, label) => () => { vib(8); const on = !has(k); this.setPrayer(k, on); set({ bumpKey: !s.bumpKey }); if (on) toast(label + ' tercatat'); };
        const OT = [['dhuha', 'Dhuha', 'Setelah matahari naik, sebelum Dzuhur · min. 2 rakaat', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 6.5L19 5', '#F2EDE2', '#A88B55'], ['witir', 'Qiyamul lail & witir', 'Setelah Isya sampai sebelum Subuh', 'M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5zM17 3l.6 1.4L19 5l-1.4.6L17 7l-.6-1.4L15 5l1.4-.6z', '#E6EBEF', '#4A5A66']];
        const INFO = [['Rawatib', 'sunnah.rawatib'], ['Dhuha', 'sunnah.dhuha'], ['Witir', 'sunnah.witir']].map((x) => { const it = item(x[1]); return [x[0], it ? (it.translation ? it.translation + ' ' : '') + (it.body || '') : 'Keterangan sedang diperiksa ustadz.', it ? it.sources.filter((z) => z.url).map((z) => [z.label.replace(/\s*no\.\s*/, ' ').replace(/\s*\(.*\)$/, ''), z.url]) : []]; });
        const inf = INFO[s.sunTab];
        const T = d.times || {}, nw = d.now || new Date(), M = 60000, t = (k) => (T[k] ? +T[k] : 0);
        const dhuhaAt = t('terbit') + 15 * M, dzuhurEnd = t('dzuhur') - 10 * M;
        // item: [key, title, rakaat label, when label]
        const I = { qs: ['rawatib-qs', 'Qabliyah Subuh', '2 rakaat', 'sebelum Subuh'], dhuha: ['dhuha', 'Dhuha', 'min. 2 rakaat', 'pagi, setelah matahari naik'], qd: ['rawatib-qd', 'Qabliyah Dzuhur', '4 rakaat', 'sebelum Dzuhur'], bd: ['rawatib-bd', "Ba'diyah Dzuhur", '2 rakaat', 'sesudah Dzuhur'], bm: ['rawatib-bm', "Ba'diyah Maghrib", '2 rakaat', 'sesudah Maghrib'], bi: ['rawatib-bi', "Ba'diyah Isya", '2 rakaat', 'sesudah Isya'], witir: ['witir', 'Qiyamul lail & witir', 'rakaat ganjil', 'malam, sebelum Subuh'] };
        const x = +nw, win = x < t('subuh') ? ['bi', 'witir'] : x < t('terbit') ? ['qs'] : x < dhuhaAt ? [] : x < dzuhurEnd ? ['dhuha'] : x < t('dzuhur') ? [] : x < t('ashar') ? ['qd', 'bd'] : x < t('maghrib') ? [] : x < t('isya') ? ['bm'] : ['bi', 'witir'];
        const nextWin = x < t('subuh') ? ['qs', 'Subuh ' + hhmm(T.subuh)] : x < dzuhurEnd ? (x < dhuhaAt ? ['dhuha', hhmm(new Date(dhuhaAt))] : ['qd', 'Dzuhur ' + hhmm(T.dzuhur)]) : x < t('maghrib') ? ['bm', 'Maghrib ' + hhmm(T.maghrib)] : x < t('isya') ? ['bi', 'Isya ' + hhmm(T.isya)] : ['qs', 'Subuh besok'];
        const curK = win.find((k) => !has(I[k][0])), doneWin = win.length && !curK;
        const nowItem = curK ? I[curK] : null;
        const chip = (k) => { const it = I[k], on = has(it[0]), isNow = k === curK; return { label: it[2], aria: it[1] + (on ? ' sudah' : ' belum'), on, off: !on, bg: on ? '#B8975A' : isNow ? '#FFFFFF' : '#F6F7F4', bd: on ? '#B8975A' : isNow ? '#B8975A' : '#E3E6E1', fg: on ? '#FFFFFF' : '#3B4640', cls: on ? 'pop' : '', ring: isNow && !on ? '0 0 0 4px rgba(184,151,90,.18)' : 'none', toggle: tg(it[0], it[1]) }; };
        const ROWS = [['Subuh', hhmm(T.subuh), x >= t('subuh'), [['qs', 'sebelum']]], ['Dhuha', hhmm(new Date(dhuhaAt)), x >= dhuhaAt, [['dhuha', '']]], ['Dzuhur', hhmm(T.dzuhur), x >= t('dzuhur'), [['qd', 'sebelum'], ['bd', 'sesudah']]], ['Maghrib', hhmm(T.maghrib), x >= t('maghrib'), [['bm', 'sesudah']]], ['Isya', hhmm(T.isya), x >= t('isya'), [['bi', 'sesudah']]], ['Malam', 'witir', x >= t('isya') || x < t('subuh'), [['witir', '']]]];
        const sunRows = ROWS.map((r, ri) => { const cur = r[3].some((c) => win.includes(c[0])), allOn = r[3].every((c) => has(I[c[0]][0])); return { name: r[0], time: r[1], rowBg: cur ? '#FBF6EA' : 'transparent', dotBg: allOn ? '#B8975A' : cur ? '#FFFFFF' : r[2] ? '#D9DED9' : '#FFFFFF', dotBd: allOn || cur ? '#B8975A' : '#D9DED9', lineOn: ri < ROWS.length - 1, nameFg: r[2] || cur ? '#101814' : '#8E9590', chips: r[3].map((c) => Object.assign(chip(c[0]), { pre: c[1] })) }; });
        const totalDone = n + (has('dhuha') ? 1 : 0) + (has('witir') ? 1 : 0);
        return { sunRows, sunNowOn: !!nowItem, sunNowTitle: nowItem ? nowItem[1] : '', sunNowSub: nowItem ? nowItem[2] + ' · ' + nowItem[3] : '', sunNowGo: nowItem ? tg(nowItem[0], nowItem[1]) : () => {},
          sunNextOn: !nowItem, sunNextText: doneWin ? 'Sunnah waktu ini sudah, masya Allah. Berikutnya ' + I[nextWin[0]][1] + ' (' + nextWin[1] + ').' : 'Berikutnya: ' + I[nextWin[0]][1] + ' · ' + nextWin[1],
          sunStars: Array.from({ length: 7 }, (_, i) => ({ bg: i < totalDone ? '#B8975A' : '#E8EBE6' })),
          rwSub: n >= 12 ? 'Rawatib lengkap hari ini, masya Allah' : n + ' dari 12 rakaat rawatib hari ini', sunFadOn: !!s.sunFad, sunFadT: () => { vib(4); set({ sunFad: !s.sunFad }); }, sunFadBg: s.sunFad ? '#2F6F5A' : '#FBF6EA', sunFadFg: s.sunFad ? '#FFFFFF' : '#8A6A2E', rwN: n, rwRing: (169.6 * (1 - n / 12)).toFixed(1), rwCls: s.bumpKey ? 'tA' : 'tB',
          rawatib: RW.map((r) => { const on = has('rawatib-' + r[0]); return { name: r[1], rk: r[2], p: r[3], w: r[4], aria: r[1] + (on ? ' sudah' : ' belum'), bd: on ? '#A88B55' : '#C9D6CF', bg: on ? '#FAF7EF' : '#FFFFFF', dot: on ? '#A88B55' : '#FFFFFF', chk: on ? 1 : 0, cls: on ? 'pop' : '', toggle: tg('rawatib-' + r[0], r[1]) }; }),
          sunOther: OT.map((o) => { const on = has(o[0]); return { name: o[1], short: o[0] === 'dhuha' ? 'Dhuha' : 'Witir', when: o[0] === 'dhuha' ? 'Pagi hari' : 'Malam hari', bd2: on ? o[5] : '#E6E9E4', bg2: on ? o[4] : '#FFFFFF', meta: o[2], icon: o[3], icBg: o[4], icFg: o[5], aria: o[1] + (on ? ' sudah' : ' belum'), bd: on ? o[5] : '#D3DDD7', bg: on ? o[5] : '#FFFFFF', chk: on ? 1 : 0, cls: on ? 'pop' : '', toggle: tg(o[0], o[1]) }; }),
          sunTabs: INFO.map((x, i) => ({ label: 'Keutamaan ' + x[0].toLowerCase(), bg: i === s.sunTab ? '#2F6F5A' : '#F1F4F2', fg: i === s.sunTab ? '#FFFFFF' : '#3B4640', pick: () => set({ sunTab: i, bumpKey: !s.bumpKey }) })),
          sunText: inf[1], sunCls: s.bumpKey ? 'tA' : 'tB', sunC1: inf[2][0] ? inf[2][0][0] : '', sunU1: inf[2][0] ? inf[2][0][1] : '#', sunD1: inf[2][0] ? 'inline-flex' : 'none', sunC2: inf[2][1] ? inf[2][1][0] : '', sunU2: inf[2][1] ? inf[2][1][1] : '#', sunD2: inf[2][1] ? 'inline-flex' : 'none' }; })(),
      isSeg1: s.seg === 1, isSeg2: s.seg === 2, segLeft: s.seg === 1 ? '3px' : '50%',
      segSedekah: () => set({ seg: 1 }), segKurban: () => set({ seg: 2 }),
      toast: s.toast, toastY: s.toastOn ? '0px' : '-130px'
    };
  }
}

Adwam.tree = parse(TPL)
