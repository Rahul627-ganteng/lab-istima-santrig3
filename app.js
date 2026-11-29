/* Mukhtabar Istima' — Listening Lab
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
const whoLabel = (m) => !m ? '' : m.kind === 'guru' ? `${T('Guru tahun')} ${m.thn || '–'}` : m.kind === 'umum' ? T('Peserta umum') : kelasLabel(m.kelas, m.rombel);
const shortWho = (m) => !m ? '' : m.kind === 'guru' ? `${T('Guru')} ${m.thn || ''}` : m.kind === 'umum' ? T('Umum') : `${T('Kls')} ${m.rombel || m.kelas}`;
const idLabel = (m) => !m ? '' : m.kind === 'umum' ? '@' + (m.username || '') : m.kind === 'guru' ? (m.bagian || '') : [m.stambuk, m.stambuk2].filter(Boolean).join(' · ');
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

const LV = {
  ar: { 1: { name: 'Basith', ar: 'بسيط', en: 'Easy' }, 2: { name: 'Mutawassith', ar: 'متوسط', en: 'Medium' }, 3: { name: 'Murakkab', ar: 'مركب', en: 'Hard' } },
  en: { 1: { name: 'Easy', ar: 'بسيط', en: 'Basith' }, 2: { name: 'Medium', ar: 'متوسط', en: 'Mutawassith' }, 3: { name: 'Hard', ar: 'مركب', en: 'Murakkab' } }
};
const LANG = { ar: { name: 'Bahasa Arab', skill: "Istima'", flag: 'ع' }, en: { name: 'Bahasa Inggris', skill: 'Listening', flag: 'En' } };
const lvName = (lang, l) => LV[lang]?.[l]?.name || `Level ${l}`;
const lvChip = (lang, l) => `<span class="chip lvl-${l}">${esc(lvName(lang, l))}</span>`;
const KIND = { unit: 'Latihan unit', quiz: 'Kuis gabungan', exam: 'Ujian kenaikan' };
const SKILL = { gist: 'Gagasan utama', detail: 'Detail', vocab: 'Kosakata', inference: 'Makna tersirat', number: 'Angka & waktu' };
const BADGES = [
  { code: 'first_step', ic: '🎧', name: 'Langkah Pertama', desc: 'Menyelesaikan latihan pertama' },
  { code: 'perfect', ic: '💯', name: 'Sempurna', desc: 'Meraih nilai 100' },
  { code: 'stars_5', ic: '⭐', name: 'Bintang Lima', desc: '5 unit dengan 3 bintang' },
  { code: 'units_10', ic: '📚', name: 'Rajin Menyimak', desc: 'Menyelesaikan 10 unit' },
  { code: 'units_30', ic: '🏅', name: 'Pendengar Tekun', desc: 'Menyelesaikan 30 unit' },
  { code: 'bilingual', ic: '🌐', name: 'Dwibahasa', desc: 'Berlatih Arab dan Inggris' },
  { code: 'streak_4', ic: '🔥', name: 'Istiqamah', desc: 'Berlatih 4 pekan berturut-turut' },
  { code: 'quiz_ace', ic: '🎯', name: 'Jago Kuis', desc: 'Kuis gabungan ≥ 90' },
  { code: 'level_up', ic: '🚀', name: 'Naik Tingkat', desc: 'Lulus ujian kenaikan level' },
  { code: 'master_ar', ic: '👑', name: "Ahli Istima'", desc: 'Lulus ujian Murakkab Arab' },
  { code: 'master_en', ic: '🏆', name: 'Listening Master', desc: 'Lulus ujian Hard Inggris' }
];
const starsHTML = (n, big) => `<span class="${big ? 'bigstars' : 'stars'}">${[1, 2, 3].map((i) => `<span class="${i <= (n || 0) ? 'on' : ''}">★</span>`).join('')}</span>`;
const LOGO = `<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="lgM" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2F74F0"/><stop offset="1" stop-color="#0B2A5B"/></linearGradient></defs><rect width="40" height="40" rx="12" fill="url(#lgM)"/><g fill="#fff"><rect x="9" y="17" width="3" height="6" rx="1.5"/><rect x="14" y="12" width="3" height="16" rx="1.5"/><rect x="19" y="8" width="3" height="24" rx="1.5"/><rect x="24" y="13" width="3" height="14" rx="1.5"/><rect x="29" y="16" width="3" height="8" rx="1.5"/></g></svg>`;
const WAVE = `<svg class="wave" viewBox="0 0 340 120" aria-hidden="true"><g fill="#fff">${Array.from({ length: 28 }, (_, i) => { const h = 18 + Math.round(Math.abs(Math.sin(i * 0.7)) * 90); return `<rect x="${i * 12}" y="${120 - h}" width="7" height="${h}" rx="3.5"/>`; }).join('')}</g></svg>`;
const brandHTML = (to = '#/') => `<a class="brand" href="${to}">${LOGO}<span class="brand-txt"><b>${esc(S.info?.app_name || "Mukhtabar Istima'")}</b><span>مختبر الاستماع · Listening Lab</span></span></a>`;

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
  QUIZ_LOCKED: 'Kuis terbuka setelah keempat unit di bagian ini dikerjakan.',
  EXAM_LOCKED: 'Ujian kenaikan terbuka setelah kamu menyelesaikan cukup unit di level ini.',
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
  const b = new Blob(['﻿' + content], { type });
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
function stopTimers() { if (S.timer) { clearInterval(S.timer); S.timer = null; } if (S.embedTimer) { clearInterval(S.embedTimer); S.embedTimer = null; } }
window.addEventListener('hashchange', async () => {
  if (S.guardSkip) { S.guardSkip = false; return; }
  if (S.practice && S.practice.active && !S.practice.done) {
    const ok = await confirmBox('Latihan belum dikumpulkan. Keluar sekarang? Jawabanmu tidak akan tersimpan.', 'Keluar', true);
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
  const nav = [['home', '#/', 'Beranda'], ['learn', `#/learn/${S.lang}`, 'Belajar'], ['history', '#/history', 'Riwayat'], ['rank', '#/rank', 'Peringkat'], ['profile', '#/profile', 'Profil']];
  app.innerHTML = `<header class="topbar"><div class="topbar-in">${brandHTML('#/')}
    <nav class="nav">${nav.map(([k, href, t]) => `<a href="${href}" class="${active === k ? 'on' : ''}">${t}</a>`).join('')}</nav>
    <span class="spacer"></span>
    ${langPicker()}
    ${me ? `<div class="userchip"><span class="xp">${num(me.xp)} XP</span><span class="uname"><b style="font-size:13px">${esc(firstName(me.full_name))}</b> <small>· ${esc(shortWho(me))}</small></span><div class="avatar">${esc(initials(me.full_name))}</div></div><button class="btn ghost sm" id="btnOut">Keluar</button>` : ''}
  </div></header><main class="page">${inner}</main><div class="foot">${esc(S.info?.institution || '')} · Materi bersumber dari VOA Learning English dan Al Jazeera Learning Arabic (sumber tercantum di setiap unit).</div>`;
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
        <p style="color:rgba(255,255,255,.82);max-width:460px">Latihan menyimak bahasa Arab dan Inggris dengan video pilihan, kuis langsung dinilai, dan level yang naik sesuai kemampuanmu.</p>
        <ul>
          <li><i>🎧</i><span>Tiga tingkatan: Basith, Mutawassith, Murakkab · Easy, Medium, Hard</span></li>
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
      <div id="lbox"></div></div></section>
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
        <label class="f">Tingkat awal<select class="inp" id="rl"><option value="1">${T('Pemula')} · Basith · Easy</option><option value="2">${T('Menengah')} · Mutawassith · Medium</option><option value="3">${T('Mahir')} · Murakkab · Hard</option></select></label>
        ${errBox(err)}<button class="btn lg w100">Daftar & masuk</button></form>
      <p class="mt16" style="font-size:14px">Sudah punya akun? <a href="#/login/umum">Masuk →</a></p>`;
    if (keep.level) $('#rl').value = keep.level;
    $('#rn').focus();
    $('#fr').onsubmit = async (e) => {
      e.preventDefault();
      const d = { full_name: $('#rn').value.trim(), origin: $('#ro').value.trim(), username: $('#ru').value.trim().toLowerCase(), password: $('#rp').value, level: $('#rl').value };
      if (d.password !== $('#rp2').value) return daftar(T('Kata sandi tidak sama.'), d);
      const btn = $('button', e.target); btn.disabled = true;
      try { saveSession(await rpc('lab_register', { p_data: d }), 'Akun berhasil dibuat. Selamat datang!'); }
      catch (er) { daftar(errMsg(er), d); }
    };
  };
  const show = (t) => { setTab(t); ({ santri: santri1, guru: guru1, umum, daftar })[t](); };
  show(tab);
});

/* ---------- BERANDA ---------- */
function nextTarget(map) {
  const lv = map.levels.find((l) => l.level === map.unlocked) || map.levels[0];
  const u = lv.units.find((x) => !x.tries);
  if (u) return { href: `#/unit/${u.id}`, text: `Unit ${u.seq}: ${u.title}`, level: lv.level };
  const q = lv.quizzes.find((x) => x.ready && x.best == null);
  if (q) return { href: `#/quiz/${map.lang}/${lv.level}/${q.block}`, text: `Kuis gabungan ${q.block}`, level: lv.level };
  if (!lv.exam.passed && lv.exam.done_units >= lv.exam.min_units) return { href: `#/exam/${map.lang}/${lv.level}`, text: 'Ujian kenaikan level', level: lv.level };
  const low = lv.units.filter((x) => x.stars < 3).sort((a, b) => (a.best ?? 0) - (b.best ?? 0))[0];
  if (low) return { href: `#/unit/${low.id}`, text: `Perbaiki Unit ${low.seq}: ${low.title}`, level: lv.level };
  return { href: `#/learn/${map.lang}`, text: 'Lihat peta belajar', level: lv.level };
}
route(/^\/$/, async () => {
  if (!needStudent()) return;
  shell('home', spinner());
  const [me, mAr, mEn] = await Promise.all([loadMe(true), rpc('lab_course_map', { p_token: S.token, p_lang: 'ar' }), rpc('lab_course_map', { p_token: S.token, p_lang: 'en' })]);
  shell('home', '');
  const langCard = (map) => {
    const lang = map.lang; const lv = map.levels.find((l) => l.level === map.unlocked);
    const done = lv ? lv.units.filter((u) => u.tries > 0).length : 0; const tot = lv ? lv.units.length : 0;
    const nt = nextTarget(map);
    return `<div class="card"><div class="row between"><div class="row"><div class="avatar" style="border-radius:12px;${lang === 'ar' ? 'font-family:var(--font-ar);font-size:18px' : ''}">${LANG[lang].flag}</div><div><h3 class="mb0">${LANG[lang].name}</h3><small>${LANG[lang].skill}</small></div></div>${lvChip(lang, map.unlocked)}</div>
      <div class="mt16 row between"><small>Kemajuan level ${esc(lvName(lang, map.unlocked))}</small><small><b>${done}</b> / ${tot} unit</small></div>
      <div class="bar mt8"><i style="width:${tot ? Math.round(done * 100 / tot) : 0}%"></i></div>
      <div class="mt16 card soft" style="padding:12px 14px"><small>Berikutnya</small><div class="${lang === 'ar' ? 'ar-inline' : ''}" style="font-weight:700">${esc(nt.text)}</div></div>
      <div class="row mt16"><a class="btn" href="${nt.href}">Lanjutkan</a><a class="btn ghost" href="#/learn/${lang}">Peta belajar</a></div></div>`;
  };
  const sched = me.schedules || [];
  const earned = new Set((me.badges || []).map((b) => b.code));
  $('.page').innerHTML = `
    <section class="hero">${WAVE}
      <div class="row between" style="position:relative">
        <div><small>Ahlan wa sahlan,</small><h1 class="mb0">${esc(me.full_name)}</h1><div class="muted">${esc(whoLabel(me))} · ${T('Asal')} ${esc(me.origin || '–')} · ${esc(idLabel(me))}</div></div>
        <div class="row" style="gap:28px">
          <div class="stat"><b>${num(me.xp)}</b><span>Total XP</span></div>
          <div class="stat"><b>${num(me.stars)}</b><span>Bintang</span></div>
          <div class="stat"><b>${num(me.streak)}🔥</b><span>Pekan beruntun</span></div>
          <div class="stat"><b>#${num(me.rank_kelas)}</b><span>${me.kind === 'santri' ? T('Peringkat kelas') : me.kind === 'guru' ? T('Peringkat guru') : T('Peringkat umum')}</span></div>
        </div>
      </div>
    </section>
    <div class="grid g2 mt24">${langCard(mAr)}${langCard(mEn)}</div>
    <div class="grid g2 mt24">
      <div class="card"><div class="card-h"><h3>Jadwal lab</h3><small>${sched.length} terdekat</small></div>
        ${sched.length ? sched.map((s) => `<div class="row" style="padding:10px 0;border-bottom:1px solid var(--line2)"><div style="min-width:120px"><b>${fmtD(s.starts_at)}</b><br><small>${fmtT(s.starts_at)}${s.ends_at ? '–' + fmtT(s.ends_at) : ''}</small></div><div><b>${esc(s.title)}</b><br><small>${esc(s.kind)}${s.lang ? ' · ' + (s.lang === 'both' ? 'Arab & Inggris' : LANG[s.lang].name) : ''}${s.room ? ' · ' + esc(s.room) : ''}</small></div></div>`).join('') : '<div class="empty">Belum ada jadwal dalam 3 pekan ke depan.</div>'}
      </div>
      <div class="card"><div class="card-h"><h3>Aktivitas terakhir</h3><a href="#/history">Semua riwayat →</a></div>
        ${(me.recent || []).length ? me.recent.map((a) => `<a class="row between" href="#/review/${a.id}" style="padding:10px 0;border-bottom:1px solid var(--line2);color:inherit;text-decoration:none"><div><b class="${a.lang === 'ar' && a.title ? 'ar-inline' : ''}">${esc(a.kind === 'unit' ? a.title : KIND[a.kind] + (a.block ? ' ' + a.block : ''))}</b><br><small>${LANG[a.lang].name} · ${esc(lvName(a.lang, a.level))} · ${fmtDT(a.submitted_at)}</small></div><div style="text-align:right"><b>${num(a.score)}</b><br>${starsHTML(a.stars)}</div></a>`).join('') : '<div class="empty">Belum ada latihan. Ayo mulai unit pertamamu!</div>'}
      </div>
    </div>
    <div class="card mt24"><div class="card-h"><h3>Lencana</h3><a href="#/profile">Lihat semua →</a></div>
      <div class="badges">${BADGES.slice(0, 6).map((b) => `<div class="bdg ${earned.has(b.code) ? 'on' : 'off'}"><div class="ic">${b.ic}</div><b>${b.name}</b><small class="muted">${b.desc}</small></div>`).join('')}</div></div>`;
});

/* ---------- PETA BELAJAR ---------- */
route(/^\/learn\/(ar|en)$/, async (lang) => {
  if (!needStudent()) return;
  S.lang = lang; localStorage.setItem('lab_lang', lang);
  shell('learn', spinner());
  const [, map] = await Promise.all([loadMe(), rpc('lab_course_map', { p_token: S.token, p_lang: lang })]);
  shell('learn', '');
  const kelasLv = S.me.kind !== 'santri' ? Math.min(S.me.unlocked.ar, S.me.unlocked.en) : S.me.kelas <= 2 ? 1 : S.me.kelas <= 4 ? 2 : 3;
  const levelHTML = (L) => {
    const lv = L.level; const isAr = lang === 'ar';
    const head = `<div class="level-h"><div class="num">${lv}</div><div style="flex:1"><h3 class="mb0">${esc(lvName(lang, lv))} <span class="ar-inline" style="color:var(--b600);font-weight:600">· ${LV[lang][lv].ar}</span></h3><small>${lv === 1 ? 'Kelas 1–2' : lv === 2 ? 'Kelas 3–4' : 'Kelas 5–6'}</small></div>${L.unlocked ? (L.exam.passed ? '<span class="chip ok">Lulus ✓</span>' : '<span class="chip">Terbuka</span>') : '<span class="chip gray">🔒 Terkunci</span>'}</div>`;
    if (!L.unlocked) {
      const prev = map.levels[lv - 2];
      return `<div class="level locked">${head}<div class="lockbox"><div class="ic">🔒</div><div><b>Buka level ini dengan lulus Ujian Kenaikan ${esc(lvName(lang, lv - 1))}.</b><br><small>Selesaikan minimal ${prev.exam.min_units} unit di level ${esc(lvName(lang, lv - 1))} (sekarang ${prev.exam.done_units}), lalu raih nilai ≥ ${S.info?.pass_score ?? 75} di ujiannya.</small></div></div></div>`;
    }
    const firstUntried = L.units.find((u) => !u.tries);
    const nodes = [];
    L.units.forEach((u) => {
      const cls = ['node', u.tries ? 'done' : '', firstUntried && firstUntried.id === u.id ? 'next' : ''].join(' ');
      nodes.push(`<a class="${cls}" href="#/unit/${u.id}" style="text-decoration:none"><div class="row between"><span class="n">${u.seq}</span>${u.tries ? starsHTML(u.stars) : (u.has_video ? '' : '<small title="Dibacakan ustadz/ustadzah">📖</small>')}</div><div class="t ${isAr ? 'ar-inline' : ''}" ${isAr ? 'dir="rtl"' : ''}>${esc(u.title)}</div><div class="meta"><span>${u.qcount} soal${u.duration_sec ? ' · ' + fmtDur(u.duration_sec) : ''}</span><span>${u.best != null ? '<b>' + num(u.best) + '</b>' : ''}</span></div></a>`);
      if (u.seq % 4 === 0) {
        const q = L.quizzes[u.seq / 4 - 1];
        if (q) nodes.push(`<a class="node check ${q.ready ? '' : 'disabled'}" href="${q.ready ? `#/quiz/${lang}/${lv}/${q.block}` : 'javascript:void(0)'}" ${q.ready ? '' : `title="Kerjakan unit ${u.seq - 3}–${u.seq} dulu"`} style="text-decoration:none"><div class="row between"><span class="n">✓</span>${q.best != null ? `<b>${num(q.best)}</b>` : ''}</div><div class="t">Kuis gabungan ${q.block}</div><div class="meta"><span>Unit ${u.seq - 3}–${u.seq}</span><span>${q.ready ? '⏱' : '🔒'}</span></div></a>`);
      }
    });
    const ex = L.exam; const examReady = ex.done_units >= ex.min_units;
    nodes.push(`<a class="node exam ${examReady ? '' : 'disabled'}" href="${examReady ? `#/exam/${lang}/${lv}` : 'javascript:void(0)'}" style="text-decoration:none"><div class="row between"><span class="n">🏁</span>${ex.best != null ? `<b>${num(ex.best)}</b>` : ''}</div><div class="t">${lv < 3 ? 'Ujian kenaikan level' : 'Ujian akhir level'}</div><div class="meta"><span>${examReady ? (ex.passed ? 'Lulus ✓' : 'Siap dikerjakan') : `${ex.done_units}/${ex.min_units} unit`}</span><span>${examReady ? '⏱' : '🔒'}</span></div></a>`);
    return `<div class="level">${head}<div class="level-b"><div class="row between mb16"><small>${L.units.filter((u) => u.tries).length} dari ${L.units.length} unit dikerjakan · ujian terbuka setelah ${ex.min_units} unit</small><div class="bar" style="width:200px"><i style="width:${L.units.length ? Math.round(L.units.filter((u) => u.tries).length * 100 / L.units.length) : 0}%"></i></div></div>${L.units.length ? `<div class="path">${nodes.join('')}</div>` : '<div class="empty">Materi level ini sedang disiapkan.</div>'}</div></div>`;
  };
  $('.page').innerHTML = `<div class="row between mb16"><div><h1 class="mb0">Peta belajar</h1><p class="muted mb0">${S.me.kind === 'guru' ? T('Semua level terbuka untuk guru.') : `${S.me.kind === 'umum' ? T('Level awalmu sesuai pilihan saat mendaftar:') : T('Level awalmu sesuai kelas:')} <b>${esc(lvName(lang, kelasLv))}</b>. ${T('Level di bawahnya selalu bisa dibuka untuk mengulang.')}`}</p></div>
      <div class="lang-tabs"><button data-l="ar" class="${lang === 'ar' ? 'on' : ''}">Bahasa Arab</button><button data-l="en" class="${lang === 'en' ? 'on' : ''}">Bahasa Inggris</button></div></div>
    <div class="col" style="gap:20px">${map.levels.map(levelHTML).join('')}</div>`;
  $$('.lang-tabs button').forEach((b) => { b.onclick = () => go(`/learn/${b.dataset.l}`); });
});

/* ---------- LATIHAN / KUIS / UJIAN ---------- */
route(/^\/unit\/(\d+)$/, (id) => practice({ p_kind: 'unit', p_unit_id: Number(id) }));
route(/^\/quiz\/(ar|en)\/(\d)\/(\d)$/, (lang, lv, b) => practice({ p_kind: 'quiz', p_lang: lang, p_level: Number(lv), p_block: Number(b) }));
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
  const P = S.practice = { data, ans: {}, idx: 0, flat: [], t0: Date.now(), unlocked: {}, active: true, done: false, gi: -1, plays: {}, embedEnd: {} };
  data.groups.forEach((g, gi) => {
    g.questions.forEach((q) => P.flat.push({ ...q, gi }));
    P.unlocked[gi] = !(data.kind === 'unit' && videoSrc(g.unit));
  });
  const lang = data.lang; S.lang = lang;
  const g0 = data.groups[0].unit;
  const title = data.kind === 'unit' ? g0.title : data.kind === 'quiz' ? `Kuis gabungan ${data.block} · Unit ${(data.block - 1) * 4 + 1}–${data.block * 4}` : (data.level < 3 ? 'Ujian kenaikan level' : 'Ujian akhir level');
  shell('learn', `<div class="crumb"><a href="#/learn/${lang}">Peta belajar</a> › ${LANG[lang].name} › ${esc(lvName(lang, data.level))}</div>
    <div class="row between"><div><div class="row mb8"><span class="chip dark">${KIND[data.kind]}${data.kind === 'unit' ? ' ' + g0.seq : ''}</span>${lvChip(lang, data.level)}<span class="chip gray">${LANG[lang].name}</span></div>
      <h1 class="mb0 ${lang === 'ar' && data.kind === 'unit' ? 'ar' : ''}" style="${lang === 'ar' && data.kind === 'unit' ? 'text-align:left;direction:rtl;display:inline-block' : ''}">${esc(title)}</h1>
      ${data.kind === 'unit' && g0.title_id ? `<div class="muted">${esc(g0.title_id)}</div>` : ''}</div>
      <div class="row">${data.time_limit_sec ? `<span class="timer" id="timer">${fmtDur(data.time_limit_sec)}</span>` : ''}<button class="btn" id="btnSubmit">Kumpulkan</button></div></div>
    ${data.kind !== 'unit' ? `<div class="card soft mt16" style="padding:12px 16px"><b>Petunjuk:</b> ${data.groups.length} materi simakan, ${P.flat.length} soal${data.time_limit_sec ? `, waktu ${Math.round(data.time_limit_sec / 60)} menit` : ''}. Setiap soal memakai materi yang ditampilkan di sebelah kiri. Jawaban dikumpulkan otomatis saat waktu habis.</div>` : ''}
    <div class="practice mt16"><div class="col" id="pv"></div><div class="col" id="pq"></div></div>`);
  $('#btnSubmit').onclick = () => submitPractice(false);
  renderQ();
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
    if (/^[1-5]$/.test(e.key) && P.unlocked[q.gi]) { const i = Number(e.key) - 1; if (i < q.options.length) { P.ans[q.id] = i; renderQ(); } }
    if (e.key === 'ArrowRight' && P.idx < P.flat.length - 1) { P.idx++; renderQ(); }
    if (e.key === 'ArrowLeft' && P.idx > 0) { P.idx--; renderQ(); }
  };
}
function vocabHTML(u, lang) {
  const v = Array.isArray(u.vocab) ? u.vocab : [];
  if (!v.length) return '';
  return `<div class="card"><div class="card-h"><h3>${lang === 'ar' ? 'Mufradat kunci' : 'Key vocabulary'}</h3><small>Pelajari sebelum menyimak</small></div><div class="vocab">${v.map((x) => `<div><b class="${lang === 'ar' ? 'ar-inline' : ''}">${esc(x.term)}</b><span>${esc(x.meaning)}</span></div>`).join('')}</div></div>`;
}
function embedWait(u) { return Math.max(45, Math.min(300, u?.duration_sec ? Math.round(u.duration_sec * 0.8) : 120)); }
function renderPlayer(gi) {
  const P = S.practice; const u = P.data.groups[gi].unit; const src = videoSrc(u); const lang = P.data.lang; const kind = mediaKind(src);
  const ctl = kind === 'embed' ? `<div class="player-ctl"><span style="font-size:13px;opacity:.85">▶ Putar dari pemutar resmi sumber. Pakai headset.</span><span class="sp"></span><a class="btn white sm" target="_blank" rel="noopener" href="${esc(u.source_url)}">Halaman sumber ↗</a></div>`
    : `<div class="player-ctl"><button data-rw title="Mundur 5 detik">⟲ 5 dtk</button><span style="opacity:.7;font-size:13px">Kecepatan</span><button data-sp="0.75">0.75×</button><button data-sp="1" class="on">1×</button><button data-sp="1.25">1.25×</button><span class="sp"></span><span id="plays" style="font-size:13px;opacity:.8">Diputar ${P.plays[gi] || 0}×</span></div>`;
  const readAloud = `<div class="novideo"><div><div style="font-size:40px">📖</div><h3 style="color:#fff">Dibacakan ustadz/ustadzah</h3><p style="color:#BFD4FB">Materi unit ini berupa teks bacaan dari sumbernya (tanpa video). Simak bacaan ustadz/ustadzah lewat headset, lalu kerjakan soalnya.</p></div></div>`;
  $('#pv').innerHTML = `${P.data.groups.length > 1 ? `<div class="row between"><b>Materi ${gi + 1} dari ${P.data.groups.length}</b><small class="${lang === 'ar' ? 'ar-inline' : ''}">Unit ${u.seq}: ${esc(u.title)}</small></div>` : ''}
    <div class="player">${src ? mediaTag(src, 'vid', 'oncontextmenu="return false"') + ctl : readAloud}</div>
    <div class="source"><div class="ic">i</div><div><b>Sumber:</b> ${esc(u.source_name)} — <a href="${esc(u.source_url)}" target="_blank" rel="noopener">${esc(shortUrl(u.source_url))}</a>${u.license_note ? `<br><span class="muted">${esc(u.license_note)}</span>` : ''}</div></div>
    ${u.summary && P.data.kind === 'unit' ? `<div class="card soft" style="padding:12px 14px;font-size:14px"><b>Tentang materi:</b> ${esc(u.summary)}</div>` : ''}
    ${vocabHTML(u, lang)}`;
  const unlock = () => { if (!P.unlocked[gi]) { P.unlocked[gi] = true; toast('Soal terbuka. Selamat mengerjakan!', 'ok'); renderQ(); } };
  const v = $('#vid');
  if (v && kind === 'embed') {
    // pemutar lintas-domain tidak memberi tahu posisi putar: soal dibuka dengan hitung mundur
    if (P.unlocked[gi] || P.embedEnd[gi]) return;
    const start = () => { if (P.embedEnd[gi] || P.unlocked[gi]) return; P.embedEnd[gi] = Date.now() + embedWait(u) * 1000; tickEmbed(); };
    const onBlur = () => { if (document.activeElement === v) { start(); window.removeEventListener('blur', onBlur); } };
    window.addEventListener('blur', onBlur);
    setTimeout(start, 20000);
  } else if (v) {
    $$('[data-sp]').forEach((b) => { b.onclick = () => { v.playbackRate = Number(b.dataset.sp); $$('[data-sp]').forEach((x) => x.classList.toggle('on', x === b)); }; });
    $('[data-rw]').onclick = () => { v.currentTime = Math.max(0, v.currentTime - 5); v.play(); };
    v.addEventListener('play', () => { if (v.currentTime < 1) { P.plays[gi] = (P.plays[gi] || 0) + 1; const el = $('#plays'); if (el) el.textContent = `Diputar ${P.plays[gi]}×`; } });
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
      if (left <= 0) { P.unlocked[gi] = true; if (Number(gi) === P.flat[P.idx].gi) { toast('Soal terbuka. Selamat mengerjakan!', 'ok'); renderQ(); } }
      else { pending = true; const el = $('#gateLeft'); if (el && Number(gi) === P.flat[P.idx].gi) el.textContent = `Soal terbuka dalam ${fmtDur(left)}`; }
    });
    if (!pending) { clearInterval(S.embedTimer); S.embedTimer = null; }
  }, 500);
}
function renderQ() {
  const P = S.practice; if (!P) return;
  const q = P.flat[P.idx]; const lang = P.data.lang; const ar = lang === 'ar';
  if (P.gi !== q.gi) { P.gi = q.gi; renderPlayer(q.gi); }
  const keys = ar ? ['أ', 'ب', 'ج', 'د', 'هـ'] : ['A', 'B', 'C', 'D', 'E'];
  const n = P.flat.length; const answered = Object.keys(P.ans).length;
  // arti soal (bahasa Indonesia): terbatas per materi, hanya saat latihan unit
  const tr = P.data.kind === 'unit' ? P.data.tr : null;
  const rev = tr && tr.revealed ? tr.revealed[q.id] : null;
  const trLeft = tr ? Math.max(0, tr.quota - tr.used) : 0;
  const trHTML = !tr || !tr.quota ? '' : rev ? `<div class="trbox" dir="ltr"><b>${T('Arti soal')}:</b> ${esc(rev.p)}</div>`
    : q.has_tr ? `<button class="btn ghost sm trbtn" id="trBtn" ${trLeft ? '' : 'disabled'}>🔍 ${trLeft ? `${T('Lihat arti soal')} · ${T('sisa')} ${trLeft}/${tr.quota}` : T('Kesempatan melihat arti sudah habis')}</button>` : '';
  $('#pq').innerHTML = `<div class="qcard">
    ${!P.unlocked[q.gi] ? (() => { const gu = P.data.groups[q.gi].unit; const k = mediaKind(videoSrc(gu)); const end = P.embedEnd[q.gi];
      return `<div class="gate"><div><div class="ic">🎧</div><h3>Simak ${k === 'audio' ? 'audionya' : 'videonya'} dulu</h3><p class="muted">${k === 'embed' ? 'Pakai headset dan putar video di sebelah kiri sampai selesai. Soal terbuka otomatis setelah waktu simak habis.' : `Pakai headset. Soal terbuka setelah ${k === 'audio' ? 'audio' : 'video'} diputar sampai hampir selesai.`}</p>${k === 'embed' ? `<p><b id="gateLeft">${end ? `Soal terbuka dalam ${fmtDur(Math.max(0, Math.round((end - Date.now()) / 1000)))}` : 'Hitung mundur mulai saat video diputar'}</b></p>` : ''}<button class="btn ghost sm" id="skipGate">${k === 'audio' ? 'Audio' : 'Video'} tidak bisa diputar?</button></div></div>`; })() : ''}
    <div class="qtop"><b>Soal ${P.idx + 1} <span class="muted">dari ${n}</span></b><span class="chip gray">${SKILL[q.skill] || 'Soal'}</span></div>
    <div class="bar" style="height:6px"><i style="width:${Math.round(answered * 100 / n)}%"></i></div>
    <div class="qprompt ${ar ? 'ar' : ''}">${esc(q.prompt)}</div>
    ${trHTML}
    <div class="opts">${q.options.map((o, i) => `<button class="opt ${ar ? 'ar' : ''} ${P.ans[q.id] === i ? 'sel' : ''}" data-i="${i}"><span class="k">${keys[i]}</span><span>${esc(o)}${rev && Array.isArray(rev.o) && rev.o[i] ? `<small class="tr-o" dir="ltr">${esc(rev.o[i])}</small>` : ''}</span></button>`).join('')}</div>
    <div class="row between mt16"><button class="btn ghost" id="prv" ${P.idx === 0 ? 'disabled' : ''}>← Sebelumnya</button>${P.idx < n - 1 ? '<button class="btn" id="nxt">Berikutnya →</button>' : '<button class="btn ok" id="fin">Kumpulkan jawaban</button>'}</div>
    <div class="palette">${P.flat.map((x, i) => `<button class="${P.ans[x.id] != null ? 'ans' : ''} ${i === P.idx ? 'cur' : ''}" data-j="${i}">${i + 1}</button>`).join('')}</div>
    <small class="muted" style="display:block;margin-top:10px">Tip: tekan 1–4 untuk memilih jawaban, panah ← → untuk berpindah soal.</small></div>`;
  $$('.opt', $('#pq')).forEach((b) => { b.onclick = () => { P.ans[q.id] = Number(b.dataset.i); renderQ(); }; });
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
  const left = P.flat.length - Object.keys(P.ans).length;
  if (!auto && left > 0 && !(await confirmBox(`Masih ada ${left} soal yang belum dijawab. Kumpulkan sekarang?`, 'Kumpulkan'))) return;
  P.sending = true; const b = $('#btnSubmit'); if (b) { b.disabled = true; b.textContent = 'Menilai…'; }
  try {
    const r = await rpc('lab_submit', { p_token: S.token, p_attempt: P.data.attempt_id, p_answers: P.ans, p_duration: Math.round((Date.now() - P.t0) / 1000) });
    P.done = true; P.active = false; stopTimers(); document.onkeydown = null;
    S.me = null; loadMe(true).catch(() => {});
    showResult(r, P.data);
  } catch (e) { P.sending = false; if (b) { b.disabled = false; b.textContent = 'Kumpulkan'; } handleErr(e); }
}
function reviewHTML(review, lang, units = {}) {
  const ar = lang === 'ar'; const keys = ar ? ['أ', 'ب', 'ج', 'د', 'هـ'] : ['A', 'B', 'C', 'D', 'E'];
  return review.map((q, i) => {
    const ok = q.chosen === q.correct;
    return `<div class="review-item ${ok ? 'ok' : 'no'}"><div class="row between"><b>Soal ${i + 1} ${ok ? '<span class="chip ok">Benar</span>' : q.chosen == null ? '<span class="chip warn">Tidak dijawab</span>' : '<span class="chip bad">Salah</span>'}</b><small class="muted">${units[q.unit_id] ? esc(units[q.unit_id]) + ' · ' : ''}${SKILL[q.skill] || ''}</small></div>
      <div class="qprompt ${ar ? 'ar' : ''}" style="font-size:${ar ? 21 : 16}px;margin:8px 0 12px">${esc(q.prompt)}</div>
      <div class="opts">${q.options.map((o, j) => `<div class="opt ${ar ? 'ar' : ''} ${j === q.correct ? 'right' : (j === q.chosen ? 'wrong' : '')}" style="cursor:default"><span class="k">${keys[j]}</span><span>${esc(o)}</span></div>`).join('')}</div>
      ${q.explanation ? `<div class="expl">💡 ${esc(q.explanation)}</div>` : ''}</div>`;
  }).join('');
}
function showResult(r, data) {
  const lang = r.lang; const pct = Math.max(0, Math.min(100, Number(r.score) || 0));
  const C = 2 * Math.PI * 62;
  const units = {}; (data?.groups || []).forEach((g) => { units[g.unit.id] = `Unit ${g.unit.seq}`; });
  const newB = (r.badges || []).map((c) => BADGES.find((b) => b.code === c)).filter(Boolean);
  const unitSeq = data?.kind === 'unit' ? data.groups[0].unit.seq : null;
  shell('learn', `<section class="hero">${WAVE}<div class="result-hero" style="position:relative">
      <div class="ring"><svg width="150" height="150"><circle cx="75" cy="75" r="62" stroke="rgba(255,255,255,.2)" stroke-width="12" fill="none"/><circle cx="75" cy="75" r="62" stroke="#fff" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct / 100)}"/></svg><div class="v"><div><b>${num(r.score)}</b><small>nilai</small></div></div></div>
      <div><div class="row mb8"><span class="chip white" style="background:rgba(255,255,255,.16);color:#fff">${KIND[r.kind]}</span>${r.passed ? '<span class="chip ok">Lulus KKM ✓</span>' : `<span class="chip warn">Belum mencapai ${r.pass_score}</span>`}</div>
        <h1 class="mb0">${r.score >= 90 ? 'Mumtaz! Luar biasa!' : r.score >= 75 ? 'Jayyid jiddan! Bagus sekali!' : r.score >= 60 ? 'Jayyid, terus berlatih!' : 'Jangan menyerah, coba lagi!'}</h1>
        <div class="mt8">${starsHTML(r.stars, true)}</div>
        <div class="row mt8" style="gap:26px"><div class="stat"><b>${r.correct}/${r.total}</b><span>Jawaban benar</span></div><div class="stat"><b>+${num(r.xp)}</b><span>XP didapat</span></div><div class="stat"><b>${num(r.streak)}🔥</b><span>Pekan beruntun</span></div></div>
      </div></div></section>
    ${r.level_up ? `<div class="levelup mt16"><div class="ic">🚀</div><div><b>Selamat! Level ${esc(lvName(lang, r.new_level))} sekarang terbuka.</b><br>Kamu lulus ujian ${esc(lvName(lang, r.level))}. Level baru bisa dibuka di peta belajar.</div></div>` : ''}
    ${newB.length ? `<div class="card mt16"><h3>Lencana baru</h3><div class="badges">${newB.map((b) => `<div class="bdg on"><div class="ic">${b.ic}</div><b>${b.name}</b><small class="muted">${b.desc}</small></div>`).join('')}</div></div>` : ''}
    <div class="row mt16">${data?.kind === 'unit' ? `<a class="btn" href="#/unit/${data.groups[0].unit.id}" id="again">Ulangi unit ini</a><button class="btn soft" id="nextU">Unit berikutnya →</button>` : `<a class="btn" href="javascript:void(0)" id="again2">Coba lagi</a>`}<a class="btn ghost" href="#/learn/${lang}">Kembali ke peta</a></div>
    <h2 class="mt24">Pembahasan</h2><div class="col">${reviewHTML(r.review || [], lang, units)}</div>`);
  if (r.stars === 3 || r.level_up) confetti();
  const ag = $('#again'); if (ag) ag.onclick = (e) => { e.preventDefault(); render(); };
  const ag2 = $('#again2'); if (ag2) ag2.onclick = () => render();
  const nx = $('#nextU');
  if (nx) nx.onclick = async () => {
    try {
      const map = await rpc('lab_course_map', { p_token: S.token, p_lang: lang });
      const L = map.levels.find((l) => l.level === r.level); const nu = L && L.units.find((u) => u.seq === unitSeq + 1);
      if (nu) go(`/unit/${nu.id}`); else go(`/learn/${lang}`);
    } catch (e) { handleErr(e); }
  };
}

/* ---------- RIWAYAT ---------- */
route(/^\/history$/, async () => {
  if (!needStudent()) return;
  shell('history', spinner());
  const [, rows] = await Promise.all([loadMe(), rpc('lab_history', { p_token: S.token, p_limit: 300 })]);
  shell('history', '');
  let f = 'all';
  const draw = () => {
    const list = rows.filter((r) => f === 'all' || r.lang === f);
    const avg = list.length ? list.reduce((s, r) => s + Number(r.score), 0) / list.length : null;
    $('#hist').innerHTML = `<div class="grid g4 mb16"><div class="kpi"><div class="lbl">Total pengerjaan</div><div class="val">${list.length}</div></div><div class="kpi"><div class="lbl">Rata-rata nilai</div><div class="val">${num(avg, 1)}</div></div><div class="kpi"><div class="lbl">Nilai tertinggi</div><div class="val">${num(Math.max(0, ...list.map((r) => Number(r.score))))}</div></div><div class="kpi"><div class="lbl">XP dari latihan</div><div class="val">${num(list.reduce((s, r) => s + (r.xp_earned || 0), 0))}</div></div></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Waktu</th><th>Jenis</th><th>Bahasa · Level</th><th>Materi</th><th class="num">Benar</th><th class="num">Nilai</th><th>Bintang</th><th class="num">Durasi</th></tr></thead><tbody>
      ${list.length ? list.map((r) => `<tr class="click" data-id="${r.id}"><td>${fmtDT(r.submitted_at)}</td><td>${KIND[r.kind]}</td><td>${LANG[r.lang].name} · ${esc(lvName(r.lang, r.level))}</td><td class="${r.lang === 'ar' && r.kind === 'unit' ? 'ar-inline' : ''}">${esc(r.kind === 'unit' ? `${r.seq}. ${r.title}` : r.kind === 'quiz' ? `Unit ${(r.block - 1) * 4 + 1}–${r.block * 4}` : 'Semua unit')}</td><td class="num">${r.correct_count}/${r.total}</td><td class="num"><b>${num(r.score)}</b></td><td>${starsHTML(r.stars)}</td><td class="num">${fmtDur(r.duration_sec)}</td></tr>`).join('') : '<tr><td colspan="8" class="empty">Belum ada riwayat.</td></tr>'}
      </tbody></table></div>`;
    $$('tr.click').forEach((tr) => { tr.onclick = () => go(`/review/${tr.dataset.id}`); });
  };
  $('.page').innerHTML = `<div class="row between mb16"><div><h1 class="mb0">Riwayat & nilai</h1><p class="muted mb0">Semua latihan, kuis, dan ujian yang pernah kamu kerjakan.</p></div><div class="lang-tabs"><button data-f="all" class="on">Semua</button><button data-f="ar">Arab</button><button data-f="en">Inggris</button></div></div><div id="hist"></div>`;
  $$('[data-f]').forEach((b) => { b.onclick = () => { f = b.dataset.f; $$('[data-f]').forEach((x) => x.classList.toggle('on', x === b)); draw(); }; });
  draw();
});
route(/^\/review\/([0-9a-f-]+)$/, async (id) => {
  if (!needStudent()) return;
  shell('history', spinner());
  const [, r] = await Promise.all([loadMe(), rpc('lab_attempt_review', { p_token: S.token, p_attempt: id })]);
  shell('history', `<div class="crumb"><a href="#/history">Riwayat</a> › Pembahasan</div>
    <div class="card"><div class="row between"><div><div class="row mb8"><span class="chip dark">${KIND[r.kind]}</span>${lvChip(r.lang, r.level)}<span class="chip gray">${LANG[r.lang].name}</span></div><h2 class="mb0 ${r.lang === 'ar' && r.unit ? 'ar-inline' : ''}">${esc(r.unit ? `Unit ${r.unit.seq}: ${r.unit.title}` : r.kind === 'quiz' ? `Kuis gabungan ${r.block}` : 'Ujian kenaikan level')}</h2><small>${fmtDT(r.submitted_at)}</small></div>
      <div class="row" style="gap:24px"><div class="stat"><b>${num(r.score)}</b><span>Nilai</span></div><div class="stat"><b>${r.correct}/${r.total}</b><span>Benar</span></div><div>${starsHTML(r.stars)}</div></div></div>
      ${r.unit ? `<div class="mt16"><a class="btn" href="#/unit/${r.unit.id}">Kerjakan lagi</a></div>` : ''}</div>
    <h2 class="mt24">Pembahasan</h2><div class="col">${reviewHTML(r.review || [], r.lang)}</div>`);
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
      $('#lb').innerHTML = `${d.me ? `<div class="card soft mb16"><b>Posisimu: #${d.me.rank}</b> · ${num(d.me.points)} XP</div>` : ''}<div class="card pad0">${d.rows.length ? d.rows.map((r) => `<div class="lb-row ${r.me ? 'me' : ''}"><div class="lb-rank ${r.rank <= 3 ? 'r' + r.rank : ''}">${r.rank}</div><div class="avatar">${esc(initials(r.name))}</div><div><b>${esc(r.name)}</b>${r.me ? ' <span class="chip">Kamu</span>' : ''}<br><small>${d.kind === 'santri' ? `${T('Kelas')} ${esc(r.grp || r.kelas || '')}` : d.kind === 'guru' ? `${T('Guru tahun')} ${esc(r.grp || '')}` : ''}${r.origin ? ' · ' + esc(r.origin) : ''}</small></div><div class="lb-pts">${num(r.points)} XP</div></div>`).join('') : '<div class="empty">Belum ada data.</div>'}</div>`;
    } catch (e) { handleErr(e); }
  };
  $$('[data-s]').forEach((b) => { b.onclick = () => { scope = b.dataset.s; $$('[data-s]').forEach((x) => x.classList.toggle('on', x === b)); draw(); }; });
  $$('[data-p]').forEach((b) => { b.onclick = () => { period = b.dataset.p; $$('[data-p]').forEach((x) => x.classList.toggle('on', x === b)); draw(); }; });
  draw();
});

/* ---------- PROFIL ---------- */
route(/^\/profile$/, async () => {
  if (!needStudent()) return;
  shell('profile', spinner());
  const me = await loadMe(true);
  const earned = new Map((me.badges || []).map((b) => [b.code, b.earned_at]));
  const lvRow = (lang) => [1, 2, 3].map((l) => `<div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line2)"><span>${lvChip(lang, l)} <span class="ar-inline" style="color:var(--muted)">${LV[lang][l].ar}</span></span><span>${l <= me.unlocked[lang] ? '<span class="chip ok">Terbuka</span>' : '<span class="chip gray">🔒 Terkunci</span>'}</span></div>`).join('');
  shell('profile', `<div class="grid g3">
    <div class="card" style="grid-column:span 1"><div class="col" style="align-items:center;text-align:center"><div class="avatar lg">${esc(initials(me.full_name))}</div><h2 class="mb0">${esc(me.full_name)}</h2><div class="muted">${esc(whoLabel(me))}</div>
      <div class="w100 mt8" style="text-align:left"><div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line2)"><small>${me.kind === 'umum' ? T('Nama pengguna') : me.kind === 'guru' ? T('Bagian') : T('Nomor stambuk')}</small><b style="text-align:right">${esc(idLabel(me))}</b></div><div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line2)"><small>Asal</small><b>${esc(me.origin || '–')}</b></div><div class="row between" style="padding:8px 0"><small>Gelombang</small><b>${(me.waves || []).map((w) => esc(w.name)).join(', ') || '–'}</b></div></div>
      <button class="btn ghost w100" id="out2">Keluar dari akun</button></div></div>
    <div class="card"><h3>Level Bahasa Arab</h3>${lvRow('ar')}<h3 class="mt16">Level Bahasa Inggris</h3>${lvRow('en')}</div>
    <div class="card"><h3>Statistik</h3><div class="grid g2"><div class="stat"><b>${num(me.xp)}</b><span>Total XP</span></div><div class="stat"><b>${num(me.stars)}</b><span>Bintang</span></div><div class="stat"><b>${num(me.stats.units_done)}</b><span>Unit selesai</span></div><div class="stat"><b>${num(me.stats.avg, 1)}</b><span>Rata-rata nilai</span></div><div class="stat"><b>${num(me.stats.attempts)}</b><span>Total pengerjaan</span></div><div class="stat"><b>#${num(me.rank_kelas)}</b><span>dari ${num(me.kelas_size)} di kelas</span></div></div></div>
  </div>
  <div class="card mt24"><div class="card-h"><h3>Koleksi lencana</h3><small>${earned.size} dari ${BADGES.length}</small></div><div class="badges">${BADGES.map((b) => `<div class="bdg ${earned.has(b.code) ? 'on' : 'off'}"><div class="ic">${b.ic}</div><b>${b.name}</b><small class="muted">${b.desc}</small>${earned.has(b.code) ? `<br><small class="muted">${fmtD(earned.get(b.code))}</small>` : ''}</div>`).join('')}</div></div>`);
  $('#out2').onclick = logoutStudent;
});

/* ---------- start ---------- */
(async function boot() {
  if (!CFG || CFG.SB_URL.includes('YOUR-PROJECT')) {
    app.innerHTML = '<div class="card" style="max-width:560px;margin:60px auto"><h2>Konfigurasi belum diisi</h2><p class="muted">Isi SB_URL dan SB_KEY di config.js dengan URL proyek Supabase dan anon key.</p></div>';
    return;
  }
  try { S.info = await rpc('lab_public_info'); } catch (e) { S.info = null; }
  document.title = `${S.info?.app_name || "Mukhtabar Istima'"} · Listening Lab`;
  if (!location.hash) location.hash = S.token ? '#/' : '#/login';
  else render();
})();
