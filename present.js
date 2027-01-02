/* Language Laboratory — Mode presentasi Pustaka & Panduan materi TOEFL/TOAFL
   #/present/:lang/:id[/:n]      satu topik pustaka
   #/present/:lang/set-:unit     panduan materi satu set latihan (materi sebelum kuis)
   #/present/:lang/lv:L          satu level penuh, urutan dari penyusun #/susun/:lang/:L (atau #/admin/susun/...)
   Slide disusun otomatis dari materi topik:
   judul + kriteria level, peta pelajaran, satu bagian per slide (dipecah otomatis bila panjang),
   cek pemahaman interaktif, dan rangkuman. Kanvas 1600×900 diskalakan ke layar TV lab. */
'use strict';

const PZ = { cur: null };
const PZ_W = 1600; const PZ_H = 900;

/* ---------- 1. pecah markdown topik menjadi bagian & blok ---------- */
function pzParse(md) {
  const L = String(md || '').replace(/\r/g, '').split('\n'); let i = 0;
  const secs = [{ h: '', blocks: [] }]; const cur = () => secs[secs.length - 1];
  const STOP = /^(:::|## |### |\||[-*] |\d+[.)] )/;
  while (i < L.length) {
    const t = L[i].trim();
    if (!t) { i++; continue; }
    if (t.startsWith('## ')) { secs.push({ h: t.slice(3), blocks: [] }); i++; continue; }
    const m = t.match(/^:::(\w+)$/);
    if (m) {
      const body = []; let d = 1; i++;
      while (i < L.length) { const x = L[i].trim(); if (/^:::\w+$/.test(x)) d++; else if (x === ':::' && --d === 0) { i++; break; } body.push(L[i]); i++; }
      cur().blocks.push(m[1] === 'cek' ? { k: 'cek', lines: body } : { k: 'box', name: m[1], lines: body });
      continue;
    }
    if (t.startsWith('### ')) { cur().blocks.push({ k: 'h4', t: t.slice(4) }); i++; continue; }
    if (t.startsWith('|')) { const rows = []; while (i < L.length && L[i].trim().startsWith('|')) rows.push(L[i++].trim()); cur().blocks.push({ k: 'table', rows }); continue; }
    if (/^[-*] /.test(t) || /^\d+[.)] /.test(t)) {
      const ol = /^\d/.test(t); const re = ol ? /^\d+[.)] / : /^[-*] /; const items = [];
      while (i < L.length && re.test(L[i].trim())) items.push(L[i++].trim());
      cur().blocks.push({ k: 'list', ol, items, start: 1 }); continue;
    }
    const buf = []; while (i < L.length && L[i].trim() && !STOP.test(L[i].trim())) buf.push(L[i++].trim());
    cur().blocks.push({ k: 'p', lines: buf });
  }
  return secs;
}
const pzMd = (b) => ({ p: () => b.lines.join('\n'), list: () => b.items.join('\n'), table: () => b.rows.join('\n'),
  box: () => `:::${b.name}\n${b.lines.join('\n')}\n:::`, h4: () => `### ${b.t}`, group: () => b.parts.map(pzMd).join('\n') }[b.k] || (() => ''))();
function pzHtml(b, lang) {
  if (b.k === 'group') return b.parts.map((x) => pzHtml(x, lang)).join('');
  let h = mdLesson(pzMd(b), lang).html;
  if (b.k === 'list' && b.ol && b.start > 1) h = h.replace('<ol class="ls-list">', `<ol class="ls-list" start="${b.start}">`);
  return h;
}
/* blok yang terlalu panjang untuk satu slide dipecah per baris tabel, butir daftar, baris paragraf, atau isi kotak */
function pzUnits(b) {
  if (b.k === 'table') {
    const sep = (r) => /^\|[\s:|-]+\|?$/.test(r || ''); const head = sep(b.rows[1]) ? b.rows.slice(0, 2) : b.rows.slice(0, 1); const data = b.rows.slice(head.length);
    return data.length < 2 ? null : { n: data.length, make: (a, z) => ({ k: 'table', rows: head.concat(data.slice(a, z)) }) };
  }
  if (b.k === 'list') return b.items.length < 2 ? null : { n: b.items.length, make: (a, z) => ({ k: 'list', ol: b.ol, items: b.items.slice(a, z), start: (b.start || 1) + a }) };
  if (b.k === 'p') return b.lines.length < 2 ? null : { n: b.lines.length, make: (a, z) => ({ k: 'p', lines: b.lines.slice(a, z) }) };
  if (b.k === 'box') {
    const inner = pzParse(b.lines.join('\n'))[0].blocks; if (inner.length < 2) return null;
    return { n: inner.length, make: (a, z) => ({ k: 'box', name: b.name, lines: inner.slice(a, z).map(pzMd).join('\n').split('\n') }) };
  }
  if (b.k === 'group') {
    const U = pzUnits(b.parts[1]); if (!U) return null;
    return { n: U.n, make: (a, z) => (a === 0 ? { k: 'group', parts: [b.parts[0], U.make(a, z)] } : U.make(a, z)) };
  }
  return null;
}
function pzCekItems(lines) {
  const out = []; let cur = null;
  lines.forEach((l) => { const t = l.trim(); if (t.startsWith('?')) { cur = [l]; out.push(cur); } else if (cur) cur.push(l); });
  return out;
}

/* ---------- 2. pengukur: slide contoh tersembunyi dengan ukuran asli ---------- */
function pzMeasurer() {
  const host = document.createElement('div'); host.className = 'pz pz-measure'; host.setAttribute('aria-hidden', 'true');
  host.innerHTML = `<div class="pz-stage"><div class="pz-slide"><div class="pz-hd"><div class="pz-kick">Bagian</div><h2>Judul</h2></div><div class="pz-body lsn-body" data-noi18n lang="id"></div><div class="pz-ft">Lab</div></div></div>`;
  document.body.appendChild(host);
  const body = host.querySelector('.pz-body');
  return {
    fits(html, dense) { body.className = `pz-body lsn-body${dense ? ' dense' : ''}`; body.innerHTML = html; $$('.ls-ce.hidden', body).forEach((x) => x.classList.remove('hidden')); return body.scrollHeight <= body.clientHeight + 1; },
    done() { host.remove(); }
  };
}
async function pzFonts() {
  if (!document.fonts || !document.fonts.load) return;
  const f = ['400 30px "Plus Jakarta Sans"', '700 30px "Plus Jakarta Sans"', '800 48px "Plus Jakarta Sans"', '400 36px "Noto Naskh Arabic"', '700 36px "Noto Naskh Arabic"'];
  await Promise.race([Promise.all(f.map((x) => document.fonts.load(x, 'Abc عرب').catch(() => null))), new Promise((r) => setTimeout(r, 2500))]);
}

/* ---------- 3. susun slide ---------- */
function pzBuild(lang, P, t, LT) {
  const secs = pzParse(t.md); let goal = '';
  const intro = secs[0]; const gi = intro.blocks.findIndex((b) => b.k === 'box' && b.name === 'tujuan');
  if (gi >= 0) { goal = mdLesson(intro.blocks[gi].lines.join('\n'), lang).html; intro.blocks.splice(gi, 1); }
  if (intro.blocks.length) intro.h = 'Pengantar';
  const S2 = secs.filter((s) => s.h);
  const cekTot = (t.md.match(/^\s*\?/gm) || []).length;
  const slides = [{ kind: 'title' }];
  if (S2.length >= 2) slides.push({ kind: 'agenda' });
  const M = pzMeasurer(); let cekN = 0;
  try {
    S2.forEach((s, si) => {
      let cur = null; const made = () => slides.some((x) => x.kind === 'content' && x.si === si);
      const open = () => { cur = { kind: 'content', si, title: s.h, cont: made(), html: '', dense: false }; };
      const flush = () => { if (cur && cur.html) slides.push(cur); open(); };
      const fitsCur = (h) => M.fits(cur.html + h, cur.dense);
      open();
      const place = (b) => {
        const h = pzHtml(b, lang);
        if (fitsCur(h)) { cur.html += h; return; }
        if (cur.html) { flush(); if (fitsCur(h)) { cur.html += h; return; } }
        const U = pzUnits(b);
        if (!U) { cur.html = h; cur.dense = true; flush(); return; }
        let a = 0;
        while (a < U.n) {
          let z = a + 1;
          while (z < U.n && fitsCur(pzHtml(U.make(a, z + 1), lang))) z++;
          const ph = pzHtml(U.make(a, z), lang);
          if (fitsCur(ph)) cur.html += ph;
          else if (!cur.html) { cur.html = ph; cur.dense = true; }
          else { flush(); continue; }
          a = z; if (a < U.n) flush();
        }
      };
      const B = s.blocks;
      const latihHere = LT && !B.some((b) => b.k === 'cek');
      for (let j = 0; j < B.length; j++) {
        const b = B[j];
        if (b.k === 'cek') {
          flush();
          pzCekItems(b.lines).forEach((it) => { const html = mdCek(it, lang, cekN); cekN++; slides.push({ kind: 'cek', si, title: s.h, html, no: cekN, dense: !M.fits(html) }); });
          continue;
        }
        if (b.k === 'h4' && B[j + 1] && !['h4', 'cek'].includes(B[j + 1].k)) { place({ k: 'group', parts: [b, B[j + 1]] }); j++; continue; }
        place(b);
      }
      flush();
      if (latihHere) { // latihan langsung 1–2 soal setelah tiap bagian materi, diundi setiap kali presentasi disusun
        const pool = latihPool(LT.B, P, t); let items = latihDraw(lang, pool, 2, [...LT.avoid]); let html = latihHTML(items, lang, { noRe: true, sub: 'kerjakan bersama, soal berganti setiap presentasi' });
        if (items.length > 1 && !M.fits(html)) { items = items.slice(0, 1); html = latihHTML(items, lang, { noRe: true, sub: 'kerjakan bersama, soal berganti setiap presentasi' }); }
        items.forEach((x) => LT.avoid.add(x.id));
        if (items.length) slides.push({ kind: 'latih', si, title: s.h, items, pool, html, dense: !M.fits(html) });
      }
    });
  } finally { M.done(); }
  slides.push({ kind: 'end' });
  return { slides, goal, secs: S2.map((s) => s.h), cekTot };
}

/* ---------- 3b. panduan materi set latihan & susunan per level ---------- */
const PZ_SETS = {};
async function loadSets(lang) {
  if (!PZ_SETS[lang]) PZ_SETS[lang] = (await rpc('lab_present_sets', { p_token: S.token || S.admTok, p_lang: lang })).map(setTopic);
  return PZ_SETS[lang];
}
function setTopic(u) {
  let md = String(u.lesson || '').trim();
  if (u.guide) md += `\n\n## Ringkasan strategi\n:::tip\n${u.guide}\n:::`;
  if (!md) md = `## ${SECTION[u.section]?.id || 'Materi'}\n${u.summary || 'Materi set ini sedang disiapkan.'}`;
  return { id: `set-${u.id}`, uid: u.id, kind: 'set', skill: u.section, level: u.level, md, qcount: u.qcount,
    title: u.title_id || u.title, alt: u.title_id ? u.title : '', sub: u.summary || '', min: Math.max(10, Math.min(45, Math.round(md.length / 160))) };
}
const pzIsSet = (t) => t && t.kind === 'set';
const pzMixKey = (lang, lv) => `lab_pz_mix_${lang}_${lv}`;
const pzLvs = (x) => [...new Set(String(x || '1').split('').map(Number).filter((n) => n >= 1 && n <= 4))].sort();
const pzLvName = (L) => L.map((l) => LIB_LV[l][0]).join(' + ');
const pzMultiPool = (P, sets, L) => L.flatMap((l) => pzLevelPool(P, sets, l));
/* urutan bawaan satu level: topik "Mulai di sini", lalu per kemampuan: topik pustaka (konsep) disusul panduan set latihannya, terakhir kosakata */
function pzLevelPool(P, sets, lv) {
  const out = [];
  P.skills.forEach((sk) => {
    sk.topics.filter((t) => t.level === lv).forEach((t) => out.push(t));
    sets.filter((x) => x.level === lv && x.skill === sk.key).forEach((x) => out.push(x));
  });
  sets.filter((x) => x.level === lv && !P.skills.some((sk) => sk.key === x.skill)).forEach((x) => out.push(x));
  return out;
}
function pzMixGet(lang, lv, pool) {
  let ids = null; try { ids = JSON.parse(lsGet(pzMixKey(lang, Array.isArray(lv) ? lv.join('') : lv)) || 'null'); } catch { ids = null; }
  if (!Array.isArray(ids)) return pool.slice();
  const by = Object.fromEntries(pool.map((t) => [t.id, t]));
  return ids.map((id) => by[id]).filter(Boolean);
}
function pzBuildLevel(lang, P, items, lvs, LT) {
  const slides = [{ kind: 'lvtitle' }, { kind: 'lvagenda' }]; const parts = [];
  items.forEach((t, i) => {
    const D = pzBuild(lang, P, t, LT); parts.push({ t, D });
    D.slides.filter((x) => x.kind !== 'end' && x.kind !== 'agenda').forEach((x) => slides.push({ ...x, t, D, part: i + 1 }));
  });
  slides.push({ kind: 'lvend' });
  return { slides, parts, lvs, lv: lvs[0], cekTot: parts.reduce((a, x) => a + x.D.cekTot, 0), min: items.reduce((a, t) => a + Number(t.min || 0), 0) };
}

/* ---------- 4. tampilan slide ---------- */
function pzSlideHTML(s, k, D0, ctx) {
  const { lang, P } = ctx; const E = examName(lang); const N = D0.slides.length;
  if (s.kind === 'lvtitle' || s.kind === 'lvagenda' || s.kind === 'lvend') return pzLevelSlideHTML(s, k, D0, ctx);
  const t = s.t || ctx.t; const D = s.D || D0; const C = LIB_CRIT[t.level];
  const sk = P.skills.find((x) => x.key === t.skill) || { name: SECTION[t.skill]?.id || 'Materi', ic: SECTION[t.skill]?.ic || '📘' };
  const lv = LIB_LV[t.level]?.[0] || ''; const kindLbl = pzIsSet(t) ? 'Panduan materi set latihan' : 'Pustaka materi';
  const foot = `<div class="pz-ft"><span class="pz-logo">${LOGO}</span><span class="pz-ft-t">${E} · ${s.part ? `Level ${esc(lv)} · ` : ''}${esc(sk.name)} · <b>${esc(t.title)}</b></span>${libLvChip(t.level)}<b class="pz-ft-n">${k + 1}/${N}</b></div>`;
  const head = (kick, h) => `<div class="pz-hd"><div class="pz-kick">${kick}</div><h2><span${dirCls(h)}>${mdInline(h)}</span></h2></div>`;
  const nSec = D.secs.length;
  if (s.kind === 'title') {
    return `<div class="pz-slide pz-title lv${t.level}">${WAVE}
      <div class="pz-t-top"><span class="pz-logo">${LOGO}</span><span>Language Laboratory · Lab. Bahasa${s.part ? ` · <b>Materi ${s.part} dari ${D0.parts.length}</b>` : ''}</span><span class="pz-t-pill">${E} · ${esc(sk.name)}</span></div>
      <div class="pz-t-mid"><div class="pz-t-ic">${sk.ic}</div><div class="pz-t-kind">${kindLbl}</div><h1>${esc(t.title)}</h1>${t.alt ? `<div class="pz-t-alt${isRtl(t.alt) ? ' arx' : ''}" dir="auto">${esc(t.alt)}</div>` : ''}<p class="pz-t-sub">${esc(t.sub)}</p>
        ${D.goal ? `<div class="pz-t-goal"><b>🎯 Target belajar</b>${D.goal}</div>` : ''}</div>
      <div class="pz-t-lv"><div class="pz-lvbig"><b>${t.level}</b><span><small>Level</small>${esc(lv)}</span></div>
        <div><small>CEFR</small><b>${C.cefr}</b></div><div><small>Target skor ${E}</small><b>${C.score}</b></div><div><small>Jenjang lab</small><b>${esc(C.tier)}</b></div><div><small>Saran kelas KMI</small><b>${esc(C.kelas)}</b></div><div><small>Durasi</small><b>${t.min} menit</b></div></div></div>`;
  }
  if (s.kind === 'agenda') {
    const pre = libPrereq(P, t);
    return `<div class="pz-slide lv${t.level}">${head('Peta pelajaran', 'Yang akan kita pelajari')}
      <div class="pz-body lsn-body" data-noi18n lang="id"><div class="pz-cols">
        <ol class="pz-ag">${D.secs.map((h, i) => `<li><span class="n">${i + 1}</span><span${dirCls(h)}>${mdInline(h)}</span></li>`).join('')}
          ${D.cekTot ? `<li class="ck"><span class="n">✅</span><span>${D.cekTot} soal cek pemahaman</span></li>` : ''}</ol>
        <div class="pz-crit"><h4>🎯 Kriteria level · ${esc(lv)}</h4>
          <div class="pz-crit-g"><div><small>CEFR</small><b>${C.cefr}</b></div><div><small>Target skor</small><b>${C.score}</b></div><div><small>Jenjang lab</small><b>${esc(C.tier)}</b></div><div><small>Saran kelas</small><b>${esc(C.kelas)}</b></div></div>
          <p><b>Cocok untuk:</b> ${esc(C.who.replace('{E}', E))}</p><p><b>Setelah tuntas:</b> ${esc(C.can)}</p>
          ${pre ? `<p class="muted"><b>Sebaiknya sudah:</b> ${esc(pre.title)}</p>` : ''}</div></div></div>${foot}</div>`;
  }
  if (s.kind === 'content') {
    return `<div class="pz-slide lv${t.level}">${head(`Bagian ${s.si + 1} dari ${nSec}${s.cont ? ' · lanjutan' : ''}`, s.title)}
      <div class="pz-body lsn-body${s.dense ? ' dense' : ''}" data-noi18n lang="id">${s.html}</div>${foot}</div>`;
  }
  if (s.kind === 'latih') {
    return `<div class="pz-slide pz-cekslide pz-latihslide lv${t.level}">${head(`🎯 Latihan langsung · Bagian ${s.si + 1}`, s.title)}
      <div class="pz-body lsn-body${s.dense ? ' dense' : ''}" data-noi18n lang="id">${s.html}</div>
      <div class="pz-ck-bar"><span>Kerjakan bersama: klik jawaban atau tekan <kbd>1</kbd>–<kbd>4</kbd>.</span><span class="row" style="gap:8px"><button class="btn ghost" data-re2>🔄 Soal lain <kbd>R</kbd></button><button class="btn" data-reveal>👁️ Tampilkan jawaban <kbd>J</kbd></button></span></div>${foot}</div>`;
  }
  if (s.kind === 'cek') {
    return `<div class="pz-slide pz-cekslide lv${t.level}">${head(`✅ Cek pemahaman · Bagian ${s.si + 1}`, `Soal ${s.no} dari ${D.cekTot}`)}
      <div class="pz-body lsn-body${s.dense ? ' dense' : ''}" data-noi18n lang="id">${s.html}</div>
      <div class="pz-ck-bar"><span>Pilih jawaban dengan klik, atau tekan <kbd>1</kbd>–<kbd>4</kbd>.</span><button class="btn" data-reveal>👁️ Tampilkan jawaban <kbd>J</kbd></button></div>${foot}</div>`;
  }
  if (pzIsSet(t)) {
    const sets = ctx.sets || []; const nxs = sets.filter((x) => x.level === t.level)[sets.filter((x) => x.level === t.level).indexOf(t) + 1];
    return `<div class="pz-slide lv${t.level}">${head('Rangkuman', 'Yang sudah kita pelajari')}
    <div class="pz-body lsn-body" data-noi18n lang="id"><div class="pz-cols">
      <ul class="pz-ag pz-done">${D.secs.map((h) => `<li><span class="n">✓</span><span${dirCls(h)}>${mdInline(h)}</span></li>`).join('')}</ul>
      <div class="pz-crit"><h4>🚀 Langkah berikutnya</h4>
        <p>📝 Kerjakan <b>kuis set ini</b>: ${num(t.qcount || 0)} soal ${esc(SECTION[t.skill]?.id || '')} di peta latihan ${E}, jenjang <b>${esc(lv)}</b>.</p>
        ${nxs ? `<p>📘 Panduan berikutnya: <b>${esc(nxs.title)}</b></p>` : `<p>🧩 Ingin satu level sekaligus? Buka <b>Susun presentasi per level</b>.</p>`}
        <div class="pz-end-btns">${nxs ? `<a class="btn" href="#/present/${lang}/${nxs.id}">▶ Presentasikan set berikutnya</a>` : ''}
          <a class="btn ghost" href="#${ctx.compose}/${t.level}">🧩 Presentasi satu level</a>
          <button class="btn ghost" data-exit>✕ Selesai & keluar</button></div></div></div></div>${foot}</div>`;
  }
  const nxt = P.flat[P.flat.indexOf(t) + 1]; const secOf = { listening: 'listening', structure: 'structure', reading: 'reading' }[t.skill];
  return `<div class="pz-slide lv${t.level}">${head('Rangkuman', 'Yang sudah kita pelajari')}
    <div class="pz-body lsn-body" data-noi18n lang="id"><div class="pz-cols">
      <ul class="pz-ag pz-done">${D.secs.map((h) => `<li><span class="n">✓</span><span${dirCls(h)}>${mdInline(h)}</span></li>`).join('')}</ul>
      <div class="pz-crit"><h4>🚀 Langkah berikutnya</h4>
        <p><b>Setelah tuntas:</b> ${esc(C.can)}</p>
        ${secOf ? `<p>📝 Latih di <b>peta latihan</b> ${E} bagian <b>${esc(SECTION[secOf].id)}</b>.</p>` : ''}
        ${nxt ? `<p>📚 Topik berikutnya: <b>${esc(nxt.title)}</b> ${libLvChip(nxt.level)}</p>` : `<p>🎓 Semua topik selesai. Coba <b>Ujian Patokan ${E}</b>.</p>`}
        <div class="pz-end-btns">${nxt ? `<a class="btn" href="#/present/${lang}/${nxt.id}">▶ Presentasikan topik berikutnya</a>` : ''}
          ${S.token ? `<button class="btn ghost" data-mark>${libDone(lang, t.id) ? '✓ Sudah ditandai selesai' : '✓ Tandai topik selesai'}</button>` : ''}
          <button class="btn ghost" data-exit>✕ Selesai & keluar</button></div></div></div></div>${foot}</div>`;
}

/* slide pembuka, peta, dan penutup presentasi satu level */
function pzLevelSlideHTML(s, k, D0, ctx) {
  const { lang, P } = ctx; const E = examName(lang); const L = D0.lvs; const one = L.length === 1; const lv = L[0]; const lz = L[L.length - 1];
  const C = LIB_CRIT[lz]; const nm = pzLvName(L); const N = D0.slides.length; const lvTxt = one ? `Level ${lv} · ${nm}` : `Level ${L.join(' + ')} · ${nm}`;
  const skOf = (t) => P.skills.find((x) => x.key === t.skill) || { name: SECTION[t.skill]?.id || 'Materi', ic: SECTION[t.skill]?.ic || '📘' };
  const lbl = (t) => `${skOf(t).ic} ${pzIsSet(t) ? 'Panduan set latihan' : esc(skOf(t).name)}${one ? '' : ` · Level ${t.level}`}`;
  const foot = `<div class="pz-ft"><span class="pz-logo">${LOGO}</span><span class="pz-ft-t">${E} · <b>Presentasi ${one ? 'level' : 'gabungan level'} ${esc(nm)}</b> · ${D0.parts.length} materi</span>${one ? libLvChip(lv) : L.map(libLvChip).join('')}<b class="pz-ft-n">${k + 1}/${N}</b></div>`;
  const head = (kick, h) => `<div class="pz-hd"><div class="pz-kick">${kick}</div><h2>${esc(h)}</h2></div>`;
  const nSet = D0.parts.filter((x) => pzIsSet(x.t)).length; const nTop = D0.parts.length - nSet;
  const critBox = one
    ? `<div class="pz-crit-g"><div><small>CEFR</small><b>${C.cefr}</b></div><div><small>Target skor</small><b>${C.score}</b></div><div><small>Jenjang lab</small><b>${esc(C.tier)}</b></div><div><small>Saran kelas</small><b>${esc(C.kelas)}</b></div></div>
       <p><b>Cocok untuk:</b> ${esc(C.who.replace('{E}', E))}</p><p><b>Setelah tuntas:</b> ${esc(C.can)}</p>`
    : `<div class="pz-crit-g">${L.map((l) => `<div><small>Level ${l} · ${esc(LIB_LV[l][0])}</small><b>${LIB_CRIT[l].cefr} · ${LIB_CRIT[l].score}</b></div>`).join('')}</div><p><b>Setelah tuntas:</b> ${esc(C.can)}</p>`;
  if (s.kind === 'lvtitle') {
    return `<div class="pz-slide pz-title lv${lz}">${WAVE}
      <div class="pz-t-top"><span class="pz-logo">${LOGO}</span><span>Language Laboratory · Lab. Bahasa</span><span class="pz-t-pill">${E} · ${one ? 'Satu level' : 'Gabungan level'}</span></div>
      <div class="pz-t-mid"><div class="pz-t-ic">🧩</div><div class="pz-t-kind">${one ? 'Presentasi per level' : 'Presentasi gabungan level'}</div><h1>${esc(lvTxt)}</h1>
        <p class="pz-t-sub">${[nSet ? `${nSet} panduan materi set latihan` : '', nTop ? `${nTop} topik pustaka` : ''].filter(Boolean).join(' dan ')}${D0.cekTot ? `, ${D0.cekTot} soal cek pemahaman` : ''}, dengan latihan langsung di tiap bagian.</p>
        <div class="pz-t-goal"><b>🎯 Setelah ${one ? 'level ini' : 'gabungan ini'}</b><p>${esc(C.can)}</p></div></div>
      <div class="pz-t-lv">${one ? `<div class="pz-lvbig"><b>${lv}</b><span><small>Level</small>${esc(nm)}</span></div>
        <div><small>CEFR</small><b>${C.cefr}</b></div><div><small>Target skor ${E}</small><b>${C.score}</b></div><div><small>Jenjang lab</small><b>${esc(C.tier)}</b></div><div><small>Saran kelas KMI</small><b>${esc(C.kelas)}</b></div>`
        : L.map((l) => `<div><small>Level ${l} · ${esc(LIB_LV[l][0])}</small><b>${LIB_CRIT[l].cefr} · ${LIB_CRIT[l].score}</b></div>`).join('')}<div><small>Durasi</small><b>${D0.min} menit</b></div></div></div>`;
  }
  const long = D0.parts.length > 7 ? ' pz-lvlong' : '';
  if (s.kind === 'lvagenda') {
    const list = D0.parts.map((x, i) => `<li><span class="n">${i + 1}</span><span class="pz-lvi"><small>${lbl(x.t)}</small>${esc(x.t.title)}</span><em>${x.t.min}′</em></li>`).join('');
    return `<div class="pz-slide lv${lz}">${head('Peta pelajaran', `Urutan materi ${lvTxt}`)}
      <div class="pz-body lsn-body${long}" data-noi18n lang="id"><div class="pz-cols">
        <ol class="pz-ag pz-lvag">${list}</ol>
        <div class="pz-crit"><h4>🎯 Kriteria ${one ? `level · ${esc(nm)}` : 'level yang digabung'}</h4>${critBox}</div></div></div>${foot}</div>`;
  }
  const nx = lz < 4 ? lz + 1 : null; const lvKey = L.join('');
  return `<div class="pz-slide lv${lz}">${head('Rangkuman', `${lvTxt} selesai`)}
    <div class="pz-body lsn-body${long}" data-noi18n lang="id"><div class="pz-cols">
      <ul class="pz-ag pz-done pz-lvag">${D0.parts.map((x) => `<li><span class="n">✓</span><span class="pz-lvi"><small>${lbl(x.t)}</small>${esc(x.t.title)}</span></li>`).join('')}</ul>
      <div class="pz-crit"><h4>🚀 Langkah berikutnya</h4>
        <p><b>Setelah tuntas:</b> ${esc(C.can)}</p>
        <p>📝 Latih di <b>peta latihan</b> ${E}, lalu coba <b>Simulasi</b> jenjang ${esc(LIB_LV[lz][0])}.</p>
        <div class="pz-end-btns">${nx ? `<a class="btn" href="#/present/${lang}/lv${nx}">▶ Presentasikan level ${esc(LIB_LV[nx][0])}</a>` : ''}
          <a class="btn ghost" href="#${ctx.compose}/${lvKey}">🧩 Ubah susunan</a>
          <button class="btn ghost" data-exit>✕ Selesai & keluar</button></div></div></div></div>${foot}</div>`;
}

/* ---------- 5. penampil ---------- */
function pzOff() { if (PZ.cur) { PZ.cur.off(); PZ.cur = null; } }
function pzShow(ctx, D, start) {
  const { lang, t } = ctx; const SL = D.slides; const N = SL.length; let k = start; let dir = 1; const t0 = Date.now();
  const kindIc = { title: '🏷️', agenda: '🗺️', content: '📄', cek: '✅', latih: '🎯', end: '🏁', lvtitle: '🧩', lvagenda: '🗺️', lvend: '🏁' };
  const label = (s) => (s.kind === 'title' && s.part ? `${s.part}. ${s.t.title}` : { title: 'Judul & level', agenda: 'Peta pelajaran', cek: `Cek pemahaman ${s.no}`, latih: `Latihan langsung · ${s.title}`, end: 'Rangkuman', lvtitle: 'Pembuka level', lvagenda: 'Peta pelajaran level', lvend: 'Rangkuman level' }[s.kind] || `${s.title}${s.cont ? ' (lanjutan)' : ''}`);
  app.innerHTML = `<div class="pz" id="pz">
    <div class="pz-prog"><i id="pzBar"></i></div>
    <div class="pz-stage" id="pzStage"></div>
    <div class="pz-ctl" id="pzCtl">
      <button id="pzX" title="Keluar (Esc)">✕<span class="lbl"> Keluar</span></button><span class="pz-sep"></span>
      <button id="pzPrev" title="Sebelumnya (←)">◀</button><b id="pzNo"></b><button id="pzNext" title="Berikutnya (→ atau spasi)">▶</button><span class="pz-sep"></span>
      <button id="pzAll" title="Daftar slide (G)">☰<span class="lbl"> Slide</span></button><button id="pzFs" title="Layar penuh (F)">⛶<span class="lbl" id="pzFsL"> Layar penuh</span></button>
      <span class="pz-time" id="pzTime"></span></div>
    <div class="pz-hint" id="pzHint">${innerHeight > innerWidth ? '📱 Putar layar ke posisi mendatar supaya slide lebih besar.' : '← → pindah slide · F layar penuh · G daftar slide · Esc keluar'}</div>
    <div class="pz-grid hidden" id="pzGrid"><div class="pz-grid-in"><div class="row between"><h3 class="mb0">☰ Daftar slide · ${esc(ctx.title)}</h3><button class="btn ghost sm" id="pzGx">Tutup</button></div>
      <div class="pz-grid-list">${SL.map((s, i) => `<button data-go="${i}" class="${s.kind === 'title' && s.part ? 'pz-gpart' : ''}"><small>${i + 1}</small><span>${kindIc[s.kind]} <span dir="auto">${esc(String(label(s)).replace(/\*\*|\[\[[^:\]]+:|\]\]/g, ''))}</span></span></button>`).join('')}</div></div></div>
  </div>`;
  const root = $('#pz'); const stage = $('#pzStage'); const T = [];
  const fit = () => { stage.style.setProperty('--pz-s', String(Math.min(innerWidth / PZ_W, innerHeight / PZ_H))); };
  const draw = () => {
    const s = SL[k];
    stage.innerHTML = pzSlideHTML(s, k, D, ctx);
    const sl = stage.firstElementChild; sl.classList.add(dir > 0 ? 'in-r' : 'in-l');
    const b = $('.pz-body', sl);
    if (b && s.kind !== 'cek' && s.kind !== 'latih' && b.scrollHeight > b.clientHeight + 1) { b.classList.add('dense'); if (b.scrollHeight > b.clientHeight + 1) b.classList.add('scroll'); }
    if (s.kind === 'cek') {
      const opts = $$('.ls-opt', sl);
      bindCek(sl, () => {});
      opts.forEach((o, i) => o.addEventListener('click', () => { if (s.ans == null) s.ans = i; fixCek(); }));
      const rv = $('[data-reveal]', sl);
      rv.onclick = () => { if (s.ans == null) s.ans = -1; reveal(sl); fixCek(); };
      if (s.ans != null) { if (s.ans >= 0 && opts[s.ans]) { const keep = s.ans; opts[keep].click(); s.ans = keep; } else reveal(sl); }
    }
    if (s.kind === 'latih') {
      const blk = $('[data-latih]', sl); if (blk) bindLatih(blk, lang, s.items, null);
      $('[data-reveal]', sl).onclick = () => reveal(sl);
      $('[data-re2]', sl).onclick = () => { stopSpeak(); const nx = latihDraw(lang, s.pool, s.items.length, s.items.map((x) => x.id)); if (!nx.length) return toast('Belum ada soal lain untuk bagian ini.'); s.items = nx; s.html = latihHTML(nx, lang, { noRe: true, sub: 'kerjakan bersama, soal berganti setiap presentasi' }); draw(); };
      fixCek();
    }
    if (s.kind === 'end' || s.kind === 'lvend') {
      const x = $('[data-exit]', sl); if (x) x.onclick = exit;
      const mk = $('[data-mark]', sl); const tt = s.t || t;
      if (mk) mk.onclick = () => { const v = !libDone(lang, tt.id); lsSet(libKey(lang, tt.id), v ? '1' : null); mk.textContent = v ? '✓ Sudah ditandai selesai' : '✓ Tandai topik selesai'; toast(v ? 'Topik ditandai selesai.' : 'Tanda selesai dibatalkan.', 'ok'); };
    }
    $('#pzNo').textContent = `${k + 1} / ${N}`; $('#pzBar').style.width = `${((k + 1) * 100) / N}%`;
    $('#pzPrev').disabled = k === 0; $('#pzNext').disabled = k === N - 1;
    $$('[data-go]', root).forEach((g) => g.classList.toggle('on', Number(g.dataset.go) === k));
    try { history.replaceState(null, '', `#/present/${lang}/${ctx.id}/${k + 1}`); S.lastHash = location.hash; } catch { /* abaikan */ }
  };
  const fixCek = () => { const b = $('.pz-cekslide .pz-body', stage); if (b && b.scrollHeight > b.clientHeight + 1) b.classList.add('dense'); };
  const reveal = (sl) => {
    $$('.ls-ci', sl).forEach((ci) => { ci.classList.add('done'); $$('.ls-opt', ci).forEach((x) => { if (x.dataset.ok === '1') x.classList.add('right'); x.disabled = true; }); const ex = $('.ls-ce', ci); if (ex && ex.textContent.trim()) ex.classList.remove('hidden'); });
  };
  const to = (i) => { if (i < 0 || i >= N || i === k) return; dir = i > k ? 1 : -1; k = i; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); draw(); };
  const exit = () => {
    const f = sessionStorage.getItem('lab_pz_from');
    go(!f || f.startsWith('/present/') || /^\/prep\/(ar|en)\/lib\/[a-z0-9-]+$/.test(f) || /^\/prep\/lesson\/\d+$/.test(f) || /^\/(admin\/)?susun\//.test(f) ? ctx.back : f);
  };
  const grid = (on) => { $('#pzGrid').classList.toggle('hidden', !on); };
  const fs = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => toast('Layar penuh tidak didukung di perangkat ini. Tekan F11.')); };
  const fsLbl = () => { const l = $('#pzFsL'); if (l) l.textContent = document.fullscreenElement ? ' Keluar layar penuh' : ' Layar penuh'; fit(); };
  let idleT = 0; const wake = () => { root.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => root.classList.add('idle'), 2600); };
  const key = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest && e.target.closest('input,textarea,select')) return;
    const gOpen = !$('#pzGrid').classList.contains('hidden');
    const kk = e.key; let used = true;
    if (kk === 'Escape') { if (gOpen) grid(false); else if (!document.fullscreenElement) exit(); }
    else if (gOpen) used = false;
    else if (['ArrowRight', 'PageDown', ' ', 'ArrowDown'].includes(kk)) to(k + 1);
    else if (['ArrowLeft', 'PageUp', 'Backspace', 'ArrowUp'].includes(kk)) to(k - 1);
    else if (kk === 'Home') to(0);
    else if (kk === 'End') to(N - 1);
    else if (kk === 'f' || kk === 'F') fs();
    else if (kk === 'g' || kk === 'G') grid(true);
    else if ((SL[k].kind === 'cek' || SL[k].kind === 'latih') && (kk === 'j' || kk === 'J')) $('[data-reveal]', stage)?.click();
    else if (SL[k].kind === 'latih' && (kk === 'r' || kk === 'R')) $('[data-re2]', stage)?.click();
    else if ((SL[k].kind === 'cek' || SL[k].kind === 'latih') && /^[1-4]$/.test(kk)) $$('.ls-opt', stage)[Number(kk) - 1]?.click();
    else used = false;
    if (used) { e.preventDefault(); wake(); }
  };
  let tx = null;
  const ts = (e) => { tx = e.touches[0].clientX; }; const te = (e) => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 60) to(k + (dx < 0 ? 1 : -1)); };
  const tick = () => {
    const s = Math.floor((Date.now() - t0) / 1000); const el = $('#pzTime'); if (!el) return;
    el.textContent = `⏱ ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')} / ${ctx.min} menit`; el.classList.toggle('over', s > ctx.min * 60);
    try { idleAt = Date.now(); } catch { /* abaikan */ }
  };
  $('#pzPrev').onclick = () => to(k - 1); $('#pzNext').onclick = () => to(k + 1); $('#pzX').onclick = exit; $('#pzFs').onclick = fs;
  $('#pzAll').onclick = () => grid(true); $('#pzGx').onclick = () => grid(false);
  $('#pzGrid').onclick = (e) => { if (e.target.id === 'pzGrid') grid(false); };
  $$('[data-go]', root).forEach((g) => { g.onclick = () => { grid(false); to(Number(g.dataset.go)); }; });
  addEventListener('keydown', key); addEventListener('resize', fit); document.addEventListener('fullscreenchange', fsLbl);
  root.addEventListener('mousemove', wake); root.addEventListener('touchstart', ts, { passive: true }); root.addEventListener('touchend', te);
  T.push(setInterval(tick, 1000)); T.push(setTimeout(() => $('#pzHint')?.classList.add('gone'), 4500));
  PZ.cur = { off() { removeEventListener('keydown', key); removeEventListener('resize', fit); document.removeEventListener('fullscreenchange', fsLbl); T.forEach((x) => { clearInterval(x); clearTimeout(x); }); clearTimeout(idleT); } };
  fit(); draw(); tick(); wake();
}

route(/^\/present\/(ar|en)\/([a-z0-9-]+)(?:\/(\d+))?$/, async (lang, id, n) => {
  if (!S.token && !S.admTok) { go('/login'); return; }
  pzOff(); document.body.classList.add('pz-on');
  app.innerHTML = `<div class="pz"><div class="pz-wait">${spinner()}<p>Menyiapkan slide presentasi…</p></div></div>`;
  const needSets = /^(set-\d+|lv[1-4]{1,4})$/.test(id);
  let P; let sets = []; let LB = null;
  try { [P, sets, LB] = await Promise.all([loadPustaka(lang), needSets ? loadSets(lang) : Promise.resolve([]), loadLatih(lang).catch(() => null), pzFonts()]); } catch (e) {
    if (/SESSION_INVALID/.test(e.message || '')) return handleErr(e);
    app.innerHTML = `<div class="pz"><div class="pz-wait"><p>${esc(errMsg(e))}</p><a class="btn" href="#/">Kembali</a></div></div>`; return;
  }
  const adminView = !S.token; const compose = adminView ? `/admin/susun/${lang}` : `/susun/${lang}`;
  if (!location.hash.startsWith(`#/present/${lang}/${id}`)) return;
  let ctx; let D;
  const LT = LB ? { B: LB, avoid: new Set() } : null;
  const lvm = id.match(/^lv([1-4]{1,4})$/);
  if (lvm) {
    const L = pzLvs(lvm[1]); const key = L.join(''); const items = pzMixGet(lang, key, pzMultiPool(P, sets, L));
    if (!items.length) { toast('Susunan ini masih kosong. Pilih materinya dulu.', 'bad'); go(`${compose}/${key}`); return; }
    D = pzBuildLevel(lang, P, items, L, LT);
    ctx = { lang, P, sets, t: items[0], id, title: `Level ${pzLvName(L)}`, min: D.min, back: `${compose}/${key}`, compose };
  } else {
    const t = id.startsWith('set-') ? sets.find((x) => x.id === id) : P.find(id);
    if (!t) { go(S.token ? `/prep/${lang}/lib` : `/admin/present/${lang}`); return; }
    D = pzBuild(lang, P, t, LT);
    const back = pzIsSet(t) ? (adminView ? `/admin/present/${lang}` : `/prep/lesson/${t.uid}`) : (adminView ? `/admin/present/${lang}` : `/prep/${lang}/lib/${t.id}`);
    ctx = { lang, P, sets, t, id, title: t.title, min: t.min, back, compose };
  }
  if (!location.hash.startsWith(`#/present/${lang}/${id}`)) return;
  const start = Math.max(0, Math.min(D.slides.length - 1, (Number(n) || 1) - 1));
  pzShow(ctx, D, start);
});

/* ---------- 6. penyusun presentasi: satu level atau gabungan level (#/susun/:lang/12, #/admin/susun/...) ---------- */
function pzComposeHTML(lang, L, P, sets, base) {
  const E = examName(lang); const key = L.join(''); const pool = pzMultiPool(P, sets, L); const sel = pzMixGet(lang, key, pool); const one = L.length === 1;
  const on = new Set(sel.map((t) => t.id)); const mins = sel.reduce((a, t) => a + Number(t.min || 0), 0);
  const skOf = (t) => P.skills.find((x) => x.key === t.skill) || { name: SECTION[t.skill]?.id || 'Materi', ic: SECTION[t.skill]?.ic || '📘' };
  const row = (t) => `<label class="pzc-item ${on.has(t.id) ? 'on' : ''}"><input type="checkbox" data-pick="${t.id}" ${on.has(t.id) ? 'checked' : ''}>
      <span class="pzc-ic">${pzIsSet(t) ? '📘' : skOf(t).ic}</span><span class="pzc-t"><b>${esc(t.title)}</b><small class="muted">${pzIsSet(t) ? `Panduan materi set ${esc(SECTION[t.skill]?.id || '')} · ${num(t.qcount || 0)} soal kuis` : esc(t.sub)}</small></span>
      ${one ? '' : libLvChip(t.level)}<small class="muted pzc-min">${t.min}′</small><a class="btn ghost sm" href="#/present/${lang}/${t.id}" title="Presentasikan materi ini saja">🎬</a></label>`;
  const groups = [];
  L.forEach((l) => {
    const lp = pool.filter((t) => t.level === l);
    const g = [['📘 Panduan materi set latihan', lp.filter(pzIsSet)]].concat(P.skills.map((sk) => [`${sk.ic} ${sk.name}`, lp.filter((t) => !pzIsSet(t) && t.skill === sk.key)])).filter(([, x]) => x.length);
    if (g.length) groups.push([l, g]);
  });
  const skills = P.skills.filter((sk) => pool.some((t) => t.skill === sk.key));
  const toggle = (l) => { const n = L.includes(l) ? L.filter((x) => x !== l) : L.concat(l).sort(); return n.length ? n.join('') : String(l); };
  return `<div class="card lib-head"><div class="lib-head-ic">🧩</div><div style="flex:1;min-width:240px"><h2 class="mb0">Susun presentasi · ${E}</h2>
      <p class="muted mb0">Pilih satu level atau gabungkan beberapa level (misalnya Level 1 + 2). Centang materinya, atur urutan, lalu presentasikan. Setiap bagian materi otomatis diberi latihan langsung yang soalnya berganti. Susunan tersimpan di perangkat ini.</p></div>
      <div class="row" style="gap:8px">${[['ar', 'TOAFL · Arab'], ['en', 'TOEFL · Inggris']].map(([k, n2]) => `<a class="btn ${k === lang ? '' : 'ghost'}" href="#${base}/${k}/${key}">${n2}</a>`).join('')}</div></div>
    <div class="pzc-lvbar"><span class="muted">Level yang digabung:</span>${[1, 2, 3, 4].map((l) => { const pl = pzLevelPool(P, sets, l); return `<a class="lib-lvb lv${l} ${L.includes(l) ? 'on' : ''}" href="#${base}/${lang}/${toggle(l)}" title="${L.includes(l) ? 'Keluarkan level ini' : 'Gabungkan level ini'}"><b><i>${L.includes(l) ? '✓' : l}</i> ${esc(LIB_LV[l][0])} · ${LIB_CRIT[l].cefr}</b><small>Skor ${LIB_CRIT[l].score} · ${esc(LIB_CRIT[l].tier)}</small><em>${pl.filter(pzIsSet).length} set · ${pl.filter((t) => !pzIsSet(t)).length} topik</em></a>`; }).join('')}</div>
    <div class="pzc mt16">
      <div class="card pzc-pool"><div class="card-h"><h3 class="mb0">Bahan ${one ? `level ${esc(LIB_LV[L[0]][0])}` : `Level ${L.join(' + ')}`}</h3><div class="row" style="gap:6px"><button class="btn ghost sm" data-all>Pilih semua</button><button class="btn ghost sm" data-none>Kosongkan</button></div></div>
        ${skills.length > 1 ? `<div class="pzc-only"><small class="muted">Pilih satu kemampuan saja:</small>${skills.map((sk) => `<button class="btn ghost sm" data-only="${sk.key}">${sk.ic} ${esc(sk.name)}</button>`).join('')}</div>` : ''}
        ${groups.map(([l, g]) => `${one ? '' : `<div class="pzc-lvh">${libLvChip(l)} <b>Level ${l} · ${esc(LIB_LV[l][0])}</b></div>`}${g.map(([h, x]) => `<div class="pzc-g"><div class="pzc-gh">${esc(h)}</div>${x.map(row).join('')}</div>`).join('')}`).join('') || '<div class="empty">Belum ada materi di level ini.</div>'}</div>
      <div class="card pzc-order"><div class="card-h"><h3 class="mb0">Urutan presentasi</h3><button class="btn ghost sm" data-reset>Urutan bawaan</button></div>
        <div class="pzc-sum"><div><b>${sel.length}</b><small>materi</small></div><div><b>${mins}</b><small>menit (perkiraan)</small></div><div><b>${one ? LIB_CRIT[L[0]].cefr : `${LIB_CRIT[L[0]].cefr}–${LIB_CRIT[L[L.length - 1]].cefr}`}</b><small>CEFR</small></div></div>
        ${sel.length ? `<ol class="pzc-ol">${sel.map((t, i) => `<li><span class="n">${i + 1}</span><span class="pzc-t"><b>${esc(t.title)}</b><small class="muted">${pzIsSet(t) ? '📘 Panduan set latihan' : `${skOf(t).ic} ${esc(skOf(t).name)}`}${one ? '' : ` · Level ${t.level}`} · ${t.min}′</small></span>
            <span class="pzc-mv"><button class="btn ghost sm" data-up="${i}" ${i ? '' : 'disabled'} title="Naikkan">↑</button><button class="btn ghost sm" data-dn="${i}" ${i < sel.length - 1 ? '' : 'disabled'} title="Turunkan">↓</button><button class="btn ghost sm" data-rm="${i}" title="Keluarkan">✕</button></span></li>`).join('')}</ol>`
          : '<div class="empty">Belum ada materi yang dipilih. Centang materi di sebelah kiri.</div>'}
        <a class="btn lg w100 mt8 ${sel.length ? '' : 'disabled'}" href="${sel.length ? `#/present/${lang}/lv${key}` : 'javascript:void(0)'}">🎬 Presentasikan ${one ? `level ${esc(LIB_LV[L[0]][0])}` : `Level ${L.join(' + ')}`}</a>
        <small class="muted">Tombol presentasi: ← → pindah slide, F layar penuh, G daftar slide, R ganti soal latihan, Esc keluar.</small></div></div>`;
}
async function pzCompose(lang, lvs, base, paint) {
  let P; let sets;
  try { [P, sets] = await Promise.all([loadPustaka(lang), loadSets(lang)]); } catch (e) { if (/SESSION_INVALID/.test(e.message || '')) return handleErr(e); paint(`<div class="card empty">${esc(errMsg(e))}</div>`); return; }
  const L = pzLvs(lvs); const key = L.join(''); const pool = pzMultiPool(P, sets, L);
  const save = (list) => { lsSet(pzMixKey(lang, key), JSON.stringify(list.map((t) => t.id))); draw(); };
  const draw = () => {
    const root = paint(pzComposeHTML(lang, L, P, sets, base)); const sel = pzMixGet(lang, key, pool);
    $$('[data-pick]', root).forEach((c) => { c.onchange = () => { const id = c.dataset.pick; const cur = pzMixGet(lang, key, pool);
      if (c.checked) { const order = pool.map((t) => t.id); const t = pool.find((x) => x.id === id); const pos = cur.findIndex((x) => order.indexOf(x.id) > order.indexOf(id)); if (pos < 0) cur.push(t); else cur.splice(pos, 0, t); save(cur); }
      else save(cur.filter((x) => x.id !== id)); }; });
    $$('[data-up]', root).forEach((b) => { b.onclick = () => { const i = Number(b.dataset.up); const l = sel.slice(); [l[i - 1], l[i]] = [l[i], l[i - 1]]; save(l); }; });
    $$('[data-dn]', root).forEach((b) => { b.onclick = () => { const i = Number(b.dataset.dn); const l = sel.slice(); [l[i + 1], l[i]] = [l[i], l[i + 1]]; save(l); }; });
    $$('[data-rm]', root).forEach((b) => { b.onclick = () => { const l = sel.slice(); l.splice(Number(b.dataset.rm), 1); save(l); }; });
    $$('[data-only]', root).forEach((b) => { b.onclick = () => save(pool.filter((t) => t.skill === b.dataset.only)); });
    const a = $('[data-all]', root); if (a) a.onclick = () => save(pool.slice());
    const z = $('[data-none]', root); if (z) z.onclick = () => save([]);
    const r = $('[data-reset]', root); if (r) r.onclick = () => { lsSet(pzMixKey(lang, key), null); draw(); };
  };
  draw();
}
route(/^\/susun\/(ar|en)(?:\/([1-4]{1,4}))?$/, async (lang, lv = '1') => {
  if (!needStudent()) return;
  shell('prep', spinner()); await loadMe();
  pzCompose(lang, lv, '/susun', (html) => { shell('prep', `<div class="crumb"><a href="#/prep/${lang}/lib">Pustaka ${examName(lang)}</a> › Susun presentasi</div>${html}`); return $('.page') || document.body; });
});
route(/^\/admin\/susun\/(ar|en)(?:\/([1-4]{1,4}))?$/, async (lang, lv = '1') => {
  if (!needAdmin()) return; await loadAdm();
  admShell('present', 'Susun presentasi', spinner());
  pzCompose(lang, lv, '/admin/susun', (html) => { body().innerHTML = html; return body(); });
});
