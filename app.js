/* Language Laboratory · Lab. Bahasa · مختبر اللغة
   Aplikasi santri (login stambuk, peta level, latihan menyimak, kuis, ujian, riwayat, peringkat, lencana)
   Panel admin ada di admin.js. Semua data lewat fungsi RPC Supabase (lab_*). */
'use strict';

const CFG = window.LAB_CONFIG;
const S = {
  token: sessionStorage.getItem('lab_tok'),
  admTok: localStorage.getItem('lab_adm_tok'),
  me: null, adm: null, info: null,
  lang: localStorage.getItem('lab_lang') || 'ar',
  practice: null, timer: null, guardSkip: false, lastHash: location.hash
};

/* ---------- utilitas ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TZ = 'Asia/Jakarta';
const fmtDT = (d) => d ? new Date(d).toLocaleString('id-ID', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '–';
const fmtD = (d) => d ? new Date(d).toLocaleDateString('id-ID', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '–';
const fmtT = (d) => d ? new Date(d).toLocaleTimeString('id-ID', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }) : '';
const fmtDur = (s) => (s == null || isNaN(s)) ? '–' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const num = (n, d = 0) => (n == null || n === '' || isNaN(n)) ? '–' : Number(n).toLocaleString('id-ID', { maximumFractionDigits: d, minimumFractionDigits: d });
const initials = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const firstName = (n) => String(n || '').trim().split(/\s+/)[0];
const shortUrl = (u) => { try { const x = new URL(u); return x.hostname.replace(/^www\./, '') + (x.pathname.length > 1 ? '/…' : ''); } catch { return u; } };
const kelasLabel = (k, rb) => k ? `${T('Kelas')} ${rb || k}` : '';
const whoLabel = (m) => !m ? '' : m.kind === 'admin' ? 'Admin (pratinjau)' : m.kind === 'guru' ? `${T('Guru tahun')} ${m.thn || '–'}` : m.kind === 'umum' ? T('Peserta umum') : kelasLabel(m.kelas, m.rombel);
const shortWho = (m) => !m ? '' : m.kind === 'admin' ? 'Admin' : m.kind === 'guru' ? `${T('Guru')} ${m.thn || ''}` : m.kind === 'umum' ? T('Umum') : `${T('Kls')} ${m.rombel || m.kelas}`;
const idLabel = (m) => !m ? '' : m.kind === 'admin' ? '' : m.kind === 'umum' ? '@' + (m.username || '') : m.kind === 'guru' ? (m.bagian || '') : [m.stambuk, m.stambuk2].filter(Boolean).join(' · ');
const ytEmbed = (s) => { const m = String(s).match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/); return m ? `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0&modestbranding=1` : null; };
const videoSrc = (u) => u?.video_path ? `${CFG.SB_URL}/storage/v1/object/public/${CFG.BUCKET}/${u.video_path.split('/').map(encodeURIComponent).join('/')}` : (u?.video_url ? (ytEmbed(u.video_url) || u.video_url) : null);
// jenis media: 'embed' (pemutar resmi sumber, mis. Brightcove/YouTube), 'audio' (mp3/m4a/rekaman), 'video' (mp4/webm)
const mediaKind = (src) => !src ? null : /players\.brightcove\.net|youtube(?:-nocookie)?\.com\/embed\//.test(src) ? 'embed' : /\.(mp3|m4a|weba|ogg|oga|wav)(?:[?#]|$)/i.test(src) ? 'audio' : 'video';
const mediaTag = (src, id = '', extra = '') => {
  const k = mediaKind(src); const ida = id ? ` id="${id}"` : '';
  if (k === 'embed') return `<div class="embed16"><iframe${ida} src="${esc(src)}" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" title="Pemutar video sumber"></iframe></div>`;
  if (k === 'audio') return `<div class="audiobox"><div class="aud-ic">🎧</div><div class="aud-t">Audio simakan</div><audio${ida} src="${esc(src)}" controls preload="metadata" controlslist="nodownload" ${extra}></audio></div>`;
  return `<video${ida} src="${esc(src)}" controls preload="metadata" playsinline controlslist="nodownload" ${extra}></video>`;
};

// enam level: Mubtadi' 1–2, Mutawassith 1–2, Mutaqaddim 1–2 (sama untuk Arab & Inggris)
const LV6 = {
  1: { name: "Mubtadi' 1", ar: 'مُبْتَدِئ ١', en: 'Beginner 1', tier: 1 }, 2: { name: "Mubtadi' 2", ar: 'مُبْتَدِئ ٢', en: 'Beginner 2', tier: 1 },
  3: { name: 'Mutawassith 1', ar: 'مُتَوَسِّط ١', en: 'Intermediate 1', tier: 2 }, 4: { name: 'Mutawassith 2', ar: 'مُتَوَسِّط ٢', en: 'Intermediate 2', tier: 2 },
  5: { name: 'Mutaqaddim 1', ar: 'مُتَقَدِّم ١', en: 'Advanced 1', tier: 3 }, 6: { name: 'Mutaqaddim 2', ar: 'مُتَقَدِّم ٢', en: 'Advanced 2', tier: 3 }
};
const LV = { ar: LV6, en: LV6 };
const TIERS = { 1: { name: "Mubtadi'", ar: 'المبتدئ', d: 'Dasar: salam, kelas, keluarga, kegiatan harian' }, 2: { name: 'Mutawassith', ar: 'المتوسط', d: 'Menengah: percakapan sehari-hari dan berita ringan' }, 3: { name: 'Mutaqaddim', ar: 'المتقدم', d: 'Lanjut: laporan berita dan budaya' } };
const LEVELS = [1, 2, 3, 4, 5, 6];
const LANG = { ar: { name: 'Bahasa Arab', skill: "Istima'", flag: 'ع' }, en: { name: 'Bahasa Inggris', skill: 'Listening', flag: 'En' } };
const TRACK = { istima: "Istima'", imla: "Imla' Roqmi" };
const trackName = (track, lang) => track === 'prep' ? (lang === 'en' ? 'TOEFL' : 'TOAFL') : track === 'imla' ? (lang === 'en' ? 'Digital Dictation' : "Imla' Roqmi") : `${LANG[lang]?.skill || "Istima'"}`;
const imlaLang = () => localStorage.getItem('lab_imla_lang') === 'en' ? 'en' : 'ar';
const lvName = (lang, l) => LV6[l]?.name || `Level ${l}`;
const lvChip = (lang, l) => `<span class="chip lvl-${l}">${esc(lvName(lang, l))}</span>`;
const KIND = { unit: 'Latihan stage', quiz: 'Kuis', exam: 'Ujian level', sim: 'Simulasi latihan', bench: 'Ujian patokan' };
const SKILL = { gist: 'Gagasan utama', detail: 'Detail', vocab: 'Kosakata', inference: 'Makna tersirat', number: 'Angka & waktu', tarkib: 'Tarkib', muhakah: 'Kalimat serupa', tabir: "Ta'bir (esai)", imla: "Imla'", grammar: 'Struktur', error: 'Mencari kesalahan', reading: 'Pemahaman bacaan' };
const SKILL_AR = { gist: 'الْفِكْرَةُ الرَّئِيسَةُ', detail: 'التَّفَاصِيلُ', vocab: 'الْمُفْرَدَاتُ', inference: 'الِاسْتِنْتَاجُ', number: 'الْأَعْدَادُ وَالْأَوْقَاتُ', tarkib: 'التَّرْكِيبُ', muhakah: 'الْمُحَاكَاةُ', tabir: 'التَّعْبِيرُ', imla: 'الْإِمْلَاءُ', grammar: 'التَّرَاكِيبُ', error: 'تَحْدِيدُ الْخَطَأِ', reading: 'فَهْمُ الْمَقْرُوءِ' };
const SKILL_EN = { tarkib: 'Sentence building', muhakah: 'Similar sentence', tabir: 'Short writing', grammar: 'Structure', error: 'Written expression', reading: 'Reading' };
const skillName = (s, lang) => (lang === 'en' && SKILL_EN[s]) || SKILL[s] || 'Soal';
const CATEGORY = (s) => ['gist', 'detail', 'inference', 'number'].includes(s) ? 'Pemahaman simakan' : s === 'vocab' ? 'Kosakata' : s === 'reading' ? 'Pemahaman bacaan' : ['tarkib', 'grammar', 'error'].includes(s) ? 'Struktur kalimat' : s === 'muhakah' ? 'Produksi kalimat' : s === 'tabir' ? 'Menulis bebas' : s === 'imla' ? 'Menyimak → menulis' : 'Soal';
const QTYPE = { mcq: 'Pilihan ganda', short: 'Isian singkat', tarkib: 'Susun tarkib', jumlah: 'Buat kalimat serupa', essay: 'Jawaban esai', imla: "Imla'" };
const QTYPE_EN = { tarkib: 'Build the sentence', jumlah: 'Write a similar sentence', essay: 'Short answer (essay)' };
const qtypeName = (t, lang) => (lang === 'en' && QTYPE_EN[t]) || QTYPE[t] || t;
const QTYPE_HOW = {
  mcq: 'Pilih satu jawaban dengan klik atau tekan angka 1–4.',
  short: 'Ketik jawaban singkat (1–4 kata) persis seperti yang kamu dengar.',
  tarkib: 'Susun kata yang diminta menjadi tarkib/kalimat yang benar. Perhatikan urutan, ال, dan bentuk katanya.',
  jumlah: 'Tulis kalimat BARU dengan pola yang sama seperti contoh. Ganti kata-katanya, jangan menyalin contoh.',
  essay: 'Jawab dengan 1–3 kalimat lengkap. Pakai kata-kata kunci dari simakan.',
  imla: 'Dengarkan, lalu tulis persis yang kamu dengar.'
};
const BADGES = [
  { code: 'first_step', ic: '🎧', name: 'Langkah Pertama', desc: 'Menyelesaikan latihan pertama' },
  { code: 'perfect', ic: '💯', name: 'Sempurna', desc: "Nilai 100 di latihan istima'" },
  { code: 'stars_5', ic: '⭐', name: 'Bintang Lima', desc: '5 stage dengan 3 bintang' },
  { code: 'units_10', ic: '📚', name: 'Rajin Menyimak', desc: 'Menyelesaikan 10 stage' },
  { code: 'units_30', ic: '🏅', name: 'Pendengar Tekun', desc: 'Menyelesaikan 30 stage' },
  { code: 'jump', ic: '⚡', name: 'Lompat Level', desc: 'Lulus jalur loncat (stage 1–2 level atas)' },
  { code: 'level_up', ic: '🚀', name: 'Naik Tingkat', desc: 'Membuka level baru' },
  { code: 'imla_first', ic: '🖋️', name: 'Katib Pemula', desc: "Menyelesaikan Imla' Roqmi atau Dictation pertama" },
  { code: 'imla_perfect', ic: '✍️', name: "Imla' Sempurna", desc: "Nilai 100 di Imla' Roqmi atau Dictation" },
  { code: 'bilingual', ic: '🌐', name: 'Dwibahasa', desc: 'Berlatih Arab dan Inggris' },
  { code: 'streak_4', ic: '🔥', name: 'Istiqamah', desc: 'Berlatih 4 pekan berturut-turut' },
  { code: 'quiz_ace', ic: '🎯', name: 'Jago Ujian', desc: 'Ujian level ≥ 90' },
  { code: 'master_ar', ic: '👑', name: "Ahli Istima'", desc: 'Menuntaskan Mutaqaddim 2 Arab' },
  { code: 'master_en', ic: '🏆', name: 'Listening Master', desc: 'Menuntaskan Mutaqaddim 2 Inggris' }
];
// [[A:teks]] → teks bergaris bawah berlabel (soal Written Expression / تحديد الخطأ)
const fmtQ = (s) => esc(s).replace(/\[\[([A-Dأبجد]):(.+?)\]\]/g, '<u class="ei">$2<sub>$1</sub></u>');
const starsHTML = (n, big) => `<span class="${big ? 'bigstars' : 'stars'}">${[1, 2, 3].map((i) => `<span class="${i <= (n || 0) ? 'on' : ''}">★</span>`).join('')}</span>`;
const LOGO = `<svg class="brand-mark" viewBox="0 0 128 128" aria-hidden="true"><defs><linearGradient id="lgM_gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE48F"/><stop offset="1" stop-color="#F5A90A"/></linearGradient><linearGradient id="lgM_nv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2F74F0"/><stop offset="1" stop-color="#0B2A5B"/></linearGradient></defs><circle cx="64" cy="64" r="60" fill="#EAF2FF"/>
<path d="M30 24 H70 A16 16 0 0 1 86 40 V62 A16 16 0 0 1 70 78 H44 L28 92 L31 78 A16 16 0 0 1 14 62 V40 A16 16 0 0 1 30 24 Z" fill="url(#lgM_nv)"/>
<path transform="translate(31.920 60) scale(0.04000 -0.04000)" d="M367 -301Q289 -301 232.0 -273.0Q175 -245 144.0 -193.0Q113 -141 113 -71Q113 37 188 118Q156 133 131.5 157.5Q107 182 95 209Q83 236 83 261Q83 291 94.5 325.5Q106 360 126.5 391.5Q147 423 172 444Q209 475 250 475Q285 475 323.0 452.0Q361 429 402 382L381 342Q351 354 325.0 359.5Q299 365 276 365Q241 365 213.5 357.5Q186 350 154 333Q157 279 190.5 243.0Q224 207 281 193Q325 219 373.0 240.5Q421 262 475 280Q486 264 486 229Q486 208 477.5 191.5Q469 175 450 162Q442 156 424.0 147.5Q406 139 379 128Q292 94 249.0 66.0Q206 38 185 5Q175 -11 169.5 -29.0Q164 -47 164 -65Q164 -122 216.5 -154.0Q269 -186 369 -186Q389 -186 410.0 -184.5Q431 -183 453 -180Q474 -177 511.0 -169.5Q548 -162 600 -150L613 -192Q527 -245 462.5 -273.0Q398 -301 367 -301Z" fill="#fff"/>
<path d="M62 52 H98 A15 15 0 0 1 113 67 V86 A15 15 0 0 1 98 101 H96 L99 114 L84 101 H62 A15 15 0 0 1 47 86 V67 A15 15 0 0 1 62 52 Z" fill="url(#lgM_gd)" stroke="#EAF2FF" stroke-width="4"/>
<path transform="translate(66.092 94) scale(0.03800 -0.03800)" d="M11 0 263 745H469L721 0H552L502 152H229L179 0ZM272 287H459L345 639H387Z" fill="#0B2A5B"/></svg>`;
const WAVE = `<svg class="wave" viewBox="0 0 340 120" aria-hidden="true"><g fill="#fff">${Array.from({ length: 28 }, (_, i) => { const h = 18 + Math.round(Math.abs(Math.sin(i * 0.7)) * 90); return `<rect x="${i * 12}" y="${120 - h}" width="7" height="${h}" rx="3.5"/>`; }).join('')}</g></svg>`;
const brandHTML = (to = '#/') => `<a class="brand" href="${to}">${LOGO}<span class="brand-txt"><b>${esc(S.info?.app_name || 'Language Laboratory')}</b><span>Lab. Bahasa · <bdi style="white-space:nowrap">مختبر اللغةِ</bdi></span></span></a>`;

/* ---------- API ---------- */
async function rpc(fn, params = {}) {
  const r = await fetch(`${CFG.SB_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: CFG.SB_KEY, Authorization: `Bearer ${CFG.SB_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });
  const txt = await r.text();
  let data = null;
  try { data = txt ? JSON.parse(txt) : null; } catch { data = txt; }
  if (!r.ok) throw new Error((data && (data.message || data.error || data.hint)) || `${r.status} ${r.statusText}`);
  return data;
}
async function edge(name, body) {
  const r = await fetch(`${CFG.SB_URL}/functions/v1/${name}`, {
    method: 'POST',
    headers: { apikey: CFG.SB_KEY, Authorization: `Bearer ${CFG.SB_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) throw new Error(d.error || `${r.status} ${r.statusText}`);
  return d;
}
const ERR = {
  ADMIN_SESSION_INVALID: 'Sesi admin berakhir. Silakan masuk lagi.',
  SESSION_INVALID: 'Sesi kamu sudah berakhir. Silakan masuk lagi.',
  STAMBUK_NOT_FOUND: 'Nomor stambuk tidak terdaftar. Hubungi pengawas lab.',
  LEVEL_LOCKED: 'Level ini masih terkunci.',
  STAGE_LOCKED: 'Stage ini masih terkunci. Lulus stage sebelumnya dulu (lihat aturan buka-kunci di peta belajar).',
  BAD_PARAMS: 'Permintaan tidak valid.',
  BAD_KIND: 'Jenis latihan tidak dikenal.',
  QUIZ_LOCKED: 'Kuis terbuka setelah keempat unit di bagian ini dikerjakan.',
  EXAM_LOCKED: 'Ujian level terbuka setelah semua stage di level ini lulus.',
  NO_QUESTIONS: 'Soal untuk bagian ini belum tersedia.',
  UNIT_NOT_FOUND: 'Unit tidak ditemukan.',
  ALREADY_SUBMITTED: 'Jawaban sudah dikumpulkan.',
  BAD_LOGIN: 'Nama pengguna atau kata sandi salah.',
  BAD_CODE: 'Kode penyiapan salah.',
  SETUP_DONE: 'Akun admin pertama sudah dibuat. Silakan masuk.',
  WEAK_PASSWORD: 'Kata sandi minimal 8 karakter.',
  FORBIDDEN: 'Fitur ini hanya untuk peran Admin.',
  DUPLICATE: 'Data dengan nomor/nama yang sama sudah ada.',
  BAD_DATA: 'Data belum lengkap atau tidak valid.',
  CANNOT_CHANGE_SELF: 'Kamu tidak bisa menurunkan, menonaktifkan, atau menghapus akunmu sendiri.',
  ATTEMPT_NOT_FOUND: 'Data pengerjaan tidak ditemukan.',
  GURU_NOT_FOUND: 'Nama guru tidak ditemukan. Hubungi pengawas lab.',
  CONFIRM_GURU: 'Centang dulu pernyataan bahwa kamu guru.',
  REGISTER_CLOSED: 'Pendaftaran akun baru sedang ditutup.',
  NAME_TOO_SHORT: 'Nama lengkap minimal 3 huruf.',
  BAD_USERNAME: 'Nama pengguna 3–30 karakter: huruf kecil, angka, titik, atau garis bawah.',
  PASSWORD_TOO_SHORT: 'Kata sandi minimal 6 karakter.',
  USERNAME_TAKEN: 'Nama pengguna sudah dipakai. Coba yang lain.',
  TRANSLATE_QUOTA: 'Kesempatan melihat arti soal di materi ini sudah habis.',
  TRANSLATE_NOT_ALLOWED: 'Arti soal hanya bisa dilihat saat latihan unit.',
  NO_TRANSLATION: 'Arti soal ini belum tersedia.',
  NOT_FOUND: 'Data tidak ditemukan.',
  'Failed to fetch': 'Tidak bisa terhubung ke server. Periksa koneksi internet.'
};
function errMsg(e) { const m = String(e?.message || e); for (const k in ERR) if (m.includes(k)) return ERR[k]; return m; }
function handleErr(e) {
  const m = String(e?.message || e);
  if (m.includes('ADMIN_SESSION_INVALID')) { localStorage.removeItem('lab_adm_tok'); S.admTok = null; toast(errMsg(e), 'bad'); go('/admin'); return; }
  if (m.includes('SESSION_INVALID')) { sessionStorage.removeItem('lab_tok'); S.token = null; S.me = null; toast(errMsg(e), 'bad'); go('/login'); return; }
  console.error(e); toast(errMsg(e), 'bad');
}

/* ---------- UI helpers ---------- */
function toast(msg, type = '') {
  const el = document.createElement('div'); el.className = `toast ${type}`; el.textContent = msg;
  $('#toasts').appendChild(el); setTimeout(() => el.remove(), 4200);
}
function modal({ title, body, wide = false, onMount }) {
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true"><div class="modal-h"><h3>${esc(title)}</h3><button class="x" aria-label="Tutup">×</button></div><div class="modal-b">${body}</div></div>`;
  document.body.appendChild(bg);
  const close = () => bg.remove();
  $('.x', bg).onclick = close;
  bg.addEventListener('mousedown', (e) => { if (e.target === bg) close(); });
  const api = { el: $('.modal', bg), close };
  onMount && onMount(api);
  return api;
}
function confirmBox(msg, okText = 'Ya, lanjutkan', danger = false) {
  return new Promise((res) => {
    const m = modal({ title: 'Konfirmasi', body: `<p>${esc(msg)}</p><div class="row end mt16"><button class="btn ghost" data-no>Batal</button><button class="btn ${danger ? 'danger' : ''}" data-yes>${esc(okText)}</button></div>` });
    $('[data-no]', m.el).onclick = () => { m.close(); res(false); };
    $('[data-yes]', m.el).onclick = () => { m.close(); res(true); };
  });
}
const spinner = () => '<div class="spin"></div>';
function confetti() {
  const c = document.createElement('canvas'); c.className = 'confetti'; document.body.appendChild(c);
  const ctx = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const cols = ['#1D5BD6', '#5B93F5', '#F5B70A', '#ffffff', '#12A16B', '#BFD4FB'];
  const P = Array.from({ length: 160 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.5, r: 4 + Math.random() * 6, c: cols[Math.floor(Math.random() * cols.length)], vy: 2 + Math.random() * 4, vx: -2 + Math.random() * 4, a: Math.random() * 6 }));
  const t0 = performance.now();
  (function f(t) {
    ctx.clearRect(0, 0, c.width, c.height);
    P.forEach((p) => { p.y += p.vy; p.x += p.vx; p.a += 0.1; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.6); ctx.restore(); });
    if (t - t0 < 2800) requestAnimationFrame(f); else c.remove();
  })(t0);
}
function barChart(rows, { label, value, height = 160, fmt = (v) => v, color = '#1D5BD6' }) {
  const W = Math.max(rows.length * 34, 280), H = height, pad = 22;
  const max = Math.max(1, ...rows.map((r) => Number(value(r)) || 0));
  const bw = (W - 10) / Math.max(rows.length, 1);
  return `<svg class="chart" viewBox="0 0 ${W} ${H + pad}" width="100%" preserveAspectRatio="none" style="max-height:${H + pad + 10}px">${rows.map((r, i) => {
    const v = Number(value(r)) || 0; const h = Math.round((v / max) * (H - 18)); const x = 5 + i * bw;
    return `<rect x="${x + bw * 0.15}" y="${H - h}" width="${bw * 0.7}" height="${Math.max(h, 1)}" rx="4" fill="${color}" opacity="${v ? 1 : 0.25}"><title>${esc(label(r))}: ${esc(fmt(v))}</title></rect>${v ? `<text x="${x + bw / 2}" y="${H - h - 4}" text-anchor="middle">${esc(fmt(v))}</text>` : ''}<text x="${x + bw / 2}" y="${H + 15}" text-anchor="middle">${esc(label(r))}</text>`;
  }).join('')}</svg>`;
}
function download(name, content, type = 'text/csv;charset=utf-8') {
  const b = content instanceof Blob ? content : new Blob(['﻿' + content], { type });
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
function toCSV(rows, cols) {
  const q = (v) => { const s = v == null ? '' : String(v); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [cols.map((c) => q(c.label)).join(';'), ...rows.map((r) => cols.map((c) => q(typeof c.get === 'function' ? c.get(r) : r[c.get])).join(';'))].join('\n');
}

/* ---------- router ---------- */
const app = $('#app');
const ROUTES = [];
const route = (re, fn) => ROUTES.push([re, fn]);
const go = (p) => { if (location.hash === '#' + p) render(); else location.hash = p; };
function stopTimers() { if (typeof stopSpeak === 'function') stopSpeak(); if (S.timer) { clearInterval(S.timer); S.timer = null; } if (S.embedTimer) { clearInterval(S.embedTimer); S.embedTimer = null; } if (S.gateTimer) { clearInterval(S.gateTimer); S.gateTimer = null; } }
window.addEventListener('hashchange', async () => {
  if (S.guardSkip) { S.guardSkip = false; return; }
  if (S.practice && S.practice.active && !S.practice.done) {
    const ok = await confirmBox(S.practice.leaveMsg || 'Latihan belum dikumpulkan. Keluar sekarang? Jawabanmu tidak akan tersimpan.', 'Keluar', true);
    if (!ok) { S.guardSkip = true; location.hash = S.lastHash || '#/'; return; }
    S.practice.active = false;
  }
  render();
});
window.addEventListener('beforeunload', (e) => { if (S.practice && S.practice.active && !S.practice.done) { e.preventDefault(); e.returnValue = ''; } });
async function render() {
  const h = location.hash.slice(1) || '/';
  S.lastHash = location.hash || '#/';
  stopTimers();
  if (!(S.practice && S.practice.active)) S.practice = null;
  window.scrollTo(0, 0);
  for (const [re, fn] of ROUTES) {
    const m = h.match(re);
    if (m) { try { await fn(...m.slice(1).map((x) => (x == null ? undefined : decodeURIComponent(x)))); } catch (e) { handleErr(e); } return; }
  }
  go('/');
}

/* ---------- sesi santri ---------- */
function needStudent() { if (!S.token) { go('/login'); return false; } return true; }
async function loadMe(force = false) { if (!S.me || force) S.me = await rpc('lab_me', { p_token: S.token }); return S.me; }
async function logoutStudent() {
  try { if (S.token) await rpc('lab_logout', { p_token: S.token }); } catch { /* abaikan */ }
  sessionStorage.removeItem('lab_tok'); S.token = null; S.me = null; S.practice = null; go('/login');
}
let idleAt = Date.now();
['mousemove', 'keydown', 'click', 'touchstart', 'scroll'].forEach((ev) => addEventListener(ev, () => { idleAt = Date.now(); }, { passive: true }));
setInterval(() => {
  const v = $('#vid');
  if (v && !v.paused) idleAt = Date.now();
  if (S.token && Date.now() - idleAt > (CFG.IDLE_MINUTES || 20) * 60000 && !(S.practice && S.practice.active)) {
    toast('Kamu otomatis keluar karena tidak aktif.'); logoutStudent();
  }
}, 30000);

function shell(active, inner) {
  const me = S.me;
  const nav = [['home', '#/', 'Beranda'], ['learn', `#/learn/${S.lang}`, "Istima'"], ['imla', '#/imla', "Imla' / Dictation"], ['prep', '#/prep/ar', 'TOAFL · TOEFL'], ['history', '#/history', 'Riwayat'], ['rank', '#/rank', 'Peringkat'], ['guide', '#/panduan', 'Panduan'], ['profile', '#/profile', 'Profil']];
  app.innerHTML = `<header class="topbar"><div class="topbar-in">${brandHTML('#/')}
    <nav class="nav">${nav.map(([k, href, t]) => `<a href="${href}" class="${active === k ? 'on' : ''}">${t}</a>`).join('')}</nav>
    <span class="spacer"></span>
    ${installIconBtn()}${langPicker()}
    ${me ? `<div class="userchip"><span class="xp">${num(me.xp)} XP</span><span class="uname"><b style="font-size:13px">${esc(firstName(me.full_name))}</b> <small>· ${esc(shortWho(me))}</small></span><a href="#/profile" title="Profil saya" style="display:flex">${avatarHTML(me.profile, me.full_name)}</a></div><button class="btn ghost sm" id="btnOut">Keluar</button>` : ''}
  </div></header>${me && me.kind === 'admin' ? `<div class="previewbar">👁️ ${T('Mode pratinjau admin: semua level terbuka. Nilai di akun ini tidak masuk laporan.')}</div>` : ''}<main class="page">${inner}</main><div class="foot">${esc(S.info?.institution || '')} · ${T('Materi bersumber dari Al Jazeera Learning Arabic, VOA Learning English, dan tim Laboratorium Bahasa (sumber tercantum di setiap stage).')}</div>`;
  const b = $('#btnOut'); if (b) b.onclick = logoutStudent;
  bindLangPicker();
}

/* ---------- LOGIN: santri (stambuk pendek/panjang) · guru (tahun → nama) · umum (akun + daftar) ---------- */
function saveSession(t, msg) {
  S.token = t.token; sessionStorage.setItem('lab_tok', t.token); S.me = null; idleAt = Date.now();
  if (msg) toast(msg, 'ok');
  go('/');
}
route(/^\/login(?:\/(santri|guru|umum|daftar))?$/, async (tab) => {
  if (!['santri', 'guru', 'umum', 'daftar'].includes(tab)) tab = 'santri';
  S.practice = null;
  app.innerHTML = `<div class="login-wrap">
    <section class="login-side">
      <div>${brandHTML('#/login').replace('class="brand"', 'class="brand" style="color:#fff"')}</div>
      <div>
        <div class="ar-big">اِسْتَمِعْ، اِفْهَمْ، تَكَلَّمْ</div>
        <h1>Simak. Pahami. Kuasai.</h1>
        <p style="color:rgba(255,255,255,.82);max-width:460px">Latihan menyimak bahasa Arab dan Inggris: video dan audio pilihan, soal pilihan, tarkib, kalimat serupa, esai, dan dikte digital.</p>
        <ul>
          <li><i>🎧</i><span>Enam tingkatan: Mubtadi' 1–2, Mutawassith 1–2, Mutaqaddim 1–2</span></li>
          <li><i>✍️</i><span>Imla' Roqmi & Digital Dictation: dengar lalu ketik bahasa Arab atau Inggris dengan keyboard</span></li>
          <li><i>⭐</i><span>Kumpulkan XP, bintang, dan lencana di setiap latihan</span></li>
          <li><i>📈</i><span>Riwayat dan nilai tersimpan di akunmu sendiri</span></li>
        </ul>
      </div>
      <small style="color:rgba(255,255,255,.6)">${esc(S.info?.institution || '')}</small>
      ${WAVE}
    </section>
    <section class="login-main"><div class="login-box">
      <div class="row between mb16"><span></span>${langPicker()}</div>
      <div class="lang-tabs w100 mb16" id="ltabs"><button data-t="santri">Santri</button><button data-t="guru">Guru</button><button data-t="umum">Umum</button></div>
      <div id="lbox"></div>${installCardHTML()}</div></section>
  </div>`;
  bindLangPicker();
  const box = $('#lbox');
  const setTab = (t) => { $$('#ltabs button').forEach((x) => x.classList.toggle('on', x.dataset.t === (t === 'daftar' ? 'umum' : t))); };
  $$('#ltabs button').forEach((x) => { x.onclick = () => { history.replaceState(null, '', '#/login/' + x.dataset.t); show(x.dataset.t); }; });
  const errBox = (err) => err ? `<div class="chip bad" style="white-space:normal">${esc(err)}</div>` : '';

  /* santri */
  const santri1 = (err = '') => {
    box.innerHTML = `<h2>Masuk sebagai santri</h2><p class="muted">Ketik stambuk pendek atau stambuk panjang.</p>
      <form id="f1" class="col mt16"><label class="f">Nomor stambuk<input class="inp big" id="stb" autocomplete="off" inputmode="text" placeholder="90256 atau 1.47.90256" required></label>
      ${errBox(err)}<button class="btn lg w100">Lanjut</button></form>
      <p class="muted mt24" style="font-size:13px">Belum terdaftar? Hubungi pengawas Laboratorium Komputer & Bahasa.</p>
      <p class="mt8" style="font-size:13px"><a href="#/admin">Masuk ke panel admin →</a></p>`;
    const inp = $('#stb'); inp.focus();
    $('#f1').onsubmit = async (e) => {
      e.preventDefault(); const v = inp.value.trim(); if (!v) return;
      const btn = $('button', e.target); btn.disabled = true; btn.textContent = 'Memeriksa…';
      try {
        const r = await rpc('lab_lookup', { p_stambuk: v });
        if (!r.found) return santri1('Nomor stambuk tidak terdaftar. Periksa kembali atau hubungi pengawas lab.');
        santri2(v, r);
      } catch (er) { santri1(errMsg(er)); }
    };
  };
  const santri2 = (stb, r) => {
    box.innerHTML = `<h2>${r.activated ? 'Apakah ini kamu?' : 'Aktifkan akunmu'}</h2>
      <p class="muted">${r.activated ? 'Pastikan data di bawah ini benar sebelum masuk.' : 'Ini pertama kali kamu masuk. Periksa datamu, lalu aktifkan akun.'}</p>
      <div class="card soft mt16"><div class="row"><div class="avatar lg">${esc(initials(r.full_name))}</div><div><h3 class="mb0">${esc(r.full_name)}</h3><div class="muted">${esc(kelasLabel(r.kelas, r.rombel))}</div><div class="muted">${T('Asal')}: ${esc(r.origin || '–')}</div><div class="row mt8" style="gap:6px;flex-wrap:wrap"><span class="chip">${esc(r.stambuk)}</span>${r.stambuk2 ? `<span class="chip gray">${esc(r.stambuk2)}</span>` : ''}</div></div></div></div>
      <div class="row mt16"><button class="btn ghost" id="no">Bukan saya</button><button class="btn lg" id="yes" style="flex:1">${r.activated ? 'Ya, masuk' : 'Ya, aktifkan & masuk'}</button></div>`;
    $('#no').onclick = () => santri1();
    $('#yes').onclick = async (e) => {
      e.target.disabled = true;
      try { saveSession(await rpc('lab_login', { p_stambuk: stb }), r.activated ? '' : 'Akun aktif. Selamat datang!'); }
      catch (er) { toast(errMsg(er), 'bad'); e.target.disabled = false; }
    };
  };

  /* guru */
  const guru1 = async () => {
    box.innerHTML = `<h2>Masuk sebagai guru</h2><p class="muted">Pilih tahun pengabdianmu.</p><div id="yrs" class="mt16">${spinner()}</div>`;
    try {
      const ys = await rpc('lab_guru_years');
      $('#yrs').innerHTML = ys.length ? `<div class="yr-grid">${ys.map((y) => `<button class="yr" data-y="${esc(y.thn)}"><b>${esc(y.thn)}</b><small>${y.n} ${T('guru')}</small></button>`).join('')}</div>` : `<div class="empty">Data guru belum tersedia. Hubungi pengawas lab.</div>`;
      $$('.yr').forEach((x) => { x.onclick = () => guru2(x.dataset.y); });
    } catch (er) { $('#yrs').innerHTML = errBox(errMsg(er)); }
  };
  const guru2 = async (thn) => {
    box.innerHTML = `<div class="row between"><h2 class="mb0">${T('Guru tahun')} ${esc(thn)}</h2><button class="btn ghost sm" id="back">← Ganti tahun</button></div>
      <p class="muted">Pilih namamu.</p><input class="inp mt8" id="gq" placeholder="Cari nama…" autocomplete="off"><div id="glist" class="glist mt8">${spinner()}</div>`;
    $('#back').onclick = guru1;
    try {
      const list = await rpc('lab_guru_list', { p_thn: thn });
      const draw = () => {
        const q = $('#gq').value.trim().toLowerCase();
        const rows = list.filter((g) => !q || g.full_name.toLowerCase().includes(q));
        $('#glist').innerHTML = rows.length ? rows.map((g) => `<button class="gname" data-id="${g.id}"><div class="avatar">${esc(initials(g.full_name))}</div><div><b>${esc(g.full_name)}</b><br><small class="muted">${esc(g.bagian || '')}</small></div></button>`).join('') : `<div class="empty">Nama tidak ditemukan.</div>`;
        $$('.gname').forEach((x) => { x.onclick = () => guru3(list.find((g) => g.id === x.dataset.id), thn); });
      };
      $('#gq').oninput = draw; draw(); $('#gq').focus();
    } catch (er) { $('#glist').innerHTML = errBox(errMsg(er)); }
  };
  const guru3 = (g, thn) => {
    box.innerHTML = `<h2>Konfirmasi</h2><p class="muted">Pastikan nama di bawah ini benar.</p>
      <div class="card soft mt16"><div class="row"><div class="avatar lg">${esc(initials(g.full_name))}</div><div><h3 class="mb0">${esc(g.full_name)}</h3><div class="muted">${T('Guru tahun')} ${esc(thn)}</div><div class="muted">${esc(g.bagian || '')}</div></div></div></div>
      <label class="check mt16"><input type="checkbox" id="iam"><span>Saya guru, bukan santri.</span></label>
      <div class="row mt16"><button class="btn ghost" id="no">← Kembali</button><button class="btn lg" id="yes" style="flex:1" disabled>Masuk</button></div>`;
    $('#iam').onchange = (e) => { $('#yes').disabled = !e.target.checked; };
    $('#no').onclick = () => guru2(thn);
    $('#yes').onclick = async (e) => {
      e.target.disabled = true;
      try { saveSession(await rpc('lab_guru_login', { p_id: g.id, p_confirm: $('#iam').checked })); }
      catch (er) { toast(errMsg(er), 'bad'); e.target.disabled = false; }
    };
  };

  /* umum */
  const umum = (err = '') => {
    const reg = S.info?.allow_register !== false;
    box.innerHTML = `<h2>Masuk sebagai peserta umum</h2><p class="muted">Untuk peserta dari luar pondok.</p>
      <form id="fu" class="col mt16"><label class="f">Nama pengguna<input class="inp" id="un" autocomplete="username" required></label>
      <label class="f">Kata sandi<input class="inp" id="pw" type="password" autocomplete="current-password" required></label>
      ${errBox(err)}<button class="btn lg w100">Masuk</button></form>
      ${reg ? `<p class="mt16" style="font-size:14px">Belum punya akun? <a href="#/login/daftar">Daftar sekarang →</a></p>` : `<p class="muted mt16" style="font-size:13px">Pendaftaran akun baru sedang ditutup.</p>`}`;
    $('#un').focus();
    $('#fu').onsubmit = async (e) => {
      e.preventDefault(); const btn = $('button', e.target); btn.disabled = true;
      try { saveSession(await rpc('lab_login_umum', { p_username: $('#un').value.trim(), p_password: $('#pw').value })); }
      catch (er) { umum(errMsg(er)); }
    };
  };
  const daftar = (err = '', keep = {}) => {
    if (S.info?.allow_register === false) return umum();
    box.innerHTML = `<h2>Daftar akun baru</h2><p class="muted">Gratis. Nilai dan riwayatmu tersimpan di akun ini.</p>
      <form id="fr" class="col mt16">
        <label class="f">Nama lengkap<input class="inp" id="rn" value="${esc(keep.full_name || '')}" required></label>
        <label class="f">Asal / instansi<input class="inp" id="ro" value="${esc(keep.origin || '')}" placeholder="Kota, sekolah, atau lembaga"></label>
        <label class="f">Nama pengguna<input class="inp" id="ru" value="${esc(keep.username || '')}" autocomplete="username" placeholder="huruf kecil, angka, titik, garis bawah" required></label>
        <label class="f">Kata sandi<input class="inp" id="rp" type="password" autocomplete="new-password" required></label>
        <label class="f">Ulangi kata sandi<input class="inp" id="rp2" type="password" autocomplete="new-password" required></label>
        ${errBox(err)}<button class="btn lg w100">Daftar & masuk</button></form>
      <p class="mt16" style="font-size:14px">Sudah punya akun? <a href="#/login/umum">Masuk →</a></p>`;
    $('#rn').focus();
    $('#fr').onsubmit = async (e) => {
      e.preventDefault();
      const d = { full_name: $('#rn').value.trim(), origin: $('#ro').value.trim(), username: $('#ru').value.trim().toLowerCase(), password: $('#rp').value };
      if (d.password !== $('#rp2').value) return daftar(T('Kata sandi tidak sama.'), d);
      const btn = $('button', e.target); btn.disabled = true;
      try { saveSession(await rpc('lab_register', { p_data: d }), 'Akun berhasil dibuat. Selamat datang!'); }
      catch (er) { daftar(errMsg(er), d); }
    };
  };
  const show = (t) => { setTab(t); ({ santri: santri1, guru: guru1, umum, daftar })[t](); };
  show(tab);
});

/* ---------- pratinjau admin: token sesi dari panel admin ---------- */
route(/^\/preview\/([0-9a-f-]{36})$/, async (t) => {
  S.token = t; sessionStorage.setItem('lab_tok', t); S.me = null; idleAt = Date.now();
  history.replaceState(null, '', location.pathname + '#/'); render();
});

/* ---------- BERANDA ---------- */
const mapHref = (track, lang) => track === 'prep' ? `#/prep/${lang}` : track === 'imla' ? `#/imla/${lang}` : `#/learn/${lang}`;
function nextTarget(map) {
  const all = map.levels.flatMap((l) => l.units);
  const u = all.find((x) => x.open && !x.passed);
  if (u) return { href: `#/unit/${u.id}`, text: `${lvName(map.lang, u.level)} · Stage ${u.pos}: ${u.title}`, level: u.level };
  const low = all.filter((x) => x.open && x.stars < 3).sort((a, b) => (a.best ?? 0) - (b.best ?? 0))[0];
  if (low) return { href: `#/unit/${low.id}`, text: `${T('Perbaiki')} ${lvName(map.lang, low.level)} · Stage ${low.pos}: ${low.title}`, level: low.level };
  return { href: mapHref(map.track, map.lang), text: T('Lihat peta belajar'), level: 6 };
}
const topOpen = (map) => Math.max(1, ...map.levels.filter((l) => l.open).map((l) => l.level));
route(/^\/$/, async () => {
  if (!needStudent()) return;
  shell('home', spinner());
  const [me, mAr, mIm, mEn, mDi, prof] = await Promise.all([loadMe(true), rpc('lab_course_map', { p_token: S.token, p_lang: 'ar', p_track: 'istima' }),
    rpc('lab_course_map', { p_token: S.token, p_lang: 'ar', p_track: 'imla' }), rpc('lab_course_map', { p_token: S.token, p_lang: 'en', p_track: 'istima' }),
    rpc('lab_course_map', { p_token: S.token, p_lang: 'en', p_track: 'imla' }), rpc('lab_profile', { p_token: S.token }).catch(() => null)]);
  const P = prof ? deriveProfile(prof) : null; const pl = playerLevel(me.xp);
  shell('home', '');
  const card = (map, title, sub, ic, arFont) => {
    const top = topOpen(map); const done = map.levels.reduce((s, l) => s + l.passed, 0); const tot = map.levels.reduce((s, l) => s + l.n, 0);
    const nt = nextTarget(map);
    return `<div class="card"><div class="row between"><div class="row"><div class="avatar" style="border-radius:12px;${arFont ? 'font-family:var(--font-ar);font-size:18px' : ''}">${ic}</div><div><h3 class="mb0">${title}</h3><small>${sub}</small></div></div>${lvChip(map.lang, top)}</div>
      <div class="mt16 row between"><small>${T('Stage lulus')}</small><small><b>${done}</b> / ${tot}</small></div>
      <div class="bar mt8"><i style="width:${tot ? Math.round(done * 100 / tot) : 0}%"></i></div>
      <div class="mt16 card soft" style="padding:12px 14px"><small>${T('Berikutnya')}</small><div class="${map.lang === 'ar' ? 'ar-inline' : ''}" style="font-weight:700">${esc(nt.text)}</div></div>
      <div class="row mt16"><a class="btn" href="${nt.href}">${T('Lanjutkan')}</a><a class="btn ghost" href="${mapHref(map.track, map.lang)}">${T('Peta belajar')}</a></div></div>`;
  };
  const sched = me.schedules || [];
  const earned = new Set((me.badges || []).map((b) => b.code));
  $('.page').innerHTML = `
    <section class="hero">${WAVE}
      <div class="row between" style="position:relative">
        <div><small>Ahlan wa sahlan,</small><h1 class="mb0">${esc(me.full_name)}</h1><div class="muted">${esc(whoLabel(me))} · ${T('Asal')} ${esc(me.origin || '–')} · ${esc(idLabel(me))}</div>
          <a class="xpbar mt8" href="#/profile/map" title="Lihat peta skill"><i style="width:${pl.pct}%"></i><span>Level ${pl.lv} · ${esc(pl.title)} · ${num(pl.nxt - me.xp)} XP lagi</span></a></div>
        <div class="row" style="gap:28px">
          <div class="stat"><b>${num(me.xp)}</b><span>Total XP</span></div>
          <div class="stat"><b>${num(me.stars)}</b><span>Bintang</span></div>
          <div class="stat"><b>${num(me.streak)}🔥</b><span>Pekan beruntun</span></div>
          <div class="stat"><b>#${num(me.rank_kelas)}</b><span>${me.kind === 'santri' ? T('Peringkat kelas') : me.kind === 'guru' ? T('Peringkat guru') : T('Peringkat umum')}</span></div>
        </div>
      </div>
    </section>
    <div class="grid g2 mt24">${card(mAr, "Istima' · Bahasa Arab", T('Menyimak & menjawab'), 'ع', true)}${card(mEn, 'Listening · Bahasa Inggris', T('Menyimak & menjawab'), 'En', false)}${card(mIm, "Imla' Roqmi · Bahasa Arab", T('Menyimak → mengetik Arab'), '✍️', false)}${card(mDi, 'Digital Dictation · Bahasa Inggris', T('Menyimak → mengetik bahasa Inggris'), '⌨️', false)}</div>
    <div class="grid g2 mt24">
      <div class="card"><div class="card-h"><h3>Jadwal lab</h3><small>${sched.length} terdekat</small></div>
        ${sched.length ? sched.map((s) => `<div class="row" style="padding:10px 0;border-bottom:1px solid var(--line2)"><div style="min-width:120px"><b>${fmtD(s.starts_at)}</b><br><small>${fmtT(s.starts_at)}${s.ends_at ? '–' + fmtT(s.ends_at) : ''}</small></div><div><b>${esc(s.title)}</b><br><small>${esc(s.kind)}${s.lang ? ' · ' + (s.lang === 'both' ? 'Arab & Inggris' : LANG[s.lang].name) : ''}${s.room ? ' · ' + esc(s.room) : ''}</small></div></div>`).join('') : '<div class="empty">Belum ada jadwal dalam 3 pekan ke depan.</div>'}
      </div>
      <div class="card"><div class="card-h"><h3>Aktivitas terakhir</h3><a href="#/history">Semua riwayat →</a></div>
        ${(me.recent || []).length ? me.recent.map((a) => { const sim = a.kind === 'sim' ? (P?.sims || []).find((x) => x.id === a.id)?.extra : null; const prep = a.track === 'prep';
          return `<a class="row between" href="#/review/${a.id}" style="padding:10px 0;border-bottom:1px solid var(--line2);color:inherit;text-decoration:none"><div><b class="${a.lang === 'ar' && a.title ? 'ar-inline' : ''}">${esc(a.kind === 'unit' ? a.title : KIND[a.kind])}</b><br><small>${prep ? `${a.lang === 'en' ? 'TOEFL' : 'TOAFL'} · Jenjang ${esc(BANDS[a.level]?.name || a.level)}` : `${a.track === 'imla' ? trackName('imla', a.lang) : LANG[a.lang].name} · ${esc(lvName(a.lang, a.level))}`} · ${fmtDT(a.submitted_at)}</small></div><div style="text-align:right">${sim ? `<b>${num(sim.total)}</b><br>${cefrChip(sim.cefr)}` : `<b>${num(a.score)}</b><br>${starsHTML(a.stars)}`}</div></a>`; }).join('') : '<div class="empty">Belum ada latihan. Ayo mulai stage pertamamu!</div>'}
      </div>
    </div>
    <div class="grid g2 mt24">
      <a class="card homecard sm-teaser" href="#/profile/map"><div class="card-h"><h3>🗺️ Peta skill</h3><span class="chip">Level ${pl.lv}</span></div>${P ? `<div class="lvrows">${TRACK_KEYS.map((t) => `<div class="lvrow"><span>${esc(t.name)}</span><span class="lvdots">${[1, 2, 3, 4, 5, 6].map((l) => { const L = (P.x.lvState[t.k] || [])[l - 1]; return `<i class="${L?.complete ? 'd' : L?.open ? 'o' : ''}"></i>`; }).join('')}</span><small>${P.x.mx[t.k] ? cefrChip(LV_INTL[P.x.mx[t.k]].cefr) : ''}</small></div>`).join('')}</div>` : ''}<small class="muted">Lihat simpul level, gelar, dan radar kemampuanmu →</small></a>
      <a class="card homecard prep-teaser" href="#/prep/ar"><div class="card-h"><h3>🌍 TOAFL · TOEFL</h3><span class="chip">CEFR</span></div><p class="muted" style="font-size:14px">Latihan berformat TOAFL dan TOEFL ITP per jenjang sampai tingkat tertinggi (A2 · B1 · B2 · C1), materi strategi, dan simulasi berskor 310–677.</p><div class="row">${P ? ['ar', 'en'].map((l) => `<span class="chip ${P.x.sim[l] ? '' : 'gray'}">${l === 'ar' ? 'TOAFL' : 'TOEFL'} ${P.x.sim[l] ? num(P.x.sim[l]) + ' · ' + cefrFromScore(P.x.sim[l]) : 'belum simulasi'}</span>`).join('') : ''}</div></a></div>
    <div class="card mt24"><div class="card-h"><h3>Lencana</h3><a href="#/profile/badges">${earned.size} dari ${BADGE_CAT.length} · lihat semua →</a></div>
      ${P ? homeBadgesHTML(P) : `<div class="badges">${BADGES.slice(0, 6).map((b) => `<div class="bdg ${earned.has(b.code) ? 'on' : 'off'}"><div class="ic">${b.ic}</div><b>${b.name}</b><small class="muted">${b.desc}</small></div>`).join('')}</div>`}</div>`;
});

function homeBadgesHTML(P) {
  const earned = new Map((P.badges || []).map((b) => [b.code, b.earned_at]));
  const recent = (P.badges || []).slice(-4).reverse().map((b) => badgeOf(b.code));
  const near = BADGE_CAT.filter((b) => !earned.has(b.code) && b.prog).map((b) => { try { const [v, m] = b.prog(P); return { b, f: Math.min(1, (Number(v) || 0) / (m || 1)), v, m }; } catch { return null; } }).filter((x) => x && x.f < 1).sort((a, b) => b.f - a.f).slice(0, 4);
  return `<div class="grid g2"><div><small class="muted">Terbaru diraih</small><div class="medals compact mt8">${recent.map((b) => `<div class="mcard on r-${b.r}">${medalSVG(b, true, 52)}<b>${esc(b.name)}</b><span class="rar r-${b.r}">${RARITY[b.r]}</span></div>`).join('') || '<div class="empty" style="padding:12px">Belum ada. Ayo raih lencana pertamamu!</div>'}</div></div>
    <div><small class="muted">Hampir diraih</small><div class="col mt8" style="gap:8px">${near.map(({ b, f, v, m }) => `<div class="nearb">${medalSVG(b, false, 40)}<div style="flex:1"><b>${esc(b.name)}</b><small class="muted"> · ${esc(b.desc)}</small><div class="mprog"><i style="width:${Math.round(f * 100)}%"></i></div></div><small>${num(Math.min(v, m))}/${num(m)}</small></div>`).join('') || '<small class="muted">–</small>'}</div></div></div>`;
}

/* ---------- PETA BELAJAR (Istima' Arab/Inggris & Imla' Roqmi) ---------- */
function lockReason(L) {
  return L.level === 4 ? 'Terbuka setelah semua stage Mutawassith 1 lulus.'
    : L.level === 5 ? "Terbuka setelah Mubtadi' 1 & 2 tuntas, atau setelah lulus stage 1–2 Mutawassith 1 (jalur loncat)."
      : L.level === 6 ? 'Terbuka setelah semua stage Mutaqaddim 1 lulus.' : 'Level ini belum memiliki stage.';
}
function rulesHTML() {
  return `<details class="card soft rules"><summary><b>🔓 ${T('Cara membuka level & stage')}</b></summary><ol class="mt8">
    <li>${T("Di awal, stage 1–2 di Mubtadi' 1, Mubtadi' 2, dan Mutawassith 1 sudah terbuka.")}</li>
    <li>${T('Di dalam satu level, stage berikutnya terbuka setelah stage sebelumnya lulus (nilai ≥ KKM).')}</li>
    <li>${T("⚡ Jalur loncat: lulus stage 1–2 Mutawassith 1 → semua Mubtadi' terbuka.")}</li>
    <li>${T("Mubtadi' 1 & 2 tuntas (atau sudah loncat) → stage 1–2 Mutaqaddim 1 terbuka.")}</li>
    <li>${T('Mutawassith 1 tuntas → Mutawassith 2 terbuka. Mutaqaddim 1 tuntas → Mutaqaddim 2 terbuka.')}</li>
    <li>${T('⚡ Lulus stage 1–2 Mutaqaddim 1 → semua level sebelumnya terbuka.')}</li></ol></details>`;
}
async function mapPage(track, lang) {
  if (!needStudent()) return;
  const act = track === 'imla' ? 'imla' : 'learn';
  if (track === 'istima') { S.lang = lang; localStorage.setItem('lab_lang', lang); } else localStorage.setItem('lab_imla_lang', lang);
  shell(act, spinner());
  const [, map] = await Promise.all([loadMe(), rpc('lab_course_map', { p_token: S.token, p_lang: lang, p_track: track })]);
  shell(act, '');
  const isAr = lang === 'ar'; const pass = S.info?.pass_score ?? 75;
  const nextId = (map.levels.flatMap((l) => l.units).find((u) => u.open && !u.passed) || {}).id;
  const levelHTML = (L) => {
    const lv = L.level; const tierHead = lv % 2 === 1 ? `<div class="tier-h t${LV6[lv].tier}"><b>${TIERS[LV6[lv].tier].name}</b> <span class="ar-inline">${TIERS[LV6[lv].tier].ar}</span><small>${T(TIERS[LV6[lv].tier].d)}</small></div>` : '';
    const st = L.complete ? '<span class="chip ok">Tuntas ✓</span>' : L.full && !map.staff ? '<span class="chip">⚡ Terbuka semua</span>' : L.open ? '<span class="chip">Terbuka</span>' : '<span class="chip gray">🔒 Terkunci</span>';
    const head = `<div class="level-h"><div class="num">${lv}</div><div style="flex:1"><h3 class="mb0">${esc(lvName(lang, lv))} <span class="ar-inline" style="color:var(--b600);font-weight:600">· ${LV6[lv].ar}</span></h3><small>${L.passed} / ${L.n} ${T('stage lulus')}</small></div>${st}</div>`;
    if (!L.open) return `${tierHead}<div class="level locked">${head}<div class="lockbox"><div class="ic">🔒</div><div><b>${T(lockReason(L))}</b><br><small>${T('Stage lulus jika nilainya')} ≥ ${pass}.</small></div></div></div>`;
    const gate = map.staff ? '' : lv === 3 && !map.gate_w ? `<div class="gate-tip">⚡ <b>${T('Jalur loncat')}</b>: ${T("lulus stage 1 dan 2 di level ini untuk membuka semua Mubtadi' sekaligus.")}</div>`
      : lv === 5 && !map.gate_q ? `<div class="gate-tip">⚡ <b>${T('Jalur loncat')}</b>: ${T('lulus stage 1 dan 2 di level ini untuk membuka semua level sebelumnya.')}</div>` : '';
    const nodes = L.units.map((u) => {
      const cls = ['node', u.passed ? 'done' : '', u.open ? '' : 'disabled', u.id === nextId ? 'next' : ''].join(' ');
      const media = track === 'imla' ? '✍️' : u.has_media ? '' : u.has_tts ? '<small title="Audio dibacakan mesin suara">🔊</small>' : '<small title="Dibacakan ustadz/ustadzah">📖</small>';
      return `<a class="${cls}" href="${u.open ? `#/unit/${u.id}` : 'javascript:void(0)'}" ${u.open ? '' : `title="${esc(T('Lulus stage sebelumnya dulu.'))}"`} style="text-decoration:none"><div class="row between"><span class="n">${u.open ? u.pos : '🔒'}</span>${u.tries ? starsHTML(u.stars) : media}</div><small class="stg">Stage ${u.pos}</small><div class="t ${isAr ? 'ar-inline' : ''}" ${isAr ? 'dir="rtl"' : ''}>${esc(u.title)}</div><div class="meta"><span>${u.qcount} ${track === 'imla' ? T('butir') : T('soal')}</span><span>${u.best != null ? '<b>' + num(u.best) + '</b>' : ''}</span></div></a>`;
    });
    if (track === 'istima' && L.exam) {
      const ex = L.exam;
      nodes.push(`<a class="node exam ${ex.ready ? '' : 'disabled'}" href="${ex.ready ? `#/exam/${lang}/${lv}` : 'javascript:void(0)'}" style="text-decoration:none"><div class="row between"><span class="n">🏁</span>${ex.best != null ? `<b>${num(ex.best)}</b>` : ''}</div><small class="stg">${T('Ujian level')}</small><div class="t">${T('Ujian')} ${esc(lvName(lang, lv))}</div><div class="meta"><span>${ex.ready ? (ex.passed ? 'Lulus ✓' : T('Siap dikerjakan')) : T(`Tuntaskan ${L.n} stage`)}</span><span>${ex.ready ? '⏱' : '🔒'}</span></div></a>`);
    }
    return `${tierHead}<div class="level">${head}<div class="level-b">${gate}${L.units.length ? `<div class="path">${nodes.join('')}</div>` : '<div class="empty">Materi level ini sedang disiapkan.</div>'}</div></div>`;
  };
  const title = track === 'imla' ? (isAr ? "Imla' Roqmi · الإملاء الرقمي" : 'Digital Dictation · Dikte Digital') : `${LANG[lang].skill} · ${LANG[lang].name}`;
  const sub = map.staff ? T('Semua level terbuka untuk guru dan admin.') : track === 'istima' ? T('Simak materinya, lalu kerjakan soal pilihan, tarkib, kalimat serupa, dan esai.')
    : isAr ? T('Dengarkan, lalu ketik dengan huruf Arab. Enam level, lima stage per level.') : T('Dengarkan, lalu ketik kalimat bahasa Inggris dengan ejaan yang benar. Enam level, lima stage per level.');
  $('.page').innerHTML = `<div class="row between mb16"><div><h1 class="mb0">${title}</h1><p class="muted mb0">${sub}</p></div>
      <div class="row">${track === 'imla' ? `<a class="btn ghost" href="#/panduan/${isAr ? 'imla' : 'dict'}">📘 ${T('Panduan')}</a>` : ''}<div class="lang-tabs"><button data-l="ar" class="${lang === 'ar' ? 'on' : ''}">${track === 'imla' ? "Imla' Arab" : 'Bahasa Arab'}</button><button data-l="en" class="${lang === 'en' ? 'on' : ''}">${track === 'imla' ? 'Dictation (English)' : 'Bahasa Inggris'}</button></div></div></div>
    ${map.staff ? '' : rulesHTML()}
    <div class="col" style="gap:16px">${map.levels.map(levelHTML).join('')}</div>`;
  $$('.lang-tabs button').forEach((b) => { b.onclick = () => go(track === 'imla' ? `/imla/${b.dataset.l}` : `/learn/${b.dataset.l}`); });
}
route(/^\/learn\/(ar|en)$/, (lang) => mapPage('istima', lang));
route(/^\/imla$/, () => mapPage('imla', imlaLang()));
route(/^\/imla\/(ar|en)$/, (lang) => mapPage('imla', lang));

/* ---------- suara mesin (TTS) untuk stage teks & imla ---------- */
const VOICE = { list: [] };
function loadVoices() { try { VOICE.list = window.speechSynthesis ? speechSynthesis.getVoices() : []; } catch { VOICE.list = []; } }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function voicesFor(lang) {
  const pre = lang === 'en' ? 'en' : 'ar';
  const score = (x) => (/natural|online|neural/i.test(x.name) ? 4 : 0) + (/google|microsoft/i.test(x.name) ? 1 : 0) + (pre === 'en' && /us|gb/i.test(x.lang) ? 1 : 0);
  return VOICE.list.filter((x) => (x.lang || '').toLowerCase().replace('_', '-').startsWith(pre)).sort((a, b) => score(b) - score(a));
}
const unveil = (s) => { if (!s) return ''; try { const b = Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); return [...new TextDecoder().decode(b)].reverse().join(''); } catch { return ''; } };
const SPK = { id: 0 };
function stopSpeak() { SPK.id++; try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch { /* */ } if (SPK.audio) { try { SPK.audio.pause(); } catch { /* */ } SPK.audio = null; } }
const pubUrl = (path) => `${CFG.SB_URL}/storage/v1/object/public/${CFG.BUCKET}/${String(path).split('/').map(encodeURIComponent).join('/')}`;
// memutar berkas suara (ElevenLabs/rekaman) satu per satu; jeda antarbaris percakapan
function playFiles(paths, { rate = 1, onend, gap = 450 } = {}) {
  stopSpeak();
  const list = (paths || []).filter(Boolean); if (!list.length) { onend && onend(false); return false; }
  const my = SPK.id; let i = 0;
  const next = () => {
    if (my !== SPK.id) return;
    if (i >= list.length) { SPK.audio = null; onend && onend(true); return; }
    const a = new Audio(pubUrl(list[i++])); SPK.audio = a; a.preservesPitch = true; a.playbackRate = rate;
    a.onended = () => setTimeout(next, gap);
    a.onerror = () => { if (my === SPK.id) { SPK.audio = null; onend && onend(false, 'error'); } };
    a.play().catch(() => { if (my === SPK.id) { SPK.audio = null; onend && onend(false, 'blocked'); } });
  };
  next(); return true;
}
const ttsFiles = (u) => (Array.isArray(u?.tts_audio) ? u.tts_audio.map((x) => x && x.p).filter(Boolean) : []);
// dengar lagi: berkas ElevenLabs bila ada, selain itu suara peramban
function replayText(unit, text, lang) {
  const f = ttsFiles(unit);
  if (f.length) return playFiles(f, { onend: (ok, why) => { if (why) toast(T('Audio tidak bisa diputar.'), 'bad'); } });
  if (!speak(text, { lang })) toast(T('Suara bahasa ini tidak tersedia di peramban.'), 'bad');
  return true;
}
// membacakan teks per kalimat; baris "Nama: …" dibacakan dengan suara bergantian bila ada lebih dari satu suara
function speak(text, { lang = 'ar', rate = 1, onend, pause = 350 } = {}) {
  stopSpeak(); loadVoices();
  const my = SPK.id; const vs = voicesFor(lang);
  if (!vs.length) { onend && onend(false); return false; }
  const speakers = {}; let si = 0; const parts = [];
  String(text || '').split(/\n+/).map((l) => l.trim()).filter(Boolean).forEach((l) => {
    const m = l.match(/^([^:：\d]{1,24})[:：]\s*(.+)$/); let voice = vs[0];
    if (m) { const k = m[1].trim(); if (!(k in speakers)) speakers[k] = vs[(si++) % vs.length]; voice = speakers[k]; if (vs.length < 2) parts.push({ t: k, voice }); }
    (m ? m[2] : l).replace(/\|/g, lang === 'en' ? ', ' : '، ').split(/(?<=[.!؟?])\s+/).forEach((seg) => { if (seg.trim()) parts.push({ t: seg.trim(), voice }); });
  });
  let i = 0;
  const next = () => {
    if (my !== SPK.id) return;
    if (i >= parts.length) { onend && onend(true); return; }
    const p = parts[i++]; const u = new SpeechSynthesisUtterance(p.t);
    u.voice = p.voice; u.lang = p.voice.lang; u.rate = rate;
    u.onend = () => setTimeout(next, pause); u.onerror = () => setTimeout(next, 120);
    speechSynthesis.speak(u);
  };
  next(); return true;
}

/* ---------- keyboard Arab: tombol fisik → huruf Arab (tata letak Arabic 101) + keyboard layar ---------- */
const AR101 = {
  Backquote: ['ذ', 'ّ'], KeyQ: ['ض', 'َ'], KeyW: ['ص', 'ً'], KeyE: ['ث', 'ُ'], KeyR: ['ق', 'ٌ'], KeyT: ['ف', 'لإ'], KeyY: ['غ', 'إ'], KeyU: ['ع', '‘'], KeyI: ['ه', '÷'], KeyO: ['خ', '×'], KeyP: ['ح', '؛'], BracketLeft: ['ج', '<'], BracketRight: ['د', '>'],
  KeyA: ['ش', 'ِ'], KeyS: ['س', 'ٍ'], KeyD: ['ي', ']'], KeyF: ['ب', '['], KeyG: ['ل', 'لأ'], KeyH: ['ا', 'أ'], KeyJ: ['ت', 'ـ'], KeyK: ['ن', '،'], KeyL: ['م', '/'], Semicolon: ['ك', ':'], Quote: ['ط', '"'],
  KeyZ: ['ئ', '~'], KeyX: ['ء', 'ْ'], KeyC: ['ؤ', '}'], KeyV: ['ر', '{'], KeyB: ['لا', 'لآ'], KeyN: ['ى', 'آ'], KeyM: ['ة', '’'], Comma: ['و', ','], Period: ['ز', '.'], Slash: ['ظ', '؟']
};
const KB_ROWS = [['Backquote', 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight'],
  ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'], ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash']];
const KB_LAT = { Backquote: '`', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/' };
const KB = { target: null, shift: false };
const kbOn = () => localStorage.getItem('lab_kb_on') !== '0';
function insertAtCaret(el, ch) {
  if (!el || el.readOnly) return;
  const s = el.selectionStart ?? el.value.length; const e = el.selectionEnd ?? s;
  el.value = el.value.slice(0, s) + ch + el.value.slice(e); el.selectionStart = el.selectionEnd = s + ch.length;
  el.dispatchEvent(new Event('input', { bubbles: true }));
}
function kbdHTML(demo = false) {
  const lock = typeof oskLocked === 'function' && oskLocked();
  return `${lock ? `<div class="kbd-lock">🔒 ${T('Keyboard layar hanya sebagai panduan letak huruf. Ketik dengan keyboard komputer.')}</div>` : ''}<div class="kbd ${demo ? 'demo' : ''} ${KB.shift ? 'shift' : ''} ${lock ? 'locked' : ''}" data-kbd>${KB_ROWS.map((r, ri) => `<div class="kr r${ri}">${r.map((c) => `<button type="button" class="k" data-code="${c}" tabindex="-1"><i>${KB_LAT[c] || c.replace('Key', '')}</i><b>${AR101[c][0]}</b><s>${AR101[c][1]}</s></button>`).join('')}</div>`).join('')}
    <div class="kr r3"><button type="button" class="k wide" data-kfn="shift" tabindex="-1"><b>⇧ Shift</b><i>${T('harakat')}</i></button><button type="button" class="k space" data-kfn="space" tabindex="-1"><b>${T('spasi')}</b></button><button type="button" class="k wide" data-kfn="back" tabindex="-1"><b>⌫</b><i>${T('hapus')}</i></button></div></div>`;
}
function kbBar(show) {
  return `${typeof arTipsHTML === 'function' ? arTipsHTML() : ''}<div class="kbbar no-print"><label class="check"><input type="checkbox" data-kbon ${kbOn() ? 'checked' : ''}><span>${T('Ketik huruf Arab otomatis')} <small class="muted">(${T('tanpa ganti bahasa Windows')})</small></span></label><button type="button" class="btn ghost sm" data-kbshow>⌨️ ${show ? T('Sembunyikan keyboard') : T('Tampilkan keyboard')}</button></div>${show ? kbdHTML() : ''}`;
}
function flashKey(code) { const k = $(`.kbd [data-code="${code}"]`); if (k) { k.classList.add('hit'); setTimeout(() => k.classList.remove('hit'), 160); } }
function bindArabicInput(root, rerender) {
  $$('textarea[data-ar], input[data-ar]', root).forEach((el) => {
    el.addEventListener('focus', () => { KB.target = el; });
    el.addEventListener('keydown', (e) => {
      if (!kbOn() || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      const m = AR101[e.code]; if (!m) return;
      e.preventDefault(); insertAtCaret(el, m[e.shiftKey ? 1 : 0]); flashKey(e.code);
    });
    if (!KB.target) KB.target = el;
  });
  const on = $('[data-kbon]', root); if (on) on.onchange = () => { localStorage.setItem('lab_kb_on', on.checked ? '1' : '0'); };
  const sh = $('[data-kbshow]', root); if (sh) sh.onclick = () => { localStorage.setItem('lab_kb_show', localStorage.getItem('lab_kb_show') === '1' ? '0' : '1'); rerender && rerender(); };
  if (typeof bindArTips === 'function') bindArTips(root);
  const locked = typeof oskLocked === 'function' && oskLocked();
  $$('.kbd .k', root).forEach((b) => {
    b.onmousedown = (e) => e.preventDefault();
    if (locked) { b.tabIndex = -1; b.setAttribute('aria-disabled', 'true'); b.onclick = (e) => { e.preventDefault(); }; return; }
    b.onclick = () => {
      const t = KB.target; const fn = b.dataset.kfn;
      if (fn === 'shift') { KB.shift = !KB.shift; $$('.kbd', root).forEach((k) => k.classList.toggle('shift', KB.shift)); return; }
      if (!t) return; t.focus();
      if (fn === 'space') insertAtCaret(t, ' ');
      else if (fn === 'back') { const s = t.selectionStart, e = t.selectionEnd; if (s === e && s > 0) { t.value = t.value.slice(0, s - 1) + t.value.slice(e); t.selectionStart = t.selectionEnd = s - 1; } else { t.value = t.value.slice(0, s) + t.value.slice(e); t.selectionStart = t.selectionEnd = s; } t.dispatchEvent(new Event('input', { bubbles: true })); }
      else { insertAtCaret(t, AR101[b.dataset.code][KB.shift ? 1 : 0]); if (KB.shift) { KB.shift = false; $$('.kbd', root).forEach((k) => k.classList.remove('shift')); } }
    };
  });
}

/* ---------- perbandingan tulisan (imla) ---------- */
const stripAr = (s) => String(s || '').replace(/\|/g, ' ').replace(/[ً-ٰٟـۖ-ۭ]/g, '').replace(/ٱ/g, 'ا').replace(/[^ء-ي0-9a-zA-Z ]+/g, ' ').replace(/\s+/g, ' ').trim();
const stripEn = (s) => String(s || '').replace(/\|/g, ' ').replace(/[’‘]/g, "'").toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
function diffHTML(typed, model, lang = 'ar') {
  const strip = lang === 'en' ? stripEn : stripAr;
  const a = [...strip(typed)]; const b = [...strip(model)]; const n = a.length, m = b.length;
  if (!n) return `<span class="d-miss">${esc(b.join(''))}</span>`;
  const W = m + 1; const D = new Uint16Array((n + 1) * W);
  for (let i = 0; i <= n; i++) D[i * W] = i; for (let j = 0; j <= m; j++) D[j] = j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i * W + j] = Math.min(D[(i - 1) * W + j] + 1, D[i * W + j - 1] + 1, D[(i - 1) * W + j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  const out = []; let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && D[i * W + j] === D[(i - 1) * W + j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) { out.push(a[i - 1] === b[j - 1] ? ['ok', a[i - 1]] : ['bad', a[i - 1], b[j - 1]]); i--; j--; }
    else if (i > 0 && D[i * W + j] === D[(i - 1) * W + j] + 1) { out.push(['extra', a[i - 1]]); i--; }
    else { out.push(['miss', b[j - 1]]); j--; }
  }
  return out.reverse().map(([k, c, w]) => k === 'ok' ? esc(c) : k === 'bad' ? `<span class="d-bad" title="${esc(T('seharusnya'))} ${esc(w)}">${c === ' ' ? '␣' : esc(c)}</span>` : k === 'extra' ? `<span class="d-extra" title="${esc(T('lebih'))}">${c === ' ' ? '␣' : esc(c)}</span>` : `<span class="d-miss" title="${esc(T('kurang'))}">${w === ' ' ? '␣' : esc(w)}</span>`).join('');
}

/* ---------- LATIHAN STAGE / UJIAN LEVEL ---------- */
route(/^\/unit\/(\d+)$/, (id) => practice({ p_kind: 'unit', p_unit_id: Number(id) }));
route(/^\/exam\/(ar|en)\/(\d)$/, (lang, lv) => practice({ p_kind: 'exam', p_lang: lang, p_level: Number(lv) }));

async function practice(params) {
  if (!needStudent()) return;
  S.practice = null;
  shell('learn', spinner());
  await loadMe();
  let data;
  try { data = await rpc('lab_start', { p_token: S.token, p_unit_id: null, p_lang: null, p_level: null, p_block: null, ...params }); } catch (e) {
    if (String(e.message).includes('SESSION_INVALID')) return handleErr(e);
    shell('learn', `<div class="card" style="max-width:560px;margin:40px auto;text-align:center"><div style="font-size:44px">🔒</div><h2>Belum bisa dibuka</h2><p class="muted">${esc(errMsg(e))}</p><a class="btn" href="#/learn/${S.lang}">Kembali ke peta belajar</a></div>`);
    return;
  }
  if (data.track === 'imla') return imlaPractice(data);
  const lockSim = data.kind === 'sim';
  if (lockSim) {
    // simulasi berjalan dalam mode terkunci (kunci.js): layar penuh, Alt+Tab dikunci, keluar layar dicatat
    const nq = data.groups.reduce((a, g) => a + g.questions.length, 0);
    shell('prep', `<div class="card empty" style="max-width:560px;margin:40px auto">🔒 Menyiapkan mode ujian terkunci…</div>`);
    const ok = await kunciGate({ title: `Simulasi ${trackName('prep', data.lang)} · Jenjang ${BANDS[data.level]?.name || data.level}`, what: 'Simulasi',
      sub: `${nq} soal${data.time_limit_sec ? ` · ${Math.round(data.time_limit_sec / 60)} menit` : ''}. Waktu mulai berjalan setelah kamu menekan tombol di bawah.` });
    if (!ok) { go(`/prep/${data.lang}/sim`); return; }
  }
  const P = S.practice = { data, ans: {}, idx: 0, flat: [], t0: Date.now(), unlocked: {}, active: true, done: false, gi: -1, plays: {}, embedEnd: {} };
  data.groups.forEach((g, gi) => {
    g.questions.forEach((q) => P.flat.push({ ...q, gi }));
    P.unlocked[gi] = !(data.kind === 'unit' && (videoSrc(g.unit) || g.unit.tts));
  });
  const lang = data.lang; if (data.track !== 'prep') S.lang = lang;
  const g0 = data.groups[0].unit; const prep = data.track === 'prep'; const band = BANDS[data.level]?.name || data.level;
  const title = data.kind === 'unit' ? g0.title : data.kind === 'sim' ? `Simulasi ${trackName('prep', lang)} · Jenjang ${band}` : `${T('Ujian')} ${lvName(lang, data.level)}`;
  shell(prep ? 'prep' : 'learn', `<div class="crumb">${prep ? `<a href="#/prep/${lang}">Persiapan ${trackName('prep', lang)}</a> › Jenjang ${esc(band)}${data.kind === 'unit' ? ` › ${esc(SECTION[g0.section]?.id || '')}` : ' › Simulasi'}` : `<a href="#/learn/${lang}">Peta belajar</a> › ${LANG[lang].name} › ${esc(lvName(lang, data.level))}${data.kind === 'unit' ? ` › Stage ${g0.seq}` : ''}`}</div>
    <div class="row between"><div><div class="row mb8">${prep ? `<span class="chip dark">${trackName('prep', lang)} · ${data.kind === 'sim' ? 'Simulasi berskor' : esc(SECTION[g0.section]?.id || '')}</span>${cefrChip(BANDS[data.level]?.cefr || 'A2', 'Target')}` : `<span class="chip dark">${KIND[data.kind]}${data.kind === 'unit' ? ' ' + g0.seq : ''}</span>${lvChip(lang, data.level)}`}<span class="chip gray">${LANG[lang].name}</span></div>
      <h1 class="mb0 ${lang === 'ar' && data.kind === 'unit' ? 'ar' : ''}" style="${lang === 'ar' && data.kind === 'unit' ? 'text-align:left;direction:rtl;display:inline-block' : ''}">${esc(title)}</h1>
      ${data.kind === 'unit' && g0.title_id ? `<div class="muted">${esc(g0.title_id)}</div>` : ''}</div>
      <div class="row">${data.time_limit_sec ? `<span class="timer" id="timer">${fmtDur(data.time_limit_sec)}</span>` : ''}${lockSim ? '<span class="chip kc-chip" title="Mode ujian terkunci">🔒 Terkunci</span>' : `<a class="btn ghost sm" href="#/panduan" target="_blank">📘 ${T('Panduan')}</a>`}<button class="btn" id="btnSubmit">Kumpulkan</button></div></div>
    ${data.kind === 'sim' ? `<div class="card soft mt16" style="padding:12px 16px"><b>Petunjuk simulasi:</b> ${[...new Set(data.groups.map((g) => g.unit.section))].length} bagian (${[...new Set(data.groups.map((g) => g.unit.section))].map((k) => esc(SECTION[k]?.id || '')).join(' → ')}), ${P.flat.length} soal, waktu ${Math.round(data.time_limit_sec / 60)} menit. Teks bacaan atau audio tiap bagian tampil di sebelah kiri. Jawaban dikumpulkan otomatis saat waktu habis, lalu skor dikonversi ke skala 310–${BANDS[data.level]?.max || 677} (batas atas jenjang ${esc(BANDS[data.level]?.name || '')}) dan level CEFR.</div>`
      : data.kind !== 'unit' ? `<div class="card soft mt16" style="padding:12px 16px"><b>Petunjuk:</b> ${data.groups.length} materi simakan, ${P.flat.length} soal${data.time_limit_sec ? `, waktu ${Math.round(data.time_limit_sec / 60)} menit` : ''}. Setiap soal memakai materi yang ditampilkan di sebelah kiri. Jawaban dikumpulkan otomatis saat waktu habis.</div>` : ''}
    <div class="practice mt16"><div class="col" id="pv"></div><div class="col" id="pq"></div></div>`);
  $('#btnSubmit').onclick = () => submitPractice(false);
  renderQ();
  if (lockSim) {
    P.kc = kunciOn({ attempt: data.attempt_id, live: () => S.practice === P && P.active && !P.done && /^#\/sim\//.test(location.hash),
      onLimit: () => { P.lockAuto = true; toast('Batas keluar layar tercapai. Jawaban dikumpulkan otomatis.', 'bad'); submitPractice(true); } });
  }
  if (data.time_limit_sec) {
    const end = Date.now() + data.time_limit_sec * 1000;
    S.timer = setInterval(() => {
      const left = Math.max(0, Math.round((end - Date.now()) / 1000)); const el = $('#timer');
      if (el) { el.textContent = fmtDur(left); el.classList.toggle('low', left < 60); }
      if (left <= 0) { stopTimers(); toast('Waktu habis. Jawaban dikumpulkan.'); submitPractice(true); }
    }, 500);
  }
  document.onkeydown = (e) => {
    if (!S.practice || !S.practice.active || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
    const q = P.flat[P.idx];
    if (q.qtype === 'mcq' && /^[1-5]$/.test(e.key) && P.unlocked[q.gi]) { const i = Number(e.key) - 1; if (i < q.options.length) { P.ans[q.id] = i; renderQ(); } }
    if (e.key === 'ArrowRight' && P.idx < P.flat.length - 1) { P.idx++; renderQ(); }
    if (e.key === 'ArrowLeft' && P.idx > 0) { P.idx--; renderQ(); }
  };
}
const VTYPE = { mufradat: 'Mufradat', ibarah: "Ungkapan & idiom (ta'bir)", uslub: 'Asalib (pola kalimat)' };
function vocabHTML(u, lang) {
  const v = Array.isArray(u.vocab) ? u.vocab : [];
  if (!v.length) return '';
  const ar = lang === 'ar';
  const groups = ['mufradat', 'ibarah', 'uslub'].map((t) => [t, v.filter((x) => (x.type || 'mufradat') === t)]).filter(([, l]) => l.length);
  const lab = (t) => ar ? VTYPE[t] : t === 'mufradat' ? 'Key vocabulary' : t === 'ibarah' ? 'Expressions & idioms' : 'Patterns';
  return `<div class="card"><div class="card-h"><h3>${ar ? "Mufradat, ta'bir & asalib" : 'Vocabulary & expressions'}</h3><small>${T('Pelajari sebelum menyimak')}</small></div>${groups.map(([t, l]) => `<div class="vgroup"><div class="vg-h ${t}">${lab(t)}</div><div class="vocab">${l.map((x) => `<div><b class="${ar ? 'ar-inline' : ''}">${esc(x.term)}</b><span>${esc(x.meaning)}</span>${x.ex ? `<small class="${ar ? 'ar-inline' : ''} vex">${esc(x.ex)}</small>` : ''}</div>`).join('')}</div></div>`).join('')}</div>`;
}
function embedWait(u) { return Math.max(45, Math.min(300, u?.duration_sec ? Math.round(u.duration_sec * 0.8) : 120)); }
// Gerbang soal: soal terbuka setelah menyimak sekian detik (pengaturan admin, bawaan 45; 0 = harus sampai selesai)
const gateSec = () => { const g = Number(S.info?.gate_sec); return isNaN(g) ? 45 : Math.max(0, g); };
function gateClock(gi) {
  const P = S.practice; P.heard = P.heard || {}; P.clocks = P.clocks || {}; if (P.heard[gi] == null) P.heard[gi] = 0;
  if (P.clocks[gi]) return P.clocks[gi];
  let t0 = null;
  const c = P.clocks[gi] = {
    start() { if (t0 == null) t0 = Date.now(); if (!S.gateTimer) S.gateTimer = setInterval(gateTick, 250); },
    stop() { if (t0 != null) { P.heard[gi] += (Date.now() - t0) / 1000; t0 = null; } gateTick(); },
    sync() { if (t0 != null) { const n = Date.now(); P.heard[gi] += (n - t0) / 1000; t0 = n; } }
  };
  return c;
}
function gateTick() {
  const P = S.practice; if (!P || P.done || !P.clocks) { if (S.gateTimer) { clearInterval(S.gateTimer); S.gateTimer = null; } return; }
  const G = gateSec(); const cur = P.flat[P.idx]?.gi;
  Object.entries(P.clocks).forEach(([gi, c]) => {
    c.sync(); gi = Number(gi);
    if (G > 0 && !P.unlocked[gi] && P.heard[gi] >= G) { P.unlocked[gi] = true; gateOpened(gi); }
    if (gi === cur && !P.unlocked[gi]) {
      const left = Math.max(0, G - P.heard[gi]); const el = $('#gateLeft'); const ring = $('#gateRing');
      if (el) el.textContent = P.heard[gi] > 0 ? `${T('Soal terbuka dalam')} ${fmtDur(Math.ceil(left))}` : `${T('Mulai putar untuk menghitung waktu simak')} (${fmtDur(G)})`;
      if (ring) ring.style.strokeDashoffset = String(176 * (1 - Math.min(1, P.heard[gi] / Math.max(1, G))));
    }
  });
}
// setelah soal terbuka: tombol "Langsung ke soal" di bawah pemutar
function gateOpened(gi) {
  const P = S.practice; if (!P) return;
  if (P.flat[P.idx]?.gi === gi) { toast(T('Soal terbuka. Selamat mengerjakan!'), 'ok'); renderQ(); }
  const w = $('#goQwrap'); if (w) { w.classList.remove('hidden'); w.classList.add('pulse'); }
}
function goToQuestions() {
  const pq = $('#pq'); if (!pq) return;
  pq.scrollIntoView({ behavior: 'smooth', block: 'start' });
  setTimeout(() => { const f = $('#ansBox', pq) || $('.opt', pq); if (f) f.focus({ preventScroll: true }); }, 450);
}
// panel kiri untuk set struktur/bacaan TOAFL-TOEFL (tanpa audio)
function prepPanel(u, data, gi) {
  const ar = data.lang === 'ar'; const sec = SECTION[u.section] || SECTION.structure;
  const head = data.groups.length > 1 ? `<div class="row between"><b>${T('Bagian')} ${gi + 1} ${T('dari')} ${data.groups.length} · ${sec.ic} ${esc(sec.id)}</b><small class="${ar ? 'ar-inline' : ''}">${esc(u.title)}</small></div>` : '';
  const passage = u.passage ? `<div class="card passage"><div class="card-h"><h3>📖 ${ar ? 'النَّصُّ' : 'Reading passage'}</h3><small>${esc(u.title_id || '')}</small></div><div class="ptext ${ar ? 'ar' : ''}" dir="${ar ? 'rtl' : 'ltr'}">${esc(u.passage).split(/\n\s*\n/).map((x) => `<p>${x.replace(/\n/g, '<br>')}</p>`).join('')}</div></div>` : '';
  const how = u.section === 'structure' ? `<div class="card sec-intro"><div class="row"><span class="sic big">${sec.ic}</span><div><h3 class="mb0">${esc(sec.id)}</h3><small class="${ar ? 'ar-inline' : 'muted'}">${esc(sec[data.lang])}</small></div></div>
      <ul class="steps mt8"><li>${T('Soal melengkapi: pilih kata/bentuk yang tepat untuk bagian kosong (……).')}</li><li>${T('Soal mencari kesalahan: empat bagian bergaris bawah diberi huruf')} ${ar ? 'أ ب ج د' : 'A B C D'}. ${T('Pilih SATU yang salah.')}</li><li>${T('Tentukan dulu subjek & kata kerja (atau kedudukan i‘rab), baru lihat pilihannya.')}</li></ul></div>` : '';
  return `${head}${passage}${how}${u.guide ? `<div class="card soft" style="padding:12px 14px;font-size:14px"><b>📌 ${T('Strategi')}:</b> ${mixT(u.guide)}</div>` : ''}<div class="source"><div class="ic">i</div><div><b>${T('Sumber')}:</b> ${esc(u.source_name)}${u.license_note ? `<br><span class="muted">${esc(u.license_note)}</span>` : ''}</div></div>`;
}
function ttsBox(id, lang, rate = 1) {
  return `<div class="audiobox tts" id="${id}"><div class="aud-ic">🔊</div><div class="aud-t">${T('Audio simakan')}</div>
    <div class="row" style="justify-content:center;flex-wrap:wrap"><button class="btn white" data-tts="play">▶ ${T('Putar')}</button><button class="btn ghost-w sm" data-tts="stop">■ ${T('Berhenti')}</button><span style="opacity:.75;font-size:13px">${T('Kecepatan')}</span><button class="spd ${rate < 1 ? 'on' : ''}" data-rate="0.75">0.75×</button><button class="spd ${rate >= 1 ? 'on' : ''}" data-rate="1">1×</button></div>
    <small class="tts-st" data-tts-st></small></div>`;
}
function renderPlayer(gi) {
  const P = S.practice; const u = P.data.groups[gi].unit; const src = videoSrc(u); const lang = P.data.lang; const kind = mediaKind(src);
  if (u.track === 'prep' && u.section && u.section !== 'listening' && !src) { $('#pv').innerHTML = prepPanel(u, P.data, gi); return; }
  const text = !src && u.tts ? unveil(u.tts) : ''; const G = gateSec(); const clk = gateClock(gi);
  const ctl = kind === 'embed' ? `<div class="player-ctl"><span style="font-size:13px;opacity:.85">▶ Putar dari pemutar resmi sumber. Pakai headset.</span><span class="sp"></span><a class="btn white sm" target="_blank" rel="noopener" href="${esc(u.source_url)}">Halaman sumber ↗</a></div>`
    : `<div class="player-ctl"><button data-rw title="Mundur 5 detik">⟲ 5 dtk</button><span style="opacity:.7;font-size:13px">Kecepatan</span><button data-sp="0.75">0.75×</button><button data-sp="1" class="on">1×</button><button data-sp="1.25">1.25×</button><span class="sp"></span><span id="plays" style="font-size:13px;opacity:.8">Diputar ${P.plays[gi] || 0}×</span></div>`;
  const readAloud = `<div class="novideo"><div><div style="font-size:40px">📖</div><h3 style="color:#fff">Dibacakan ustadz/ustadzah</h3><p style="color:#BFD4FB">Materi stage ini berupa teks bacaan dari sumbernya (tanpa video). Simak bacaan ustadz/ustadzah lewat headset, lalu kerjakan soalnya.</p></div></div>`;
  $('#pv').innerHTML = `${P.data.groups.length > 1 ? `<div class="row between"><b>Materi ${gi + 1} dari ${P.data.groups.length}</b><small class="${lang === 'ar' ? 'ar-inline' : ''}">${u.track === 'prep' && SECTION[u.section] ? `${SECTION[u.section].ic} ${esc(SECTION[u.section].id)} · ` : `Stage ${u.seq}: `}${esc(u.title)}</small></div>` : ''}
    <div class="player">${src ? mediaTag(src, 'vid', 'oncontextmenu="return false"') + ctl : text ? ttsBox('tts', lang) : readAloud}</div>
    ${u.guide && P.data.kind === 'unit' ? `<div class="card soft" style="padding:12px 14px;font-size:14px"><b>📌 ${T('Petunjuk stage')}:</b> ${mixT(u.guide)}</div>` : ''}
    <div class="source"><div class="ic">i</div><div><b>Sumber:</b> ${esc(u.source_name)}${/^https?:/.test(u.source_url || '') ? ` — <a href="${esc(u.source_url)}" target="_blank" rel="noopener">${esc(shortUrl(u.source_url))}</a>` : ''}${u.license_note ? `<br><span class="muted">${esc(u.license_note)}</span>` : ''}</div></div>
    ${u.summary && P.data.kind === 'unit' ? `<div class="card soft" style="padding:12px 14px;font-size:14px"><b>Tentang materi:</b> ${mixT(u.summary)}</div>` : ''}
    <div id="goQwrap" class="goq ${P.unlocked[gi] && P.data.kind === 'unit' ? '' : 'hidden'}"><button class="btn ok w100" id="goQ">✓ ${T('Soal sudah terbuka')} — ${T('langsung ke soal')} →</button></div>
    ${vocabHTML(u, lang)}`;
  $('#goQ').onclick = goToQuestions;
  const unlock = () => { clk.stop(); if (!P.unlocked[gi]) { P.unlocked[gi] = true; gateOpened(gi); } };
  if (text) {
    let rate = 1; const box = $('#tts'); const stEl = $('[data-tts-st]', box);
    const upd = (m) => { stEl.textContent = m; };
    const files = ttsFiles(u);
    upd(files.length || voicesFor(lang).length ? `${T('Diputar')} ${P.plays[gi] || 0}× · ${T('pakai headset')}` : (lang === 'ar' ? T('Peramban ini belum punya suara bahasa Arab. Buka dengan Microsoft Edge, atau minta ustadz membacakan.') : T('Peramban ini belum punya suara bahasa Inggris. Coba Microsoft Edge atau Chrome, atau minta ustadz membacakan.')));
    $('[data-tts=play]', box).onclick = () => {
      P.plays[gi] = (P.plays[gi] || 0) + 1; upd(`▶ ${T('Sedang diputar…')} (${P.plays[gi]}×)`); clk.start();
      const fin = (done) => { clk.stop(); upd(`${T('Diputar')} ${P.plays[gi]}×`); if (done) unlock(); };
      const viaBrowser = () => speak(text, { lang, rate, onend: fin }) || (upd(T('Suara bahasa ini tidak tersedia di peramban. Pakai Microsoft Edge atau minta ustadz membacakan.')), false);
      if (files.length) playFiles(files, { rate, onend: (done, why) => { if (why) { toast(T('Audio tidak bisa diputar. Memakai suara peramban.'), 'bad'); viaBrowser(); } else fin(done); } });
      else viaBrowser();
    };
    $('[data-tts=stop]', box).onclick = () => { stopSpeak(); clk.stop(); upd(`${T('Diputar')} ${P.plays[gi] || 0}×`); };
    $$('[data-rate]', box).forEach((b) => { b.onclick = () => { rate = Number(b.dataset.rate); $$('[data-rate]', box).forEach((x) => x.classList.toggle('on', x === b)); }; });
    return;
  }
  const v = $('#vid');
  if (v && kind === 'embed') {
    if (P.unlocked[gi] || P.embedEnd[gi]) return;
    const start = () => { if (P.embedEnd[gi] || P.unlocked[gi]) return; P.embedEnd[gi] = Date.now() + (G > 0 ? G : embedWait(u)) * 1000; tickEmbed(); };
    const onBlur = () => { if (document.activeElement === v) { start(); window.removeEventListener('blur', onBlur); } };
    window.addEventListener('blur', onBlur);
    setTimeout(start, 20000);
  } else if (v) {
    $$('[data-sp]').forEach((b) => { b.onclick = () => { v.playbackRate = Number(b.dataset.sp); $$('[data-sp]').forEach((x) => x.classList.toggle('on', x === b)); }; });
    $('[data-rw]').onclick = () => { v.currentTime = Math.max(0, v.currentTime - 5); v.play(); };
    v.addEventListener('play', () => { if (v.currentTime < 1) { P.plays[gi] = (P.plays[gi] || 0) + 1; const el = $('#plays'); if (el) el.textContent = `Diputar ${P.plays[gi]}×`; } });
    v.addEventListener('playing', () => clk.start());
    ['pause', 'waiting', 'seeking', 'stalled'].forEach((ev) => v.addEventListener(ev, () => clk.stop()));
    v.addEventListener('ended', unlock);
    v.addEventListener('timeupdate', () => { if (v.duration && isFinite(v.duration) && v.currentTime >= v.duration * 0.8) unlock(); });
    v.addEventListener('error', unlock);
  }
}
function tickEmbed() {
  if (S.embedTimer) return;
  S.embedTimer = setInterval(() => {
    const P = S.practice; if (!P || P.done) { clearInterval(S.embedTimer); S.embedTimer = null; return; }
    let pending = false;
    Object.entries(P.embedEnd).forEach(([gi, end]) => {
      if (P.unlocked[gi]) return;
      const left = Math.max(0, Math.round((end - Date.now()) / 1000));
      if (left <= 0) { P.unlocked[gi] = true; gateOpened(Number(gi)); }
      else { pending = true; const el = $('#gateLeft'); if (el && Number(gi) === P.flat[P.idx].gi) el.textContent = `Soal terbuka dalam ${fmtDur(left)}`; }
    });
    if (!pending) { clearInterval(S.embedTimer); S.embedTimer = null; }
  }, 500);
}
const hasAns = (v) => v != null && String(v).trim() !== '';
const wcount = (s) => (String(s || '').trim() ? String(s).trim().split(/\s+/).length : 0);
function qHead(q, lang) {
  return `<div class="qmeta"><span class="chip cat-${q.skill}">${esc(skillName(q.skill, lang))}${lang === 'ar' && SKILL_AR[q.skill] ? ` · <span class="ar-inline">${SKILL_AR[q.skill]}</span>` : ''}</span><span class="chip gray">${esc(qtypeName(q.qtype, lang))}</span><span class="chip gray">${num(q.points, q.points % 1 ? 1 : 0)} ${T('poin')}</span></div>
    ${q.objective ? `<div class="qobj">🎯 <b>${T('Tujuan')}:</b> ${mixT(q.objective)}</div>` : ''}`;
}
function renderQ() {
  const P = S.practice; if (!P) return;
  const q = P.flat[P.idx]; const lang = P.data.lang; const ar = lang === 'ar';
  if (P.gi !== q.gi) { P.gi = q.gi; renderPlayer(q.gi); }
  const keys = ar ? ['أ', 'ب', 'ج', 'د', 'هـ'] : ['A', 'B', 'C', 'D', 'E'];
  const n = P.flat.length; const answered = P.flat.filter((x) => hasAns(P.ans[x.id])).length;
  const tr = P.data.kind === 'unit' ? P.data.tr : null;
  const rev = tr && tr.revealed ? tr.revealed[q.id] : null;
  const trLeft = tr ? Math.max(0, tr.quota - tr.used) : 0;
  const trHTML = !tr || !tr.quota ? '' : rev ? `<div class="trbox" dir="ltr"><b>${T('Arti soal')}:</b> ${esc(rev.p)}</div>`
    : q.has_tr ? `<button class="btn ghost sm trbtn" id="trBtn" ${trLeft ? '' : 'disabled'}>🔍 ${trLeft ? `${T('Lihat arti soal')} · ${T('sisa')} ${trLeft}/${tr.quota}` : T('Kesempatan melihat arti sudah habis')}</button>` : '';
  const typed = q.qtype !== 'mcq'; const showKb = localStorage.getItem('lab_kb_show') === '1';
  const input = !typed ? `<div class="opts">${q.options.map((o, i) => `<button class="opt ${ar ? 'ar' : ''} ${P.ans[q.id] === i ? 'sel' : ''}" data-i="${i}"><span class="k">${keys[i]}</span><span>${esc(o)}${rev && Array.isArray(rev.o) && rev.o[i] ? `<small class="tr-o" dir="ltr">${esc(rev.o[i])}</small>` : ''}</span></button>`).join('')}</div>`
    : `<div class="ansbox"><textarea class="inp ans ${ar ? 'ar' : ''}" id="ansBox" ${ar ? 'data-ar dir="rtl" lang="ar"' : 'dir="ltr" lang="en"'} rows="${q.qtype === 'essay' ? 4 : 2}" spellcheck="false" autocomplete="off" placeholder="${esc(ar ? 'اُكْتُبْ جَوَابَكَ هُنَا…' : 'Type your answer here…')}">${esc(P.ans[q.id] || '')}</textarea>
       <div class="row between"><small class="muted">${esc(T(QTYPE_HOW[q.qtype] || ''))}</small><small class="muted" id="wc">${wcount(P.ans[q.id])} ${T('kata')}</small></div>${ar ? kbBar(showKb) : ''}</div>`;
  $('#pq').innerHTML = `<div class="qcard">
    ${!P.unlocked[q.gi] ? (() => { const gu = P.data.groups[q.gi].unit; const k = gu.tts && !videoSrc(gu) ? 'tts' : mediaKind(videoSrc(gu)); const end = P.embedEnd[q.gi]; const G = gateSec(); const heard = (P.heard || {})[q.gi] || 0;
      const media = k === 'tts' || k === 'audio' ? 'audio' : 'video';
      const how = k === 'embed' ? `Pakai headset dan putar video di sebelah kiri. Soal terbuka otomatis setelah ${G > 0 ? fmtDur(G) + ' menyimak' : 'waktu simak habis'}.`
        : G > 0 ? `${T('Pakai headset dan putar')} ${media} ${T('di sebelah kiri. Soal terbuka setelah kamu menyimak')} <b>${fmtDur(G)}</b> — ${T('boleh terus mendengarkan sampai selesai.')}`
          : k === 'tts' ? T('Tekan ▶ Putar di sebelah kiri. Soal terbuka setelah audio selesai diputar.') : `Pakai headset. Soal terbuka setelah ${media} diputar sampai hampir selesai.`;
      const left = k === 'embed' ? (end ? `Soal terbuka dalam ${fmtDur(Math.max(0, Math.round((end - Date.now()) / 1000)))}` : 'Hitung mundur mulai saat video diputar') : heard > 0 ? `${T('Soal terbuka dalam')} ${fmtDur(Math.ceil(Math.max(0, G - heard)))}` : `${T('Mulai putar untuk menghitung waktu simak')} (${fmtDur(G)})`;
      return `<div class="gate"><div>${G > 0 || k === 'embed' ? `<div class="gring"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" class="g0"/><circle cx="32" cy="32" r="28" class="g1" id="gateRing" style="stroke-dashoffset:${176 * (1 - Math.min(1, heard / Math.max(1, G)))}"/></svg><span>🎧</span></div>` : '<div class="ic">🎧</div>'}<h3>${media === 'audio' ? T('Simak audionya dulu') : T('Simak videonya dulu')}</h3><p class="muted">${how}</p>${G > 0 || k === 'embed' ? `<p><b id="gateLeft">${left}</b></p>` : ''}<button class="btn ghost sm" id="skipGate">${media === 'video' ? 'Video' : 'Audio'} tidak bisa diputar?</button></div></div>`; })() : ''}
    <div class="qtop"><b>Soal ${P.idx + 1} <span class="muted">dari ${n}</span></b></div>
    <div class="bar" style="height:6px"><i style="width:${Math.round(answered * 100 / n)}%"></i></div>
    ${qHead(q, lang)}
    <div class="qprompt ${ar ? 'ar' : ''}">${fmtQ(q.prompt)}</div>
    ${trHTML}
    <details class="qhint"><summary>💡 ${T('Petunjuk cara menjawab')}</summary><p>${esc(q.hint || T(QTYPE_HOW[q.qtype] || ''))}</p></details>
    ${input}
    <div class="row between mt16"><button class="btn ghost" id="prv" ${P.idx === 0 ? 'disabled' : ''}>← Sebelumnya</button>${P.idx < n - 1 ? '<button class="btn" id="nxt">Berikutnya →</button>' : '<button class="btn ok" id="fin">Kumpulkan jawaban</button>'}</div>
    <div class="palette">${P.flat.map((x, i) => `<button class="${hasAns(P.ans[x.id]) ? 'ans' : ''} ${i === P.idx ? 'cur' : ''} ${x.qtype !== 'mcq' ? 'typ' : ''}" data-j="${i}" title="${esc(qtypeName(x.qtype, lang))}">${i + 1}</button>`).join('')}</div>
    <small class="muted" style="display:block;margin-top:10px">${T('Tip: tekan 1–4 untuk memilih jawaban, panah ← → untuk berpindah soal. Kotak bergaris = soal ketik.')}</small></div>`;
  $$('.opt', $('#pq')).forEach((b) => { b.onclick = () => { P.ans[q.id] = Number(b.dataset.i); renderQ(); }; });
  const box = $('#ansBox');
  if (box) {
    box.addEventListener('input', () => {
      P.ans[q.id] = box.value; const w = $('#wc'); if (w) w.textContent = `${wcount(box.value)} ${T('kata')}`;
      const pb = $(`.palette [data-j="${P.idx}"]`); if (pb) pb.classList.toggle('ans', hasAns(box.value));
    });
    bindArabicInput($('#pq'), () => renderQ());
    if (P.unlocked[q.gi]) box.focus();
  }
  $$('.palette button').forEach((b) => { b.onclick = () => { P.idx = Number(b.dataset.j); renderQ(); }; });
  const prv = $('#prv'); if (prv) prv.onclick = () => { P.idx--; renderQ(); };
  const nxt = $('#nxt'); if (nxt) nxt.onclick = () => { P.idx++; renderQ(); };
  const fin = $('#fin'); if (fin) fin.onclick = () => submitPractice(false);
  const tb = $('#trBtn'); if (tb) tb.onclick = async () => {
    if (!(await confirmBox(`${T('Pakai 1 kesempatan untuk melihat arti soal ini?')} ${T('Sisa')} ${trLeft}/${tr.quota} ${T('untuk materi ini.')}`, T('Lihat arti')))) return;
    tb.disabled = true;
    try { const r = await rpc('lab_translate', { p_token: S.token, p_question: q.id }); P.data.tr = { quota: r.quota, used: r.used, revealed: r.revealed }; renderQ(); }
    catch (e) { tb.disabled = false; handleErr(e); }
  };
  const sk = $('#skipGate'); if (sk) sk.onclick = async () => { if (await confirmBox('Buka soal tanpa menyimak materinya? Sampaikan ke pengawas lab jika video/audio bermasalah.')) { P.unlocked[q.gi] = true; renderQ(); } };
}
async function submitPractice(auto) {
  const P = S.practice; if (!P || P.done || P.sending) return;
  const left = P.flat.filter((x) => !hasAns(P.ans[x.id])).length;
  if (!auto && left > 0 && !(await confirmBox(`Masih ada ${left} soal yang belum dijawab. Kumpulkan sekarang?`, 'Kumpulkan'))) return;
  P.sending = true; const b = $('#btnSubmit'); if (b) { b.disabled = true; b.textContent = 'Menilai…'; }
  stopSpeak();
  try {
    const r = await rpc('lab_submit', { p_token: S.token, p_attempt: P.data.attempt_id, p_answers: P.ans, p_duration: Math.round((Date.now() - P.t0) / 1000) });
    P.done = true; P.active = false; stopTimers(); document.onkeydown = null;
    if (P.kc) { r.lock = { n: P.kc.count(), auto: !!P.lockAuto }; kunciOff(); }
    S.me = null; loadMe(true).catch(() => {});
    showResult(r, P.data);
  } catch (e) { P.sending = false; if (b) { b.disabled = false; b.textContent = 'Kumpulkan'; } handleErr(e); }
}

/* ---------- IMLA' ROQMI: dengar → ketik → periksa per butir ---------- */
function imlaPractice(data) {
  const P = S.practice = { data, ans: {}, idx: 0, flat: data.groups[0].questions.map((q) => ({ ...q, gi: 0 })), t0: Date.now(), active: true, done: false, checked: {}, plays: {}, slow: false };
  const u = data.groups[0].unit; const lang = data.lang === 'en' ? 'en' : 'ar'; const nm = trackName('imla', lang);
  shell('imla', `<div class="crumb"><a href="#/imla/${lang}">${nm}</a> › ${esc(lvName(lang, data.level))} › Stage ${u.seq}</div>
    <div class="row between"><div><div class="row mb8"><span class="chip dark">${nm} · Stage ${u.seq}</span>${lvChip(lang, data.level)}</div>
      ${lang === 'ar' ? `<h1 class="mb0 ar" style="text-align:left;direction:rtl;display:inline-block">${esc(u.title)}</h1>` : `<h1 class="mb0">${esc(u.title)}</h1>`}${u.title_id ? `<div class="muted">${esc(u.title_id)}</div>` : ''}</div>
      <div class="row"><a class="btn ghost sm" href="#/panduan/${lang === 'ar' ? 'imla' : 'dict'}" target="_blank">📘 ${T('Panduan')}</a><button class="btn" id="btnSubmit">${T('Selesai & kumpulkan')}</button></div></div>
    <div class="imla mt16"><aside class="col" id="imSide"></aside><section class="col" id="imMain"></section></div>`);
  $('#btnSubmit').onclick = () => submitImla(false);
  renderImla();
  document.onkeydown = null;
}
function imlaSide() {
  const P = S.practice; const u = P.data.groups[0].unit; const tot = P.flat.length; const lang = P.data.lang === 'en' ? 'en' : 'ar';
  const done = Object.keys(P.checked).length; const pts = Object.values(P.checked).reduce((s, x) => s + Number(x.pts || 0), 0); const mx = P.flat.reduce((s, x) => s + Number(x.points || 1), 0);
  return `<div class="card"><h3>${T('Butir')}</h3><div class="imla-list">${P.flat.map((q, i) => { const c = P.checked[q.id]; return `<button class="${i === P.idx ? 'cur' : ''} ${c ? (c.ok ? 'ok' : 'chk') : hasAns(P.ans[q.id]) ? 'ans' : ''}" data-j="${i}">${i + 1}${c ? `<small>${Math.round((c.sim ?? (c.pts / c.max)) * 100)}%</small>` : ''}</button>`; }).join('')}</div>
      <div class="mt16 row between"><small>${T('Diperiksa')}</small><b>${done} / ${tot}</b></div><div class="bar mt8"><i style="width:${Math.round(done * 100 / tot)}%"></i></div>
      <div class="row between mt8"><small>${T('Poin sementara')}</small><b>${num(pts, 1)} / ${num(mx, 1)}</b></div></div>
    ${u.guide ? `<div class="card soft"><b>📌 ${T('Fokus stage ini')}</b><p style="margin:6px 0 0;font-size:14px">${mixT(u.guide)}</p></div>` : ''}
    ${vocabHTML(u, lang)}
    <details class="card soft"><summary><b>❓ ${T('Cara mengerjakan')}</b></summary><ol style="font-size:14px;padding-left:18px">
      <li>${T('Pakai headset. Tekan ▶ Dengarkan utuh untuk mendengar seluruh kalimat.')}</li><li>${T('Tekan tombol potongan untuk mendengar bagian demi bagian sambil menulis.')}</li>
      <li>${lang === 'ar' ? T('Ketik dengan huruf Arab. Harakat tidak wajib; hamzah, ta marbuthah, alif maqshurah, dan alif tanwin dinilai.') : T('Ketik dalam bahasa Inggris. Huruf besar dan tanda baca tidak dinilai; ejaan, apostrof (it’s / its), dan spasi dinilai.')}</li>
      <li>${T('Tekan Periksa. Jawaban pertama yang diperiksa adalah yang dinilai, lalu kamu bisa melihat koreksinya.')}</li></ol></details>`;
}
function renderImla() {
  const P = S.practice; if (!P) return;
  const q = P.flat[P.idx]; const n = P.flat.length; const c = P.checked[q.id]; const text = unveil(q.say); const lang = P.data.lang === 'en' ? 'en' : 'ar'; const isAr = lang === 'ar';
  const chunks = text.split('|').map((x) => x.trim()).filter(Boolean);
  const lim = Number(P.data.imla_plays || 0); const pl = P.plays[q.id] || (P.plays[q.id] = { all: 0, ch: {} });
  const left = (k) => (lim <= 0 || c) ? '∞' : Math.max(0, lim - (k == null ? pl.all : (pl.ch[k] || 0)));
  const hasVoice = voicesFor(lang).length > 0; const audio = q.audio || null; const chunkAudio = Array.isArray(q.audio_chunks) ? q.audio_chunks : [];
  const showKb = isAr && localStorage.getItem('lab_kb_show') !== '0';
  $('#imSide').innerHTML = imlaSide();
  $('#imMain').innerHTML = `<div class="card imla-card">
    <div class="row between"><b>${T('Butir')} ${P.idx + 1} <span class="muted">${T('dari')} ${n}</span></b><span class="chip gray">${num(q.points, q.points % 1 ? 1 : 0)} ${T('poin')}</span></div>
    ${q.objective ? `<div class="qobj">🎯 <b>${T('Tujuan')}:</b> ${mixT(q.objective)}</div>` : ''}
    ${q.hint ? `<div class="qobj">🔎 <b>${T('Perhatikan')}:</b> ${esc(q.hint)}</div>` : ''}
    <div class="imla-play">
      <button class="btn lg" id="pAll" ${left() === 0 ? 'disabled' : ''}>▶ ${T('Dengarkan utuh')} <small>(${T('sisa')} ${left()})</small></button>
      ${chunks.length > 1 ? `<div class="row chunks"><small class="muted">${T('Per potongan')}:</small>${chunks.map((_, k) => `<button class="btn ghost sm" data-ch="${k}" ${left(k) === 0 ? 'disabled' : ''}>${k + 1} <small>(${left(k)})</small></button>`).join('')}</div>` : ''}
      <div class="row"><small class="muted">${T('Kecepatan')}:</small><button class="spd ${P.slow ? '' : 'on'}" data-slow="0">${T('Normal')}</button><button class="spd ${P.slow ? 'on' : ''}" data-slow="1">${T('Pelan')}</button><button class="btn ghost sm" id="pStop">■</button></div>
      ${!hasVoice && !audio ? `<div class="chip warn" style="white-space:normal">${isAr ? T('Peramban ini belum punya suara bahasa Arab. Buka dengan Microsoft Edge, atau minta ustadz membacakan butir ini.') : T('Peramban ini belum punya suara bahasa Inggris. Coba Microsoft Edge atau Chrome, atau minta ustadz membacakan butir ini.')}</div>` : ''}
    </div>
    ${isAr ? `<textarea class="inp ar imla-in" id="imBox" data-ar dir="rtl" lang="ar" rows="3" spellcheck="false" autocomplete="off" ${c ? 'readonly' : ''} placeholder="اُكْتُبْ مَا تَسْمَعُ…">${esc(c ? c.a : (P.ans[q.id] || ''))}</textarea>`
      : `<textarea class="inp imla-in en" id="imBox" dir="ltr" lang="en" rows="3" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" ${c ? 'readonly' : ''} placeholder="Type what you hear…">${esc(c ? c.a : (P.ans[q.id] || ''))}</textarea>`}
    ${c || !isAr ? '' : kbBar(showKb)}
    <div id="imRes">${c ? imlaResult(c, lang) : ''}</div>
    <div class="row between mt16"><button class="btn ghost" id="prv" ${P.idx === 0 ? 'disabled' : ''}>← ${T('Sebelumnya')}</button>
      ${c ? '' : `<button class="btn ok" id="chk">✓ ${T('Periksa')}</button>`}
      ${P.idx < n - 1 ? `<button class="btn ${c ? '' : 'ghost'}" id="nxt">${T('Berikutnya')} →</button>` : `<button class="btn ${c ? 'ok' : 'ghost'}" id="fin">${T('Selesai & kumpulkan')}</button>`}</div></div>`;
  const rate = () => (P.slow ? 0.6 : Number(P.data.imla_rate || 0.85));
  const play = (t, k) => {
    if (left(k) === 0) return;
    if (k == null) pl.all++; else pl.ch[k] = (pl.ch[k] || 0) + 1;
    const viaBrowser = () => { if (!speak(t, { lang, rate: rate(), pause: 700 })) toast(isAr ? T('Suara bahasa Arab tidak tersedia di peramban ini.') : T('Suara bahasa Inggris tidak tersedia di peramban ini.'), 'bad'); };
    const file = k == null ? audio : (chunkAudio[k] || (chunks.length === 1 ? audio : null));
    if (file) playFiles([file], { rate: P.slow ? 0.75 : 1, onend: (ok, why) => { if (why) { toast(T('Audio tidak bisa diputar. Memakai suara peramban.'), 'bad'); viaBrowser(); } } });
    else viaBrowser();
    const box = $('#imBox'); const val = box ? box.value : null; renderImla(); if (val != null && !c) { const b2 = $('#imBox'); b2.value = val; b2.focus(); }
  };
  $('#pAll').onclick = () => play(text, null);
  $$('[data-ch]').forEach((b) => { b.onclick = () => play(chunks[Number(b.dataset.ch)], Number(b.dataset.ch)); });
  $$('[data-slow]').forEach((b) => { b.onclick = () => { P.slow = b.dataset.slow === '1'; $$('[data-slow]').forEach((x) => x.classList.toggle('on', x === b)); }; });
  $('#pStop').onclick = stopSpeak;
  const box = $('#imBox');
  if (!c) { box.addEventListener('input', () => { P.ans[q.id] = box.value; }); if (isAr) bindArabicInput($('#imMain'), () => { P.ans[q.id] = $('#imBox').value; renderImla(); }); box.focus(); }
  $$('.imla-list button').forEach((b) => { b.onclick = () => { P.idx = Number(b.dataset.j); renderImla(); }; });
  const prv = $('#prv'); if (prv) prv.onclick = () => { P.idx--; renderImla(); };
  const nxt = $('#nxt'); if (nxt) nxt.onclick = () => { P.idx++; renderImla(); };
  const fin = $('#fin'); if (fin) fin.onclick = () => submitImla(false);
  const chk = $('#chk'); if (chk) chk.onclick = async () => {
    const v = box.value.trim(); if (!v) return toast(T('Tulis dulu apa yang kamu dengar.'), 'bad');
    chk.disabled = true;
    try { const r = await rpc('lab_check_item', { p_token: S.token, p_attempt: P.data.attempt_id, p_question: q.id, p_answer: v }); P.checked[q.id] = r; P.ans[q.id] = r.a; if (r.ok) toast(T('Sempurna!'), 'ok'); renderImla(); }
    catch (e) { chk.disabled = false; handleErr(e); }
  };
}
function imlaResult(c, lang = 'ar') {
  const pct = Math.round((c.sim ?? 0) * 100); const L = lang === 'en' ? 'en' : 'ar'; const dir = L === 'ar' ? 'rtl' : 'ltr';
  return `<div class="imla-res ${c.ok ? 'ok' : ''}"><div class="row between"><b>${c.ok ? '✅' : '📝'} ${esc(c.fb || '')}</b><span class="chip ${c.ok ? 'ok' : pct >= 80 ? 'warn' : 'bad'}">${pct}% · ${num(c.pts, 1)}/${num(c.max, 1)} ${T('poin')}</span></div>
    <div class="dlabel">${T('Tulisanmu (merah = salah, kuning = kurang, coret = lebih)')}</div><div class="diff ${L}" dir="${dir}">${diffHTML(c.a, c.model, L)}</div>
    <div class="dlabel">${T('Seharusnya')}</div><div class="model ${L}" dir="${dir}">${esc(c.model || '')}</div>${c.note ? `<div class="expl">💡 ${mixT(c.note)}</div>` : ''}</div>`;
}
async function submitImla(auto) {
  const P = S.practice; if (!P || P.done || P.sending) return;
  const left = P.flat.filter((x) => !P.checked[x.id]).length;
  if (!auto && left > 0 && !(await confirmBox(`${left} ${T('butir belum diperiksa. Butir itu dinilai dari tulisan yang ada saat dikumpulkan. Kumpulkan sekarang?')}`, 'Kumpulkan'))) return;
  P.sending = true; stopSpeak();
  try {
    const r = await rpc('lab_submit', { p_token: S.token, p_attempt: P.data.attempt_id, p_answers: P.ans, p_duration: Math.round((Date.now() - P.t0) / 1000) });
    P.done = true; P.active = false; S.me = null; loadMe(true).catch(() => {});
    showResult(r, P.data);
  } catch (e) { P.sending = false; handleErr(e); }
}

/* ---------- hasil & pembahasan ---------- */
function reviewHTML(review, lang, units = {}) {
  const ar = lang === 'ar'; const keys = ar ? ['أ', 'ب', 'ج', 'د', 'هـ'] : ['A', 'B', 'C', 'D', 'E'];
  return review.map((q, i) => {
    const typed = q.qtype && q.qtype !== 'mcq'; const empty = typed ? !hasAns(q.answer) : q.chosen == null;
    const st = q.ok ? '<span class="chip ok">Benar</span>' : empty ? '<span class="chip warn">Tidak dijawab</span>' : Number(q.pts) > 0 ? `<span class="chip warn">${T('Sebagian')}</span>` : '<span class="chip bad">Salah</span>';
    const body = q.qtype === 'imla'
      ? `<div class="dlabel">${T('Tulisanmu')}</div><div class="diff ${ar ? 'ar' : 'en'}" dir="${ar ? 'rtl' : 'ltr'}">${diffHTML(q.answer, q.model_answer, lang)}</div><div class="dlabel">${T('Seharusnya')}</div><div class="model ${ar ? 'ar' : 'en'}" dir="${ar ? 'rtl' : 'ltr'}">${esc(q.model_answer || '')}</div>`
      : typed ? `<div class="dlabel">${T('Jawabanmu')}</div><div class="yours ${ar ? 'ar' : ''}" dir="${ar ? 'rtl' : 'ltr'}">${hasAns(q.answer) ? esc(q.answer) : '–'}</div>
          ${q.fb ? `<div class="fb">🗒️ ${esc(q.fb)}</div>` : ''}
          ${q.model_answer ? `<div class="dlabel">✨ ${T('Penyempurnaan (contoh jawaban yang baik)')}</div><div class="model ${ar ? 'ar' : ''}" dir="${ar ? 'rtl' : 'ltr'}">${esc(q.model_answer)}</div>` : ''}`
        : `<div class="opts">${(q.options || []).map((o, j) => `<div class="opt ${ar ? 'ar' : ''} ${j === q.correct ? 'right' : (j === q.chosen ? 'wrong' : '')}" style="cursor:default"><span class="k">${keys[j]}</span><span>${esc(o)}</span></div>`).join('')}</div>`;
    return `<div class="review-item ${q.ok ? 'ok' : 'no'}"><div class="row between"><b>Soal ${i + 1} ${st}</b><small class="muted">${units[q.unit_id] ? esc(units[q.unit_id]) + ' · ' : ''}${esc(skillName(q.skill, lang))} · ${esc(qtypeName(q.qtype || 'mcq', lang))} · ${num(q.pts, 1)}/${num(q.max, 1)} ${T('poin')}</small></div>
      ${q.qtype === 'imla' ? '' : `<div class="qprompt ${ar ? 'ar' : ''}" style="font-size:${ar ? 21 : 16}px;margin:8px 0 12px">${fmtQ(q.prompt)}</div>`}
      ${q.objective ? `<small class="muted">🎯 ${mixT(q.objective)}</small>` : ''}
      ${body}
      ${q.tchr ? `<div class="tchr">📝 <b>${T('Catatan ustadz/ustadzah')}:</b> ${esc(q.tchr)}</div>` : ''}
      ${q.explanation ? `<div class="expl">💡 ${mixT(q.explanation)}</div>` : ''}</div>`;
  }).join('');
}
function showResult(r, data) {
  const lang = r.lang; const pct = Math.max(0, Math.min(100, Number(r.score) || 0)); const imla = r.track === 'imla';
  const C = 2 * Math.PI * 62;
  const units = {}; (data?.groups || []).forEach((g) => { units[g.unit.id] = `Stage ${g.unit.seq}`; });
  const u0 = data?.groups?.[0]?.unit; const prep = r.track === 'prep'; const lvI = LV_INTL[r.level];
  shell(imla ? 'imla' : prep ? 'prep' : 'learn', `<section class="hero">${WAVE}<div class="result-hero" style="position:relative">
      <div class="ring"><svg width="150" height="150"><circle cx="75" cy="75" r="62" stroke="rgba(255,255,255,.2)" stroke-width="12" fill="none"/><circle cx="75" cy="75" r="62" stroke="#fff" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct / 100)}"/></svg><div class="v"><div><b>${num(r.score)}</b><small>nilai</small></div></div></div>
      <div><div class="row mb8"><span class="chip white" style="background:rgba(255,255,255,.16);color:#fff">${imla ? trackName('imla', lang) : prep ? `${trackName('prep', lang)} · ${r.kind === 'sim' ? 'Simulasi' : esc(SECTION[u0?.section]?.id || '')}` : KIND[r.kind]}</span>${r.kind === 'sim' && r.scaled ? cefrChip(r.scaled.cefr) : r.passed ? '<span class="chip ok">Lulus KKM ✓</span>' : `<span class="chip warn">Belum mencapai ${r.pass_score}</span>`}</div>
        <h1 class="mb0">${r.score >= 90 ? 'Mumtaz! Luar biasa!' : r.score >= 75 ? 'Jayyid jiddan! Bagus sekali!' : r.score >= 60 ? 'Jayyid, terus berlatih!' : 'Jangan menyerah, coba lagi!'}</h1>
        <div class="mt8">${starsHTML(r.stars, true)}</div>
        <div class="row mt8" style="gap:26px"><div class="stat"><b>${num(r.points, 1)}/${num(r.max_points, 1)}</b><span>${T('Poin')}</span></div><div class="stat"><b>${r.correct}/${r.total}</b><span>${T('Tepat penuh')}</span></div><div class="stat"><b>+${num(r.xp)}</b><span>XP didapat</span></div><div class="stat"><b>${num(r.streak)}🔥</b><span>Pekan beruntun</span></div></div>
      </div></div></section>
    ${r.kind === 'sim' ? simResultHTML(r.scaled, lang) : ''}
    ${r.kind === 'sim' && kunciNote(r.lock) ? `<div class="card soft mt16 kc-note">🔒 <b>Catatan pengawasan:</b> ${esc(kunciNote(r.lock))}. Catatan ini terlihat oleh ustadz/ustadzah.</div>` : ''}
    ${r.kind === 'exam' && r.passed && lvI ? `<div class="levelup mt16"><div class="ic">🌍</div><div><b>${T('Ujian level lulus')} · ${T('setara')} CEFR ${esc(lvI.cefr)}</b><br><small>${esc(CEFR[lvI.base].can)} · ${lang === 'en' ? 'TOEFL ITP' : 'TOAFL'} (${T('prediksi')}) ${esc(lang === 'en' ? lvI.itp : lvI.toafl)}</small></div></div>` : ''}
    ${(r.unlocked_new || []).length ? `<div class="levelup mt16"><div class="ic">🔓</div><div><b>${T('Stage baru terbuka!')}</b><br>${r.unlocked_new.map((x) => `${esc(lvName(lang, x.level))} · Stage ${x.seq}: <span class="${lang === 'ar' ? 'ar-inline' : ''}">${esc(x.title)}</span>`).join('<br>')}</div></div>` : ''}
    ${!r.passed && r.kind === 'unit' && !prep ? `<div class="card soft mt16">${T('Stage dianggap lulus bila nilainya')} ≥ ${r.pass_score}. ${T('Ulangi stage ini untuk membuka stage berikutnya.')}</div>` : ''}
    ${r.needs_review ? `<div class="card soft mt16">📝 ${T('Jawaban esaimu sudah dinilai otomatis dan akan dikoreksi ustadz/ustadzah. Nilai bisa berubah setelah dikoreksi.')}</div>` : ''}
    ${newBadgesHTML(r.badges)}
    <div class="row mt16">${data?.kind === 'unit' ? `<a class="btn" href="#/unit/${u0.id}" id="again">${T('Ulangi stage ini')}</a><button class="btn soft" id="nextU">${T('Stage berikutnya')} →</button>` : `<a class="btn" href="javascript:void(0)" id="again2">Coba lagi</a>`}<a class="btn ghost" href="${mapHref(r.track, lang)}">Kembali ke peta</a></div>
    ${r.transcript ? `<div class="card mt16"><div class="card-h"><h3>📄 ${T('Teks simakan')}</h3><button class="btn ghost sm" id="sayAgain">🔊 ${T('Dengar lagi')}</button></div><div class="transcript ${lang === 'ar' ? 'ar' : ''}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">${esc(r.transcript).replace(/\n/g, '<br>')}</div></div>` : ''}
    ${u0?.passage && data?.kind === 'unit' ? passageCardHTML(u0.passage, lang) : ''}
    <h2 class="mt24">Pembahasan</h2><div class="col">${reviewHTML(r.review || [], lang, units)}</div>`);
  if (r.stars === 3 || (r.unlocked_new || []).length || (r.badges || []).length) confetti();
  const sa = $('#sayAgain'); if (sa) sa.onclick = () => replayText(u0, r.transcript, lang);
  const ag = $('#again'); if (ag) ag.onclick = (e) => { e.preventDefault(); render(); };
  const ag2 = $('#again2'); if (ag2) ag2.onclick = () => render();
  const nx = $('#nextU');
  if (nx) nx.onclick = async () => {
    try {
      const map = await rpc('lab_course_map', { p_token: S.token, p_lang: lang, p_track: r.track });
      const all = map.levels.flatMap((l) => l.units); const i = all.findIndex((x) => x.id === u0.id);
      const nu = all.slice(i + 1).find((x) => x.open) || all.find((x) => x.open && !x.passed);
      if (nu) go(`/unit/${nu.id}`); else go(mapHref(r.track, lang).slice(1));
    } catch (e) { handleErr(e); }
  };
}

const passageCardHTML = (t, lang) => `<div class="card mt16"><div class="card-h"><h3>📖 ${T('Teks bacaan')}</h3></div><div class="ptext ${lang === 'ar' ? 'ar' : ''}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">${esc(t).split(/\n\s*\n/).map((x) => `<p>${x.replace(/\n/g, '<br>')}</p>`).join('')}</div></div>`;

/* ---------- RIWAYAT ---------- */
const trackLabel = (r) => r.track === 'prep' ? `${trackName('prep', r.lang)}${r.kind === 'sim' ? ' · Simulasi' : r.kind === 'bench' ? ' · Ujian patokan' : r.section ? ' · ' + (SECTION[r.section]?.id || '') : ''}` : r.track === 'imla' ? trackName('imla', r.lang) : `${LANG[r.lang].skill} ${r.lang === 'ar' ? 'Arab' : 'Inggris'}`;
const levelChipOf = (r) => (r.kind === 'bench' ? '<span class="chip dark">🎓 Patokan</span>' : r.track === 'prep' ? `<span class="chip">Jenjang ${esc(BANDS[r.level]?.name || r.level)}</span>` : lvChip(r.lang, r.level));
route(/^\/history$/, async () => {
  if (!needStudent()) return;
  shell('history', spinner());
  const [, rows] = await Promise.all([loadMe(), rpc('lab_history', { p_token: S.token, p_limit: 300 })]);
  shell('history', '');
  let f = 'all';
  const draw = () => {
    const list = rows.filter((r) => f === 'all' || (f === 'prep' ? r.track === 'prep' : f === 'imla' ? r.track === 'imla' && r.lang === 'ar' : f === 'dict' ? r.track === 'imla' && r.lang === 'en' : r.track === 'istima' && r.lang === f));
    const avg = list.length ? list.reduce((s, r) => s + Number(r.score), 0) / list.length : null;
    $('#hist').innerHTML = `<div class="grid g4 mb16"><div class="kpi"><div class="lbl">Total pengerjaan</div><div class="val">${list.length}</div></div><div class="kpi"><div class="lbl">Rata-rata nilai</div><div class="val">${num(avg, 1)}</div></div><div class="kpi"><div class="lbl">Nilai tertinggi</div><div class="val">${num(Math.max(0, ...list.map((r) => Number(r.score))))}</div></div><div class="kpi"><div class="lbl">XP dari latihan</div><div class="val">${num(list.reduce((s, r) => s + (r.xp_earned || 0), 0))}</div></div></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Waktu</th><th>Jalur</th><th>Level</th><th>Materi</th><th class="num">Poin</th><th class="num">Nilai</th><th>Bintang</th><th class="num">Durasi</th></tr></thead><tbody>
      ${list.length ? list.map((r) => `<tr class="click" data-id="${r.id}"><td>${fmtDT(r.submitted_at)}</td><td>${esc(trackLabel(r))}</td><td>${levelChipOf(r)}</td><td class="${r.lang === 'ar' && r.kind === 'unit' ? 'ar-inline' : ''}">${(r.kind === 'sim' || r.kind === 'bench') && r.extra ? `${r.kind === 'bench' ? 'Ujian patokan · ' : ''}Skor <b>${num(r.extra.total)}</b> ${cefrChip(r.extra.cefr)}` : esc(r.kind === 'unit' ? `${r.track === 'prep' ? '' : `Stage ${r.seq} · `}${r.title}` : KIND[r.kind])}${r.needs_review ? ' <span class="chip warn">📝</span>' : ''}</td><td class="num">${num(r.points, 1)}/${num(r.max_points, 1)}</td><td class="num"><b>${num(r.score)}</b></td><td>${starsHTML(r.stars)}</td><td class="num">${fmtDur(r.duration_sec)}</td></tr>`).join('') : '<tr><td colspan="8" class="empty">Belum ada riwayat.</td></tr>'}
      </tbody></table></div>`;
    $$('tr.click').forEach((tr) => { tr.onclick = () => go(list.find((r) => r.id === tr.dataset.id)?.kind === 'bench' ? `/bench/report/${tr.dataset.id}` : `/review/${tr.dataset.id}`); });
  };
  $('.page').innerHTML = `<div class="row between mb16"><div><h1 class="mb0">Riwayat & nilai</h1><p class="muted mb0">${T("Semua latihan istima', imla', dan ujian yang pernah kamu kerjakan.")}</p></div><div class="lang-tabs"><button data-f="all" class="on">Semua</button><button data-f="ar">Istima' Arab</button><button data-f="en">Listening Inggris</button><button data-f="imla">Imla' Arab</button><button data-f="dict">Dictation</button><button data-f="prep">TOAFL · TOEFL</button></div></div><div id="hist"></div>`;
  $$('[data-f]').forEach((b) => { b.onclick = () => { f = b.dataset.f; $$('[data-f]').forEach((x) => x.classList.toggle('on', x === b)); draw(); }; });
  draw();
});
route(/^\/review\/([0-9a-f-]+)$/, async (id) => {
  if (!needStudent()) return;
  shell('history', spinner());
  const [, r] = await Promise.all([loadMe(), rpc('lab_attempt_review', { p_token: S.token, p_attempt: id })]);
  if (r.kind === 'bench') { history.replaceState(null, '', `#/bench/report/${id}`); return render(); }
  shell('history', `<div class="crumb"><a href="#/history">Riwayat</a> › Pembahasan</div>
    <div class="card"><div class="row between"><div><div class="row mb8"><span class="chip dark">${r.track === 'imla' || r.track === 'prep' ? esc(trackLabel({ ...r, section: r.unit?.section })) : KIND[r.kind]}</span>${levelChipOf(r)}<span class="chip gray">${LANG[r.lang].name}</span></div><h2 class="mb0 ${r.lang === 'ar' && r.unit ? 'ar-inline' : ''}">${esc(r.unit ? `${r.track === 'prep' ? '' : `Stage ${r.unit.seq}: `}${r.unit.title}` : r.kind === 'sim' ? `Simulasi ${trackName('prep', r.lang)} · Jenjang ${BANDS[r.level]?.name || r.level}` : `${T('Ujian')} ${lvName(r.lang, r.level)}`)}</h2><small>${fmtDT(r.submitted_at)}${r.reviewed_at ? ` · ${T('dikoreksi')} ${fmtDT(r.reviewed_at)}` : r.needs_review ? ` · ${T('menunggu koreksi ustadz')}` : ''}</small></div>
      <div class="row" style="gap:24px"><div class="stat"><b>${num(r.score)}</b><span>Nilai</span></div><div class="stat"><b>${num(r.points, 1)}/${num(r.max_points, 1)}</b><span>${T('Poin')}</span></div><div>${starsHTML(r.stars)}</div></div></div>
      ${r.unit ? `<div class="mt16"><a class="btn" href="#/unit/${r.unit.id}">${T('Kerjakan lagi')}</a></div>` : ''}</div>
    ${r.kind === 'sim' ? simResultHTML(r.extra, r.lang) : ''}
    ${r.kind === 'sim' && kunciNote(r.lock) ? `<div class="card soft mt16 kc-note">🔒 <b>Catatan pengawasan:</b> ${esc(kunciNote(r.lock))}.</div>` : ''}
    ${r.transcript ? `<div class="card mt16"><div class="card-h"><h3>📄 ${T('Teks simakan')}</h3><button class="btn ghost sm" id="sayAgain">🔊 ${T('Dengar lagi')}</button></div><div class="transcript ${r.lang === 'ar' ? 'ar' : ''}" dir="${r.lang === 'ar' ? 'rtl' : 'ltr'}">${esc(r.transcript).replace(/\n/g, '<br>')}</div></div>` : ''}
    ${r.unit?.passage ? passageCardHTML(r.unit.passage, r.lang) : ''}
    <h2 class="mt24">Pembahasan</h2><div class="col">${reviewHTML(r.review || [], r.lang)}</div>`);
  const sa = $('#sayAgain'); if (sa) sa.onclick = () => replayText(r.unit, r.transcript, r.lang);
});

/* ---------- PERINGKAT ---------- */
route(/^\/rank$/, async () => {
  if (!needStudent()) return;
  await loadMe();
  let scope = 'kelas', period = 'week';
  shell('rank', `<div class="row between mb16"><div><h1 class="mb0">Papan peringkat</h1><p class="muted mb0">Berdasarkan XP dari latihan, kuis, dan ujian.</p></div>
    <div class="row"><div class="lang-tabs"><button data-s="kelas" class="on">${S.me.kind === 'santri' ? `${T('Kelas')} ${S.me.kelas}` : S.me.kind === 'guru' ? T('Sesama guru') : T('Peserta umum')}</button>${S.me.kind === 'santri' ? `<button data-s="all">${T('Semua kelas')}</button>` : ''}</div><div class="lang-tabs"><button data-p="week" class="on">7 hari terakhir</button><button data-p="all">Sepanjang waktu</button></div></div></div><div id="lb">${spinner()}</div>`);
  const draw = async () => {
    $('#lb').innerHTML = spinner();
    try {
      const d = await rpc('lab_leaderboard', { p_token: S.token, p_scope: scope, p_period: period });
      $('#lb').innerHTML = `${d.me ? `<div class="card soft mb16"><b>Posisimu: #${d.me.rank}</b> · ${num(d.me.points)} XP</div>` : ''}<div class="card pad0">${d.rows.length ? d.rows.map((r) => `<div class="lb-row ${r.me ? 'me' : ''}"><div class="lb-rank ${r.rank <= 3 ? 'r' + r.rank : ''}">${r.rank}</div>${avatarHTML({ av: r.av, th: r.th }, r.name)}<div><b>${esc(r.name)}</b>${r.me ? ' <span class="chip">Kamu</span>' : ''}<br><small>${d.kind === 'santri' ? `${T('Kelas')} ${esc(r.grp || r.kelas || '')}` : d.kind === 'guru' ? `${T('Guru tahun')} ${esc(r.grp || '')}` : ''}${r.origin ? ' · ' + esc(r.origin) : ''}</small></div><div class="lb-pts">${num(r.points)} XP</div></div>`).join('') : '<div class="empty">Belum ada data.</div>'}</div>`;
    } catch (e) { handleErr(e); }
  };
  $$('[data-s]').forEach((b) => { b.onclick = () => { scope = b.dataset.s; $$('[data-s]').forEach((x) => x.classList.toggle('on', x === b)); draw(); }; });
  $$('[data-p]').forEach((b) => { b.onclick = () => { period = b.dataset.p; $$('[data-p]').forEach((x) => x.classList.toggle('on', x === b)); draw(); }; });
  draw();
});

/* ---------- PROFIL: peta skill · lencana · sertifikat · statistik (fitur.js) ---------- */
route(/^\/profile$/, () => renderProfilePage('map'));

/* ---------- PANDUAN (cara menjawab, buka-kunci, keyboard Arab, Imla') ---------- */
route(/^\/panduan(?:\/(istima|imla|dict|keyboard))?$/, async (tab = 'istima') => {
  if (!needStudent()) return;
  tab = tab || 'istima';
  await loadMe();
  const ex = (t, ar, how, eg) => `<div class="howq"><div class="row"><span class="chip">${t}</span><span class="ar-inline muted">${ar}</span></div><p>${how}</p>${eg ? `<div class="eg">${eg}</div>` : ''}</div>`;
  const ISTIMA = `<div class="card"><h2>🎧 ${T("Langkah mengerjakan stage Istima'")}</h2><ol class="steps">
      <li><b>${T('Baca mufradat, ungkapan, dan asalib')}</b> ${T('di bawah pemutar sebelum menyimak.')}</li>
      <li><b>${T('Pakai headset, lalu putar video/audio.')}</b> ${gateSec() > 0 ? `${T('Soal terbuka setelah kamu menyimak')} ${fmtDur(gateSec())}; ${T('tombol “Langsung ke soal” muncul di bawah pemutar. Boleh terus mendengarkan, mengulang, dan memperlambat (0,75×).')}` : T('Soal baru terbuka setelah materi diputar. Boleh diulang dan diperlambat (0,75×).')}</li>
      <li><b>${T('Baca tujuan & petunjuk di setiap soal.')}</b> ${T('Tekan 💡 Petunjuk cara menjawab bila ragu.')}</li>
      <li><b>${T('Kerjakan semua jenis soal')}</b> ${T('(pilihan ganda, isian, tarkib, kalimat serupa, esai), lalu tekan Kumpulkan.')}</li>
      <li><b>${T('Pelajari pembahasan.')}</b> ${T('Bandingkan jawabanmu dengan penyempurnaan (contoh jawaban yang baik).')}</li></ol></div>
    <div class="card mt16"><h2>📝 ${T('Jenis soal & cara menjawab')}</h2>
      ${ex('Pilihan ganda', 'الِاخْتِيَارُ مِنْ مُتَعَدِّدٍ', T('Klik satu jawaban atau tekan angka 1–4. Aspek yang diuji: gagasan utama, detail, kosakata, makna tersirat, angka & waktu.'))}
      ${ex('Isian singkat', 'أَكْمِلْ', T('Ketik 1–4 kata yang kamu dengar. Ejaan dinilai, harakat tidak wajib.'), '<span class="ar-inline">أَنَا مِنْ ………… ← سُورَابَايَا</span>')}
      ${ex('Susun tarkib', 'رَكِّبْ', T('Gabungkan kata yang diminta menjadi tarkib (idhafi, washfi/na’at-man’ut, jar-majrur) atau kalimat pendek yang benar.'), '<span class="ar-inline">كِتَاب + الطَّالِب ← كِتَابُ الطَّالِبِ</span>')}
      ${ex('Buat kalimat serupa', 'حَاكِ الْجُمْلَةَ', T('Tulis kalimat BARU dengan pola yang sama. Ganti pelaku, tempat, atau bendanya. Menyalin contoh mendapat nilai 0.'), '<span class="ar-inline">ذَهَبَ أَحْمَدُ إِلَى الْمَسْجِدِ ← ذَهَبَتْ فَاطِمَةُ إِلَى السُّوقِ</span>')}
      ${ex('Jawaban esai', 'أَجِبْ', T('Jawab 1–3 kalimat lengkap memakai kata kunci dari simakan. Nilai otomatis dihitung dari gagasan pokok, lalu bisa dikoreksi ustadz/ustadzah.'))}</div>
    <div class="card mt16"><h2>⭐ ${T('Penilaian')}</h2><ul class="steps">
      <li>${T('Setiap soal punya poin. Nilai = poin yang didapat ÷ poin maksimal × 100.')}</li>
      <li>${T('Stage lulus bila nilainya')} ≥ ${S.info?.pass_score ?? 75} (KKM). ${T('Bintang: ★ ≥ 60, ★★ ≥ 75, ★★★ ≥ 90.')}</li>
      <li>${T('Jawaban ketik yang hampir benar (salah ejaan sedikit) mendapat setengah poin.')}</li>
      <li>${T('Kesempatan melihat arti soal')}: ${S.info?.translate_quota ?? 4} ${T('kali per stage.')}</li></ul></div>
    ${rulesHTML().replace('<details', '<details open')}`;
  const IMLA = `<div class="card"><h2>✍️ ${T("Apa itu Imla' Roqmi?")}</h2><p>${T("Imla' Roqmi adalah latihan dikte digital: kamu mendengar kata atau kalimat bahasa Arab, lalu menuliskannya dengan keyboard. Latihan ini menyambungkan istima' (menyimak) dengan kitabah (menulis) dan melatih mengetik huruf Arab dengan benar.")}</p>
      <ol class="steps"><li><b>▶ ${T('Dengarkan utuh')}</b> — ${T('dengar seluruh kalimat dulu tanpa menulis.')}</li><li><b>${T('Per potongan')}</b> — ${T('dengar bagian demi bagian sambil menulis.')}</li>
      <li><b>${T('Dengarkan utuh lagi')}</b> — ${T('periksa tulisanmu.')}</li><li><b>✓ ${T('Periksa')}</b> — ${T('jawaban pertama yang diperiksa dikunci dan dinilai. Huruf yang salah ditandai merah, yang kurang kuning, yang lebih dicoret.')}</li></ol>
      <p class="muted">${T('Jatah putar per butir')}: ${S.info?.imla_plays || '∞'}× ${T('utuh dan')} ${S.info?.imla_plays || '∞'}× ${T('per potongan. Setelah diperiksa, boleh diputar sepuasnya.')}</p></div>
    <div class="card mt16"><h2>📏 ${T('Yang dinilai')}</h2><ul class="steps">
      <li>${T('Harakat tidak wajib ditulis. Tanda baca tidak dinilai.')}</li>
      <li>${T('Yang dinilai: bentuk hamzah (أ إ ؤ ئ ء), ta marbuthah (ة) dan ha (ه), alif maqshurah (ى) dan ya (ي), alif tanwin (ـًا), alif lam, dan spasi antarkata.')}</li>
      <li>${T('Nilai butir = kemiripan tulisanmu dengan teks asli (per huruf).')}</li></ul></div>
    <div class="card mt16"><h2>🪜 ${T('Urutan materi')}</h2><ul class="steps">
      <li><b>Mubtadi' 1</b> — ${T('huruf yang mirip bunyinya, mad (panjang), alif lam qamariyah & syamsiyah, kata-kata pendek.')}</li>
      <li><b>Mubtadi' 2</b> — ${T('ta marbuthah, tanwin, hamzah di awal kata, kalimat pendek tentang kelas, keluarga, dan pondok.')}</li>
      <li><b>Mutawassith 1–2</b> — ${T('hamzah di tengah & akhir kata, alif maqshurah, alif fariqah, huruf yang ditulis tapi tidak dibaca, kalimat sedang.')}</li>
      <li><b>Mutaqaddim 1–2</b> — ${T('paragraf pendek, mahfuzhat & hikmah, kalimat berita.')}</li></ul></div>`;
  const DICT = `<div class="card"><h2>⌨️ ${T('Apa itu Digital Dictation?')}</h2><p>${T('Digital Dictation adalah Imla\' versi bahasa Inggris: kamu mendengar kata atau kalimat bahasa Inggris, lalu mengetiknya dengan ejaan yang benar. Latihan ini menyambungkan listening dengan writing.')}</p>
      <ol class="steps"><li><b>▶ ${T('Dengarkan utuh')}</b> — ${T('dengar seluruh kalimat dulu tanpa menulis.')}</li><li><b>${T('Per potongan')}</b> — ${T('dengar bagian demi bagian sambil menulis.')}</li>
      <li><b>${T('Dengarkan utuh lagi')}</b> — ${T('periksa tulisanmu.')}</li><li><b>✓ ${T('Periksa')}</b> — ${T('jawaban pertama yang diperiksa dikunci dan dinilai. Huruf yang salah ditandai merah, yang kurang kuning, yang lebih dicoret.')}</li></ol>
      <p class="muted">${T('Jatah putar per butir')}: ${S.info?.imla_plays || '∞'}× ${T('utuh dan')} ${S.info?.imla_plays || '∞'}× ${T('per potongan. Setelah diperiksa, boleh diputar sepuasnya.')}</p></div>
    <div class="card mt16"><h2>📏 ${T('Yang dinilai')}</h2><ul class="steps">
      <li>${T('Huruf besar dan tanda baca (titik, koma, tanda tanya) tidak dinilai.')}</li>
      <li>${T('Yang dinilai: ejaan setiap kata, apostrof (it’s / its, they’re / their), dan spasi antarkata.')}</li>
      <li>${T('Tulis bilangan dengan huruf (twelve, bukan 12). Ejaan Inggris-Britania yang umum juga diterima (neighbour, centre).')}</li>
      <li>${T('Nilai butir = kemiripan tulisanmu dengan teks asli (per huruf).')}</li></ul></div>
    <div class="card mt16"><h2>🪜 ${T('Urutan materi')}</h2><ul class="steps">
      <li><b>Mubtadi' 1</b> — ${T('vokal pendek, bunyi f/p dan v/b, huruf e bisu, nama hari & bulan, bilangan.')}</li>
      <li><b>Mubtadi' 2</b> — ${T('kalimat pendek di kelas, jamak -s/-es, keluarga, kegiatan harian, pertanyaan.')}</li>
      <li><b>Mutawassith 1–2</b> — ${T('kata sebunyi (there/their/they’re, to/too/two), akhiran -ed dan -ing, huruf bisu, ie/ei, kata yang sering salah eja.')}</li>
      <li><b>Mutaqaddim 1–2</b> — ${T('peribahasa, mahfuzhat dalam bahasa Inggris, paragraf berita, kata hikmah, surat.')}</li></ul></div>`;
  const KEYS = `<div class="card"><h2>⌨️ ${T('Mengetik huruf Arab')}</h2><ul class="steps">
      <li>${T('Centang "Ketik huruf Arab otomatis": tombol keyboard langsung menjadi huruf Arab sesuai stiker keyboard lab (tata letak Arabic 101). Tidak perlu Alt+Shift.')}</li>
      <li>${T('Tekan Shift untuk harakat: Shift+Q = fathah, Shift+E = dhammah, Shift+A = kasrah, Shift+X = sukun, Shift+` = syaddah, Shift+W/R/S = tanwin.')}</li>
      <li>${T('Hamzah: H = ا, Shift+H = أ, Shift+Y = إ, Shift+N = آ, X = ء, Z = ئ, C = ؤ. Lam-alif: B = لا.')}</li>
      <li>${T('M = ة (ta marbuthah), N = ى (alif maqshurah), D = ي. Shift+K = koma Arab (،), Shift+/ = tanda tanya (؟).')}</li>
      <li>${oskLocked() ? T('Keyboard layar hanya menunjukkan letak huruf; ketik dengan keyboard komputer.') : T('Tidak ada keyboard fisik? Klik tombol di keyboard layar.')}</li></ul>
      ${arTipsHTML()}
      <p class="muted">${T('Coba ketik di sini:')}</p><textarea class="inp ar" id="kbTry" data-ar dir="rtl" rows="2" placeholder="بِسْمِ اللهِ"></textarea>${kbdHTML(false)}
      <div class="card soft mt16"><h3>📌 ${T('Aturan penulisan yang sering salah')}</h3><ul class="steps">${AR_RULES.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`;
  shell('guide', `<div class="row between mb16"><div><h1 class="mb0">📘 ${T('Panduan')}</h1><p class="muted mb0">${T("Cara mengerjakan Istima', Imla' Roqmi, Digital Dictation, dan mengetik huruf Arab.")}</p></div>
    <div class="lang-tabs"><button data-g="istima" class="${tab === 'istima' ? 'on' : ''}">Istima'</button><button data-g="imla" class="${tab === 'imla' ? 'on' : ''}">Imla' Roqmi</button><button data-g="dict" class="${tab === 'dict' ? 'on' : ''}">Dictation</button><button data-g="keyboard" class="${tab === 'keyboard' ? 'on' : ''}">Keyboard Arab</button></div></div>
    <div id="gbody">${tab === 'imla' ? IMLA : tab === 'dict' ? DICT : tab === 'keyboard' ? KEYS : ISTIMA}</div>`);
  $$('[data-g]').forEach((b) => { b.onclick = () => go(`/panduan/${b.dataset.g}`); });
  if (tab === 'keyboard') bindArabicInput($('#gbody'));
});

/* ---------- start ---------- */
(async function boot() {
  if (!CFG || CFG.SB_URL.includes('YOUR-PROJECT')) {
    app.innerHTML = '<div class="card" style="max-width:560px;margin:60px auto"><h2>Konfigurasi belum diisi</h2><p class="muted">Isi SB_URL dan SB_KEY di config.js dengan URL proyek Supabase dan anon key.</p></div>';
    return;
  }
  try { S.info = await rpc('lab_public_info'); } catch (e) { S.info = null; }
  document.title = `${S.info?.app_name || 'Language Laboratory'} · Lab. Bahasa · مختبر اللغة`;
  if (!location.hash) location.hash = S.token ? '#/' : '#/login';
  else render();
})();
