/* Language Laboratory — Materi per tahap TOEFL/TOAFL & Ujian Patokan
   1. Materi pelajaran sebelum kuis tiap set latihan  (#/prep/lesson/:id)
   2. Tab "Ujian patokan" di halaman persiapan          (benchTab)
   3. Ruang ujian: PIN, waktu per bagian, audio sekali  (#/bench/:lang)
   4. Laporan nilai siap cetak A4                       (#/bench/report/:id)
   5. Panel pengawas                                    (#/admin/bench) */
'use strict';

Object.assign(ERR, {
  BENCH_CLOSED: 'Sesi Ujian Patokan belum dibuka atau sudah ditutup pengawas.',
  BENCH_PIN: 'Kode ujian salah. Tanyakan kode ujian kepada pengawas.',
  BENCH_DONE: 'Kamu sudah mengikuti Ujian Patokan pada sesi ini. Ujian ulang hanya bisa dibuka pengawas.',
  NO_QUESTIONS: 'Bank soal ujian belum tersedia.',
  ALREADY_SUBMITTED: 'Ujian ini sudah dikumpulkan.',
  ATTEMPT_NOT_FOUND: 'Data ujian tidak ditemukan.'
});

/* ---------- penanda "materi sudah dibaca" (per perangkat) ---------- */
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* */ } };
const lessonRead = (id) => lsGet(`lab_lesson_${id}`) === '1';

/* ---------- pengubah markdown materi ---------- */
const AR_CH = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
function arShare(s) {
  const t = String(s || '').replace(/\[\[[^:\]]+:/g, '').replace(/[\s\d\p{P}\p{S}\p{M}\u0640]/gu, ''); if (!t) return 0;
  let n = 0; for (const c of t) if (AR_CH.test(c)) n++;
  return n / [...t].length;
}
/* Arah tulisan campuran. Penanda tebal/miring/garis bawah dijadikan karakter khusus (MK) yang "tembus pandang",
   lalu satu kalimat Arab utuh dibungkus SATU <bdi>. Dengan begitu kata tebal, tanda kutip, titik isian, garis miring,
   dan panah di tengah kalimat Arab tidak memecah kalimatnya menjadi potongan yang tersusun dari kiri. */
const MK = '\uE000-\uE02F'; const U_KEYS = 'ABCDأبجد';
const AR_WORD = new RegExp(`[\\u0600-\\u06FF\\u0750-\\u077F\\uFB50-\\uFDFF\\uFE70-\\uFEFF]+`, 'g');
const mkStrip = (s) => s.replace(/[\uE000-\uE02F]/g, '');
const mkClose = (c) => c === '\uE001' || c === '\uE005' || (c >= '\uE020' && c <= '\uE027');
const mkIs = (c) => c >= '\uE000' && c <= '\uE02F';
const PAIRS = { '(': ')', '«': '»', '“': '”' };
function arSpans(t) {
  const W = [...t.matchAll(AR_WORD)].map((m) => ({ a: m.index, z: m.index + m[0].length, n: /[\u0620-\u064A\u0671-\u06D3]/.test(m[0]) ? 1 : 0 }));
  if (!W.length) return [];
  const gap = (x, y) => mkStrip(t.slice(x.z, y.a)).trim();
  const merge = (L, ok) => L.reduce((o, w) => { const p = o[o.length - 1]; if (p && ok(gap(p, w), p, w)) { p.z = w.z; p.n += w.n; } else o.push({ ...w }); return o; }, []);
  const nextCh = (i) => mkStrip(t.slice(i)).trimStart()[0] || '';
  const latin = (c) => /[A-Za-zÀ-ɏ]/.test(c);
  let S = merge(W, (g) => !/[A-Za-zÀ-ɏ:=+,;·→←&]/.test(g) && (!/(^|[^.])\.($|[^.])/.test(g) || /^[»”)"]*\.\s*\/$/.test(g)));
  S = merge(S, (g, p, w) => (/^[.»”)"]*[→←]$/.test(g) && !latin(nextCh(w.z))) || (/^[»”"]?\.[«“"]?$/.test(g) && p.n >= 3 && w.n >= 3) || (g === ':' && p.n <= 2 && w.n >= 2 && !/[A-Za-z]\s*$/.test(mkStrip(t.slice(0, p.a))) && nextCh(w.z) !== '('));
  const count = (s, c) => s.split(c).length - 1;
  S.forEach((p, i) => {
    const lo = i ? S[i - 1].z : 0; const hi = i + 1 < S.length ? S[i + 1].a : t.length;
    let m = t.slice(lo, p.a).match(/[._…]{2,}[\s\uE000-\uE02F]*$|…[\s\uE000-\uE02F]*$/); if (m) p.a -= m[0].length;
    m = t.slice(p.z, hi).match(/^[\s\uE000-\uE02F]*(?:[«"“][.…_]+[»"”]|[._…]{2,}|…)[!]?/); if (m) p.z += m[0].length;
    const eat = (c) => { let k = p.z; while (k < hi && mkClose(t[k])) k++; if (t[k] === c) { p.z = k + 1; return true; } return false; };
    const back = (c) => { let k = p.a - 1; while (k >= lo && mkIs(t[k])) k--; if (t[k] === c) { p.a = k; return true; } return false; };
    for (let r = 0; r < 2; r++) {
      Object.entries(PAIRS).forEach(([o, c]) => { const s = t.slice(p.a, p.z); if (count(s, o) > count(s, c)) eat(c); else if (count(s, o) < count(s, c)) back(o); });
      if (count(t.slice(p.a, p.z), '"') % 2) eat('"') || back('"');
    }
    eat('!'); if (p.n >= 3) eat('?');
    // kurung/kutip yang mengapit potongan Arab ikut masuk, supaya tidak tertinggal di baris lain
    Object.entries({ ...PAIRS, '"': '"' }).forEach(([o, c]) => { const a0 = p.a; const z0 = p.z; if (back(o) && !eat(c)) { p.a = a0; p.z = z0; } });
    // titik akhir kalimat Arab ikut ke kiri, bukan tertinggal di kanan
    const pre = mkStrip(t.slice(0, p.a)).trimEnd(); const rest = mkStrip(t.slice(p.z));
    if (p.n >= 2 && (!pre || /[:/.→←]$/.test(pre)) && /^\.(\s|$)/.test(rest)) eat('.');
    while (p.z < hi && mkClose(t[p.z])) p.z++;
  });
  return S;
}
function laSpans(t) { // potongan Latin di dalam baris Arab; isi kurung yang memuat kata Latin selalu satu potongan
  const P = [...t.matchAll(/\([^()]*[A-Za-zÀ-ɏ][^()]*\)/g)].map((m) => ({ a: m.index, z: m.index + m[0].length, p: 1 }));
  const W = [...t.matchAll(/[A-Za-zÀ-ɏʿʾ‘’'-]*[A-Za-zÀ-ɏ][A-Za-zÀ-ɏʿʾ‘’'-]*/g)].map((m) => ({ a: m.index, z: m.index + m[0].length })).filter((w) => !P.some((x) => w.a >= x.a && w.a < x.z));
  const S = W.reduce((o, w) => { const q = o[o.length - 1]; if (q && !/[()=·/|→←«»]/.test(t.slice(q.z, w.a))) q.z = w.z; else o.push({ ...w }); return o; }, []);
  S.forEach((w) => { const m = t.slice(w.z).match(/^\s*(?:[.…]{2,}|[…?])$/); if (m) w.z += m[0].length; });
  return S.concat(P).sort((x, y) => x.a - y.a);
}
function mdInline(s) {
  const rtl = isRtl(s);
  let t = String(s ?? '').replace(/[\uE000-\uE02F]/g, '').replace(/\[\[([A-Dأبجد]):([^\]]+)\]\]/g, (m, k, w) => `\uE002${w}${String.fromCharCode(0xE020 + U_KEYS.indexOf(k))}`);
  t = t.replace(/\*\*(.+?)\*\*/g, '\uE000$1\uE001').replace(/(^|[^*\w])\*(?!\s)([^*\n]+?)\*(?!\*)/g, '$1\uE004$2\uE005');
  if (rtl) t = t.replace(/→/g, '←');
  const S = rtl ? laSpans(t) : arSpans(t); const words = (x) => t.slice(x.a, x.z).trim().split(/\s+/).length; // potongan ≥ 2 kata dibuat blok utuh (.lg) supaya tidak terputus lalu bersambung di sisi yang salah
  const open = (x) => (rtl ? `<bdi${words(x) > 1 ? ' class="lg"' : ''} dir="ltr">` : `<bdi class="arw${words(x) > 1 ? ' lg' : ''}" lang="ar" dir="rtl">`);
  const want = []; let on = []; let out = ''; let buf = '';
  const flush = () => { if (!buf) return; for (let i = on.length; i < want.length; i++) { out += want[i] === 'u' ? '<u class="ls-u">' : `<${want[i]}>`; on.push(want[i]); } out += esc(buf); buf = ''; };
  const shut = (n) => { flush(); while (on.length > n) out += `</${on.pop()}>`; };
  let k = 0;
  for (let i = 0; i <= t.length; i++) {
    if (S[k] && i === S[k].z) { shut(0); out += '</bdi>'; k++; }
    if (i === t.length) break;
    if (S[k] && i === S[k].a) { shut(0); out += open(S[k]); }
    let c = t[i];
    if (!mkIs(c)) { if (!rtl && S[k] && i > S[k].a) { if (c === '→') c = '←'; else if (c === '?') c = '؟'; } buf += c; continue; }
    if (c === '\uE000' || c === '\uE002' || c === '\uE004') { flush(); want.push(c === '\uE000' ? 'b' : c === '\uE002' ? 'u' : 'i'); continue; }
    flush(); if (c >= '\uE020') out += `<sub>${U_KEYS[c.charCodeAt(0) - 0xE020]}</sub>`;
    want.pop(); shut(want.length);
  }
  shut(0);
  return out;
}
const isRtl = (s) => { const m = String(s || '').replace(/\[\[[^:\]]+:/g, '').match(/\p{L}/u); return !!m && AR_CH.test(m[0]) && arShare(s) > 0.6; };
const dirCls = (s) => (isRtl(s) ? ' class="arx" dir="rtl"' : ' dir="ltr"');
/* teks bebas berbahasa Indonesia yang memuat Arab (pembahasan, petunjuk, tujuan soal) */
const mixT = (s) => (AR_CH.test(String(s ?? '')) ? `<span class="mixt${isRtl(s) ? ' ar-l' : ''}" dir="${isRtl(s) ? 'rtl' : 'ltr'}" data-noi18n>${mdInline(s)}</span>` : esc(s));
function mdTable(rows) {
  const cells = (r) => r.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
  const body = rows.filter((r) => !/^\|[\s:|-]+\|?$/.test(r));
  if (!body.length) return '';
  const [h, ...rest] = body.map(cells);
  // kolom Arab = mayoritas isinya Arab. Dua kolom Arab pertama berurutan (mubtada' + khabar, mufrad + jamak, salah + benar) dibaca dari kanan, jadi tabelnya ikut dari kanan.
  const arCol = h.map((_, k) => { const v = rest.map((r) => r[k] || '').filter(Boolean); return v.length > 0 && v.filter(isRtl).length >= v.length * 0.6; });
  const rtl = h.every((c) => !c || isRtl(c)) || (arCol[0] && arCol[1]);
  const at = (c, k) => { const r = isRtl(c); const cl = [r ? 'arx' : '', arCol[k] ? 't-ar' : ''].filter(Boolean).join(' '); return `${cl ? ` class="${cl}"` : ''} dir="${r ? 'rtl' : 'ltr'}"`; };
  return `<div class="tbl-wrap ls-tbl"${rtl ? ' dir="rtl"' : ''}><table class="tbl"><thead><tr>${h.map((c, k) => `<th${at(c, k)}>${mdInline(c)}</th>`).join('')}</tr></thead><tbody>${rest.map((r) => `<tr>${r.map((c, k) => `<td${at(c, k)}>${mdInline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const BOX = { tujuan: ['🎯', 'Target belajar'], tip: ['💡', 'Strategi'], awas: ['⚠️', 'Jebakan yang sering terjadi'] };
function mdCek(lines, lang, base) {
  const items = []; let cur = null;
  lines.forEach((raw) => {
    const t = raw.trim(); if (!t) { cur = null; return; }
    const k = t[0]; const v = t.slice(1).trim();
    if (k === '?') { cur = { q: v, o: [], ex: '' }; items.push(cur); } else if (!cur) { /* abaikan */ } else if (k === '*' || k === '+') cur.o.push({ t: v, ok: k === '+' }); else if (k === '>') cur.ex += (cur.ex ? ' ' : '') + v;
  });
  const keys = lang === 'ar' ? ['أ', 'ب', 'ج', 'د'] : ['A', 'B', 'C', 'D'];
  return `<div class="ls-cek"><div class="ls-cek-h">✅ Cek pemahaman <small>pilih jawaban, penjelasan muncul setelahnya</small></div>${items.map((it, n) => `<div class="ls-ci" data-ci="${base + n}"><p class="ls-cq"${dirCls(it.q)}><b>${base + n + 1}.</b> ${mdInline(it.q)}</p>
    <div class="ls-co"${it.o.length && it.o.every((o) => isRtl(o.t)) ? ' dir="rtl"' : ''}>${it.o.map((o, i) => `<button type="button" class="ls-opt${isRtl(o.t) ? ' arx' : ''}" data-ok="${o.ok ? 1 : 0}" dir="${isRtl(o.t) ? 'rtl' : 'ltr'}"><span class="k">${keys[i] || i + 1}</span><span>${mdInline(o.t)}</span></button>`).join('')}</div>
    <div class="ls-ce hidden"${dirCls(it.ex)}>${mdInline(it.ex)}</div></div>`).join('')}</div>`;
}
function mdLesson(src, lang, opt = {}) {
  const lines = String(src || '').replace(/\r/g, '').split('\n');
  const toc = []; let i = 0; let cekN = 0; let secCek = false; let slots = 0;
  const slot = () => { if (!opt.latih || !toc.length || secCek) return ''; slots++; return '<div class="ls-latih-slot"></div>'; }; // latihan langsung di akhir tiap bagian
  const STOP = /^(:::|## |### |\||[-*] |\d+[.)] )/;
  const parse = (inBox) => {
    let out = '';
    while (i < lines.length) {
      const t = lines[i].trim();
      if (inBox && t === ':::') { i++; return out; }
      if (!t) { i++; continue; }
      let m;
      if ((m = t.match(/^:::(\w+)$/))) {
        i++;
        if (m[1] === 'cek') { secCek = true; const L = []; while (i < lines.length && lines[i].trim() !== ':::') L.push(lines[i++]); i++; const before = cekN; cekN += L.filter((x) => x.trim().startsWith('?')).length; out += mdCek(L, lang, before); } else { const b = BOX[m[1]] || ['📌', '']; out += `<div class="ls-box ls-${m[1]}"><div class="ls-box-h">${b[0]} ${b[1]}</div>${parse(true)}</div>`; }
        continue;
      }
      if (t.startsWith('## ')) { const h = t.slice(3); if (!inBox) { out += slot(); secCek = false; } const id = `ls${toc.length}`; toc.push([id, h]); out += `<h3 class="ls-h" id="${id}"${dirCls(h)}>${mdInline(h)}</h3>`; i++; continue; }
      if (t.startsWith('### ')) { out += `<h4 class="ls-h4"${dirCls(t.slice(4))}>${mdInline(t.slice(4))}</h4>`; i++; continue; }
      if (t.startsWith('|')) { const rows = []; while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(lines[i++].trim()); out += mdTable(rows); continue; }
      if (/^[-*] /.test(t) || /^\d+[.)] /.test(t)) {
        const ol = /^\d/.test(t); const re = ol ? /^\d+[.)] / : /^[-*] /; const it = [];
        while (i < lines.length && re.test(lines[i].trim())) it.push(lines[i++].trim().replace(re, ''));
        out += `<${ol ? 'ol' : 'ul'} class="ls-list"${it.every(isRtl) ? ' dir="rtl"' : ''}>${it.map((x) => `<li${dirCls(x)}>${mdInline(x)}</li>`).join('')}</${ol ? 'ol' : 'ul'}>`; continue;
      }
      const buf = []; while (i < lines.length && lines[i].trim() && !STOP.test(lines[i].trim())) buf.push(lines[i++].trim());
      out += buf.length > 1 ? `<p class="ls-lines">${buf.map((x) => `<span${dirCls(x)}>${mdInline(x)}</span>`).join('')}</p>` : `<p${dirCls(buf[0])}>${mdInline(buf[0])}</p>`;
    }
    return out;
  };
  let html = parse(false); html += slot();
  return { html, toc, cek: cekN, slots };
}
function bindCek(root, onAnswer) {
  $$('.ls-ci', root).forEach((ci) => {
    $$('.ls-opt', ci).forEach((b) => {
      b.onclick = () => {
        if (ci.classList.contains('done')) return;
        ci.classList.add('done'); b.classList.add('pick', b.dataset.ok === '1' ? 'right' : 'wrong');
        $$('.ls-opt', ci).forEach((x) => { if (x.dataset.ok === '1') x.classList.add('right'); x.disabled = true; });
        const ex = $('.ls-ce', ci); if (ex && ex.textContent.trim()) ex.classList.remove('hidden');
        onAnswer && onAnswer(Number(ci.dataset.ci), b.dataset.ok === '1');
      };
    });
  });
}

/* =====================================================================
   1. HALAMAN MATERI PER SET LATIHAN
   ===================================================================== */
route(/^\/prep\/lesson\/(\d+)$/, async (id) => {
  if (!needStudent()) return;
  shell('prep', spinner());
  const [, d] = await Promise.all([loadMe(), rpc('lab_prep_lesson', { p_token: S.token, p_unit: Number(id) })]);
  const u = d.unit; const st = d.stats || {}; const lang = u.lang; const ar = lang === 'ar'; const B = BANDS[u.level] || {}; const sec = SECTION[u.section] || SECTION.structure; const E = examName(lang);
  const L = mdLesson(u.lesson || '', lang, { latih: true }); const key = `lab_lesson_${u.id}`;
  const got = {}; let read = lessonRead(u.id) || Number(st.tries) > 0;
  const steps = [['1', 'Pelajari materi', 'on'], ['2', `Kuis latihan · ${u.qcount} soal`, st.passed ? 'done' : ''], ['3', 'Simulasi & Ujian patokan', '']];
  shell('prep', `<div class="crumb"><a href="#/prep/${lang}">Persiapan ${E}</a> › Jenjang ${esc(B.name || u.level)} › ${esc(sec.id)}</div>
    <section class="hero lsn-hero b${u.level}">${WAVE}<div class="lsn-hero-in">
      <div class="lsn-ic">${sec.ic}</div>
      <div style="flex:1;min-width:240px"><div class="row mb8"><span class="chip" style="background:rgba(255,255,255,.18);color:#fff">${E} · ${esc(sec.id)}</span>${cefrChip(B.cefr || 'A2', 'Target')}<span class="chip" style="background:rgba(255,255,255,.18);color:#fff">Jenjang ${esc(B.name || '')}</span></div>
        <h1 class="mb0 ${ar ? 'ar-inline' : ''}" dir="auto">${esc(u.title)}</h1>${u.title_id ? `<div class="lsn-sub">${esc(u.title_id)}</div>` : ''}
        ${u.summary ? `<p class="lsn-sum">${mixT(u.summary)}</p>` : ''}
        <div class="row mt8"><a class="btn pz-go" href="#/present/${lang}/set-${u.id}">🎬 Presentasikan</a><a class="btn pz-go ghost2" href="#/susun/${lang}/${u.level}">🧩 Satu level</a><small style="color:rgba(255,255,255,.8)">Slide otomatis dari panduan materi ini untuk TV lab</small></div></div>
      <div class="lsn-stat"><div><b>${num(st.tries || 0)}</b><small>kali kuis</small></div><div><b>${st.best != null ? num(st.best) : '–'}</b><small>nilai terbaik</small></div><div>${starsHTML(st.stars || 0)}<small>bintang</small></div></div></div></section>
    <div class="lsn-steps">${steps.map(([n, t, c]) => `<div class="lsn-step ${c}"><span>${c === 'done' ? '✓' : n}</span>${esc(t)}</div>`).join('<i class="lsn-arr">›</i>')}</div>
    <div class="lsn-sib">${(d.siblings || []).map((s) => `<a class="${s.id === u.id ? 'on' : ''}" href="#/prep/lesson/${s.id}">${SECTION[s.section]?.ic || ''} ${esc(SECTION[s.section]?.id || '')}${lessonRead(s.id) ? ' <small>✓</small>' : ''}</a>`).join('')}</div>
    <div class="lsn">
      <aside class="lsn-toc no-print"><div class="lsn-toc-in"><b>Isi materi</b>${L.toc.map(([tid, h]) => `<a href="javascript:void(0)" data-to="${tid}"${dirCls(h)}>${mdInline(h)}</a>`).join('')}
        ${L.cek ? `<div class="lsn-prog"><div class="row between"><small>Cek pemahaman</small><small id="lsCnt">0/${L.cek}</small></div><div class="bar"><i id="lsBar" style="width:0"></i></div></div>` : ''}
        <a class="btn w100 mt8" href="#lsCta" data-to="lsCta" data-cta>Ke kuis ↓</a></div></aside>
      <article class="card lsn-body" data-noi18n lang="id">${u.lesson ? L.html : `<div class="ls-box ls-tip"><div class="ls-box-h">💡 Strategi</div><p>${mixT(u.guide || 'Materi untuk set ini sedang disiapkan. Baca petunjuk di halaman kuis.')}</p></div>`}
        ${u.lesson && u.guide ? `<div class="ls-box ls-tip"><div class="ls-box-h">📌 Ringkasan strategi</div><p${dirCls(u.guide)}>${mdInline(u.guide)}</p></div>` : ''}</article>
    </div>
    <div class="card lsn-cta" id="lsCta"><div class="lsn-cta-ic">📝</div><div style="flex:1;min-width:240px"><h3 class="mb0">Siap mengerjakan kuis?</h3>
      <p class="muted mb0">Kuis berisi <b>${u.qcount} soal</b> ${esc(sec.id.toLowerCase())} yang memakai materi di atas. Nilai, bintang, dan pembahasan langsung keluar setelah dikumpulkan. Kerjakan setelah kamu paham targetnya.</p>
      <label class="check mt8"><input type="checkbox" id="lsRead" ${read ? 'checked' : ''}> Saya sudah membaca materi ini${L.cek ? ' dan mencoba cek pemahaman' : ''}</label></div>
      <div class="col" style="min-width:200px"><a class="btn ${read ? '' : 'disabled'}" id="lsGo" href="#/unit/${u.id}">Saya siap → mulai kuis</a><a class="btn ghost" href="#/present/${lang}/set-${u.id}">🎬 Presentasikan materi ini</a><a class="btn ghost" href="#/prep/${lang}">Kembali ke peta</a></div></div>`);
  const go2 = $('#lsGo'); const cb = $('#lsRead');
  const setRead = (v) => { read = v; lsSet(key, v ? '1' : null); go2.classList.toggle('disabled', !v); };
  cb.onchange = () => setRead(cb.checked);
  go2.addEventListener('click', (e) => { if (!read) { e.preventDefault(); toast('Centang dulu "Saya sudah membaca materi ini".'); cb.parentElement.classList.add('pulse'); setTimeout(() => cb.parentElement.classList.remove('pulse'), 1200); } });
  $$('[data-to]').forEach((a) => { a.onclick = (e) => { e.preventDefault(); const t = document.getElementById(a.dataset.to); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
  bindCek($('.lsn-body'), (n) => {
    got[n] = 1; const c = Object.keys(got).length; const el = $('#lsCnt'); if (el) el.textContent = `${c}/${L.cek}`; const bar = $('#lsBar'); if (bar) bar.style.width = `${Math.round((c * 100) / L.cek)}%`;
    if (c === L.cek && !cb.checked) { cb.checked = true; setRead(true); toast('Cek pemahaman selesai. Kuis siap dikerjakan.', 'ok'); }
  });
  loadPustaka(lang).then((P) => fillLatih($('.lsn-body'), lang, { kind: 'set', skill: u.section, level: u.level }, P)).catch(() => {}); // latihan langsung tiap bagian
  if ('IntersectionObserver' in window && L.toc.length) {
    const links = $$('.lsn-toc [data-to^="ls"]');
    const io = new IntersectionObserver((es) => { es.forEach((en) => { if (en.isIntersecting) links.forEach((l) => l.classList.toggle('on', l.dataset.to === en.target.id)); }); }, { rootMargin: '-20% 0px -70% 0px' });
    L.toc.forEach(([tid]) => { const h = document.getElementById(tid); if (h) io.observe(h); });
  }
});

/* =====================================================================
   2. TAB "UJIAN PATOKAN" DI HALAMAN PERSIAPAN
   ===================================================================== */
const BENCH_TIME0 = { listening: 1200, structure: 900, reading: 1500 };
const benchRules = (lang) => [
  'Ujian hanya bisa dimulai saat pengawas membuka sesi dan membacakan <b>kode ujian</b>.',
  'Satu kali kesempatan per sesi. Ujian ulang hanya dibuka pengawas.',
  'Tiga bagian berurutan: Menyimak → Struktur → Bacaan. Setiap bagian punya waktu sendiri; bagian yang sudah ditutup <b>tidak bisa dibuka lagi</b>.',
  'Audio menyimak diputar <b>satu kali</b> saja, seperti tes resmi. Baca pilihan jawaban sebelum menekan Putar.',
  'Ujian berjalan di layar penuh. Keluar dari layar penuh atau berpindah jendela dicatat dan dilaporkan ke pengawas.',
  'Jawaban tersimpan otomatis. Jika komputer mati, masuk lagi dengan kode yang sama untuk melanjutkan; waktu tetap berjalan.',
  `Soal ujian diambil dari bank soal khusus, berbeda dari soal latihan. Pembahasan baru dibuka setelah pengawas mengizinkan.`,
  `Skor ${examName(lang)} 310–677 per bagian 31–68, dengan bobot sesuai tingkat kesulitan soal, lalu dipetakan ke level CEFR.`
];
function benchTab(el, lang, b) {
  const E = examName(lang); const T0 = { ...BENCH_TIME0, ...(b.time || {}) }; const bank = b.bank || {};
  const tot = SEC_ORDER.reduce((s, k) => s + Number(T0[k] || 0), 0); const nq = SEC_ORDER.reduce((s, k) => s + Number(bank[k] || 0), 0);
  const status = !b.open ? `<div class="bx-stat off"><div class="ic">🔒</div><div><b>Sesi ujian belum dibuka</b><p class="mb0">Ujian Patokan dikerjakan bersama di laboratorium. Pengawas membuka sesi dan memberikan kode ujian. Sambil menunggu, selesaikan materi dan kuis tiap jenjang, lalu coba simulasi latihan.</p></div></div>`
    : b.done ? `<div class="bx-stat done"><div class="ic">✅</div><div><b>Kamu sudah mengikuti Ujian Patokan sesi ini</b><p class="mb0">Lihat laporan nilaimu di riwayat di bawah. Ujian ulang hanya bisa dibuka pengawas.</p></div></div>`
      : `<div class="bx-stat on"><div class="ic">🟢</div><div style="flex:1"><b>Sesi ujian sedang dibuka</b><p class="mb0">Sampai pukul ${esc(new Date(b.until).toLocaleTimeString('id-ID', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }))} WIB. ${b.in_progress ? 'Ujianmu belum selesai. Masuk lagi untuk melanjutkan.' : 'Siapkan headset, lalu masuk ruang ujian.'}</p></div><a class="btn white" href="#/bench/${lang}">${b.in_progress ? 'Lanjutkan ujian →' : 'Masuk ruang ujian →'}</a></div>`;
  const hist = b.history || [];
  el.innerHTML = `${status}
    <div class="grid g2 mt16"><div class="card"><div class="card-h"><h3>🎓 Format Ujian Patokan ${E}</h3><small>${nq} soal · ${Math.round(tot / 60)} menit</small></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Bagian</th><th class="num">Soal</th><th class="num">Waktu</th><th>Skala</th></tr></thead><tbody>${SEC_ORDER.map((k) => `<tr><td>${SECTION[k].ic} ${esc(SECTION[k].id)}<br><small class="muted">${esc(SECTION[k].en)}</small></td><td class="num">${num(bank[k] || 0)}</td><td class="num">${Math.round(T0[k] / 60)} mnt</td><td>31–68</td></tr>`).join('')}<tr><td><b>Total</b></td><td class="num"><b>${nq}</b></td><td class="num"><b>${Math.round(tot / 60)} mnt</b></td><td><b>310–677</b></td></tr></tbody></table></div>
      <p class="muted mt8 mb0" style="font-size:13.5px">Berbeda dengan <b>simulasi latihan</b> (bisa diulang, soal dari bank simulasi), Ujian Patokan dipakai sebagai <b>nilai resmi lab</b>: diawasi, sekali kerja, dan soalnya dari bank khusus yang mencakup jenjang Menengah sampai Mahir.</p></div>
      <div class="card"><h3>📋 Tata tertib</h3><ol class="steps">${benchRules(lang).map((x) => `<li>${x}</li>`).join('')}</ol></div></div>
    <div class="card mt16"><div class="card-h"><h3>Riwayat Ujian Patokan</h3>${b.best ? `<span>Skor terbaik <b style="font-size:18px">${num(b.best)}</b> ${cefrChip(cefrFromScore(Number(b.best)))}</span>` : ''}</div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Waktu</th>${SEC_ORDER.map((s) => `<th class="num">${esc(SECTION[s].id)}</th>`).join('')}<th class="num">Skor</th><th>CEFR</th><th></th></tr></thead><tbody>
      ${hist.map((h) => `<tr><td>${fmtDT(h.at)}</td>${SEC_ORDER.map((k) => { const x = h.sections?.[k]; return `<td class="num">${x ? `${x.scaled} <small class="muted">(${x.correct}/${x.total})</small>` : '–'}</td>`; }).join('')}<td class="num"><b>${num(h.total)}</b></td><td>${h.cefr ? cefrChip(h.cefr) : ''}</td><td style="white-space:nowrap"><a class="btn ghost sm" href="#/bench/report/${h.id}">🖨️ Laporan</a> <a class="btn ghost sm" href="#/profile/certs">🎓 Sertifikat</a></td></tr>`).join('') || '<tr><td colspan="7" class="empty">Belum pernah mengikuti Ujian Patokan.</td></tr>'}</tbody></table></div>
      <small class="muted">Setiap Ujian Patokan yang sah menerbitkan sertifikat skor ${E} dengan nomor verifikasi. Lihat dan cetak di Profil › Sertifikat.</small></div>`;
}

/* =====================================================================
   3. RUANG UJIAN
   ===================================================================== */
const secText = {
  listening: (lang) => [`Setiap materi simakan hanya bisa diputar <b>satu kali</b>. Baca pertanyaan dan pilihan sebelum menekan ▶ Putar.`, 'Pakai headset dan atur volume sebelum mulai. Jika audio gagal diputar, angkat tangan dan lapor pengawas.', 'Kamu boleh berpindah antarsoal di bagian ini selama waktunya masih ada.'],
  structure: (lang) => ['Soal melengkapi: pilih bentuk yang tepat untuk bagian kosong.', `Soal mencari kesalahan: pilih SATU bagian bergaris bawah (${lang === 'ar' ? 'أ ب ج د' : 'A B C D'}) yang salah.`, 'Tentukan dulu subjek dan kata kerja (atau kedudukan i‘rab), baru lihat pilihannya.'],
  reading: () => ['Teks bacaan tampil di kiri, soal di kanan.', 'Baca pertanyaan dulu, lalu cari kata kuncinya di teks.', 'Soal "merujuk pada" dan "arti kata" dijawab dari kalimat di sekitarnya.']
};
route(/^\/bench\/(ar|en)$/, async (lang) => {
  if (!needStudent()) return;
  shell('prep', spinner());
  const [me, map] = await Promise.all([loadMe(true), rpc('lab_course_map', { p_token: S.token, p_lang: lang, p_track: 'prep' })]);
  const b = map.bench || {}; const E = examName(lang);
  const who = `${esc(me.full_name)}${me.stambuk ? ` · ${esc(me.stambuk)}` : ''}${me.rombel || me.kelas ? ` · Kelas ${esc(me.rombel || me.kelas)}` : ''}`;
  const blocked = !b.open ? 'Sesi ujian belum dibuka pengawas.' : b.done ? 'Kamu sudah mengikuti Ujian Patokan pada sesi ini.' : '';
  shell('prep', `<div class="crumb"><a href="#/prep/${lang}/bench">Persiapan ${E}</a> › Ujian Patokan</div>
    <div class="bx-pre"><div class="card bx-pre-c"><div class="row" style="gap:16px"><div class="bx-seal">🎓</div><div><small class="muted">RUANG UJIAN</small><h2 class="mb0">Ujian Patokan ${E}</h2><div class="muted">${who}</div></div></div>
      <div class="bx-meta">${SEC_ORDER.map((k, i) => `<div><span>${i + 1}</span><b>${SECTION[k].ic} ${esc(SECTION[k].id)}</b><small>${num(b.bank?.[k] || 0)} soal · ${Math.round(Number((b.time || BENCH_TIME0)[k]) / 60)} menit</small></div>`).join('')}</div>
      <h4 class="mt16">Tata tertib</h4><ol class="steps">${benchRules(lang).map((x) => `<li>${x}</li>`).join('')}</ol>
      <h4 class="mt16">🔒 Mode ujian terkunci</h4>${kunciRulesHTML('Ujian Patokan')}
      ${blocked ? `<div class="bx-stat off mt16"><div class="ic">🔒</div><div><b>${esc(blocked)}</b><p class="mb0">Kembali ke halaman persiapan dan tunggu arahan pengawas.</p></div></div><a class="btn ghost mt16" href="#/prep/${lang}/bench">Kembali</a>`
        : `<label class="check mt16"><input type="checkbox" id="bxAgree"> Saya sudah membaca tata tertib, memakai headset, dan siap mengerjakan dengan jujur.</label>
      <div class="bx-pin mt16"><label class="f">Kode ujian dari pengawas<input class="inp" id="bxPin" maxlength="12" autocomplete="off" spellcheck="false" placeholder="mis. K7Q2MD"></label>
        <button class="btn" id="bxStart">${b.in_progress ? 'Lanjutkan ujian →' : 'Mulai ujian →'}</button></div>
      <small class="muted">Waktu bagian pertama langsung berjalan setelah kamu menekan "Mulai bagian" di layar berikutnya.</small>`}</div></div>`);
  if (blocked) return;
  const pin = $('#bxPin'); pin.oninput = () => { pin.value = pin.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); };
  pin.onkeydown = (e) => { if (e.key === 'Enter') $('#bxStart').click(); };
  $('#bxStart').onclick = async (e) => {
    if (!$('#bxAgree').checked) return toast('Centang dulu pernyataan kesiapan.', 'bad');
    if (pin.value.length < 4) return toast('Masukkan kode ujian dari pengawas.', 'bad');
    e.target.disabled = true; e.target.textContent = 'Membuka…';
    goFull();
    try { const data = await rpc('lab_bench_start', { p_token: S.token, p_lang: lang, p_pin: pin.value }); benchRun(data, me); }
    catch (er) { e.target.disabled = false; e.target.textContent = 'Mulai ujian →'; exitFull(); toast(errMsg(er), 'bad'); }
  };
});
function goFull() { kunciFull(); } // layar penuh + kunci keyboard (kunci.js)
function exitFull() { kunciExitFull(); }
const BX = { ignoreUntil: 0, off: null };
const bxKeys = (lang) => (lang === 'ar' ? ['أ', 'ب', 'ج', 'د', 'هـ'] : ['A', 'B', 'C', 'D', 'E']);

function benchRun(data, me) {
  if (BX.off) BX.off();
  const lang = data.lang; const ar = lang === 'ar'; const E = examName(lang);
  const skew = Date.parse(data.now) - Date.now(); const now = () => Date.now() + skew;
  const B = S.bench = { data, ans: {}, flag: {}, plays: {}, blur: 0, fs: 0, lk: 0, si: 0, phase: 'intro', idx: 0, left: {}, end: 0, dirty: false, lastSave: 0, saving: false, saveErr: false, done: false };
  B.secs = SEC_ORDER.map((k) => {
    const gis = data.groups.map((g, i) => (g.unit.section === k ? i : -1)).filter((i) => i >= 0);
    return { k, gis, qs: gis.flatMap((gi) => data.groups[gi].questions.map((q) => ({ ...q, gi }))) };
  }).filter((s) => s.qs.length);
  B.secs.forEach((s) => { B.left[s.k] = Number(data.times?.[s.k]) || BENCH_TIME0[s.k]; });
  const dr = data.draft;
  if (dr) {
    const s = dr.state || {}; B.ans = dr.answers || {}; B.flag = s.flag || {}; B.plays = s.plays || {}; B.blur = s.blur || 0; B.fs = s.fs || 0; B.lk = s.lk || 0;
    B.si = Math.min(Number(s.si) || 0, B.secs.length); B.phase = s.phase === 'run' ? 'run' : 'intro'; B.left = { ...B.left, ...(s.left || {}) };
    if (B.phase === 'run' && dr.at) { const k = B.secs[B.si]?.k; if (k) B.left[k] = Math.max(0, B.left[k] - (Date.parse(data.now) - Date.parse(dr.at)) / 1000); }
  }
  // batas waktu total dari saat ujian dimulai (+5 menit jeda), agar muat ulang halaman tidak menambah waktu
  const budget = Object.values(data.times || BENCH_TIME0).reduce((a, x) => a + Number(x), 0) + 300 - (Date.parse(data.now) - Date.parse(data.started_at)) / 1000;
  let over = B.secs.slice(B.si).reduce((a, s) => a + B.left[s.k], 0) - budget;
  for (const s of B.secs.slice(B.si)) { if (over <= 0) break; const t = Math.min(B.left[s.k], over); B.left[s.k] -= t; over -= t; }
  if (B.phase === 'run' && B.secs[B.si]) B.end = now() + B.left[B.secs[B.si].k] * 1000;
  S.practice = { active: true, done: false, bench: true, leaveMsg: 'Ujian belum dikumpulkan. Keluar sekarang? Jawaban tersimpan, tetapi waktu ujian tetap berjalan.' };

  const curSec = () => B.secs[B.si]; const secLeft = () => (B.phase === 'run' ? Math.max(0, (B.end - now()) / 1000) : B.left[curSec()?.k] || 0);
  const state = () => { const left = { ...B.left }; if (B.phase === 'run' && curSec()) left[curSec().k] = Math.round(secLeft()); return { si: B.si, phase: B.phase, left, plays: B.plays, flag: B.flag, blur: B.blur, fs: B.fs, lk: KUNCI.cur ? KUNCI.cur.count() : B.lk }; };
  const saveDot = () => { const el = $('#bxSave'); if (el) el.innerHTML = B.saveErr ? '<span class="bad">⚠ Belum tersimpan · periksa koneksi</span>' : B.lastSave ? `✓ Tersimpan ${new Date(B.lastSave).toLocaleTimeString('id-ID', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : 'Simpan otomatis aktif'; };
  const save = async () => {
    if (B.saving || B.done) return; B.saving = true; B.dirty = false;
    try { await rpc('lab_bench_save', { p_token: S.token, p_attempt: data.attempt_id, p_answers: B.ans, p_state: state() }); B.lastSave = Date.now(); B.saveErr = false; }
    catch (e) { B.dirty = true; B.saveErr = true; if (/SESSION_INVALID|ALREADY_SUBMITTED/.test(e.message || '')) handleErr(e); }
    B.saving = false; saveDot();
  };
  const top = () => `<div class="bx-top"><div class="bx-top-in"><div class="bx-ttl"><b>Ujian Patokan ${E}</b><small>${esc(me.full_name)}</small></div>
      <div class="bx-steps">${B.secs.map((s, i) => `<span class="${i < B.si ? 'done' : i === B.si ? 'on' : ''}">${i < B.si ? '✓' : SECTION[s.k].ic} ${esc(SECTION[s.k].id)}</span>`).join('')}</div>
      <span class="spacer"></span><small class="bx-save" id="bxSave"></small>${B.phase === 'run' ? `<span class="timer bx-timer" id="bxTimer">${fmtDur(Math.round(secLeft()))}</span><button class="btn ok sm" id="bxNext">${B.si < B.secs.length - 1 ? 'Selesai bagian ini →' : 'Kumpulkan ujian'}</button>` : ''}</div></div>`;

  const draw = () => {
    if (B.si >= B.secs.length) return submit(true);
    const s = curSec();
    if (B.phase === 'intro') {
      shell('prep', `${top()}<div class="card bx-intro"><small class="muted">BAGIAN ${B.si + 1} DARI ${B.secs.length}</small><h1 class="mb0">${SECTION[s.k].ic} ${esc(SECTION[s.k].id)}</h1><div class="muted ${ar ? 'ar-inline' : ''}">${esc(SECTION[s.k][lang] || SECTION[s.k].en)}</div>
        <div class="bx-meta mt16"><div><b>${s.qs.length}</b><small>soal</small></div><div><b>${fmtDur(Math.round(B.left[s.k]))}</b><small>waktu bagian ini</small></div><div><b>${s.gis.length}</b><small>${s.k === 'listening' ? 'materi simakan' : s.k === 'reading' ? 'teks bacaan' : 'kelompok soal'}</small></div></div>
        <ol class="steps mt16">${secText[s.k](lang).map((x) => `<li>${x}</li>`).join('')}</ol>
        ${B.left[s.k] <= 0 ? '<div class="bx-stat off"><div class="ic">⌛</div><div><b>Waktu bagian ini sudah habis.</b><p class="mb0">Lanjutkan ke bagian berikutnya.</p></div></div>' : ''}
        <button class="btn lg mt16" id="bxGo">${B.left[s.k] <= 0 ? 'Lanjut →' : 'Mulai bagian ini →'}</button></div>`);
      saveDot();
      $('#bxGo').onclick = () => {
        goFull();
        if (B.left[s.k] <= 0) { B.si++; B.phase = 'intro'; save(); return draw(); }
        B.phase = 'run'; B.end = now() + B.left[s.k] * 1000; B.idx = 0; save(); draw();
      };
      return;
    }
    shell('prep', `${top()}<div class="practice bx-run mt16"><div class="col" id="bxL"></div><div class="col" id="bxQ"></div></div>`);
    saveDot(); $('#bxNext').onclick = () => endSection(false); B.gi = -1; drawQ();
  };
  const panel = (gi) => {
    const s = curSec(); const u = data.groups[gi].unit; const n = s.gis.indexOf(gi);
    const head = `<div class="row between"><b>${s.k === 'listening' ? 'Materi simakan' : s.k === 'reading' ? 'Teks bacaan' : 'Kelompok soal'} ${n + 1} dari ${s.gis.length}</b><small class="muted">${esc(u.title_id || '')}</small></div>`;
    if (s.k === 'reading' && u.passage) return `${head}<div class="card passage"><div class="card-h"><h3 class="${ar ? 'ar-inline' : ''}" dir="auto">📖 ${esc(u.title)}</h3></div><div class="ptext ${ar ? 'ar' : ''}" dir="${ar ? 'rtl' : 'ltr'}">${esc(u.passage).split(/\n\s*\n/).map((x) => `<p>${x.replace(/\n/g, '<br>')}</p>`).join('')}</div></div>`;
    if (s.k === 'listening') {
      const used = Number(B.plays[gi] || 0) > 0; const has = ttsFiles(u).length || u.tts;
      return `${head}<div class="player"><div class="audiobox tts bx-aud"><div class="aud-ic">🎧</div><div class="aud-t">${used ? 'Audio sudah diputar' : 'Audio simakan · diputar satu kali'}</div>
        ${has ? `<button class="btn white lg" id="bxPlay" ${used ? 'disabled' : ''}>${used ? '✓ Sudah diputar' : '▶ Putar audio'}</button>` : '<p style="color:#BFD4FB">Materi ini dibacakan pengawas. Angkat tangan jika belum dibacakan.</p>'}
        <small class="tts-st" id="bxAudSt">${used ? 'Kamu tetap bisa menjawab soalnya sampai waktu bagian habis.' : 'Baca soal dan pilihan di kanan sebelum memutar.'}</small></div></div>
        <div class="card soft" style="padding:12px 14px;font-size:14px">Jika audio terputus karena gangguan teknis, lapor pengawas. Putaran yang gagal di awal tidak dihitung.</div>`;
    }
    return `${head}<div class="card sec-intro"><div class="row"><span class="sic big">${SECTION.structure.ic}</span><div><h3 class="mb0">${esc(SECTION.structure.id)}</h3><small class="${ar ? 'ar-inline' : 'muted'}">${esc(SECTION.structure[lang])}</small></div></div><ul class="steps mt8">${secText.structure(lang).map((x) => `<li>${x}</li>`).join('')}</ul></div>`;
  };
  const bindPanel = (gi) => {
    const btn = $('#bxPlay'); if (!btn) return;
    btn.onclick = () => {
      if (B.plays[gi]) return;
      const u = data.groups[gi].unit; const st = $('#bxAudSt'); const t0 = Date.now();
      B.plays[gi] = 1; B.dirty = true; save(); btn.disabled = true; btn.textContent = '🔊 Sedang diputar…'; st.textContent = 'Dengarkan baik-baik. Audio tidak bisa diulang.';
      const fin = (ok) => { if (S.bench !== B) return; btn.textContent = '✓ Sudah diputar'; st.textContent = ok === false ? 'Audio berhenti.' : 'Audio selesai. Lanjutkan menjawab.'; };
      const fail = () => { // gagal di awal: kembalikan kesempatan
        if (Date.now() - t0 < 4000) { B.plays[gi] = 0; B.dirty = true; btn.disabled = false; btn.textContent = '▶ Coba putar lagi'; st.textContent = 'Audio gagal diputar. Coba lagi atau lapor pengawas.'; } else fin(false);
      };
      const viaBrowser = () => speak(unveil(u.tts), { lang, rate: 1, onend: (done) => fin(done) }) || fail();
      const files = ttsFiles(u);
      if (files.length) playFiles(files, { onend: (done, why) => { if (why) { if (u.tts) viaBrowser(); else fail(); } else fin(done); } });
      else if (u.tts) viaBrowser(); else fail();
    };
  };
  const drawQ = () => {
    const s = curSec(); const q = s.qs[B.idx]; const keys = bxKeys(lang);
    if (B.gi !== q.gi) { B.gi = q.gi; $('#bxL').innerHTML = panel(q.gi); bindPanel(q.gi); }
    const n = s.qs.length; const answered = s.qs.filter((x) => B.ans[x.id] != null).length;
    $('#bxQ').innerHTML = `<div class="qcard bx-q"><div class="qtop"><b>Soal ${B.idx + 1} <span class="muted">dari ${n}</span></b><button class="btn ghost sm ${B.flag[q.id] ? 'on' : ''}" id="bxFlag">${B.flag[q.id] ? '🚩 Ditandai ragu' : '🏳️ Tandai ragu'}</button></div>
      <div class="bar" style="height:6px"><i style="width:${Math.round((answered * 100) / n)}%"></i></div>
      <div class="qprompt ${ar ? 'ar' : ''}">${fmtQ(q.prompt)}</div>
      <div class="opts">${q.options.map((o, i) => `<button class="opt ${ar ? 'ar' : ''} ${B.ans[q.id] === i ? 'sel' : ''}" data-i="${i}"><span class="k">${keys[i]}</span><span>${esc(o)}</span></button>`).join('')}</div>
      <div class="row between mt16"><button class="btn ghost" id="bxPrv" ${B.idx === 0 ? 'disabled' : ''}>← Sebelumnya</button>${B.idx < n - 1 ? '<button class="btn" id="bxNx">Berikutnya →</button>' : `<button class="btn ok" id="bxEnd">${B.si < B.secs.length - 1 ? 'Selesai bagian ini →' : 'Kumpulkan ujian'}</button>`}</div>
      <div class="palette">${s.qs.map((x, i) => `<button class="${B.ans[x.id] != null ? 'ans' : ''} ${i === B.idx ? 'cur' : ''} ${B.flag[x.id] ? 'flag' : ''}" data-j="${i}">${i + 1}</button>`).join('')}</div>
      <small class="muted" style="display:block;margin-top:10px">${answered}/${n} terjawab${Object.keys(B.flag).filter((k) => B.flag[k] && s.qs.some((x) => String(x.id) === k)).length ? ` · 🚩 ${Object.keys(B.flag).filter((k) => B.flag[k] && s.qs.some((x) => String(x.id) === k)).length} ditandai ragu` : ''} · tekan 1–4 untuk memilih, ← → untuk berpindah</small></div>`;
    $$('.opt', $('#bxQ')).forEach((b) => { b.onclick = () => { B.ans[q.id] = Number(b.dataset.i); B.dirty = true; drawQ(); }; });
    $$('.palette button', $('#bxQ')).forEach((b) => { b.onclick = () => { B.idx = Number(b.dataset.j); drawQ(); }; });
    $('#bxFlag').onclick = () => { B.flag[q.id] = !B.flag[q.id]; B.dirty = true; drawQ(); };
    const p = $('#bxPrv'); if (p) p.onclick = () => { B.idx--; drawQ(); };
    const nx = $('#bxNx'); if (nx) nx.onclick = () => { B.idx++; drawQ(); };
    const en = $('#bxEnd'); if (en) en.onclick = () => endSection(false);
  };
  const endSection = async (auto) => {
    if (B.phase !== 'run' || (B.ending && !auto)) return;
    const s = curSec(); const left = s.qs.filter((x) => B.ans[x.id] == null).length; const last = B.si === B.secs.length - 1; const si0 = B.si;
    if (!auto) {
      B.ending = true;
      const ok = await confirmBox(`${last ? 'Kumpulkan ujian sekarang?' : `Tutup bagian ${SECTION[s.k].id}? Bagian ini tidak bisa dibuka lagi.`}${left ? ` Masih ada ${left} soal yang belum dijawab.` : ''}`, last ? 'Kumpulkan' : 'Tutup bagian', !!left);
      B.ending = false; if (!ok || B.phase !== 'run' || B.si !== si0) return;
    } else { B.ending = false; $$('.modal-bg').forEach((m) => m.remove()); toast(`Waktu bagian ${SECTION[s.k].id} habis.`); }
    stopSpeak(); B.left[s.k] = auto ? 0 : Math.round(secLeft()); B.phase = 'intro'; B.si++; B.gi = -1;
    if (B.si >= B.secs.length) return submit(auto);
    save(); draw();
  };
  const submit = async () => {
    if (B.done || B.sending) return; B.sending = true; stopSpeak();
    shell('prep', `${top()}<div class="card bx-intro" style="text-align:center"><div style="font-size:44px">⏳</div><h2>Mengumpulkan jawaban…</h2><p class="muted">Jangan tutup halaman ini.</p></div>`);
    const meta = { blur: B.blur, fs_exit: B.fs, plays: Object.keys(B.plays).filter((k) => B.plays[k]).length, flags: Object.keys(B.flag).filter((k) => B.flag[k]).length, answered: Object.keys(B.ans).length };
    for (let t = 0; t < 4; t++) {
      try {
        const r = await rpc('lab_bench_submit', { p_token: S.token, p_attempt: data.attempt_id, p_answers: B.ans, p_meta: meta, p_duration: Math.round((now() - Date.parse(data.started_at)) / 1000) });
        B.done = true; S.practice.done = true; S.practice.active = false; stopTimers(); cleanup(); exitFull(); S.me = null; loadMe(true).catch(() => {});
        return benchResult(r, me);
      } catch (e) {
        if (/ALREADY_SUBMITTED/.test(e.message || '')) { B.done = true; S.practice.done = true; S.practice.active = false; stopTimers(); cleanup(); exitFull(); go(`/prep/${lang}/bench`); return; }
        if (/SESSION_INVALID/.test(e.message || '')) { S.practice.active = false; cleanup(); return handleErr(e); }
        await new Promise((res) => setTimeout(res, 1500 * (t + 1)));
      }
    }
    B.sending = false;
    shell('prep', `${top()}<div class="card bx-intro" style="text-align:center"><div style="font-size:44px">📡</div><h2>Belum terkirim</h2><p class="muted">Koneksi ke server terputus. Jawabanmu masih tersimpan di perangkat ini.</p><button class="btn" id="bxRetry">Kirim ulang</button></div>`);
    $('#bxRetry').onclick = () => submit();
  };
  // penghitung waktu & simpan otomatis
  S.timer = setInterval(() => {
    if (S.bench !== B || B.done) return;
    document.body.classList.toggle('bx-exam', live());
    if (B.phase === 'run') {
      const l = secLeft(); const el = $('#bxTimer'); if (el) { el.textContent = fmtDur(Math.ceil(l)); el.classList.toggle('low', l < 120); }
      if (l <= 0) endSection(true);
    }
    const t = Date.now(); if ((B.dirty && t - B.lastSave > 4000) || t - B.lastSave > 15000) save();
  }, 500);
  // pengawasan: pindah jendela & keluar layar penuh
  const live = () => S.bench === B && !B.done && S.practice && S.practice.active && /^#\/bench\/(ar|en)$/.test(location.hash);
  // pengawasan mode terkunci (kunci.js): pindah jendela/tab & keluar layar penuh dicatat, batas pelanggaran → kumpul otomatis
  const kc = kunciOn({ attempt: data.attempt_id, n: B.lk, live,
    onHit: (k, n) => { if (k === 'fs') B.fs++; else B.blur++; B.lk = n; B.dirty = true; save(); },
    onLimit: () => { toast('Batas keluar layar tercapai. Jawaban dikumpulkan otomatis.', 'bad'); submit(); } });
  const onKey = (e) => {
    if (!live() || B.phase !== 'run' || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || $('.modal-bg')) return;
    const s = curSec(); const q = s.qs[B.idx];
    if (/^[1-5]$/.test(e.key)) { const i = Number(e.key) - 1; if (i < q.options.length) { B.ans[q.id] = i; B.dirty = true; drawQ(); } }
    if (e.key === 'ArrowRight' && B.idx < s.qs.length - 1) { B.idx++; drawQ(); }
    if (e.key === 'ArrowLeft' && B.idx > 0) { B.idx--; drawQ(); }
  };
  const onCtx = (e) => { if (live()) e.preventDefault(); };
  const onCopy = (e) => { if (live()) e.preventDefault(); };
  document.addEventListener('keydown', onKey); document.addEventListener('contextmenu', onCtx); document.addEventListener('copy', onCopy);
  const cleanup = BX.off = () => {
    kc.off();
    document.removeEventListener('keydown', onKey); document.removeEventListener('contextmenu', onCtx); document.removeEventListener('copy', onCopy);
    document.body.classList.remove('bx-exam'); BX.off = null;
  };
  if (data.resumed) toast('Ujian dilanjutkan. Jawaban sebelumnya sudah dimuat.', 'ok');
  draw();
}
function benchResult(r, me) {
  const x = r.scaled || {}; const lang = r.lang; const E = examName(lang);
  const C = 2 * Math.PI * 58; const pct = Math.max(0, Math.min(1, (Number(x.total) - 310) / (677 - 310)));
  shell('prep', `<section class="hero">${WAVE}<div class="row" style="position:relative;gap:28px;align-items:center">
      <div class="ring sring"><svg width="140" height="140"><circle cx="70" cy="70" r="58" stroke="rgba(255,255,255,.2)" stroke-width="12" fill="none"/><circle cx="70" cy="70" r="58" stroke="#fff" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}" transform="rotate(-90 70 70)"/></svg><div class="v"><div><b style="color:#fff">${num(x.total)}</b><small style="color:#BFD4FB">skor ${E}</small></div></div></div>
      <div style="flex:1;min-width:240px"><div class="row mb8"><span class="chip" style="background:rgba(255,255,255,.16);color:#fff">Ujian Patokan ${E}</span>${cefrChip(x.cefr || 'A1')}</div>
        <h1 class="mb0">Ujian selesai. Barakallahu fiik!</h1><p style="color:#BFD4FB" class="mb0">${esc(CEFR[x.cefr]?.label || '')}. ${esc(CEFR[x.cefr]?.can || '')}</p></div></div></section>
    <div class="card mt16"><h3>Skor per bagian</h3>${SEC_ORDER.map((s) => { const v = x.sections?.[s]; return v ? `<div class="skillbar"><span>${SECTION[s].ic} ${esc(SECTION[s].id)} <small class="muted">${v.correct}/${v.total} benar</small></span><div class="bar"><i style="width:${Math.round(((v.scaled - 31) * 100) / 37)}%"></i></div><b>${v.scaled}</b></div>` : ''; }).join('')}
      <p class="muted mt8 mb0" style="font-size:13.5px">${r.locked ? '🔒 Pembahasan soal dikunci sampai pengawas membukanya, agar bank soal tetap bisa dipakai untuk santri lain.' : ''} Skor dihitung dengan bobot tingkat kesulitan soal, skala 31–68 per bagian, total = rata-rata × 10.</p></div>
    ${newBadgesHTML(r.badges || [])}
    <div class="row mt16"><a class="btn" href="#/bench/report/${r.attempt_id}">🖨️ Lihat & cetak laporan nilai</a><a class="btn ghost" href="#/prep/${lang}/bench">Kembali ke Persiapan ${E}</a></div>`);
  confetti();
}

/* =====================================================================
   4. LAPORAN NILAI (A4 potret)
   ===================================================================== */
function benchSheetHTML(o) {
  const E = examName(o.lang); const info = S.info || {}; const x = o; const cf = CEFR[x.cefr] || {};
  const lv = (s) => Object.entries(s?.by_level || {}).map(([l, v]) => `${esc(BANDS[l]?.name || l)} ${v[0]}/${v[1]}`).join(' · ');
  return `<section class="bx-sheet"><div class="bx-sh-head">${LOGO.replaceAll('lgM', `lgB${Math.random().toString(36).slice(2, 7)}`)}<div><b>${esc(info.app_name || 'Language Laboratory')}</b><small>${esc(info.institution && !/laboratorium komputer/i.test(info.institution) ? `Laboratorium Komputer & Bahasa · ${info.institution}` : info.institution || 'Laboratorium Komputer & Bahasa')}</small></div><span class="bx-sh-no">${esc(String(o.id || '').slice(0, 8).toUpperCase())}</span></div>
    <h2 class="bx-sh-t">Laporan Hasil Ujian Patokan ${E}</h2><div class="bx-sh-st">${o.lang === 'ar' ? 'Test of Arabic as a Foreign Language (format TOAFL)' : 'Test of English as a Foreign Language (format TOEFL ITP)'}</div>
    <table class="bx-sh-id"><tr><td>Nama</td><td><b>${esc(o.name)}</b></td><td>Tanggal ujian</td><td>${esc(fmtLong(o.at))}</td></tr><tr><td>Nomor stambuk</td><td>${esc(o.stambuk || '–')}</td><td>Kelas</td><td>${esc(o.kelas || '–')}</td></tr></table>
    <div class="bx-sh-score"><div class="bx-sh-tot"><small>SKOR TOTAL</small><b>${num(x.total)}</b><small>skala 310–677</small></div><div class="bx-sh-cefr"><small>SETARA</small><b>CEFR ${esc(x.cefr || '–')}</b><small>${esc(cf.label || '')}</small></div>
      <div class="bx-sh-can"><small>DESKRIPSI KEMAMPUAN</small><p>${esc(cf.can || '')}</p></div></div>
    <table class="bx-sh-tbl"><thead><tr><th>Bagian</th><th>Benar</th><th>Rincian per jenjang</th><th>Skor (31–68)</th></tr></thead><tbody>${SEC_ORDER.map((k) => { const v = x.sections?.[k]; return `<tr><td><b>${esc(SECTION[k].id)}</b><br><small>${esc(SECTION[k].en)}</small></td><td>${v ? `${v.correct}/${v.total}` : '–'}</td><td><small>${v ? lv(v) : ''}</small></td><td class="bx-sh-n">${v ? v.scaled : '–'}</td></tr>`; }).join('')}
      <tr class="tot"><td colspan="3">Skor total = rata-rata tiga bagian × 10</td><td class="bx-sh-n">${num(x.total)}</td></tr></tbody></table>
    <div class="bx-sh-band"><small>Batas skor CEFR (TOEFL ITP): A2 ≥ 343 · B1 ≥ 433 · B2 ≥ 543 · C1 ≥ 620</small><div class="bx-sh-bar">${[['A1', 310], ['A2', 343], ['B1', 433], ['B2', 543], ['C1', 620]].map(([c, v], i, a) => `<span style="flex:${(a[i + 1]?.[1] || 677) - v}" class="${c === x.cefr ? 'on' : ''}">${c}</span>`).join('')}<i style="left:${Math.max(0, Math.min(100, ((Number(x.total) - 310) * 100) / 367))}%"></i></div></div>
    ${o.flags ? `<div class="bx-sh-note"><b>Catatan pengawasan:</b> ${esc(o.flags)}</div>` : ''}
    <p class="bx-sh-disc">Skor ini adalah skor Ujian Patokan laboratorium dengan format dan skala yang mengikuti TOEFL ITP/TOAFL, dipakai sebagai patokan nilai internal. Bukan skor resmi ETS atau lembaga penyelenggara TOAFL.</p>
    <div class="bx-sh-sig"><div><small>&nbsp;<br>Pengawas ujian</small><div class="ln"></div><b>${esc(o.by || '……………………………')}</b></div><div><small>${esc(info.place ? info.place + ', ' : '')}${esc(fmtLong(o.at))}<br>Kepala Laboratorium</small><div class="ln"></div><b>${esc(info.signer1_name || '……………………………')}</b></div></div></section>`;
}
const benchFlags = (m, late, lk) => { const p = []; if (m?.blur) p.push(`meninggalkan jendela ujian ${m.blur}×`); if (m?.fs_exit) p.push(`keluar layar penuh ${m.fs_exit}×`); if (lk?.auto) p.push('dikumpulkan otomatis karena mencapai batas keluar layar'); else if (!m?.blur && !m?.fs_exit && Number(lk?.n) > 0) p.push(`keluar dari layar ujian ${lk.n}×`); if (late) p.push('dikumpulkan melewati batas waktu'); return p.join(', '); };
function printBench(list, title = 'Laporan Ujian Patokan') {
  const old = $('#bxPrint'); if (old) old.remove();
  const box = document.createElement('div'); box.id = 'bxPrint'; box.setAttribute('data-noi18n', ''); box.dir = 'ltr'; box.lang = 'id';
  box.innerHTML = `<div class="cp-bar no-print"><b>${esc(title)}</b><small>${list.length} lembar · A4 potret</small><span class="spacer"></span><button class="btn" id="bxPr">🖨️ Cetak / simpan PDF</button><button class="btn ghost" id="bxPc">Tutup</button></div><div class="cp-pages">${list.map(benchSheetHTML).join('')}</div>`;
  document.body.appendChild(box); document.body.classList.add('bx-mode');
  const close = () => { box.remove(); document.body.classList.remove('bx-mode'); };
  $('#bxPc', box).onclick = close;
  $('#bxPr', box).onclick = () => { if (typeof setPage === 'function') setPage('a4', 'portrait', 0); window.print(); setTimeout(() => { if (typeof setPage === 'function') setPage('f4', 'portrait'); }, 600); };
  window.addEventListener('hashchange', close, { once: true });
}
route(/^\/bench\/report\/([0-9a-f-]+)$/, async (id) => {
  if (!needStudent()) return;
  shell('prep', spinner());
  const [, r] = await Promise.all([loadMe(), rpc('lab_attempt_review', { p_token: S.token, p_attempt: id })]);
  const x = r.extra || {}; const s = r.student || {}; const lang = r.lang;
  const o = { id, lang, name: s.full_name, stambuk: s.stambuk, kelas: s.rombel || (s.kelas ? `Kelas ${s.kelas}` : ''), at: r.submitted_at, total: x.total, cefr: x.cefr, sections: x.sections, flags: benchFlags(x.meta, x.late, r.lock) };
  shell('prep', `<div class="crumb"><a href="#/prep/${lang}/bench">Persiapan ${examName(lang)}</a> › Laporan Ujian Patokan</div>
    <div class="row between mb16"><h1 class="mb0">Laporan nilai</h1><div class="row"><button class="btn" id="bxPrint1">🖨️ Cetak / simpan PDF</button><a class="btn ghost" href="#/prep/${lang}/bench">Kembali</a></div></div>
    <div class="bx-preview" data-noi18n>${benchSheetHTML(o)}</div>
    ${r.locked ? '<div class="card soft mt16">🔒 Pembahasan soal masih dikunci pengawas.</div>' : `<h2 class="mt24">Pembahasan</h2><div class="col">${reviewHTML(r.review || [], lang)}</div>`}`);
  $('#bxPrint1').onclick = () => printBench([o]);
});

/* =====================================================================
   5. PANEL PENGAWAS
   ===================================================================== */
const BX_ADM = { f: { lang: '', scope: 'session', q: '' } };
route(/^\/admin\/bench$/, async () => {
  if (!needAdmin()) return; await loadAdm();
  admShell('bench', 'Ujian patokan TOAFL · TOEFL', spinner(), '<button class="btn ghost sm" id="bxCsv">⬇️ CSV</button><button class="btn sm" id="bxPrAll">🖨️ Cetak laporan</button>');
  let d = await admRpc('lab_admin_bench');
  if (!d.content && isAdmin()) { // pasang materi per set & bank soal bawaan (sekali saja)
    try { const pack = await (await fetch('data/prep19.json', { cache: 'no-store' })).json(); const r = await admRpc('lab_admin_import_content', { p_data: pack }); toast(`Materi ${r.lessons} set dan ${r.bank_units} set bank soal ujian dipasang.`, 'ok'); d = await admRpc('lab_admin_bench'); }
    catch (e) { toast(`Materi bawaan belum terpasang: ${errMsg(e)}`, 'bad'); }
  }
  const act = async (data, msg) => { try { d = await admRpc('lab_admin_bench_set', { p_data: data }); if (msg) toast(msg, 'ok'); draw(); } catch (e) { handleErr(e); } };
  const tm = (t) => new Date(t).toLocaleTimeString('id-ID', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
  const rowsF = () => {
    const w = d.window || {}; const from = w.from ? Date.parse(w.from) : 0; const q = BX_ADM.f.q.toLowerCase();
    return (d.results || []).filter((r) => (!BX_ADM.f.lang || r.lang === BX_ADM.f.lang) && (BX_ADM.f.scope !== 'session' || (from && Date.parse(r.started_at) >= from)) && (!q || `${r.name} ${r.stambuk} ${r.kelas}`.toLowerCase().includes(q)));
  };
  const sheetOf = (r) => ({ id: r.id, lang: r.lang, name: r.name, stambuk: r.stambuk, kelas: r.kelas, at: r.submitted_at, total: r.total, cefr: r.cefr, sections: r.sections, flags: benchFlags(r.meta, r.late, r.lock), by: S.adm?.full_name });
  const draw = () => {
    const w = d.window || {}; const open = d.open_ar || d.open_en; const T0 = { ...BENCH_TIME0, ...(d.time || {}) };
    const rows = rowsF(); const sub = rows.filter((r) => r.status === 'submitted' && !r.void); const prog = rows.filter((r) => r.status === 'started');
    const avg = sub.length ? sub.reduce((a, r) => a + Number(r.total || 0), 0) / sub.length : null;
    body().innerHTML = `${!d.content && !isAdmin() ? '<div class="card soft mb16">Materi per set dan bank soal bawaan belum terpasang. Minta admin membuka halaman ini sekali.</div>' : ''}<div class="grid" style="grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:16px">
      <div class="card bx-ctl ${open ? 'on' : ''}"><div class="card-h"><h3>${open ? '🟢 Sesi ujian dibuka' : '🔒 Sesi ujian ditutup'}</h3>${w.from ? `<small>dibuka ${esc(w.by || '')} · ${fmtDT(w.from)}</small>` : ''}</div>
        ${open ? `<div class="bx-pinbox"><small>KODE UJIAN · tuliskan di papan</small><b>${esc(w.pin)}</b><small>${w.lang === 'both' ? 'TOAFL & TOEFL' : examName(w.lang)} · sampai pukul ${tm(w.until)} WIB</small></div>
          <div class="row mt16"><button class="btn soft" id="bxExt">+30 menit</button><button class="btn danger" id="bxClose">Tutup sesi</button><button class="btn ghost" id="bxReopen">Buka ulang dengan kode baru</button></div>`
        : `<p class="muted">Buka sesi saat santri sudah duduk di komputer. Santri memasukkan kode ujian untuk mulai. Ujian yang sudah dimulai tetap bisa dikumpulkan setelah sesi ditutup.</p><button class="btn lg" id="bxOpen">Buka sesi ujian</button>`}</div>
      <div class="card"><h3>Pengaturan</h3>
        <label class="check"><input type="checkbox" id="bxRev" ${d.review ? 'checked' : ''} ${isAdmin() ? '' : 'disabled'}> Buka pembahasan soal untuk santri</label>
        <small class="muted">Biarkan tertutup selama masih ada kelas yang belum ujian dengan bank soal yang sama.</small>
        <div class="grid g3 mt16">${SEC_ORDER.map((k) => `<label class="f">${SECTION[k].ic} ${esc(SECTION[k].id)} (menit)<input class="inp" type="number" min="5" max="90" data-tm="${k}" value="${Math.round(T0[k] / 60)}" ${isAdmin() ? '' : 'disabled'}></label>`).join('')}</div>
        ${isAdmin() ? '<button class="btn ghost sm mt8" id="bxTime">Simpan waktu</button>' : '<small class="muted">Pengaturan waktu dan pembahasan hanya untuk admin.</small>'}</div></div>
      <div class="card mt16"><div class="card-h"><h3>Bank soal</h3><small>bagian tanpa bank khusus memakai soal latihan semua jenjang</small></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tes</th>${SEC_ORDER.map((k) => `<th class="num">${SECTION[k].ic} ${esc(SECTION[k].id)}</th>`).join('')}<th></th></tr></thead><tbody>
        ${['ar', 'en'].map((l) => `<tr><td><b>${examName(l)}</b></td>${SEC_ORDER.map((k) => { const v = d.bank?.[l]?.[k] || {}; return `<td class="num">${v.bench ? `<b>${v.bench}</b> soal ujian` : `<span class="chip warn">pakai ${v.practice || 0} soal latihan</span>`}</td>`; }).join('')}<td><a class="btn ghost sm" href="#/admin/materials/bench/${l}/2">Kelola bank</a></td></tr>`).join('')}</tbody></table></div></div>
      <div class="grid g4 mt16"><div class="kpi"><div class="lbl">Sudah mengumpulkan</div><div class="val">${sub.length}</div></div><div class="kpi"><div class="lbl">Sedang mengerjakan</div><div class="val">${prog.length}</div></div><div class="kpi"><div class="lbl">Rata-rata skor</div><div class="val">${num(avg)}</div></div><div class="kpi"><div class="lbl">Catatan pengawasan</div><div class="val">${rows.filter((r) => benchFlags(r.meta, r.late, r.lock)).length}</div></div></div>
      <div class="card mt16"><div class="row between mb8"><h3 class="mb0">Hasil ujian</h3><div class="row"><input class="inp" id="bxQ" placeholder="Cari nama / stambuk / kelas" value="${esc(BX_ADM.f.q)}" style="width:220px"><select class="inp" id="bxL" style="width:auto">${langOpts(BX_ADM.f.lang, 'Semua tes')}</select><select class="inp" id="bxS" style="width:auto"><option value="session" ${BX_ADM.f.scope === 'session' ? 'selected' : ''}>Sesi terakhir</option><option value="all" ${BX_ADM.f.scope === 'all' ? 'selected' : ''}>Semua sesi</option></select></div></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nama</th><th>Kelas</th><th>Tes</th><th>Status</th>${SEC_ORDER.map((k) => `<th class="num">${SECTION[k].ic}</th>`).join('')}<th class="num">Skor</th><th>CEFR</th><th>Catatan</th><th></th></tr></thead><tbody>
        ${rows.map((r) => { const f = benchFlags(r.meta, r.late, r.lock); return `<tr class="${r.void ? 'bx-void' : ''}"><td><b>${esc(r.name)}</b><br><small class="muted">${esc(r.stambuk || '')}</small></td><td>${esc(r.kelas || '')}</td><td>${examName(r.lang)}</td>
          <td>${r.void ? '<span class="chip gray">Dibatalkan</span>' : r.status === 'submitted' ? `<span class="chip ok">Selesai</span><br><small class="muted">${tm(r.submitted_at)} · ${fmtDur(r.duration)}</small>` : `<span class="chip warn">Mengerjakan</span><br><small class="muted">mulai ${tm(r.started_at)}${r.draft_at ? ` · simpan ${tm(r.draft_at)}` : ''}</small>`}</td>
          ${SEC_ORDER.map((k) => { const v = r.sections?.[k]; return `<td class="num">${v ? `${v.scaled}<br><small class="muted">${v.correct}/${v.total}</small>` : '–'}</td>`; }).join('')}
          <td class="num"><b>${r.total != null ? num(r.total) : '–'}</b></td><td>${r.cefr ? cefrChip(r.cefr, '') : ''}</td><td>${f ? `<small class="bad">${esc(f)}</small>` : '<small class="muted">–</small>'}</td>
          <td><div class="row" style="gap:6px;flex-wrap:nowrap">${r.status === 'submitted' && !r.void ? `<button class="btn ghost sm" data-pr="${r.id}">🖨️</button>` : ''}${isAdmin() && (r.status === 'submitted' || r.void) ? `<button class="btn ${r.void ? 'soft' : 'danger'} sm" data-void="${r.id}" data-v="${r.void ? 0 : 1}" title="${r.void ? 'Pulihkan nilai' : 'Batalkan agar santri bisa ujian ulang'}">${r.void ? '↺' : '✕'}</button>` : ''}</div></td></tr>`; }).join('') || '<tr><td colspan="12" class="empty">Belum ada peserta.</td></tr>'}</tbody></table></div>
        <small class="muted">Tombol ✕ membatalkan nilai (misalnya karena gangguan teknis) sehingga santri bisa ujian ulang di sesi yang sama. Data tetap tersimpan dan bisa dipulihkan.</small></div>`;
    const b = (id, fn) => { const el = $(id); if (el) el.onclick = fn; };
    const openModal = (title) => modal({ title, body: `<div class="grid g2"><label class="f">Tes<select class="inp" id="moL"><option value="both">TOAFL & TOEFL</option><option value="ar">TOAFL saja</option><option value="en">TOEFL saja</option></select></label><label class="f">Lama sesi<select class="inp" id="moH">${[[0.75, '45 menit'], [1, '1 jam'], [1.5, '1,5 jam'], [2, '2 jam'], [3, '3 jam'], [4, '4 jam']].map(([v, n]) => `<option value="${v}" ${v === 1.5 ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
        <label class="f mt8">Kode ujian (kosongkan agar dibuat otomatis)<input class="inp" id="moP" maxlength="12" placeholder="6 karakter acak"></label><small class="muted">Durasi ujian sendiri ${Math.round(SEC_ORDER.reduce((a, k) => a + T0[k], 0) / 60)} menit; beri waktu tambahan untuk masuk dan membaca tata tertib.</small><div class="row mt16"><button class="btn" id="moGo">Buka sesi</button></div>`,
      onMount: (m) => { $('#moGo', m.el).onclick = () => { m.close(); act({ action: 'open', lang: $('#moL', m.el).value, hours: Number($('#moH', m.el).value), pin: $('#moP', m.el).value }, 'Sesi ujian dibuka.'); }; } });
    b('#bxOpen', () => openModal('Buka sesi Ujian Patokan'));
    b('#bxReopen', () => openModal('Buka ulang dengan kode baru'));
    b('#bxExt', () => act({ action: 'extend' }, 'Sesi diperpanjang 30 menit.'));
    b('#bxClose', async () => { if (await confirmBox('Tutup sesi ujian? Santri yang belum mulai tidak bisa masuk lagi. Yang sedang mengerjakan tetap bisa mengumpulkan.', 'Tutup sesi', true)) act({ action: 'close' }, 'Sesi ditutup.'); });
    const rv = $('#bxRev'); if (rv && isAdmin()) rv.onchange = () => act({ action: 'review', review: rv.checked }, rv.checked ? 'Pembahasan dibuka untuk santri.' : 'Pembahasan dikunci.');
    b('#bxTime', () => { const t = {}; $$('[data-tm]').forEach((i) => { t[i.dataset.tm] = Math.round(Number(i.value) * 60); }); act({ action: 'time', time: t }, 'Waktu per bagian disimpan.'); });
    $('#bxQ').oninput = (e) => { BX_ADM.f.q = e.target.value; clearTimeout(BX_ADM.qt); BX_ADM.qt = setTimeout(() => { draw(); const i = $('#bxQ'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 300); };
    $('#bxL').onchange = (e) => { BX_ADM.f.lang = e.target.value; draw(); };
    $('#bxS').onchange = (e) => { BX_ADM.f.scope = e.target.value; draw(); };
    $$('[data-pr]').forEach((x) => { x.onclick = () => printBench([sheetOf(d.results.find((r) => r.id === x.dataset.pr))]); });
    $$('[data-void]').forEach((x) => { x.onclick = async () => { const v = x.dataset.v === '1'; if (await confirmBox(v ? 'Batalkan nilai ini? Santri bisa mengikuti ujian ulang di sesi ini.' : 'Pulihkan nilai ini?', v ? 'Batalkan nilai' : 'Pulihkan', v)) act({ action: 'void', attempt: x.dataset.void, void: v }, v ? 'Nilai dibatalkan.' : 'Nilai dipulihkan.'); }; });
  };
  draw();
  $('#bxCsv').onclick = () => download(`ujian-patokan-${new Date().toISOString().slice(0, 10)}.csv`, toCSV(rowsF(), [
    { label: 'Nama', get: 'name' }, { label: 'Stambuk', get: 'stambuk' }, { label: 'Kelas', get: 'kelas' }, { label: 'Tes', get: (r) => examName(r.lang) }, { label: 'Status', get: (r) => (r.void ? 'dibatalkan' : r.status === 'submitted' ? 'selesai' : 'mengerjakan') },
    { label: 'Mulai', get: (r) => fmtDT(r.started_at) }, { label: 'Kumpul', get: (r) => fmtDT(r.submitted_at) }, { label: 'Durasi (menit)', get: (r) => (r.duration ? Math.round(r.duration / 60) : '') },
    ...SEC_ORDER.flatMap((k) => [{ label: `${SECTION[k].id} benar`, get: (r) => (r.sections?.[k] ? `${r.sections[k].correct}/${r.sections[k].total}` : '') }, { label: `${SECTION[k].id} skor`, get: (r) => r.sections?.[k]?.scaled ?? '' }]),
    { label: 'Skor total', get: (r) => r.total ?? '' }, { label: 'CEFR', get: (r) => r.cefr || '' }, { label: 'Catatan', get: (r) => benchFlags(r.meta, r.late, r.lock) }]));
  $('#bxPrAll').onclick = () => { const list = rowsF().filter((r) => r.status === 'submitted' && !r.void).map(sheetOf); if (!list.length) return toast('Belum ada hasil untuk dicetak.', 'bad'); printBench(list, `Laporan Ujian Patokan · ${list.length} santri`); };
  S.timer = setInterval(async () => { if (!/^#\/admin\/bench$/.test(location.hash) || $('.modal-bg') || document.activeElement?.id === 'bxQ') return; try { d = await admRpc('lab_admin_bench'); draw(); } catch { /* */ } }, 20000);
});

// keluar dari ruang ujian: tampilkan lagi menu & tutup layar penuh
window.addEventListener('hashchange', () => setTimeout(() => { if (!/^#\/bench\/(ar|en)$/.test(location.hash)) { document.body.classList.remove('bx-exam'); if (!(S.practice && S.practice.active && S.practice.bench)) exitFull(); } }, 50));
