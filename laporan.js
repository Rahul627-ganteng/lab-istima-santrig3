/* =====================================================================
   Kehadiran per acara (impor dari Excel), berita acara & laporan berkala,
   cetak F4 (tegak/mendatar) dan unduh Word (.docx) yang bisa diedit.
   ===================================================================== */

/* ---------- cetak: laporan F4, sertifikat A4 ---------- */
const PAPER = { f4: [215, 330], a4: [210, 297] };
function setPage(paper, orient, margin = 14) {
  let st = document.getElementById('pgsz');
  if (!st) { st = document.createElement('style'); st.id = 'pgsz'; document.head.appendChild(st); }
  const [w, h] = PAPER[paper]; const land = orient === 'landscape';
  st.textContent = `@media print{@page{size:${land ? h : w}mm ${land ? w : h}mm;margin:${margin}mm}}`;
  document.body.dataset.paper = `${paper}-${land ? 'l' : 'p'}`;
}
function printCert() { setPage('a4', 'landscape', 0); window.print(); setTimeout(() => setPage('f4', getOrient('doc')), 500); }
setTimeout(() => setPage('f4', 'portrait'), 0);
const getOrient = (k) => { try { return localStorage.getItem('lab_or_' + k) || 'portrait'; } catch { return 'portrait'; } };
const putOrient = (k, v) => { try { localStorage.setItem('lab_or_' + k, v); } catch { /* */ } };
function printMenu(root, opts = {}) {
  const key = opts.key || (location.hash.split('/')[2] || 'doc').split('?')[0];
  let or = getOrient(key);
  const m = modal({ title: 'Cetak atau unduh', body: `<p class="muted mt0">Semua laporan memakai kertas <b>F4 (215 × 330 mm)</b>.</p>
    <div class="or-pick"><button data-or="portrait"><span class="pg p"></span>Tegak<small>portrait</small></button><button data-or="landscape"><span class="pg l"></span>Mendatar<small>landscape</small></button></div>
    <div class="row end mt16"><button class="btn ghost" id="pmWord">📄 Unduh Word</button><button class="btn" id="pmPrint">🖨️ Cetak / simpan PDF</button></div>
    <p class="muted mt8" style="font-size:12.5px">Berkas Word bisa diubah sendiri di Microsoft Word atau WPS, ukuran kertas dan arahnya sudah F4.</p>`,
  onMount: (mm) => {
    const paint = () => $$('[data-or]', mm.el).forEach((b) => b.classList.toggle('on', b.dataset.or === or));
    $$('[data-or]', mm.el).forEach((b) => { b.onclick = () => { or = b.dataset.or; putOrient(key, or); paint(); }; }); paint();
    $('#pmPrint', mm.el).onclick = () => { mm.close(); setPage('f4', or); setTimeout(() => window.print(), 60); };
    $('#pmWord', mm.el).onclick = () => {
      const el = typeof root === 'function' ? root() : root;
      const blob = buildDocx(domToBlocks(el), { orient: or });
      download(`${(opts.name || document.title || 'laporan').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'laporan'}.docx`, blob, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      mm.close();
    };
  } });
  return m;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-print]'); if (!b) return;
  e.preventDefault();
  const sel = b.dataset.print; const root = () => (sel && sel !== '1' ? $(sel) : null) || $('.adm-body') || $('#app');
  printMenu(root, { name: b.dataset.name || $('.adm-title')?.textContent || 'laporan' });
});

/* ---------- Word (.docx) sederhana: paragraf, judul, daftar, tabel, tanda tangan ---------- */
const xesc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isAr = (s) => /[؀-ۿ]/.test(s || '');
function inlineRuns(el, base = {}) {
  const out = [];
  const walk = (n, f) => {
    if (n.nodeType === 3) { const t = n.textContent.replace(/\s+/g, ' '); if (t) out.push({ text: t, ...f }); return; }
    if (n.nodeType !== 1) return;
    const tg = n.tagName; if (n.classList?.contains('no-print') || tg === 'SVG' || tg === 'svg' || tg === 'BUTTON' || tg === 'SCRIPT') return;
    if (tg === 'BR') { out.push({ br: true }); return; }
    if (tg === 'IMG') return;
    const g = { ...f };
    if (tg === 'B' || tg === 'STRONG' || tg === 'TH' || (n.style && Number(n.style.fontWeight) >= 700)) g.b = true;
    if (tg === 'I' || tg === 'EM') g.i = true;
    if (tg === 'SMALL') g.sm = true;
    if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') { const v = n.value || ''; if (v) out.push({ text: v, ...g }); return; }
    n.childNodes.forEach((c) => walk(c, g));
  };
  walk(el, base);
  if (out.length) { out[0].text && (out[0].text = out[0].text.replace(/^\s+/, '')); const l = out[out.length - 1]; l.text && (l.text = l.text.replace(/\s+$/, '')); }
  return out.filter((r) => r.br || r.text);
}
const BLOCK_TAGS = new Set(['P', 'DIV', 'SECTION', 'ARTICLE', 'H1', 'H2', 'H3', 'H4', 'H5', 'OL', 'UL', 'LI', 'TABLE', 'HEADER', 'FOOTER', 'FORM', 'LABEL', 'DETAILS', 'SUMMARY', 'FIGURE', 'MAIN']);
function domToBlocks(root) {
  const B = [];
  const skip = (n) => n.nodeType === 1 && (n.classList.contains('no-print') || n.classList.contains('no-doc') || ['SCRIPT', 'STYLE', 'SVG', 'svg', 'CANVAS', 'BUTTON', 'IMG', 'VIDEO', 'AUDIO', 'SELECT', 'NAV', 'ASIDE'].includes(n.tagName) || getComputedStyle(n).display === 'none');
  const hasBlock = (n) => [...n.children].some((c) => BLOCK_TAGS.has(c.tagName) && !skip(c));
  const visit = (n, top) => {
    if (n.nodeType !== 1 || (!top && skip(n))) return;
    const tg = n.tagName; const cls = n.classList;
    if (cls.contains('d-title') || tg === 'H1') { B.push({ t: 'title', runs: inlineRuns(n) }); return; }
    if (cls.contains('d-sub')) { B.push({ t: 'p', runs: inlineRuns(n), align: 'center' }); return; }
    if (cls.contains('d-kop')) { B.push({ t: 'kop', lines: [...n.querySelectorAll('.kl')].map((x) => ({ runs: inlineRuns(x), big: x.classList.contains('big') })) }); return; }
    if (cls.contains('d-sig')) { B.push({ t: 'sig', cols: [...n.children].map((c) => [...c.querySelectorAll('.sl')].map((x) => ({ runs: inlineRuns(x), gap: x.classList.contains('gap') }))) }); return; }
    if (cls.contains('kpi')) { B.push({ t: 'p', runs: [{ text: ($('.lbl', n)?.textContent || '') + ': ', b: true }, { text: [$('.val', n)?.textContent, $('.sub', n)?.textContent].filter(Boolean).join(' · ') }] }); return; }
    if (/^H[2-5]$/.test(tg)) { B.push({ t: 'h', runs: inlineRuns(n), lv: Number(tg[1]) }); return; }
    if (tg === 'OL' || tg === 'UL') { [...n.children].filter((c) => c.tagName === 'LI' && !skip(c)).forEach((li, i) => B.push({ t: 'li', runs: inlineRuns(li), mark: tg === 'OL' ? `${i + 1}.` : '•' })); return; }
    if (tg === 'TABLE') {
      const rows = [...n.querySelectorAll('tr')].filter((tr) => !skip(tr)).map((tr) => [...tr.children].filter((c) => !skip(c)).map((c) => ({ runs: inlineRuns(c, c.tagName === 'TH' ? { b: true } : {}), head: c.tagName === 'TH', span: Number(c.colSpan || 1), num: c.classList.contains('num') })));
      if (rows.length) B.push({ t: 'table', rows, plain: cls.contains('d-plain') }); return;
    }
    if (!hasBlock(n)) { const runs = inlineRuns(n); if (runs.length) B.push({ t: 'p', runs, align: getComputedStyle(n).textAlign === 'center' ? 'center' : getComputedStyle(n).textAlign === 'right' ? 'right' : (cls.contains('d-just') ? 'both' : null) }); return; }
    [...n.childNodes].forEach((c) => {
      if (c.nodeType === 3 && c.textContent.trim()) B.push({ t: 'p', runs: [{ text: c.textContent.trim() }] });
      else visit(c);
    });
  };
  visit(root, true);
  return B;
}
function buildDocx(blocks, { orient = 'portrait' } = {}) {
  const W = 12189, H = 18709; const land = orient === 'landscape'; const M = 1134;
  const bodyW = (land ? H : W) - 2 * M;
  const run = (r, extra = '') => {
    if (r.br) return '<w:r><w:br/></w:r>';
    const ar = isAr(r.text);
    const pr = `${r.b ? '<w:b/><w:bCs/>' : ''}${r.i ? '<w:i/><w:iCs/>' : ''}${r.sz ? `<w:sz w:val="${r.sz}"/><w:szCs w:val="${r.sz}"/>` : r.sm ? '<w:sz w:val="18"/><w:szCs w:val="18"/>' : ''}${ar ? '<w:rtl/>' : ''}${extra}`;
    return `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}<w:t xml:space="preserve">${xesc(r.text)}</w:t></w:r>`;
  };
  const para = (runs, { align, style, ind, after = 80, before = 0, keep, size, bold } = {}) =>
    `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ''}${keep ? '<w:keepNext/>' : ''}<w:spacing w:before="${before}" w:after="${after}"/>${ind ? `<w:ind w:left="${ind}" w:hanging="${ind === 360 ? 360 : 300}"/>` : ''}${align ? `<w:jc w:val="${align}"/>` : ''}</w:pPr>${runs.map((r) => run({ ...r, b: r.b || bold, sz: size || r.sz })).join('')}</w:p>`;
  const tbl = (rows, plain) => {
    const ncol = Math.max(...rows.map((r) => r.reduce((s, c) => s + c.span, 0)));
    const wt = Array(ncol).fill(4.5);
    rows.forEach((r) => { let ci = 0; r.forEach((c) => { if (c.span === 1) { const t = c.runs.map((x) => x.text || '').join(''); const longest = Math.max(0, ...t.split(/\s+/).map((w) => w.length)); wt[ci] = Math.max(wt[ci], Math.min(t.length, 26), longest + 2); } ci += c.span; }); });
    const tw = wt.reduce((a, b) => a + b, 0); const cws = wt.map((w) => Math.floor((bodyW * w) / tw));
    const cwOf = (i, span) => cws.slice(i, i + span).reduce((a, b) => a + b, 0);
    const border = plain ? '<w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>'
      : '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((s) => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="7A8699"/>`).join('') + '</w:tblBorders>';
    return `<w:tbl><w:tblPr><w:tblW w:w="${bodyW}" w:type="dxa"/>${border}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr>
      <w:tblGrid>${cws.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>
      ${rows.map((r, ri) => { let ci = 0; return `<w:tr><w:trPr><w:cantSplit/>${ri === 0 && r.every((c) => c.head) ? '<w:tblHeader/>' : ''}</w:trPr>${r.map((c) => { const w = cwOf(ci, c.span); ci += c.span; return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${c.span > 1 ? `<w:gridSpan w:val="${c.span}"/>` : ''}${c.head && !plain ? '<w:shd w:val="clear" w:color="auto" w:fill="E3ECFD"/>' : ''}</w:tcPr>${para(c.runs.length ? c.runs : [{ text: '' }], { after: 0, align: c.num ? 'right' : c.head && !plain ? 'center' : null })}</w:tc>`; }).join('')}</w:tr>`; }).join('')}</w:tbl>${para([{ text: '' }], { after: 0 })}`;
  };
  let x = '';
  blocks.forEach((b) => {
    if (b.t === 'kop') {
      b.lines.forEach((l, i) => { x += para(l.runs, { align: 'center', after: 0, size: l.big ? 30 : 22, bold: l.big || i === 0 }); });
      x += `<w:p><w:pPr><w:pBdr><w:bottom w:val="thickThinSmallGap" w:sz="18" w:space="1" w:color="0B2A5B"/></w:pBdr><w:spacing w:after="200"/></w:pPr></w:p>`;
    } else if (b.t === 'title') x += para(b.runs, { align: 'center', after: 40, size: 28, bold: true, keep: true });
    else if (b.t === 'h') x += para(b.runs, { after: 80, before: 180, bold: true, keep: true, size: b.lv <= 2 ? 26 : 24 });
    else if (b.t === 'li') x += para([{ text: b.mark + '\t' }, ...b.runs], { ind: 360, after: 40, align: 'both' });
    else if (b.t === 'table') x += tbl(b.rows, b.plain);
    else if (b.t === 'sig') {
      const n = b.cols.length; const cw = Math.floor(bodyW / n);
      x += `<w:tbl><w:tblPr><w:tblW w:w="${bodyW}" w:type="dxa"/><w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders></w:tblPr><w:tblGrid>${b.cols.map(() => `<w:gridCol w:w="${cw}"/>`).join('')}</w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr>${b.cols.map((c) => `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/></w:tcPr>${c.map((l) => para(l.runs.length ? l.runs : [{ text: '' }], { align: 'center', after: 0, before: l.gap ? 1100 : 0 })).join('') || para([{ text: '' }])}</w:tc>`).join('')}</w:tr></w:tbl>`;
    } else x += para(b.runs, { align: b.align, after: 100 });
  });
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>${x}<w:sectPr><w:pgSz w:w="${land ? H : W}" w:h="${land ? W : H}"${land ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="${M}" w:right="${M}" w:bottom="${M}" w:left="${M}" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Traditional Arabic"/><w:sz w:val="22"/><w:szCs w:val="26"/><w:lang w:val="id-ID" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>`;
  const files = [
    { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>' },
    { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' },
    { name: 'word/_rels/document.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
    { name: 'word/document.xml', data: doc }, { name: 'word/styles.xml', data: styles }
  ];
  return makeZip(files, { bom: false, type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

/* ---------- baca tabel tempelan Excel / CSV / XLSX ---------- */
const MONTHS = { jan: 1, januari: 1, january: 1, feb: 2, februari: 2, february: 2, mar: 3, maret: 3, march: 3, apr: 4, april: 4, mei: 5, may: 5, jun: 6, juni: 6, june: 6, jul: 7, juli: 7, july: 7,
  agu: 8, ags: 8, agustus: 8, aug: 8, august: 8, sep: 9, sept: 9, september: 9, okt: 10, oktober: 10, oct: 10, october: 10, nov: 11, november: 11, nop: 11, des: 12, desember: 12, dec: 12, december: 12 };
function parseDateAny(v) {
  if (v == null) return null; let s = String(v).trim(); if (!s) return null;
  if (/^\d{5}(\.\d+)?$/.test(s)) { const n = Math.floor(Number(s)); if (n > 30000 && n < 80000) { const d = new Date(Date.UTC(1899, 11, 30) + n * 864e5); return d.toISOString().slice(0, 10); } }
  let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/); if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; }
  m = s.toLowerCase().match(/(\d{1,2})\s+([a-z]+)\.?\s+(\d{4})/); if (m && MONTHS[m[2]]) return `${m[3]}-${String(MONTHS[m[2]]).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  m = s.toLowerCase().match(/([a-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})/); if (m && MONTHS[m[1]]) return `${m[3]}-${String(MONTHS[m[1]]).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  return null;
}
const COLS = { no: /^(no\.?|nomor|#)$/, reg: /(reg|stambuk|nis|nomor induk|no\.?\s*induk|id)/, name: /(name|nama)/, cls: /(class|kelas|rombel)/, hostel: /(hostel|asrama|rayon|gedung)/, room: /(room|kamar)/, date: /(day|date|hari|tanggal|tgl)/ };
function parsePasted(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n').filter((l) => l.trim());
  if (!lines.length) return { rows: [], cols: {} };
  const sep = lines[0].includes('\t') ? '\t' : (lines[0].split(';').length > lines[0].split(',').length ? ';' : ',');
  const split = (l) => { if (sep === '\t') return l.split('\t'); const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === sep && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; };
  const grid = lines.map(split).map((r) => r.map((c) => c.trim()));
  return gridToRows(grid);
}
function gridToRows(grid) {
  let hi = grid.findIndex((r) => r.some((c) => COLS.name.test(String(c).toLowerCase())));
  const cols = {};
  if (hi >= 0) grid[hi].forEach((h, i) => { const k = String(h).toLowerCase().trim(); for (const [key, re] of Object.entries(COLS)) if (cols[key] == null && re.test(k) && !(key === 'reg' && COLS.name.test(k))) { cols[key] = i; break; } });
  else { hi = -1; Object.assign(cols, { no: 0, reg: 1, name: 2, cls: 3, hostel: 4, room: 5, date: 6 }); }
  const rows = []; let lastDate = null;
  grid.slice(hi + 1).forEach((r) => {
    const g = (k) => (cols[k] != null ? String(r[cols[k]] ?? '').trim() : '');
    const name = g('name'); const reg = g('reg'); if (!name && !reg) return;
    const d = parseDateAny(g('date')); if (d) lastDate = d;
    rows.push({ no: Number(g('no')) || rows.length + 1, reg, name, cls: g('cls'), hostel: g('hostel'), room: g('room'), date: d || lastDate });
  });
  return { rows, cols };
}
async function readXlsx(file) {
  const buf = new Uint8Array(await file.arrayBuffer()); const dv = new DataView(buf.buffer);
  let eocd = -1; for (let i = buf.length - 22; i >= 0; i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('Berkas Excel tidak terbaca');
  const n = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true); const ents = {};
  for (let i = 0; i < n; i++) {
    const meth = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    ents[new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nl))] = { meth, csz, off }; p += 46 + nl + el + cl;
  }
  const get = async (name) => {
    const e = ents[name]; if (!e) return null;
    const ln = dv.getUint16(e.off + 26, true), le = dv.getUint16(e.off + 28, true); const data = buf.subarray(e.off + 30 + ln + le, e.off + 30 + ln + le + e.csz);
    if (e.meth === 0) return new TextDecoder().decode(data);
    const ds = new DecompressionStream('deflate-raw'); const out = await new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer();
    return new TextDecoder().decode(out);
  };
  const xml = (s) => new DOMParser().parseFromString(s, 'application/xml');
  const ss = await get('xl/sharedStrings.xml'); const shared = ss ? [...xml(ss).getElementsByTagName('si')].map((si) => [...si.getElementsByTagName('t')].map((t) => t.textContent).join('')) : [];
  const sheetName = Object.keys(ents).filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0];
  const sx = xml(await get(sheetName)); const grid = [];
  [...sx.getElementsByTagName('row')].forEach((row) => {
    const r = [];
    [...row.getElementsByTagName('c')].forEach((c) => {
      const ref = c.getAttribute('r') || ''; const col = ref.replace(/\d+/g, '').split('').reduce((s, ch) => s * 26 + ch.charCodeAt(0) - 64, 0) - 1;
      const t = c.getAttribute('t'); const v = c.getElementsByTagName('v')[0]?.textContent ?? c.getElementsByTagName('t')[0]?.textContent ?? '';
      r[col] = t === 's' ? shared[Number(v)] : v;
    });
    grid.push(Array.from(r, (x) => x ?? ''));
  });
  return gridToRows(grid.filter((r) => r.some((x) => String(x).trim())));
}

/* ---------- kehadiran ---------- */
const AKIND = { istima: ["Istima' pagi", '04:45', '06:00'], kursus: ['Kursus komputer', '15:45', '17:00'], terbuka: ['Sesi terbuka', '15:45', '16:30'], lainnya: ['Kegiatan lain', '', ''] };
const AST = { hadir: ['Hadir', 'ok', 'H'], izin: ['Izin', 'warn', 'I'], sakit: ['Sakit', 'blue', 'S'], alpa: ['Alpa · belum izin', 'bad', 'A'], belum: ['Belum dicatat', 'gray', '–'] };
const hm = (t) => (t ? String(t).slice(0, 5).replace(':', '.') : '');
const isoD = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const dLong = (s) => new Date(s + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const dShort = (s) => new Date(s + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);

function openImportModal(onDone) {
  let parsed = null; let checked = null;
  const m = modal({ title: 'Impor daftar peserta (dari Excel)', wide: true, body: `<div class="col">
    <p class="muted mt0">Salin tabel dari Excel (kolom <b>No · Reg No. · Name · Class · Hostel · Room · Day/Date</b>) lalu tempel di bawah, atau pilih berkas <b>.xlsx / .csv</b>. Tanggal cukup ditulis di baris pertama tiap hari; baris di bawahnya ikut tanggal itu.</p>
    <textarea class="inp mono" id="imTxt" rows="7" placeholder="No&#9;Reg No.&#9;Name&#9;Class&#9;Hostel&#9;Room&#9;Day/Date&#10;1&#9;89631&#9;Naufal Fajar Herawan&#9;2-B&#9;Syanggit 2&#9;2&#9;Wednesday, 09 December 2026"></textarea>
    <div class="row"><label class="btn ghost sm" style="cursor:pointer">📂 Pilih berkas Excel/CSV<input type="file" id="imFile" accept=".xlsx,.csv,.tsv,.txt" hidden></label><small class="muted" id="imFn"></small></div>
    <div class="grid g3"><label class="f">Jenis kegiatan<select class="inp" id="imKind">${Object.entries(AKIND).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select></label>
      <label class="f">Jam mulai<input class="inp" type="time" id="imS" value="04:45"></label><label class="f">Jam selesai<input class="inp" type="time" id="imE" value="06:00"></label></div>
    <div class="grid g3"><label class="f">Judul acara (opsional)<input class="inp" id="imTitle" placeholder="mis. Istima' pagi · Gelombang 3"></label>
      <label class="f">Tempat<input class="inp" id="imPlace" value="Laboratorium Bahasa"></label>
      <label class="f">Tanggal jika tabel tanpa tanggal<input class="inp" type="date" id="imDate" value="${isoD(new Date())}"></label></div>
    <div class="grid g2"><label class="f">Gelombang<select class="inp" id="imWave"><option value="">– Tidak dimasukkan ke gelombang –</option><option value="new">+ Buat gelombang baru…</option></select></label>
      <label class="f" id="imNewW" style="display:none">Nama gelombang baru<input class="inp" id="imWName" placeholder="mis. Gelombang 3 · Desember 2026"></label></div>
    <div id="imPrev"></div>
    <div class="row end"><button class="btn ghost" id="imCheck">Periksa data</button><button class="btn" id="imSave" disabled>Simpan ke kehadiran</button></div></div>`,
  onMount: async (mm) => {
    const el = mm.el; const ws = await getWaves();
    $('#imWave', el).insertAdjacentHTML('beforeend', ws.map((w) => `<option value="${w.id}">${esc(w.name)}</option>`).join(''));
    $('#imWave', el).onchange = (e) => { $('#imNewW', el).style.display = e.target.value === 'new' ? '' : 'none'; };
    $('#imKind', el).onchange = (e) => { const k = AKIND[e.target.value]; $('#imS', el).value = k[1]; $('#imE', el).value = k[2]; };
    const reset = () => { checked = null; $('#imSave', el).disabled = true; };
    $('#imTxt', el).oninput = () => { parsed = null; reset(); };
    $('#imFile', el).onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return; $('#imFn', el).textContent = f.name; reset();
      try { parsed = /\.xlsx$/i.test(f.name) ? await readXlsx(f) : parsePasted(await f.text()); $('#imTxt', el).value = ''; toast(`${parsed.rows.length} baris terbaca dari ${f.name}.`, 'ok'); } catch (er) { toast('Berkas tidak terbaca. Coba salin-tempel tabelnya.', 'bad'); }
    };
    const payload = (dry) => {
      const p = parsed && !$('#imTxt', el).value.trim() ? parsed : parsePasted($('#imTxt', el).value);
      const fb = $('#imDate', el).value; const wv = $('#imWave', el).value;
      return { dry, kind: $('#imKind', el).value, title: $('#imTitle', el).value.trim(), starts: $('#imS', el).value, ends: $('#imE', el).value, place: $('#imPlace', el).value.trim(),
        wave_id: wv && wv !== 'new' ? Number(wv) : null, new_wave: wv === 'new' ? $('#imWName', el).value.trim() : null, rows: p.rows.map((r) => ({ ...r, date: r.date || fb || null })) };
    };
    $('#imCheck', el).onclick = async () => {
      const pl = payload(true); if (!pl.rows.length) { toast('Belum ada baris yang terbaca. Pastikan ada kolom Name/Nama.', 'bad'); return; }
      $('#imPrev', el).innerHTML = spinner();
      try {
        checked = await admRpc('lab_admin_att_import', { p_data: pl });
        const rs = checked.rows; const ok = rs.filter((r) => r.sid).length; const dates = [...new Set(rs.map((r) => r.date).filter(Boolean))];
        $('#imPrev', el).innerHTML = `<div class="row mb8" style="gap:8px;flex-wrap:wrap"><span class="chip ok">✓ ${ok} cocok</span>${rs.length - ok ? `<span class="chip bad">✗ ${rs.length - ok} tidak ditemukan</span>` : ''}<span class="chip">${dates.length} hari: ${dates.map(dShort).join(', ') || '–'}</span></div>
          <div class="tbl-wrap" style="max-height:300px;overflow:auto"><table class="tbl"><thead><tr><th>No</th><th>Reg No.</th><th>Nama di tabel</th><th>Kelas</th><th>Tanggal</th><th>Di aplikasi</th></tr></thead><tbody>${rs.map((r) => `<tr class="${r.sid ? '' : 'row-bad'}"><td>${esc(r.no ?? '')}</td><td>${esc(r.reg || '')}</td><td>${esc(r.name || '')}</td><td>${esc(r.cls || '')}</td><td>${r.date ? dShort(r.date) : '<span class="bad">–</span>'}</td>
            <td>${r.sid ? `✓ ${esc(r.db_name)} <small class="muted">${esc(r.db_stambuk || '')} · ${esc(r.db_rombel || '')}${r.how === 'name' ? ' · cocok lewat nama' : ''}</small>` : `<span class="bad">${r.how === 'ambiguous' ? 'Nama kembar, isi Reg No.' : 'Tidak ditemukan'}</span>`}</td></tr>`).join('')}</tbody></table></div>
          ${rs.length - ok ? '<p class="muted mt8" style="font-size:13px">Baris yang tidak ditemukan dilewati. Periksa Reg No.-nya, atau tambahkan santrinya dulu di menu Santri.</p>' : ''}`;
        $('#imSave', el).disabled = !ok || rs.some((r) => r.sid && !r.date);
        if (rs.some((r) => r.sid && !r.date)) toast('Ada baris tanpa tanggal. Isi “Tanggal jika tabel tanpa tanggal”.', 'bad');
      } catch (er) { $('#imPrev', el).innerHTML = ''; handleErr(er); }
    };
    $('#imSave', el).onclick = async () => {
      const pl = payload(false); if (pl.new_wave === '') { toast('Isi nama gelombang baru.', 'bad'); return; }
      $('#imSave', el).disabled = true;
      try { const r = await admRpc('lab_admin_att_import', { p_data: pl }); A.waves = null; const n = r.rows.filter((x) => x.sid).length; toast(`${n} santri masuk ke ${Object.keys(r.events).length} acara.`, 'ok'); mm.close(); onDone && onDone(r); } catch (er) { $('#imSave', el).disabled = false; handleErr(er); }
    };
  } });
}

route(/^\/admin\/attendance$/, async () => {
  if (!needAdmin()) return; await loadAdm();
  admShell('attendance', 'Kehadiran', spinner(), '<button class="btn sm" id="atImp">📥 Impor dari Excel</button><a class="btn ghost sm" href="#/admin/minutes">🧾 Berita acara</a>');
  let mon = A.attMon || isoD(new Date()).slice(0, 7);
  const load = async () => {
    A.attMon = mon; const [y, mm] = mon.split('-').map(Number);
    const from = `${mon}-01`; const to = isoD(new Date(y, mm, 0));
    const evs = await admRpc('lab_admin_att_events', { p_from: from, p_to: to });
    const tot = evs.reduce((s, e) => { ['n', 'hadir', 'izin', 'sakit', 'alpa', 'belum'].forEach((k) => { s[k] = (s[k] || 0) + e[k]; }); return s; }, {});
    const byDay = {}; evs.forEach((e) => { (byDay[e.event_date] = byDay[e.event_date] || []).push(e); });
    const monName = new Date(y, mm - 1, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    body().innerHTML = `<div class="row between mb16" style="flex-wrap:wrap;gap:10px"><div class="row" style="gap:6px"><button class="btn ghost sm" data-mv="-1">‹</button><b style="min-width:150px;text-align:center">${monName}</b><button class="btn ghost sm" data-mv="1">›</button></div>
        <a class="btn ghost sm" href="#/admin/minutes?period=month&d=${from}">Rekap & berita acara bulan ini</a></div>
      <div class="grid g4 mb16"><div class="kpi"><div class="lbl">Acara</div><div class="val">${num(evs.length)}</div><div class="sub">${num(tot.n || 0)} kursi terdaftar</div></div>
        <div class="kpi"><div class="lbl">Hadir</div><div class="val">${pct(tot.hadir || 0, (tot.n || 0) - (tot.belum || 0))}%</div><div class="sub">${num(tot.hadir || 0)} kehadiran</div></div>
        <div class="kpi"><div class="lbl">Izin · Sakit</div><div class="val">${num((tot.izin || 0) + (tot.sakit || 0))}</div><div class="sub">dengan keterangan</div></div>
        <div class="kpi"><div class="lbl">Alpa (belum izin)</div><div class="val" style="color:var(--bad)">${num(tot.alpa || 0)}</div><div class="sub">${num(tot.belum || 0)} belum dicatat</div></div></div>
      ${evs.length ? Object.entries(byDay).map(([d, es]) => `<h4 class="mt16">${dLong(d)}</h4><div class="att-list">${es.map((e) => {
        const done = e.n - e.belum;
        return `<a class="card att-ev" href="#/admin/attendance/${e.id}"><div class="row between"><div><b>${esc(e.title)}</b><div class="muted" style="font-size:13px">${AKIND[e.kind]?.[0] || e.kind}${e.starts ? ` · ${hm(e.starts)}${e.ends ? '–' + hm(e.ends) : ''}` : ''}${e.wave_name ? ` · ${esc(e.wave_name)}` : ''}</div></div><span class="att-pct">${done ? pct(e.hadir, done) + '%' : '–'}</span></div>
          <div class="att-bar">${['hadir', 'izin', 'sakit', 'alpa', 'belum'].map((k) => `<i class="s-${k}" style="flex:${e[k]}"></i>`).join('')}</div>
          <div class="att-cnt"><span class="chip ok">H ${e.hadir}${e.auto ? ` <small>(${e.auto} otomatis)</small>` : ''}</span><span class="chip warn">I ${e.izin}</span><span class="chip blue">S ${e.sakit}</span><span class="chip bad">A ${e.alpa}</span>${e.belum ? `<span class="chip gray">${e.belum} belum</span>` : ''}<span class="muted" style="margin-left:auto;font-size:13px">${e.n} peserta</span></div></a>`;
      }).join('')}</div>`).join('') : `<div class="card empty" style="text-align:center;padding:36px"><div style="font-size:40px">📋</div><p>Belum ada acara di bulan ini.</p><p class="muted">Tekan <b>Impor dari Excel</b>, lalu tempel daftar gelombang. Setiap tanggal otomatis menjadi satu acara.</p></div>`}`;
    $$('[data-mv]', body()).forEach((b) => { b.onclick = () => { const d = new Date(y, mm - 1 + Number(b.dataset.mv), 1); mon = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; load(); }; });
  };
  $('#atImp').onclick = () => openImportModal((r) => { const d = Object.keys(r.events).sort()[0]; if (d) mon = d.slice(0, 7); load(); });
  await load();
});

/* ulangi acara ke tanggal lain: judul, jam, tempat, gelombang, dan daftar peserta disalin; status mulai dari "belum dicatat" */
const DOW = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return isoD(d); };
function openRepeatModal(D, onDone) {
  const e = D.event; const n = D.rows.length; let dates = new Set([addDays(e.event_date, 7)]);
  const wd0 = new Date(e.event_date + 'T00:00:00').getDay();
  const m = modal({ title: '🔁 Ulangi acara', wide: true, body: `<div class="col">
    <p class="muted mt0">Acara <b>${esc(e.title)}</b> (${dLong(e.event_date)}${e.starts ? `, ${hm(e.starts)}${e.ends ? '–' + hm(e.ends) : ''}` : ''}) disalin ke tanggal lain beserta <b>${n} peserta</b>, jadi tidak perlu impor Excel lagi. Status kehadiran di acara baru dimulai dari <i>belum dicatat</i>. Bila di tanggal itu sudah ada acara yang sama, pesertanya digabungkan.</p>
    <div class="rp-tabs row" style="gap:6px"><button type="button" class="btn sm" data-md="pick">📅 Pilih tanggal</button><button type="button" class="btn ghost sm" data-md="rule">🔁 Berulang</button></div>
    <div data-pane="pick"><div class="row" style="gap:8px;flex-wrap:wrap"><input class="inp" type="date" id="rpD" value="${addDays(e.event_date, 1)}" style="max-width:200px"><button class="btn ghost sm" id="rpAdd">+ Tambah tanggal</button>
      <button class="btn ghost sm" data-q="1">Besok dari acara</button><button class="btn ghost sm" data-q="7">Pekan depan</button><button class="btn ghost sm" data-q="14">2 pekan lagi</button></div></div>
    <div data-pane="rule" class="hidden"><div class="grid g3"><label class="f">Ulangi setiap<select class="inp" id="rpEv"><option value="week">Pekan, hari yang sama (${DOW[wd0]})</option><option value="day">Hari</option><option value="days">Hari tertentu dalam pekan</option></select></label>
      <label class="f">Mulai<input class="inp" type="date" id="rpFrom" value="${addDays(e.event_date, 1)}"></label><label class="f">Sampai<input class="inp" type="date" id="rpTo" value="${addDays(e.event_date, 28)}"></label></div>
      <div id="rpDays" class="row hidden" style="gap:10px;flex-wrap:wrap">${[6, 0, 1, 2, 3, 4, 5].map((d) => `<label class="row" style="gap:4px"><input type="checkbox" value="${d}" ${d === wd0 ? 'checked' : ''}> ${DOW[d]}</label>`).join('')}</div>
      <div class="row mt8" style="gap:8px"><label class="row" style="gap:6px"><input type="checkbox" id="rpNoFri" checked> Lewati hari Jumat</label><button class="btn ghost sm" id="rpGen">Buat daftar tanggal</button></div></div>
    <div><b>Tanggal acara baru</b> <small class="muted" id="rpCnt"></small><div id="rpList" class="rp-list mt8"></div></div>
    <div class="row end"><button class="btn ghost" data-close>Batal</button><button class="btn" id="rpGo">Buat acara</button></div></div>`,
  onMount: (mm) => {
    const el = mm.el;
    const paint = () => {
      const L = [...dates].filter((d) => d && d !== e.event_date).sort();
      $('#rpList', el).innerHTML = L.length ? L.map((d) => `<span class="chip rp-d">${dShort(d)} <small>${d.slice(0, 4)}</small><button type="button" title="Hapus" data-x="${d}">×</button></span>`).join('') : '<span class="muted">Belum ada tanggal. Tambahkan tanggal di atas.</span>';
      $('#rpCnt', el).textContent = L.length ? `· ${L.length} acara` : ''; $('#rpGo', el).textContent = L.length ? `Buat ${L.length} acara` : 'Buat acara'; $('#rpGo', el).disabled = !L.length;
      $$('[data-x]', el).forEach((b) => { b.onclick = () => { dates.delete(b.dataset.x); paint(); }; });
    };
    $$('[data-md]', el).forEach((b) => { b.onclick = () => { $$('[data-md]', el).forEach((x) => x.classList.toggle('ghost', x !== b)); $$('[data-pane]', el).forEach((p) => p.classList.toggle('hidden', p.dataset.pane !== b.dataset.md)); }; });
    $('#rpAdd', el).onclick = () => { const v = $('#rpD', el).value; if (v) { dates.add(v); paint(); } };
    $$('[data-q]', el).forEach((b) => { b.onclick = () => { dates.add(addDays(e.event_date, Number(b.dataset.q))); paint(); }; });
    $('#rpEv', el).onchange = (ev) => $('#rpDays', el).classList.toggle('hidden', ev.target.value !== 'days');
    $('#rpGen', el).onclick = () => {
      const f = $('#rpFrom', el).value; const t = $('#rpTo', el).value; const mode = $('#rpEv', el).value; const noFri = $('#rpNoFri', el).checked;
      if (!f || !t || t < f) return toast('Isi tanggal mulai dan sampai dengan benar.', 'bad');
      const pick = new Set($$('#rpDays input:checked', el).map((x) => Number(x.value))); const out = [];
      for (let d = f; d <= t && out.length < 90; d = addDays(d, 1)) {
        const w = new Date(d + 'T00:00:00').getDay();
        if (noFri && w === 5) continue;
        if (mode === 'week' && w !== wd0) continue;
        if (mode === 'days' && !pick.has(w)) continue;
        out.push(d);
      }
      if (!out.length) return toast('Tidak ada tanggal yang cocok dengan pola itu.', 'bad');
      dates = new Set(out); paint(); toast(`${out.length} tanggal disiapkan. Periksa daftarnya, hapus yang libur.`, 'ok');
    };
    $('[data-close]', el).onclick = () => mm.close();
    $('#rpGo', el).onclick = async () => {
      const L = [...dates].filter((d) => d !== e.event_date).sort(); if (!L.length) return;
      if (L.length > 90) return toast('Maksimal 90 tanggal sekali buat.', 'bad');
      $('#rpGo', el).disabled = true;
      try {
        const r = await admRpc('lab_admin_att_repeat', { p_id: e.id, p_dates: L });
        const made = r.events.filter((x) => x.new).length; const merged = r.events.length - made;
        $('.col', el).innerHTML = `<p>✅ <b>${made} acara baru</b> dibuat${merged ? `, ${merged} acara yang sudah ada digabung pesertanya` : ''}. Masing-masing berisi ${r.people} peserta.</p>
          <div class="rp-list">${r.events.map((x) => `<a class="chip ${x.new ? 'ok' : ''}" href="#/admin/attendance/${x.id}">${dShort(x.date)}${x.new ? '' : ' · digabung'}</a>`).join('')}</div>
          <div class="row end mt16"><button class="btn ghost" data-close2>Tutup</button><button class="btn" data-month="${L[0].slice(0, 7)}">Lihat di daftar acara</button></div>`;
        $('[data-close2]', el).onclick = () => mm.close();
        $('[data-month]', el).onclick = (ev) => { A.attMon = ev.target.dataset.month; mm.close(); go('/admin/attendance'); };
        $$('.rp-list a', el).forEach((a) => a.addEventListener('click', () => mm.close()));
        onDone && onDone(r);
      } catch (er) { $('#rpGo', el).disabled = false; handleErr(er); }
    };
    paint();
  } });
  return m;
}

route(/^\/admin\/attendance\/(\d+)$/, async (id) => {
  if (!needAdmin()) return; await loadAdm();
  admShell('attendance', 'Daftar hadir', spinner(), `<a class="btn ghost sm" href="#/admin/minutes?event=${id}">🧾 Berita acara</a><a class="btn ghost sm" href="#/admin/gallery?event=${id}">📸 Galeri</a><button class="btn ghost sm" data-print="#attSheet" data-name="daftar-hadir">🖨️ Cetak daftar hadir</button><button class="btn sm" id="evRep">🔁 Ulangi acara</button><button class="btn ghost sm" id="evEd">✏️ Ubah acara</button>`);
  let D = await admRpc('lab_admin_att_event', { p_id: Number(id) }); let flt = 'all'; let q = '';
  const save = async (items) => { try { D = await admRpc('lab_admin_att_mark', { p_event: Number(id), p_items: items }); draw(); } catch (e) { handleErr(e); } };
  const draw = () => {
    const e = D.event; const rs = D.rows; const c = (k) => rs.filter((r) => r.eff === k).length; const done = rs.length - c('belum');
    const list = rs.filter((r) => (flt === 'all' || r.eff === flt) && (!q || r.name.toLowerCase().includes(q) || String(r.stambuk).includes(q)));
    $('.adm-title').textContent = e.title;
    body().innerHTML = `<div class="card mb16 no-print"><div class="row between" style="flex-wrap:wrap;gap:8px"><div><h3 class="mt0 mb0">${esc(e.title)}</h3><div class="muted">${dLong(e.event_date)}${e.starts ? ` · ${hm(e.starts)}${e.ends ? '–' + hm(e.ends) : ''} WIB` : ''}${e.place ? ` · ${esc(e.place)}` : ''}${e.wave_name ? ` · ${esc(e.wave_name)}` : ''}</div></div>
        <div class="att-big"><b>${done ? pct(c('hadir'), done) : 0}%</b><small>hadir</small></div></div>
        <div class="att-cnt mt8">${Object.entries(AST).map(([k, v]) => `<button class="chip ${v[1]} ${flt === k ? 'sel' : ''}" data-f="${k}">${v[0]} · ${c(k)}</button>`).join('')}<button class="chip ${flt === 'all' ? 'sel' : ''}" data-f="all">Semua · ${rs.length}</button></div></div>
      <div class="row mb16 no-print" style="gap:8px;flex-wrap:wrap"><input class="inp" id="atQ" placeholder="Cari nama / stambuk…" value="${esc(q)}" style="flex:1 1 200px">
        <button class="btn ghost sm" id="atSeen" title="Santri yang terdeteksi masuk aplikasi atau berlatih pada sesi ini">✓ Tetapkan yang terdeteksi = Hadir</button><button class="btn ghost sm" id="atRest">Sisa belum dicatat = Alpa</button><button class="btn ghost sm" id="atAdd">+ Tambah santri</button></div>
      <div class="card pg-list no-print">${list.map((r) => `<div class="att-row" data-sid="${r.sid}">
          <span class="pg-rank">${r.no ?? ''}</span>
          <span class="att-who"><b>${esc(r.name)}</b><small>${esc(r.stambuk || '')} · ${esc(r.rombel || r.kelas || '')}${r.hostel ? ` · ${esc(r.hostel)}${r.room ? ' / ' + esc(r.room) : ''}` : ''}${r.seen ? ' · <span class="ok">● terdeteksi di lab</span>' : ''}</small></span>
          <span class="att-sw">${['hadir', 'izin', 'sakit', 'alpa'].map((k) => `<button class="s-${k} ${r.eff === k ? 'on' : ''} ${r.eff === k && r.status === 'belum' ? 'auto' : ''}" data-st="${k}" title="${AST[k][0]}${r.eff === k && r.status === 'belum' ? ' (otomatis)' : ''}">${AST[k][2]}</button>`).join('')}</span>
          <input class="inp att-note" data-note placeholder="${r.eff === 'izin' || r.eff === 'sakit' ? 'Keterangan izin…' : 'Keterangan'}" value="${esc(r.note || '')}"></div>`).join('') || '<div class="empty" style="padding:24px;text-align:center">Tidak ada santri pada saringan ini.</div>'}</div>
      <p class="muted no-print" style="font-size:13px">H = hadir, I = izin, S = sakit, A = alpa (tidak hadir dan belum izin). Tombol bergaris putus-putus berarti status otomatis: santri terdeteksi masuk aplikasi atau berlatih di sesi ini, atau acaranya sudah lewat tanpa catatan.</p>
      <div id="attSheet" class="print-only"><div class="d-title">DAFTAR HADIR</div><div class="d-sub">${esc(e.title)} · ${dLong(e.event_date)}${e.starts ? ` · ${hm(e.starts)}${e.ends ? '–' + hm(e.ends) : ''} WIB` : ''}${e.place ? ` · ${esc(e.place)}` : ''}</div>
        <table class="tbl doc-tbl"><thead><tr><th>No</th><th>Reg No.</th><th>Nama</th><th>Kelas</th><th>Asrama / Kamar</th><th>Keterangan</th><th>Paraf</th></tr></thead><tbody>${rs.map((r, i) => `<tr><td>${r.no ?? i + 1}</td><td>${esc(r.stambuk || '')}</td><td>${esc(r.name)}</td><td>${esc(r.cls || r.rombel || '')}</td><td>${esc([r.hostel, r.room].filter(Boolean).join(' / '))}</td><td>${r.eff === 'belum' ? '' : esc(AST[r.eff][0]) + (r.note ? ': ' + esc(r.note) : '')}</td><td style="min-width:70px"></td></tr>`).join('')}</tbody></table>
        <p>Hadir ${c('hadir')} · Izin ${c('izin')} · Sakit ${c('sakit')} · Alpa ${c('alpa')} · Belum dicatat ${c('belum')} · Jumlah ${rs.length}</p>
        <div class="d-sig"><div></div><div><div class="sl">Petugas Laboratorium,</div><div class="sl gap">${esc(S.adm?.full_name || '')}</div></div></div></div>`;
    $$('[data-f]', body()).forEach((b) => { b.onclick = () => { flt = b.dataset.f; draw(); }; });
    let tq; $('#atQ').oninput = (ev) => { clearTimeout(tq); tq = setTimeout(() => { q = ev.target.value.trim().toLowerCase(); const p = ev.target.selectionStart; draw(); const i = $('#atQ'); i.focus(); i.setSelectionRange(p, p); }, 250); };
    $$('.att-row', body()).forEach((row) => {
      const sid = row.dataset.sid; const r = rs.find((x) => x.sid === sid);
      $$('[data-st]', row).forEach((b) => { b.onclick = () => save([{ sid, status: r.status === b.dataset.st ? 'belum' : b.dataset.st }]); });
      const n = $('[data-note]', row); n.onchange = () => save([{ sid, note: n.value }]);
    });
    $('#atSeen').onclick = () => { const it = rs.filter((r) => r.seen && r.status === 'belum').map((r) => ({ sid: r.sid, status: 'hadir' })); if (!it.length) return toast('Tidak ada santri terdeteksi yang belum dicatat.'); save(it); };
    $('#atRest').onclick = async () => { const it = rs.filter((r) => r.eff === 'belum' || (r.status === 'belum' && r.eff === 'alpa')).map((r) => ({ sid: r.sid, status: 'alpa' })); if (!it.length) return toast('Semua sudah dicatat.'); if (await confirmBox(`Tandai ${it.length} santri yang belum dicatat sebagai alpa (tidak hadir, belum izin)?`, 'Ya, tandai')) save(it); };
    $('#atAdd').onclick = () => {
      const mm = modal({ title: 'Tambah santri ke daftar', body: `<p class="muted mt0">Tempel Reg No. atau nama, satu per baris (boleh juga tempel tabel dari Excel).</p><textarea class="inp" id="adT" rows="6"></textarea><div class="row end mt16"><button class="btn" id="adGo">Tambahkan</button></div>`,
        onMount: (m2) => { $('#adGo', m2.el).onclick = async () => {
          const txt = $('#adT', m2.el).value; let rows = parsePasted(txt).rows;
          if (!rows.length || !/\t|,|;/.test(txt)) rows = txt.split('\n').map((l) => l.trim()).filter(Boolean).map((l, i) => (/^\d+$/.test(l.replace(/\D/g, '')) && l.replace(/\D/g, '').length >= 4 && !/[a-z]/i.test(l) ? { no: rs.length + i + 1, reg: l } : { no: rs.length + i + 1, name: l }));
          rows = rows.map((r) => ({ ...r, date: e.event_date }));
          try { const r = await admRpc('lab_admin_att_import', { p_data: { kind: e.kind, title: e.title, starts: e.starts, ends: e.ends, place: e.place, wave_id: e.wave_id, rows } });
            const miss = r.rows.filter((x) => !x.sid); toast(`${r.rows.length - miss.length} ditambahkan${miss.length ? `, ${miss.length} tidak ditemukan` : ''}.`, miss.length ? 'bad' : 'ok'); m2.close(); D = await admRpc('lab_admin_att_event', { p_id: Number(id) }); draw(); } catch (er) { handleErr(er); }
        }; } });
    };
  };
  $('#evRep').onclick = () => openRepeatModal(D, () => {});
  $('#evEd').onclick = () => {
    const e = D.event;
    modal({ title: 'Ubah acara', body: `<form id="evf" class="col"><label class="f">Judul<input class="inp" name="title" value="${esc(e.title)}"></label>
      <div class="grid g2"><label class="f">Jenis<select class="inp" name="kind">${Object.entries(AKIND).map(([k, v]) => `<option value="${k}" ${e.kind === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label><label class="f">Tanggal<input class="inp" type="date" name="event_date" value="${e.event_date}"></label></div>
      <div class="grid g3"><label class="f">Mulai<input class="inp" type="time" name="starts" value="${hm(e.starts).replace('.', ':')}"></label><label class="f">Selesai<input class="inp" type="time" name="ends" value="${hm(e.ends).replace('.', ':')}"></label><label class="f">Tempat<input class="inp" name="place" value="${esc(e.place || '')}"></label></div>
      <label class="f">Catatan<textarea class="inp" name="notes">${esc(e.notes || '')}</textarea></label>
      <div class="row between"><button type="button" class="btn danger ghost" id="evDel">Hapus acara</button><button class="btn">Simpan</button></div></form>`,
    onMount: (mm) => {
      const f = $('#evf', mm.el);
      f.onsubmit = async (ev) => { ev.preventDefault(); const d = Object.fromEntries(new FormData(f)); try { D = await admRpc('lab_admin_att_save_event', { p_data: { id: Number(id), ...d } }); mm.close(); draw(); } catch (er) { handleErr(er); } };
      $('#evDel', mm.el).onclick = async () => { if (!(await confirmBox('Hapus acara ini beserta catatan kehadirannya? Data santri tidak terhapus.', 'Hapus', true))) return; try { await admRpc('lab_admin_att_save_event', { p_data: { id: Number(id), delete: true } }); mm.close(); go('/admin/attendance'); } catch (er) { handleErr(er); } };
    } });
  };
  draw();
});

/* ---------- berita acara & laporan berkala ---------- */
const PERIODS = [['day', 'Harian'], ['week', 'Mingguan'], ['ndays', 'Per … hari'], ['nweeks', 'Per … minggu'], ['month', 'Bulanan']];
function periodRange(kind, ref, n = 1) {
  const d = new Date(ref + 'T00:00:00'); n = Math.max(1, Number(n) || 1);
  if (kind === 'day') return [ref, ref];
  if (kind === 'week') { const dow = (d.getDay() + 1) % 7; const s = new Date(d); s.setDate(d.getDate() - dow); const e = new Date(s); e.setDate(s.getDate() + 6); return [isoD(s), isoD(e)]; } // pekan pondok: Sabtu–Jumat
  if (kind === 'ndays') { const e = new Date(d); e.setDate(d.getDate() + n - 1); return [ref, isoD(e)]; }
  if (kind === 'nweeks') { const e = new Date(d); e.setDate(d.getDate() + n * 7 - 1); return [ref, isoD(e)]; }
  if (kind === 'month') { return [isoD(new Date(d.getFullYear(), d.getMonth(), 1)), isoD(new Date(d.getFullYear(), d.getMonth() + 1, 0))]; }
  return [ref, ref];
}
const rangeTxt = (a, b) => (a === b ? dLong(a) : `${new Date(a + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} – ${new Date(b + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`);
const romanM = (m) => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][m - 1];

function evaluate(M, R, Rp) {
  const pos = [], neg = [], todo = []; const T = M.totals || {}; const s = R?.summary || {}; const sp = Rp?.summary || {}; const pass = R?.meta?.pass_score ?? 75;
  const recorded = (T.n || 0) - (T.belum || 0); const ar = pct(T.hadir || 0, recorded);
  if (T.n) {
    if (ar >= 85) pos.push(`Tingkat kehadiran tinggi: ${ar}% (${T.hadir} dari ${recorded} peserta yang tercatat hadir).`);
    else if (ar < 75 && recorded) neg.push(`Tingkat kehadiran baru ${ar}% (${T.hadir} dari ${recorded}). Target minimal 85%.`);
    else pos.push(`Kehadiran cukup baik: ${ar}% (${T.hadir} dari ${recorded}).`);
    if (T.alpa) {
      const names = (M.absent || []).filter((a) => a.alpa).slice(0, 6).map((a) => `${a.name} (${a.rombel || '-'})`);
      neg.push(`${T.alpa} ketidakhadiran tanpa izin (alpa)${names.length ? `, antara lain: ${names.join(', ')}` : ''}.`);
      todo.push('Konfirmasi santri yang alpa ke wali kelas atau bagian pengasuhan, lalu jadwalkan sesi susulan.');
    } else if ((T.izin || 0) + (T.sakit || 0)) pos.push('Seluruh ketidakhadiran disertai keterangan izin atau sakit; tidak ada yang alpa.');
    if (T.belum) { neg.push(`Kehadiran ${T.belum} peserta belum dicatat.`); todo.push('Lengkapi catatan kehadiran di menu Kehadiran agar rekap akurat.'); }
    if (T.auto) pos.push(`${T.auto} kehadiran terekam otomatis karena santri masuk aplikasi atau berlatih di sesi tersebut.`);
  }
  if (!s.attempts) { neg.push('Belum ada pengerjaan latihan pada periode ini.'); todo.push('Pastikan setiap sesi diisi latihan stage di aplikasi agar kemajuan terekam.'); }
  else {
    if (s.participants) { const r = pct(s.active, s.participants); (r >= 70 ? pos : neg).push(`${s.active} dari ${s.participants} peserta (${r}%) berlatih di aplikasi pada periode ini.`); }
    if (s.pass_rate != null) (s.pass_rate >= 70 ? pos : s.pass_rate < 60 ? neg : pos).push(`${num(s.pass_rate)}% pengerjaan mencapai KKM ${pass}.`);
    const avgNow = s.avg_score ?? s.avg; const avgPrev = sp.avg_score ?? sp.avg;
    if (avgNow != null && avgPrev != null && sp.attempts) {
      const dlt = avgNow - avgPrev;
      if (dlt >= 1) pos.push(`Rata-rata nilai naik ${num(dlt, 1)} poin dibanding periode sebelumnya (${num(avgPrev, 1)} → ${num(avgNow, 1)}).`);
      else if (dlt <= -1) neg.push(`Rata-rata nilai turun ${num(-dlt, 1)} poin dibanding periode sebelumnya (${num(avgPrev, 1)} → ${num(avgNow, 1)}).`);
    }
    if (s.improvement != null) (s.improvement > 0 ? pos : neg).push(s.improvement > 0 ? `Nilai tiap peserta rata-rata naik ${num(s.improvement, 1)} poin dari latihan pertama ke terakhir.` : 'Nilai peserta belum menunjukkan kenaikan dari latihan pertama ke terakhir.');
    if (s.avg_istima != null && s.avg_imla != null) {
      if (s.avg_imla < s.avg_istima - 10) { neg.push(`Kemampuan menulis (Imla' ${num(s.avg_imla, 1)}) tertinggal dari menyimak (Istima' ${num(s.avg_istima, 1)}).`); todo.push('Perbanyak dikte per potongan kalimat dan latihan letak huruf di keyboard.'); }
      else if (s.avg_istima >= pass && s.avg_imla >= pass) pos.push(`Menyimak (${num(s.avg_istima, 1)}) dan menulis (${num(s.avg_imla, 1)}) sama-sama di atas KKM.`);
    }
    const sk = (R.per_skill || []).filter((x) => x.total >= 5).sort((a, b) => b.pct - a.pct);
    if (sk.length) {
      const best = sk[0]; const worst = sk[sk.length - 1];
      if (best.pct >= 75) pos.push(`Kategori terkuat: ${SKILL[best.skill] || best.skill} (${num(best.pct)}% poin).`);
      if (worst.pct < 65) { neg.push(`Kategori terlemah: ${SKILL[worst.skill] || worst.skill} (${num(worst.pct)}% poin).`); }
    }
    const low = (R.per_unit || []).filter((u) => u.attempts >= 3 && u.avg < 60);
    if (low.length) { neg.push(`${low.length} stage rata-ratanya di bawah 60.`); }
    if (s.review_pending) { neg.push(`${s.review_pending} jawaban esai belum dikoreksi.`); todo.push('Selesaikan koreksi esai di menu Koreksi esai.'); }
    evaluationNotes(R).filter((t) => /Saran:|Ulangi|Jadwalkan|perbanyak|Perbanyak/.test(t)).forEach((t) => todo.push(t.replace(/^.*?Saran:\s*/, (m0) => m0.includes('Saran') ? '' : m0)));
    const top = (R.per_student || []).filter((p) => p.attempts >= 2).map((p) => ({ ...p, sc: p.last ?? p.avg })).filter((p) => p.sc != null).sort((a, b) => b.sc - a.sc).slice(0, 3);
    if (top.length) pos.push(`Peserta dengan nilai terakhir tertinggi: ${top.map((p) => `${p.full_name} (${num(p.sc, 0)})`).join(', ')}.`);
  }
  if (!pos.length) pos.push('Belum ada capaian menonjol yang tercatat pada periode ini.');
  if (!neg.length) neg.push('Tidak ditemukan catatan negatif dari data periode ini.');
  if (!todo.length) todo.push('Pertahankan jadwal latihan dan lanjutkan ke stage berikutnya.');
  return { pos, neg, todo: [...new Set(todo.map((t) => t.charAt(0).toUpperCase() + t.slice(1)))] };
}

route(/^\/admin\/minutes(?:\?(.*))?$/, async (qs = '') => {
  if (!needAdmin()) return; await loadAdm();
  const P = new URLSearchParams(qs || '');
  admShell('minutes', 'Berita acara & laporan', spinner(), '<button class="btn ghost sm" id="baSave" hidden>💾 Simpan suntingan</button><button class="btn sm" data-print="#baDoc" id="baPrint" disabled>🖨️ Cetak / Word (F4)</button>');
  const [waves, cfg, evs] = await Promise.all([getWaves(), admRpc('lab_admin_settings').catch(() => ({})), admRpc('lab_admin_att_events', { p_from: isoD(new Date(Date.now() - 120 * 864e5)), p_to: isoD(new Date(Date.now() + 30 * 864e5)) })]);
  const cv = (k) => { const v = cfg?.[k]; return v && typeof v === 'object' && 'value' in v ? v.value : v; };
  const st = { mode: P.get('event') ? 'event' : 'period', event: P.get('event') || '', period: P.get('period') || 'week', ref: P.get('d') || isoD(new Date()), n: 3, wave: '', kelas: '' };
  const now = new Date();
  body().innerHTML = `<div class="card no-print mb16" id="baForm">
    <div class="lang-tabs mb16"><button data-m="event">Berita acara satu kegiatan</button><button data-m="period">Laporan berkala</button></div>
    <div id="baEv" class="grid g2"><label class="f">Kegiatan<select class="inp" id="baEvent">${evs.length ? evs.map((e) => `<option value="${e.id}">${dShort(e.event_date)} · ${esc(e.title)}${e.wave_name ? ' · ' + esc(e.wave_name) : ''}</option>`).join('') : '<option value="">Belum ada kegiatan. Impor daftar di menu Kehadiran.</option>'}</select></label></div>
    <div id="baPer"><div class="pg-chips mb8">${PERIODS.map(([k, l]) => `<button class="pchip" data-p="${k}">${l}</button>`).join('')}</div>
      <div class="grid g4"><label class="f" id="baRefL">Tanggal<input class="inp" type="date" id="baRef"></label><label class="f" id="baNL">Jumlah<input class="inp" type="number" id="baN" min="1" max="90"></label>
        <label class="f">Gelombang<select class="inp" id="baWave">${waveOpts(waves, '', 'Semua')}</select></label><label class="f">Kelas<select class="inp" id="baKelas">${kelasOpts('', 'Semua kelas')}</select></label></div>
      <p class="muted" id="baRange" style="margin:6px 0 0"></p></div>
    <details class="mt16"><summary class="muted">Kop, nomor & penanda tangan</summary><div class="grid g3 mt8">
      <label class="f">Nomor<input class="inp" id="baNo" value="…/LAB-BHS/${romanM(now.getMonth() + 1)}/${now.getFullYear()}"></label>
      <label class="f">Tempat penandatanganan<input class="inp" id="baPlace" value="${esc(cv('cert_place') || 'Kediri')}"></label>
      <label class="f">Lembaga (kop)<input class="inp" id="baInst" value="${esc(S.info?.institution || 'Laboratorium Komputer & Bahasa')}"></label>
      <label class="f">Mengetahui (jabatan)<input class="inp" id="baS1t" value="${esc(cv('cert_signer1_title') || 'Pengasuh')}"></label>
      <label class="f">Mengetahui (nama)<input class="inp" id="baS1n" value="${esc(cv('cert_signer1_name') || '')}"></label>
      <label class="f">Pembuat laporan<input class="inp" id="baS2n" value="${esc(S.adm?.full_name || '')}"></label></div></details>
    <div class="row end mt16"><button class="btn" id="baGo">Buat ${'berita acara'}</button></div></div>
    <div id="baOut"></div>`;
  const paint = () => {
    $$('[data-m]', body()).forEach((b) => b.classList.toggle('on', b.dataset.m === st.mode));
    $$('[data-p]', body()).forEach((b) => b.classList.toggle('on', b.dataset.p === st.period));
    $('#baEv').style.display = st.mode === 'event' ? '' : 'none'; $('#baPer').style.display = st.mode === 'period' ? '' : 'none';
    $('#baNL').style.display = ['ndays', 'nweeks'].includes(st.period) ? '' : 'none';
    $('#baNL').firstChild.textContent = st.period === 'ndays' ? 'Jumlah hari' : 'Jumlah minggu';
    $('#baRefL').firstChild.textContent = ['ndays', 'nweeks'].includes(st.period) ? 'Mulai tanggal' : st.period === 'month' ? 'Tanggal dalam bulan' : st.period === 'week' ? 'Tanggal dalam pekan' : 'Tanggal';
    const [a, b] = periodRange(st.period, st.ref, st.n); $('#baRange').textContent = `Periode: ${rangeTxt(a, b)}${st.period === 'week' ? ' (pekan Sabtu–Jumat)' : ''}`;
  };
  $('#baRef').value = st.ref; $('#baN').value = st.n; if (st.event) $('#baEvent').value = st.event;
  $$('[data-m]', body()).forEach((b) => { b.onclick = () => { st.mode = b.dataset.m; paint(); }; });
  $$('[data-p]', body()).forEach((b) => { b.onclick = () => { st.period = b.dataset.p; paint(); }; });
  $('#baRef').onchange = (e) => { st.ref = e.target.value || isoD(new Date()); paint(); };
  $('#baN').oninput = (e) => { st.n = Number(e.target.value) || 1; paint(); };
  paint();
  let cur = null;
  const gen = async () => {
    const out = $('#baOut'); out.innerHTML = spinner();
    try {
      let from, to, ev = null; const f = { wave: val(body(), '#baWave') || null, kelas: nz(val(body(), '#baKelas')) };
      if (st.mode === 'event') { const id = $('#baEvent').value; if (!id) { out.innerHTML = ''; return toast('Pilih kegiatan dulu.', 'bad'); } ev = evs.find((x) => String(x.id) === id); from = to = ev.event_date; f.event = id; f.wave = ev.wave_id || null; }
      else [from, to] = periodRange(st.period, st.ref, st.n);
      const len = Math.round((new Date(to) - new Date(from)) / 864e5) + 1;
      const pf = isoD(new Date(new Date(from + 'T00:00:00').getTime() - len * 864e5)); const pt = isoD(new Date(new Date(from + 'T00:00:00').getTime() - 864e5));
      const rf = { wave: f.wave, skind: 'santri', kelas: f.kelas, from, to };
      const [M, R, Rp] = await Promise.all([admRpc('lab_admin_minutes', { p_from: from, p_to: to, p_f: f }), admRpc('lab_admin_report', { p_f: rf }), admRpc('lab_admin_report', { p_f: { ...rf, from: pf, to: pt } })]);
      cur = { ev, from, to, M, R, Rp };
      const saved = ev && M.events[0]?.report?.html;
      out.innerHTML = `<div class="ba-bar no-print"><span class="muted">Klik teks di bawah untuk menyunting sebelum dicetak atau diunduh.</span>${saved ? '<button class="btn ghost sm" id="baRestore">↺ Buka suntingan tersimpan</button>' : ''}</div><div class="ba-page"><div id="baDoc" class="ba-doc" contenteditable="true" spellcheck="false">${minutesHTML(cur)}</div></div>`;
      $('#baPrint').disabled = false; $('#baSave').hidden = !ev;
      const rb = $('#baRestore'); if (rb) rb.onclick = () => { $('#baDoc').innerHTML = saved; toast('Suntingan tersimpan dimuat.', 'ok'); };
      $('#baDoc').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) { out.innerHTML = ''; handleErr(e); }
  };
  const minutesHTML = ({ ev, from, to, M, R, Rp }) => {
    const T = M.totals || {}; const E = evaluate(M, R, Rp); const s = R.summary || {}; const recorded = (T.n || 0) - (T.belum || 0);
    const per = st.mode === 'event' ? null : PERIODS.find((p) => p[0] === st.period)[1].replace('…', String(st.n));
    const e0 = M.events[0];
    const opening = ev ? `Pada hari ini, ${dLong(ev.event_date)}${ev.starts ? `, pukul ${hm(ev.starts)}${ev.ends ? '–' + hm(ev.ends) : ''} WIB` : ''}, bertempat di ${esc(ev.place || e0?.place || 'Laboratorium Bahasa')}, telah dilaksanakan kegiatan <b>${esc(ev.title)}</b>${ev.wave_name ? ` untuk ${esc(ev.wave_name)}` : ''} dengan rincian sebagai berikut.`
      : `Laporan ini merangkum pelaksanaan kegiatan Laboratorium Bahasa pada periode ${per.toLowerCase()}, ${rangeTxt(from, to)}, meliputi ${M.events.length} kegiatan dengan ${num(T.n || 0)} kehadiran terjadwal dari ${num(T.students || 0)} santri.`;
    const absent = (M.absent || []);
    return `<div class="d-kop"><div class="kl">${esc(val(body(), '#baInst'))}</div><div class="kl big">${esc(S.info?.app_name || 'Language Laboratory')} · Lab. Bahasa</div><div class="kl">${esc(val(body(), '#baPlace'))}</div></div>
      <div class="d-title">${ev ? 'BERITA ACARA PELAKSANAAN KEGIATAN' : 'BERITA ACARA & LAPORAN BERKALA KEGIATAN'}</div>
      <div class="d-sub">Nomor: ${esc(val(body(), '#baNo'))}${per ? ` · Periode ${esc(per)}: ${rangeTxt(from, to)}` : ''}</div>
      <p class="d-just">${opening}</p>
      <h3>A. Pelaksanaan kegiatan</h3>
      ${M.events.length ? `<table class="tbl doc-tbl"><thead><tr><th>No</th><th>Hari, tanggal</th><th>Kegiatan</th><th>Waktu</th><th class="num">Terdaftar</th><th class="num">Hadir</th><th class="num">Izin</th><th class="num">Sakit</th><th class="num">Alpa</th><th class="num">% Hadir</th></tr></thead><tbody>
        ${M.events.map((e, i) => `<tr><td>${i + 1}</td><td>${dShort(e.event_date)}</td><td>${esc(e.title)}</td><td>${e.starts ? hm(e.starts) + (e.ends ? '–' + hm(e.ends) : '') : '–'}</td><td class="num">${e.n}</td><td class="num">${e.hadir}</td><td class="num">${e.izin}</td><td class="num">${e.sakit}</td><td class="num">${e.alpa}</td><td class="num">${pct(e.hadir, e.n - e.belum)}%</td></tr>`).join('')}
        ${M.events.length > 1 ? `<tr><th colspan="4">Jumlah</th><th class="num">${T.n}</th><th class="num">${T.hadir}</th><th class="num">${T.izin}</th><th class="num">${T.sakit}</th><th class="num">${T.alpa}</th><th class="num">${pct(T.hadir, recorded)}%</th></tr>` : ''}</tbody></table>` : '<p>Tidak ada kegiatan berdaftar hadir pada periode ini.</p>'}
      <h3>B. Kehadiran peserta</h3>
      <p class="d-just">Dari ${num(T.n || 0)} kehadiran terjadwal, ${num(T.hadir || 0)} hadir${T.auto ? ` (${T.auto} di antaranya terekam otomatis dari aplikasi)` : ''}, ${num(T.izin || 0)} izin, ${num(T.sakit || 0)} sakit, dan ${num(T.alpa || 0)} tidak hadir tanpa izin${T.belum ? `; ${T.belum} belum dicatat` : ''}.</p>
      ${absent.length ? `<table class="tbl doc-tbl"><thead><tr><th>No</th><th>Nama</th><th>Reg No.</th><th>Kelas</th><th>Keterangan</th></tr></thead><tbody>${absent.map((a, i) => `<tr><td>${i + 1}</td><td>${esc(a.name)}</td><td>${esc(a.stambuk || '')}</td><td>${esc(a.rombel || '')}</td><td>${(a.items || []).map((it) => `${M.events.length > 1 ? dShort(it.date) + ': ' : ''}${it.eff === 'alpa' ? 'Alpa (belum izin)' : it.eff === 'izin' ? 'Izin' : 'Sakit'}${it.note ? ' – ' + esc(it.note) : ''}`).join('; ')}</td></tr>`).join('')}</tbody></table>` : '<p>Seluruh peserta yang tercatat hadir; tidak ada yang izin, sakit, atau alpa.</p>'}
      <h3>C. Hasil latihan di aplikasi</h3>
      <table class="tbl doc-tbl"><tbody><tr><th>Peserta berlatih</th><td>${num(s.active || 0)} dari ${num(s.participants || 0)}</td><th>Jumlah pengerjaan</th><td>${num(s.attempts || 0)}</td></tr>
        <tr><th>Rata-rata Istima' / Listening</th><td>${num(s.avg_istima, 1)}</td><th>Rata-rata Imla' Roqmi · Dictation</th><td>${num(s.avg_imla, 1)} · ${num(s.avg_dict, 1)}</td></tr>
        <tr><th>Mencapai KKM ${R.meta?.pass_score ?? 75}</th><td>${s.pass_rate == null ? '–' : num(s.pass_rate) + '%'}</td><th>Kenaikan nilai</th><td>${s.improvement == null ? '–' : (s.improvement > 0 ? '+' : '') + num(s.improvement, 1) + ' poin'}</td></tr></tbody></table>
      <h3>D. Evaluasi</h3>
      <h4>Hal positif</h4><ol>${E.pos.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
      <h4>Hal yang perlu diperbaiki</h4><ol>${E.neg.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
      <h3>E. Tindak lanjut</h3><ol>${E.todo.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
      <h3>F. Catatan dan kendala lapangan</h3><p class="d-just">${esc(e0?.notes || '(Tulis kendala teknis, kejadian khusus, atau catatan lain di sini.)')}</p>
      <p class="d-just">Demikian berita acara ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.</p>
      <p style="text-align:right">${esc(val(body(), '#baPlace'))}, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
      <div class="d-sig"><div><div class="sl">Mengetahui,</div><div class="sl">${esc(val(body(), '#baS1t'))}</div><div class="sl gap"><b>${esc(val(body(), '#baS1n') || '……………………………')}</b></div></div>
        <div><div class="sl">&nbsp;</div><div class="sl">Pembuat laporan,</div><div class="sl gap"><b>${esc(val(body(), '#baS2n') || '……………………………')}</b></div></div></div>`;
  };
  $('#baGo').onclick = gen;
  $('#baSave').onclick = async () => {
    if (!cur?.ev) return;
    try { await admRpc('lab_admin_att_save_event', { p_data: { id: cur.ev.id, report: { html: $('#baDoc').innerHTML, saved_at: new Date().toISOString() } } }); toast('Suntingan berita acara tersimpan di kegiatan ini.', 'ok'); } catch (e) { handleErr(e); }
  };
  if (P.get('event') || P.get('period')) gen();
});
