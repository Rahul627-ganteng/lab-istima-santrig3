/* Language Laboratory — personalisasi profil: foto/avatar, hobi, bahasa kegemaran, target, moto.
   Foto dikompres di peramban (320 px + thumbnail 72 px) lalu langsung tampil; admin bisa menghapusnya. */
'use strict';

/* =====================================================================
   1. SET AVATAR (SVG bergaya 3D)
   ===================================================================== */
const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))))); return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join(''); };
const avBg = (id, a, b) => `<linearGradient id="${id}bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><radialGradient id="${id}gl" cx=".32" cy=".18" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/></radialGradient>`;
const avFrame = (id) => `<circle cx="32" cy="32" r="32" fill="url(#${id}bg)"/><circle cx="32" cy="32" r="32" fill="url(#${id}gl)"/>`;
const avWrap = (id, defs, body) => `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${defs}</defs><clipPath id="${id}cp"><circle cx="32" cy="32" r="32"/></clipPath><g clip-path="url(#${id}cp)">${avFrame(id)}${body}</g></svg>`;

// santri putra: peci/kopiah, baju koko, opsi kacamata & headset
function avSantri(id, o) {
  const sk = o.skin; const skL = shade(sk, 0.28); const skD = shade(sk, -0.18);
  const cap = o.cap === 'white' ? ['#FFFFFF', '#D9DEE8'] : ['#3A3F4B', '#0E1118'];
  const shirt = o.shirt; const shD = shade(shirt, -0.22);
  const defs = avBg(id, o.bg[0], o.bg[1]) +
    `<radialGradient id="${id}f" cx=".42" cy=".36" r=".72"><stop offset="0" stop-color="${skL}"/><stop offset="1" stop-color="${sk}"/></radialGradient>` +
    `<linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cap[0]}"/><stop offset="1" stop-color="${cap[1]}"/></linearGradient>` +
    `<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(shirt, 0.15)}"/><stop offset="1" stop-color="${shD}"/></linearGradient>`;
  const glasses = o.glasses ? `<g fill="none" stroke="#1F2B44" stroke-width="1.5"><rect x="21.5" y="28" width="9.5" height="7.5" rx="3.2" fill="#fff" fill-opacity=".18"/><rect x="33" y="28" width="9.5" height="7.5" rx="3.2" fill="#fff" fill-opacity=".18"/><path d="M31 31 h2"/></g>` : '';
  const headset = o.headset ? `<path d="M17 31 C16 14 48 14 47 31" fill="none" stroke="${o.headset}" stroke-width="3.2" stroke-linecap="round"/><rect x="13.5" y="27" width="7" height="11" rx="3.4" fill="${o.headset}"/><rect x="43.5" y="27" width="7" height="11" rx="3.4" fill="${o.headset}"/><path d="M17 37 C18 43 22 44 26 43.5" fill="none" stroke="${o.headset}" stroke-width="1.8" stroke-linecap="round"/><circle cx="26.5" cy="43.4" r="1.9" fill="${o.headset}"/>` : '';
  const brow = o.brow || '#2B1D16';
  return avWrap(id, defs, `
<path d="M8 66 C9 52 19 46 32 46 C45 46 55 52 56 66 Z" fill="url(#${id}s)"/>
<path d="M25.5 46.5 C28 50.5 36 50.5 38.5 46.5 L37.6 45 C35 47.6 29 47.6 26.4 45 Z" fill="${o.collar || shD}"/>
<path d="M32 49.5 V64" stroke="${o.collar || shD}" stroke-width="1.6"/><circle cx="32" cy="53.5" r=".9" fill="${o.collar || shD}"/><circle cx="32" cy="58" r=".9" fill="${o.collar || shD}"/>
<rect x="27.6" y="38.5" width="8.8" height="9" rx="4" fill="${skD}"/>
<ellipse cx="18.6" cy="31.5" rx="3" ry="4" fill="${sk}"/><ellipse cx="45.4" cy="31.5" rx="3" ry="4" fill="${sk}"/>
<ellipse cx="32" cy="30.5" rx="13.6" ry="14.6" fill="url(#${id}f)"/>
<path d="M18.6 24.5 C19 21 21 20 23 20 L23 26 C21 26 19.5 26.5 18.6 27.5 Z M45.4 24.5 C45 21 43 20 41 20 L41 26 C43 26 44.5 26.5 45.4 27.5 Z" fill="#1B1410"/>
<path d="M18.2 24.8 L19.6 12.6 C26 9.6 38 9.6 44.4 12.6 L45.8 24.8 C38 22.6 26 22.6 18.2 24.8 Z" fill="url(#${id}c)"/>
<ellipse cx="32" cy="12.2" rx="12.4" ry="2.6" fill="${o.cap === 'white' ? '#FFFFFF' : '#4A505E'}"/>
${o.cap === 'white' ? `<path d="M20 18 C27 16.6 37 16.6 44 18" fill="none" stroke="#C9D2E3" stroke-width="1" stroke-dasharray="1.6 1.6"/>` : `<path d="M21 14.6 C25 13.6 29 13.4 31 13.5" stroke="#fff" stroke-opacity=".22" stroke-width="1.4" stroke-linecap="round"/>`}
<path d="M23.6 27 C25 25.8 27.4 25.8 28.8 26.8 M35.2 26.8 C36.6 25.8 39 25.8 40.4 27" fill="none" stroke="${brow}" stroke-width="1.5" stroke-linecap="round"/>
<ellipse cx="26.4" cy="31.6" rx="2" ry="2.5" fill="#20160F"/><ellipse cx="37.6" cy="31.6" rx="2" ry="2.5" fill="#20160F"/>
<circle cx="27.1" cy="30.8" r=".75" fill="#fff"/><circle cx="38.3" cy="30.8" r=".75" fill="#fff"/>
<ellipse cx="23.2" cy="36.4" rx="2.4" ry="1.4" fill="#F08A7A" opacity=".35"/><ellipse cx="40.8" cy="36.4" rx="2.4" ry="1.4" fill="#F08A7A" opacity=".35"/>
<path d="M30.8 34.4 C31.5 35.2 32.5 35.2 33.2 34.4" fill="none" stroke="${skD}" stroke-width="1.1" stroke-linecap="round"/>
${o.grin ? `<path d="M27.6 38 C29.5 41.6 34.5 41.6 36.4 38 Z" fill="#7A2E24"/><path d="M28.6 38.3 H35.4 C35 39.3 29 39.3 28.6 38.3Z" fill="#fff"/>` : `<path d="M28 38.2 C30 40.4 34 40.4 36 38.2" fill="none" stroke="#7A2E24" stroke-width="1.5" stroke-linecap="round"/>`}
${glasses}${headset}`);
}
function avOwl(id) {
  const defs = avBg(id, '#B9D3FF', '#5B93F5') + `<radialGradient id="${id}o" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#7F8CF0"/><stop offset="1" stop-color="#3B3FA3"/></radialGradient>`;
  return avWrap(id, defs, `
<path d="M14 20 L20 9 L25 18 Z M50 20 L44 9 L39 18 Z" fill="#3B3FA3"/>
<ellipse cx="32" cy="40" rx="21" ry="24" fill="url(#${id}o)"/>
<ellipse cx="32" cy="48" rx="12" ry="13" fill="#E3E6FF"/>
<path d="M26 44 q3 2 6 0 q3 2 6 0 M24 50 q4 2.4 8 0 q4 2.4 8 0" fill="none" stroke="#B5BBEF" stroke-width="1.2"/>
<circle cx="24" cy="29" r="8.5" fill="#fff"/><circle cx="40" cy="29" r="8.5" fill="#fff"/>
<circle cx="25" cy="29.5" r="4.4" fill="#1B1F4D"/><circle cx="39" cy="29.5" r="4.4" fill="#1B1F4D"/><circle cx="26.3" cy="28" r="1.4" fill="#fff"/><circle cx="40.3" cy="28" r="1.4" fill="#fff"/>
<path d="M29.5 34 L32 39.5 L34.5 34 Z" fill="#F5B70A"/>
<path d="M11 30 C10 9 54 9 53 30" fill="none" stroke="#0B2A5B" stroke-width="3.4" stroke-linecap="round"/><rect x="7.5" y="26" width="7.5" height="12" rx="3.6" fill="#0B2A5B"/><rect x="49" y="26" width="7.5" height="12" rx="3.6" fill="#0B2A5B"/>`);
}
function avCat(id) {
  const defs = avBg(id, '#FFE2A8', '#F5B70A') + `<radialGradient id="${id}k" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#FFB466"/><stop offset="1" stop-color="#E07A1F"/></radialGradient>`;
  return avWrap(id, defs, `
<path d="M14 26 L15 8 L28 17 Z M50 26 L49 8 L36 17 Z" fill="#E07A1F"/><path d="M17 22 L17.6 12.6 L24.6 17.6 Z M47 22 L46.4 12.6 L39.4 17.6 Z" fill="#FFC7C0"/>
<ellipse cx="32" cy="34" rx="20" ry="18" fill="url(#${id}k)"/>
<path d="M32 16.5 v6 M27 17.4 l1.4 5 M37 17.4 l-1.4 5" stroke="#B35A12" stroke-width="2" stroke-linecap="round"/>
<ellipse cx="32" cy="41" rx="10" ry="7.6" fill="#FFF1E0"/>
<ellipse cx="24.5" cy="31" rx="3" ry="3.8" fill="#2B4A1A"/><ellipse cx="39.5" cy="31" rx="3" ry="3.8" fill="#2B4A1A"/><ellipse cx="24.5" cy="31" rx="1.2" ry="3" fill="#0E1A08"/><ellipse cx="39.5" cy="31" rx="1.2" ry="3" fill="#0E1A08"/><circle cx="25.6" cy="29.6" r=".9" fill="#fff"/><circle cx="40.6" cy="29.6" r=".9" fill="#fff"/>
<path d="M30 37.4 h4 l-2 2.4 z" fill="#E8626C"/><path d="M32 39.8 c-1 2 -3.4 2.4 -4.6 1.2 M32 39.8 c1 2 3.4 2.4 4.6 1.2" fill="none" stroke="#7A3B10" stroke-width="1.1" stroke-linecap="round"/>
<path d="M21 40 l-10 -1.6 M21 42.4 l-9.6 1.6 M43 40 l10 -1.6 M43 42.4 l9.6 1.6" stroke="#7A3B10" stroke-width=".9" stroke-linecap="round" opacity=".7"/>
<path d="M14 66 C14 54 22 50 32 50 C42 50 50 54 50 66 Z" fill="#1D5BD6"/>`);
}
function avCamel(id) {
  const defs = avBg(id, '#FFE9C2', '#E8A317') + `<radialGradient id="${id}u" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#E9C08A"/><stop offset="1" stop-color="#B9844A"/></radialGradient>`;
  return avWrap(id, defs, `
<ellipse cx="18" cy="17" rx="4" ry="6" transform="rotate(-30 18 17)" fill="#A9733C"/><ellipse cx="46" cy="17" rx="4" ry="6" transform="rotate(30 46 17)" fill="#A9733C"/>
<path d="M18 66 C18 54 22 50 32 50 C42 50 46 54 46 66 Z" fill="#0F3A7D"/>
<path d="M20 22 C20 12 44 12 44 22 L45 40 C45 50 40 56 32 56 C24 56 19 50 19 40 Z" fill="url(#${id}u)"/>
<path d="M24 13.6 C27 10 37 10 40 13.6 C37 15.4 27 15.4 24 13.6 Z" fill="#8C5A2B"/>
<ellipse cx="32" cy="46" rx="10" ry="8.4" fill="#EFD2A4"/><ellipse cx="28.2" cy="45" rx="1.6" ry="1.1" fill="#6B3F1A"/><ellipse cx="35.8" cy="45" rx="1.6" ry="1.1" fill="#6B3F1A"/>
<path d="M28 50.4 C30.4 52.6 33.6 52.6 36 50.4" fill="none" stroke="#6B3F1A" stroke-width="1.3" stroke-linecap="round"/>
<ellipse cx="25.6" cy="30" rx="2.4" ry="3" fill="#2A1A0D"/><ellipse cx="38.4" cy="30" rx="2.4" ry="3" fill="#2A1A0D"/><circle cx="26.4" cy="29" r=".8" fill="#fff"/><circle cx="39.2" cy="29" r=".8" fill="#fff"/>
<path d="M22.6 26.4 C24.4 25.4 27 25.4 28.6 26.6 M35.4 26.6 C37 25.4 39.6 25.4 41.4 26.4" fill="none" stroke="#6B3F1A" stroke-width="1.6" stroke-linecap="round"/>`);
}
function avRocket(id) {
  const defs = avBg(id, '#2F74F0', '#071B3D') + `<linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#C9D8F5"/></linearGradient><linearGradient id="${id}fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE48F"/><stop offset="1" stop-color="#F57A0A"/></linearGradient>`;
  return avWrap(id, defs, `
<circle cx="12" cy="14" r="1.2" fill="#fff"/><circle cx="52" cy="10" r="1" fill="#fff"/><circle cx="54" cy="40" r="1.3" fill="#fff" opacity=".8"/><circle cx="9" cy="44" r="1" fill="#fff" opacity=".8"/>
<g transform="rotate(35 32 32)">
<path d="M26 47 C27 55 30 60 32 63 C34 60 37 55 38 47 Z" fill="url(#${id}fl)"/>
<path d="M32 6 C40 13 42 24 41 47 H23 C22 24 24 13 32 6 Z" fill="url(#${id}r)"/>
<path d="M32 6 C36 9.6 38.6 14 40 19 H24 C25.4 14 28 9.6 32 6 Z" fill="#E8504F"/>
<path d="M23.2 36 L15 47 H23 Z M40.8 36 L49 47 H41 Z" fill="#E8504F"/>
<circle cx="32" cy="28" r="5.4" fill="#1D5BD6" stroke="#0B2A5B" stroke-width="2"/><circle cx="30.4" cy="26.4" r="1.6" fill="#fff" opacity=".7"/>
</g>`);
}
function avGlobe(id) {
  const defs = avBg(id, '#E3ECFD', '#8FB8FF') + `<radialGradient id="${id}g" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#6FB0FF"/><stop offset="1" stop-color="#0F3A7D"/></radialGradient>`;
  return avWrap(id, defs, `
<circle cx="32" cy="34" r="19" fill="url(#${id}g)"/>
<path d="M22 24 C26 22 28 26 26 29 C24 32 27 35 24 38 C21 36 19 30 22 24 Z M36 20 C41 21 46 26 47 31 C44 31 42 33 39 31 C37 29 39 26 36 24 Z M34 40 C38 39 42 41 41 45 C38 49 33 51 31 49 C31 46 32 42 34 40 Z" fill="#3FBF7F"/>
<ellipse cx="32" cy="34" rx="19" ry="6" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/>
<path d="M11 33 C10 11 54 11 53 33" fill="none" stroke="#F5B70A" stroke-width="3.4" stroke-linecap="round"/><rect x="7" y="29" width="8" height="13" rx="3.8" fill="#F5B70A"/><rect x="49" y="29" width="8" height="13" rx="3.8" fill="#F5B70A"/>`);
}
function avBook(id) {
  const defs = avBg(id, '#CFE0FF', '#1D5BD6') + `<linearGradient id="${id}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#DCE7FB"/></linearGradient>`;
  return avWrap(id, defs, `
<path d="M8 46 C16 41 25 41 32 46 C39 41 48 41 56 46 V50 C48 45 39 45 32 50 C25 45 16 45 8 50 Z" fill="#0B2A5B"/>
<path d="M10 22 C17 18 25 18 32 23 V47 C25 42 17 42 10 46 Z" fill="url(#${id}p)"/>
<path d="M54 22 C47 18 39 18 32 23 V47 C39 42 47 42 54 46 Z" fill="url(#${id}p)"/>
<g stroke="#8FB8FF" stroke-width="1.6" stroke-linecap="round"><path d="M14 27 C18 25.4 23 25.4 28 27.6"/><path d="M14 32 C18 30.4 23 30.4 28 32.6"/><path d="M14 37 C18 35.4 23 35.4 28 37.6"/></g>
<g fill="#1D5BD6"><rect x="36" y="29" width="2.2" height="6" rx="1.1"/><rect x="39.6" y="26" width="2.2" height="12" rx="1.1"/><rect x="43.2" y="28" width="2.2" height="8" rx="1.1"/></g>
<path d="M45 18 V29 L47.5 26.6 L50 29 V17.5" fill="#F5B70A"/>
<path d="M50 9 C50.6 12 51.4 12.8 54.4 13.4 C51.4 14 50.6 14.8 50 17.8 C49.4 14.8 48.6 14 45.6 13.4 C48.6 12.8 49.4 12 50 9 Z" fill="#FFE48F"/>`);
}

const AVATARS = [
  { code: 's1', name: 'Santri peci hitam', draw: (id) => avSantri(id, { bg: ['#BFD4FB', '#2F74F0'], skin: '#E7B48C', shirt: '#FFFFFF', collar: '#9DB6DE' }) },
  { code: 's2', name: 'Santri kopiah putih', draw: (id) => avSantri(id, { bg: ['#D3F2E4', '#12A16B'], skin: '#D9A273', shirt: '#E8F1FF', cap: 'white', grin: true }) },
  { code: 's3', name: 'Santri berkacamata', draw: (id) => avSantri(id, { bg: ['#FFE6A6', '#F5B70A'], skin: '#EBC09A', shirt: '#1D5BD6', collar: '#0B2A5B', glasses: true }) },
  { code: 's4', name: 'Santri ber-headset', draw: (id) => avSantri(id, { bg: ['#C9C3FF', '#6A57F2'], skin: '#C98E5F', shirt: '#0F3A7D', collar: '#071B3D', headset: '#F5B70A', grin: true }) },
  { code: 's5', name: 'Santri koko krem', draw: (id) => avSantri(id, { bg: ['#FFD3C2', '#E8504F'], skin: '#F0C7A3', shirt: '#F4E3C3', collar: '#B08B4F', cap: 'white', glasses: true }) },
  { code: 's6', name: 'Santri penyimak', draw: (id) => avSantri(id, { bg: ['#BDEFF5', '#1495B8'], skin: '#D49A6A', shirt: '#FFFFFF', collar: '#1D5BD6', headset: '#0B2A5B' }) },
  { code: 'm1', name: 'Burung hantu bijak', draw: avOwl },
  { code: 'm2', name: 'Kucing kampung', draw: avCat },
  { code: 'm3', name: 'Unta penjelajah', draw: avCamel },
  { code: 'm4', name: 'Roket juara', draw: avRocket },
  { code: 'm5', name: 'Dunia menyimak', draw: avGlobe },
  { code: 'm6', name: 'Kitab terbuka', draw: avBook }
];
let AV_SEQ = 0;
const avatarSVG = (code, uid = 'v' + (++AV_SEQ)) => { const a = AVATARS.find((x) => x.code === code); return a ? a.draw(`av${uid}_`) : ''; };
// pf: profil ringkas {avatar|av, thumb|th, photo}; big = pakai foto penuh bila ada
function avatarInner(pf, name, big = false) {
  const img = (big && pf?.photo) || pf?.thumb || pf?.th;
  if (img && /^data:image\/(jpeg|webp);base64,/.test(img)) return { cls: 'img', html: `<img src="${img}" alt="">` };
  const av = pf?.avatar || pf?.av; const s = av ? avatarSVG(av) : '';
  if (s) return { cls: 'svgav', html: s };
  return { cls: '', html: esc(initials(name)) };
}
function avatarHTML(pf, name, cls = '') {
  const x = avatarInner(pf, name);
  return `<div class="avatar ${cls} ${x.cls}">${x.html}</div>`;
}

/* =====================================================================
   2. DATA PILIHAN
   ===================================================================== */
const HOBBY_SUGG = ['Membaca', 'Menulis', 'Kaligrafi', 'Tilawah', "Hafalan Al-Qur'an", 'Muhadharah', 'Hadroh', 'Nasyid', 'Sepak bola', 'Futsal', 'Bulu tangkis', 'Voli',
  'Pencak silat', 'Renang', 'Lari', 'Catur', 'Menggambar', 'Desain grafis', 'Fotografi', 'Pemrograman', 'Jurnalistik', 'Memasak', 'Berkebun', 'Bersepeda'];
const LANG_OPTS = [['ar', 'Arab'], ['en', 'Inggris'], ['id', 'Indonesia'], ['jv', 'Jawa'], ['su', 'Sunda'], ['ms', 'Melayu'], ['zh', 'Mandarin'], ['ja', 'Jepang'],
  ['ko', 'Korea'], ['tr', 'Turki'], ['fa', 'Persia'], ['ur', 'Urdu'], ['fr', 'Prancis'], ['de', 'Jerman'], ['es', 'Spanyol']];
const LANG_FLAG = { ar: 'ع', en: 'A', id: 'ID', jv: 'ꦗ', su: 'SU', ms: 'MY', zh: '中', ja: 'あ', ko: '한', tr: 'TR', fa: 'ف', ur: 'ے', fr: 'FR', de: 'DE', es: 'ES' };
const langName = (c) => (LANG_OPTS.find((x) => x[0] === c) || [c, c])[1];
const TARGET_SUGG = ['Tuntas level Mutawassith bulan ini', 'Skor TOAFL 500', 'Skor TOEFL 500', 'Lancar menyimak berita berbahasa Arab', 'Hafal 20 kosakata baru tiap pekan', 'Masuk 3 besar papan peringkat kelas'];
const MOTTO_SUGG = ['مَنْ جَدَّ وَجَدَ', 'مَنْ صَبَرَ ظَفِرَ', 'مَنْ سَارَ عَلَى الدَّرْبِ وَصَلَ', 'خَيْرُ جَلِيسٍ فِي الزَّمَانِ كِتَابٌ', 'Practice makes perfect', 'Sedikit demi sedikit, lama-lama menjadi bukit'];
const profileFilled = (pf) => [!!(pf?.photo || pf?.thumb || pf?.avatar), (pf?.hobbies || []).length > 0, (pf?.fav_langs || []).length > 0, !!pf?.target, !!pf?.motto];
const profileScore = (pf) => profileFilled(pf).filter(Boolean).length;

/* =====================================================================
   3. FOTO: potong persegi & kompres di peramban
   ===================================================================== */
async function shrinkImage(file) {
  if (!file || !/^image\//.test(file.type)) throw new Error('Berkas harus berupa gambar (JPG, PNG, atau WebP).');
  if (file.size > 15 * 1024 * 1024) throw new Error('Ukuran gambar maksimal 15 MB.');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Gambar tidak bisa dibuka.')); i.src = url; });
    const s = Math.min(img.naturalWidth, img.naturalHeight); const sx = (img.naturalWidth - s) / 2; const sy = (img.naturalHeight - s) / 2;
    const draw = (px, q) => { const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, px, px); g.imageSmoothingQuality = 'high'; g.drawImage(img, sx, sy, s, s, 0, 0, px, px); return c.toDataURL('image/jpeg', q); };
    let q = 0.86; let photo = draw(320, q); while (photo.length > 130000 && q > 0.4) { q -= 0.12; photo = draw(320, q); }
    let tq = 0.82; let thumb = draw(72, tq); while (thumb.length > 15000 && tq > 0.3) { tq -= 0.15; thumb = draw(72, tq); }
    return { photo, thumb };
  } finally { URL.revokeObjectURL(url); }
}

/* =====================================================================
   4. KARTU "TENTANG AKU" & EDITOR PROFIL (santri)
   ===================================================================== */
function profileAboutHTML(pf, { editable = true } = {}) {
  const hob = pf?.hobbies || []; const langs = pf?.fav_langs || []; const n = profileScore(pf);
  return `<div class="card pabout"><div class="card-h"><h3>👋 Tentang aku</h3>${editable ? '<button class="btn ghost sm" data-pedit>✏️ Ubah profil</button>' : ''}</div>
    <div class="pabout-g">
      <div><small class="muted">Hobi</small><div class="pchips">${hob.length ? hob.map((h) => `<span class="pchip">${esc(h)}</span>`).join('') : '<small class="muted">Belum diisi</small>'}</div></div>
      <div><small class="muted">Bahasa kegemaran</small><div class="pchips">${langs.length ? langs.map((c) => `<span class="pchip lang"><i>${esc(LANG_FLAG[c] || c)}</i>${esc(langName(c))}</span>`).join('') : '<small class="muted">Belum diisi</small>'}</div></div>
      <div><small class="muted">Target</small><div class="ptarget" data-noi18n dir="auto">${pf?.target ? '🎯 ' + esc(pf.target) : '<small class="muted">Belum diisi</small>'}</div></div>
    </div>
    ${editable && n < 5 ? `<div class="pnote mt8"><div class="pmeter"><i style="width:${n * 20}%"></i></div><span>Profil ${n}/5 lengkap. Isi foto atau avatar, hobi, bahasa kegemaran, target, dan moto untuk membuka lencana 🪪 Kenalan Dulu.</span></div>` : ''}</div>`;
}
function openProfileEditor(pf, name, onSaved) {
  pf = pf || {};
  const st = { avatar: pf.avatar || null, photo: pf.photo || null, newPhoto: null, removePhoto: false, hobbies: [...(pf.hobbies || [])], langs: [...(pf.fav_langs || [])] };
  const photoOK = pf.photo_enabled !== false;
  const m = modal({ title: 'Ubah profil', wide: true, body: `<div class="pedit">
    <div class="pe-left">
      <div class="pe-prev" id="pePrev"></div>
      <div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap">
        ${photoOK ? '<label class="btn sm" style="cursor:pointer">📷 Unggah foto<input type="file" accept="image/*" id="peFile" hidden></label>' : ''}
        <button type="button" class="btn ghost sm" id="peNoPhoto">Hapus foto</button></div>
      ${photoOK ? '<small class="muted">Foto langsung tampil di profil dan papan peringkat. Gunakan foto yang sopan; admin dapat menghapusnya.</small>' : '<small class="muted">Unggah foto sedang dinonaktifkan admin. Pilih salah satu avatar.</small>'}
      ${pf.photo_removed_at && !pf.photo ? '<div class="pnote warn">Foto sebelumnya dihapus admin. Pakai foto lain yang sopan atau pilih avatar.</div>' : ''}
    </div>
    <div class="pe-right">
      <div class="pe-sec"><b>Pilih avatar</b><div class="avgrid">${AVATARS.map((a) => `<button type="button" class="avpick" data-av="${a.code}" title="${esc(a.name)}" aria-label="${esc(a.name)}">${avatarSVG(a.code)}</button>`).join('')}</div></div>
      <div class="pe-sec"><b>Hobi <small class="muted">(maks. 8)</small></b><div class="pchips" id="peHob"></div>
        <div class="row mt8" style="gap:8px"><input class="inp" id="peHobIn" maxlength="24" placeholder="Tambah hobi lain…"><button type="button" class="btn ghost sm" id="peHobAdd">Tambah</button></div></div>
      <div class="pe-sec"><b>Bahasa kegemaran <small class="muted">(maks. 3)</small></b><div class="pchips" id="peLang"></div></div>
      <div class="pe-sec"><label class="f">Target belajar<input class="inp" id="peTarget" maxlength="140" dir="auto" value="${esc(pf.target || '')}" placeholder="mis. Skor TOAFL 500"></label>
        <div class="pchips sugg">${TARGET_SUGG.map((x) => `<button type="button" class="pchip s" data-fill="peTarget">${esc(x)}</button>`).join('')}</div></div>
      <div class="pe-sec"><label class="f">Moto<input class="inp" id="peMotto" maxlength="120" dir="auto" value="${esc(pf.motto || '')}" placeholder="mis. مَنْ جَدَّ وَجَدَ"></label>
        <div class="pchips sugg">${MOTTO_SUGG.map((x) => `<button type="button" class="pchip s" data-fill="peMotto" dir="auto" data-noi18n>${esc(x)}</button>`).join('')}</div></div>
    </div></div>
    <div class="row end mt16"><button type="button" class="btn ghost" data-cancel>Batal</button><button type="button" class="btn" id="peSave">Simpan profil</button></div>` });
  const E = m.el;
  const prev = () => {
    const ph = st.newPhoto ? st.newPhoto.photo : (!st.removePhoto && st.photo ? st.photo : null);
    const x = avatarInner(ph ? { photo: ph } : { avatar: st.avatar }, name, true);
    $('#pePrev', E).innerHTML = `<div class="avatar ${x.cls}">${x.html}</div>`;
    $$('.avpick', E).forEach((b) => b.classList.toggle('on', !ph && b.dataset.av === st.avatar));
    $('#peNoPhoto', E).style.display = ph ? '' : 'none';
  };
  const drawHob = () => {
    const all = [...HOBBY_SUGG, ...st.hobbies.filter((h) => !HOBBY_SUGG.some((x) => x.toLowerCase() === h.toLowerCase()))];
    $('#peHob', E).innerHTML = all.map((h) => `<button type="button" class="pchip t ${st.hobbies.some((x) => x.toLowerCase() === h.toLowerCase()) ? 'on' : ''}" data-h="${esc(h)}">${esc(h)}</button>`).join('');
    $$('[data-h]', E).forEach((b) => { b.onclick = () => { const h = b.dataset.h; const i = st.hobbies.findIndex((x) => x.toLowerCase() === h.toLowerCase()); if (i >= 0) st.hobbies.splice(i, 1); else if (st.hobbies.length >= 8) { toast('Maksimal 8 hobi.', 'bad'); return; } else st.hobbies.push(h); drawHob(); }; });
  };
  const drawLang = () => {
    $('#peLang', E).innerHTML = LANG_OPTS.map(([c, n]) => `<button type="button" class="pchip t lang ${st.langs.includes(c) ? 'on' : ''}" data-l="${c}"><i>${esc(LANG_FLAG[c] || c)}</i>${esc(n)}${st.langs.indexOf(c) === 0 ? ' ★' : ''}</button>`).join('');
    $$('[data-l]', E).forEach((b) => { b.onclick = () => { const c = b.dataset.l; const i = st.langs.indexOf(c); if (i >= 0) st.langs.splice(i, 1); else if (st.langs.length >= 3) { toast('Pilih maksimal 3 bahasa.', 'bad'); return; } else st.langs.push(c); drawLang(); }; });
  };
  $$('.avpick', E).forEach((b) => { b.onclick = () => { st.avatar = b.dataset.av; if (st.newPhoto || st.photo) { st.newPhoto = null; st.removePhoto = true; } prev(); }; });
  const file = $('#peFile', E);
  if (file) file.onchange = async () => { const f = file.files[0]; file.value = ''; if (!f) return; try { st.newPhoto = await shrinkImage(f); st.removePhoto = false; prev(); } catch (e) { toast(e.message || String(e), 'bad'); } };
  $('#peNoPhoto', E).onclick = () => { st.newPhoto = null; st.removePhoto = true; prev(); };
  const addHob = () => { const v = $('#peHobIn', E).value.trim().replace(/\s+/g, ' ').slice(0, 24); if (!v) return; if (!st.hobbies.some((x) => x.toLowerCase() === v.toLowerCase())) { if (st.hobbies.length >= 8) { toast('Maksimal 8 hobi.', 'bad'); return; } st.hobbies.push(v); } $('#peHobIn', E).value = ''; drawHob(); };
  $('#peHobAdd', E).onclick = addHob; $('#peHobIn', E).onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); addHob(); } };
  $$('[data-fill]', E).forEach((b) => { b.onclick = () => { $('#' + b.dataset.fill, E).value = b.textContent.trim(); }; });
  $('[data-cancel]', E).onclick = m.close;
  $('#peSave', E).onclick = async () => {
    const btn = $('#peSave', E); btn.disabled = true; btn.textContent = 'Menyimpan…';
    try {
      if (st.newPhoto) await rpc('lab_profile_photo', { p_token: S.token, p_photo: st.newPhoto.photo, p_thumb: st.newPhoto.thumb });
      else if (st.removePhoto && st.photo) await rpc('lab_profile_photo', { p_token: S.token, p_photo: null, p_thumb: null });
      const r = await rpc('lab_profile_save', { p_token: S.token, p_data: { avatar: st.avatar, hobbies: st.hobbies, fav_langs: st.langs, target: $('#peTarget', E).value, motto: $('#peMotto', E).value } });
      m.close(); S.me = null; toast('Profil tersimpan.', 'ok');
      if ((r.new_badges || []).length) { confetti(); toast('Lencana baru: 🪪 Kenalan Dulu', 'ok'); }
      onSaved && onSaved();
    } catch (e) { btn.disabled = false; btn.textContent = 'Simpan profil'; handleErr(e); }
  };
  prev(); drawHob(); drawLang();
  return m;
}

/* =====================================================================
   5. ADMIN: kartu profil di detail peserta & galeri foto
   ===================================================================== */
function adminProfileCardHTML(pf, name) {
  const x = avatarInner(pf, name, true); const hob = pf?.hobbies || []; const langs = pf?.fav_langs || [];
  return `<div class="card"><div class="card-h"><h3>Profil pribadi</h3><small>${profileScore(pf)}/5 terisi</small></div>
    <div class="row" style="gap:14px;align-items:flex-start"><div class="avatar xl ${x.cls}">${x.html}</div><div style="flex:1;min-width:0">
      ${pf?.motto ? `<div class="pmotto dark" dir="auto">“${esc(pf.motto)}”</div>` : '<small class="muted">Belum ada moto.</small>'}
      <div class="pchips mt8">${hob.map((h) => `<span class="pchip">${esc(h)}</span>`).join('') || '<small class="muted">Belum ada hobi.</small>'}</div>
      <div class="pchips mt8">${langs.map((c) => `<span class="pchip lang"><i>${esc(LANG_FLAG[c] || c)}</i>${esc(langName(c))}</span>`).join('')}</div>
      ${pf?.target ? `<div class="mt8" dir="auto">🎯 ${esc(pf.target)}</div>` : ''}
      ${pf?.photo_at ? `<small class="muted">Foto diunggah ${fmtDT(pf.photo_at)}</small>` : pf?.photo_removed_at ? `<small class="muted">Foto dihapus admin ${fmtDT(pf.photo_removed_at)}</small>` : ''}
    </div></div>
    <div class="row mt16 no-print" style="gap:8px;flex-wrap:wrap">${pf?.photo ? '<button class="btn ghost sm" data-pclear="photo">Hapus foto</button>' : ''}${hob.length || pf?.motto || pf?.target ? '<button class="btn ghost sm" data-pclear="text">Kosongkan hobi, target & moto</button>' : ''}</div></div>`;
}
function bindAdminProfileCard(root, id, after) {
  $$('[data-pclear]', root).forEach((b) => { b.onclick = async () => {
    const w = b.dataset.pclear;
    if (!(await confirmBox(w === 'photo' ? 'Hapus foto profil peserta ini? Ia akan melihat pemberitahuan dan bisa memilih avatar atau foto lain.' : 'Kosongkan hobi, target, dan moto peserta ini?', 'Ya, hapus', true))) return;
    try { await admRpc('lab_admin_profile_clear', { p_id: id, p_what: w }); toast('Tersimpan.', 'ok'); after && after(); } catch (e) { handleErr(e); }
  }; });
}
route(/^\/admin\/photos$/, async () => {
  if (!needAdmin()) return; await loadAdm();
  admShell('photos', 'Foto profil peserta', spinner());
  const st = { rows: [], total: 0 };
  const load = async (more = false) => {
    const r = await admRpc('lab_admin_photos', { p_limit: 60, p_offset: more ? st.rows.length : 0 });
    st.rows = more ? st.rows.concat(r.rows) : r.rows; st.total = r.total; draw();
  };
  const who = (x) => (x.kind === 'santri' ? kelasLabel(x.kelas, x.rombel) : x.kind === 'guru' ? `Guru ${x.thn || ''}` : 'Umum');
  const draw = () => {
    body().innerHTML = `<div class="card soft mb16"><b>${num(st.total)} foto profil</b> · terbaru di atas. Foto langsung tampil saat diunggah; hapus foto yang tidak pantas, lalu peserta akan diberi tahu dan bisa memilih avatar.</div>
      ${st.rows.length ? `<div class="photo-grid">${st.rows.map((x) => `<div class="pg-item"><a href="#/admin/student/${x.id}"><img src="${/^data:image\/(jpeg|webp);base64,/.test(x.thumb || '') ? x.thumb : ''}" alt="Foto ${esc(x.full_name)}"></a>
        <b title="${esc(x.full_name)}">${esc(x.full_name)}</b><small class="muted">${esc(who(x))} · ${fmtD(x.photo_at)}</small><button class="btn ghost sm" data-del="${x.id}">Hapus foto</button></div>`).join('')}</div>
      ${st.rows.length < st.total ? '<div class="row mt16" style="justify-content:center"><button class="btn ghost" id="more">Muat lagi</button></div>' : ''}` : '<div class="empty">Belum ada peserta yang mengunggah foto.</div>'}`;
    $$('[data-del]', body()).forEach((b) => { b.onclick = async () => { if (!(await confirmBox('Hapus foto profil ini?', 'Hapus foto', true))) return; try { await admRpc('lab_admin_profile_clear', { p_id: b.dataset.del, p_what: 'photo' }); toast('Foto dihapus.', 'ok'); load(); } catch (e) { handleErr(e); } }; });
    const mo = $('#more'); if (mo) mo.onclick = () => load(true).catch(handleErr);
  };
  try { await load(); } catch (e) { handleErr(e); }
});
