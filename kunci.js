/* Language Laboratory — Mode ujian terkunci untuk Simulasi TOAFL/TOEFL dan Ujian Patokan
   - layar penuh + Keyboard Lock (Chrome/Edge di komputer): Alt+Tab, tombol Windows, dan Esc ditangkap halaman,
     jadi santri tidak bisa berpindah ke aplikasi lain lewat keyboard. Keluar layar penuh harus menahan Esc.
   - setiap kali meninggalkan layar ujian (pindah jendela/tab, keluar layar penuh) dihitung satu pelanggaran,
     langsung dicatat ke server (lab_lock_log), layar ujian ditutup sampai santri kembali.
   - setelah batas pelanggaran (pengaturan lock_max, bawaan 3; 0 = hanya dicatat) jawaban dikumpulkan otomatis.
   Catatan: aplikasi web tidak bisa mematikan Ctrl+Alt+Del atau tombol daya. Untuk kunci penuh di komputer lab,
   jalankan Chrome dalam mode kiosk (lihat Panduan admin). */
'use strict';

const KUNCI = { cur: null, ignoreUntil: 0 };
const kunciMax = () => { const n = Number(S.info?.lock_max); return Number.isFinite(n) ? Math.max(0, Math.min(20, n)) : 3; };
const kunciFsOk = () => !!(document.documentElement.requestFullscreen && document.fullscreenEnabled !== false);

/* masuk layar penuh + kunci keyboard; panggil langsung dari klik tombol (butuh gestur pengguna) */
function kunciFull() {
  const d = document.documentElement; KUNCI.ignoreUntil = Date.now() + 1500;
  const lockKeys = () => { try { if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock().catch(() => {}); } catch { /* abaikan */ } };
  try {
    if (!document.fullscreenElement && d.requestFullscreen) return d.requestFullscreen({ navigationUI: 'hide' }).then(lockKeys).catch(() => {});
    lockKeys();
  } catch { /* abaikan */ }
  return Promise.resolve();
}
function kunciExitFull() {
  try { if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock(); } catch { /* abaikan */ }
  try { if (document.fullscreenElement && document.exitFullscreen) { KUNCI.ignoreUntil = Date.now() + 1500; document.exitFullscreen().catch(() => {}); } } catch { /* abaikan */ }
}

/* kartu aturan sebelum mulai; resolve setelah santri menekan tombol mulai */
function kunciRulesHTML(what) {
  const mx = kunciMax();
  return `<ul class="kc-rules">
    <li>🖥️ ${esc(what)} berjalan di <b>layar penuh</b>. Di komputer lab, Alt+Tab dan tombol Windows tidak berfungsi selama ujian.</li>
    <li>🚫 Jangan membuka aplikasi, jendela, atau tab lain. Setiap kali keluar dari layar ujian <b>tercatat dan dilaporkan ke pengawas</b>.</li>
    <li>${mx ? `⚠️ Setelah <b>${mx}× keluar</b>, jawabanmu <b>dikumpulkan otomatis</b>.` : '⚠️ Semua catatan keluar layar dilaporkan ke pengawas.'}</li>
    <li>⏱️ Waktu tetap berjalan walaupun kamu keluar dari layar ujian.</li></ul>`;
}
function kunciGate({ title, what, sub }) {
  return new Promise((resolve) => {
    const ov = document.createElement('div'); ov.className = 'kc-gate'; ov.id = 'kcGate';
    ov.innerHTML = `<div class="card kc-gate-c"><div class="kc-gate-ic">🔒</div><h2 class="mb0">${esc(title)}</h2>${sub ? `<p class="muted mb0">${esc(sub)}</p>` : ''}
      <div class="kc-gate-b">${kunciRulesHTML(what)}</div>
      <button class="btn lg w100" id="kcGo">🔒 Masuk layar penuh &amp; mulai</button>
      <a class="btn ghost w100 mt8" id="kcBack" href="javascript:void(0)">Batal</a></div>`;
    document.body.appendChild(ov);
    $('#kcGo', ov).onclick = async () => { await kunciFull(); ov.remove(); resolve(true); };
    $('#kcBack', ov).onclick = () => { ov.remove(); resolve(false); };
  });
}

/* pasang pengawasan; kembalikan fungsi untuk melepas */
function kunciOn(o) {
  if (KUNCI.cur) KUNCI.cur.off();
  const max = o.max ?? kunciMax();
  const st = { n: Number(o.n) || 0, last: 0, away: false, ended: false, wasFull: !!document.fullscreenElement };
  const live = () => !st.ended && (!o.live || o.live());
  document.body.classList.add('bx-exam', 'kc-on');
  const shield = (msg, auto) => {
    let ov = $('#kcOv');
    if (!ov) { ov = document.createElement('div'); ov.id = 'kcOv'; ov.className = 'kc-ov'; document.body.appendChild(ov); }
    ov.innerHTML = `<div class="card"><div style="font-size:42px">${auto ? '⛔' : '⚠️'}</div><h3>${auto ? 'Batas keluar layar tercapai' : 'Kamu keluar dari layar ujian'}</h3>
      <p class="muted">${msg}</p>${auto ? '' : `<button class="btn lg" id="kcBack2">${kunciFsOk() ? 'Kembali ke layar penuh' : 'Kembali ke ujian'}</button>`}</div>`;
    const b = $('#kcBack2', ov); if (b) b.onclick = async () => { await kunciFull(); ov.remove(); };
  };
  const hit = (k) => {
    if (!live() || Date.now() < KUNCI.ignoreUntil) return;
    const t = Date.now(); if (t - st.last < 2500) return; // satu kepergian sering memicu blur + keluar layar penuh sekaligus
    st.last = t; st.n++;
    if (o.onHit) o.onHit(k, st.n);
    if (o.attempt && S.token) rpc('lab_lock_log', { p_token: S.token, p_attempt: o.attempt, p_type: k }).catch(() => {});
    if (max && st.n >= max) {
      st.ended = true;
      shield(`Kamu sudah keluar dari layar ujian ${st.n}×. Jawabanmu dikumpulkan otomatis dan dilaporkan ke pengawas.`, true);
      if (o.attempt && S.token) rpc('lab_lock_log', { p_token: S.token, p_attempt: o.attempt, p_type: 'auto' }).catch(() => {});
      setTimeout(() => { $('#kcOv')?.remove(); if (o.onLimit) o.onLimit(st.n); }, 1800);
      return;
    }
    shield(`Tercatat <b>${st.n}×</b>${max ? ` dari batas <b>${max}×</b>` : ''} dan dilaporkan ke pengawas. ${max ? `Bila mencapai ${max}×, jawaban dikumpulkan otomatis. ` : ''}Waktu ujian tetap berjalan.`);
  };
  const onVis = () => { if (document.hidden) hit('tab'); };
  const onBlur = () => { setTimeout(() => { if (!document.hasFocus()) hit('blur'); }, 300); };
  const onFs = () => {
    if (document.fullscreenElement) { st.wasFull = true; return; }
    if (st.wasFull) hit('fs');
  };
  const onKey = (e) => {
    if (!live()) return;
    const k = e.key;
    if (k === 'F5' || k === 'F11' || k === 'F12' || k === 'PrintScreen' || k === 'Meta' || k === 'OS' || ((e.ctrlKey || e.metaKey) && !/^[0-9]$/.test(k)) || (e.altKey && k !== 'AltGraph')) {
      e.preventDefault(); e.stopPropagation();
    }
  };
  const block = (e) => { if (live()) e.preventDefault(); };
  const onUnload = (e) => { if (live()) { e.preventDefault(); e.returnValue = ''; } };
  document.addEventListener('visibilitychange', onVis); window.addEventListener('blur', onBlur); document.addEventListener('fullscreenchange', onFs);
  window.addEventListener('keydown', onKey, true); ['contextmenu', 'copy', 'cut', 'paste', 'dragstart'].forEach((t) => document.addEventListener(t, block));
  window.addEventListener('beforeunload', onUnload);
  const off = () => {
    st.ended = true;
    document.removeEventListener('visibilitychange', onVis); window.removeEventListener('blur', onBlur); document.removeEventListener('fullscreenchange', onFs);
    window.removeEventListener('keydown', onKey, true); ['contextmenu', 'copy', 'cut', 'paste', 'dragstart'].forEach((t) => document.removeEventListener(t, block));
    window.removeEventListener('beforeunload', onUnload);
    $('#kcOv')?.remove(); document.body.classList.remove('bx-exam', 'kc-on');
    if (KUNCI.cur && KUNCI.cur.off === off) KUNCI.cur = null;
  };
  KUNCI.cur = { off, count: () => st.n };
  return KUNCI.cur;
}
function kunciOff(exitFs = true) { if (KUNCI.cur) KUNCI.cur.off(); if (exitFs) kunciExitFull(); }
/* catatan pengawasan untuk hasil, laporan, dan panel admin */
function kunciNote(lock) {
  if (!lock || !(Number(lock.n) > 0 || lock.auto)) return '';
  return `keluar dari layar ujian ${Number(lock.n) || 0}×${lock.auto ? ', dikumpulkan otomatis karena mencapai batas' : ''}`;
}
/* lepaskan saat santri meninggalkan halaman ujian lewat navigasi aplikasi */
addEventListener('hashchange', () => {
  if (KUNCI.cur && !/^#\/(sim|bench)\//.test(location.hash)) kunciOff();
});
