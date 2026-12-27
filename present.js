/* Language Laboratory — Mode presentasi Pustaka TOEFL & TOAFL
   #/present/:lang/:id[/:n]  Slide disusun otomatis dari materi topik:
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
function pzBuild(lang, P, t) {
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
    });
  } finally { M.done(); }
  slides.push({ kind: 'end' });
  return { slides, goal, secs: S2.map((s) => s.h), cekTot };
}

/* ---------- 4. tampilan slide ---------- */
function pzSlideHTML(s, k, D, ctx) {
  const { lang, P, t } = ctx; const C = LIB_CRIT[t.level]; const sk = P.skills.find((x) => x.key === t.skill); const E = examName(lang);
  const N = D.slides.length; const lv = LIB_LV[t.level]?.[0] || '';
  const foot = `<div class="pz-ft"><span class="pz-logo">${LOGO}</span><span class="pz-ft-t">${E} · ${esc(sk.name)} · <b>${esc(t.title)}</b></span>${libLvChip(t.level)}<b class="pz-ft-n">${k + 1}/${N}</b></div>`;
  const head = (kick, h) => `<div class="pz-hd"><div class="pz-kick">${kick}</div><h2><span${dirCls(h)}>${mdInline(h)}</span></h2></div>`;
  const nSec = D.secs.length;
  if (s.kind === 'title') {
    return `<div class="pz-slide pz-title lv${t.level}">${WAVE}
      <div class="pz-t-top"><span class="pz-logo">${LOGO}</span><span>Language Laboratory · Lab. Bahasa</span><span class="pz-t-pill">${E} · ${esc(sk.name)}</span></div>
      <div class="pz-t-mid"><div class="pz-t-ic">${sk.ic}</div><h1>${esc(t.title)}</h1><p class="pz-t-sub">${esc(t.sub)}</p>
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
  if (s.kind === 'cek') {
    return `<div class="pz-slide pz-cekslide lv${t.level}">${head(`✅ Cek pemahaman · Bagian ${s.si + 1}`, `Soal ${s.no} dari ${D.cekTot}`)}
      <div class="pz-body lsn-body${s.dense ? ' dense' : ''}" data-noi18n lang="id">${s.html}</div>
      <div class="pz-ck-bar"><span>Pilih jawaban dengan klik, atau tekan <kbd>1</kbd>–<kbd>4</kbd>.</span><button class="btn" data-reveal>👁️ Tampilkan jawaban <kbd>J</kbd></button></div>${foot}</div>`;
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

/* ---------- 5. penampil ---------- */
function pzOff() { if (PZ.cur) { PZ.cur.off(); PZ.cur = null; } }
function pzShow(ctx, D, start) {
  const { lang, t } = ctx; const SL = D.slides; const N = SL.length; let k = start; let dir = 1; const t0 = Date.now();
  const kindIc = { title: '🏷️', agenda: '🗺️', content: '📄', cek: '✅', end: '🏁' };
  const label = (s) => ({ title: 'Judul & level', agenda: 'Peta pelajaran', cek: `Cek pemahaman ${s.no}`, end: 'Rangkuman' }[s.kind] || `${s.title}${s.cont ? ' (lanjutan)' : ''}`);
  app.innerHTML = `<div class="pz" id="pz">
    <div class="pz-prog"><i id="pzBar"></i></div>
    <div class="pz-stage" id="pzStage"></div>
    <div class="pz-ctl" id="pzCtl">
      <button id="pzX" title="Keluar (Esc)">✕<span class="lbl"> Keluar</span></button><span class="pz-sep"></span>
      <button id="pzPrev" title="Sebelumnya (←)">◀</button><b id="pzNo"></b><button id="pzNext" title="Berikutnya (→ atau spasi)">▶</button><span class="pz-sep"></span>
      <button id="pzAll" title="Daftar slide (G)">☰<span class="lbl"> Slide</span></button><button id="pzFs" title="Layar penuh (F)">⛶<span class="lbl" id="pzFsL"> Layar penuh</span></button>
      <span class="pz-time" id="pzTime"></span></div>
    <div class="pz-hint" id="pzHint">${innerHeight > innerWidth ? '📱 Putar layar ke posisi mendatar supaya slide lebih besar.' : '← → pindah slide · F layar penuh · G daftar slide · Esc keluar'}</div>
    <div class="pz-grid hidden" id="pzGrid"><div class="pz-grid-in"><div class="row between"><h3 class="mb0">☰ Daftar slide · ${esc(t.title)}</h3><button class="btn ghost sm" id="pzGx">Tutup</button></div>
      <div class="pz-grid-list">${SL.map((s, i) => `<button data-go="${i}"><small>${i + 1}</small><span>${kindIc[s.kind]} <span dir="auto">${esc(String(label(s)).replace(/\*\*|\[\[[^:\]]+:|\]\]/g, ''))}</span></span></button>`).join('')}</div></div></div>
  </div>`;
  const root = $('#pz'); const stage = $('#pzStage'); const T = [];
  const fit = () => { stage.style.setProperty('--pz-s', String(Math.min(innerWidth / PZ_W, innerHeight / PZ_H))); };
  const draw = () => {
    const s = SL[k];
    stage.innerHTML = pzSlideHTML(s, k, D, ctx);
    const sl = stage.firstElementChild; sl.classList.add(dir > 0 ? 'in-r' : 'in-l');
    const b = $('.pz-body', sl);
    if (b && s.kind !== 'cek' && b.scrollHeight > b.clientHeight + 1) { b.classList.add('dense'); if (b.scrollHeight > b.clientHeight + 1) b.classList.add('scroll'); }
    if (s.kind === 'cek') {
      const opts = $$('.ls-opt', sl);
      bindCek(sl, () => {});
      opts.forEach((o, i) => o.addEventListener('click', () => { if (s.ans == null) s.ans = i; fixCek(); }));
      const rv = $('[data-reveal]', sl);
      rv.onclick = () => { if (s.ans == null) s.ans = -1; reveal(sl); fixCek(); };
      if (s.ans != null) { if (s.ans >= 0 && opts[s.ans]) { const keep = s.ans; opts[keep].click(); s.ans = keep; } else reveal(sl); }
    }
    if (s.kind === 'end') {
      const x = $('[data-exit]', sl); if (x) x.onclick = exit;
      const mk = $('[data-mark]', sl);
      if (mk) mk.onclick = () => { const v = !libDone(lang, t.id); lsSet(libKey(lang, t.id), v ? '1' : null); mk.textContent = v ? '✓ Sudah ditandai selesai' : '✓ Tandai topik selesai'; toast(v ? 'Topik ditandai selesai.' : 'Tanda selesai dibatalkan.', 'ok'); };
    }
    $('#pzNo').textContent = `${k + 1} / ${N}`; $('#pzBar').style.width = `${((k + 1) * 100) / N}%`;
    $('#pzPrev').disabled = k === 0; $('#pzNext').disabled = k === N - 1;
    $$('[data-go]', root).forEach((g) => g.classList.toggle('on', Number(g.dataset.go) === k));
    try { history.replaceState(null, '', `#/present/${lang}/${t.id}/${k + 1}`); S.lastHash = location.hash; } catch { /* abaikan */ }
  };
  const fixCek = () => { const b = $('.pz-cekslide .pz-body', stage); if (b && b.scrollHeight > b.clientHeight + 1) b.classList.add('dense'); };
  const reveal = (sl) => {
    $$('.ls-ci', sl).forEach((ci) => { ci.classList.add('done'); $$('.ls-opt', ci).forEach((x) => { if (x.dataset.ok === '1') x.classList.add('right'); x.disabled = true; }); const ex = $('.ls-ce', ci); if (ex && ex.textContent.trim()) ex.classList.remove('hidden'); });
  };
  const to = (i) => { if (i < 0 || i >= N || i === k) return; dir = i > k ? 1 : -1; k = i; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); draw(); };
  const exit = () => {
    const f = sessionStorage.getItem('lab_pz_from');
    const home = S.token ? `/prep/${lang}/lib/${t.id}` : `/admin/present/${lang}`;
    go(!f || f.startsWith('/present/') || /^\/prep\/(ar|en)\/lib\/[a-z0-9-]+$/.test(f) ? home : f);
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
    else if (SL[k].kind === 'cek' && (kk === 'j' || kk === 'J')) $('[data-reveal]', stage)?.click();
    else if (SL[k].kind === 'cek' && /^[1-4]$/.test(kk)) $$('.ls-opt', stage)[Number(kk) - 1]?.click();
    else used = false;
    if (used) { e.preventDefault(); wake(); }
  };
  let tx = null;
  const ts = (e) => { tx = e.touches[0].clientX; }; const te = (e) => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 60) to(k + (dx < 0 ? 1 : -1)); };
  const tick = () => {
    const s = Math.floor((Date.now() - t0) / 1000); const el = $('#pzTime'); if (!el) return;
    el.textContent = `⏱ ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')} / ${t.min} menit`; el.classList.toggle('over', s > t.min * 60);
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
  let P;
  try { [P] = await Promise.all([loadPustaka(lang), pzFonts()]); } catch (e) {
    app.innerHTML = `<div class="pz"><div class="pz-wait"><p>${esc(e.message)}</p><a class="btn" href="#/">Kembali</a></div></div>`; return;
  }
  const t = P.find(id);
  if (!t) { go(S.token ? `/prep/${lang}/lib` : `/admin/present/${lang}`); return; }
  if (!location.hash.startsWith(`#/present/${lang}/${id}`)) return;
  const D = pzBuild(lang, P, t);
  const start = Math.max(0, Math.min(D.slides.length - 1, (Number(n) || 1) - 1));
  pzShow({ lang, P, t }, D, start);
});
/* catat halaman asal supaya tombol Keluar kembali ke sana; bersihkan saat meninggalkan mode presentasi */
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[href^="#/present/"]');
  if (a && !location.hash.startsWith('#/present/')) sessionStorage.setItem('lab_pz_from', location.hash.slice(1) || '/');
}, true);
addEventListener('hashchange', () => {
  if (location.hash.startsWith('#/present/')) return;
  pzOff(); document.body.classList.remove('pz-on');
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
});
