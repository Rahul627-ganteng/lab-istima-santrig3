/* Language Laboratory — Panel Admin & Guru
   Dashboard, data santri, gelombang/kursus, jadwal, materi & soal, unggah video, nilai, laporan & evaluasi, pengaturan. */
'use strict';

const A = { st: null, units: {}, waves: null };
function needAdmin() { if (!S.admTok) { go('/admin'); return false; } return true; }
async function loadAdm() {
  if (!S.adm) S.adm = await rpc('lab_admin_me', { p_token: S.admTok });
  if (!S._simbank && S.adm && S.adm.role === 'admin') { S._simbank = true; await ensureSimBank(); }
  return S.adm;
}
// pasang bank soal simulasi TOAFL/TOEFL bawaan (data/simbank.json) sekali saja, saat admin pertama kali membuka panel
async function ensureSimBank() {
  try {
    const st = await admRpc('lab_admin_simbank_state');
    if (st.installed) return;
    const pack = await (await fetch('data/simbank.json', { cache: 'no-store' })).json();
    const r = await admRpc('lab_admin_import_simbank', { p_data: pack });
    toast(`Bank soal simulasi TOAFL/TOEFL dipasang: ${r.units} set, ${r.questions} soal.`, 'ok');
  } catch (e) { console.warn('simbank', e); }
}
const isAdmin = () => S.adm && S.adm.role === 'admin';
async function admRpc(fn, params = {}) { return rpc(fn, { p_token: S.admTok, ...params }); }
async function getWaves(force) { if (!A.waves || force) A.waves = await admRpc('lab_admin_waves'); return A.waves; }
const kelasOpts = (sel, all = 'Semua kelas') => `<option value="">${all}</option>${[1, 2, 3, 4, 5, 6].map((k) => `<option value="${k}" ${String(sel) === String(k) ? 'selected' : ''}>Kelas ${k}</option>`).join('')}`;
const langOpts = (sel, all = 'Semua bahasa') => `<option value="">${all}</option><option value="ar" ${sel === 'ar' ? 'selected' : ''}>Bahasa Arab</option><option value="en" ${sel === 'en' ? 'selected' : ''}>Bahasa Inggris</option>`;
const levelOpts = (sel, all = 'Semua level') => `${all === '' ? '' : `<option value="">${all}</option>`}${LEVELS.map((l) => `<option value="${l}" ${String(sel) === String(l) ? 'selected' : ''}>${LV6[l].name}</option>`).join('')}`;
const waveOpts = (waves, sel, all = 'Semua gelombang') => `<option value="">${all}</option>${(waves || []).map((w) => `<option value="${w.id}" ${String(sel) === String(w.id) ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}`;
const val = (el, sel) => { const x = $(sel, el); return x ? x.value.trim() : ''; };
const nz = (v) => (v === '' || v == null ? null : v);
const toLocalInput = (d) => { if (!d) return ''; const x = new Date(d); const p = (n) => String(n).padStart(2, '0'); return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}T${p(x.getHours())}:${p(x.getMinutes())}`; };

function admShell(active, title, inner, actions = '') {
  const L = [
    ['sec', 'Ringkasan'], ['dashboard', '📊', 'Dashboard'], ['progress', '📈', 'Perkembangan santri'],
    ['sec', 'Peserta'], ['students', '👥', 'Santri, guru & umum'], ['rombel', '🏫', 'Rekap rombel'], ['attendance', '📋', 'Kehadiran'], ['photos', '🖼️', 'Foto profil'], ['waves', '🗂️', 'Gelombang & kursus'], ['schedules', '📅', 'Jadwal latihan'],
    ['sec', 'Materi'], ['materials', '🎬', 'Materi & soal'], ['present', '📽️', 'Presentasi pustaka'], ['voices', '🔊', 'Suara ElevenLabs'],
    ['sec', 'Penilaian'], ['bench', '🎓', 'Ujian patokan'], ['review', '✍️', 'Koreksi esai'], ['scores', '📝', 'Nilai'], ['minutes', '🧾', 'Berita acara & laporan'], ['gallery', '📸', 'Galeri acara'], ['reports', '📑', 'Laporan & evaluasi'], ['certificates', '🎓', 'Sertifikat'], ['export', '⬇️', 'Ekspor semua data'],
    ['sec', 'Sistem'], ['settings', '⚙️', 'Pengaturan']
  ];
  const TABS = [['dashboard', '📊', 'Dashboard'], ['progress', '📈', 'Perkembangan'], ['students', '👥', 'Santri'], ['rombel', '🏫', 'Rombel']];
  const nm = S.adm?.full_name || ''; const role = S.adm?.role === 'admin' ? 'Admin' : 'Guru';
  app.innerHTML = `<div class="adm"><aside class="side" id="admSide">${brandHTML('#/admin/dashboard')}
    ${L.map((x) => x[0] === 'sec' ? `<div class="sec">${x[1]}</div>` : `<a class="it ${active === x[0] ? 'on' : ''}" href="#/admin/${x[0]}"><span>${x[1]}</span>${x[2]}</a>`).join('')}
    <div class="sec">Lainnya</div><a class="it" href="javascript:void(0)" id="admPrev"><span>👁️</span>Pratinjau sebagai santri ↗</a><a class="it" href="#/login" target="_blank"><span>🧑‍🎓</span>Halaman masuk santri ↗</a><a class="it" href="#" data-install><span>📲</span>Pasang aplikasi</a>
    <div class="side-acc"><span class="av">${esc(initials(nm))}</span><span class="who"><b>${esc(nm)}</b><small>${role} · tetap masuk di perangkat ini</small></span><button class="side-out" id="admOut" title="Keluar dari panel admin">Keluar</button></div></aside>
    <div class="adm-scrim" id="admScrim"></div>
    <div class="adm-main"><div class="adm-top"><button class="adm-burger no-print" id="admMenu" aria-label="Buka menu">☰</button><h3 class="adm-title">${esc(title)}</h3><span class="spacer"></span>${actions ? `<div class="adm-acts no-print">${actions}</div>` : ''}<span class="chip adm-role ${isAdmin() ? 'dark' : ''}">${role}</span><b class="adm-name">${esc(nm)}</b></div>
    <div class="adm-body">${inner}</div></div>
    <nav class="adm-tabs no-print">${TABS.map(([k, ic, lab]) => `<a href="#/admin/${k}" class="${active === k ? 'on' : ''}"><span>${ic}</span>${lab}</a>`).join('')}<button id="admMore"><span>☰</span>Menu</button></nav></div>`;
  const root = $('.adm'); const openNav = (on) => root.classList.toggle('nav-open', on);
  $('#admMenu').onclick = () => openNav(true); $('#admMore').onclick = () => openNav(true); $('#admScrim').onclick = () => openNav(false);
  $$('#admSide a.it').forEach((a) => a.addEventListener('click', () => openNav(false)));
  $('#admPrev').onclick = async () => { const w = window.open('about:blank', '_blank'); try { const r = await admRpc('lab_admin_student_session'); w.location.href = `${location.pathname}#/preview/${r.token}`; } catch (e) { w.close(); handleErr(e); } };
  $('#admOut').onclick = async () => {
    if (!(await confirmBox('Keluar dari panel admin? Untuk masuk lagi kamu perlu nama pengguna dan kata sandi.', 'Ya, keluar', true))) return;
    try { await rpc('lab_logout', { p_token: S.admTok }); } catch { /* */ }
    localStorage.removeItem('lab_adm_tok'); S.admTok = null; S.adm = null; go('/admin');
  };
}
const body = () => $('.adm-body');

/* ---------- login & penyiapan ---------- */
route(/^\/admin\/?$/, async () => {
  if (S.admTok) {
    try { await loadAdm(); return go('/admin/dashboard'); } catch (e) {
      if (String(e?.message || e).includes('ADMIN_SESSION_INVALID')) { localStorage.removeItem('lab_adm_tok'); S.admTok = null; } else {
        app.innerHTML = `<div class="login-wrap" style="grid-template-columns:1fr"><section class="login-main"><div class="login-box" style="text-align:center"><div style="font-size:44px">📶</div><h2>Belum tersambung</h2>
          <p class="muted">Panel admin belum bisa dimuat karena koneksi terputus. Kamu tetap masuk; tidak perlu memasukkan kata sandi lagi.</p><button class="btn" id="admRetry">Coba lagi</button></div></section></div>`;
        $('#admRetry').onclick = () => render(); return;
      }
    }
  }
  let info = S.info; try { info = S.info = await rpc('lab_public_info'); } catch { /* */ }
  const setup = info && info.setup_needed;
  app.innerHTML = `<div class="login-wrap"><section class="login-side"><div>${brandHTML('#/admin').replace('class="brand"', 'class="brand" style="color:#fff"')}</div>
    <div><div class="ar-big">لوحة الإدارة</div><h1>Panel Admin & Guru</h1><p style="color:rgba(255,255,255,.82);max-width:460px">Kelola data santri, jadwal latihan, materi dan soal, unggah video, ambil nilai per santri atau per gelombang, dan buat laporan evaluasi kursus.</p></div>
    <small style="color:rgba(255,255,255,.6)">${esc(info?.institution || '')}</small>${WAVE}</section>
    <section class="login-main"><div class="login-box">${setup ? `<h2>Penyiapan admin pertama</h2><p class="muted">Belum ada akun admin. Buat akun admin pertama dengan kode penyiapan dari pengembang.</p>
      <form id="fs" class="col mt16"><label class="f">Kode penyiapan<input class="inp" name="code" required autocomplete="off"></label><label class="f">Nama lengkap<input class="inp" name="full" required></label><label class="f">Nama pengguna<input class="inp" name="user" required autocomplete="username"></label><label class="f">Kata sandi (min. 8 karakter)<input class="inp" type="password" name="pw" required minlength="8" autocomplete="new-password"></label><label class="f">Ulangi kata sandi<input class="inp" type="password" name="pw2" required autocomplete="new-password"></label><button class="btn lg">Buat akun admin</button></form>`
    : `<h2>Masuk admin / guru</h2><p class="muted">Gunakan akun yang dibuat oleh admin lab.</p>
      <form id="fl" class="col mt16"><label class="f">Nama pengguna<input class="inp" name="user" required autocomplete="username"></label><label class="f">Kata sandi<input class="inp" type="password" name="pw" required autocomplete="current-password"></label><button class="btn lg">Masuk</button></form>`}
      <p class="mt24" style="font-size:13px"><a href="#/login">← Masuk sebagai santri</a></p></div></section></div>`;
  const fs = $('#fs');
  if (fs) fs.onsubmit = async (e) => {
    e.preventDefault(); const f = new FormData(fs);
    if (f.get('pw') !== f.get('pw2')) return toast('Kata sandi tidak sama.', 'bad');
    try { const r = await rpc('lab_admin_setup', { p_code: f.get('code').trim(), p_username: f.get('user').trim(), p_full_name: f.get('full').trim(), p_password: f.get('pw') }); S.admTok = r.token; localStorage.setItem('lab_adm_tok', r.token); S.adm = null; toast('Akun admin dibuat.', 'ok'); go('/admin/dashboard'); } catch (er) { toast(errMsg(er), 'bad'); }
  };
  const fl = $('#fl');
  if (fl) fl.onsubmit = async (e) => {
    e.preventDefault(); const f = new FormData(fl); const b = $('button', fl); b.disabled = true;
    try { const r = await rpc('lab_admin_login', { p_username: f.get('user').trim(), p_password: f.get('pw') }); S.admTok = r.token; localStorage.setItem('lab_adm_tok', r.token); S.adm = null; go('/admin/dashboard'); } catch (er) { toast(errMsg(er), 'bad'); b.disabled = false; }
  };
});

/* ---------- dashboard ---------- */
route(/^\/admin\/dashboard$/, async () => {
  if (!needAdmin()) return; await loadAdm();
  admShell('dashboard', 'Dashboard', spinner());
  const d = await admRpc('lab_admin_dashboard');
  const mb = (b) => b == null ? '–' : b > 1e9 ? num(b / 1e9, 2) + ' GB' : num(b / 1e6, 1) + ' MB';
  const lvTable = (key, lang) => LEVELS.map((l) => `<div class="row between" style="padding:4px 0">${lvChip(lang, l)}<b>${num(d.reach?.[key]?.[l] || 0)} santri</b></div>`).join('');
  body().innerHTML = `<div class="grid g4">
      <div class="kpi"><div class="lbl">Santri terdaftar</div><div class="val">${num(d.students_total)}</div><div class="sub">${num(d.students_activated)} sudah aktivasi · ${num(d.guru_total || 0)} guru · ${num(d.umum_total || 0)} umum</div></div>
      <div class="kpi"><div class="lbl">Aktif 7 hari</div><div class="val">${num(d.active_7d)}</div><div class="sub">santri berlatih pekan ini</div></div>
      <div class="kpi"><div class="lbl">Pengerjaan 7 hari</div><div class="val">${num(d.attempts_7d)}</div><div class="sub">${num(d.attempts_today)} hari ini</div></div>
      <div class="kpi"><div class="lbl">Rata-rata nilai 7 hari</div><div class="val">${num(d.avg_7d, 1)}</div><div class="sub">${num(d.pass_rate_7d, 0)}% mencapai KKM · ${num(d.imla_7d)} imla'</div></div></div>
    ${d.review_pending ? `<a class="card soft mt16 row between" href="#/admin/review" style="color:inherit;text-decoration:none"><span>✍️ <b>${num(d.review_pending)} pengerjaan</b> berisi esai menunggu koreksi.</span><span class="btn sm">Koreksi sekarang →</span></a>` : ''}
    <div class="grid g3 mt16">
      <div class="card" style="grid-column:span 2"><div class="card-h"><h3>Aktivitas 14 hari terakhir</h3><small>jumlah pengerjaan per hari</small></div>${barChart(d.activity || [], { label: (r) => new Date(r.d).getDate(), value: (r) => r.n })}</div>
      <div class="card"><h3>Sebaran level</h3><small class="muted">Level tertinggi dengan stage lulus (santri)</small><details open><summary><b>Istima' Arab</b></summary>${lvTable('ar', 'ar')}</details><details><summary><b>Inggris</b></summary>${lvTable('en', 'en')}</details><details><summary><b>Imla' Roqmi</b></summary>${lvTable('imla', 'ar')}</details><details><summary><b>Digital Dictation</b></summary>${lvTable('imla_en', 'en')}</details></div></div>
    <div class="grid g3 mt16">
      <div class="card"><h3>XP tertinggi</h3>${(d.top || []).map((t, i) => `<div class="row between" style="padding:7px 0;border-bottom:1px solid var(--line2)"><span><b>${i + 1}.</b> ${esc(t.full_name)} <small>· Kls ${t.kelas}</small></span><b>${num(t.xp)}</b></div>`).join('') || '<div class="empty">Belum ada data</div>'}</div>
      <div class="card"><h3>Perlu perhatian</h3><small class="muted">Rata-rata &lt; 60 (min. 2 pengerjaan)</small>${(d.attention || []).map((t) => `<a class="row between" href="#/admin/student/${t.id}" style="padding:7px 0;border-bottom:1px solid var(--line2);color:inherit"><span>${esc(t.full_name)} <small>· Kls ${t.kelas}</small></span><span class="chip bad">${num(t.avg, 1)}</span></a>`).join('') || '<div class="empty">Tidak ada. Bagus!</div>'}</div>
      <div class="card"><h3>Materi & penyimpanan</h3><div class="row between" style="padding:7px 0"><span>Stage tampil</span><b>${num(d.units_total)}</b></div><div class="row between" style="padding:7px 0"><span>Soal</span><b>${num(d.questions_total)}</b></div><div class="row between" style="padding:7px 0"><span>Stage imla'</span><b>${num(d.units_imla)}</b></div><div class="row between" style="padding:7px 0"><span>Stage dibacakan ustadz</span><b class="${d.units_without_video ? 'chip warn' : ''}">${num(d.units_without_video)}</b></div><div class="row between" style="padding:7px 0"><span>Penyimpanan video</span><b>${mb(d.storage_bytes)}</b></div><div class="bar mt8"><i style="width:${Math.min(100, (d.storage_bytes || 0) / 1e9 * 100)}%"></i></div><small class="muted">Batas paket gratis Supabase: 1 GB</small></div></div>
    <div class="card mt16"><div class="card-h"><h3>Pengerjaan terbaru</h3><a href="#/admin/scores">Lihat semua nilai →</a></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Waktu</th><th>Peserta</th><th>Jalur</th><th>Level</th><th>Materi</th><th class="num">Nilai</th></tr></thead><tbody>
      ${(d.recent || []).map((r) => `<tr><td>${fmtDT(r.submitted_at)}</td><td>${esc(r.full_name)} <small>· ${esc(r.skind === 'santri' ? 'Kls ' + (r.kelas || '') : KINDS[r.skind] || '')}</small></td><td>${esc(trackOf(r))}</td><td>${esc(lvName(r.lang, r.level))}</td><td class="${r.lang === 'ar' ? 'ar-inline' : ''}">${esc(r.title ? `Stage ${r.seq} · ${r.title}` : KIND[r.kind])}</td><td class="num"><b>${num(r.score)}</b></td></tr>`).join('') || '<tr><td colspan="6" class="empty">Belum ada pengerjaan.</td></tr>'}</tbody></table></div></div>`;
});

/* ---------- santri ---------- */
const KINDS = { santri: 'Santri', guru: 'Guru', umum: 'Umum' };
function studentForm(s = {}) {
  const kd = s.kind || 'santri';
  return `<form id="sf" class="col"><div class="grid g2"><label class="f">Jenis akun<select class="inp" name="kind" id="kd">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}" ${kd === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="f">Status<select class="inp" name="active"><option value="true" ${s.active !== false ? 'selected' : ''}>Aktif</option><option value="false" ${s.active === false ? 'selected' : ''}>Nonaktif</option></select></label></div>
    <label class="f">Nama lengkap<input class="inp" name="full_name" value="${esc(s.full_name || '')}" required></label>
    <div class="grid g2 k-santri"><label class="f">Stambuk pendek<input class="inp" name="stambuk" value="${esc(kd === 'santri' ? s.stambuk || '' : '')}"></label><label class="f">Stambuk panjang<input class="inp" name="stambuk2" value="${esc(s.stambuk2 || '')}" placeholder="contoh: 1.47.90256"></label></div>
    <div class="grid g2 k-santri"><label class="f">Kelas KMI<select class="inp" name="kelas"><option value="">–</option>${[1, 2, 3, 4, 5, 6].map((k) => `<option value="${k}" ${s.kelas === k ? 'selected' : ''}>Kelas ${k}</option>`).join('')}</select></label><label class="f">Rombel<input class="inp" name="rombel" value="${esc(s.rombel || '')}" placeholder="contoh: 1B, 3 Int C"></label></div>
    <div class="grid g2 k-guru"><label class="f">Tahun pengabdian<input class="inp" name="thn" value="${esc(s.thn || '')}" placeholder="I, II, III, …"></label><label class="f">Bagian / kamar<input class="inp" name="bagian" value="${esc(s.bagian || '')}"></label></div>
    <div class="grid g2 k-umum"><label class="f">Nama pengguna<input class="inp" name="username" value="${esc(s.username || '')}" autocomplete="off"></label><label class="f">${s.id ? 'Kata sandi baru (kosongkan jika tidak diubah)' : 'Kata sandi (min. 6 karakter)'}<input class="inp" type="password" name="password" autocomplete="new-password"></label></div>
    <div class="grid g2"><label class="f">Asal daerah / instansi<input class="inp" name="origin" value="${esc(s.origin || '')}" placeholder="contoh: Kediri, Jawa Timur"></label><label class="f">Kamar / asrama<input class="inp" name="room" value="${esc(s.room || '')}"></label></div>
    <label class="f">Catatan<textarea class="inp" name="notes">${esc(s.notes || '')}</textarea></label>
    ${s.id ? '' : '<small class="muted">Semua peserta mulai dari Mubtadi\' 1 (stage 1–2 di Mubtadi\' 1, Mubtadi\' 2, dan Mutawassith 1 terbuka). Guru semua level terbuka.</small>'}
    <div class="row end"><button class="btn">Simpan</button></div></form>`;
}
function openStudentModal(s, onDone) {
  modal({
    title: s && s.id ? 'Ubah data peserta' : 'Tambah peserta', body: studentForm(s || {}),
    onMount: (m) => {
      const sync = () => { const k = $('#kd', m.el).value; ['santri', 'guru', 'umum'].forEach((x) => $$('.k-' + x, m.el).forEach((el) => { el.style.display = x === k ? '' : 'none'; })); };
      $('#kd', m.el).onchange = sync; sync();
      $('#sf', m.el).onsubmit = async (e) => {
        e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
        const data = { ...f, kelas: f.kelas ? Number(f.kelas) : null, active: f.active === 'true' }; if (s && s.id) data.id = s.id;
        if (!data.password) delete data.password;
        try { await admRpc('lab_admin_save_student', { p_data: data }); toast('Data tersimpan.', 'ok'); m.close(); onDone && onDone(); } catch (er) { toast(errMsg(er), 'bad'); }
      };
    }
  });
}
function parseCSV(text) {
  const lines = text.replace(/\r/g, '').split('\n').filter((l) => l.trim());
  if (!lines.length) return [];
  const h = lines[0];
  const d = h.includes('\t') ? '\t' : (h.match(/;/g) || []).length >= (h.match(/,/g) || []).length && h.includes(';') ? ';' : ',';
  const split = (line) => { const out = []; let cur = '', q = false; for (let i = 0; i < line.length; i++) { const c = line[i]; if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; } else if (c === '"') q = true; else if (c === d) { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out.map((x) => x.trim()); };
  const rows = lines.map(split);
  const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '');
  const MAP = { stambuk: ['stambuk', 'stambukpendek', 'nostambuk', 'nomorstambuk', 'nis', 'nopendaftaran', 'nomorpendaftaran', 'noinduk', 'nomor'], stambuk2: ['stambukpanjang', 'stambuk2', 'stambuklengkap'], absen: ['noabsen', 'absen', 'nomorabsen'], full_name: ['nama', 'namalengkap', 'name', 'fullname', 'namasantri'], kelas: ['kelas', 'class', 'kls'], origin: ['asal', 'asaldaerah', 'daerah', 'origin', 'kota', 'alamat'], gender: ['jk', 'jeniskelamin', 'gender', 'lp'], room: ['kamar', 'asrama', 'room', 'rayon'] };
  const head = rows[0].map(norm); const idx = {};
  for (const k in MAP) { for (const name of MAP[k]) { const i = head.indexOf(name); if (i >= 0) { idx[k] = i; break; } } }
  if (idx.stambuk != null && idx.stambuk2 == null) { const j = head.findIndex((x, i) => i !== idx.stambuk && x === head[idx.stambuk]); if (j >= 0) idx.stambuk2 = j; }
  let data = rows;
  if (idx.stambuk != null && idx.full_name != null) data = rows.slice(1); else Object.assign(idx, { stambuk: 0, full_name: 1, kelas: 2, origin: 3 });
  const roman = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6 };
  return data.map((r) => {
    const kraw = String(r[idx.kelas] ?? '').trim(); const km = kraw.match(/\d+/); let kelas = km ? Number(km[0]) : roman[kraw.toLowerCase().replace(/kelas\s*/, '')] || null;
    let g = idx.gender != null ? String(r[idx.gender] || '').trim().toUpperCase()[0] : ''; if (g !== 'L' && g !== 'P') g = '';
    const s2 = idx.stambuk2 != null ? String(r[idx.stambuk2] || '').trim() : ''; const m2 = s2.match(/^\d+\.\d+\.(\d+)$/);
    return { stambuk: m2 ? m2[1] : r[idx.stambuk] || '', stambuk2: s2, full_name: r[idx.full_name] || '', kelas, rombel: /[a-z]/i.test(kraw) && !/^kelas/i.test(kraw) ? kraw : '', absen: idx.absen != null ? r[idx.absen] || '' : '', origin: idx.origin != null ? r[idx.origin] || '' : '', gender: g, room: idx.room != null ? r[idx.room] || '' : '' };
  }).filter((r) => r.stambuk || r.full_name);
}
function openImportModal(onDone) {
  let rows = [];
  modal({
    title: 'Impor data santri', wide: true,
    body: `<p class="muted">Tempel dari Excel/Google Sheet atau unggah berkas CSV. Kolom yang dikenali: <b>stambuk, nama, kelas, asal/daerah</b>, serta opsional <b>stambuk panjang</b> (kolom stambuk kedua), <b>no absen</b>, <b>jk</b>, dan <b>kamar</b>. Kelas boleh berisi rombel, mis. <b>1B</b> atau <b>3 Int C</b>. Jika ada stambuk panjang, stambuk pendek otomatis diambil dari angka terakhirnya (1.47.<b>90256</b> → 90256). Baris pertama boleh berisi judul kolom. Stambuk yang sudah ada akan diperbarui, bukan digandakan.</p>
      <div class="row mb8"><button class="btn ghost sm" id="tpl">Unduh templat CSV</button><input type="file" id="csvf" accept=".csv,.txt" class="inp" style="max-width:320px"></div>
      <textarea class="inp" id="csvt" style="min-height:160px;font-family:ui-monospace,monospace;font-size:13px" placeholder="stambuk;nama;kelas;asal&#10;2025001;Ahmad Fauzi;1;Kediri&#10;2025002;Muhammad Rizki;2;Magelang"></textarea>
      <div class="row between mt8"><label class="f" style="min-width:260px">Masukkan ke gelombang (opsional)<select class="inp" id="iw"><option value="">– tidak –</option></select></label><div id="prev" class="muted"></div></div>
      <div id="ptbl" class="mt8"></div><div class="row end mt16"><button class="btn" id="doimp" disabled>Impor</button></div>`,
    onMount: async (m) => {
      const el = m.el; const ws = await getWaves().catch(() => []);
      $('#iw', el).innerHTML += ws.map((w) => `<option value="${w.id}">${esc(w.name)}</option>`).join('');
      const upd = () => {
        rows = parseCSV($('#csvt', el).value); const bad = rows.filter((r) => !r.stambuk || !r.full_name || !(r.kelas >= 1 && r.kelas <= 6));
        $('#prev', el).innerHTML = rows.length ? `<b>${rows.length}</b> baris terbaca${bad.length ? ` · <span style="color:var(--bad)">${bad.length} baris tidak lengkap akan dilewati</span>` : ''}` : '';
        $('#ptbl', el).innerHTML = rows.length ? `<div class="tbl-wrap" style="max-height:220px"><table class="tbl"><thead><tr><th>Stambuk</th><th>Stambuk panjang</th><th>Nama</th><th>Kelas</th><th>Asal</th></tr></thead><tbody>${rows.slice(0, 50).map((r) => `<tr><td>${esc(r.stambuk)}</td><td>${esc(r.stambuk2)}</td><td>${esc(r.full_name)}</td><td>${r.kelas ? esc(r.rombel || r.kelas) : '<span class="chip bad">?</span>'}</td><td>${esc(r.origin)}</td></tr>`).join('')}</tbody></table></div>` : '';
        $('#doimp', el).disabled = !rows.length;
      };
      $('#csvt', el).oninput = upd;
      $('#csvf', el).onchange = (e) => { const f = e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { $('#csvt', el).value = rd.result; upd(); }; rd.readAsText(f); };
      $('#tpl', el).onclick = () => download('templat-santri.csv', 'stambuk;stambuk panjang;nama;kelas;asal;no absen\n90256;1.47.90256;Ahmad Fikri;1B;Indramayu;1\n89775;1.46.89775;Ahmad Kanzan;3 Int B;Lombok Barat;1');
      $('#doimp', el).onclick = async (e) => {
        e.target.disabled = true; e.target.textContent = 'Mengimpor…';
        try { const r = await admRpc('lab_admin_import_students', { p_rows: rows.filter((x) => x.stambuk && x.full_name && x.kelas >= 1 && x.kelas <= 6), p_wave: nz($('#iw', el).value) ? Number($('#iw', el).value) : null }); toast(`Impor selesai: ${r.inserted} baru, ${r.updated} diperbarui${r.skipped ? ', ' + r.skipped + ' dilewati' : ''}.`, 'ok'); m.close(); onDone && onDone(); } catch (er) { toast(errMsg(er), 'bad'); e.target.disabled = false; e.target.textContent = 'Impor'; }
      };
    }
  });
}
function openGuruImportModal(onDone) {
  let rows = [];
  modal({
    title: 'Impor data guru', wide: true,
    body: `<p class="muted">Tempel dari Excel dengan kolom <b>nama; thn; daerah; bagian</b>. Guru masuk ke aplikasi dengan memilih tahun pengabdian lalu namanya. Nama yang sudah ada akan diperbarui.</p>
      <textarea class="inp" id="gt" style="min-height:180px;font-family:ui-monospace,monospace;font-size:13px" placeholder="nama;thn;daerah;bagian&#10;Soleh Solehuddin;VI;Banyuasin;Staf Pengasuhan Santri"></textarea>
      <div id="gprev" class="muted mt8"></div><div class="row end mt16"><button class="btn" id="gdo" disabled>Impor</button></div>`,
    onMount: (m) => {
      const el = m.el;
      $('#gt', el).oninput = () => {
        const lines = $('#gt', el).value.replace(/\r/g, '').split('\n').filter((l) => l.trim());
        const d = lines[0] && lines[0].includes('\t') ? '\t' : ';';
        const norm = (x) => x.toLowerCase().replace(/[^a-z]/g, '');
        let cols = lines.map((l) => l.split(d).map((x) => x.trim()));
        let ix = { full_name: 0, thn: 1, origin: 2, bagian: 3 };
        if (cols[0] && cols[0].some((c) => ['nama', 'name'].includes(norm(c)))) {
          const h = cols[0].map(norm); ix = { full_name: h.findIndex((x) => ['nama', 'name', 'namalengkap'].includes(x)), thn: h.findIndex((x) => ['thn', 'tahun', 'tahunpengabdian'].includes(x)), origin: h.findIndex((x) => ['daerah', 'asal', 'origin'].includes(x)), bagian: h.findIndex((x) => ['bagian', 'kamar', 'staf'].includes(x)) };
          cols = cols.slice(1);
        }
        rows = cols.map((c) => ({ full_name: c[ix.full_name] || '', thn: ix.thn >= 0 ? c[ix.thn] || '' : '', origin: ix.origin >= 0 ? c[ix.origin] || '' : '', bagian: ix.bagian >= 0 ? c[ix.bagian] || '' : '' })).filter((r) => r.full_name && !/^\d+$/.test(r.full_name));
        $('#gprev', el).innerHTML = rows.length ? `<b>${rows.length}</b> guru terbaca` : '';
        $('#gdo', el).disabled = !rows.length;
      };
      $('#gdo', el).onclick = async (e) => {
        e.target.disabled = true;
        try { const r = await admRpc('lab_admin_import_guru', { p_rows: rows }); toast(`Impor guru selesai: ${r.inserted} baru, ${r.updated} diperbarui.`, 'ok'); m.close(); onDone && onDone(); } catch (er) { toast(errMsg(er), 'bad'); e.target.disabled = false; }
      };
    }
  });
}
route(/^\/admin\/students$/, async () => {
  if (!needAdmin()) return; await loadAdm();
  const F = A.st || (A.st = { q: '', kelas: '', wave: '', kind: 'santri' });
  admShell('students', 'Data peserta', spinner(), `<button class="btn ghost sm" id="exp">Ekspor CSV</button>${isAdmin() ? '<button class="btn ghost sm" id="imp">Impor santri</button><button class="btn ghost sm" id="impg">Impor guru</button><button class="btn ghost sm" id="add">+ Guru / umum</button><button class="btn sm" id="addS1">+ Tambah santri</button>' : ''}`);
  const waves = await getWaves(true);
  body().innerHTML = `<div class="filters mb16"><label class="f">Jenis<select class="inp" id="kd"><option value="">Semua</option>${Object.entries(KINDS).map(([k, v]) => `<option value="${k}" ${F.kind === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label class="f" style="flex:1;min-width:220px">Cari<input class="inp" id="q" placeholder="Nama, stambuk, rombel, bagian, atau asal" value="${esc(F.q)}"></label><label class="f">Kelas<select class="inp" id="k">${kelasOpts(F.kelas)}</select></label><label class="f">Gelombang<select class="inp" id="w">${waveOpts(waves, F.wave)}</select></label></div>
    <div class="row between mb8"><div id="cnt" class="muted"></div><div class="row" id="bulk" style="display:none"><select class="inp" id="bw" style="width:auto">${waveOpts(waves, '', 'Pilih gelombang…')}</select><button class="btn sm" id="bwAdd">Masukkan ke gelombang</button></div></div><div id="tb">${spinner()}</div>`;
  let rows = [];
  const load = async () => { $('#tb').innerHTML = spinner(); rows = await admRpc('lab_admin_students', { p_q: nz(F.q), p_kelas: F.kelas ? Number(F.kelas) : null, p_wave: F.wave ? Number(F.wave) : null, p_kind: F.kind || null }); draw(); };
  const draw = () => {
    $('#cnt').innerHTML = `<b>${rows.length}</b> ${F.kind ? KINDS[F.kind].toLowerCase() : 'peserta'} · ${rows.filter((r) => r.activated_at).length} sudah pernah masuk`;
    $('#tb').innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th><input type="checkbox" id="all"></th><th>Stambuk / akun</th><th>Nama</th><th>Kelas / tahun</th><th>Asal</th><th class="num">XP</th><th class="num">Latihan</th><th class="num">Rata-rata</th><th>Terakhir aktif</th><th>Status</th></tr></thead><tbody>
      ${rows.length ? rows.map((r) => `<tr class="click" data-id="${r.id}"><td onclick="event.stopPropagation()"><input type="checkbox" class="ck" value="${r.id}"></td><td>${r.kind === 'santri' ? `<b>${esc(r.stambuk)}</b>${r.stambuk2 ? `<br><small class="muted">${esc(r.stambuk2)}</small>` : ''}` : r.kind === 'umum' ? `<span class="chip">Umum</span> <small>@${esc(r.username || '')}</small>` : '<span class="chip gray">Guru</span>'}</td><td>${esc(r.full_name)}${r.kind === 'guru' && r.bagian ? `<br><small class="muted">${esc(r.bagian)}</small>` : ''}</td><td>${r.kind === 'guru' ? 'Thn ' + esc(r.thn || '–') : esc(r.rombel || r.kelas || '–')}</td><td>${esc(r.origin || '')}</td><td class="num">${num(r.xp)}</td><td class="num">${num(r.attempts)}</td><td class="num">${num(r.avg, 1)}</td><td>${r.last_active ? fmtD(r.last_active) : '–'}</td><td>${!r.active ? '<span class="chip gray">Nonaktif</span>' : r.activated_at ? '<span class="chip ok">Aktif</span>' : '<span class="chip warn">Belum aktivasi</span>'}</td></tr>`).join('') : '<tr><td colspan="12" class="empty">Belum ada data. Klik “Impor” atau “Tambah”.</td></tr>'}</tbody></table></div>`;
    $$('tr.click').forEach((tr) => { tr.onclick = () => go(`/admin/student/${tr.dataset.id}`); });
    const updBulk = () => { $('#bulk').style.display = $$('.ck:checked').length ? 'flex' : 'none'; };
    $$('.ck').forEach((c) => { c.onchange = updBulk; });
    const all = $('#all'); if (all) all.onchange = () => { $$('.ck').forEach((c) => { c.checked = all.checked; }); updBulk(); };
  };
  let tmo; $('#q').oninput = (e) => { F.q = e.target.value; clearTimeout(tmo); tmo = setTimeout(load, 350); };
  $('#k').onchange = (e) => { F.kelas = e.target.value; load(); };
  $('#kd').onchange = (e) => { F.kind = e.target.value; load(); };
  $('#w').onchange = (e) => { F.wave = e.target.value; load(); };
  $('#bwAdd').onclick = async () => { const w = $('#bw').value; if (!w) return toast('Pilih gelombang dulu.'); const ids = $$('.ck:checked').map((c) => c.value); try { const r = await admRpc('lab_admin_wave_add', { p_wave: Number(w), p_student_ids: ids, p_kelas: null }); toast(`${r.added} santri dimasukkan ke gelombang.`, 'ok'); load(); } catch (e) { handleErr(e); } };
  const add = $('#add'); if (add) add.onclick = () => openStudentModal({ kind: 'guru' }, load);
  const addS1 = $('#addS1'); if (addS1) addS1.onclick = () => openSantriAdd({ kelas: F.kelas ? Number(F.kelas) : null }, load);
  const imp = $('#imp'); if (imp) imp.onclick = () => openImportModal(load);
  const impg = $('#impg'); if (impg) impg.onclick = () => openGuruImportModal(load);
  $('#exp').onclick = () => download(`peserta-${new Date().toISOString().slice(0, 10)}.csv`, toCSV(rows, [{ label: 'jenis', get: 'kind' }, { label: 'stambuk', get: (r) => r.kind === 'santri' ? r.stambuk : '' }, { label: 'stambuk_panjang', get: 'stambuk2' }, { label: 'nama_pengguna', get: 'username' }, { label: 'nama', get: 'full_name' }, { label: 'kelas', get: 'kelas' }, { label: 'rombel', get: 'rombel' }, { label: 'thn', get: 'thn' }, { label: 'bagian', get: 'bagian' }, { label: 'asal', get: 'origin' }, { label: 'jk', get: 'gender' }, { label: 'kamar', get: 'room' }, { label: 'xp', get: 'xp' }, { label: 'jumlah_latihan', get: 'attempts' }, { label: 'rata_rata', get: (r) => r.avg == null ? '' : Number(r.avg).toFixed(1).replace('.', ',') }, { label: 'terakhir_aktif', get: 'last_active' }, { label: 'gelombang', get: (r) => (r.waves || []).join(', ') }]));
  load();
});
const trackOf = (r) => r.track === 'prep' ? `${r.lang === 'en' ? 'TOEFL' : 'TOAFL'}${r.kind === 'sim' ? ' · Simulasi' : r.kind === 'bench' ? ' · Ujian patokan' : ''}` : r.track === 'imla' ? (r.lang === 'en' ? 'Digital Dictation' : "Imla' Roqmi") : `${LANG[r.lang]?.skill || ''} ${r.lang === 'ar' ? 'Arab' : 'Inggris'}`;
const matLabel = (r) => r.kind === 'unit' ? `Stage ${r.seq} · ${r.title || ''}` : KIND[r.kind] || r.kind;
function attemptsTable(rows, withStudent) {
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Waktu</th>${withStudent ? '<th>Stambuk</th><th>Nama</th><th>Kelas</th>' : ''}<th>Jalur</th><th>Level</th><th>Materi</th><th class="num">Poin</th><th class="num">Nilai</th><th>Bintang</th><th>KKM</th><th class="num">Durasi</th></tr></thead><tbody>
    ${rows.length ? rows.map((r) => `<tr class="click" data-att="${r.id}"><td>${fmtDT(r.submitted_at)}</td>${withStudent ? `<td>${esc(r.stambuk)}</td><td>${esc(r.full_name)}</td><td>${esc(r.rombel || r.kelas || r.thn || '')}</td>` : ''}<td>${esc(trackOf(r))}</td><td>${lvChip(r.lang, r.level)}</td><td class="${r.lang === 'ar' ? 'ar-inline' : ''}">${esc(matLabel(r))}${r.needs_review ? ' <span class="chip warn" title="Esai belum dikoreksi">📝</span>' : r.reviewed_at ? ' <span class="chip ok" title="Sudah dikoreksi">✓</span>' : ''}</td><td class="num">${num(r.points, 1)}/${num(r.max_points, 1)}</td><td class="num"><b>${num(r.score)}</b></td><td>${starsHTML(r.stars)}</td><td>${r.passed ? '<span class="chip ok">Lulus</span>' : '<span class="chip warn">Belum</span>'}</td><td class="num">${fmtDur(r.duration_sec)}</td></tr>`).join('') : `<tr><td colspan="${withStudent ? 12 : 9}" class="empty">Belum ada data.</td></tr>`}</tbody></table></div>`;
}
function bindAttemptRows(root) {
  $$('tr[data-att]', root).forEach((tr) => { tr.onclick = () => openAttempt(tr.dataset.att); });
}
async function openAttempt(id, onSaved) {
  try {
    const r = await admRpc('lab_admin_attempt', { p_id: id });
    const typed = (r.review || []).filter((q) => ['essay', 'jumlah', 'tarkib', 'short'].includes(q.qtype));
    modal({ title: `${r.full_name} · ${r.track === 'imla' ? trackOf(r) : KIND[r.kind]} · nilai ${num(r.score)}`, wide: true, body: `${kunciNote(r.lock) ? `<div class="card soft kc-note mb8">🔒 <b>Catatan pengawasan:</b> ${esc(kunciNote(r.lock))}.</div>` : ''}<div class="row mb16"><span class="chip">${LANG[r.lang].name}</span>${lvChip(r.lang, r.level)}<span class="chip gray">${fmtDT(r.submitted_at)}</span><span class="chip gray">${num(r.points, 1)}/${num(r.max_points, 1)} poin</span>${r.needs_review ? '<span class="chip warn">Perlu koreksi esai</span>' : r.reviewed_at ? `<span class="chip ok">Dikoreksi ${esc(r.reviewed_by || '')}</span>` : ''}${typed.length ? '<button class="btn sm" id="goGrade">📝 Koreksi soal ketik</button>' : ''}</div><div class="col">${reviewHTML(r.review || [], r.lang)}</div>`,
      onMount: (m) => { const b = $('#goGrade', m.el); if (b) b.onclick = () => { m.close(); openGrader(r, onSaved); }; } });
  } catch (e) { handleErr(e); }
}
// lembar koreksi: ustadz memberi poin dan catatan untuk soal ketik
function openGrader(r, onSaved) {
  const items = (r.review || []).filter((q) => ['essay', 'jumlah', 'tarkib', 'short'].includes(q.qtype));
  const ar = r.lang === 'ar';
  modal({ title: `Koreksi · ${r.full_name}`, wide: true, body: `${kunciNote(r.lock) ? `<div class="card soft kc-note mb8">🔒 <b>Catatan pengawasan:</b> ${esc(kunciNote(r.lock))}.</div>` : ''}<p class="muted">Nilai otomatis sudah terisi. Ubah poinnya bila perlu, beri catatan singkat, lalu simpan. Nilai stage dihitung ulang.</p>
    <div class="col">${items.map((q) => `<div class="review-item" data-q="${q.id}"><div class="row between"><b>${esc(qtypeName(q.qtype, r.lang))} · ${esc(skillName(q.skill, r.lang))}</b><small class="muted">otomatis: ${num(q.pts, 1)}/${num(q.max, 1)}</small></div>
      <div class="qprompt ${ar ? 'ar' : ''}" style="font-size:${ar ? 20 : 15}px;margin:6px 0">${esc(q.prompt)}</div>
      <div class="dlabel">Jawaban santri</div><div class="yours ${ar ? 'ar' : ''}" dir="${ar ? 'rtl' : 'ltr'}">${esc(q.answer || '–')}</div>
      ${q.model_answer ? `<div class="dlabel">Jawaban model</div><div class="model ${ar ? 'ar' : ''}" dir="${ar ? 'rtl' : 'ltr'}">${esc(q.model_answer)}</div>` : ''}
      ${q.fb ? `<small class="muted">${esc(q.fb)}</small>` : ''}
      <div class="grid g3 mt8"><label class="f">Poin (0–${num(q.max, 1)})<input class="inp" type="number" step="0.5" min="0" max="${q.max}" data-pts value="${q.pts ?? 0}"></label><label class="f" style="grid-column:span 2">Catatan untuk santri<input class="inp" data-note value="${esc(q.tchr || '')}" placeholder="mis. Tarkibnya tepat, tapi perhatikan ال"></label></div>
      <div class="row mt8">${[0, 0.5, 1].map((f) => `<button type="button" class="btn ghost sm" data-quick="${f}">${f === 0 ? '0' : f === 1 ? 'Penuh' : 'Setengah'}</button>`).join('')}</div></div>`).join('')}</div>
    <div class="row end mt16"><button class="btn ghost" id="gSave0">Simpan, belum selesai</button><button class="btn ok" id="gSave">Simpan & tandai selesai</button></div>`,
  onMount: (m) => {
    $$('[data-q]', m.el).forEach((el) => { const mx = Number(items.find((q) => String(q.id) === el.dataset.q).max); $$('[data-quick]', el).forEach((b) => { b.onclick = () => { $('[data-pts]', el).value = mx * Number(b.dataset.quick); }; }); });
    const save = async (done) => {
      const g = {}; $$('[data-q]', m.el).forEach((el) => { g[el.dataset.q] = { pts: Number($('[data-pts]', el).value || 0), note: $('[data-note]', el).value.trim() }; });
      try { const x = await admRpc('lab_admin_grade', { p_attempt: r.attempt_id, p_grades: g, p_done: done }); toast(`Tersimpan. Nilai sekarang ${num(x.score)}.`, 'ok'); m.close(); onSaved && onSaved(); } catch (e) { handleErr(e); }
    };
    $('#gSave', m.el).onclick = () => save(true); $('#gSave0', m.el).onclick = () => save(false);
  } });
}
function stateGrid(st, lang, title) {
  if (!st) return '';
  return `<div class="card"><h3>${title}</h3>${st.staff ? '<small class="muted">Semua terbuka (guru/admin).</small>' : ''}<div class="sgrid">${st.levels.map((l) => `<div class="srow"><span class="lv">${lvChip(lang, l.level)}</span>${l.units.map((u) => `<span class="sc ${u.passed ? 'ok' : u.open ? 'op' : 'lk'}" title="Stage ${u.pos}: ${esc(u.title)}${u.best != null ? ' · terbaik ' + num(u.best) : ''}">${u.passed ? '★' : u.open ? u.pos : '🔒'}</span>`).join('') || '<small class="muted">–</small>'}<small class="muted">${l.passed}/${l.n}</small></div>`).join('')}</div>
    <small class="muted">★ lulus · angka = terbuka · 🔒 terkunci${st.gate_w ? ' · ⚡ loncat Mutawassith' : ''}${st.gate_q ? ' · ⚡ loncat Mutaqaddim' : ''}</small></div>`;
}
route(/^\/admin\/student\/([0-9a-f-]+)$/, async (id) => {
  if (!needAdmin()) return; await loadAdm();
  admShell('students', 'Detail peserta', spinner());
  const [d, prof] = await Promise.all([admRpc('lab_admin_student_detail', { p_id: id }), admRpc('lab_admin_profile', { p_id: id }).catch(() => null)]); const s = d.student;
  const P = prof ? deriveProfile(prof) : null;
  const ovOpts = (v) => [0, 1, 2, 3, 4, 5, 6].map((l) => `<option value="${l}" ${Number(v) === l ? 'selected' : ''}>${l === 0 ? 'Ikuti aturan stage' : `Buka penuh s.d. ${LV6[l].name}`}</option>`).join('');
  body().innerHTML = `<div class="crumb"><a href="#/admin/students">Data peserta</a> › ${esc(s.full_name)}</div>
    <div class="grid g3"><div class="card"><div class="row">${avatarHTML(prof?.profile, s.full_name, 'lg')}<div><h2 class="mb0">${esc(s.full_name)}</h2><div class="muted">${esc(KINDS[s.kind] || s.kind)} · ${esc(s.kind === 'guru' ? 'Tahun ' + (s.thn || '–') : kelasLabel(s.kelas, s.rombel))}</div></div></div>
      <div class="mt16">${[['Stambuk', [s.stambuk, s.stambuk2].filter(Boolean).join(' · ')], ['Asal', s.origin], ['Jenis kelamin', s.gender === 'L' ? 'Laki-laki' : s.gender === 'P' ? 'Perempuan' : '–'], ['Kamar', s.room], ['Aktivasi', s.activated_at ? fmtDT(s.activated_at) : 'Belum'], ['Gelombang', (d.waves || []).map((w) => w.name).join(', ')], ['Catatan', s.notes]].map(([k, v]) => `<div class="row between" style="padding:6px 0;border-bottom:1px solid var(--line2)"><small>${k}</small><b style="text-align:right">${esc(v || '–')}</b></div>`).join('')}</div>
      ${isAdmin() ? '<div class="row mt16"><button class="btn ghost sm" id="ed">Ubah data</button><button class="btn danger sm" id="del">Hapus</button><button class="btn ghost sm" data-print="1">Cetak rapor</button><button class="btn ghost sm" id="certS">🎓 Sertifikat</button></div>' : '<div class="row mt16"><button class="btn ghost sm" data-print="1">Cetak rapor</button><button class="btn ghost sm" id="certS">🎓 Sertifikat</button></div>'}
      ${s.kind === 'santri' && s.kelas ? `<div class="mt8"><a href="${rombelHref(s.kelas, s.rombel)}">Rekap rombel ${esc(s.rombel || 'kelas ' + s.kelas)} →</a></div>` : ''}</div>
      <div class="card"><h3>Statistik</h3><div class="grid g2"><div class="stat"><b>${num(s.xp)}</b><span>XP</span></div><div class="stat"><b>${num(s.streak_weeks)}</b><span>Pekan beruntun</span></div><div class="stat"><b>${num(d.attempts.length)}</b><span>Pengerjaan</span></div><div class="stat"><b>${num(d.attempts.length ? d.attempts.reduce((a, b) => a + Number(b.score), 0) / d.attempts.length : null, 1)}</b><span>Rata-rata</span></div></div>
        <h4 class="mt16">Akurasi per kategori</h4>${(d.skills || []).sort((a, b) => a.pct - b.pct).map((x) => `<div class="skillbar"><span>${SKILL[x.skill] || x.skill}</span><div class="bar"><i style="width:${x.pct}%"></i></div><b>${num(x.pct)}%</b></div>`).join('') || '<small class="muted">Belum ada data</small>'}
        <h4 class="mt16">Lencana (${(d.badges || []).length})</h4><div class="mrow wrap">${(d.badges || []).map((b) => { const x = badgeOf(b.code); return `<span title="${esc(x.name)} — ${esc(x.desc)} · ${fmtD(b.earned_at)}">${medalSVG(x, true, 34)}</span>`; }).join('') || '<small class="muted">Belum ada</small>'}</div></div>
      <div class="card no-print"><h3>Buka level manual</h3><small class="muted">Untuk santri pindahan atau yang sudah mahir. Level 1 sampai level yang dipilih terbuka penuh; level di atasnya tetap mengikuti aturan stage.</small>
        <div class="grid mt16"><label class="f">Bahasa Arab (Istima' & Imla')<select class="inp" id="la">${ovOpts(s.unlocked_ar)}</select></label><label class="f">Bahasa Inggris<select class="inp" id="le">${ovOpts(s.unlocked_en)}</select></label></div><button class="btn sm mt16" id="svl">Simpan</button></div></div>
    ${prof ? `<div class="grid g2 mt16" id="pcard">${adminProfileCardHTML(prof.profile, s.full_name)}</div>` : ''}
    ${P ? `<div class="card pad0 smcard mt16 no-print">${skillMapHTML(P, { admin: true })}</div>${trackCardsHTML(P)}<div class="grid g2 mt16"><div class="card"><h3>🕸️ Radar kemampuan</h3>${radarHTML(P.skills)}</div><div class="card"><h3>🌍 Standar internasional</h3>${intlSummaryHTML(P)}</div></div>` : ''}
    <div class="grid g2 mt16">${stateGrid(d.state?.ar, 'ar', "Istima' Arab")}${stateGrid(d.state?.en, 'en', 'Listening Inggris')}${stateGrid(d.state?.imla, 'ar', "Imla' Roqmi")}${stateGrid(d.state?.imla_en, 'en', 'Digital Dictation')}</div>
    <div class="card mt16"><div class="card-h"><h3>Perkembangan per stage</h3><small>berapa kali dikerjakan, nilai pertama → terbaik → terakhir</small></div>${unitProgressTable(d.attempts)}</div>
    <div class="card mt16"><div class="card-h"><h3>Riwayat pengerjaan</h3><button class="btn ghost sm no-print" id="expA">Ekspor CSV</button></div>${attemptsTable(d.attempts, false)}</div>`;
  if (P) bindSkillMap(body(), P, { admin: true });
  bindAdminProfileCard(body(), id, () => render());
  $('#certS').onclick = () => openCertsFor([id], s.full_name);
  bindAttemptRows(body());
  $('#svl').onclick = async () => { try { await admRpc('lab_admin_set_level', { p_id: id, p_lang: 'ar', p_level: Number($('#la').value) }); await admRpc('lab_admin_set_level', { p_id: id, p_lang: 'en', p_level: Number($('#le').value) }); toast('Tersimpan.', 'ok'); render(); } catch (e) { handleErr(e); } };
  const ed = $('#ed'); if (ed) ed.onclick = () => openStudentModal(s, () => render());
  const del = $('#del'); if (del) del.onclick = async () => { if (await confirmBox(`Hapus ${s.full_name} beserta seluruh riwayat nilainya? Tindakan ini tidak bisa dibatalkan.`, 'Hapus permanen', true)) { try { await admRpc('lab_admin_delete_student', { p_id: id }); toast('Peserta dihapus.', 'ok'); go('/admin/students'); } catch (e) { handleErr(e); } } };
  $('#expA').onclick = () => download(`nilai-${s.stambuk}.csv`, toCSV(d.attempts, scoreCols(false)));
});
// ringkasan per stage dari riwayat pengerjaan seorang santri
function unitProgressTable(attempts) {
  const m = {};
  (attempts || []).filter((a) => a.kind === 'unit' && a.unit_id).slice().sort((a, b) => new Date(a.submitted_at) - new Date(b.submitted_at)).forEach((a) => {
    const x = m[a.unit_id] || (m[a.unit_id] = { a, n: 0, scores: [], passed: false });
    x.n++; x.scores.push(Number(a.score)); x.passed = x.passed || a.passed;
  });
  const rows = Object.values(m).sort((p, q) => (p.a.track + p.a.lang).localeCompare(q.a.track + q.a.lang) || p.a.level - q.a.level || p.a.seq - q.a.seq);
  if (!rows.length) return '<div class="empty">Belum ada stage yang dikerjakan.</div>';
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Jalur</th><th>Level</th><th>Stage</th><th>Materi</th><th class="num">Dikerjakan</th><th class="num">Pertama</th><th class="num">Terbaik</th><th class="num">Terakhir</th><th>Tren</th><th>Status</th></tr></thead><tbody>${rows.map((x) => { const f = x.scores[0]; const l = x.scores[x.scores.length - 1]; const b = Math.max(...x.scores);
    return `<tr><td>${esc(trackOf(x.a))}</td><td>${x.a.track === 'prep' ? `Jenjang ${x.a.level}` : lvChip(x.a.lang, x.a.level)}</td><td>${x.a.seq ?? ''}</td><td class="${x.a.lang === 'ar' ? 'ar-inline' : ''}">${esc(x.a.title || '')}</td><td class="num">${x.n}×</td><td class="num">${num(f)}</td><td class="num"><b>${num(b)}</b></td><td class="num">${num(l)} ${x.n > 1 ? `<small class="${l >= f ? 'ok-t' : 'bad-t'}">${l >= f ? '▲' : '▼'}${num(Math.abs(l - f))}</small>` : ''}</td><td>${sparkSVG(x.scores)}</td><td>${x.passed ? '<span class="chip ok">Lulus</span>' : '<span class="chip warn">Belum</span>'}</td></tr>`; }).join('')}</tbody></table></div>`;
}
function scoreCols(withStudent = true) {
  return [{ label: 'waktu', get: (r) => fmtDT(r.submitted_at) }, ...(withStudent ? [{ label: 'jenis_peserta', get: 'skind' }, { label: 'stambuk', get: 'stambuk' }, { label: 'stambuk_panjang', get: 'stambuk2' }, { label: 'nama', get: 'full_name' }, { label: 'kelas', get: (r) => r.rombel || r.kelas || r.thn }] : []),
    { label: 'jalur', get: (r) => trackOf(r) }, { label: 'jenis', get: (r) => KIND[r.kind] }, { label: 'level', get: (r) => lvName(r.lang, r.level) }, { label: 'stage', get: 'seq' }, { label: 'materi', get: 'title' },
    { label: 'benar_penuh', get: 'correct_count' }, { label: 'jumlah_soal', get: 'total' }, { label: 'poin', get: (r) => String(r.points ?? '').replace('.', ',') }, { label: 'poin_maks', get: (r) => String(r.max_points ?? '').replace('.', ',') },
    { label: 'nilai', get: (r) => String(r.score).replace('.', ',') }, { label: 'bintang', get: 'stars' }, { label: 'lulus_kkm', get: (r) => r.passed ? 'Ya' : 'Tidak' }, { label: 'perlu_koreksi', get: (r) => r.needs_review ? 'Ya' : '' }, { label: 'durasi_detik', get: 'duration_sec' }];
}

/* ---------- gelombang & kursus ---------- */
function waveForm(w = {}) {
  return `<form id="wf" class="col"><label class="f">Nama gelombang / kursus<input class="inp" name="name" value="${esc(w.name || '')}" placeholder="contoh: Kursus Istima' Dasar · Gelombang 1" required></label>
    <label class="f">Deskripsi<textarea class="inp" name="description">${esc(w.description || '')}</textarea></label>
    <div class="grid g3"><label class="f">Bahasa<select class="inp" name="lang"><option value="both" ${w.lang === 'both' || !w.lang ? 'selected' : ''}>Arab & Inggris</option><option value="ar" ${w.lang === 'ar' ? 'selected' : ''}>Bahasa Arab</option><option value="en" ${w.lang === 'en' ? 'selected' : ''}>Bahasa Inggris</option></select></label><label class="f">Mulai<input class="inp" type="date" name="start_date" value="${esc(w.start_date || '')}"></label><label class="f">Selesai<input class="inp" type="date" name="end_date" value="${esc(w.end_date || '')}"></label></div>
    <label class="check"><input type="checkbox" name="active" ${w.active !== false ? 'checked' : ''}> Gelombang aktif</label><div class="row end"><button class="btn">Simpan</button></div></form>`;
}
function openWaveModal(w, onDone) {
  modal({ title: w && w.id ? 'Ubah gelombang' : 'Gelombang / kursus baru', body: waveForm(w || {}), onMount: (m) => {
    $('#wf', m.el).onsubmit = async (e) => { e.preventDefault(); const f = new FormData(e.target); const data = { name: f.get('name'), description: f.get('description'), lang: f.get('lang'), start_date: nz(f.get('start_date')), end_date: nz(f.get('end_date')), active: f.get('active') === 'on' }; if (w && w.id) data.id = w.id; try { await admRpc('lab_admin_save_wave', { p_data: data }); toast('Gelombang tersimpan.', 'ok'); m.close(); onDone && onDone(); } catch (er) { handleErr(er); } };
  } });
}
function openMembersModal(w, onDone) {
  modal({ title: `Peserta · ${w.name}`, wide: true, body: `<div class="card soft mb16"><b>Tambah peserta per kelas</b><div class="row mt8">${[1, 2, 3, 4, 5, 6].map((k) => `<label class="check"><input type="checkbox" class="kk" value="${k}"> Kelas ${k}</label>`).join('')}<button class="btn sm" id="addK">Tambahkan</button></div><small class="muted">Santri satu per satu bisa ditambahkan dari halaman Data santri (centang lalu “Masukkan ke gelombang”).</small></div><div id="mem">${spinner()}</div>`,
    onMount: (m) => {
      const load = async () => {
        const rows = await admRpc('lab_admin_wave_members', { p_wave: w.id });
        $('#mem', m.el).innerHTML = `<div class="row between mb8"><b>${rows.length} peserta</b><button class="btn ghost sm" id="expM">Ekspor CSV</button></div><div class="tbl-wrap" style="max-height:380px"><table class="tbl"><thead><tr><th>Stambuk</th><th>Nama</th><th>Kelas</th><th>Asal</th><th class="num">Latihan</th><th class="num">Rata-rata</th><th></th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(r.stambuk)}</td><td>${esc(r.full_name)}</td><td>${r.kelas}</td><td>${esc(r.origin || '')}</td><td class="num">${num(r.attempts)}</td><td class="num">${num(r.avg, 1)}</td><td><button class="btn danger sm" data-rm="${r.id}">Keluarkan</button></td></tr>`).join('') || '<tr><td colspan="7" class="empty">Belum ada peserta.</td></tr>'}</tbody></table></div>`;
        $$('[data-rm]', m.el).forEach((b) => { b.onclick = async () => { await admRpc('lab_admin_wave_remove', { p_wave: w.id, p_student_ids: [b.dataset.rm] }); load(); onDone && onDone(); }; });
        $('#expM', m.el).onclick = () => download(`peserta-${w.name}.csv`, toCSV(rows, [{ label: 'stambuk', get: 'stambuk' }, { label: 'nama', get: 'full_name' }, { label: 'kelas', get: 'kelas' }, { label: 'asal', get: 'origin' }, { label: 'latihan', get: 'attempts' }, { label: 'rata_rata', get: (r) => r.avg == null ? '' : Number(r.avg).toFixed(1).replace('.', ',') }]));
      };
      $('#addK', m.el).onclick = async () => { const ks = $$('.kk:checked', m.el).map((c) => Number(c.value)); if (!ks.length) return toast('Pilih kelas dulu.'); const r = await admRpc('lab_admin_wave_add', { p_wave: w.id, p_student_ids: null, p_kelas: ks }); toast(`${r.added} santri ditambahkan.`, 'ok'); load(); onDone && onDone(); };
      load();
    } });
}
route(/^\/admin\/waves$/, async () => {
  if (!needAdmin()) return; await loadAdm();
  admShell('waves', 'Gelombang & kursus', spinner(), isAdmin() ? '<button class="btn sm" id="addW">+ Gelombang baru</button>' : '');
  const load = async () => {
    const ws = await getWaves(true);
    body().innerHTML = `<p class="muted">Gelombang adalah kelompok peserta kursus, misalnya “Kursus Istima' Dasar · Desember 2026”. Nilai dan laporan bisa diambil per gelombang.</p>
      <div class="grid g3">${ws.length ? ws.map((w) => `<div class="card"><div class="row between"><span class="chip ${w.active ? 'ok' : 'gray'}">${w.active ? 'Aktif' : 'Selesai'}</span><span class="chip">${w.lang === 'both' ? 'Arab & Inggris' : LANG[w.lang].name}</span></div><h3 class="mt8">${esc(w.name)}</h3><p class="muted" style="font-size:14px">${esc(w.description || '')}</p><div class="row between"><small>${w.start_date ? fmtD(w.start_date) : '–'} s.d. ${w.end_date ? fmtD(w.end_date) : '–'}</small></div>
        <div class="grid g2 mt16"><div class="stat"><b>${num(w.members)}</b><span>Peserta</span></div><div class="stat"><b>${num(w.avg, 1)}</b><span>Rata-rata nilai</span></div></div>
        <div class="row mt16"><button class="btn sm" data-mem="${w.id}">Peserta</button><a class="btn ghost sm" href="#/admin/scores?wave=${w.id}">Nilai</a><a class="btn ghost sm" href="#/admin/reports?wave=${w.id}">Laporan</a>${isAdmin() ? `<button class="btn ghost sm" data-ed="${w.id}">Ubah</button><button class="btn danger sm" data-del="${w.id}">Hapus</button>` : ''}</div></div>`).join('') : '<div class="card empty" style="grid-column:1/-1">Belum ada gelombang. Buat gelombang pertama untuk kursus Desember.</div>'}</div>`;
    $$('[data-mem]').forEach((b) => { b.onclick = () => openMembersModal(ws.find((w) => String(w.id) === b.dataset.mem), load); });
    $$('[data-ed]').forEach((b) => { b.onclick = () => openWaveModal(ws.find((w) => String(w.id) === b.dataset.ed), load); });
    $$('[data-del]').forEach((b) => { b.onclick = async () => { if (await confirmBox('Hapus gelombang ini? Data santri dan nilai tidak ikut terhapus.', 'Hapus', true)) { await admRpc('lab_admin_delete_wave', { p_id: Number(b.dataset.del) }); load(); } }; });
  };
  const add = $('#addW'); if (add) add.onclick = () => openWaveModal(null, load);
  await load();
});

/* ---------- jadwal ---------- */
async function openScheduleModal(sc, onDone) {
  const ws = await getWaves();
  const s = sc || {};
  modal({ title: s.id ? 'Ubah jadwal' : 'Jadwal baru', wide: true, body: `<form id="scf" class="col"><div class="grid g2"><label class="f">Judul<input class="inp" name="title" value="${esc(s.title || '')}" placeholder="contoh: Latihan Istima' Unit 1 · Kelas 1A" required></label><label class="f">Jenis<select class="inp" name="kind">${['latihan', 'kursus', 'kuis', 'ujian'].map((k) => `<option value="${k}" ${s.kind === k ? 'selected' : ''}>${k[0].toUpperCase() + k.slice(1)}</option>`).join('')}</select></label></div>
    <div class="grid g3"><label class="f">Mulai<input class="inp" type="datetime-local" name="starts_at" value="${toLocalInput(s.starts_at)}" required></label><label class="f">Selesai<input class="inp" type="datetime-local" name="ends_at" value="${toLocalInput(s.ends_at)}"></label><label class="f">Ruang<input class="inp" name="room" value="${esc(s.room || 'Lab Komputer & Bahasa')}"></label></div>
    <div class="grid g3"><label class="f">Bahasa<select class="inp" name="lang"><option value="">–</option><option value="ar" ${s.lang === 'ar' ? 'selected' : ''}>Bahasa Arab</option><option value="en" ${s.lang === 'en' ? 'selected' : ''}>Bahasa Inggris</option><option value="both" ${s.lang === 'both' ? 'selected' : ''}>Arab & Inggris</option></select></label><label class="f">Level<select class="inp" name="level">${levelOpts(s.level, '–')}</select></label><label class="f">Unit (opsional)<select class="inp" name="unit_id"><option value="">–</option></select></label></div>
    <div class="grid g2"><label class="f">Untuk kelas<select class="inp" name="kelas">${kelasOpts(s.kelas, 'Semua kelas')}</select></label><label class="f">Untuk gelombang<select class="inp" name="wave_id">${waveOpts(ws, s.wave_id, 'Semua santri')}</select></label></div>
    <label class="f">Catatan untuk santri<textarea class="inp" name="notes">${esc(s.notes || '')}</textarea></label>
    <div class="row end"><button class="btn">Simpan</button></div></form>`,
  onMount: (m) => {
    const fm = $('#scf', m.el);
    const fillUnits = async () => {
      const lang = fm.lang.value; const lv = fm.level.value; const sel = fm.unit_id;
      if (!(lang === 'ar' || lang === 'en') || !lv) { sel.innerHTML = '<option value="">–</option>'; return; }
      const us = await admRpc('lab_admin_units', { p_lang: lang, p_level: Number(lv) });
      sel.innerHTML = '<option value="">–</option>' + us.map((u) => `<option value="${u.id}" ${String(s.unit_id) === String(u.id) ? 'selected' : ''}>${u.seq}. ${esc(u.title)}</option>`).join('');
    };
    fm.lang.onchange = fillUnits; fm.level.onchange = fillUnits; fillUnits();
    fm.onsubmit = async (e) => {
      e.preventDefault(); const f = new FormData(fm);
      const data = { title: f.get('title'), kind: f.get('kind'), starts_at: new Date(f.get('starts_at')).toISOString(), ends_at: f.get('ends_at') ? new Date(f.get('ends_at')).toISOString() : null, room: f.get('room'), lang: nz(f.get('lang')), level: f.get('level') ? Number(f.get('level')) : null, unit_id: f.get('unit_id') ? Number(f.get('unit_id')) : null, kelas: f.get('kelas') ? Number(f.get('kelas')) : null, wave_id: f.get('wave_id') ? Number(f.get('wave_id')) : null, notes: f.get('notes') };
      if (s.id) data.id = s.id;
      try { await admRpc('lab_admin_save_schedule', { p_data: data }); toast('Jadwal tersimpan.', 'ok'); m.close(); onDone && onDone(); } catch (er) { handleErr(er); }
    };
  } });
}
route(/^\/admin\/schedules$/, async () => {
  if (!needAdmin()) return; await loadAdm();
  let mode = 'up';
  admShell('schedules', 'Jadwal latihan & kursus', spinner(), '<button class="btn sm" id="addS">+ Jadwal baru</button>');
  const load = async () => {
    const now = new Date(); const from = mode === 'up' ? new Date(now.getTime() - 3 * 3600e3) : new Date(now.getTime() - 120 * 86400e3); const to = mode === 'up' ? new Date(now.getTime() + 180 * 86400e3) : now;
    const rows = await admRpc('lab_admin_schedules', { p_from: from.toISOString(), p_to: to.toISOString() });
    const list = mode === 'up' ? rows : rows.slice().reverse();
    const byDay = {}; list.forEach((r) => { const k = fmtD(r.starts_at); (byDay[k] = byDay[k] || []).push(r); });
    body().innerHTML = `<div class="row between mb16"><div class="lang-tabs"><button data-m="up" class="${mode === 'up' ? 'on' : ''}">Akan datang</button><button data-m="past" class="${mode === 'past' ? 'on' : ''}">Sudah lewat</button></div><small class="muted">${rows.length} jadwal</small></div>
      ${Object.keys(byDay).length ? Object.entries(byDay).map(([day, rs]) => `<h4 class="mt16">${day}</h4><div class="tbl-wrap"><table class="tbl"><tbody>${rs.map((r) => `<tr><td style="width:120px"><b>${fmtT(r.starts_at)}</b>${r.ends_at ? '–' + fmtT(r.ends_at) : ''}</td><td><b>${esc(r.title)}</b><br><small>${esc(r.kind)}${r.lang ? ' · ' + (r.lang === 'both' ? 'Arab & Inggris' : LANG[r.lang].name) : ''}${r.level ? ' · ' + esc(lvName(r.lang === 'en' ? 'en' : 'ar', r.level)) : ''}${r.unit_title ? ' · Unit ' + esc(r.unit_title) : ''}</small></td><td>${r.kelas ? 'Kelas ' + r.kelas : ''}${r.wave_name ? (r.kelas ? ' · ' : '') + esc(r.wave_name) : ''}${!r.kelas && !r.wave_name ? '<small class="muted">Semua santri</small>' : ''}</td><td>${esc(r.room || '')}</td><td style="text-align:right;white-space:nowrap"><button class="btn ghost sm" data-cp="${r.id}" title="Salin ke pekan berikutnya">+7 hari</button> <button class="btn ghost sm" data-ed="${r.id}">Ubah</button> <button class="btn danger sm" data-del="${r.id}">Hapus</button></td></tr>`).join('')}</tbody></table></div>`).join('') : '<div class="card empty">Belum ada jadwal. Klik “Jadwal baru”.</div>'}`;
    $$('[data-m]').forEach((b) => { b.onclick = () => { mode = b.dataset.m; load(); }; });
    $$('[data-ed]').forEach((b) => { b.onclick = () => openScheduleModal(rows.find((r) => String(r.id) === b.dataset.ed), load); });
    $$('[data-del]').forEach((b) => { b.onclick = async () => { if (await confirmBox('Hapus jadwal ini?', 'Hapus', true)) { await admRpc('lab_admin_delete_schedule', { p_id: Number(b.dataset.del) }); load(); } }; });
    $$('[data-cp]').forEach((b) => { b.onclick = async () => { const r = rows.find((x) => String(x.id) === b.dataset.cp); const sh = (d) => d ? new Date(new Date(d).getTime() + 7 * 86400e3).toISOString() : null; await admRpc('lab_admin_save_schedule', { p_data: { ...r, id: undefined, unit_title: undefined, wave_name: undefined, starts_at: sh(r.starts_at), ends_at: sh(r.ends_at) } }); toast('Jadwal disalin ke pekan berikutnya.', 'ok'); load(); }; });
  };
  $('#addS').onclick = () => openScheduleModal(null, load);
  await load();
});

/* ---------- materi & soal ---------- */
route(/^\/admin\/materials(?:\/(istima|imla|prep|bench|sim))?(?:\/(ar|en))?(?:\/(\d))?$/, async (track = 'istima', lang = 'ar', lv = '1') => {
  if (!needAdmin()) return; await loadAdm();
  track = track || 'istima'; lang = lang || 'ar'; lv = Number(lv || 1);
  admShell('materials', 'Materi & soal', spinner(), `<a class="btn sm" href="#/admin/unit/new/${track}/${lang}/${lv}">+ Stage baru</a>`);
  const rows = await admRpc('lab_admin_units', { p_lang: lang, p_level: lv, p_track: track });
  const tabs = [['istima', 'ar', "Istima' Arab"], ['istima', 'en', 'Listening Inggris'], ['imla', 'ar', "Imla' Roqmi"], ['imla', 'en', 'Digital Dictation'], ['prep', 'ar', 'TOAFL'], ['prep', 'en', 'TOEFL'], ['bench', 'ar', '🎓 Bank TOAFL'], ['bench', 'en', '🎓 Bank TOEFL'], ['sim', 'ar', '🎲 Simulasi TOAFL'], ['sim', 'en', '🎲 Simulasi TOEFL']];
  const prep = track === 'prep' || track === 'bench' || track === 'sim'; const lvList = prep ? BAND_LIST : LEVELS;
  const qt = (r) => Object.entries(r.qtypes || {}).map(([k, v]) => `<span class="chip gray" title="${esc(QTYPE[k] || k)}">${esc((QTYPE[k] || k).split(' ')[0])} ${v}</span>`).join(' ');
  body().innerHTML = `<div class="row between mb16"><div class="lang-tabs">${tabs.map(([t, l, n]) => `<button data-t="${t}" data-l="${l}" class="${t === track && l === lang ? 'on' : ''}">${n}</button>`).join('')}</div><div class="lang-tabs">${lvList.map((l) => `<button data-v="${l}" class="${l === lv ? 'on' : ''}">${esc(prep ? `Jenjang ${BANDS[l].name} (${BANDS[l].cefr})` : LV6[l].name)}</button>`).join('')}</div></div>
    <div class="card soft mb16" style="padding:12px 16px;font-size:14px">${rows.filter((r) => r.published).length} ${prep ? 'set' : 'stage'} tampil · ${rows.reduce((s, r) => s + Number(r.qcount), 0)} ${track === 'imla' ? 'butir dikte' : 'soal'}. ${track === 'sim' ? 'Bank soal simulasi: terpisah dari set latihan dan dari bank Ujian Patokan. Setiap simulasi mengambil acak 4 percakapan pendek (set Menyimak berisi 1 soal), 1 percakapan panjang atau ceramah (set Menyimak berisi lebih dari 1 soal), 5 soal melengkapi dan 5 soal mencari kesalahan dari set Struktur, serta 2 set Bacaan. Soal yang pernah didapat santri muncul paling akhir. Set Menyimak memakai teks simakan (buat suaranya di menu Suara ElevenLabs).' : track === 'bench' ? 'Bank soal Ujian Patokan: soal di sini hanya muncul di Ujian Patokan (tidak bisa dibuka sebagai latihan). Jenjang menentukan bobot nilai (Dasar 1 sampai Mahir 4). Ujian mengambil semua soal bank per bagian; bagian yang kosong memakai soal latihan. Set Menyimak memakai teks simakan (buat suaranya di menu Suara ElevenLabs).' : prep ? 'Jalur persiapan TOAFL/TOEFL: tiap set punya Materi pelajaran yang tampil sebelum kuis; tiap jenjang berisi set Menyimak, Struktur, dan Bacaan (semua terbuka). Simulasi mengambil satu set acak per bagian dari jenjang yang dipilih. Set Menyimak memakai teks simakan (suara ElevenLabs atau suara peramban); set Bacaan memakai kolom “Teks bacaan”.' : `Setiap level berisi 5 stage; urutan stage = kolom #. Stage yang disembunyikan tidak dihitung dalam aturan buka-kunci.${track === 'istima' ? ' Stage tanpa video/audio memakai teks simakan (dibacakan mesin suara) atau dibacakan ustadz.' : ' Teks dikte dibacakan mesin suara peramban; rekaman ustadz per butir bisa ditambahkan di editor.'}`}</div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>Judul</th><th>Sumber</th><th>Media</th><th>Isi</th><th class="num">Dikerjakan</th><th class="num">Rata-rata</th><th>Status</th></tr></thead><tbody>
    ${rows.length ? rows.map((u) => `<tr class="click" data-id="${u.id}"><td><b>${u.seq}</b></td><td class="${lang === 'ar' ? 'ar-inline' : ''}">${esc(u.title)}${u.title_id ? `<br><small class="muted" style="font-family:var(--font)">${esc(u.title_id)}</small>` : ''}</td><td><small>${esc(u.source_name)}</small></td><td>${prep ? `<span class="chip">${SECTION[u.section]?.ic || ''} ${esc(SECTION[u.section]?.id || '–')}</span>${u.has_tts ? ' <span class="chip gray">🔊</span>' : ''}${u.has_passage ? ' <span class="chip gray">📖</span>' : ''}` : track === 'imla' ? '<span class="chip">🔊 Suara</span>' : u.video_path ? '<span class="chip ok">Diunggah</span>' : u.video_url ? '<span class="chip">Tautan</span>' : u.has_tts ? '<span class="chip">🔊 Teks</span>' : '<span class="chip warn">📖 Dibacakan</span>'}</td><td>${qt(u)}</td><td class="num">${num(u.attempts)}</td><td class="num">${num(u.avg, 1)}</td><td>${u.published ? '<span class="chip ok">Tampil</span>' : '<span class="chip gray">Disembunyikan</span>'}</td></tr>`).join('') : '<tr><td colspan="8" class="empty">Belum ada stage di level ini.</td></tr>'}</tbody></table></div>`;
  $$('[data-t]').forEach((b) => { b.onclick = () => go(`/admin/materials/${b.dataset.t}/${b.dataset.l}/${lv}`); });
  $$('[data-v]').forEach((b) => { b.onclick = () => go(`/admin/materials/${track}/${lang}/${b.dataset.v}`); });
  $$('tr.click').forEach((tr) => { tr.onclick = () => go(`/admin/unit/${tr.dataset.id}`); });
});
const SKILL_OPTS = { mcq: ['gist', 'detail', 'vocab', 'inference', 'number', 'grammar', 'error', 'reading'], short: ['detail', 'number', 'vocab', 'gist'], tarkib: ['tarkib'], jumlah: ['muhakah'], essay: ['gist', 'detail', 'inference', 'tabir'], imla: ['imla'] };
const pipe = (a) => (Array.isArray(a) ? a.join(' | ') : '');
const unpipe = (t) => String(t || '').split('|').map((x) => x.trim()).filter(Boolean);
function qEditHTML(q, i, ar, track) {
  const t = track === 'imla' ? 'imla' : (q.qtype || 'mcq'); const acc = q.accept || {};
  const opts = (q.options || []).concat(['', '', '', '']).slice(0, 4);
  const sk = (SKILL_OPTS[t] || []).includes(q.skill) ? q.skill : SKILL_OPTS[t][0];
  const dirA = ar ? 'ar' : '';
  const body = t === 'mcq' ? `<div class="opts-e">${opts.map((o, j) => `<label><input type="radio" name="c${i}" value="${j}" ${q.correct === j ? 'checked' : ''} title="Tandai sebagai jawaban benar"><input class="inp ${dirA}" data-o="${j}" value="${esc(o)}" placeholder="Pilihan ${'ABCD'[j]}${j > 2 ? ' (opsional)' : ''}"></label>`).join('')}</div>`
    : t === 'short' || t === 'tarkib' ? `<label class="f">Jawaban yang diterima (pisahkan dengan |; harakat & bentuk alif/hamzah diabaikan)<input class="inp ${dirA}" data-k="acc_any" value="${esc(pipe(Array.isArray(acc) ? acc : acc.any))}"></label>`
      : t === 'jumlah' ? `<div class="grid g3"><label class="f" style="grid-column:span 2">Unsur wajib (pisahkan |, alternatif pakai /)<input class="inp ${dirA}" data-k="acc_must" value="${esc(pipe(acc.must))}" placeholder="ذهب/ذهبت | إلى"></label><label class="f">Minimal kata<input class="inp" type="number" min="1" data-k="acc_minw" value="${acc.min_words ?? 3}"></label></div><label class="f">Kalimat contoh (jawaban yang sama persis dengan ini dinilai 0)<input class="inp ${dirA}" data-k="acc_not" value="${esc(acc.not || '')}"></label>`
        : t === 'essay' ? `<div class="grid g3"><label class="f" style="grid-column:span 3">Kata kunci gagasan (pisahkan |, alternatif pakai /)<input class="inp ${dirA}" data-k="acc_kw" value="${esc((acc.kw || []).map((g) => Array.isArray(g) ? g.join('/') : g).join(' | '))}"></label><label class="f">Minimal gagasan<input class="inp" type="number" min="1" data-k="acc_minh" value="${acc.min_hits ?? ''}" placeholder="otomatis 60%"></label><label class="f">Minimal kata<input class="inp" type="number" min="1" data-k="acc_minw" value="${acc.min_words ?? 5}"></label></div>`
          : `<label class="f">Teks dikte${ar ? ' (dengan harakat)' : ''}. Pisahkan potongan dengan | untuk tombol "per potongan".<textarea class="inp ${ar ? 'ar' : ''}" data-k="model_answer" dir="${ar ? 'rtl' : 'ltr'}" style="min-height:60px">${esc(q.model_answer || '')}</textarea></label>
             <label class="f">Ejaan lain yang juga diterima (opsional, pisahkan |)<input class="inp ${ar ? 'ar' : ''}" dir="${ar ? 'rtl' : 'ltr'}" data-k="acc_any" value="${esc(pipe(Array.isArray(acc) ? acc : []))}"></label>
             ${dikteAudioHTML(q, ar)}`;
  return `<div class="qedit t-${t}" data-qi="${i}" data-id="${q.id || ''}" data-audio="${esc(q.audio_path || '')}" data-chunks="${esc(JSON.stringify(q.audio_chunks || null))}"><div class="row between"><b>${track === 'imla' ? 'Butir' : 'Soal'} ${i + 1}</b><div class="row">
      ${track === 'imla' ? '' : `<select class="inp" data-k="qtype" style="width:auto;padding:6px 10px">${Object.entries(QTYPE).filter(([k]) => k !== 'imla').map(([k, v]) => `<option value="${k}" ${t === k ? 'selected' : ''}>${v}</option>`).join('')}</select>`}
      <select class="inp" data-k="skill" style="width:auto;padding:6px 10px">${SKILL_OPTS[t].map((k) => `<option value="${k}" ${sk === k ? 'selected' : ''}>${SKILL[k]}</option>`).join('')}</select>
      <label class="row" style="gap:4px"><small>Poin</small><input class="inp" type="number" step="0.5" min="0.5" data-k="points" value="${q.points ?? (t === 'mcq' ? 1 : t === 'essay' ? 3 : 2)}" style="width:70px;padding:6px 8px"></label>
      <button type="button" class="btn ghost sm" data-up>↑</button><button type="button" class="btn ghost sm" data-dn>↓</button><button type="button" class="btn danger sm" data-rm>Hapus</button></div></div>
    ${t === 'imla' ? '' : `<textarea class="inp ${dirA}" data-k="prompt" placeholder="Pertanyaan / perintah" style="min-height:56px">${esc(q.prompt || '')}</textarea>`}
    ${body}
    ${t !== 'mcq' && t !== 'imla' ? `<label class="f">Jawaban model / penyempurnaan (ditampilkan setelah dikumpulkan)<textarea class="inp ${dirA}" data-k="model_answer" style="min-height:44px">${esc(q.model_answer || '')}</textarea></label>` : ''}
    <div class="grid g2"><input class="inp" data-k="objective" value="${esc(q.objective || '')}" placeholder="Tujuan soal (mis. menangkap detail waktu)"><input class="inp" data-k="hint" value="${esc(q.hint || '')}" placeholder="${t === 'imla' ? 'Perhatikan… (mis. hamzah di tengah kata)' : 'Petunjuk cara menjawab'}"></div>
    <input class="inp" data-k="explanation" value="${esc(q.explanation || '')}" placeholder="Pembahasan singkat (bahasa Indonesia)">
    ${t === 'imla' ? '' : `<div class="grid g2"><input class="inp" data-k="prompt_id" value="${esc(q.prompt_id || '')}" placeholder="Arti soal (bahasa Indonesia)">${t === 'mcq' ? `<input class="inp" data-k="options_id" value="${esc((q.options_id || []).join(' | '))}" placeholder="Arti pilihan, pisahkan dengan |">` : '<span></span>'}</div>`}</div>`;
}
// Suara butir dikte: utuh + per potongan. Tiap berkas bisa diganti dengan MP3 sendiri (mis. unduhan ElevenLabs).
const audSrc = (p) => `${CFG.SB_URL}/storage/v1/object/public/${CFG.BUCKET}/${esc(p)}`;
const audChip = (p) => (String(p).startsWith('tts/') ? '<small class="chip gray">ElevenLabs otomatis</small>' : '<small class="chip ok">Berkas unggahan / rekaman</small>');
function dikteAudioHTML(q, ar) {
  if (!q.id) return '<div class="row" data-rec><small class="muted">Simpan dulu untuk bisa mengatur suara butir ini.</small></div>';
  const parts = String(q.model_answer || '').split('|').map((x) => x.trim()).filter(Boolean);
  const ch = Array.isArray(q.audio_chunks) ? q.audio_chunks : [];
  const up = (attr, label) => `<label class="btn ghost sm" style="cursor:pointer">${label}<input type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg" ${attr} hidden></label>`;
  const player = (p) => (p ? `<audio controls preload="none" src="${audSrc(p)}" style="height:32px;max-width:260px"></audio>${audChip(p)}` : '<small class="muted">Belum ada berkas (memakai suara peramban)</small>');
  const row = (label, text, p, ctl) => `<div class="row" style="gap:8px;flex-wrap:wrap;padding:8px 0;border-top:1px solid var(--line2)"><b style="min-width:92px">${label}</b>${text ? `<span class="${ar ? 'ar' : ''}" dir="${ar ? 'rtl' : 'ltr'}" style="min-width:120px;flex:1">${esc(text)}</span>` : '<span style="flex:1"></span>'}${player(p)}${ctl}</div>`;
  let h = `<div data-rec style="margin-top:6px"><div class="row between"><small class="muted"><b>Suara butir</b> · ganti satu per satu dengan MP3 sendiri, misalnya hasil unduhan ElevenLabs.</small><button type="button" class="btn ghost sm" data-ttsq="${q.id}">🔁 Buat ulang suara butir ini</button></div>`;
  h += row('Utuh', parts.length > 1 ? '' : parts[0] || '', q.audio_path, `${up('data-upfull', '⬆️ Ganti MP3')}<button type="button" class="btn ghost sm" data-recq="${q.id}">🎙️ Rekam</button>${q.audio_path ? '<button type="button" class="btn ghost sm" data-recdel>Hapus</button>' : ''}`);
  if (parts.length > 1) parts.forEach((t, k) => { h += row(`Potongan ${k + 1}`, t, ch[k], `${up(`data-upchunk="${k}"`, '⬆️ Ganti MP3')}${ch[k] ? `<button type="button" class="btn ghost sm" data-chdel="${k}">Hapus</button>` : ''}`); });
  h += '<small class="muted">Ubah teks dikte? Simpan stage dulu, baru ganti suaranya. Tombol “Buat ulang suara” untuk seluruh stage akan menimpa berkas yang diunggah di sini.</small></div>';
  return h;
}
function readQEl(el, track) {
  const g = (k) => { const x = $(`[data-k=${k}]`, el); return x ? x.value.trim() : ''; };
  const t = track === 'imla' ? 'imla' : (g('qtype') || 'mcq');
  const q = { id: el.dataset.id ? Number(el.dataset.id) : null, qtype: t, skill: g('skill'), points: Number(g('points') || 1), prompt: g('prompt'), objective: g('objective'), hint: g('hint'), explanation: g('explanation'), prompt_id: g('prompt_id'), model_answer: g('model_answer'), audio_path: el.dataset.audio || null, audio_chunks: (() => { try { return JSON.parse(el.dataset.chunks || 'null'); } catch { return null; } })(), options: [], correct: null, accept: null, options_id: null };
  if (t === 'mcq') {
    const o = $$('[data-o]', el).map((x) => x.value.trim()); const c = $('input[type=radio]:checked', el); const ci = c ? Number(c.value) : 0;
    o.forEach((x, j) => { if (x) { if (j === ci) q.correct = q.options.length; q.options.push(x); } }); if (q.correct == null) q.correct = 0;
    const tt = g('options_id'); if (tt) { const parts = tt.split('|').map((x) => x.trim()); q.options_id = o.map((x, j) => (x ? parts[j] || '' : null)).filter((x) => x !== null); }
  } else if (t === 'short' || t === 'tarkib' || t === 'imla') { const a = unpipe(g('acc_any')); q.accept = a.length ? a : null; }
  else if (t === 'jumlah') q.accept = { must: unpipe(g('acc_must')), min_words: Number(g('acc_minw') || 3), ...(g('acc_not') ? { not: g('acc_not') } : {}) };
  else if (t === 'essay') q.accept = { kw: unpipe(g('acc_kw')).map((x) => x.split('/').map((y) => y.trim()).filter(Boolean)), min_words: Number(g('acc_minw') || 5), ...(g('acc_minh') ? { min_hits: Number(g('acc_minh')) } : {}) };
  return q;
}
async function recordAudio(btn, onBlob) {
  if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) return toast('Peramban ini tidak mendukung perekaman. Pakai Chrome/Edge terbaru.', 'bad');
  if (btn._rec && btn._rec.state === 'recording') { btn._rec.stop(); return; }
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch { return toast('Mikrofon tidak bisa dipakai. Izinkan akses mikrofon di peramban.', 'bad'); }
  const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find((m) => MediaRecorder.isTypeSupported(m)) || '';
  const chunks = []; const rec = btn._rec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 64000 } : undefined);
  const label = btn.textContent;
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  rec.onstop = () => { stream.getTracks().forEach((x) => x.stop()); btn.textContent = label; btn.classList.remove('danger'); const type = (rec.mimeType || mime || 'audio/webm').split(';')[0]; onBlob(new Blob(chunks, { type }), type); };
  rec.start(500); btn.textContent = '■ Berhenti merekam'; btn.classList.add('danger');
}
async function uploadToUnit(unitId, file) {
  if (file.size > 50 * 1024 * 1024) throw new Error('Berkas lebih dari 50 MB. Kompres dulu ke 480p.');
  const sign = await edge('lab-video', { action: 'sign', token: S.admTok, unit_id: unitId, filename: file.name });
  await new Promise((res, rej) => {
    const x = new XMLHttpRequest(); x.open('PUT', sign.signedUrl);
    x.setRequestHeader('x-upsert', 'true'); x.setRequestHeader('apikey', CFG.SB_KEY); x.setRequestHeader('Authorization', `Bearer ${CFG.SB_KEY}`);
    x.onload = () => (x.status < 300 ? res() : rej(new Error(x.responseText || x.status))); x.onerror = () => rej(new Error('Unggahan gagal. Periksa koneksi.'));
    const fd = new FormData(); fd.append('cacheControl', '31536000'); fd.append('', file); x.send(fd);
  });
  return sign.path;
}
route(/^\/admin\/unit\/(new)\/(istima|imla|prep|bench|sim)\/(ar|en)\/(\d)$|^\/admin\/unit\/(\d+)$/, async (isNew, ntrack, nlang, nlv, uid) => {
  if (!needAdmin()) return; await loadAdm();
  admShell('materials', isNew ? 'Stage baru' : 'Ubah stage', spinner());
  let u, qs;
  if (isNew) { const ex = await admRpc('lab_admin_units', { p_lang: nlang, p_level: Number(nlv), p_track: ntrack }); u = { track: ntrack, lang: nlang, level: Number(nlv), seq: (ex.reduce((m, x) => Math.max(m, x.seq), 0) + 1), vocab: [], published: true, source_name: ntrack === 'imla' ? 'Tim Laboratorium Bahasa' : '', source_url: '' }; qs = []; }
  else { const d = await admRpc('lab_admin_unit', { p_id: Number(uid) }); u = d.unit; qs = d.questions; }
  const ar = u.lang === 'ar'; const imla = u.track === 'imla'; const isPrep = u.track === 'prep' || u.track === 'bench' || u.track === 'sim';
  const vrow = (v = {}) => `<div class="row vrow"><select class="inp" data-v="type" style="width:auto;padding:6px 8px">${Object.entries(VTYPE).map(([k, n]) => `<option value="${k}" ${(v.type || 'mufradat') === k ? 'selected' : ''}>${n.split(' ')[0]}</option>`).join('')}</select><input class="inp ${ar ? 'ar' : ''}" data-v="term" value="${esc(v.term || '')}" placeholder="Kata / ungkapan / pola" style="flex:1.2"><input class="inp" data-v="meaning" value="${esc(v.meaning || '')}" placeholder="Arti (bahasa Indonesia)" style="flex:1"><input class="inp ${ar ? 'ar' : ''}" data-v="ex" value="${esc(v.ex || '')}" placeholder="Contoh (opsional)" style="flex:1"><button type="button" class="btn danger sm" data-vrm>×</button></div>`;
  const back = `#/admin/materials/${u.track}/${u.lang}/${u.level}`;
  body().innerHTML = `<div class="crumb"><a href="${back}">Materi ${isPrep ? `${u.track === 'bench' ? 'Bank patokan ' : u.track === 'sim' ? 'Bank simulasi ' : ''}${ar ? 'TOAFL' : 'TOEFL'}` : imla ? (ar ? "Imla' Roqmi" : 'Digital Dictation') : LANG[u.lang].name} · ${esc(isPrep ? `Jenjang ${BANDS[u.level]?.name || u.level}` : lvName(u.lang, u.level))}</a> › ${isNew ? 'Stage baru' : 'Stage ' + u.seq}</div>
  <div class="grid" style="grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)">
    <div class="col"><div class="card"><h3>Informasi stage</h3><div class="grid g4"><label class="f">Jalur<select class="inp" id="u_track"><option value="istima" ${!imla && !isPrep ? 'selected' : ''}>Istima'</option><option value="imla" ${imla ? 'selected' : ''}>Imla' / Dictation</option><option value="prep" ${u.track === 'prep' ? 'selected' : ''}>TOAFL / TOEFL (latihan)</option><option value="bench" ${u.track === 'bench' ? 'selected' : ''}>Bank Ujian Patokan</option><option value="sim" ${u.track === 'sim' ? 'selected' : ''}>Bank simulasi TOAFL/TOEFL</option></select></label><label class="f">Bahasa<select class="inp" id="u_lang">${['ar', 'en'].map((l) => `<option value="${l}" ${u.lang === l ? 'selected' : ''}>${LANG[l].name}</option>`).join('')}</select></label><label class="f">Level<select class="inp" id="u_level">${levelOpts(u.level, '')}</select></label><label class="f">Stage ke-<input class="inp" type="number" min="1" id="u_seq" value="${u.seq}"></label></div>
      <label class="f mt8">Judul (bahasa materi)<input class="inp ${ar ? 'ar' : ''}" id="u_title" value="${esc(u.title || '')}"></label>
      <label class="f mt8">Judul dalam bahasa Indonesia<input class="inp" id="u_title_id" value="${esc(u.title_id || '')}"></label>
      <label class="f mt8">${imla ? 'Fokus stage (ditampilkan ke santri)' : 'Petunjuk stage (opsional)'}<input class="inp" id="u_guide" value="${esc(u.guide || '')}" placeholder="${imla ? (ar ? 'mis. Bedakan ة dan ه di akhir kata' : 'mis. Bedakan there, their, dan they’re') : 'mis. Perhatikan jam dan hari yang disebut'}"></label>
      ${isPrep ? `<div class="grid g2 mt8"><label class="f">Bagian tes<select class="inp" id="u_section">${SEC_ORDER.map((k) => `<option value="${k}" ${u.section === k ? 'selected' : ''}>${SECTION[k].ic} ${esc(SECTION[k].id)} · ${esc(SECTION[k].en)}</option>`).join('')}</select></label><small class="muted" style="align-self:end">Level 1–4 = jenjang Dasar (A2), Menengah (B1), Lanjut (B2), Mahir (C1). Soal mencari kesalahan: tandai bagian bergaris bawah dengan [[A:kata]] … [[D:kata]] (Arab: [[أ:كلمة]]).</small></div>
      <label class="f mt8">Teks bacaan (untuk bagian Bacaan; pisahkan paragraf dengan baris kosong)<textarea class="inp ${ar ? 'ar' : ''}" id="u_passage" dir="${ar ? 'rtl' : 'ltr'}" style="min-height:140px">${esc(u.passage || '')}</textarea></label>
      ${u.track === 'prep' ? `<label class="f mt8">Materi pelajaran (tampil sebelum kuis). Format: <code>## Judul</code>, paragraf, <code>- poin</code>, <code>1. langkah</code>, tabel <code>| a | b |</code>, <code>**tebal**</code>, kotak <code>:::tujuan</code> / <code>:::tip</code> / <code>:::awas</code> … <code>:::</code>, dan cek pemahaman <code>:::cek</code> (<code>? soal</code>, <code>* salah</code>, <code>+ benar</code>, <code>&gt; penjelasan</code>).<textarea class="inp" id="u_lesson" dir="auto" style="min-height:260px;font-family:ui-monospace,Consolas,monospace;font-size:13px">${esc(u.lesson || '')}</textarea></label>${u.id ? `<a class="btn ghost sm mt8" href="#/prep/lesson/${u.id}" target="_blank">👁️ Lihat materi seperti santri ↗</a>` : ''}` : ''}` : ''}
      ${imla ? '' : `<label class="f mt8">Ringkasan isi (ditampilkan ke santri)<textarea class="inp" id="u_summary">${esc(u.summary || '')}</textarea></label>
      <label class="f mt8">Teks simakan (untuk stage tanpa video: dibacakan mesin suara dan ditampilkan setelah dikumpulkan). Satu baris per kalimat; dialog pakai "Nama: kalimat".<textarea class="inp ${ar ? 'ar' : ''}" id="u_tr" dir="${ar ? 'rtl' : 'ltr'}" style="min-height:110px">${esc(u.transcript || '')}</textarea></label>`}
      <div class="grid g2 mt8"><label class="f">Nama sumber<input class="inp" id="u_src" value="${esc(u.source_name || '')}" placeholder="contoh: Al Jazeera Learning Arabic"></label><label class="f">Tautan sumber (halaman asli)<input class="inp" id="u_url" value="${esc(u.source_url || '')}" placeholder="https://… atau -"></label></div>
      <div class="grid g2 mt8"><label class="f">Catatan lisensi<input class="inp" id="u_lic" value="${esc(u.license_note || '')}"></label><label class="f">Durasi media (detik)<input class="inp" type="number" id="u_dur" value="${u.duration_sec ?? ''}"></label></div>
      <label class="check mt8"><input type="checkbox" id="u_pub" ${u.published ? 'checked' : ''}> Tampilkan ke santri</label></div>
      <div class="card"><div class="card-h"><h3>Mufradat, ungkapan (ta'bir) & asalib</h3><button class="btn ghost sm" id="vadd">+ Tambah</button></div><div class="col" id="vlist">${(u.vocab || []).map(vrow).join('')}</div></div>
      <div class="card"><div class="card-h"><h3>${imla ? 'Butir dikte' : 'Soal'} (${qs.length})</h3><div class="row">${imla ? '<button class="btn ghost sm" id="qadd">+ Butir</button>' : `<select class="inp" id="qaddT" style="width:auto;padding:6px 10px">${Object.entries(QTYPE).filter(([k]) => k !== 'imla').map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><button class="btn ghost sm" id="qadd">+ Tambah soal</button>`}</div></div><small class="muted">${imla ? (ar ? 'Harakat tidak dinilai; hamzah, ة/ه, ى/ي, alif tanwin, dan alif lam dinilai.' : 'Huruf besar dan tanda baca tidak dinilai; ejaan, apostrof, dan spasi dinilai. Tulis bilangan dengan huruf.') : 'Soal ketik dinilai otomatis dari aturan di bawahnya; esai masuk antrean Koreksi esai.'}</small><div class="col mt16" id="qlist"></div></div></div>
    <div class="col">${imla ? `<div class="card"><h3>🔊 Suara dikte</h3><p class="muted" style="font-size:14px">Setiap butir dibacakan suara ElevenLabs (laki-laki, ${ar ? 'bahasa Arab fusha' : 'bahasa Inggris'}): satu berkas utuh dan satu berkas per potongan. Butir yang belum punya berkas sementara dibacakan suara peramban. Ustadz/ustadzah tetap bisa merekam bacaan sendiri dari kotak butir; rekaman dipakai untuk tombol "utuh".</p>${isNew ? '' : `<div class="row"><span class="chip gray">${qs.filter((q) => q.audio_path).length}/${qs.length} butir bersuara</span><button class="btn soft sm" id="ttsUnit">🔊 Buat ulang suara stage ini</button></div><div class="prog hidden mt8" id="ttsProg"><i></i></div>`}<p class="muted" style="font-size:14px">Jatah putar per butir diatur di Pengaturan.</p></div>`
      : `<div class="card"><h3>Video / audio simakan</h3>${isNew ? '<p class="muted">Simpan stage terlebih dahulu, lalu unggah videonya.</p>' : `<div id="vprev">${videoSrc(u) ? `<div class="player">${mediaTag(videoSrc(u))}</div><small class="muted">${u.video_path ? 'Berkas: ' + esc(u.video_path) : (mediaKind(videoSrc(u)) === 'embed' ? 'Pemutar resmi sumber: ' : 'Tautan: ') + esc(u.video_url)}</small>` : `<div class="drop">${u.transcript ? 'Belum ada video/audio. Santri mendengar <b>teks simakan</b> yang dibacakan mesin suara.' : 'Belum ada video/audio atau teks. Santri akan melihat keterangan “Dibacakan ustadz/ustadzah”.'}</div>`}</div>
      <div class="drop mt16"><b>Unggah berkas video/audio</b><br><small>MP4/WebM/MP3, maksimal 50 MB. Disarankan 480p agar ringan untuk 16 komputer.</small><br><input type="file" id="vf" accept="video/mp4,video/webm,audio/mpeg,audio/mp4,audio/webm,audio/ogg,audio/wav" class="mt8"><div class="prog hidden" id="vp"><i></i></div></div>
      ${!videoSrc(u) && u.transcript ? `<div class="drop mt16"><b>🔊 Suara ElevenLabs untuk teks simakan</b><br><small>${(u.tts_audio || []).length ? `Sudah dibuat: ${u.tts_audio.length} berkas${u.tts_audio.some((x) => x.s) ? ` · tokoh: ${esc([...new Set(u.tts_audio.map((x) => x.s).filter(Boolean))].join(', '))}` : ''}.` : 'Belum dibuat (sementara memakai suara peramban).'} Dialog "Nama: kalimat" dibacakan dengan suara laki-laki yang berbeda untuk tiap tokoh.</small><div class="row mt8">${(u.tts_audio || []).length ? '<button class="btn ghost sm" id="ttsPlay">▶ Dengarkan</button><button class="btn ghost sm" id="ttsStop">■</button>' : ''}<button class="btn soft sm" id="ttsUnit">🔊 ${(u.tts_audio || []).length ? 'Buat ulang' : 'Buat suara'}</button></div></div>` : ''}
      <div class="drop mt16"><b>🎙️ Rekam bacaan ustadz/ustadzah</b><br><small>Bacakan teks simakan lewat mikrofon, lalu simpan. Rekaman menggantikan suara mesin.</small><div class="row mt8"><button class="btn sm" id="recBtn">● Mulai rekam</button></div><audio id="recPrev" controls class="hidden mt8" style="width:100%"></audio><div class="row mt8 hidden" id="recAct"><button class="btn ok sm" id="recSave">Simpan rekaman</button><button class="btn ghost sm" id="recRedo">Rekam ulang</button></div></div>
      <label class="f mt16">atau tautan media: berkas .mp4/.mp3, YouTube, atau pemutar resmi (players.brightcove.net)<div class="row"><input class="inp" id="vurl" value="${esc(u.video_url || '')}" placeholder="https://…/video.mp4" style="flex:1"><button class="btn ghost sm" id="vurlSave">Pakai</button></div></label>
      ${u.video_path || u.video_url ? '<button class="btn danger sm mt16" id="vdel">Hapus video</button>' : ''}`}</div>`}
      <div class="card"><h3>Simpan</h3><p class="muted" style="font-size:14px">Perubahan soal tidak mengubah nilai yang sudah tersimpan.</p><div class="row"><button class="btn" id="save">Simpan stage</button>${!isNew && isAdmin() ? '<button class="btn danger" id="delU">Hapus stage</button>' : ''}</div></div></div></div>`;
  const qlist = $('#qlist'); const curTrack = () => $('#u_track').value;
  const readQs = () => $$('.qedit', qlist).map((el) => readQEl(el, curTrack()));
  const drawQs = (list) => {
    qlist.innerHTML = list.map((q, i) => qEditHTML(q, i, $('#u_lang').value === 'ar', curTrack())).join('') || '<div class="empty">Belum ada soal.</div>';
    $$('.qedit', qlist).forEach((el, i) => {
      $('[data-rm]', el).onclick = () => { const l = readQs(); l.splice(i, 1); drawQs(l); };
      $('[data-up]', el).onclick = () => { if (!i) return; const l = readQs(); [l[i - 1], l[i]] = [l[i], l[i - 1]]; drawQs(l); };
      $('[data-dn]', el).onclick = () => { const l = readQs(); if (i >= l.length - 1) return; [l[i + 1], l[i]] = [l[i], l[i + 1]]; drawQs(l); };
      const ts = $('[data-k=qtype]', el); if (ts) ts.onchange = () => { const l = readQs(); l[i].skill = null; drawQs(l); };
      const qid = Number(el.dataset.id);
      const setChunks = (arr) => { el.dataset.chunks = JSON.stringify(arr && arr.some(Boolean) ? arr : null); };
      const pickExt = (f) => { const e = String(f.name || '').split('.').pop().toLowerCase(); return ['mp3', 'm4a', 'wav', 'ogg', 'webm', 'weba'].includes(e) ? (e === 'webm' ? 'weba' : e) : 'mp3'; };
      const upAudio = async (f, tag) => uploadToUnit(u.id, new File([f], `dikte-q${qid}-${tag}.${pickExt(f)}`, { type: f.type || 'audio/mpeg' }));
      const delOld = (p) => { if (p && !String(p).startsWith('tts/')) edge('lab-video', { action: 'delete', token: S.admTok, path: p }).catch(() => {}); };
      const setFull = async (path) => { const old = el.dataset.audio; await admRpc('lab_admin_set_q_audio', { p_qid: qid, p_path: path }); delOld(old); el.dataset.audio = path || ''; drawQs(readQs()); };
      const rb = $('[data-recq]', el);
      if (rb) rb.onclick = () => recordAudio(rb, async (blob, type) => {
        try { const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'weba'; const path = await uploadToUnit(u.id, new File([blob], `imla-${qid}.${ext}`, { type }));
          await setFull(path); toast('Rekaman butir tersimpan.', 'ok'); } catch (e) { handleErr(e); }
      });
      const rd = $('[data-recdel]', el);
      if (rd) rd.onclick = async () => { try { await setFull(null); toast('Suara utuh dihapus.', 'ok'); } catch (e) { handleErr(e); } };
      const uf = $('[data-upfull]', el);
      if (uf) uf.onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { toast('Mengunggah suara utuh…'); await setFull(await upAudio(f, 'utuh')); toast(`Suara utuh butir ${i + 1} diganti.`, 'ok'); } catch (er) { handleErr(er); } };
      $$('[data-upchunk]', el).forEach((inp) => { inp.onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return; const k = Number(inp.dataset.upchunk);
        try { toast(`Mengunggah potongan ${k + 1}…`); const path = await upAudio(f, `p${k + 1}`);
          const r = await admRpc('lab_admin_set_q_chunk', { p_qid: qid, p_idx: k + 1, p_path: path }); delOld(r && r.old);
          const arr = Array.from({ length: r.n }, (_, j) => (JSON.parse(el.dataset.chunks || 'null') || [])[j] || null); arr[k] = path; setChunks(arr);
          drawQs(readQs()); toast(`Potongan ${k + 1} butir ${i + 1} diganti.`, 'ok');
        } catch (er) { handleErr(/BAD_INDEX|NO_CHUNKS/.test(er.message || '') ? new Error('Jumlah potongan berubah. Simpan stage dulu, lalu unggah lagi.') : er); }
      }; });
      $$('[data-chdel]', el).forEach((b) => { b.onclick = async () => {
        const k = Number(b.dataset.chdel);
        try { const r = await admRpc('lab_admin_set_q_chunk', { p_qid: qid, p_idx: k + 1, p_path: null }); delOld(r && r.old);
          const arr = (JSON.parse(el.dataset.chunks || 'null') || []).slice(); arr[k] = null; setChunks(arr); drawQs(readQs()); toast(`Suara potongan ${k + 1} dihapus.`, 'ok');
        } catch (er) { handleErr(er); }
      }; });
      const tq = $('[data-ttsq]', el);
      if (tq) tq.onclick = async () => {
        if (!confirm(`Buat ulang suara ElevenLabs untuk butir ${i + 1} saja? Potongan yang diunggah di butir ini akan tertimpa, dan perubahan yang belum disimpan di halaman ini hilang.`)) return;
        tq.disabled = true; tq.textContent = 'Membuat suara…';
        try { await edge('lab-tts', { action: 'question', id: qid, token: S.admTok }); toast(`Suara butir ${i + 1} dibuat ulang.`, 'ok'); go(`/admin/unit/${u.id}`); }
        catch (er) { toast(ttsErr(er.message), 'bad'); tq.disabled = false; tq.textContent = '🔁 Buat ulang suara butir ini'; }
      };
    });
  };
  drawQs(qs);
  const tu = $('#ttsUnit');
  if (tu) tu.onclick = async () => {
    const jobs = imla ? qs.filter((q) => q.id && q.model_answer).map((q) => ({ action: 'question', id: q.id })) : [{ action: 'unit', id: u.id }];
    if (!jobs.length) return toast('Simpan butir dulu.', 'bad');
    if (!confirm(`Buat ulang suara ElevenLabs untuk ${jobs.length} ${imla ? 'butir' : 'teks simakan'}? Kuota karakter ElevenLabs akan terpakai.`)) return;
    tu.disabled = true; const pr = $('#ttsProg'); if (pr) pr.classList.remove('hidden');
    let ok = 0;
    for (const [k, jb] of jobs.entries()) {
      try { await edge('lab-tts', { ...jb, token: S.admTok }); ok++; } catch (e) { toast(ttsErr(e.message), 'bad'); if (/NO_API_KEY|quota|VOICE_|401|ADMIN/.test(e.message)) break; }
      if (pr) $('i', pr).style.width = `${Math.round(((k + 1) / jobs.length) * 100)}%`;
    }
    toast(`Suara dibuat: ${ok}/${jobs.length}.`, ok ? 'ok' : 'bad'); go(`/admin/unit/${u.id}`);
  };
  const tp = $('#ttsPlay'); if (tp) tp.onclick = () => playFiles(ttsFiles(u));
  const tst = $('#ttsStop'); if (tst) tst.onclick = stopSpeak;
  $('#u_track').onchange = () => drawQs(readQs());
  $('#qadd').onclick = () => { const l = readQs(); const t = curTrack() === 'imla' ? 'imla' : $('#qaddT').value; l.push({ qtype: t, prompt: '', options: t === 'mcq' ? ['', '', '', ''] : [], correct: 0, skill: SKILL_OPTS[t][0] }); drawQs(l); };
  const bindV = () => $$('[data-vrm]').forEach((b) => { b.onclick = () => { b.closest('.vrow').remove(); }; });
  bindV(); $('#vadd').onclick = () => { $('#vlist').insertAdjacentHTML('beforeend', vrow()); bindV(); };
  $('#save').onclick = async (e) => {
    const qsx = readQs();
    const bad = qsx.findIndex((q) => (q.qtype === 'mcq' && (!q.prompt || q.options.length < 2)) || (q.qtype === 'imla' && !q.model_answer) || (!['mcq', 'imla'].includes(q.qtype) && !q.prompt));
    if (bad >= 0) return toast(`Soal ${bad + 1} belum lengkap.`, 'bad');
    const tv = (id) => { const x = $(id); return x ? x.value.trim() : ''; };
    const data = { id: u.id || null, track: curTrack(), lang: $('#u_lang').value, level: Number($('#u_level').value), seq: Number($('#u_seq').value), title: tv('#u_title'), title_id: tv('#u_title_id'), guide: tv('#u_guide'), summary: tv('#u_summary'), transcript: tv('#u_tr'), section: tv('#u_section') || null, passage: tv('#u_passage'), ...($('#u_lesson') ? { lesson: $('#u_lesson').value } : {}), source_name: tv('#u_src'), source_url: tv('#u_url') || '-', license_note: tv('#u_lic'), duration_sec: tv('#u_dur') ? Number(tv('#u_dur')) : null, published: $('#u_pub').checked,
      vocab: $$('.vrow').map((r) => ({ type: $('[data-v=type]', r).value, term: $('[data-v=term]', r).value.trim(), meaning: $('[data-v=meaning]', r).value.trim(), ex: $('[data-v=ex]', r).value.trim() || undefined })).filter((v) => v.term), questions: qsx };
    if (!data.title || !data.source_name) return toast('Judul dan nama sumber wajib diisi.', 'bad');
    e.target.disabled = true;
    try { const r = await admRpc('lab_admin_save_unit', { p_data: data }); toast('Stage tersimpan.', 'ok'); go(`/admin/unit/${r.id}`); } catch (er) { handleErr(er); e.target.disabled = false; }
  };
  const delU = $('#delU'); if (delU) delU.onclick = async () => { if (await confirmBox('Hapus stage ini beserta soalnya? Riwayat nilai tetap ada, tetapi tidak terhubung ke stage.', 'Hapus stage', true)) { if (u.video_path) await edge('lab-video', { action: 'delete', token: S.admTok, path: u.video_path }).catch(() => {}); await admRpc('lab_admin_delete_unit', { p_id: u.id }); toast('Stage dihapus.', 'ok'); go(back.slice(1)); } };
  if (!isNew && !imla) {
    const uploadMedia = async (file) => {
      const pb = $('#vp'); pb.classList.remove('hidden');
      try { const path = await uploadToUnit(u.id, file); if (u.video_path) await edge('lab-video', { action: 'delete', token: S.admTok, path: u.video_path }).catch(() => {}); await admRpc('lab_admin_set_unit_video', { p_id: u.id, p_path: path, p_url: null }); toast('Berkas terunggah.', 'ok'); render(); }
      catch (er) { handleErr(er); pb.classList.add('hidden'); }
    };
    $('#vf').onchange = (e) => { const file = e.target.files[0]; if (file) uploadMedia(file); };
    let recBlob = null;
    $('#recBtn').onclick = () => recordAudio($('#recBtn'), (blob) => { recBlob = blob; $('#recPrev').src = URL.createObjectURL(blob); $('#recPrev').classList.remove('hidden'); $('#recAct').classList.remove('hidden'); });
    $('#recRedo').onclick = () => { recBlob = null; $('#recPrev').classList.add('hidden'); $('#recAct').classList.add('hidden'); };
    $('#recSave').onclick = async (e) => { if (!recBlob) return; const type = recBlob.type || 'audio/webm'; const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'weba'; e.target.disabled = true; await uploadMedia(new File([recBlob], `bacaan-unit-${u.id}.${ext}`, { type })); e.target.disabled = false; };
    $('#vurlSave').onclick = async () => { const v = $('#vurl').value.trim(); if (!/^https?:\/\//.test(v)) return toast('Tautan harus diawali https://', 'bad'); await admRpc('lab_admin_set_unit_video', { p_id: u.id, p_path: u.video_path || null, p_url: v }); toast('Tautan media disimpan.', 'ok'); render(); };
    const vdel = $('#vdel'); if (vdel) vdel.onclick = async () => { if (!(await confirmBox('Hapus video stage ini?', 'Hapus', true))) return; if (u.video_path) await edge('lab-video', { action: 'delete', token: S.admTok, path: u.video_path }).catch(() => {}); await admRpc('lab_admin_set_unit_video', { p_id: u.id, p_path: null, p_url: null }); toast('Video dihapus.', 'ok'); render(); };
  }
});

/* ---------- nilai ---------- */
const trackOpts = (sel) => `<option value="">Semua jalur</option><option value="istima" ${sel === 'istima' ? 'selected' : ''}>Istima'</option><option value="imla" ${sel === 'imla' ? 'selected' : ''}>Imla' / Dictation</option><option value="prep" ${sel === 'prep' ? 'selected' : ''}>TOAFL / TOEFL</option>`;
const skindOpts = (sel, all = 'Semua peserta') => `<option value="">${all}</option>${Object.entries(KINDS).map(([k, v]) => `<option value="${k}" ${sel === k ? 'selected' : ''}>${v}</option>`).join('')}`;
route(/^\/admin\/scores(?:\?(.*))?$/, async (qs = '') => {
  if (!needAdmin()) return; await loadAdm();
  const P = new URLSearchParams(qs || '');
  admShell('scores', 'Pengambilan nilai', spinner(), '<button class="btn ghost sm" id="csv">Ekspor CSV</button><button class="btn ghost sm" data-print="1">Cetak</button>');
  const waves = await getWaves();
  body().innerHTML = `<div class="card no-print mb16"><div class="filters"><label class="f">Gelombang<select class="inp" id="f_wave">${waveOpts(waves, P.get('wave') || '')}</select></label><label class="f">Peserta<select class="inp" id="f_sk">${skindOpts('santri')}</select></label><label class="f">Kelas<select class="inp" id="f_kelas">${kelasOpts('')}</select></label><label class="f" style="min-width:180px">Nama/stambuk<input class="inp" id="f_q"></label><label class="f">Jalur<select class="inp" id="f_track">${trackOpts('')}</select></label><label class="f">Bahasa<select class="inp" id="f_lang">${langOpts('')}</select></label><label class="f">Level<select class="inp" id="f_level">${levelOpts('')}</select></label><label class="f">Jenis<select class="inp" id="f_kind"><option value="">Semua</option><option value="unit">Latihan stage</option><option value="exam">Ujian level</option><option value="sim">Simulasi TOAFL/TOEFL</option></select></label><label class="f">Dari<input class="inp" type="date" id="f_from"></label><label class="f">Sampai<input class="inp" type="date" id="f_to"></label><button class="btn" id="go">Tampilkan</button></div>
    <div class="row mt8"><label class="check"><input type="radio" name="mode" value="all" checked> Semua pengerjaan</label><label class="check"><input type="radio" name="mode" value="best"> Nilai terbaik per stage</label><label class="check"><input type="radio" name="mode" value="sum"> Rekap per peserta</label><label class="check"><input type="radio" name="mode" value="grid"> Matriks stage (rapor)</label></div></div>
    <div class="print-only"><h2>Rekap nilai · ${esc(S.info?.app_name || '')}</h2></div><div id="res"></div>`;
  let rows = []; let view = []; let cols = null;
  const run = async () => {
    $('#res').innerHTML = spinner();
    const f = { wave_id: nz(val(body(), '#f_wave')), skind: nz(val(body(), '#f_sk')), kelas: nz(val(body(), '#f_kelas')), q: nz(val(body(), '#f_q')), track: nz(val(body(), '#f_track')), lang: nz(val(body(), '#f_lang')), level: nz(val(body(), '#f_level')), kind: nz(val(body(), '#f_kind')), from: nz(val(body(), '#f_from')), to: nz(val(body(), '#f_to')) };
    rows = await admRpc('lab_admin_scores', { p_f: f });
    const mode = $('input[name=mode]:checked').value;
    const avg = rows.length ? rows.reduce((s, r) => s + Number(r.score), 0) / rows.length : null;
    const sumHead = `<div class="grid g4 mb16"><div class="kpi"><div class="lbl">Pengerjaan</div><div class="val">${num(rows.length)}</div></div><div class="kpi"><div class="lbl">Peserta</div><div class="val">${num(new Set(rows.map((r) => r.student_id)).size)}</div></div><div class="kpi"><div class="lbl">Rata-rata</div><div class="val">${num(avg, 1)}</div></div><div class="kpi"><div class="lbl">Mencapai KKM</div><div class="val">${rows.length ? num(rows.filter((r) => r.passed).length * 100 / rows.length) : '–'}%</div></div></div>`;
    const best = () => { const m = {}; rows.forEach((r) => { const k = `${r.student_id}|${r.kind}|${r.track}|${r.lang}|${r.level}|${r.unit_id || ''}`; if (!m[k] || Number(r.score) > Number(m[k].score)) m[k] = r; }); return Object.values(m); };
    if (mode === 'sum') {
      const m = {}; rows.forEach((r) => { const x = m[r.student_id] || (m[r.student_id] = { stambuk: r.stambuk, full_name: r.full_name, kelas: r.rombel || r.kelas || r.thn, n: 0, sum: 0, best: 0, ist: [], iml: [], en: [], pass: new Set(), exams: 0 }); x.n++; x.sum += Number(r.score); x.best = Math.max(x.best, Number(r.score)); (r.track === 'imla' ? x.iml : r.lang === 'en' ? x.en : x.ist).push(Number(r.score)); if (r.kind === 'unit' && r.passed) x.pass.add(r.unit_id); if (r.kind === 'exam' && r.passed) x.exams++; });
      const av = (a) => (a.length ? a.reduce((p, c) => p + c, 0) / a.length : null);
      view = Object.values(m).map((x) => ({ ...x, avg: x.sum / x.n, avg_ist: av(x.ist), avg_iml: av(x.iml), avg_en: av(x.en), passed: x.pass.size })).sort((a, b) => b.avg - a.avg);
      cols = [{ label: 'stambuk', get: 'stambuk' }, { label: 'nama', get: 'full_name' }, { label: 'kelas', get: 'kelas' }, { label: 'pengerjaan', get: 'n' }, { label: 'stage_lulus', get: 'passed' }, { label: 'rata_istima_arab', get: (x) => fx(x.avg_ist) }, { label: 'rata_imla', get: (x) => fx(x.avg_iml) }, { label: 'rata_inggris', get: (x) => fx(x.avg_en) }, { label: 'rata_rata', get: (x) => fx(x.avg) }, { label: 'tertinggi', get: 'best' }, { label: 'ujian_lulus', get: 'exams' }];
      $('#res').innerHTML = sumHead + `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>Stambuk</th><th>Nama</th><th>Kelas</th><th class="num">Pengerjaan</th><th class="num">Stage lulus</th><th class="num">Istima' Arab</th><th class="num">Imla'</th><th class="num">Inggris</th><th class="num">Rata-rata</th><th class="num">Tertinggi</th><th class="num">Ujian lulus</th></tr></thead><tbody>${view.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.stambuk)}</td><td>${esc(x.full_name)}</td><td>${esc(x.kelas || '')}</td><td class="num">${x.n}</td><td class="num">${x.passed}</td><td class="num">${num(x.avg_ist, 1)}</td><td class="num">${num(x.avg_iml, 1)}</td><td class="num">${num(x.avg_en, 1)}</td><td class="num"><b>${num(x.avg, 1)}</b></td><td class="num">${num(x.best)}</td><td class="num">${x.exams}</td></tr>`).join('') || '<tr><td colspan="12" class="empty">Tidak ada data.</td></tr>'}</tbody></table></div>`;
    } else if (mode === 'grid') {
      const b = best().filter((r) => r.kind === 'unit');
      const keys = [...new Map(b.map((r) => [`${r.track}|${r.lang}|${r.level}|${r.seq}`, { k: `${r.track}|${r.lang}|${r.level}|${r.seq}`, track: r.track, lang: r.lang, level: r.level, seq: r.seq }])).values()].sort((p, q) => (p.track + p.lang).localeCompare(q.track + q.lang) || p.level - q.level || p.seq - q.seq);
      const studs = {}; b.forEach((r) => { const s = studs[r.student_id] || (studs[r.student_id] = { stambuk: r.stambuk, full_name: r.full_name, kelas: r.rombel || r.kelas || r.thn, v: {} }); s.v[`${r.track}|${r.lang}|${r.level}|${r.seq}`] = r; });
      view = Object.values(studs).sort((p, q) => String(p.kelas).localeCompare(String(q.kelas)) || p.full_name.localeCompare(q.full_name));
      const hd = (k) => `${k.track === 'imla' ? (k.lang === 'en' ? 'Di' : 'Im') : k.lang === 'en' ? 'En' : 'Is'} ${k.level}.${k.seq}`;
      cols = [{ label: 'stambuk', get: 'stambuk' }, { label: 'nama', get: 'full_name' }, { label: 'kelas', get: 'kelas' }, ...keys.map((k) => ({ label: hd(k), get: (s) => s.v[k.k] ? String(s.v[k.k].score).replace('.', ',') : '' }))];
      $('#res').innerHTML = `<div class="card soft mb16" style="padding:10px 14px;font-size:13px">Nilai terbaik per stage. Is = Istima' Arab, Im = Imla' Roqmi, En = Inggris; angka = level.stage. Hijau = lulus KKM.</div><div class="tbl-wrap"><table class="tbl grid-tbl"><thead><tr><th>Nama</th><th>Kelas</th>${keys.map((k) => `<th class="num" title="${esc(lvName(k.lang, k.level))} · Stage ${k.seq}">${hd(k)}</th>`).join('')}</tr></thead><tbody>${view.map((s) => `<tr><td>${esc(s.full_name)}<br><small class="muted">${esc(s.stambuk)}</small></td><td>${esc(s.kelas || '')}</td>${keys.map((k) => { const r = s.v[k.k]; return `<td class="num ${r ? (r.passed ? 'g-ok' : 'g-no') : ''}">${r ? num(r.score) : ''}</td>`; }).join('')}</tr>`).join('') || '<tr><td class="empty">Tidak ada data.</td></tr>'}</tbody></table></div>`;
    } else {
      view = mode === 'best' ? best() : rows; cols = scoreCols(true);
      $('#res').innerHTML = sumHead + attemptsTable(view, true);
      bindAttemptRows($('#res'));
    }
  };
  const fx = (v) => (v == null ? '' : Number(v).toFixed(1).replace('.', ','));
  $('#go').onclick = run; $$('input[name=mode]').forEach((r) => { r.onchange = run; });
  $('#csv').onclick = () => download(`nilai-${$('input[name=mode]:checked').value}-${new Date().toISOString().slice(0, 10)}.csv`, toCSV(view, cols || scoreCols(true)));
  run();
});

/* ---------- koreksi esai ---------- */
route(/^\/admin\/review$/, async () => {
  if (!needAdmin()) return; await loadAdm();
  admShell('review', 'Koreksi esai & soal ketik', spinner());
  body().innerHTML = `<div class="card no-print mb16"><div class="filters"><label class="f">Status<select class="inp" id="r_done"><option value="0">Perlu dikoreksi</option><option value="1">Sudah dikoreksi</option></select></label><label class="f">Kelas<select class="inp" id="r_kelas">${kelasOpts('')}</select></label><label class="f">Bahasa<select class="inp" id="r_lang">${langOpts('')}</select></label><label class="f" style="min-width:200px">Nama/stambuk<input class="inp" id="r_q"></label><button class="btn" id="go">Tampilkan</button></div></div>
    <div class="card soft mb16" style="padding:10px 14px;font-size:14px">Esai dan kalimat serupa sudah dinilai otomatis dari kata kunci. Buka satu pengerjaan untuk memeriksa jawaban, mengubah poin, dan memberi catatan. Nilai stage dihitung ulang dan santri bisa melihat catatanmu di pembahasan.</div><div id="rq"></div>`;
  const run = async () => {
    $('#rq').innerHTML = spinner();
    const rows = await admRpc('lab_admin_review_queue', { p_f: { done: $('#r_done').value === '1', kelas: nz($('#r_kelas').value), lang: nz($('#r_lang').value), q: nz($('#r_q').value.trim()) } });
    $('#rq').innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Waktu</th><th>Peserta</th><th>Kelas</th><th>Jalur · level</th><th>Materi</th><th class="num">Esai</th><th class="num">Nilai</th><th>Status</th><th></th></tr></thead><tbody>
      ${rows.length ? rows.map((r) => `<tr><td>${fmtDT(r.submitted_at)}</td><td>${esc(r.full_name)}<br><small class="muted">${esc(r.stambuk)}</small></td><td>${esc(r.rombel || r.kelas || '')}</td><td>${esc(trackOf(r))} ${lvChip(r.lang, r.level)}</td><td class="${r.lang === 'ar' ? 'ar-inline' : ''}">${esc(r.title ? `Stage ${r.seq} · ${r.title}` : KIND[r.kind])}</td><td class="num">${r.essays}</td><td class="num"><b>${num(r.score)}</b></td><td>${r.needs_review ? '<span class="chip warn">Perlu koreksi</span>' : `<span class="chip ok">${esc(r.reviewed_by || 'Dikoreksi')}</span>`}</td><td><button class="btn sm" data-g="${r.id}">Koreksi</button></td></tr>`).join('') : '<tr><td colspan="9" class="empty">Tidak ada pengerjaan di daftar ini.</td></tr>'}</tbody></table></div>`;
    $$('[data-g]').forEach((b) => { b.onclick = async () => { try { const r = await admRpc('lab_admin_attempt', { p_id: b.dataset.g }); openGrader(r, run); } catch (e) { handleErr(e); } }; });
  };
  $('#go').onclick = run; run();
});

/* ---------- laporan & evaluasi ---------- */
function evaluationNotes(r) {
  const n = []; const s = r.summary || {}; const pass = r.meta?.pass_score ?? 75;
  if (!s.attempts) return ['Belum ada pengerjaan pada periode ini, sehingga evaluasi belum bisa dibuat.'];
  if (s.participants && s.active / s.participants < 0.7) n.push(`Partisipasi ${num(s.active * 100 / s.participants)}% (${s.active} dari ${s.participants} peserta). Jadwalkan sesi susulan untuk peserta yang belum berlatih.`);
  else n.push(`Partisipasi baik: ${s.active} dari ${s.participants} peserta sudah berlatih.`);
  if (s.pass_rate < 60) n.push(`Baru ${num(s.pass_rate)}% pengerjaan yang mencapai KKM ${pass}. Ulangi stage dengan rata-rata terendah sebelum melanjutkan materi baru.`);
  else n.push(`${num(s.pass_rate)}% pengerjaan mencapai KKM ${pass}.`);
  if (s.avg_istima != null && s.avg_imla != null) n.push(`Rata-rata Istima' ${num(s.avg_istima, 1)} dan Imla' Roqmi ${num(s.avg_imla, 1)}${s.avg_imla < s.avg_istima - 10 ? '. Kemampuan menulis tertinggal dari menyimak: perbanyak dikte per potongan dan latihan hamzah.' : '.'}`);
  if (s.improvement != null) n.push(s.improvement > 0 ? `Nilai rata-rata naik ${num(s.improvement, 1)} poin dari pengerjaan pertama ke terakhir tiap peserta.` : `Nilai rata-rata belum naik dari pengerjaan pertama ke terakhir (${num(s.improvement, 1)} poin). Perlu pendampingan saat dengar ulang.`);
  const sk = (r.per_skill || []).filter((x) => x.total >= 5).sort((a, b) => a.pct - b.pct)[0];
  const tip = { gist: 'latih dengar pertama tanpa teks dan minta santri menyebut topik utama sebelum menjawab', detail: 'minta santri mendengar kedua kali dengan kecepatan 0,75× sambil mencatat kata kunci', vocab: "perbanyak mufradat dan ta'bir sebelum menyimak dan ulangi di permainan kosakata", inference: 'diskusikan makna tersirat setelah menyimak, misalnya perasaan atau tujuan pembicara', number: 'latih khusus angka, jam, dan tanggal dengan dikte singkat', tarkib: 'ulangi pola tarkib idhafi, na’at-man’ut, dan jar-majrur di papan tulis sebelum latihan', muhakah: 'beri contoh pola kalimat lalu minta santri mengganti satu unsur demi satu unsur', tabir: 'latih menjawab dengan kalimat lengkap memakai kata kunci dari simakan', imla: 'dikte per potongan dan bahas ejaan hamzah, ta marbuthah, serta alif maqshurah' };
  if (sk) n.push(`Kategori terlemah: ${SKILL[sk.skill] || sk.skill} (${num(sk.pct)}% poin). Saran: ${tip[sk.skill] || 'tambah latihan khusus kategori ini'}.`);
  const low = (r.per_unit || []).filter((u) => u.attempts >= 3 && u.avg < 60);
  if (low.length) n.push(`Stage yang perlu diulang bersama: ${low.slice(0, 5).map((u) => `${u.track === 'imla' ? (u.lang === 'en' ? 'Dictation' : "Imla'") : LANG[u.lang].name} ${lvName(u.lang, u.level)} stage ${u.seq} (${num(u.avg, 1)})`).join('; ')}.`);
  if (s.review_pending) n.push(`${s.review_pending} pengerjaan masih menunggu koreksi esai.`);
  return n;
}
route(/^\/admin\/reports(?:\?(.*))?$/, async (qs = '') => {
  if (!needAdmin()) return; await loadAdm();
  const P = new URLSearchParams(qs || '');
  admShell('reports', 'Laporan & evaluasi', spinner(), '<button class="btn ghost sm" id="csvR">Ekspor CSV per peserta</button><button class="btn sm" data-print="1">Cetak / simpan PDF</button>');
  const waves = await getWaves();
  const today = new Date().toISOString().slice(0, 10); const d30 = new Date(Date.now() - 30 * 86400e3).toISOString().slice(0, 10);
  body().innerHTML = `<div class="card no-print mb16"><div class="filters"><label class="f">Gelombang / kursus<select class="inp" id="r_wave">${waveOpts(waves, P.get('wave') || '', 'Semua')}</select></label><label class="f">Peserta<select class="inp" id="r_sk">${skindOpts('santri', 'Santri').replace('<option value="">Santri</option>', '')}</select></label><label class="f">Kelas<select class="inp" id="r_kelas">${kelasOpts('')}</select></label><label class="f">Jalur<select class="inp" id="r_track">${trackOpts('')}</select></label><label class="f">Bahasa<select class="inp" id="r_lang">${langOpts('')}</select></label><label class="f">Dari<input class="inp" type="date" id="r_from" value="${d30}"></label><label class="f">Sampai<input class="inp" type="date" id="r_to" value="${today}"></label><button class="btn" id="mk">Buat laporan</button></div></div><div id="rep"></div>`;
  let R = null;
  const run = async () => {
    $('#rep').innerHTML = spinner();
    const wid = val(body(), '#r_wave'); const w = waves.find((x) => String(x.id) === wid);
    if (w && w.start_date && P.get('wave') && !R) { $('#r_from').value = w.start_date; if (w.end_date) $('#r_to').value = w.end_date; }
    R = await admRpc('lab_admin_report', { p_f: { wave: wid || null, skind: val(body(), '#r_sk') || 'santri', kelas: nz(val(body(), '#r_kelas')), track: nz(val(body(), '#r_track')), lang: nz(val(body(), '#r_lang')), from: val(body(), '#r_from') || null, to: val(body(), '#r_to') || null } });
    const s = R.summary || {}; const dist = R.distribution || [];
    const reach = (track, lang) => LEVELS.map((l) => { const x = (R.reach || []).find((y) => y.track === track && y.lang === lang && y.top_level === l); return { l, n: x ? x.students : 0 }; });
    $('#rep').innerHTML = `<div class="card mb16"><div class="row between"><div><small class="muted">LAPORAN HASIL BELAJAR</small><h2 class="mb0">${esc(R.meta.wave_name || (KINDS[R.meta.skind] || 'Peserta') + (R.meta.kelas ? ' kelas ' + R.meta.kelas : ''))}</h2><div class="muted">${R.meta.track ? TRACK[R.meta.track] : "Istima' & Imla'"} · ${R.meta.lang ? LANG[R.meta.lang].name : 'Arab & Inggris'} · ${fmtD(R.meta.from)} s.d. ${fmtD(R.meta.to)}</div></div><div style="text-align:right"><small class="muted">Dibuat ${fmtDT(R.meta.generated_at)}<br>oleh ${esc(S.adm.full_name)}<br>${esc(S.info?.institution || '')}</small></div></div></div>
      <div class="grid g4"><div class="kpi"><div class="lbl">Peserta</div><div class="val">${num(s.participants)}</div><div class="sub">${num(s.active)} aktif berlatih</div></div><div class="kpi"><div class="lbl">Pengerjaan</div><div class="val">${num(s.attempts)}</div><div class="sub">${num(s.units_per_active, 1)} stage per peserta aktif</div></div><div class="kpi"><div class="lbl">Rata-rata nilai</div><div class="val">${num(s.avg, 1)}</div><div class="sub">Istima' ${num(s.avg_istima, 1)} · Imla' ${num(s.avg_imla, 1)} · Dictation ${num(s.avg_dict, 1)} · ${num(s.pass_rate)}% KKM</div></div><div class="kpi"><div class="lbl">Perkembangan</div><div class="val">${s.improvement == null ? '–' : (s.improvement > 0 ? '+' : '') + num(s.improvement, 1)}</div><div class="sub">pertama → terakhir · ${num(s.review_pending)} menunggu koreksi</div></div></div>
      <div class="grid g2 mt16"><div class="card"><h3>Sebaran nilai</h3>${barChart(dist, { label: (r) => r.band, value: (r) => r.n })}</div>
        <div class="card"><h3>Capaian per kategori soal</h3>${(R.per_skill || []).map((x) => `<div class="skillbar"><span>${SKILL[x.skill] || x.skill}</span><div class="bar"><i style="width:${x.pct}%"></i></div><b>${num(x.pct)}%</b></div>`).join('') || '<div class="empty">Belum ada data</div>'}
        <h4 class="mt16">Per jenis soal</h4>${(R.per_qtype || []).map((x) => `<div class="skillbar"><span>${QTYPE[x.qtype] || x.qtype}</span><div class="bar"><i style="width:${x.pct}%"></i></div><b>${num(x.pct)}%</b></div>`).join('')}</div></div>
      <div class="card mt16"><h3>Level tertinggi yang dicapai (stage lulus tertinggi)</h3><div class="grid g3">${[['istima', 'ar', "Istima' Arab"], ['istima', 'en', 'Inggris'], ['imla', 'ar', "Imla' Roqmi"], ['imla', 'en', 'Dictation']].map(([t, l, n]) => `<div><h4>${n}</h4>${barChart(reach(t, l), { label: (r) => LV6[r.l].name.replace('Mutawassith', 'Mtw').replace('Mutaqaddim', 'Mtq').replace("Mubtadi'", 'Mbt'), value: (r) => r.n, height: 110 })}</div>`).join('')}</div></div>
      <div class="card mt16"><h3>Evaluasi & rekomendasi</h3><ol>${evaluationNotes(R).map((t) => `<li style="margin-bottom:6px">${esc(t)}</li>`).join('')}</ol></div>
      <div class="card mt16"><h3>Capaian per level</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Jalur</th><th>Level</th><th class="num">Peserta</th><th class="num">Pengerjaan</th><th class="num">Rata-rata</th><th class="num">Capai KKM</th></tr></thead><tbody>${(R.per_level || []).map((u) => `<tr><td>${esc(trackOf(u))}</td><td>${lvChip(u.lang, u.level)}</td><td class="num">${u.students}</td><td class="num">${u.attempts}</td><td class="num"><b>${num(u.avg, 1)}</b></td><td class="num">${num(u.pass_rate)}%</td></tr>`).join('') || '<tr><td colspan="6" class="empty">Tidak ada data</td></tr>'}</tbody></table></div></div>
      <div class="card mt16"><h3>Capaian per stage</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Jalur</th><th>Level</th><th>Stage</th><th>Materi</th><th class="num">Peserta</th><th class="num">Pengerjaan</th><th class="num">Rata-rata</th><th class="num">Capai KKM</th></tr></thead><tbody>${(R.per_unit || []).map((u) => `<tr><td>${esc(trackOf(u))}</td><td>${lvChip(u.lang, u.level)}</td><td>${u.seq}</td><td class="${u.lang === 'ar' ? 'ar-inline' : ''}">${esc(u.title)}</td><td class="num">${u.students}</td><td class="num">${u.attempts}</td><td class="num"><b>${num(u.avg, 1)}</b></td><td class="num">${num(u.pass_rate)}%</td></tr>`).join('') || '<tr><td colspan="8" class="empty">Tidak ada data</td></tr>'}</tbody></table></div></div>
      <div class="card mt16"><h3>Soal tersulit (analisis butir)</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Stage</th><th>Jenis</th><th>Soal</th><th class="num">Dijawab</th><th class="num">Poin</th></tr></thead><tbody>${(R.hardest || []).map((h) => `<tr><td>${esc(trackOf(h))} ${esc(lvName(h.lang, h.level))} · ${h.seq}</td><td>${esc(QTYPE[h.qtype] || h.qtype)}</td><td class="${h.lang === 'ar' ? 'ar-inline' : ''}">${esc(String(h.prompt || '').replace(/\|/g, ' '))}</td><td class="num">${h.responses}</td><td class="num"><span class="chip ${h.pct < 40 ? 'bad' : 'warn'}">${num(h.pct)}%</span></td></tr>`).join('') || '<tr><td colspan="5" class="empty">Butuh minimal 3 jawaban per soal</td></tr>'}</tbody></table></div></div>
      <div class="card mt16"><h3>Capaian per peserta</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>Stambuk</th><th>Nama</th><th>Kelas</th><th class="num">Pengerjaan</th><th class="num">Pertama</th><th class="num">Terakhir</th><th class="num">Istima'</th><th class="num">Imla'</th><th class="num">Dictation</th><th class="num">Rata-rata</th><th>Level Arab</th><th>Level Imla'</th><th>Level Inggris</th><th>Level Dictation</th><th class="num">XP</th></tr></thead><tbody>${(R.per_student || []).map((p, i) => `<tr><td>${i + 1}</td><td>${esc(p.stambuk)}</td><td>${esc(p.full_name)}</td><td>${esc(p.rombel || p.kelas || '')}</td><td class="num">${p.attempts}</td><td class="num">${num(p.first, 0)}</td><td class="num">${num(p.last, 0)}</td><td class="num">${num(p.avg_istima, 1)}</td><td class="num">${num(p.avg_imla, 1)}</td><td class="num">${num(p.avg_dict, 1)}</td><td class="num"><b>${num(p.avg, 1)}</b></td><td>${p.lvl_ar ? lvChip('ar', p.lvl_ar) + ` <small>${p.st_ar}</small>` : '–'}</td><td>${p.lvl_imla ? lvChip('ar', p.lvl_imla) + ` <small>${p.st_imla}</small>` : '–'}</td><td>${p.lvl_en ? lvChip('en', p.lvl_en) + ` <small>${p.st_en}</small>` : '–'}</td><td>${p.lvl_dict ? lvChip('en', p.lvl_dict) + ` <small>${p.st_dict}</small>` : '–'}</td><td class="num">${num(p.xp)}</td></tr>`).join('') || '<tr><td colspan="14" class="empty">Tidak ada data</td></tr>'}</tbody></table></div><small class="muted">Level = level tertinggi yang punya stage lulus; angka kecil = jumlah stage lulus.</small></div>
      <div class="print-only mt24"><div class="row between"><div>Mengetahui,<br><br><br><br>______________________<br>Pimpinan</div><div>Supervisor Laboratorium,<br><br><br><br>______________________<br>${esc(S.adm.full_name)}</div></div></div>`;
  };
  $('#mk').onclick = run;
  $('#csvR').onclick = () => { if (!R) return; const f = (v) => (v == null ? '' : Number(v).toFixed(1).replace('.', ',')); download('laporan-per-peserta.csv', toCSV(R.per_student || [], [{ label: 'stambuk', get: 'stambuk' }, { label: 'nama', get: 'full_name' }, { label: 'kelas', get: (p) => p.rombel || p.kelas }, { label: 'pengerjaan', get: 'attempts' }, { label: 'stage', get: 'units' }, { label: 'nilai_pertama', get: 'first' }, { label: 'nilai_terakhir', get: 'last' }, { label: 'rata_istima', get: (p) => f(p.avg_istima) }, { label: 'rata_imla', get: (p) => f(p.avg_imla) }, { label: 'rata_dictation', get: (p) => f(p.avg_dict) }, { label: 'rata_rata', get: (p) => f(p.avg) }, { label: 'tertinggi', get: 'best' }, { label: 'level_arab', get: (p) => p.lvl_ar ? lvName('ar', p.lvl_ar) : '' }, { label: 'stage_lulus_arab', get: 'st_ar' }, { label: 'level_imla', get: (p) => p.lvl_imla ? lvName('ar', p.lvl_imla) : '' }, { label: 'stage_lulus_imla', get: 'st_imla' }, { label: 'level_inggris', get: (p) => p.lvl_en ? lvName('en', p.lvl_en) : '' }, { label: 'stage_lulus_inggris', get: 'st_en' }, { label: 'level_dictation', get: (p) => p.lvl_dict ? lvName('en', p.lvl_dict) : '' }, { label: 'stage_lulus_dictation', get: 'st_dict' }, { label: 'xp', get: 'xp' }])); };
  run();
});

/* ---------- ekspor semua data ---------- */
const EXPORTS = [
  ['students', 'Data peserta + kemajuan', 'Santri, guru, umum: identitas, XP, stage lulus & level per jalur, rata-rata, gelombang.'],
  ['attempts', 'Semua nilai (pengerjaan)', 'Setiap latihan stage, imla, dan ujian: poin, nilai, bintang, KKM, durasi, status koreksi.'],
  ['answers', 'Jawaban per soal', 'Setiap jawaban santri per soal (termasuk teks esai & imla), kunci, poin, catatan ustadz.'],
  ['questions', 'Bank soal', 'Semua soal: jenis, kategori, pilihan, kunci, jawaban model, aturan nilai, tujuan, petunjuk.'],
  ['units', 'Daftar materi/stage', 'Semua stage per jalur, level, sumber, media, jumlah soal, mufradat.'],
  ['translations', 'Pemakaian "lihat arti soal"', 'Siapa membuka arti soal mana dan kapan.'],
  ['badges', 'Lencana', 'Lencana yang diraih tiap peserta.'],
  ['waves', 'Gelombang & anggota', 'Gelombang/kursus beserta anggotanya.'],
  ['schedules', 'Jadwal latihan', 'Semua jadwal lab.']
];
function rowsToCSV(rows) {
  if (!rows.length) return '';
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const fmt = (v) => (v == null ? '' : typeof v === 'boolean' ? (v ? 'Ya' : 'Tidak') : typeof v === 'number' ? String(v).replace('.', ',') : typeof v === 'object' ? JSON.stringify(v) : /^\d{4}-\d\d-\d\dT/.test(v) ? fmtDT(v) : v);
  return toCSV(rows, keys.map((k) => ({ label: k, get: (r) => fmt(r[k]) })));
}
// ZIP sederhana (tanpa kompresi) untuk mengunduh semua CSV sekaligus
function makeZip(files, opts = {}) {
  const enc = new TextEncoder(); const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const parts = []; const central = []; let off = 0;
  const u16 = (v) => [v & 255, (v >>> 8) & 255]; const u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  const d = new Date(); const dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)); const dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate());
  files.forEach(({ name, data }) => {
    const nb = enc.encode(name); const db = enc.encode((opts.bom === false ? '' : '﻿') + data); const c = crc(db);
    const head = new Uint8Array([...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(dt), ...u16(dd), ...u32(c), ...u32(db.length), ...u32(db.length), ...u16(nb.length), ...u16(0)]);
    parts.push(head, nb, db);
    central.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(dt), ...u16(dd), ...u32(c), ...u32(db.length), ...u32(db.length), ...u16(nb.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nb);
    off += head.length + nb.length + db.length;
  });
  const csize = central.reduce((s, x) => s + x.length, 0);
  const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(csize), ...u32(off), ...u16(0)]);
  return new Blob([...parts, ...central, end], { type: opts.type || 'application/zip' });
}
route(/^\/admin\/export$/, async () => {
  if (!needAdmin()) return; await loadAdm();
  admShell('export', 'Ekspor semua data', '');
  const day = new Date().toISOString().slice(0, 10);
  body().innerHTML = `<div class="card mb16"><div class="filters"><label class="f">Nilai & jawaban dari tanggal<input class="inp" type="date" id="x_from"></label><label class="f">sampai<input class="inp" type="date" id="x_to"></label><button class="btn ok" id="xAll">⬇️ Unduh semua (ZIP berisi CSV)</button></div><small class="muted">CSV memakai pemisah titik koma (;) dan UTF-8, langsung terbuka benar di Excel atau Google Sheets. Kosongkan tanggal untuk semua data.</small></div>
    <div class="grid g3">${EXPORTS.map(([k, n, d]) => `<div class="card"><h3>${n}</h3><p class="muted" style="font-size:14px">${d}</p><button class="btn ghost sm" data-x="${k}">⬇️ CSV</button> <small class="muted" data-n="${k}"></small></div>`).join('')}</div>`;
  const f = () => ({ from: nz($('#x_from').value), to: nz($('#x_to').value) });
  const get = async (k) => { const rows = await admRpc('lab_admin_export', { p_what: k, p_f: f() }); const n = $(`[data-n="${k}"]`); if (n) n.textContent = `${num(rows.length)} baris`; return rows; };
  $$('[data-x]').forEach((b) => { b.onclick = async () => { b.disabled = true; try { const rows = await get(b.dataset.x); download(`${b.dataset.x}-${day}.csv`, rowsToCSV(rows)); } catch (e) { handleErr(e); } b.disabled = false; }; });
  $('#xAll').onclick = async (e) => {
    e.target.disabled = true; e.target.textContent = 'Menyiapkan…';
    try {
      const files = []; for (const [k] of EXPORTS) files.push({ name: `${k}.csv`, data: rowsToCSV(await get(k)) });
      const a = document.createElement('a'); a.href = URL.createObjectURL(makeZip(files)); a.download = `language-lab-data-${day}.zip`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
      toast('Berkas ZIP diunduh.', 'ok');
    } catch (er) { handleErr(er); }
    e.target.disabled = false; e.target.textContent = '⬇️ Unduh semua (ZIP berisi CSV)';
  };
});

/* ---------- suara ElevenLabs ---------- */
const ttsNorm = (x) => String(x || '').replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/\s+/g, ' ').trim();
function ttsErr(m) {
  m = String(m || '');
  if (/NO_API_KEY/.test(m)) return 'Kunci API ElevenLabs belum dipasang di Supabase (secret ELEVENLABS_API_KEY).';
  if (/quota/i.test(m)) return 'Kuota karakter ElevenLabs habis. Tambah paket atau tunggu kuota bulan berikutnya.';
  if (/VOICE_NOT_FOUND|VOICE_ADD_FAILED/.test(m)) return `Suara belum bisa dipakai: ${m.replace(/^.*?(VOICE_\w+)/, '$1')}`;
  if (/ELEVENLABS_401/.test(m)) return 'Kunci API ElevenLabs ditolak atau paket belum mendukung suara ini (suara pustaka butuh paket berbayar).';
  if (/Failed to fetch|404|NOT_FOUND.*function/i.test(m)) return 'Fungsi server lab-tts belum aktif.';
  return m;
}
route(/^\/admin\/voices$/, async () => {
  if (!needAdmin()) return; await loadAdm();
  admShell('voices', 'Suara ElevenLabs', spinner());
  const [st, q, stat] = await Promise.all([admRpc('lab_admin_settings'), admRpc('lab_admin_tts_queue'),
    edge('lab-tts', { action: 'status', token: S.admTok }).catch((e) => ({ error: e.message }))]);
  const V = st.tts_voices || {}; const N = V.names || {};
  const nm = (id) => (N[id] ? `${esc(N[id])} <small class="muted">${esc(id)}</small>` : `<code>${esc(id || '—')}</code>`);
  const jobs = [...q.units.map((x) => ({ action: 'unit', id: x.id, chars: x.chars, label: `Teks simakan ${x.lang === 'ar' ? 'Arab' : 'Inggris'} · Level ${x.level} Stage ${x.seq}` })),
    ...q.questions.map((x) => ({ action: 'question', id: x.id, chars: x.chars, label: `${x.lang === 'ar' ? "Imla'" : 'Dictation'} · Level ${x.level} Stage ${x.seq} · butir #${x.id}` }))];
  const need = jobs.reduce((a, j) => a + Number(j.chars || 0), 0);
  const left = stat.limit != null ? Math.max(0, stat.limit - stat.used) : null;
  const keyCard = stat.error ? `<div class="chip warn" style="white-space:normal">${esc(ttsErr(stat.error))} Fungsi server lab-tts belum terpasang atau belum bisa dihubungi.</div>`
    : !stat.has_key ? `<div class="chip warn" style="white-space:normal">Kunci API ElevenLabs belum dipasang.</div>
      <ol style="font-size:14px;line-height:1.7"><li>Masuk ke <b>elevenlabs.io</b> → <b>Developers → API Keys</b> → <b>Create API key</b> (izinkan <i>Text to Speech</i>, <i>Voices</i>, <i>User</i>). Salin kuncinya.</li>
      <li>Buka <b>Supabase</b> → proyek laboratorium → <b>Edge Functions → Secrets</b> → <b>Add new secret</b>: nama <code>ELEVENLABS_API_KEY</code>, nilai = kunci tadi → <b>Save</b>.</li>
      <li>Muat ulang halaman ini. Suara dari Voice Library butuh <b>paket berbayar</b> (Starter cukup: 30.000 karakter/bulan).</li></ol>`
    : !stat.key_ok ? '<div class="chip warn" style="white-space:normal">Kunci API dipasang, tetapi ditolak ElevenLabs. Buat kunci baru lalu perbarui secret ELEVENLABS_API_KEY.</div>'
    : `<div class="row" style="gap:24px"><div class="stat"><b>${esc(stat.tier || '-')}</b><span>Paket</span></div><div class="stat"><b>${num(stat.used)}/${num(stat.limit)}</b><span>Karakter terpakai bulan ini</span></div>${stat.reset_unix ? `<div class="stat"><b>${new Date(stat.reset_unix * 1000).toLocaleDateString('id-ID')}</b><span>Kuota diperbarui</span></div>` : ''}</div>
      ${stat.tier === 'free' ? '<div class="chip warn mt8" style="white-space:normal">Paket gratis tidak bisa memakai suara Voice Library lewat API. Naikkan ke Starter atau lebih.</div>' : ''}`;
  body().innerHTML = `<div class="grid g2">
    <div class="col"><div class="card"><h3>🔑 Kunci & kuota</h3>${keyCard}</div>
      <div class="card"><h3>📦 Berkas suara</h3>
        <div class="row" style="gap:24px"><div class="stat"><b>${esc(q.done.imla_ar)}</b><span>Butir Imla' Roqmi</span></div><div class="stat"><b>${esc(q.done.imla_en)}</b><span>Butir Digital Dictation</span></div><div class="stat"><b>${esc(q.done.units)}</b><span>Teks simakan</span></div></div>
        <p class="muted mt8" style="font-size:14px">${jobs.length ? `Belum dibuat: <b>${jobs.length}</b> berkas kerja (± ${num(need)} karakter)${left != null ? ` · sisa kuota ${num(left)} karakter${left < need ? ' — <b>tidak cukup</b>, sebagian akan gagal' : ''}` : ''}.` : 'Semua butir dan teks simakan sudah bersuara ✓'}</p>
        ${jobs.length ? `<div class="row"><button class="btn" id="ttsAll" ${stat.key_ok ? '' : 'disabled'}>🔊 Buat semua yang belum</button><button class="btn ghost hidden" id="ttsHalt">■ Berhenti</button></div>
        <div class="prog hidden mt8" id="ttsProg"><i></i></div><small class="muted" id="ttsNow"></small><div class="col mt8" id="ttsLog" style="font-size:13px;max-height:220px;overflow:auto"></div>` : ''}
        <p class="muted" style="font-size:13px">Teks yang diubah di editor otomatis kehilangan suaranya dan masuk antrean lagi. Rekaman ustadz tidak pernah ditimpa.</p></div></div>
    <div class="col"><div class="card"><h3>🎙️ Pembagian suara (laki-laki)</h3>
      <label class="f">Model<select class="inp" id="tv_model">${['eleven_v4', 'eleven_v3', 'eleven_multilingual_v2', 'eleven_flash_v2_5'].map((m) => `<option ${((V.model || 'eleven_multilingual_v2') === m) ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
      <div class="grid g2 mt8"><label class="f">Audio tag dikte (Imla' & Dictation)<input class="inp" id="tv_tagd" value="${esc(V.tag_dictation || '')}" placeholder="[slow and stable, clear dictation]"></label><label class="f">Audio tag simakan Arab (Istima' · TOAFL)<input class="inp" id="tv_tagl" value="${esc(V.tag_listening || '')}" placeholder="[slow and stable]"></label></div>
      <label class="f mt8">Audio tag simakan Inggris (Listening · TOEFL)<input class="inp" id="tv_tagle" value="${esc(V.tag_listening_en || '')}" placeholder="[natural conversation, clear American English]"></label>
      <small class="muted">Audio tag hanya dibaca model eleven_v4 dan eleven_v3.</small>
      <div class="grid g2 mt8"><label class="f">Pembaca Imla' & narasi Arab<input class="inp" id="tv_ar" value="${esc(V.ar || '')}"></label><label class="f">Pembaca Digital Dictation (Inggris)<input class="inp" id="tv_en" value="${esc(V.en || '')}"></label></div>
      <small class="muted">${nm(V.ar)} · ${nm(V.en)}</small>
      <label class="f mt8">Kecepatan bacaan dikte (0,7–1,2)<input class="inp" type="number" step="0.05" min="0.7" max="1.2" id="tv_speed" value="${V.imla_speed ?? 0.9}"></label>
      <label class="f mt8">Tokoh percakapan → suara (satu per baris, format: nama = voice_id)<textarea class="inp" id="tv_spk" dir="auto" style="min-height:120px;font-family:monospace">${esc(Object.entries(V.speakers || {}).map(([k, v]) => `${k} = ${v}`).join('\n'))}</textarea></label>
      <label class="f mt8">Suara tokoh percakapan (satu voice_id per baris, dipakai bergiliran)<textarea class="inp" id="tv_cast" style="min-height:80px;font-family:monospace">${esc((V.cast || []).join('\n'))}</textarea></label>
      <label class="f mt8">Suara tokoh percakapan Inggris (Listening · TOEFL; kosong = pakai daftar di atas)<textarea class="inp" id="tv_caste" style="min-height:64px;font-family:monospace">${esc((V.cast_en || []).join('\n'))}</textarea></label>
      <div class="col mt8" style="font-size:13px">${Object.entries(N).map(([id, n]) => `<span><b>${esc(n)}</b> <code>${esc(id)}</code></span>`).join('')}</div>
      <p class="muted" style="font-size:13px">Tokoh percakapan mendapat suara dari daftar di atas secara bergiliran; narasi memakai pembaca Arab/Inggris. Setelah mengganti suara, pakai tombol "Buat ulang" di editor stage.</p>
      ${isAdmin() ? '<button class="btn mt8" id="tvSave">Simpan pembagian suara</button>' : '<small class="muted">Hanya admin yang bisa mengubah pembagian suara.</small>'}</div></div></div>`;
  const sv = $('#tvSave');
  if (sv) sv.onclick = async () => {
    const speakers = {}; $('#tv_spk').value.split('\n').forEach((l) => { const m = l.split('='); if (m.length >= 2 && m[0].trim() && m[1].trim()) speakers[ttsNorm(m[0])] = m[1].trim(); });
    const cast = $('#tv_cast').value.split(/\s+/).map((x) => x.trim()).filter(Boolean);
    const castEn = $('#tv_caste').value.split(/\s+/).map((x) => x.trim()).filter(Boolean);
    const sp = Math.min(1.2, Math.max(0.7, Number($('#tv_speed').value) || 0.9));
    const data = { ...V, model: $('#tv_model').value, ar: $('#tv_ar').value.trim(), en: $('#tv_en').value.trim(), imla_speed: sp, speakers, cast, tag_dictation: $('#tv_tagd').value.trim(), tag_listening: $('#tv_tagl').value.trim(), tag_listening_en: $('#tv_tagle').value.trim(), cast_en: castEn };
    if (!data.ar || !data.en) return toast('Isi voice_id pembaca Arab dan Inggris.', 'bad');
    try { await admRpc('lab_admin_save_settings', { p_data: { tts_voices: data } }); toast('Pembagian suara tersimpan.', 'ok'); } catch (er) { handleErr(er); }
  };
  const all = $('#ttsAll');
  if (all) all.onclick = async () => {
    if (!(await confirmBox(`Buat ${jobs.length} berkas kerja suara (± ${num(need)} karakter kuota ElevenLabs)?`, 'Ya, buat suara'))) return;
    let stop = false; let done = 0; let ok = 0; let fails = 0;
    const halt = $('#ttsHalt'); halt.classList.remove('hidden'); halt.onclick = () => { stop = true; halt.disabled = true; };
    all.disabled = true; $('#ttsProg').classList.remove('hidden');
    const log = (m, bad) => $('#ttsLog').insertAdjacentHTML('afterbegin', `<span class="${bad ? 'bad-t' : 'muted'}">${bad ? '✗' : '✓'} ${esc(m)}</span>`);
    let k = 0;
    const worker = async () => {
      while (!stop && k < jobs.length) {
        const jb = jobs[k++]; $('#ttsNow').textContent = `Sedang: ${jb.label}`;
        try { const r = await edge('lab-tts', { action: jb.action, id: jb.id, token: S.admTok }); ok++; fails = 0; log(`${jb.label} (${r.files} berkas)`); }
        catch (e) { fails++; log(`${jb.label}: ${ttsErr(e.message)}`, true); if (/NO_API_KEY|quota|VOICE_|ELEVENLABS_401|ADMIN/.test(e.message) || fails >= 4) { stop = true; toast(ttsErr(e.message), 'bad'); } }
        done++; $('#ttsProg i').style.width = `${Math.round((done / jobs.length) * 100)}%`;
      }
    };
    await Promise.all([worker(), worker()]);
    $('#ttsNow').textContent = `Selesai: ${ok} berhasil dari ${done} dikerjakan.`; halt.classList.add('hidden');
    toast(`Suara dibuat: ${ok}/${jobs.length}.`, ok ? 'ok' : 'bad');
    setTimeout(() => { if (location.hash === '#/admin/voices') go('/admin/voices'); }, 1500);
  };
});

/* ---------- pengaturan ---------- */
route(/^\/admin\/settings$/, async () => {
  if (!needAdmin()) return; await loadAdm();
  admShell('settings', 'Pengaturan', spinner());
  const st = await admRpc('lab_admin_settings');
  const adms = isAdmin() ? await admRpc('lab_admin_admins') : [];
  const ex = st.exam_questions || {}; const th = st.star_thresholds || [60, 75, 90];
  body().innerHTML = `<div class="grid g2"><form class="card col" id="fset"><h3>Aturan belajar</h3>
      <div class="grid g2"><label class="f">Nama aplikasi<input class="inp" name="app_name" value="${esc(st.app_name || '')}"></label><label class="f">Nama lembaga<input class="inp" name="institution" value="${esc(st.institution || '')}"></label></div>
      <div class="grid g2"><label class="f">KKM / nilai lulus stage<input class="inp" type="number" min="1" max="100" name="pass_score" value="${st.pass_score ?? 75}"></label><label class="f">Waktu ujian level (menit)<input class="inp" type="number" name="exam_min" value="${Math.round((st.exam_time_sec ?? 2400) / 60)}"></label></div>
      <div class="f"><span>Jumlah soal ujian per level</span><div class="grid g6">${LEVELS.map((l) => `<label class="f"><small>${LV6[l].name}</small><input class="inp" type="number" min="5" max="60" name="ex${l}" value="${ex[l] ?? 20}"></label>`).join('')}</div></div>
      <div class="grid g2"><label class="f">Imla': jatah putar per butir (0 = tanpa batas)<input class="inp" type="number" min="0" max="20" name="imla_plays" value="${st.imla_plays ?? 3}"></label><label class="f">Imla': kecepatan suara normal<select class="inp" name="imla_rate">${[0.7, 0.75, 0.8, 0.85, 0.9, 1].map((v) => `<option value="${v}" ${Number(st.imla_rate ?? 0.85) === v ? 'selected' : ''}>${v}×</option>`).join('')}</select></label></div>
      <div class="grid g2"><label class="f">Kesempatan lihat arti soal per materi<input class="inp" type="number" min="0" max="20" name="translate_quota" value="${st.translate_quota ?? 4}"></label><label class="f">Pendaftaran akun umum<select class="inp" name="allow_register"><option value="true" ${st.allow_register !== false ? 'selected' : ''}>Dibuka</option><option value="false" ${st.allow_register === false ? 'selected' : ''}>Ditutup</option></select></label></div>
      <div class="grid g3"><label class="f">Nilai ★<input class="inp" type="number" name="s1" value="${th[0]}"></label><label class="f">Nilai ★★<input class="inp" type="number" name="s2" value="${th[1]}"></label><label class="f">Nilai ★★★<input class="inp" type="number" name="s3" value="${th[2]}"></label></div>
      <h3 class="mt16">Gerbang soal & keyboard</h3>
      <div class="grid g2"><label class="f">Soal terbuka setelah menyimak (detik)<input class="inp" type="number" min="0" max="600" name="gate_sec" value="${st.gate_sec ?? 45}"><small class="muted" style="font-weight:500">Bawaan 45 detik. Isi 0 bila santri harus menyimak sampai selesai. Tombol “Langsung ke soal” muncul setelah waktu ini.</small></label>
        <label class="f">Keyboard layar Arab<select class="inp" name="osk_click"><option value="true" ${st.osk_click !== false ? 'selected' : ''}>Bisa diklik santri</option><option value="false" ${st.osk_click === false ? 'selected' : ''}>Hanya panduan (terlihat, tidak bisa diklik)</option></select><small class="muted" style="font-weight:500">Bila dikunci, santri tetap melihat letak huruf dan tip huruf sulit, tetapi harus mengetik dengan keyboard komputer.</small></label></div>
      <h3 class="mt16">Mode ujian terkunci</h3>
      <div class="grid g2"><label class="f">Batas keluar layar saat Simulasi & Ujian Patokan<input class="inp" type="number" min="0" max="20" name="lock_max" value="${st.lock_max ?? 3}"><small class="muted" style="font-weight:500">Bawaan 3. Setelah santri keluar dari layar ujian sebanyak ini (pindah aplikasi, tab, atau keluar layar penuh), jawaban dikumpulkan otomatis. Isi 0 bila hanya dicatat.</small></label>
        <div class="f"><span>Kunci penuh komputer lab</span><small class="muted" style="font-weight:500">Di Chrome/Edge komputer, layar penuh ujian menangkap Alt+Tab dan tombol Windows. Untuk mengunci total (tanpa Ctrl+Alt+Del), buka aplikasi lewat pintasan Chrome mode kiosk: <code>chrome.exe --kiosk https://lab-istima-santrig3.netlify.app</code>.</small></div></div>
      <div class="grid g2"><label class="f">Waktu simulasi TOAFL/TOEFL (menit)<input class="inp" type="number" min="5" max="180" name="sim_min" value="${Math.round((st.sim_time_sec ?? 1800) / 60)}"></label><label class="f">Foto profil peserta<select class="inp" name="profile_photo"><option value="true" ${st.profile_photo !== false ? 'selected' : ''}>Boleh unggah foto (langsung tampil, admin bisa menghapus)</option><option value="false" ${st.profile_photo === false ? 'selected' : ''}>Nonaktif — hanya avatar bawaan</option></select></label></div>
      ${isAdmin() ? '<div class="row end"><button class="btn">Simpan pengaturan</button></div>' : '<small class="muted">Hanya Admin yang bisa mengubah pengaturan.</small>'}</form>
    <div class="card"><div class="card-h"><h3>Akun admin & guru</h3>${isAdmin() ? '<button class="btn sm" id="addA">+ Akun</button>' : ''}</div>
      ${isAdmin() ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nama</th><th>Pengguna</th><th>Peran</th><th>Terakhir masuk</th><th></th></tr></thead><tbody>${adms.map((a) => `<tr><td>${esc(a.full_name)}${a.active ? '' : ' <span class="chip gray">Nonaktif</span>'}</td><td>${esc(a.username)}</td><td>${a.role === 'admin' ? 'Admin' : 'Guru'}</td><td>${a.last_login ? fmtDT(a.last_login) : '–'}</td><td style="white-space:nowrap"><button class="btn ghost sm" data-ea="${a.id}">Ubah</button>${a.id !== S.adm.id ? ` <button class="btn danger sm" data-da="${a.id}">Hapus</button>` : ''}</td></tr>`).join('')}</tbody></table></div><p class="muted mt16" style="font-size:13px"><b>Admin</b> mengelola semua data. <b>Guru</b> bisa melihat data, mengelola jadwal dan materi, mengambil nilai, dan membuat laporan.</p>` : '<p class="muted">Kamu masuk sebagai Guru.</p>'}</div></div>`;
  const fs = $('#fset');
  if (isAdmin()) fs.onsubmit = async (e) => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(fs));
    const data = { app_name: f.app_name, institution: f.institution, pass_score: Number(f.pass_score), exam_questions: Object.fromEntries(LEVELS.map((l) => [l, Number(f['ex' + l] || 20)])), exam_time_sec: Number(f.exam_min) * 60, imla_plays: Number(f.imla_plays), imla_rate: Number(f.imla_rate), star_thresholds: [Number(f.s1), Number(f.s2), Number(f.s3)], translate_quota: Number(f.translate_quota), allow_register: f.allow_register === 'true',
      gate_sec: Math.max(0, Math.min(600, Number(f.gate_sec) || 0)), osk_click: f.osk_click === 'true', profile_photo: f.profile_photo !== 'false', sim_time_sec: Math.max(5, Math.min(180, Number(f.sim_min) || 30)) * 60, lock_max: Math.max(0, Math.min(20, Math.round(Number(f.lock_max ?? 3)) || 0)) };
    try { await admRpc('lab_admin_save_settings', { p_data: data }); S.info = await rpc('lab_public_info'); toast('Pengaturan tersimpan.', 'ok'); } catch (er) { handleErr(er); }
  };
  const openA = (a = {}) => modal({ title: a.id ? 'Ubah akun' : 'Akun baru', body: `<form id="af" class="col"><label class="f">Nama lengkap<input class="inp" name="full_name" value="${esc(a.full_name || '')}" required></label><label class="f">Nama pengguna<input class="inp" name="username" value="${esc(a.username || '')}" required></label><label class="f">Peran<select class="inp" name="role"><option value="guru" ${a.role === 'guru' ? 'selected' : ''}>Guru</option><option value="admin" ${a.role === 'admin' ? 'selected' : ''}>Admin</option></select></label><label class="f">${a.id ? 'Kata sandi baru (kosongkan jika tidak diubah)' : 'Kata sandi (min. 8 karakter)'}<input class="inp" type="password" name="password" ${a.id ? '' : 'required minlength="8"'} autocomplete="new-password"></label><label class="check"><input type="checkbox" name="active" ${a.active !== false ? 'checked' : ''}> Akun aktif</label><div class="row end"><button class="btn">Simpan</button></div></form>`, onMount: (m) => {
    $('#af', m.el).onsubmit = async (e) => { e.preventDefault(); const f = new FormData(e.target); const d = { full_name: f.get('full_name'), username: f.get('username'), role: f.get('role'), password: f.get('password') || null, active: f.get('active') === 'on' }; if (a.id) d.id = a.id; try { await admRpc('lab_admin_save_admin', { p_data: d }); toast('Akun tersimpan.', 'ok'); m.close(); render(); } catch (er) { handleErr(er); } };
  } });
  const addA = $('#addA'); if (addA) addA.onclick = () => openA();
  $$('[data-ea]').forEach((b) => { b.onclick = () => openA(adms.find((a) => a.id === b.dataset.ea)); });
  $$('[data-da]').forEach((b) => { b.onclick = async () => { if (await confirmBox('Hapus akun ini?', 'Hapus', true)) { await admRpc('lab_admin_delete_admin', { p_id: b.dataset.da }); render(); } }; });
});

/* =====================================================================
   v3: TAMBAH SANTRI SATUAN · REKAP ROMBEL · PETA SKILL · SERTIFIKAT
   ===================================================================== */
let ROMBEL_CACHE = null;
async function getRombels(force) { if (!ROMBEL_CACHE || force) ROMBEL_CACHE = await admRpc('lab_admin_rombels'); return ROMBEL_CACHE; }
const rombelName = (r) => (r.rombel ? r.rombel : `Kelas ${r.kelas} (tanpa rombel)`);
const rombelHref = (kelas, rombel) => `#/admin/rombel/${kelas}/${encodeURIComponent(rombel || '-')}`;

// formulir khusus satu santri: cek stambuk langsung, saran rombel, nomor absen, gelombang, dan "simpan & tambah lagi"
async function openSantriAdd(preset = {}, onDone) {
  const [rbs, waves] = await Promise.all([getRombels().catch(() => []), getWaves().catch(() => [])]);
  const rbOpts = (k) => [...new Set(rbs.filter((r) => !k || r.kelas === Number(k)).map((r) => r.rombel).filter(Boolean))].map((x) => `<option value="${esc(x)}">`).join('');
  modal({ title: 'Tambah santri', wide: true, body: `<form id="sa" class="col" autocomplete="off">
      <div class="grid g2"><label class="f">Stambuk panjang <small class="muted">(boleh dikosongkan)</small><input class="inp" name="stambuk2" placeholder="contoh: 1.48.91001"></label><label class="f">Stambuk pendek<input class="inp" name="stambuk" placeholder="otomatis dari stambuk panjang"></label></div>
      <div id="saChk" class="chkline"></div>
      <label class="f">Nama lengkap<input class="inp" name="full_name" required></label>
      <div class="grid g4"><label class="f">Kelas<select class="inp" name="kelas" required><option value="">–</option>${[1, 2, 3, 4, 5, 6].map((k) => `<option value="${k}" ${Number(preset.kelas) === k ? 'selected' : ''}>Kelas ${k}</option>`).join('')}</select></label>
        <label class="f">Rombel<input class="inp" name="rombel" list="rbList" value="${esc(preset.rombel || '')}" placeholder="mis. 1B"><datalist id="rbList">${rbOpts(preset.kelas)}</datalist></label>
        <label class="f">No. absen<input class="inp" name="absen" type="number" min="1" max="99"></label>
        <label class="f">Jenis kelamin<select class="inp" name="gender"><option value="">–</option><option value="L">Laki-laki</option><option value="P">Perempuan</option></select></label></div>
      <div class="grid g3"><label class="f">Asal daerah<input class="inp" name="origin" placeholder="mis. Kediri"></label><label class="f">Kamar / asrama<input class="inp" name="room"></label>
        <label class="f">Masukkan ke gelombang<select class="inp" name="wave"><option value="">– tidak –</option>${waves.map((w) => `<option value="${w.id}">${esc(w.name)}</option>`).join('')}</select></label></div>
      <details class="card soft" style="padding:10px 14px"><summary><b>Buka level awal</b> <small class="muted">untuk santri pindahan / sudah mahir</small></summary><div class="grid g2 mt8"><label class="f">Bahasa Arab<select class="inp" name="lv_ar">${[0, 1, 2, 3, 4, 5, 6].map((l) => `<option value="${l}">${l ? `Buka penuh s.d. ${LV6[l].name}` : 'Ikuti aturan stage'}</option>`).join('')}</select></label><label class="f">Bahasa Inggris<select class="inp" name="lv_en">${[0, 1, 2, 3, 4, 5, 6].map((l) => `<option value="${l}">${l ? `Buka penuh s.d. ${LV6[l].name}` : 'Ikuti aturan stage'}</option>`).join('')}</select></label></div></details>
      <div class="row between"><small class="muted" id="saCount"></small><div class="row"><button type="button" class="btn ghost" id="saMore">Simpan & tambah lagi</button><button class="btn">Simpan</button></div></div></form>`,
  onMount: (m) => {
    const f = $('#sa', m.el); let added = 0; let dup = null;
    const s2 = f.stambuk2; const s1 = f.stambuk; const chk = $('#saChk', m.el);
    const check = async () => {
      const v = s2.value.trim() || s1.value.trim(); dup = null; chk.innerHTML = '';
      const mm = s2.value.trim().match(/^\d+\.\d+\.(\d+)$/); if (mm) s1.value = mm[1];
      if (!v) return;
      try { const r = await admRpc('lab_admin_check_stambuk', { p_stambuk: v });
        if (r.found) { dup = r; chk.innerHTML = `<span class="chip bad" style="white-space:normal">⚠️ Stambuk ${esc(r.stambuk)} sudah dipakai: <b>${esc(r.full_name)}</b> (${esc(r.rombel || 'Kelas ' + r.kelas)}). <a href="#/admin/student/${r.id}">Buka datanya →</a></span>`; }
        else chk.innerHTML = `<span class="chip ok">✓ Stambuk ${esc(r.stambuk)} belum dipakai</span>`;
      } catch (e) { /* abaikan */ }
    };
    s2.addEventListener('blur', check); s1.addEventListener('blur', check);
    f.kelas.onchange = () => { $('#rbList', m.el).innerHTML = rbOpts(f.kelas.value); };
    const save = async (again) => {
      if (!f.reportValidity()) return;
      if (!f.stambuk.value.trim() && !f.stambuk2.value.trim()) return toast('Isi stambuk pendek atau panjang.', 'bad');
      if (dup) return toast('Stambuk sudah dipakai santri lain.', 'bad');
      const d = Object.fromEntries(new FormData(f));
      const data = { kind: 'santri', stambuk: d.stambuk.trim(), stambuk2: d.stambuk2.trim(), full_name: d.full_name.trim(), kelas: Number(d.kelas), rombel: d.rombel.trim(), absen: d.absen, gender: d.gender, origin: d.origin.trim(), room: d.room.trim(), active: true };
      try {
        const r = await admRpc('lab_admin_save_student', { p_data: data });
        if (d.wave) await admRpc('lab_admin_wave_add', { p_wave: Number(d.wave), p_student_ids: [r.id], p_kelas: null });
        if (Number(d.lv_ar)) await admRpc('lab_admin_set_level', { p_id: r.id, p_lang: 'ar', p_level: Number(d.lv_ar) });
        if (Number(d.lv_en)) await admRpc('lab_admin_set_level', { p_id: r.id, p_lang: 'en', p_level: Number(d.lv_en) });
        added++; ROMBEL_CACHE = null; toast(`${data.full_name} ditambahkan.`, 'ok');
        if (again) { onDone && onDone(r.id); ['stambuk', 'stambuk2', 'full_name', 'origin', 'room'].forEach((k) => { f[k].value = ''; }); if (f.absen.value) f.absen.value = Number(f.absen.value) + 1; chk.innerHTML = ''; dup = null; $('#saCount', m.el).textContent = `${added} santri ditambahkan di sesi ini`; f.stambuk2.focus(); }
        else { m.close(); onDone && onDone(r.id); }
      } catch (er) { toast(errMsg(er), 'bad'); }
    };
    f.onsubmit = (e) => { e.preventDefault(); save(false); };
    $('#saMore', m.el).onclick = () => save(true);
    f.stambuk2.focus();
  } });
}

// sel jalur di tabel rombel: titik 6 level + capaian
function progCell(pr) {
  if (!pr) return '–';
  const lv = pr.levels || []; const comp = lv.filter((l) => l.complete).reduce((m, l) => Math.max(m, Number(l.level)), 0);
  return `<div class="pcell"><span class="lvdots sm">${lv.map((l) => `<i class="${l.complete ? 'd' : l.open ? 'o' : ''}" title="${esc(LV6[l.level].name)} · ${l.passed}/${l.n}"></i>`).join('')}</span><small>${comp ? `<b>${esc(LV6[comp].name.replace("Mubtadi'", 'Mbt').replace('Mutawassith', 'Mtw').replace('Mutaqaddim', 'Mtq'))}</b> · ` : ''}${num(pr.passed)}/${num(pr.total)}</small></div>`;
}
const compLevel = (pr) => (pr?.levels || []).filter((l) => l.complete).reduce((m, l) => Math.max(m, Number(l.level)), 0);

route(/^\/admin\/rombel$/, async () => {
  if (!needAdmin()) return; await loadAdm();
  admShell('rombel', 'Rekap rombel', spinner(), isAdmin() ? '<button class="btn sm" id="addS1">+ Tambah santri</button>' : '');
  const rows = await getRombels(true);
  const byK = {}; rows.forEach((r) => { (byK[r.kelas] = byK[r.kelas] || []).push(r); });
  const lvBar = (r, key, lab) => { const v = Number(r.lv_avg?.[key] || 0); return `<div class="mini"><span>${lab}</span><div class="bar"><i style="width:${(v / 6) * 100}%"></i></div><b>${v ? num(v, 1) : '–'}</b></div>`; };
  body().innerHTML = `<p class="muted">Ringkasan tiap rombel: keaktifan, nilai, stage lulus, rata-rata level tertinggi yang punya stage lulus per jalur, dan lencana. Klik rombel untuk rincian per santri.</p>
    <div class="grid g4 mb16"><div class="kpi"><div class="lbl">Rombel</div><div class="val">${rows.length}</div></div><div class="kpi"><div class="lbl">Santri aktif</div><div class="val">${num(rows.reduce((s, r) => s + Number(r.n), 0))}</div><div class="sub">${num(rows.reduce((s, r) => s + Number(r.activated), 0))} sudah aktivasi</div></div><div class="kpi"><div class="lbl">Berlatih 7 hari</div><div class="val">${num(rows.reduce((s, r) => s + Number(r.active_7d), 0))}</div></div><div class="kpi"><div class="lbl">Total pengerjaan</div><div class="val">${num(rows.reduce((s, r) => s + Number(r.attempts || 0), 0))}</div></div></div>
    ${Object.entries(byK).map(([k, list]) => `<h3 class="mt24">Kelas ${k}</h3><div class="grid g4">${list.map((r) => `<a class="card rcard" href="${rombelHref(r.kelas, r.rombel)}"><div class="row between"><h3 class="mb0">${esc(r.rombel || 'Tanpa rombel')}</h3><span class="chip ${Number(r.active_7d) ? 'ok' : 'gray'}">${num(r.active_7d)} aktif</span></div>
      <div class="row mt8" style="gap:18px"><div class="stat"><b>${num(r.n)}</b><span>santri</span></div><div class="stat"><b>${num(r.avg, 1)}</b><span>rata-rata</span></div><div class="stat"><b>${num(r.units_passed)}</b><span>stage lulus</span></div></div>
      <div class="mt8"><small class="muted" style="font-size:11px">Rata-rata level capaian (1–6)</small>${lvBar(r, 'istima_ar', "Istima'")}${lvBar(r, 'istima_en', 'Listening')}${lvBar(r, 'imla_ar', "Imla'")}${lvBar(r, 'imla_en', 'Dictation')}</div>
      <div class="row between mt8"><small class="muted">${num(r.attempts)} latihan · ${num(r.activated)}/${num(r.n)} aktivasi</small><small>🏅 ${num(r.badges)}</small></div></a>`).join('')}</div>`).join('') || '<div class="card empty">Belum ada data santri.</div>'}`;
  const a = $('#addS1'); if (a) a.onclick = () => openSantriAdd({}, () => render());
});

route(/^\/admin\/rombel\/(\d)\/(.+)$/, async (kelas, rb) => {
  if (!needAdmin()) return; await loadAdm();
  const rombel = rb === '-' ? null : decodeURIComponent(rb);
  const nm = rombel || `Kelas ${kelas} (tanpa rombel)`;
  admShell('rombel', `Rombel ${nm}`, spinner(), `${isAdmin() ? '<button class="btn ghost sm" id="addS1">+ Tambah santri</button>' : ''}<button class="btn ghost sm" id="certR">🎓 Sertifikat rombel</button><button class="btn ghost sm" id="csvR">⬇️ CSV</button><button class="btn sm" data-print="1">🖨️ Cetak</button>`);
  const d = await admRpc('lab_admin_rombel', { p_kelas: Number(kelas), p_rombel: rombel });
  const st = d.students || [];
  const tk = [['ar', "Istima' Arab"], ['en', 'Listening'], ['imla', "Imla'"], ['imla_en', 'Dictation']];
  const tot = (f) => st.reduce((s, x) => s + (Number(f(x)) || 0), 0);
  const avgOf = st.filter((x) => x.avg != null && Number(x.attempts) > 0); const nAtt = avgOf.reduce((s, x) => s + Number(x.attempts), 0); const avg = nAtt ? avgOf.reduce((s, x) => s + Number(x.avg) * Number(x.attempts), 0) / nAtt : null;
  const dist = (key) => { const c = [0, 0, 0, 0, 0, 0, 0]; st.forEach((x) => { c[compLevel(x.prog?.[key])]++; }); return c; };
  const distBar = (key) => { const c = dist(key); const n = Math.max(1, st.length); return `<div class="dist">${c.map((v, i) => (v ? `<i class="l${i}" style="flex:${v}" title="${i ? LV6[i].name : 'Belum tuntas level apa pun'}: ${v} santri">${v}</i>` : '')).join('')}</div><small class="muted">${c.slice(1).map((v, i) => (v ? `${LV6[i + 1].name.replace("Mubtadi'", 'Mbt').replace('Mutawassith', 'Mtw').replace('Mutaqaddim', 'Mtq')}: ${v}` : '')).filter(Boolean).join(' · ') || 'Belum ada level tuntas'} · ${num(c[0] * 100 / n)}% belum tuntas</small>`; };
  let sortK = 'absen'; let dir = 1;
  const drawTbl = () => {
    const val = { absen: (x) => x.absen ?? 999, name: (x) => x.full_name, avg: (x) => Number(x.avg ?? -1), attempts: (x) => Number(x.attempts), xp: (x) => Number(x.xp), delta: (x) => (x.first_score != null ? Number(x.last_score) - Number(x.first_score) : -999), badges: (x) => (x.badges || []).length, last: (x) => x.last_active || '' }[sortK];
    const list = st.slice().sort((a, b) => { const p = val(a); const q = val(b); return (p > q ? 1 : p < q ? -1 : 0) * dir; });
    const th = (k, t, c = '') => `<th class="${c} sortable ${sortK === k ? (dir > 0 ? 'asc' : 'desc') : ''}" data-sk="${k}">${t}</th>`;
    $('#rtbl').innerHTML = `<div class="tbl-wrap"><table class="tbl rtable"><thead><tr>${th('absen', 'No')}${th('name', 'Nama')}${tk.map(([, n]) => `<th>${n}</th>`).join('')}${th('attempts', 'Latihan', 'num')}${th('avg', 'Nilai', 'num')}${th('delta', 'Perkembangan')}${th('xp', 'XP · lencana')}<th class="no-print"></th></tr></thead><tbody>
      ${list.map((x) => { const dl = x.first_score != null ? Number(x.last_score) - Number(x.first_score) : null; const bs = (x.badges || []).map(badgeOf).sort((a, b) => 'lerc'.indexOf(a.r) - 'lerc'.indexOf(b.r));
        return `<tr><td>${x.absen ?? '–'}</td><td><a href="#/admin/student/${x.id}"><b>${esc(x.full_name)}</b></a><br><small class="muted">${esc(x.stambuk)}${x.last_active ? ` · aktif ${fmtD(x.last_active)}` : ''}</small>${x.activated_at ? '' : '<br><span class="chip warn">belum aktivasi</span>'}</td>
        ${tk.map(([k]) => `<td>${progCell(x.prog?.[k])}</td>`).join('')}
        <td class="num">${num(x.attempts)}<br><small class="muted">${num(x.minutes)} mnt</small></td><td class="num"><b>${num(x.avg, 1)}</b><br><small class="muted">maks ${num(x.best)}</small></td>
        <td><div class="row" style="gap:6px;flex-wrap:nowrap">${sparkSVG((x.trend || []).map((t) => t.s), 64, 24)}${dl == null ? '' : `<span class="chip ${dl > 0 ? 'ok' : dl < 0 ? 'bad' : 'gray'}" title="nilai pertama ${num(x.first_score)} → terakhir ${num(x.last_score)}">${dl > 0 ? '+' : ''}${num(dl)}</span>`}</div></td>
        <td><b>${num(x.xp)}</b> <small class="muted">XP</small><div class="mrow">${bs.slice(0, 3).map((b) => `<span title="${esc(b.name)}">${medalSVG(b, true, 24)}</span>`).join('')}${bs.length > 3 ? `<small>+${bs.length - 3}</small>` : ''}</div>${x.toafl || x.toefl ? `<small class="muted">${[x.toafl ? `TOAFL ${num(x.toafl)}` : '', x.toefl ? `TOEFL ${num(x.toefl)}` : ''].filter(Boolean).join(' · ')}</small>` : ''}</td>
        <td class="no-print" style="white-space:nowrap"><button class="btn ghost sm" data-map="${x.id}" title="Peta skill">🗺️</button> <button class="btn ghost sm" data-cs="${x.id}" title="Sertifikat">🎓${x.certs ? ' ' + x.certs : ''}</button></td></tr>`; }).join('') || '<tr><td colspan="11" class="empty">Belum ada santri di rombel ini.</td></tr>'}</tbody></table></div>`;
    $$('[data-sk]').forEach((h) => { h.onclick = () => { if (sortK === h.dataset.sk) dir = -dir; else { sortK = h.dataset.sk; dir = ['avg', 'attempts', 'xp', 'delta', 'badges', 'last'].includes(sortK) ? -1 : 1; } drawTbl(); }; });
    $$('[data-map]').forEach((b) => { b.onclick = () => openSkillMapModal(b.dataset.map); });
    $$('[data-cs]').forEach((b) => { b.onclick = () => openCertsFor([b.dataset.cs], st.find((y) => y.id === b.dataset.cs)?.full_name); });
  };
  const wk = d.weekly || [];
  body().innerHTML = `<div class="crumb"><a href="#/admin/rombel">Rekap rombel</a> › ${esc(nm)}</div>
    <div class="print-only"><h2>Rekap rombel ${esc(nm)} · ${esc(S.info?.app_name || '')}</h2><small>${fmtDT(new Date())}</small></div>
    <div class="grid g4"><div class="kpi"><div class="lbl">Santri</div><div class="val">${num(st.length)}</div><div class="sub">${num(st.filter((x) => x.activated_at).length)} aktivasi · ${num(st.filter((x) => x.last_active && (Date.now() - new Date(x.last_active)) < 8 * 864e5).length)} aktif 7 hari</div></div>
      <div class="kpi"><div class="lbl">Latihan</div><div class="val">${num(tot((x) => x.attempts))}</div><div class="sub">${num(tot((x) => x.minutes))} menit belajar</div></div>
      <div class="kpi"><div class="lbl">Rata-rata nilai</div><div class="val">${num(avg, 1)}</div><div class="sub">perkembangan rata-rata ${(() => { const v = st.filter((x) => x.first_score != null && Number(x.attempts) >= 2); return v.length ? (v.reduce((s, x) => s + Number(x.last_score) - Number(x.first_score), 0) / v.length).toFixed(1).replace('.', ',') : '–'; })()} poin</div></div>
      <div class="kpi"><div class="lbl">Lencana & sertifikat</div><div class="val">${num(tot((x) => (x.badges || []).length))}</div><div class="sub">${num(tot((x) => x.certs))} sertifikat level</div></div></div>
    <div class="grid g2 mt16"><div class="card"><div class="card-h"><h3>Aktivitas 10 pekan</h3><small>jumlah latihan · rata-rata nilai</small></div>${barChart(wk, { label: (r) => { const t = new Date(r.wk); return `${t.getDate()}/${t.getMonth() + 1}`; }, value: (r) => r.n, height: 130 })}<div class="row mt8" style="gap:10px;flex-wrap:wrap">${wk.filter((r) => r.n).slice(-4).map((r) => `<span class="chip gray">${new Date(r.wk).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}: ${r.active} santri · rata ${num(r.avg, 1)}</span>`).join('')}</div></div>
      <div class="card"><div class="card-h"><h3>Sebaran level tuntas</h3><small>level tertinggi yang semua stagenya lulus</small></div>${tk.map(([k, n]) => `<div class="mt8"><b style="font-size:13px">${n}</b>${distBar(k)}</div>`).join('')}</div></div>
    <div class="grid g2 mt16"><div class="card"><h3>Kemampuan rombel per kategori</h3>${(d.skills || []).map((x) => `<div class="skillbar"><span>${esc(SKILL[x.skill] || x.skill)}</span><div class="bar"><i style="width:${x.pct}%"></i></div><b>${num(x.pct)}%</b></div>`).join('') || '<div class="empty">Belum ada data</div>'}</div>
      <div class="card"><h3>Peringkat & perhatian</h3>${(() => { const act = st.filter((x) => Number(x.attempts) > 0); const top = act.slice().sort((a, b) => Number(b.xp) - Number(a.xp)).slice(0, 3); const up = act.filter((x) => x.first_score != null).sort((a, b) => (Number(b.last_score) - Number(b.first_score)) - (Number(a.last_score) - Number(a.first_score))).slice(0, 3); const low = act.filter((x) => Number(x.avg) < 60).slice(0, 4); const idle = st.filter((x) => !Number(x.attempts));
        return `<small class="muted">XP tertinggi</small>${top.map((x, i) => `<div class="row between" style="padding:4px 0"><span>${['🥇', '🥈', '🥉'][i]} ${esc(x.full_name)}</span><b>${num(x.xp)} XP</b></div>`).join('') || '<div class="muted">–</div>'}
          <small class="muted mt8" style="display:block">Paling berkembang</small>${up.map((x) => `<div class="row between" style="padding:4px 0"><span>📈 ${esc(x.full_name)}</span><span class="chip ok">+${num(Number(x.last_score) - Number(x.first_score))}</span></div>`).join('') || '<div class="muted">–</div>'}
          <small class="muted mt8" style="display:block">Perlu pendampingan (rata-rata &lt; 60)</small>${low.map((x) => `<div class="row between" style="padding:4px 0"><span>🧭 ${esc(x.full_name)}</span><span class="chip bad">${num(x.avg, 1)}</span></div>`).join('') || '<div class="muted">Tidak ada</div>'}
          <small class="muted mt8" style="display:block">Belum pernah berlatih: ${idle.length}</small>${idle.length ? `<div style="font-size:13px">${idle.slice(0, 12).map((x) => esc(x.full_name)).join(', ')}${idle.length > 12 ? ', …' : ''}</div>` : ''}`; })()}</div></div>
    <div class="card mt16"><div class="card-h"><h3>Santri rombel ${esc(nm)}</h3><small>klik judul kolom untuk mengurutkan · titik = level (biru tua tuntas, biru muda terbuka)</small></div><div id="rtbl"></div></div>
    <details class="card mt16 udet"><summary><h3 class="mb0" style="display:inline">Stage yang sudah dikerjakan rombel</h3> <small class="muted">${(d.units || []).length} stage · klik untuk membuka</small></summary><div class="tbl-wrap mt8"><table class="tbl"><thead><tr><th>Jalur</th><th>Level</th><th>Stage</th><th>Materi</th><th class="num">Santri</th><th class="num">Lulus</th><th class="num">Pengerjaan</th><th class="num">Rata-rata</th></tr></thead><tbody>${(d.units || []).slice().sort((a, b) => ['istima|ar', 'istima|en', 'imla|ar', 'imla|en', 'prep|ar', 'prep|en'].indexOf(`${a.track}|${a.lang}`) - ['istima|ar', 'istima|en', 'imla|ar', 'imla|en', 'prep|ar', 'prep|en'].indexOf(`${b.track}|${b.lang}`) || a.level - b.level || a.seq - b.seq).map((u) => `<tr><td>${esc(trackOf(u))}</td><td>${u.track === 'prep' ? `Jenjang ${u.level}` : lvChip(u.lang, u.level)}</td><td>${u.seq}</td><td class="${u.lang === 'ar' ? 'ar-inline' : ''}">${esc(u.title)}</td><td class="num">${u.students}</td><td class="num">${u.passed}</td><td class="num">${u.attempts}</td><td class="num"><b>${num(u.avg, 1)}</b></td></tr>`).join('') || '<tr><td colspan="8" class="empty">Belum ada.</td></tr>'}</tbody></table></div></details>`;
  drawTbl();
  const a = $('#addS1'); if (a) a.onclick = () => openSantriAdd({ kelas: Number(kelas), rombel }, () => render());
  $('#certR').onclick = () => openCertsFor(st.map((x) => x.id), `Rombel ${nm}`);
  $('#csvR').onclick = () => download(`rekap-rombel-${(rombel || 'kelas' + kelas).replace(/\s+/g, '')}-${new Date().toISOString().slice(0, 10)}.csv`, toCSV(st, [
    { label: 'no_absen', get: 'absen' }, { label: 'stambuk', get: 'stambuk' }, { label: 'nama', get: 'full_name' },
    ...tk.flatMap(([k, n]) => [{ label: `${n} level tuntas`, get: (x) => { const c = compLevel(x.prog?.[k]); return c ? LV6[c].name : ''; } }, { label: `${n} stage lulus`, get: (x) => x.prog?.[k]?.passed ?? '' }]),
    { label: 'latihan', get: 'attempts' }, { label: 'menit', get: 'minutes' }, { label: 'rata_rata', get: (x) => (x.avg == null ? '' : String(x.avg).replace('.', ',')) }, { label: 'nilai_pertama', get: 'first_score' }, { label: 'nilai_terakhir', get: 'last_score' },
    { label: 'xp', get: 'xp' }, { label: 'lencana', get: (x) => (x.badges || []).length }, { label: 'sertifikat', get: 'certs' }, { label: 'toafl_terbaik', get: 'toafl' }, { label: 'toefl_terbaik', get: 'toefl' }, { label: 'terakhir_aktif', get: 'last_active' }]));
});

// peta skill seorang santri (untuk admin)
async function openSkillMapModal(id) {
  const m = modal({ title: 'Peta skill', wide: true, body: spinner() });
  m.el.classList.add('xwide');
  try {
    const p = deriveProfile(await admRpc('lab_admin_profile', { p_id: id }));
    $('.modal-h h3', m.el).textContent = `Peta skill · ${p.student.full_name}`;
    $('.modal-b', m.el).innerHTML = `${profileHeaderHTML(p)}<div class="card pad0 smcard mt16">${skillMapHTML(p, { admin: true })}</div>${trackCardsHTML(p)}
      <div class="grid g2 mt16"><div class="card"><h3>🕸️ Radar kemampuan</h3>${radarHTML(p.skills)}</div><div class="card"><h3>🌍 Standar internasional</h3>${intlSummaryHTML(p)}</div></div>
      <div class="card mt16"><div class="card-h"><h3>Lencana</h3><small>${(p.badges || []).length} dari ${BADGE_CAT.length}</small></div>${badgeFilterHTML(p)}<div data-bgal class="mt16">${badgeGalleryHTML(p, { compact: true })}</div></div>
      <div class="row end mt16"><a class="btn ghost" href="#/admin/student/${id}">Buka detail santri →</a></div>`;
    bindSkillMap(m.el, p, { admin: true }); bindBadgeGallery(m.el, p);
  } catch (e) { m.close(); handleErr(e); }
}

// sertifikat untuk sekumpulan santri → pilih lalu cetak (depan: sertifikat, belakang: rapor & arah selanjutnya)
async function openCertsFor(ids, label = '') {
  ids = (ids || []).filter(Boolean);
  if (!ids.length) return toast('Tidak ada santri.', 'bad');
  const m = modal({ title: `Sertifikat${label ? ' · ' + label : ''}`, wide: true, body: spinner() });
  try {
    let certs = [];
    for (let i = 0; i < ids.length; i += 60) {
      const part = ids.slice(i, i + 60);
      const [a, b] = await Promise.all([admRpc('lab_admin_certificates', { p_ids: part }), admRpc('lab_admin_test_certs', { p_ids: part }).catch(() => [])]);
      certs = certs.concat(a, b);
    }
    certs.forEach((c) => { c._k = `${c.type === 'test' ? 't' : 'l'}${c.id}`; });
    const trackLab = (c) => (c.type === 'test' ? tcName(c) : trackFull(c.track, c.lang));
    const jalurOf = (c) => (c.type === 'test' ? `test|${c.lang}` : `${c.track}|${c.lang}`);
    $('.modal-b', m.el).innerHTML = certs.length ? `<p class="muted">Sertifikat level terbit untuk setiap level yang semua stagenya sudah lulus; sertifikat skor TOAFL/TOEFL terbit dari Ujian Patokan dan dari simulasi yang mencapai ambang jenjang. Centang yang ingin dicetak. Setiap sertifikat dicetak dua halaman: depan (sertifikat) dan belakang (rapor perkembangan & arah selanjutnya).</p>
      <div class="filters mb8"><label class="f">Jalur<select class="inp" id="cfT"><option value="">Semua</option>${TRACK_KEYS.map((t) => `<option value="${t.track}|${t.lang}">${esc(t.name)}</option>`).join('')}<option value="test|ar">TOAFL (Patokan & simulasi)</option><option value="test|en">TOEFL (Patokan & simulasi)</option></select></label><label class="f">Level<select class="inp" id="cfL"><option value="">Semua</option>${LEVELS.map((l) => `<option value="${l}">${LV6[l].name}</option>`).join('')}</select></label><label class="check" style="align-self:end"><input type="checkbox" id="cfLast"> Hanya level tertinggi tiap jalur</label></div>
      <div class="tbl-wrap" style="max-height:420px"><table class="tbl"><thead><tr><th><input type="checkbox" id="cAll" checked></th><th>Nama</th><th>Kelas</th><th>Jalur</th><th>Level</th><th>CEFR</th><th>Tanggal capaian</th><th>Nomor</th></tr></thead><tbody id="cRows"></tbody></table></div>
      <div class="row between mt16"><small class="muted" id="cCnt"></small><button class="btn" id="cPrint">🖨️ Siapkan cetak</button></div>` : '<div class="empty">Belum ada sertifikat. Sertifikat level muncul setelah semua stage dalam satu level lulus; sertifikat TOAFL/TOEFL muncul dari Ujian Patokan atau simulasi yang mencapai ambang jenjang.</div>';
    if (!certs.length) return;
    const draw = () => {
      const ft = $('#cfT', m.el).value; const fl = $('#cfL', m.el).value; const last = $('#cfLast', m.el).checked;
      let list = certs.filter((c) => (!ft || jalurOf(c) === ft) && (!fl || (c.type !== 'test' && String(c.level) === fl)));
      if (last) { const top = {}; const rest = []; list.forEach((c) => { if (c.type === 'test') { rest.push(c); return; } const k = `${c.student.id}|${c.track}|${c.lang}`; if (!top[k] || top[k].level < c.level) top[k] = c; }); list = Object.values(top).concat(rest); }
      $('#cRows', m.el).innerHTML = list.map((c) => `<tr><td><input type="checkbox" class="cck" value="${c._k}" checked></td><td>${esc(c.student.full_name)}</td><td>${esc(c.student.rombel || c.student.kelas || '')}</td><td>${esc(trackLab(c))}</td><td>${c.type === 'test' ? `<b>${num(c.total)}</b>` : lvChip(c.lang, c.level)}</td><td>${cefrChip(c.type === 'test' ? c.cefr : LV_INTL[c.level].cefr, '')}</td><td>${fmtD(c.type === 'test' ? c.taken_at : c.achieved_at)}</td><td><small>${esc(c.code)}</small></td></tr>`).join('');
      const upd = () => { $('#cCnt', m.el).textContent = `${$$('.cck:checked', m.el).length} dari ${list.length} dipilih`; };
      $$('.cck', m.el).forEach((x) => { x.onchange = upd; }); upd();
    };
    ['#cfT', '#cfL', '#cfLast'].forEach((sel) => { $(sel, m.el).onchange = draw; });
    $('#cAll', m.el).onchange = (e) => { $$('.cck', m.el).forEach((x) => { x.checked = e.target.checked; }); $('#cCnt', m.el).textContent = `${$$('.cck:checked', m.el).length} dipilih`; };
    $('#cPrint', m.el).onclick = () => { const ids2 = new Set($$('.cck:checked', m.el).map((x) => x.value)); const sel = certs.filter((c) => ids2.has(c._k)); if (!sel.length) return toast('Pilih minimal satu sertifikat.', 'bad'); m.close(); printCerts(sel, `Sertifikat${label ? ' · ' + label : ''}`); };
    draw();
  } catch (e) { m.close(); handleErr(e); }
}

route(/^\/admin\/certificates$/, async () => {
  if (!needAdmin()) return; await loadAdm();
  admShell('certificates', 'Sertifikat', spinner());
  const rows = await getRombels(true);
  const st = await admRpc('lab_admin_settings');
  body().innerHTML = `<div class="grid g2"><div class="card"><h3>🎓 Cetak sertifikat per rombel</h3><p class="muted" style="font-size:14px">Sertifikat terbit otomatis bagi santri yang menuntaskan semua stage dalam satu level (Istima' Arab, Listening Inggris, Imla' Roqmi, atau Digital Dictation), serta sertifikat skor TOAFL/TOEFL dari setiap Ujian Patokan dan dari simulasi dengan skor terbaik per jenjang ≥ ${BAND_LIST.map((b) => SIM_CERT_MIN[b]).join(' / ')} (Dasar / Menengah / Lanjut / Mahir). Halaman depan berisi sertifikat dengan nomor verifikasi; halaman belakang berisi rapor perkembangan dan arah belajar selanjutnya.</p>
      <div class="filters"><label class="f" style="min-width:220px">Rombel<select class="inp" id="crb">${rows.map((r, i) => `<option value="${i}">Kelas ${r.kelas} · ${esc(r.rombel || 'tanpa rombel')} (${r.n})</option>`).join('')}</select></label><button class="btn" id="cgo">Tampilkan sertifikat</button></div>
      <h4 class="mt24">Cari satu santri</h4><div class="filters"><label class="f" style="flex:1"><input class="inp" id="cq" placeholder="Nama atau stambuk"></label><button class="btn ghost" id="cq2">Cari</button></div><div id="cqr" class="mt8"></div></div>
    <div class="card"><h3>✍️ Penanda tangan & tempat</h3><p class="muted" style="font-size:14px">Ditampilkan di semua sertifikat. Bisa diubah kapan saja; sertifikat yang dicetak ulang ikut berubah.</p>
      <form id="cset" class="col"><label class="f">Tempat penerbitan<input class="inp" name="cert_place" value="${esc(st.cert_place || '')}" placeholder="mis. Kediri"></label>
      <div class="grid g2"><label class="f">Penanda tangan kanan · jabatan<input class="inp" name="cert_signer1_title" value="${esc(st.cert_signer1_title || '')}"></label><label class="f">Nama<input class="inp" name="cert_signer1_name" value="${esc(st.cert_signer1_name || '')}"></label></div>
      <div class="grid g2"><label class="f">Penanda tangan kiri · jabatan<input class="inp" name="cert_signer2_title" value="${esc(st.cert_signer2_title || '')}"></label><label class="f">Nama<input class="inp" name="cert_signer2_name" value="${esc(st.cert_signer2_name || '')}"></label></div>
      ${isAdmin() ? '<div class="row end"><button class="btn">Simpan</button></div>' : '<small class="muted">Hanya admin yang bisa mengubah.</small>'}</form>
      <p class="muted mt16" style="font-size:13px">Setiap sertifikat punya nomor unik yang bisa dicek siapa pun di halaman verifikasi: <code>${esc(location.origin + location.pathname)}#/verify/NOMOR</code></p></div></div>`;
  $('#cgo').onclick = async () => { const r = rows[Number($('#crb').value)]; if (!r) return; try { const d = await admRpc('lab_admin_rombel', { p_kelas: r.kelas, p_rombel: r.rombel }); openCertsFor((d.students || []).map((x) => x.id), `Rombel ${rombelName(r)}`); } catch (e) { handleErr(e); } };
  const find = async () => { const q = $('#cq').value.trim(); if (!q) return; const list = await admRpc('lab_admin_students', { p_q: q, p_kelas: null, p_wave: null, p_kind: null }); $('#cqr').innerHTML = list.slice(0, 12).map((x) => `<div class="row between" style="padding:6px 0;border-bottom:1px solid var(--line2)"><span>${esc(x.full_name)} <small class="muted">${esc(x.rombel || x.kelas || x.thn || '')} · ${esc(x.stambuk || '')}</small></span><button class="btn ghost sm" data-c1="${x.id}">🎓 Sertifikat</button></div>`).join('') || '<small class="muted">Tidak ditemukan.</small>'; $$('[data-c1]').forEach((b) => { b.onclick = () => openCertsFor([b.dataset.c1], list.find((y) => y.id === b.dataset.c1)?.full_name); }); };
  $('#cq2').onclick = find; $('#cq').onkeydown = (e) => { if (e.key === 'Enter') find(); };
  const f = $('#cset'); if (isAdmin()) f.onsubmit = async (e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); try { await admRpc('lab_admin_save_settings', { p_data: d }); toast('Tersimpan.', 'ok'); } catch (er) { handleErr(er); } };
});

/* ---------- perkembangan santri (ringkas, bisa disaring & diurutkan) ---------- */
const PG = { data: null, at: 0, shown: 60 };
const PG_SORT = [
  ['progress', 'Kemajuan (stage lulus)', (r) => r.up || 0], ['diligent', 'Kerajinan (hari latihan 30 hari)', (r) => (r.d30 || 0) * 1000 + (r.w7 || 0) * 10 + (r.st || 0)],
  ['xp', 'XP', (r) => r.xp || 0], ['avg', 'Nilai rata-rata', (r) => pgAvg(r)], ['ar', 'Bahasa Arab', (r) => r.ar], ['en', 'Bahasa Inggris', (r) => r.en],
  ['li', "Menyimak (Istima' & Listening)", (r) => r.li], ['di', "Dikte (Imla' & Dictation)", (r) => r.di], ['ta', 'Skor TOAFL', (r) => r.ta], ['te', 'Skor TOEFL', (r) => r.te],
  ['trend', 'Tren nilai', (r) => r.tr], ['recent', 'Terakhir aktif', (r) => (r.la ? Date.parse(r.la) : null)], ['name', 'Nama (A–Z)', (r) => r.n], ['absen', 'Kelas, rombel, absen', (r) => r._ord]
];
const PG_SEG = [
  ['all', 'Semua', () => true], ['active', 'Aktif 7 hari', (r) => r.w7 > 0], ['diligent', 'Rajin (≥ 8 hari/30)', (r) => r.d30 >= 8],
  ['rising', 'Nilai naik', (r) => r.tr >= 5], ['attention', 'Perlu perhatian', (r) => pgAttention(r)], ['new', 'Belum mulai', (r) => !r.at]
];
function pgAvg(r) { const v = [r.ar, r.en].filter((x) => x != null); return v.length ? v.reduce((a, b) => a + Number(b), 0) / v.length : null; }
const pgDays = (r) => (r.la ? Math.floor((Date.now() - Date.parse(r.la)) / 864e5) : null);
function pgAttention(r) { if (!r.at) return false; const a = pgAvg(r); return pgDays(r) > 14 || (a != null && a < 60) || r.tr <= -10; }
function pgTopLevel(r) { const v = Object.values(r.p || {}).map((x) => x[1]); return v.length ? Math.max(...v) : 0; }
function pgAgo(r) { const d = pgDays(r); if (d == null) return 'belum pernah'; if (d <= 0) return 'hari ini'; if (d === 1) return 'kemarin'; if (d < 30) return `${d} hari lalu`; return fmtD(r.la); }
function pgFilters() { try { return { kelas: '', rombel: '', seg: 'all', sort: 'progress', dir: 'desc', q: '', ...JSON.parse(localStorage.getItem('lab_pg_f') || '{}') }; } catch { return { kelas: '', rombel: '', seg: 'all', sort: 'progress', dir: 'desc', q: '' }; } }
const pgSave = (f) => { try { localStorage.setItem('lab_pg_f', JSON.stringify(f)); } catch { /* */ } };

/* ---------- presentasi pustaka TOEFL & TOAFL untuk TV lab (tanpa sesi santri) ---------- */
const ADM_PZ = { lv: 'all' };
route(/^\/admin\/present(?:\/(ar|en))?$/, async (lang = 'ar') => {
  if (!needAdmin()) return; await loadAdm();
  admShell('present', 'Presentasi pustaka TOEFL & TOAFL', spinner());
  let P; let sets = [];
  try { [P, sets] = await Promise.all([loadPustaka(lang), loadSets(lang).catch(() => [])]); } catch (e) { body().innerHTML = `<div class="card empty">${esc(e.message)}</div>`; return; }
  const E = examName(lang);
  const draw = () => {
    body().innerHTML = `<div class="card lib-head"><div class="lib-head-ic">📽️</div><div style="flex:1;min-width:240px"><h2 class="mb0">Presentasi materi ${E}</h2>
        <p class="muted mb0">${P.flat.length} topik pustaka dan ${sets.length} panduan materi set latihan ${E} siap ditayangkan di TV lab. Slide disusun otomatis dari materi: judul dan kriteria level, peta pelajaran, isi per bagian, cek pemahaman interaktif, dan rangkuman. Tombol: ← → pindah slide, F layar penuh, G daftar slide, Esc keluar.</p></div>
        <div class="row" style="gap:8px">${[['ar', 'TOAFL · Arab'], ['en', 'TOEFL · Inggris']].map(([k, n]) => `<a class="btn ${k === lang ? '' : 'ghost'}" href="#/admin/present/${k}">${n}</a>`).join('')}</div></div>
      ${libLvLegend(P.flat, ADM_PZ.lv, 'data-alv')}
      <div class="card mt16 pzc-cta"><div style="flex:1;min-width:240px"><h3 class="mb0">🧩 Presentasi satu level</h3><p class="muted mb0">Gabungkan panduan materi set latihan dan topik pustaka satu level menjadi satu presentasi. Urutan bisa diatur.</p></div>
        <div class="row" style="gap:8px">${[1, 2, 3, 4].map((l) => `<a class="btn ${ADM_PZ.lv === String(l) ? '' : 'ghost'}" href="#/admin/susun/${lang}/${l}">Level ${l} · ${esc(LIB_LV[l][0])}</a>`).join('')}</div></div>
      ${sets.length ? `<div class="card mt16"><h3>📘 Panduan materi set latihan <small class="muted">${sets.filter((t) => ADM_PZ.lv === 'all' || String(t.level) === ADM_PZ.lv).length} set</small></h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Set</th><th>Materi</th><th>Level</th><th>Durasi</th><th></th></tr></thead><tbody>
        ${sets.filter((t) => ADM_PZ.lv === 'all' || String(t.level) === ADM_PZ.lv).map((t) => `<tr><td>${SECTION[t.skill]?.ic || ''} ${esc(SECTION[t.skill]?.id || '')}</td><td><b>${esc(t.title)}</b>${t.alt ? `<br><small class="muted" dir="auto">${esc(t.alt)}</small>` : ''}</td><td>${libLvChip(t.level)}</td><td>${t.min} menit</td>
          <td><a class="btn sm" href="#/present/${lang}/${t.id}">🎬 Presentasikan</a></td></tr>`).join('')}</tbody></table></div></div>` : ''}
      ${P.skills.map((s) => { const ts = s.topics.filter((t) => ADM_PZ.lv === 'all' || String(t.level) === ADM_PZ.lv); if (!ts.length) return '';
        return `<div class="card mt16"><h3>${s.ic} ${esc(s.name)} <small class="muted">${ts.length} topik</small></h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>No</th><th>Topik</th><th>Level</th><th>Skor target</th><th>Durasi</th><th></th></tr></thead><tbody>
          ${ts.map((t) => `<tr><td>${P.flat.indexOf(t) + 1}</td><td><b>${esc(t.title)}</b><br><small class="muted">${esc(t.sub)}</small></td><td>${libLvChip(t.level)}</td><td>${LIB_CRIT[t.level].score}<br><small class="muted">${esc(LIB_CRIT[t.level].tier)} · ${esc(LIB_CRIT[t.level].kelas)}</small></td><td>${t.min} menit</td>
            <td><a class="btn sm" href="#/present/${lang}/${t.id}">🎬 Presentasikan</a></td></tr>`).join('')}</tbody></table></div></div>`; }).join('')}`;
    $$('[data-alv]', body()).forEach((b) => { b.onclick = () => { ADM_PZ.lv = b.dataset.alv; draw(); }; });
  };
  draw();
});
route(/^\/admin\/progress$/, async () => {
  if (!needAdmin()) return; await loadAdm();
  admShell('progress', 'Perkembangan santri', spinner(), '<button class="btn ghost sm" id="pgCsv">⬇️ CSV</button><button class="btn ghost sm" id="pgRe">↻ Muat ulang</button>');
  if (!PG.data || Date.now() - PG.at > 5 * 60e3) {
    const d = await admRpc('lab_admin_progress');
    d.rows.forEach((r, i) => { r._ord = i; }); PG.data = d; PG.at = Date.now();
  }
  const D = PG.data; const TOT = Object.values(D.tot || {}).reduce((a, b) => a + Number(b), 0) || 120;
  const f = pgFilters(); PG.shown = 60;
  const kelasList = [...new Set(D.rows.map((r) => r.k).filter(Boolean))].sort((a, b) => a - b);
  const bar = (v, max, cls = '') => `<span class="pbar ${cls}"><i style="width:${Math.max(0, Math.min(100, (100 * (v || 0)) / max))}%"></i></span>`;
  const sc = (v) => (v == null ? '<b class="muted">–</b>' : `<b class="${v >= 75 ? 'ok' : v >= 60 ? '' : 'bad'}">${num(v, 0)}</b>`);
  const rowHTML = (r, i) => {
    const lv = pgTopLevel(r); const tr = r.tr;
    return `<a class="pg-row" href="#/admin/student/${r.i}">
      <span class="pg-rank">${i + 1}</span>
      <span class="pg-who">${avatarHTML({ av: r.av }, r.n, 'sm')}<span><b>${esc(r.n)}</b><small>${r.k ? `Kelas ${esc(r.r || r.k)}` : '–'}${r.a ? ` · No. ${r.a}` : ''} · ${esc(r.s || '')}</small></span></span>
      <span class="pg-m pg-prog"><i class="lbl">Kemajuan</i>${bar(r.up, TOT)}<small>${num(r.up || 0)} stage${lv ? ` · ${esc(lvName('ar', lv))}` : ''}</small></span>
      <span class="pg-m pg-dil"><i class="lbl">Kerajinan</i>${bar(r.d30, 30, 'g')}<small>${num(r.d30 || 0)}/30 hari${r.st ? ` · 🔥${r.st}` : ''}${r.w7 ? ` · ${r.w7}× pekan ini` : ''}</small></span>
      <span class="pg-m pg-ar"><i class="lbl">Arab</i>${sc(r.ar)}</span>
      <span class="pg-m pg-en"><i class="lbl">Inggris</i>${sc(r.en)}</span>
      <span class="pg-m pg-tf"><i class="lbl">TOAFL · TOEFL</i><small>${r.ta ? num(r.ta) : '–'} · ${r.te ? num(r.te) : '–'}</small></span>
      <span class="pg-m pg-tr"><i class="lbl">Tren</i>${tr == null ? '<small class="muted">–</small>' : `<b class="${tr >= 1 ? 'ok' : tr <= -1 ? 'bad' : 'muted'}">${tr >= 1 ? '▲' : tr <= -1 ? '▼' : '•'} ${num(Math.abs(tr), 0)}</b>`}</span>
      <span class="pg-m pg-la"><i class="lbl">Terakhir</i><small>${pgAgo(r)}</small></span></a>`;
  };
  const view = () => {
    const seg = PG_SEG.find((x) => x[0] === f.seg) || PG_SEG[0]; const srt = PG_SORT.find((x) => x[0] === f.sort) || PG_SORT[0];
    const q = f.q.trim().toLowerCase();
    let rows = D.rows.filter((r) => (!f.kelas || String(r.k) === String(f.kelas)) && (!f.rombel || r.r === f.rombel) && seg[2](r) && (!q || r.n.toLowerCase().includes(q) || String(r.s || '').includes(q)));
    const dir = f.dir === 'asc' ? 1 : -1;
    rows = rows.map((r) => [srt[2](r), r]).sort((a, b) => {
      const x = a[0], y = b[0];
      if (x == null && y == null) return a[1]._ord - b[1]._ord; if (x == null) return 1; if (y == null) return -1;
      const c = typeof x === 'string' ? x.localeCompare(y, 'id') : x - y; return c ? c * dir : a[1]._ord - b[1]._ord;
    }).map((x) => x[1]);
    return rows;
  };
  const kpis = (rows) => {
    const st = rows.filter((r) => r.at); const avgOf = (k) => { const v = st.map((r) => r[k]).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + Number(b), 0) / v.length : null; };
    return `<div class="kpi"><div class="lbl">Santri</div><div class="val">${num(rows.length)}</div><div class="sub">${num(st.length)} sudah mulai latihan</div></div>
      <div class="kpi"><div class="lbl">Aktif 7 hari</div><div class="val">${num(rows.filter((r) => r.w7 > 0).length)}</div><div class="sub">rata-rata ${num(avgOf('d30') || 0, 1)} hari latihan / 30 hari</div></div>
      <div class="kpi"><div class="lbl">Nilai Arab · Inggris</div><div class="val">${num(avgOf('ar'), 0)} · ${num(avgOf('en'), 0)}</div><div class="sub">rata-rata yang sudah latihan</div></div>
      <div class="kpi"><div class="lbl">Perlu perhatian</div><div class="val">${num(rows.filter(pgAttention).length)}</div><div class="sub">lama tak latihan, nilai &lt; 60, atau turun</div></div>`;
  };
  const draw = () => {
    const rows = view(); pgSave(f);
    const rbs = f.kelas ? [...new Set(D.rows.filter((r) => String(r.k) === String(f.kelas)).map((r) => r.r).filter(Boolean))].sort() : [];
    body().innerHTML = `<div class="pg-tools">
        <div class="pg-chips">${[['', 'Semua kelas'], ...kelasList.map((k) => [String(k), `Kelas ${k}`])].map(([v, lab]) => `<button class="pchip ${String(f.kelas) === v ? 'on' : ''}" data-k="${v}">${lab}</button>`).join('')}</div>
        ${rbs.length ? `<div class="pg-chips">${[['', 'Semua rombel'], ...rbs.map((x) => [x, x])].map(([v, lab]) => `<button class="pchip sm ${f.rombel === v ? 'on' : ''}" data-r="${esc(v)}">${esc(lab)}</button>`).join('')}</div>` : ''}
        <div class="pg-chips">${PG_SEG.map(([k, lab]) => `<button class="pchip seg ${f.seg === k ? 'on' : ''}" data-s="${k}">${lab}</button>`).join('')}</div>
        <div class="pg-bar"><input class="inp" id="pgQ" type="search" placeholder="Cari nama atau stambuk…" value="${esc(f.q)}">
          <label class="pg-sort"><span>Urutkan</span><select class="inp" id="pgSort">${PG_SORT.map(([k, lab]) => `<option value="${k}" ${f.sort === k ? 'selected' : ''}>${lab}</option>`).join('')}</select></label>
          <button class="btn ghost sm" id="pgDir" title="Balik urutan">${f.dir === 'asc' ? '↑ Terendah dulu' : '↓ Tertinggi dulu'}</button></div></div>
      <div class="grid g4 mb16 pg-kpis">${kpis(rows)}</div>
      <div class="card pg-list"><div class="pg-row pg-head">${[['', '#'], ['name', 'Santri'], ['progress', 'Kemajuan'], ['diligent', 'Kerajinan'], ['ar', 'Arab'], ['en', 'Inggris'], ['ta', 'TOAFL · TOEFL'], ['trend', 'Tren'], ['recent', 'Terakhir aktif']]
        .map(([k, lab], i) => k ? `<button class="pg-h ${f.sort === k ? 'on' : ''}" data-sort="${k}">${lab}${f.sort === k ? (f.dir === 'asc' ? ' ↑' : ' ↓') : ''}</button>` : `<span class="pg-h">${lab}</span>`).join('')}</div>
        <div id="pgRows">${rows.slice(0, PG.shown).map(rowHTML).join('') || '<div class="empty" style="padding:28px;text-align:center">Tidak ada santri yang cocok dengan saringan ini.</div>'}</div>
        ${rows.length > PG.shown ? `<div class="pg-more"><button class="btn ghost" id="pgMore">Tampilkan ${Math.min(60, rows.length - PG.shown)} lagi · ${num(rows.length - PG.shown)} tersisa</button></div>` : ''}</div>
      <p class="muted mt16" style="font-size:13px">Kemajuan = jumlah stage lulus di empat jalur (dari ${num(TOT)} stage). Kerajinan = jumlah hari berlatih dalam 30 hari terakhir. Nilai Arab/Inggris = rata-rata nilai stage dan ujian. Tren = rata-rata 5 latihan terakhir dibanding 5 sebelumnya. Data dimuat ${fmtT(D.now)}.</p>`;
    $$('[data-k]', body()).forEach((b) => b.onclick = () => { f.kelas = b.dataset.k; f.rombel = ''; PG.shown = 60; draw(); });
    $$('[data-r]', body()).forEach((b) => b.onclick = () => { f.rombel = b.dataset.r; PG.shown = 60; draw(); });
    $$('[data-s]', body()).forEach((b) => b.onclick = () => { f.seg = b.dataset.s; PG.shown = 60; draw(); });
    $$('[data-sort]', body()).forEach((b) => b.onclick = () => { if (f.sort === b.dataset.sort) f.dir = f.dir === 'asc' ? 'desc' : 'asc'; else { f.sort = b.dataset.sort; f.dir = ['name', 'absen'].includes(f.sort) ? 'asc' : 'desc'; } draw(); });
    $('#pgSort').onchange = (e) => { f.sort = e.target.value; f.dir = ['name', 'absen'].includes(f.sort) ? 'asc' : 'desc'; draw(); };
    $('#pgDir').onclick = () => { f.dir = f.dir === 'asc' ? 'desc' : 'asc'; draw(); };
    let tq; $('#pgQ').oninput = (e) => { clearTimeout(tq); tq = setTimeout(() => { f.q = e.target.value; PG.shown = 60; const pos = e.target.selectionStart; draw(); const i = $('#pgQ'); i.focus(); i.setSelectionRange(pos, pos); }, 250); };
    const m = $('#pgMore'); if (m) m.onclick = () => { PG.shown += 60; draw(); };
  };
  draw();
  $('#pgRe').onclick = () => { PG.data = null; render(); };
  $('#pgCsv').onclick = () => {
    const rows = view();
    download(`perkembangan-santri-${new Date().toISOString().slice(0, 10)}.csv`, toCSV(rows, [
      { label: 'Nama', get: 'n' }, { label: 'Stambuk', get: 's' }, { label: 'Kelas', get: 'k' }, { label: 'Rombel', get: 'r' }, { label: 'No. absen', get: 'a' },
      { label: 'Stage lulus', get: (r) => r.up || 0 }, { label: 'Level tertinggi', get: (r) => (pgTopLevel(r) ? lvName('ar', pgTopLevel(r)) : '') },
      { label: 'Hari latihan (30 hari)', get: (r) => r.d30 || 0 }, { label: 'Latihan 7 hari', get: (r) => r.w7 || 0 }, { label: 'Pekan beruntun', get: (r) => r.st || 0 },
      { label: 'Nilai Arab', get: 'ar' }, { label: 'Nilai Inggris', get: 'en' }, { label: 'Menyimak', get: 'li' }, { label: 'Dikte', get: 'di' },
      { label: 'TOAFL', get: 'ta' }, { label: 'TOEFL', get: 'te' }, { label: 'Tren', get: 'tr' }, { label: 'XP', get: 'xp' }, { label: 'Lencana', get: 'b' },
      { label: 'Terakhir aktif', get: (r) => (r.la ? fmtD(r.la) : '') }]));
  };
});
