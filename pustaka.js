/* Language Laboratory — Pustaka materi TOEFL & TOAFL
   Materi lengkap per kemampuan (berkas data/pustaka-ar.json & data/pustaka-en.json):
   tab "📚 Pustaka materi" di halaman persiapan, halaman topik #/prep/:lang/lib/:id,
   kriteria level (LIB_CRIT) dan tombol ke mode presentasi (present.js) */
'use strict';

const PUSTAKA = {};
async function loadPustaka(lang) {
  if (!PUSTAKA[lang]) {
    const r = await fetch(`data/pustaka-${lang}.json`, { cache: 'no-cache' });
    if (!r.ok) throw new Error('Materi pustaka belum bisa dimuat. Periksa koneksi lalu coba lagi.');
    const P = await r.json();
    P.flat = []; P.skills.forEach((s) => s.topics.forEach((t) => { t.skill = s.key; P.flat.push(t); }));
    P.find = (id) => P.flat.find((t) => t.id === id);
    PUSTAKA[lang] = P;
  }
  return PUSTAKA[lang];
}
const libKey = (lang, id) => `lab_lib_${lang}_${id}`;
const libDone = (lang, id) => lsGet(libKey(lang, id)) === '1';
const LIB_LV = { 1: ['Dasar', 'lv1'], 2: ['Menengah', 'lv2'], 3: ['Lanjut', 'lv3'], 4: ['Mahir', 'lv4'] };
/* kriteria tiap level: CEFR, rentang skor TOEFL ITP / TOAFL, jenjang di aplikasi lab, saran kelas KMI */
const LIB_CRIT = {
  1: { cefr: 'A2', score: '343–432', tier: "Mubtadi' 1–2", kelas: 'Kelas 1–2', who: 'Santri yang baru mulai belajar {E}, atau skor latihannya masih di bawah 433.', can: 'Paham bentuk soal dan pola paling dasar, lalu bisa menjawab soal mudah dengan langkah yang benar.' },
  2: { cefr: 'B1', score: '433–542', tier: "Mutawassith 1–2", kelas: 'Kelas 3–4', who: 'Santri yang sudah paham pola dasar dan skor latihannya sekitar 433–542.', can: 'Menguasai pola yang paling sering keluar dan tidak lagi tertipu jebakan umum.' },
  3: { cefr: 'B2', score: '543–619', tier: "Mutaqaddim 1–2", kelas: 'Kelas 5–6', who: 'Santri yang menargetkan skor 543 ke atas untuk syarat kuliah atau beasiswa.', can: 'Menjawab soal sulit dengan cepat, termasuk kalimat panjang dan teks akademik.' },
  4: { cefr: 'C1', score: '620–677', tier: "Di atas Mutaqaddim 2", kelas: 'Kelas 6 & pembimbing', who: 'Santri unggulan, peserta lomba, dan guru pembimbing yang mengejar skor tertinggi.', can: 'Menguasai pola yang jarang keluar dan bisa menjelaskan alasan setiap jawaban kepada teman.' }
};
const libLvChip = (lv) => `<span class="chip lib-lv ${LIB_LV[lv]?.[1] || ''}" title="Level ${lv} · CEFR ${LIB_CRIT[lv]?.cefr || ''} · skor ${LIB_CRIT[lv]?.score || ''}">${esc(LIB_LV[lv]?.[0] || '')} · ${LIB_CRIT[lv]?.cefr || ''}</span>`;
const LIB_F = { skill: 'all', q: '', lv: 'all' };
/* topik yang sebaiknya dibaca dulu: topik sebelumnya dalam kemampuan yang sama, atau topik format ujian */
function libPrereq(P, t) {
  const s = P.skills.find((x) => x.key === t.skill); const k = s ? s.topics.indexOf(t) : -1;
  if (k > 0) return s.topics[k - 1];
  return t.skill !== 'start' ? P.skills[0]?.topics[0] || null : null;
}
function libCritHTML(lang, P, t) {
  const C = LIB_CRIT[t.level]; const E = examName(lang); const pre = libPrereq(P, t);
  return `<div class="card lib-crit lv${t.level}"><div class="lib-crit-badge"><small>Level</small><b>${t.level}</b><span>${esc(LIB_LV[t.level]?.[0] || '')}</span></div>
    <div class="lib-crit-main"><div class="row between" style="gap:8px"><h3 class="mb0">🎯 Kriteria level topik ini</h3><small class="muted">Saran pembagian, guru boleh menyesuaikan</small></div>
      <div class="lib-crit-g"><div><small>CEFR</small><b>${C.cefr}</b></div><div><small>Target skor ${E}</small><b>${C.score}</b></div><div><small>Jenjang lab</small><b>${esc(C.tier)}</b></div><div><small>Saran kelas KMI</small><b>${esc(C.kelas)}</b></div></div>
      <p class="mb0"><b>Cocok untuk:</b> ${esc(C.who.replace('{E}', E))}</p><p class="mb0"><b>Setelah tuntas:</b> ${esc(C.can)}</p>
      ${pre ? `<p class="mb0 muted">Sebaiknya sudah membaca: <a href="#/prep/${lang}/lib/${pre.id}">${esc(pre.title)}</a>${libDone(lang, pre.id) ? ' ✓' : ''}</p>` : ''}</div></div>`;
}
/* legenda level sekaligus penyaring */
function libLvLegend(all, sel, attr = 'data-lv') {
  return `<div class="lib-lvs">${[['all', 'Semua level', `${all.length} topik`, '']].concat([1, 2, 3, 4].map((lv) => [String(lv), `${LIB_LV[lv][0]} · ${LIB_CRIT[lv].cefr}`, `Skor ${LIB_CRIT[lv].score} · ${LIB_CRIT[lv].tier} · ${LIB_CRIT[lv].kelas}`, `lv${lv}`]))
    .map(([k, n, d, c]) => `<button ${attr}="${k}" class="lib-lvb ${c} ${String(sel) === k ? 'on' : ''}"><b>${k === 'all' ? '🗂️' : `<i>${k}</i>`} ${esc(n)}</b><small>${esc(d)}</small>${k === 'all' ? '' : `<em>${all.filter((t) => String(t.level) === k).length} topik</em>`}</button>`).join('')}</div>`;
}

/* ---------- tab pustaka di halaman persiapan ---------- */
function pustakaTab(el, lang) {
  el.innerHTML = spinner();
  loadPustaka(lang).then((P) => drawPustaka(el, lang, P)).catch((e) => { el.innerHTML = `<div class="card empty">${esc(e.message)}</div>`; });
}
function drawPustaka(el, lang, P) {
  const E = examName(lang); const all = P.flat; const done = all.filter((t) => libDone(lang, t.id)).length;
  const next = all.find((t) => !libDone(lang, t.id));
  const pct = Math.round((done * 100) / Math.max(1, all.length));
  el.innerHTML = `<div class="card lib-head"><div class="lib-head-ic">📚</div><div style="flex:1;min-width:240px"><h2 class="mb0">Pustaka materi ${E}</h2>
      <p class="muted mb0">${all.length} topik dari dasar sampai mahir untuk semua kemampuan, lengkap dengan contoh, tabel, dan cek pemahaman. Disusun dari format resmi ${lang === 'ar' ? 'TOAFL di perguruan tinggi Islam Indonesia' : 'TOEFL ITP (ETS)'} dan pola soal yang paling sering keluar.</p>
      <div class="row mt8" style="gap:10px;align-items:center"><div class="bar" style="flex:1;max-width:360px;height:8px"><i style="width:${pct}%"></i></div><small><b>${done}</b>/${all.length} topik selesai</small></div></div>
      <div class="col" style="gap:8px;min-width:220px">${next ? `<a class="btn" href="#/prep/${lang}/lib/${next.id}">${done ? 'Lanjutkan' : 'Mulai'}: ${esc(next.title)} →</a>` : '<span class="chip ok">✓ Semua topik selesai</span>'}
        <a class="btn ghost" id="libCompose" href="#/susun/${lang}/${LIB_F.lv !== 'all' ? LIB_F.lv : 1}">🧩 Susun presentasi per level</a></div></div>
    <div class="lib-lvhead"><b>Kriteria level</b><small class="muted">Pilih level untuk menyaring topik. Setiap topik bisa dipresentasikan di TV lab lewat tombol 🎬 Presentasikan, atau gabungkan satu level penuh lewat 🧩 Susun presentasi.</small></div>
    ${libLvLegend(all, LIB_F.lv)}
    <div class="lib-tools"><div class="lib-chips">${[['all', '🗂️', 'Semua']].concat(P.skills.map((s) => [s.key, s.ic, s.name])).map(([k, ic, n]) => {
      const list = k === 'all' ? all : all.filter((t) => t.skill === k); const d = list.filter((t) => libDone(lang, t.id)).length;
      return `<button data-ls="${k}" class="${LIB_F.skill === k ? 'on' : ''}">${ic} ${esc(n)} <small>${d}/${list.length}</small></button>`; }).join('')}</div>
      <input class="inp lib-q" id="libQ" placeholder="${lang === 'ar' ? "Cari topik, misal: kana, 'adad, istitsna'" : 'Cari topik, misal: inversion, idiom, reading'}" value="${esc(LIB_F.q)}"></div>
    <div id="libList"></div>`;
  const list = () => {
    const q = LIB_F.q.trim().toLowerCase();
    const html = P.skills.filter((s) => LIB_F.skill === 'all' || s.key === LIB_F.skill).map((s) => {
      const ts = s.topics.filter((t) => (LIB_F.lv === 'all' || String(t.level) === LIB_F.lv) && (!q || `${t.title} ${t.sub} ${t.md}`.toLowerCase().includes(q)));
      if (!ts.length) return '';
      const d = s.topics.filter((t) => libDone(lang, t.id)).length;
      return `<section class="lib-sec"><div class="lib-sec-h"><span class="lib-sec-ic">${s.ic}</span><div style="flex:1"><h3 class="mb0">${esc(s.name)}</h3><small class="muted">${esc(s.desc)}</small></div><small class="muted">${d}/${s.topics.length} selesai</small></div>
        <div class="lib-grid">${ts.map((t) => { const n = all.indexOf(t) + 1; const ok = libDone(lang, t.id);
          return `<a class="lib-card ${ok ? 'done' : ''}" href="#/prep/${lang}/lib/${t.id}"><div class="row between"><span class="lib-no">${ok ? '✓' : String(n).padStart(2, '0')}</span>${libLvChip(t.level)}</div>
            <b>${esc(t.title)}</b><small class="muted">${esc(t.sub)}</small><div class="row between mt8"><small class="muted">⏱ ${t.min} menit</small><small class="${ok ? 'ok-t' : 'muted'}">${ok ? 'Selesai dibaca' : 'Belum dibaca'}</small></div></a>`; }).join('')}</div></section>`;
    }).join('');
    $('#libList').innerHTML = html || '<div class="card empty">Topik tidak ditemukan. Coba kata kunci lain.</div>';
  };
  $$('[data-lv]', el).forEach((b) => { b.onclick = () => { LIB_F.lv = b.dataset.lv; $$('[data-lv]', el).forEach((x) => x.classList.toggle('on', x === b)); const c = $('#libCompose'); if (c) c.href = `#/susun/${lang}/${LIB_F.lv !== 'all' ? LIB_F.lv : 1}`; list(); }; });
  $$('[data-ls]', el).forEach((b) => { b.onclick = () => { LIB_F.skill = b.dataset.ls; $$('[data-ls]', el).forEach((x) => x.classList.toggle('on', x === b)); list(); }; });
  $('#libQ').oninput = (e) => { LIB_F.q = e.target.value; clearTimeout(LIB_F.t); LIB_F.t = setTimeout(list, 200); };
  list();
}

/* ---------- halaman satu topik ---------- */
route(/^\/prep\/(ar|en)\/lib\/([a-z0-9-]+)$/, async (lang, id) => {
  if (!needStudent()) return;
  shell('prep', spinner());
  const [, P] = await Promise.all([loadMe(), loadPustaka(lang)]);
  const t = P.find(id); if (!t) { go(`/prep/${lang}/lib`); return; }
  const sk = P.skills.find((s) => s.key === t.skill); const all = P.flat; const i = all.indexOf(t);
  const prev = all[i - 1]; const nxt = all[i + 1]; const E = examName(lang);
  const L = mdLesson(t.md, lang, { latih: true }); const got = {}; let done = libDone(lang, t.id);
  const secOf = { listening: 'listening', structure: 'structure', reading: 'reading' }[t.skill];
  shell('prep', `<div class="crumb"><a href="#/prep/${lang}/lib">Pustaka ${E}</a> › ${esc(sk.name)}</div>
    <section class="hero lsn-hero b${t.level}">${WAVE}<div class="lsn-hero-in">
      <div class="lsn-ic">${sk.ic}</div>
      <div style="flex:1;min-width:240px"><div class="row mb8"><span class="chip" style="background:rgba(255,255,255,.18);color:#fff">${E} · ${esc(sk.name)}</span><span class="chip" style="background:rgba(255,255,255,.18);color:#fff">Topik ${i + 1} dari ${all.length}</span>${libLvChip(t.level)}<span class="chip" style="background:rgba(255,255,255,.18);color:#fff">⏱ ${t.min} menit</span></div>
        <h1 class="mb0">${esc(t.title)}</h1><div class="lsn-sub">${esc(t.sub)}</div>
        <div class="row mt8"><a class="btn pz-go" href="#/present/${lang}/${t.id}">🎬 Presentasikan</a><small style="color:rgba(255,255,255,.8)">Slide otomatis untuk TV lab, layar penuh</small></div></div>
      <div class="lsn-stat"><div><b id="libSt">${done ? '✓' : '–'}</b><small>${done ? 'selesai' : 'belum selesai'}</small></div>${L.cek ? `<div><b id="libCk">0/${L.cek}</b><small>cek pemahaman</small></div>` : ''}</div></div></section>
    ${libCritHTML(lang, P, t)}
    <div class="lsn mt16">
      <aside class="lsn-toc no-print"><div class="lsn-toc-in"><b>Isi topik</b>${L.toc.map(([tid, h]) => `<a href="javascript:void(0)" data-to="${tid}"${dirCls(h)}>${mdInline(h)}</a>`).join('')}
        ${L.cek ? `<div class="lsn-prog"><div class="row between"><small>Cek pemahaman</small><small id="lsCnt">0/${L.cek}</small></div><div class="bar"><i id="lsBar" style="width:0"></i></div></div>` : ''}
        <a class="btn w100 mt8" href="#libEnd" data-to="libEnd" data-cta>Ke akhir topik ↓</a></div></aside>
      <article class="card lsn-body" data-noi18n lang="id">${L.html}</article>
    </div>
    <div class="card lsn-cta" id="libEnd"><div class="lsn-cta-ic">${done ? '✅' : '📌'}</div><div style="flex:1;min-width:240px"><h3 class="mb0">${done ? 'Topik ini sudah selesai' : 'Sudah paham topik ini?'}</h3>
      <p class="muted mb0">Tandai selesai supaya progresmu tercatat. ${secOf ? `Setelah itu latih langsung di <a href="#/prep/${lang}/map">peta latihan</a> bagian ${esc(SECTION[secOf].id)}.` : 'Lanjutkan ke topik berikutnya.'}</p></div>
      <div class="col" style="min-width:220px"><button class="btn ${done ? 'ghost' : ''}" id="libDone">${done ? 'Batalkan tanda selesai' : '✓ Tandai selesai'}</button>
        ${nxt ? `<a class="btn ${done ? '' : 'ghost'}" href="#/prep/${lang}/lib/${nxt.id}">Berikutnya: ${esc(nxt.title)} →</a>` : `<a class="btn ghost" href="#/prep/${lang}/bench">🎓 Ke Ujian Patokan</a>`}
        <a class="btn ghost" href="#/present/${lang}/${t.id}">🎬 Presentasikan topik ini</a></div></div>
    <div class="lib-nav">${prev ? `<a href="#/prep/${lang}/lib/${prev.id}">← ${esc(prev.title)}</a>` : '<span></span>'}<a href="#/prep/${lang}/lib">🗂️ Semua topik</a>${nxt ? `<a href="#/prep/${lang}/lib/${nxt.id}">${esc(nxt.title)} →</a>` : '<span></span>'}</div>`);
  const setDone = (v) => {
    done = v; lsSet(libKey(lang, t.id), v ? '1' : null);
    const b = $('#libDone'); b.textContent = v ? 'Batalkan tanda selesai' : '✓ Tandai selesai'; b.classList.toggle('ghost', v);
    $('#libSt').textContent = v ? '✓' : '–'; $('#libSt').nextElementSibling.textContent = v ? 'selesai' : 'belum selesai';
    $('.lsn-cta-ic').textContent = v ? '✅' : '📌'; $('#libEnd h3').textContent = v ? 'Topik ini sudah selesai' : 'Sudah paham topik ini?';
  };
  $('#libDone').onclick = () => { setDone(!done); if (done) toast('Topik ditandai selesai.', 'ok'); };
  $$('[data-to]').forEach((a) => { a.onclick = (e) => { e.preventDefault(); const h = document.getElementById(a.dataset.to); if (h) h.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
  bindCek($('.lsn-body'), (n) => {
    got[n] = 1; const c = Object.keys(got).length;
    ['#lsCnt', '#libCk'].forEach((s) => { const x = $(s); if (x) x.textContent = `${c}/${L.cek}`; });
    const bar = $('#lsBar'); if (bar) bar.style.width = `${Math.round((c * 100) / L.cek)}%`;
    if (c === L.cek && !done) { setDone(true); toast('Cek pemahaman selesai. Topik ditandai selesai.', 'ok'); }
  });
  fillLatih($('.lsn-body'), lang, t, P); // latihan langsung di akhir tiap bagian
  if ('IntersectionObserver' in window && L.toc.length) {
    const links = $$('.lsn-toc [data-to^="ls"]:not([data-cta])');
    const io = new IntersectionObserver((es) => { es.forEach((en) => { if (en.isIntersecting) links.forEach((l) => l.classList.toggle('on', l.dataset.to === en.target.id)); }); }, { rootMargin: '-20% 0px -70% 0px' });
    L.toc.forEach(([tid]) => { const h = document.getElementById(tid); if (h) io.observe(h); });
  }
});
