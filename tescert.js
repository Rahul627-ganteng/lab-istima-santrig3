/* Language Laboratory — Sertifikat skor TOAFL & TOEFL
   Terbit dari Ujian Patokan (setiap ujian sah) dan dari simulasi (skor terbaik per jenjang yang mencapai ambang).
   Dicetak A4 lanskap dua halaman lewat printCerts() (fitur.js): depan = sertifikat, belakang = laporan skor. */
'use strict';

const SIM_CERT_MIN = { 1: 433, 2: 500, 3: 543, 4: 600 };
const TC_TITLE = {
  ar: { t: 'Sertifikat Skor TOAFL', sub: 'شَهَادَةُ اخْتِبَارِ كَفَاءَةِ اللُّغَةِ الْعَرَبِيَّةِ', rep: 'تَقْرِيرُ النَّتِيجَةِ' },
  en: { t: 'Sertifikat Skor TOEFL', sub: 'Test of English as a Foreign Language · Score Certificate', rep: 'Score Report' }
};
const tcKindName = (c) => (c.kind === 'bench' ? 'Ujian Patokan' : `Simulasi Jenjang ${BANDS[c.band]?.name || c.band}`);
const tcName = (c) => `${examName(c.lang)} · ${tcKindName(c)}`;
// level CEFR tiap bagian dari batas skor bagian (TEST_INFO.cuts: [cefr, total, listening, structure, reading])
function tcSecCefr(lang, sec, v) {
  const i = { listening: 2, structure: 3, reading: 4 }[sec];
  const hit = (TEST_INFO[lang]?.cuts || []).find((c) => Number(v) >= c[i]);
  return hit ? hit[0] : 'A1';
}
function tcAdvice(c) {
  const E = examName(c.lang); const secs = c.sections || {}; const out = [];
  const order = SEC_ORDER.filter((s) => secs[s]).sort((a, b) => secs[a].scaled - secs[b].scaled);
  const cuts = (TEST_INFO[c.lang]?.cuts || []).slice().reverse();
  const next = cuts.find((x) => x[1] > Number(c.total));
  if (next) out.push(`Target berikutnya: <b>CEFR ${esc(next[0])}</b> dengan skor minimal <b>${next[1]}</b> (kurang ${next[1] - Number(c.total)} poin).`);
  else out.push('Skormu sudah di level tertinggi. Pertahankan dengan latihan rutin dan bantu teman belajar.');
  if (order[0]) {
    const w = order[0];
    out.push(`Bagian terlemah: <b>${esc(SECTION[w].id)}</b> (${secs[w].scaled}). Pelajari topik bagian ini di <b>Pustaka materi ${E}</b>, lalu kerjakan set latihannya.`);
  }
  const weakSk = tcSkills(c).filter((x) => Number(x.total) >= 2).sort((a, b) => a.pct - b.pct)[0];
  if (weakSk) out.push(`Jenis soal yang paling perlu dilatih: <b>${esc(SKILL[weakSk.skill] || weakSk.skill)}</b> (${num(weakSk.pct)}% benar).`);
  if (c.kind === 'sim') out.push(`Untuk nilai resmi lab, ikuti <b>Ujian Patokan ${E}</b> saat sesi dibuka pengawas.`);
  else out.push('Ikuti simulasi berskor secara berkala, lalu Ujian Patokan berikutnya untuk melihat kemajuan.');
  return out;
}
// gabungkan jenis soal lintas bagian (maks. 8 baris di laporan)
function tcSkills(c) {
  const m = {};
  (c.skills || []).forEach((x) => { const k = x.skill; const t = Number(x.total) || 0; const ok = (Number(x.pct) || 0) * t / 100; if (!m[k]) m[k] = { skill: k, total: 0, ok: 0 }; m[k].total += t; m[k].ok += ok; });
  return Object.values(m).map((x) => ({ skill: x.skill, total: x.total, pct: x.total ? Math.round((x.ok * 100) / x.total) : 0 })).sort((a, b) => b.pct - a.pct);
}
function testCertFrontHTML(c) {
  const s = c.student || {}; const st = c.settings || {}; const T = TC_TITLE[c.lang] || TC_TITLE.en; const E = examName(c.lang); const secs = c.sections || {};
  const sig = (n, t) => `<div class="sig"><div class="sline"></div><b>${esc(n || '…………………………')}</b><small>${esc(t || '')}</small></div>`;
  return `<section class="cert-page front tcert"><div class="cframe"><span class="cc tl">${CORNER}</span><span class="cc tr">${CORNER}</span><span class="cc bl">${CORNER}</span><span class="cc br">${CORNER}</span>
    <div class="cpat"></div>
    <div class="chead">${LOGO.replaceAll('lgM', `lgT${c.id}`)}<div><b>${esc(st.app_name || 'Language Laboratory')}</b><small>Lab. Bahasa · <span class="ar-inline">مختبر اللغةِ</span> · ${esc(st.institution || '')}</small></div><span class="cno">No. ${esc(c.code)}</span></div>
    <div class="ctitle">${esc(T.t)}</div><div class="${c.lang === 'ar' ? 'ctitle-ar' : 'ctitle-en'}">${esc(T.sub)}</div>
    <p class="cgive">diberikan kepada</p><div class="cname">${esc(s.full_name || '')}</div>
    <p class="cmeta">${esc(s.kind === 'santri' ? `Kelas ${s.rombel || s.kelas || ''}${s.stambuk ? ' · Stambuk ' + s.stambuk : ''}` : s.kind === 'guru' ? 'Guru' : 'Peserta umum')}${s.origin ? ' · ' + esc(s.origin) : ''}</p>
    <p class="cfor">${c.kind === 'bench' ? `yang telah mengikuti <b>Ujian Patokan ${E}</b> berpengawas pada ${esc(fmtLong(c.taken_at))}, dengan hasil:` : `yang telah mencapai skor ${E} terbaik pada <b>Simulasi Jenjang ${esc(BANDS[c.band]?.name || '')}</b> (${esc(fmtLong(c.taken_at))}):`}</p>
    <div class="tscore">${SEC_ORDER.map((k) => { const v = secs[k]; return `<div class="tsec"><small>${SECTION[k].ic} ${esc(SECTION[k].id)}</small><b>${v ? v.scaled : '–'}</b><span>${v ? `${v.correct}/${v.total} benar` : ''}</span></div>`; }).join('')}
      <div class="ttotal"><small>Skor total</small><b>${num(c.total)}</b><span>CEFR ${esc(c.cefr || '')}</span></div></div>
    <div class="cintl"><span>Setara <b>CEFR ${esc(c.cefr || '')}</b> · ${esc(CEFR[c.cefr]?.label || '')}</span><span>Skala 310–677 · bagian 31–68</span><span>Berlaku sampai ${esc(fmtLong(c.valid_until))}</span></div>
    <div class="cfoot">${sig(st.signer2_name, st.signer2_title)}
      <div class="cseal"><svg viewBox="0 0 120 120"><defs><linearGradient id="tseal${c.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5B93F5"/><stop offset="1" stop-color="#0B2A5B"/></linearGradient></defs>${Array.from({ length: 24 }, (_, i) => `<path d="M60 4 64 14 56 14z" fill="#1D5BD6" transform="rotate(${i * 15} 60 60)"/>`).join('')}<circle cx="60" cy="60" r="44" fill="url(#tseal${c.id})"/><circle cx="60" cy="60" r="38" fill="none" stroke="#fff" stroke-opacity=".6" stroke-dasharray="2 3"/><text x="60" y="50" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">${E}</text><text x="60" y="76" text-anchor="middle" fill="#fff" font-size="25" font-weight="800">${num(c.total)}</text><text x="60" y="90" text-anchor="middle" fill="#fff" font-size="9" font-weight="700">${c.kind === 'bench' ? 'PATOKAN' : 'SIMULASI'}</text></svg></div>
      <div class="cdate"><small>${esc(st.place ? st.place + ', ' : '')}${esc(fmtLong(c.issued_at || c.taken_at))}</small>${sig(st.signer1_name, st.signer1_title)}</div></div>
    <div class="cverify">Verifikasi keaslian: ${esc(verifyUrl(c.code))} · Skor prediksi berformat ${c.lang === 'en' ? 'TOEFL ITP' : 'TOAFL'} susunan Laboratorium Bahasa, bukan sertifikat resmi ${c.lang === 'en' ? 'ETS' : 'lembaga penyelenggara TOAFL'}.</div></div></section>`;
}
function testCertBackHTML(c) {
  const s = c.student || {}; const T = TC_TITLE[c.lang] || TC_TITLE.en; const E = examName(c.lang); const secs = c.sections || {};
  const cuts = TEST_INFO[c.lang].cuts.map((x) => [x[0], x[1]]).reverse();
  return `<section class="cert-page back tcert"><div class="cframe thin"><div class="bhead"><div><small>LAPORAN SKOR ${E} · <span class="${c.lang === 'ar' ? 'ar-inline' : ''}">${esc(T.rep)}</span></small><h2 class="mb0">${esc(s.full_name || '')}</h2><small class="muted">${esc(tcKindName(c))} · ${esc(fmtLong(c.taken_at))} · No. ${esc(c.code)}</small></div>
      <div class="tbig"><b>${num(c.total)}</b><span>CEFR ${esc(c.cefr || '')}</span></div></div>
    <div class="bgrid mt8"><div><h4>Rincian per bagian</h4><table class="ttbl"><thead><tr><th>Bagian</th><th>Benar</th><th>Skor (31–68)</th><th>Setara</th></tr></thead><tbody>
        ${SEC_ORDER.map((k) => { const v = secs[k]; return `<tr><td>${SECTION[k].ic} ${esc(SECTION[k].id)}<br><small>${esc(SECTION[k].en)}</small></td><td>${v ? `${v.correct}/${v.total}` : '–'}</td><td><b>${v ? v.scaled : '–'}</b></td><td>${v ? `CEFR ${tcSecCefr(c.lang, k, v.scaled)}` : '–'}</td></tr>`; }).join('')}
        <tr class="tsum"><td><b>Skor total</b></td><td>${c.attempt ? `${num(c.attempt.correct)}/${num(c.attempt.n)}` : ''}</td><td><b>${num(c.total)}</b></td><td><b>CEFR ${esc(c.cefr || '')}</b></td></tr></tbody></table>
        <h4 class="mt8">Perkembangan skor ${E} (simulasi & patokan)</h4>${trendSVG(c.history || [], { cuts, max: 677, w: 460, h: 120 })}</div>
      <div><h4>Arti skor: CEFR ${esc(c.cefr || '')} · ${esc(CEFR[c.cefr]?.label || '')}</h4><p class="tmean">${esc(CEFR[c.cefr]?.can || '')}</p>
        <h4 class="mt8">Kemampuan per jenis soal</h4>${tcSkills(c).map((x) => `<div class="skillbar"><span>${esc(SKILL[x.skill] || x.skill)} <small class="muted">· ${num(x.total)} soal</small></span><div class="bar"><i style="width:${x.pct}%"></i></div><b>${num(x.pct)}%</b></div>`).join('') || '<small class="muted">–</small>'}</div></div>
    <div class="bnext"><h4>🧭 Arah selanjutnya</h4><ol>${tcAdvice(c).map((x) => `<li>${x}</li>`).join('')}</ol></div>
    <div class="bsmall">Skor dihitung dari jumlah jawaban benar tiap bagian ke skala 31–68${c.kind === 'bench' ? ' dengan bobot tingkat kesulitan soal' : ''}, lalu total = rata-rata bagian × 10. Batas CEFR mengikuti pemetaan ETS untuk TOEFL ITP. ${c.kind === 'sim' ? `Sertifikat simulasi terbit bila skor terbaik di jenjang ini mencapai ${num(c.min || SIM_CERT_MIN[c.band])}; nilai resmi lab berasal dari Ujian Patokan.` : 'Ujian Patokan dikerjakan berpengawas dan sekali kerja per sesi.'}</div></div></section>`;
}
function testCertListHTML(list) {
  const card = (c, i) => `<div class="certcard tcard"><div class="cc-top"><div class="tc-score"><b>${num(c.total)}</b><small>${examName(c.lang)}</small></div><div><small class="muted">${esc(examName(c.lang))} · ${c.kind === 'bench' ? '🎓 Ujian Patokan' : '⏱️ Simulasi'}</small><b>${esc(c.kind === 'bench' ? 'Sertifikat Ujian Patokan' : `Jenjang ${BANDS[c.band]?.name || ''}`)}</b><small class="muted">No. ${esc(c.code)}</small></div></div>
    <div class="row between mt8">${cefrChip(c.cefr)}<small class="muted">${esc(fmtD(c.taken_at))}</small></div><button class="btn w100 mt8" data-tcert="${i}">🎓 Lihat & cetak</button></div>`;
  const by = (lang) => list.map((c, i) => [c, i]).filter(([c]) => c.lang === lang);
  const groups = ['ar', 'en'].map((l) => [l, by(l)]).filter(([, g]) => g.length);
  const rule = `Sertifikat terbit otomatis dari <b>Ujian Patokan</b> (setiap ujian) dan dari <b>simulasi</b> bila skor terbaik di jenjang itu mencapai: ${BAND_LIST.map((b) => `${esc(BANDS[b].name)} ≥ ${SIM_CERT_MIN[b]}`).join(', ')}.`;
  return `<div class="row between mb8"><h3 class="mb0">🎓 Sertifikat TOAFL & TOEFL</h3><small class="muted">${list.length} sertifikat</small></div>
    ${groups.length ? groups.map(([l, g]) => `<div class="grid g3 mb16">${g.map(([c, i]) => card(c, i)).join('')}</div>`).join('') : `<div class="card soft mb16">Belum ada sertifikat TOAFL/TOEFL. ${rule}</div>`}
    ${groups.length ? `<small class="muted">${rule}</small>` : ''}`;
}
function bindTestCertList(root, list) { $$('[data-tcert]', root).forEach((b) => { b.onclick = () => printCerts([list[Number(b.dataset.tcert)]], 'Sertifikat TOAFL & TOEFL'); }); }
