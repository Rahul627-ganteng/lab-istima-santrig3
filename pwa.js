/* Language Laboratory — aplikasi terpasang (PWA): service worker, tombol "Pasang aplikasi", dan panduan per perangkat. */
'use strict';
const PWA = { deferred: null };
const pwaStandalone = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: minimal-ui)').matches || navigator.standalone === true;
const pwaUA = navigator.userAgent;
const pwaIOS = () => /iPad|iPhone|iPod/.test(pwaUA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const pwaAndroid = () => /Android/i.test(pwaUA);
const pwaSamsung = () => /SamsungBrowser/i.test(pwaUA);
const pwaFirefox = () => /Firefox\//i.test(pwaUA) && !/Seamonkey/i.test(pwaUA);
const pwaSafariMac = () => /Macintosh/.test(pwaUA) && /Safari\//.test(pwaUA) && !/Chrome|Chromium|Edg\//.test(pwaUA) && !pwaIOS();
const pwaMark = () => document.documentElement.classList.toggle('standalone', pwaStandalone());

if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { /* tetap jalan tanpa mode luring */ }); });
}
pwaMark();
matchMedia('(display-mode: standalone)').addEventListener?.('change', pwaMark);
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); PWA.deferred = e; document.documentElement.classList.add('can-install'); });
window.addEventListener('appinstalled', () => {
  PWA.deferred = null; document.documentElement.classList.add('installed');
  if (typeof toast === 'function') toast('Aplikasi terpasang. Buka Lab. Bahasa dari layar utama atau menu aplikasi.', 'ok');
});

const installCardHTML = () => `<div class="icard" data-install-wrap><img src="icons/icon-192.png" width="48" height="48" alt="">
  <div><b>Pasang di HP atau laptop</b><small>Buka Lab. Bahasa langsung dari layar utama, tanpa mengetik alamat.</small></div>
  <button type="button" class="btn sm" data-install>📲 Pasang</button></div>`;
const installIconBtn = () => `<button type="button" class="btn ghost sm ibtn" data-install title="Pasang aplikasi" aria-label="Pasang aplikasi">📲</button>`;

async function installApp() {
  const e = PWA.deferred;
  if (e) {
    PWA.deferred = null; document.documentElement.classList.remove('can-install');
    try { e.prompt(); const r = await e.userChoice; if (r && r.outcome === 'dismissed') toast('Pemasangan dibatalkan. Tekan "Pasang" lagi kapan saja.', ''); } catch { openInstallGuide(); }
    return;
  }
  openInstallGuide();
}
function openInstallGuide() {
  let title = 'Pasang di laptop / komputer'; let steps;
  if (pwaIOS()) {
    title = 'Pasang di iPhone / iPad';
    steps = ['Buka alamat ini di Safari.', 'Ketuk tombol Bagikan (kotak dengan panah ke atas).', 'Gulir lalu pilih "Tambah ke Layar Utama".', 'Ketuk "Tambah". Ikon Lab. Bahasa muncul di layar utama.'];
  } else if (pwaSamsung()) {
    title = 'Pasang di HP Android';
    steps = ['Ketuk menu ☰ di kanan bawah Samsung Internet.', 'Pilih "Tambahkan halaman ke", lalu "Layar Utama".', 'Ketuk "Tambah". Ikon Lab. Bahasa muncul di layar utama.'];
  } else if (pwaAndroid()) {
    title = 'Pasang di HP Android';
    steps = ['Ketuk menu ⋮ di kanan atas Chrome.', 'Pilih "Instal aplikasi" atau "Tambahkan ke layar utama".', 'Ketuk "Instal". Ikon Lab. Bahasa muncul di layar utama dan daftar aplikasi.'];
  } else if (pwaFirefox()) {
    steps = ['Firefox di komputer belum bisa memasang aplikasi web.', 'Buka alamat ini di Google Chrome atau Microsoft Edge, lalu tekan "Pasang" lagi.'];
  } else if (pwaSafariMac()) {
    steps = ['Di Safari, buka menu File lalu pilih "Tambahkan ke Dock".', 'Klik "Tambah". Lab. Bahasa muncul di Dock dan Launchpad.'];
  } else {
    steps = ['Klik ikon pasang (layar dengan panah ke bawah) di ujung kanan bilah alamat.', 'Atau buka menu ⋮ (Chrome) / … (Edge), lalu pilih "Instal Language Laboratory" atau "Aplikasi → Instal situs ini sebagai aplikasi".', 'Klik "Instal". Lab. Bahasa terbuka di jendela sendiri dan ada di menu Start, Dock, atau Launchpad.'];
  }
  const m = modal({ title, body: `<div class="iguide"><div class="ig-head"><img src="icons/icon-192.png" width="64" height="64" alt=""><div><b>Language Laboratory</b><small>Lab. Bahasa · <span class="ar-inline">مختبر اللغة</span></small></div></div>
    <ol>${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
    <p class="muted" style="font-size:13px">Setelah terpasang, Lab. Bahasa terbuka tanpa bilah alamat dengan logonya sendiri. Akun, nilai, dan lencana tetap sama.</p>
    <div class="row end mt16"><button type="button" class="btn" data-ok>Mengerti</button></div></div>` });
  $('[data-ok]', m.el).onclick = m.close;
}
document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-install]'); if (b) { ev.preventDefault(); installApp(); } });
