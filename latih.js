/* Language Laboratory — Latihan langsung: 1–2 soal praktik di setiap bagian materi TOEFL/TOAFL
   Bank soal: data/latih-{en,ar}.json (soal orisinal per topik pustaka, ±6 per topik).
   - Soal diundi setiap kali materi dibuka; yang baru saja muncul diingat (localStorage) agar bergiliran.
   - Tombol 🔄 Soal lain mengganti soal di tempat. Pilihan jawaban diacak (kecuali soal penanda (أ)/(A)).
   - Panduan materi set latihan memakai bank topik pustaka dengan kemampuan & level yang sama. */
'use strict';

const LATIH = { data: {} };
function loadLatih(lang) {
  if (!LATIH.data[lang]) {
    LATIH.data[lang] = fetch(`data/latih-${lang}.json?v=1`).then((r) => { if (!r.ok) throw new Error('Bank latihan belum tersedia.'); return r.json(); }).then((j) => {
      const byT = {}; const all = [];
      Object.entries(j.items || {}).forEach(([tid, list]) => { byT[tid] = list.map((it, i) => { const x = { ...it, id: `${tid}#${i}`, tid }; all.push(x); return x; }); });
      return { byT, all };
    }).catch((e) => { delete LATIH.data[lang]; throw e; });
  }
  return LATIH.data[lang];
}
const latihSeenKey = (lang) => `lab_latih_seen_${lang}`;
function latihSeen(lang) { try { return JSON.parse(localStorage.getItem(latihSeenKey(lang)) || '[]'); } catch { return []; } }
function latihMark(lang, ids) {
  try { const s = latihSeen(lang).filter((x) => !ids.includes(x)).concat(ids).slice(-240); localStorage.setItem(latihSeenKey(lang), JSON.stringify(s)); } catch { /* penyimpanan tidak tersedia */ }
}
/* kolam soal bertingkat: [utama, cadangan, cadangan jauh] */
function latihPool(B, P, t) {
  if (!B || !t) return [[], [], []];
  const topics = P ? P.flat : [];
  const of = (pred) => topics.filter(pred).flatMap((x) => B.byT[x.id] || []);
  if (t.kind === 'set') {
    return [of((x) => x.skill === t.skill && x.level === t.level), of((x) => x.skill === t.skill && Math.abs(x.level - t.level) === 1), of((x) => x.skill === t.skill)];
  }
  const own = B.byT[t.id] || [];
  return [own, of((x) => x.id !== t.id && x.skill === t.skill && x.level === t.level), of((x) => x.id !== t.id && x.skill === t.skill)];
}
const latihShuf = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
/* ambil n soal: utamakan yang belum muncul, lalu yang paling lama tidak muncul */
function latihDraw(lang, pool, n, avoid) {
  const seen = latihSeen(lang); const rank = (x) => seen.indexOf(x.id); const used = new Set(avoid || []); const out = [];
  const take = (list) => { for (const x of list) { if (out.length >= n) return; if (!used.has(x.id)) { out.push(x); used.add(x.id); } } };
  // per kolam (topik sendiri dulu): yang belum pernah muncul, lalu yang paling lama tidak muncul
  pool.forEach((tier) => { take(latihShuf(tier.filter((x) => rank(x) < 0))); take(tier.filter((x) => rank(x) >= 0).sort((a, b) => rank(a) - rank(b))); });
  latihMark(lang, out.map((x) => x.id));
  return out.map((x) => ({ ...x, o: /^\(?[A-Dأبجد]\)?$/.test(String(x.o[0][0]).trim()) ? x.o : latihShuf(x.o) }));
}
function latihItemHTML(it, lang, no) {
  const keys = lang === 'ar' ? ['أ', 'ب', 'ج', 'د'] : ['A', 'B', 'C', 'D'];
  const rtlO = it.o.every((o) => isRtl(o[0]));
  const au = it.au ? `<div class="ls-au"><button type="button" class="btn sm" data-say>▶ Putar audio</button><button type="button" class="btn ghost sm" data-tr>📜 Naskah</button>
      <div class="ls-au-tr hidden"${dirCls(it.au)}>${it.au.split('|').map((x) => `<span${dirCls(x)}>${mdInline(x.trim())}</span>`).join('')}</div></div>` : '';
  const ps = it.ps ? `<div class="ls-ps"${dirCls(it.ps)}>${mdInline(it.ps)}</div>` : '';
  return `<div class="ls-ci" data-ci="${no}" data-id="${esc(it.id)}">${au}${ps}<p class="ls-cq"${dirCls(it.q)}><b>${no + 1}.</b> ${mdInline(it.q)}</p>
    <div class="ls-co"${rtlO ? ' dir="rtl"' : ''}>${it.o.map((o, i) => `<button type="button" class="ls-opt${isRtl(o[0]) ? ' arx' : ''}" data-ok="${o[1] ? 1 : 0}" dir="${isRtl(o[0]) ? 'rtl' : 'ltr'}"><span class="k">${keys[i]}</span><span dir="auto">${mdInline(o[0])}</span></button>`).join('')}</div>
    <div class="ls-ce hidden"${dirCls(it.ex)}>${mdInline(it.ex)}</div></div>`;
}
function latihHTML(items, lang, o = {}) {
  if (!items.length) return '';
  return `<div class="ls-cek ls-latih" data-latih data-n="${items.length}"><div class="ls-cek-h">🎯 Latihan langsung <small>${o.sub || 'soal berganti setiap kali materi dibuka'}</small>${o.noRe ? '' : '<button type="button" class="btn ghost sm ls-re" data-re>🔄 Soal lain</button>'}</div>
    ${items.map((it, i) => latihItemHTML(it, lang, i)).join('')}</div>`;
}
function latihSpeak(btn, it, lang) {
  if (btn.dataset.on === '1') { stopSpeak(); btn.dataset.on = ''; btn.textContent = '▶ Putar audio'; return; }
  btn.dataset.on = '1'; btn.textContent = '⏹ Hentikan';
  speak(String(it.au).replace(/\s*\|\s*/g, ' … '), { lang, rate: 0.9, onend: () => { btn.dataset.on = ''; btn.textContent = '▶ Putar ulang'; } });
}
/* pasang interaksi pada satu blok latihan; redraw(n) mengembalikan soal pengganti */
function bindLatih(block, lang, items, redraw, onAnswer) {
  bindCek(block, onAnswer);
  $$('.ls-ci', block).forEach((ci, i) => {
    const it = items[i]; if (!it) return;
    const s = $('[data-say]', ci); if (s) s.onclick = () => latihSpeak(s, it, lang);
    const tr = $('[data-tr]', ci); if (tr) tr.onclick = () => { $('.ls-au-tr', ci).classList.toggle('hidden'); };
  });
  const re = $('[data-re]', block);
  if (re && redraw) re.onclick = () => { stopSpeak(); const nx = redraw(items.length, items.map((x) => x.id)); if (!nx.length) return toast('Belum ada soal lain untuk bagian ini.'); const tmp = document.createElement('div'); tmp.innerHTML = latihHTML(nx, lang); const nb = tmp.firstElementChild; block.replaceWith(nb); bindLatih(nb, lang, nx, redraw, onAnswer); };
}
/* isi slot latihan di halaman materi (dibuat mdLesson dengan opsi latih) */
async function fillLatih(root, lang, t, P) {
  const slots = $$('.ls-latih-slot', root); if (!slots.length) return;
  let B; try { B = await loadLatih(lang); } catch { slots.forEach((s) => s.remove()); return; }
  const pool = latihPool(B, P, t); const shown = new Set();
  const redraw = (n, avoid) => latihDraw(lang, pool, n, [...shown, ...avoid]);
  // sekitar 2/3 soal dari topik ini (bergiliran antar kunjungan), sisanya dari topik sekemampuan & selevel agar selalu ada yang baru
  const need = slots.length + (slots.length > 1 && slots.length < 4 ? 1 : 0);
  const quota = Math.min(need, Math.max(2, Math.ceil(pool[0].length * 0.67)));
  const queue = latihDraw(lang, [pool[0]], quota, []).concat(latihDraw(lang, [pool[1], pool[2], pool[0]], need - Math.min(need, quota, pool[0].length), pool[0].map((x) => x.id)));
  slots.forEach((slot, i) => {
    const n = i === slots.length - 1 && need > slots.length ? 2 : 1;
    let items = queue.splice(0, n); if (!items.length) items = latihDraw(lang, pool, 1, [...shown]); items.forEach((x) => shown.add(x.id));
    if (!items.length) { slot.remove(); return; }
    slot.innerHTML = latihHTML(items, lang); const b = slot.firstElementChild;
    bindLatih(b, lang, items, redraw);
  });
}
