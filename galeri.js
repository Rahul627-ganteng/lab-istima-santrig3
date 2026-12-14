/* =====================================================================
   Galeri acara: 4 foto + info kegiatan → gambar 1080×1920 (9:16) atau 1080×1440 (3:4).
   Dua template: Istima' pagi (fajar, gelombang suara) dan Kursus sore (jendela komputer, tombol keyboard).
   Semua teks & elemen utama di dalam zona aman (9:16: x 84–996, y 180–1740).
   ===================================================================== */
const GSIZE = { story: [1080, 1920, 180], p34: [1080, 1440, 110] };
const GC = { b950: '#071B3D', b900: '#0B2A5B', b800: '#0F3A7D', b700: '#1546A8', b600: '#1D5BD6', b500: '#2F74F0', b400: '#5B93F5', b300: '#8DB6F9', b200: '#BFD4FB', b100: '#E3ECFD', b50: '#F3F7FF', muted: '#5B6B86' };
const FJ = '"Plus Jakarta Sans", system-ui, sans-serif', FP = '"Playfair Display", Georgia, serif', FA = '"Noto Naskh Arabic", "Traditional Arabic", serif';
const GAL_KIND = {
  istima: { chip: "ISTIMA' PAGI", ar: 'الاِسْتِمَاعُ الصَّبَاحِيُّ', cap: 'Mengawali pagi dengan menyimak: telinga terlatih, lisan pun fasih.' },
  kursus: { chip: 'KURSUS SORE', ar: 'دَوْرَةُ الْحَاسُوبِ', cap: 'Belajar mengetik Arab dan Inggris, satu tombol demi satu tombol.' },
  terbuka: { chip: 'SESI TERBUKA', ar: 'الْجَلْسَةُ الْمَفْتُوحَةُ', cap: 'Lab terbuka untuk berlatih mandiri: menyimak, mendikte, dan bermain kosakata.' },
  lainnya: { chip: 'KEGIATAN LAB', ar: 'مُخْتَبَرُ اللُّغَةِ', cap: 'Dokumentasi kegiatan Laboratorium Komputer & Bahasa.' }
};
let GLOGO = null;
const galLogo = () => GLOGO || (GLOGO = new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'icons/icon-192.png'; }));
const galFonts = () => Promise.all(['800 40px "Plus Jakarta Sans"', '700 40px "Plus Jakarta Sans"', '600 40px "Plus Jakarta Sans"', 'italic 500 40px "Plus Jakarta Sans"', '700 40px "Playfair Display"', '600 40px "Noto Naskh Arabic"']
  .map((f) => document.fonts.load(f, 'Aa ع').catch(() => null)));

/* ---------- alat gambar ---------- */
function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function setF(c, w, s, fam = FJ, ls = 0) { c.font = `${w} ${s}px ${fam}`; try { c.letterSpacing = ls ? ls + 'px' : '0px'; } catch { /* */ } }
function fitF(c, txt, maxW, size, min, w = '800', fam = FJ, ls = 0) { let s = size; for (;;) { setF(c, w, s, fam, ls); if (c.measureText(txt).width <= maxW || s <= min) return s; s -= 2; } }
function wrapT(c, txt, maxW, maxLines) {
  const words = String(txt || '').split(/\s+/).filter(Boolean); const lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; } }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) { const keep = lines.slice(0, maxLines); let l = keep[maxLines - 1]; while (l && c.measureText(l + '…').width > maxW) l = l.slice(0, -1); keep[maxLines - 1] = l.replace(/\s+$/, '') + '…'; return keep; }
  return lines;
}
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function photo(c, ph, x, y, w, h, r, idx, dark) {
  c.save(); rr(c, x, y, w, h, r); c.clip();
  if (ph && ph.img) {
    const iw = ph.img.width, ih = ph.img.height; const sc = Math.max(w / iw, h / ih) * (ph.z || 1); const dw = iw * sc, dh = ih * sc;
    c.drawImage(ph.img, x + ((w - dw) / 2) * (1 + (ph.ox || 0)), y + ((h - dh) / 2) * (1 + (ph.oy || 0)), dw, dh);
  } else {
    const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, dark ? 'rgba(255,255,255,.14)' : GC.b100); g.addColorStop(1, dark ? 'rgba(255,255,255,.05)' : GC.b50);
    c.fillStyle = g; c.fillRect(x, y, w, h);
    const cx = x + w / 2, cy = y + h / 2 - 10, s = Math.min(w, h) * 0.16; c.strokeStyle = dark ? 'rgba(255,255,255,.55)' : GC.b400; c.lineWidth = Math.max(3, s * 0.09);
    rr(c, cx - s, cy - s * 0.62, s * 2, s * 1.4, s * 0.25); c.stroke(); c.beginPath(); c.arc(cx, cy + s * 0.08, s * 0.38, 0, 7); c.stroke();
    setF(c, '700', Math.max(18, s * 0.42)); c.fillStyle = dark ? 'rgba(255,255,255,.7)' : GC.b600; c.textAlign = 'center'; c.fillText(`Foto ${idx + 1}`, cx, cy + s * 1.35); c.textAlign = 'left';
  }
  c.restore();
}
/* ikon garis sederhana */
function ico(c, kind, cx, cy, s, col) {
  c.save(); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = s * 0.11; c.lineCap = 'round'; c.lineJoin = 'round';
  if (kind === 'users') { c.beginPath(); c.arc(cx - s * 0.12, cy - s * 0.18, s * 0.2, 0, 7); c.stroke(); c.beginPath(); c.arc(cx - s * 0.12, cy + s * 0.5, s * 0.42, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); c.beginPath(); c.arc(cx + s * 0.3, cy - s * 0.1, s * 0.15, 0, 7); c.stroke(); c.beginPath(); c.arc(cx + s * 0.32, cy + s * 0.45, s * 0.3, Math.PI * 1.2, Math.PI * 1.75); c.stroke(); }
  if (kind === 'clock') { c.beginPath(); c.arc(cx, cy, s * 0.42, 0, 7); c.stroke(); c.beginPath(); c.moveTo(cx, cy - s * 0.24); c.lineTo(cx, cy); c.lineTo(cx + s * 0.18, cy + s * 0.1); c.stroke(); }
  if (kind === 'pin') { c.beginPath(); c.arc(cx, cy - s * 0.1, s * 0.3, Math.PI * 0.85, Math.PI * 2.15); c.lineTo(cx, cy + s * 0.45); c.closePath(); c.stroke(); c.beginPath(); c.arc(cx, cy - s * 0.1, s * 0.1, 0, 7); c.fill(); }
  if (kind === 'book') { c.beginPath(); c.moveTo(cx, cy - s * 0.28); c.quadraticCurveTo(cx - s * 0.25, cy - s * 0.4, cx - s * 0.45, cy - s * 0.3); c.lineTo(cx - s * 0.45, cy + s * 0.34); c.quadraticCurveTo(cx - s * 0.25, cy + s * 0.24, cx, cy + s * 0.36); c.quadraticCurveTo(cx + s * 0.25, cy + s * 0.24, cx + s * 0.45, cy + s * 0.34); c.lineTo(cx + s * 0.45, cy - s * 0.3); c.quadraticCurveTo(cx + s * 0.25, cy - s * 0.4, cx, cy - s * 0.28); c.lineTo(cx, cy + s * 0.36); c.stroke(); }
  if (kind === 'head') { c.beginPath(); c.arc(cx, cy + s * 0.05, s * 0.38, Math.PI, 0); c.stroke(); rr(c, cx - s * 0.46, cy + s * 0.02, s * 0.2, s * 0.36, s * 0.07); c.fill(); rr(c, cx + s * 0.26, cy + s * 0.02, s * 0.2, s * 0.36, s * 0.07); c.fill(); }
  if (kind === 'monitor') { rr(c, cx - s * 0.44, cy - s * 0.34, s * 0.88, s * 0.58, s * 0.08); c.stroke(); c.beginPath(); c.moveTo(cx - s * 0.16, cy + s * 0.42); c.lineTo(cx + s * 0.16, cy + s * 0.42); c.moveTo(cx, cy + s * 0.24); c.lineTo(cx, cy + s * 0.42); c.stroke(); }
  if (kind === 'sun') { c.beginPath(); c.arc(cx, cy + s * 0.12, s * 0.22, Math.PI, 0); c.stroke(); c.beginPath(); c.moveTo(cx - s * 0.46, cy + s * 0.14); c.lineTo(cx + s * 0.46, cy + s * 0.14); for (let a = 0; a < 5; a++) { const t = Math.PI + (a * Math.PI) / 4; c.moveTo(cx + Math.cos(t) * s * 0.32, cy + s * 0.12 + Math.sin(t) * s * 0.32); c.lineTo(cx + Math.cos(t) * s * 0.46, cy + s * 0.12 + Math.sin(t) * s * 0.46); } c.stroke(); }
  c.restore();
}

/* ---------- latar ---------- */
function bgPagi(c, W, H, T) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#06163A'); g.addColorStop(0.34, GC.b900); g.addColorStop(0.72, GC.b700); g.addColorStop(1, GC.b500); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const r = c.createRadialGradient(W * 0.82, T * 0.9, 10, W * 0.82, T * 0.9, W * 0.62); r.addColorStop(0, 'rgba(227,236,253,.42)'); r.addColorStop(0.45, 'rgba(141,182,249,.16)'); r.addColorStop(1, 'rgba(141,182,249,0)'); c.fillStyle = r; c.fillRect(0, 0, W, H);
  const rand = rnd(7); for (let i = 0; i < 80; i++) { const x = rand() * W, y = rand() * H * 0.42, s = 0.8 + rand() * 2.2; c.globalAlpha = 0.15 + rand() * 0.6 * (1 - y / (H * 0.42)); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  c.save(); c.globalAlpha = 0.055; setF(c, '700', W * 0.34, FA); c.fillStyle = '#fff'; c.textAlign = 'right'; c.direction = 'rtl'; c.fillText('اِسْتِمَاع', W * 1.06, H * 0.27); c.restore();
  for (let k = 0; k < 3; k++) { c.beginPath(); const y0 = H - (k + 1) * (H * 0.03); c.moveTo(0, H); c.lineTo(0, y0); for (let x = 0; x <= W; x += 20) c.lineTo(x, y0 + Math.sin(x / (150 + k * 40) + k) * 18); c.lineTo(W, H); c.closePath(); c.fillStyle = `rgba(255,255,255,${0.05 + k * 0.025})`; c.fill(); }
}
function bgSore(c, W, H, T) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.55, GC.b50); g.addColorStop(1, '#D3E2FD'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(29,91,214,.09)'; for (let y = 18; y < H; y += 36) for (let x = 18; x < W; x += 36) { c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); }
  const b = c.createLinearGradient(W * 0.55, 0, W, T * 2.4); b.addColorStop(0, GC.b500); b.addColorStop(1, GC.b800); c.fillStyle = b; c.beginPath(); c.arc(W + 40, -T * 0.4, T * 1.95, 0, 7); c.fill();
  c.strokeStyle = 'rgba(47,116,240,.25)'; c.lineWidth = 3; c.beginPath(); c.arc(W + 40, -T * 0.4, T * 2.3, 0, 7); c.stroke();
  c.fillStyle = 'rgba(47,116,240,.12)'; c.beginPath(); c.arc(-60, H * 0.52, 190, 0, 7); c.fill();
  const f = c.createLinearGradient(0, H - T, 0, H); f.addColorStop(0, GC.b600); f.addColorStop(1, GC.b900);
  c.beginPath(); c.moveTo(0, H); c.lineTo(0, H - T * 0.5); c.bezierCurveTo(W * 0.3, H - T * 0.95, W * 0.62, H - T * 0.15, W, H - T * 0.6); c.lineTo(W, H); c.closePath(); c.fillStyle = f; c.fill();
}

/* ---------- komposisi ---------- */
async function galDraw(cv, s, { guides = false } = {}) {
  const [W, H, T] = GSIZE[s.size]; const story = s.size === 'story'; const P = s.tpl === 'pagi';
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const c = cv.getContext('2d'); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  const L = 84, R = W - 84, B = H - T, CW = R - L; const K = GAL_KIND[s.kind] || GAL_KIND[P ? 'istima' : 'kursus'];
  const col = P ? { t: '#fff', k: GC.b300, d: GC.b100, cap: GC.b100, foot: GC.b300 } : { t: GC.b900, k: GC.b600, d: GC.b700, cap: '#33465F', foot: GC.b700 };
  (P ? bgPagi : bgSore)(c, W, H, T);
  const rects = [];
  // kepala: logo + nama lab + chip
  let y = T; const LG = story ? 76 : 64; const logo = await galLogo();
  c.save(); rr(c, L, y, LG, LG, LG * 0.26); c.fillStyle = '#fff'; c.shadowColor = 'rgba(7,27,61,.25)'; c.shadowBlur = 18; c.fill(); c.restore();
  if (logo) { c.save(); rr(c, L, y, LG, LG, LG * 0.26); c.clip(); c.drawImage(logo, L, y, LG, LG); c.restore(); }
  setF(c, '800', story ? 25 : 22, FJ, 2.5); c.fillStyle = col.t; c.fillText('LANGUAGE LABORATORY', L + LG + 18, y + LG * 0.45);
  setF(c, '600', story ? 21 : 19); c.fillStyle = col.k; c.fillText('Lab. Komputer & Bahasa', L + LG + 18, y + LG * 0.86);
  const chip = K.chip; setF(c, '800', story ? 22 : 20, FJ, 2); const cw = c.measureText(chip).width + 74, ch = story ? 52 : 46, cx0 = R - cw, cy0 = y + (LG - ch) / 2;
  rr(c, cx0, cy0, cw, ch, ch / 2); c.fillStyle = P ? 'rgba(255,255,255,.14)' : '#fff'; c.fill(); c.strokeStyle = P ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.0)'; c.lineWidth = 2; c.stroke();
  ico(c, P ? 'sun' : 'monitor', cx0 + 30, cy0 + ch / 2, 30, P ? GC.b200 : GC.b600);
  c.fillStyle = P ? '#fff' : GC.b700; c.fillText(chip, cx0 + 54, cy0 + ch / 2 + 8);
  y += LG + (story ? 66 : 40);
  // kicker + aksen Arab
  setF(c, '800', story ? 23 : 20, FJ, 4); c.fillStyle = col.k; c.fillText('GALERI KEGIATAN', L, y);
  c.save(); setF(c, '600', story ? 34 : 30, FA); c.direction = 'rtl'; c.textAlign = 'right'; c.fillStyle = P ? GC.b200 : GC.b500; c.fillText(K.ar, R, y + 4); c.restore();
  y += story ? 22 : 16;
  // judul
  const tSize = story ? 82 : 64; setF(c, '700', tSize, FP); let lines = wrapT(c, s.title || 'Galeri Kegiatan', CW, story ? 2 : 1);
  const ts = Math.min(...lines.map((ln) => fitF(c, ln, CW, tSize, 44, '700', FP))); setF(c, '700', ts, FP); lines = wrapT(c, s.title || 'Galeri Kegiatan', CW, story ? 2 : 1);
  c.fillStyle = col.t; lines.forEach((ln) => { y += ts * 1.1; c.fillText(ln, L, y); });
  y += story ? 52 : 42; const dl = [s.date, s.time].filter(Boolean).join('  ·  ');
  fitF(c, dl, CW, story ? 31 : 27, 20, '700'); c.fillStyle = col.d; c.fillText(dl, L, y);
  y += story ? 34 : 24;
  // pita hias: gelombang suara (pagi) / tombol keyboard (sore)
  const bandH = story ? 56 : 44;
  if (P) {
    ico(c, 'head', L + bandH / 2, y + bandH / 2, bandH * 0.95, GC.b200);
    const x0 = L + bandH + 18, n = Math.floor((R - x0) / 14), rand = rnd(11);
    for (let i = 0; i < n; i++) { const h = Math.max(6, bandH * (0.18 + 0.82 * Math.abs(Math.sin(i * 0.42) * Math.cos(i * 0.11)) * (0.6 + rand() * 0.4))); const gx = x0 + i * 14; const gg = c.createLinearGradient(0, y, 0, y + bandH); gg.addColorStop(0, GC.b300); gg.addColorStop(1, '#fff'); c.fillStyle = gg; c.globalAlpha = 0.35 + 0.65 * (1 - i / n); rr(c, gx, y + (bandH - h) / 2, 7, h, 3.5); c.fill(); }
    c.globalAlpha = 1;
  } else {
    const keys = ['L', 'A', 'B', 'ع', 'ب', '↵']; const kw = bandH; let kx = L;
    keys.forEach((k, i) => { c.save(); rr(c, kx, y + 4, kw, kw - 4, 12); c.fillStyle = GC.b200; c.fill(); rr(c, kx, y, kw, kw - 6, 12); c.fillStyle = i === 5 ? GC.b600 : '#fff'; c.fill(); c.strokeStyle = GC.b200; c.lineWidth = 2; c.stroke();
      setF(c, '800', kw * 0.42, /[؀-ۿ]/.test(k) ? FA : FJ); c.fillStyle = i === 5 ? '#fff' : GC.b700; c.textAlign = 'center'; c.fillText(k, kx + kw / 2, y + kw * 0.62); c.restore(); kx += kw + 10; });
    c.strokeStyle = GC.b200; c.lineWidth = 3; c.setLineDash([2, 10]); c.lineCap = 'round'; c.beginPath(); c.moveTo(kx + 10, y + bandH / 2); c.lineTo(R - 26, y + bandH / 2); c.stroke(); c.setLineDash([]);
    c.fillStyle = GC.b600; rr(c, R - 14, y + bandH * 0.18, 8, bandH * 0.64, 3); c.fill();
  }
  const Y1 = y + bandH + (story ? 34 : 24);
  // bagian bawah dihitung dari batas aman bawah ke atas
  let yb = B; const footS = story ? 22 : 20; yb -= footS + 4; const footY = B - 6;
  setF(c, 'italic 500', story ? 27 : 23); const capLines = s.caption ? wrapT(c, s.caption, CW, story ? 2 : 1) : []; const capLH = story ? 38 : 32;
  if (capLines.length) yb -= 16 + capLines.length * capLH; const capY = yb + 16;
  const matH = s.materi ? (story ? 96 : 80) : 0; if (matH) yb -= matH + 18; const matY = yb + 18;
  const stats = [['users', s.hadir, 'Kehadiran'], ['clock', s.time, 'Waktu'], ['pin', s.place, 'Tempat']].filter((x) => x[1]);
  const stH = story ? 112 : 96; if (stats.length) yb -= stH + 22; const stY = yb + 22;
  const Y2 = yb - (story ? 6 : 0);
  // foto
  const GAP = story ? 22 : 18, AH = Y2 - Y1;
  if (P) {
    const hh = Math.round((AH - GAP) * 0.6), sh = AH - GAP - hh, sw = (CW - 2 * GAP) / 3;
    const cells = [[L, Y1, CW, hh, 34], ...[0, 1, 2].map((i) => [L + i * (sw + GAP), Y1 + hh + GAP, sw, sh, 26])];
    cells.forEach(([x, yy, w, h, r], i) => {
      c.save(); c.shadowColor = 'rgba(3,12,32,.45)'; c.shadowBlur = 30; c.shadowOffsetY = 10; rr(c, x, yy, w, h, r); c.fillStyle = '#fff'; c.fill(); c.restore();
      photo(c, s.photos[i], x + 6, yy + 6, w - 12, h - 12, r - 5, i, false); rects.push([x + 6, yy + 6, w - 12, h - 12]);
    });
    // label kecil di foto utama
    const lab = 'DOKUMENTASI'; setF(c, '800', story ? 18 : 16, FJ, 3); const lw = c.measureText(lab).width + 32; rr(c, L + 24, Y1 + 24, lw, 38, 19); c.fillStyle = 'rgba(7,27,61,.62)'; c.fill(); c.fillStyle = '#fff'; c.fillText(lab, L + 40, Y1 + 50);
  } else {
    const ww = (CW - GAP) / 2, wh = (AH - GAP) / 2, bar = story ? 38 : 32;
    [0, 1, 2, 3].forEach((i) => {
      const x = L + (i % 2) * (ww + GAP), yy = Y1 + Math.floor(i / 2) * (wh + GAP);
      c.save(); c.shadowColor = 'rgba(15,58,125,.22)'; c.shadowBlur = 30; c.shadowOffsetY = 12; rr(c, x, yy, ww, wh, 22); c.fillStyle = '#fff'; c.fill(); c.restore();
      c.save(); rr(c, x, yy, ww, wh, 22); c.clip(); const tb = c.createLinearGradient(x, 0, x + ww, 0); tb.addColorStop(0, GC.b700); tb.addColorStop(1, GC.b500); c.fillStyle = tb; c.fillRect(x, yy, ww, bar); c.restore();
      [GC.b200, GC.b300, '#fff'].forEach((dc, k) => { c.fillStyle = dc; c.beginPath(); c.arc(x + 22 + k * 20, yy + bar / 2, 6, 0, 7); c.fill(); });
      setF(c, '700', story ? 17 : 15, FJ, 1); c.fillStyle = 'rgba(255,255,255,.9)'; c.textAlign = 'right'; c.fillText(`sesi-0${i + 1}.jpg`, x + ww - 18, yy + bar / 2 + 6); c.textAlign = 'left';
      photo(c, s.photos[i], x + 6, yy + bar + 6, ww - 12, wh - bar - 12, 16, i, false); rects.push([x + 6, yy + bar + 6, ww - 12, wh - bar - 12]);
    });
  }
  // kartu info
  if (stats.length) {
    const g2 = 18, sw = (CW - g2 * (stats.length - 1)) / stats.length;
    stats.forEach(([ic, v, lb], i) => {
      const x = L + i * (sw + g2);
      c.save(); if (!P) { c.shadowColor = 'rgba(15,58,125,.12)'; c.shadowBlur = 20; c.shadowOffsetY = 6; }
      rr(c, x, stY, sw, stH, 22); c.fillStyle = P ? 'rgba(255,255,255,.1)' : '#fff'; c.fill(); c.restore();
      rr(c, x, stY, sw, stH, 22); c.strokeStyle = P ? 'rgba(255,255,255,.24)' : GC.b100; c.lineWidth = 2; c.stroke();
      const ic0 = story ? 50 : 42; c.fillStyle = P ? 'rgba(255,255,255,.14)' : GC.b50; c.beginPath(); c.arc(x + 22 + ic0 / 2, stY + stH / 2, ic0 / 2, 0, 7); c.fill();
      ico(c, ic, x + 22 + ic0 / 2, stY + stH / 2, ic0 * 0.72, P ? '#fff' : GC.b600);
      const tx = x + 22 + ic0 + 14, tw = sw - (tx - x) - 16;
      setF(c, '700', story ? 17 : 15, FJ, 1.5); c.fillStyle = P ? GC.b200 : GC.muted; c.fillText(lb.toUpperCase(), tx, stY + stH * 0.4);
      fitF(c, v, tw, story ? 27 : 23, 15, '800'); c.fillStyle = P ? '#fff' : GC.b900; let vv = v; while (c.measureText(vv).width > tw && vv.length > 3) vv = vv.slice(0, -2) + '…'; c.fillText(vv, tx, stY + stH * 0.74);
    });
  }
  if (matH) {
    const mg = c.createLinearGradient(L, 0, R, 0);
    if (P) { mg.addColorStop(0, '#fff'); mg.addColorStop(1, GC.b100); } else { mg.addColorStop(0, GC.b700); mg.addColorStop(1, GC.b500); }
    rr(c, L, matY, CW, matH, 22); c.fillStyle = mg; c.fill();
    ico(c, 'book', L + 46, matY + matH / 2, story ? 40 : 34, P ? GC.b600 : '#fff');
    setF(c, '800', story ? 17 : 15, FJ, 2); c.fillStyle = P ? GC.b600 : GC.b200; c.fillText('MATERI', L + 84, matY + matH * 0.4);
    fitF(c, s.materi, CW - 110, story ? 30 : 26, 18, '800'); c.fillStyle = P ? GC.b900 : '#fff'; let mv = s.materi; while (c.measureText(mv).width > CW - 110 && mv.length > 3) mv = mv.slice(0, -2) + '…'; c.fillText(mv, L + 84, matY + matH * 0.76);
  }
  if (capLines.length) { setF(c, 'italic 500', story ? 27 : 23); c.fillStyle = col.cap; capLines.forEach((ln, i) => c.fillText(ln, L, capY + capLH * (i + 0.78))); }
  setF(c, '700', footS, FJ, 1); c.fillStyle = col.foot; const ft = s.footer || ''; fitF(c, ft, CW - 40, footS, 14, '700', FJ, 1);
  c.fillStyle = P ? GC.b300 : GC.b500; c.beginPath(); c.arc(L + 6, footY - footS * 0.32, 6, 0, 7); c.fill(); c.fillStyle = col.foot; c.fillText(ft, L + 22, footY);
  if (guides) { c.save(); c.strokeStyle = 'rgba(255,0,80,.7)'; c.lineWidth = 2; c.setLineDash([10, 8]); c.strokeRect(L, T, CW, B - T); c.restore(); }
  return rects;
}

/* ---------- halaman ---------- */
async function galLoadFile(file) {
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { bmp = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); }); }
  const M = 2200; const big = Math.max(bmp.width, bmp.height);
  if (big > M && window.createImageBitmap) { const k = M / big; try { const sm = await createImageBitmap(bmp, { resizeWidth: Math.round(bmp.width * k), resizeHeight: Math.round(bmp.height * k), resizeQuality: 'high' }); bmp.close && bmp.close(); bmp = sm; } catch { /* pakai ukuran asli */ } }
  return { img: bmp, z: 1, ox: 0, oy: 0, name: file.name };
}

route(/^\/admin\/gallery(?:\?(.*))?$/, async (qs = '') => {
  if (!needAdmin()) return; await loadAdm();
  const P = new URLSearchParams(qs || '');
  admShell('gallery', 'Galeri acara', spinner(), '<button class="btn ghost sm" id="gJpg">⬇️ JPG</button><button class="btn sm" id="gPng">⬇️ Unduh PNG</button>');
  const [evs, cfg] = await Promise.all([admRpc('lab_admin_att_events', { p_from: isoD(new Date(Date.now() - 180 * 864e5)), p_to: isoD(new Date(Date.now() + 30 * 864e5)) }).catch(() => []), admRpc('lab_admin_settings').catch(() => ({}))]);
  const place0 = (cfg && (cfg.cert_place?.value ?? cfg.cert_place)) || 'Pondok Modern Gontor Kampus 3';
  let pref = {}; try { pref = JSON.parse(localStorage.getItem('lab_gal') || '{}'); } catch { /* */ }
  const s = { tpl: 'pagi', kind: 'istima', size: pref.size || 'story', title: "Istima' Pagi", date: dLong(isoD(new Date())), time: '04.45–06.00 WIB', place: 'Laboratorium Bahasa', hadir: '', materi: '', caption: GAL_KIND.istima.cap, footer: pref.footer || place0, photos: [null, null, null, null], ev: '' };
  const fromEvent = (e) => {
    s.ev = String(e.id); s.kind = e.kind; s.tpl = e.kind === 'istima' ? 'pagi' : 'sore';
    s.title = e.title; s.date = dLong(e.event_date); s.time = e.starts ? `${hm(e.starts)}${e.ends ? '–' + hm(e.ends) : ''} WIB` : '';
    s.place = e.place || 'Laboratorium Bahasa'; s.hadir = e.n ? `${e.hadir} dari ${e.n} santri` : ''; s.caption = (GAL_KIND[e.kind] || GAL_KIND.lainnya).cap;
  };
  const ev0 = evs.find((e) => String(e.id) === P.get('event')); if (ev0) fromEvent(ev0);
  body().innerHTML = `<div class="gal-wrap">
    <div class="gal-prev"><div class="gal-cv"><canvas id="gCv"></canvas></div>
      <p class="muted gal-hint">Geser foto di pratinjau untuk mengatur posisinya. Kotak foto yang masih kosong bisa diketuk untuk memilih foto.</p>
      <div class="row gal-dl"><button class="btn ghost sm" id="gShare" hidden>📤 Bagikan</button><label class="gal-guide"><input type="checkbox" id="gGuide"> Tampilkan zona aman</label></div></div>
    <div class="gal-form">
      <div class="card"><label class="f">Kegiatan<select class="inp" id="gEv"><option value="">– Isi manual –</option>${evs.map((e) => `<option value="${e.id}">${dShort(e.event_date)} · ${esc(e.title)}${e.wave_name ? ' · ' + esc(e.wave_name) : ''}</option>`).join('')}</select></label>
        <div class="gal-opts mt16"><div><div class="lbl-s">Template</div><div class="gal-seg" id="gTpl"><button data-v="pagi"><i class="sw pagi"></i>Istima' pagi</button><button data-v="sore"><i class="sw sore"></i>Kursus sore</button></div></div>
          <div><div class="lbl-s">Ukuran</div><div class="gal-seg" id="gSize"><button data-v="story"><i class="rt r916"></i>9:16 · 1080×1920</button><button data-v="p34"><i class="rt r34"></i>3:4 · 1080×1440</button></div></div></div></div>
      <div class="card"><div class="row between mb8"><b>Foto (4)</b><label class="btn ghost sm" style="cursor:pointer">📂 Pilih beberapa sekaligus<input type="file" id="gMulti" accept="image/*" multiple hidden></label></div>
        <div class="gal-ph" id="gPh"></div><p class="muted mt8" style="font-size:12.5px">Foto bisa diambil dari galeri HP atau folder laptop. ${'Template pagi: foto 1 menjadi foto utama yang besar.'}</p></div>
      <div class="card col"><b>Teks</b>
        <label class="f">Judul<input class="inp" data-k="title"></label>
        <div class="grid g2"><label class="f">Hari, tanggal<input class="inp" data-k="date"></label><label class="f">Waktu<input class="inp" data-k="time"></label></div>
        <div class="grid g2"><label class="f">Tempat<input class="inp" data-k="place"></label><label class="f">Kehadiran<input class="inp" data-k="hadir" placeholder="mis. 32 dari 35 santri"></label></div>
        <label class="f">Materi<input class="inp" data-k="materi" placeholder="mis. Stage 4 · Dictation: Daily Activities"></label>
        <label class="f">Keterangan singkat<textarea class="inp" rows="2" data-k="caption"></textarea></label>
        <label class="f">Baris bawah<input class="inp" data-k="footer"></label></div>
    </div></div>
    <input type="file" id="gOne" accept="image/*" hidden>`;
  const cv = $('#gCv'); let rects = []; let busy = false, again = false;
  const draw = async () => { if (busy) { again = true; return; } busy = true; try { rects = await galDraw(cv, s, { guides: $('#gGuide').checked }); } finally { busy = false; } if (again) { again = false; draw(); } };
  const save = () => { try { localStorage.setItem('lab_gal', JSON.stringify({ size: s.size, footer: s.footer })); } catch { /* */ } };
  const fill = () => { $$('[data-k]', body()).forEach((i) => { i.value = s[i.dataset.k] || ''; }); $$('#gTpl button').forEach((b) => b.classList.toggle('on', b.dataset.v === s.tpl)); $$('#gSize button').forEach((b) => b.classList.toggle('on', b.dataset.v === s.size)); $('#gEv').value = s.ev; };
  const tiles = () => {
    $('#gPh').innerHTML = s.photos.map((p, i) => `<div class="gal-tile ${p ? 'has' : ''}" data-i="${i}"><div class="gal-th" data-pick="${i}">${p ? '' : `<span>＋</span><small>Foto ${i + 1}${s.tpl === 'pagi' && i === 0 ? ' · utama' : ''}</small>`}</div>
      ${p ? `<div class="gal-tl"><input type="range" min="1" max="3" step="0.05" value="${p.z}" data-z="${i}" title="Perbesar"><div class="row" style="gap:4px"><button class="ic" data-mv="${i}" data-d="-1" ${i ? '' : 'disabled'} title="Geser ke kiri">◀</button><button class="ic" data-mv="${i}" data-d="1" ${i < 3 ? '' : 'disabled'} title="Geser ke kanan">▶</button><button class="ic" data-rm="${i}" title="Hapus">✕</button></div></div>` : ''}</div>`).join('');
    s.photos.forEach((p, i) => { if (!p) return; const th = $(`[data-pick="${i}"]`); const cc = document.createElement('canvas'); cc.width = 240; cc.height = 180; const x = cc.getContext('2d'); const k = Math.max(240 / p.img.width, 180 / p.img.height); x.drawImage(p.img, (240 - p.img.width * k) / 2, (180 - p.img.height * k) / 2, p.img.width * k, p.img.height * k); th.appendChild(cc); });
    $$('[data-pick]').forEach((el) => { el.onclick = () => pick(Number(el.dataset.pick)); });
    $$('[data-z]').forEach((el) => { el.oninput = () => { s.photos[el.dataset.z].z = Number(el.value); draw(); }; });
    $$('[data-rm]').forEach((el) => { el.onclick = () => { s.photos[el.dataset.rm] = null; tiles(); draw(); }; });
    $$('[data-mv]').forEach((el) => { el.onclick = () => { const i = Number(el.dataset.mv), j = i + Number(el.dataset.d); [s.photos[i], s.photos[j]] = [s.photos[j], s.photos[i]]; tiles(); draw(); }; });
  };
  let target = 0;
  const pick = (i) => { target = i; $('#gOne').value = ''; $('#gOne').click(); };
  const load = async (files, start) => {
    let i = start; const free = () => { while (i < 4 && s.photos[i] && start === -1) i++; return i; };
    if (start === -1) i = 0;
    for (const f of files) {
      const at = start === -1 ? free() : i; if (at > 3) break;
      try { s.photos[at] = await galLoadFile(f); } catch { toast(`${f.name} tidak bisa dibuka. Format HEIC dari iPhone: ubah dulu ke JPG, atau atur kamera ke "Paling Kompatibel".`, 'bad'); }
      if (start !== -1) break; i = at + 1;
    }
    tiles(); draw();
  };
  $('#gOne').onchange = (e) => e.target.files[0] && load([e.target.files[0]], target);
  $('#gMulti').onchange = (e) => { const fs = [...e.target.files]; if (fs.length > 4) toast('Hanya 4 foto pertama yang dipakai.'); load(fs.slice(0, 4), -1); e.target.value = ''; };
  $('#gEv').onchange = (e) => { const ev = evs.find((x) => String(x.id) === e.target.value); if (ev) fromEvent(ev); else s.ev = ''; fill(); tiles(); draw(); };
  $$('#gTpl button').forEach((b) => { b.onclick = () => { const wasDef = Object.values(GAL_KIND).some((k) => k.cap === s.caption); s.tpl = b.dataset.v; if (s.tpl === 'pagi' && s.kind !== 'istima') s.kind = 'istima'; if (s.tpl === 'sore' && s.kind === 'istima') s.kind = 'kursus'; if (wasDef) s.caption = GAL_KIND[s.kind].cap; fill(); tiles(); draw(); }; });
  $$('#gSize button').forEach((b) => { b.onclick = () => { s.size = b.dataset.v; save(); fill(); draw(); }; });
  $$('[data-k]', body()).forEach((i) => { i.oninput = () => { s[i.dataset.k] = i.value; if (i.dataset.k === 'footer') save(); draw(); }; });
  $('#gGuide').onchange = draw;
  // geser foto langsung di pratinjau
  const toCv = (ev) => { const b = cv.getBoundingClientRect(); return [((ev.clientX - b.left) * cv.width) / b.width, ((ev.clientY - b.top) * cv.height) / b.height]; };
  const hit = (x, y) => rects.findIndex(([rx, ry, rw, rh]) => x >= rx && x <= rx + rw && y >= ry && y <= ry + rh);
  let drag = null;
  cv.onpointerdown = (ev) => { const [x, y] = toCv(ev); const i = hit(x, y); if (i < 0) return; if (!s.photos[i]) { pick(i); return; } drag = { i, x, y, moved: false }; cv.setPointerCapture(ev.pointerId); };
  cv.onpointermove = (ev) => {
    if (!drag) return; const [x, y] = toCv(ev); const p = s.photos[drag.i]; const [, , w, h] = rects[drag.i];
    const sc = Math.max(w / p.img.width, h / p.img.height) * p.z, dw = p.img.width * sc, dh = p.img.height * sc;
    if (dw > w + 1) p.ox = Math.max(-1, Math.min(1, p.ox + (x - drag.x) / ((w - dw) / 2)));
    if (dh > h + 1) p.oy = Math.max(-1, Math.min(1, p.oy + (y - drag.y) / ((h - dh) / 2)));
    drag.x = x; drag.y = y; drag.moved = true; draw();
  };
  cv.onpointerup = cv.onpointercancel = () => { drag = null; };
  cv.addEventListener('wheel', (ev) => { const [x, y] = toCv(ev); const i = hit(x, y); if (i < 0 || !s.photos[i]) return; ev.preventDefault(); const p = s.photos[i]; p.z = Math.max(1, Math.min(3, p.z * (ev.deltaY < 0 ? 1.06 : 0.94))); const r = $(`[data-z="${i}"]`); if (r) r.value = p.z; draw(); }, { passive: false });
  // unduh / bagikan
  const exportBlob = async (type) => {
    const n = s.photos.filter(Boolean).length; if (n < 4 && !(await confirmBox(`Baru ${n} dari 4 foto. Kotak kosong akan tampil sebagai tempat foto. Tetap unduh?`, 'Tetap unduh'))) return null;
    const out = document.createElement('canvas'); await galDraw(out, s);
    return new Promise((ok) => out.toBlob(ok, type, 0.92));
  };
  const fname = (ext) => `galeri-${(s.title || 'kegiatan').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${s.size === 'story' ? '9x16' : '3x4'}.${ext}`;
  $('#gPng').onclick = async () => { const b = await exportBlob('image/png'); if (b) download(fname('png'), b, 'image/png'); };
  $('#gJpg').onclick = async () => { const b = await exportBlob('image/jpeg'); if (b) download(fname('jpg'), b, 'image/jpeg'); };
  if (navigator.canShare && navigator.canShare({ files: [new File([''], 'x.png', { type: 'image/png' })] })) {
    $('#gShare').hidden = false;
    $('#gShare').onclick = async () => { const b = await exportBlob('image/jpeg'); if (!b) return; try { await navigator.share({ files: [new File([b], fname('jpg'), { type: 'image/jpeg' })], title: s.title }); } catch { /* dibatalkan */ } };
  }
  await galFonts(); fill(); tiles(); draw();
});
