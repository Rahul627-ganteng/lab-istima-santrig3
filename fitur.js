/* Language Laboratory — fitur v3
   Standar internasional (CEFR · TOEFL · TOAFL), persiapan & simulasi TOAFL/TOEFL, lencana berjenjang,
   level pemain, peta skill, sertifikat, verifikasi sertifikat, dan tip keyboard Arab.
   Dipakai bersama oleh halaman santri (app.js) dan panel admin (admin.js). */
'use strict';

/* =====================================================================
   1. STANDAR INTERNASIONAL
   ===================================================================== */
const CEFR = {
  A1: { label: 'Pemula · Breakthrough', actfl: 'Novice High', can: 'Memahami ungkapan sehari-hari dan kalimat sangat sederhana tentang diri, keluarga, kelas, dan pondok bila diucapkan pelan dan jelas.' },
  A2: { label: 'Dasar · Waystage', actfl: 'Intermediate Low', can: 'Memahami kalimat dan ungkapan yang sering dipakai tentang kegiatan rutin; menangkap inti pengumuman dan pesan pendek yang jelas.' },
  B1: { label: 'Menengah · Threshold', actfl: 'Intermediate Mid–High', can: 'Memahami gagasan utama tuturan baku yang jelas tentang hal akrab di sekolah, pondok, dan waktu luang; menceritakan pengalaman dan alasan secara singkat.' },
  B2: { label: 'Menengah atas · Vantage', actfl: 'Advanced Low–Mid', can: 'Memahami gagasan utama ceramah dan teks yang cukup kompleks, termasuk pembahasan akademik di bidangnya; menulis dan berbicara dengan cukup lancar.' },
  C1: { label: 'Mahir · Effective', actfl: 'Advanced High', can: 'Memahami teks panjang dan menuntut serta makna tersiratnya; memakai bahasa secara luwes untuk keperluan akademik.' }
};
// target kesetaraan tiap level lab (kurikulum lab dipetakan ke CEFR; skor ujian = prediksi, bukan skor resmi)
const LV_INTL = {
  1: { cefr: 'A1', base: 'A1', itp: 'di bawah 343', toafl: 'di bawah 350', junior: 'di bawah 210 per bagian' },
  2: { cefr: 'A1+', base: 'A1', itp: '± 330–370', toafl: '± 340–375', junior: '± 200–215 per bagian' },
  3: { cefr: 'A2', base: 'A2', itp: '343–399', toafl: '± 350–400', junior: '210–240 per bagian' },
  4: { cefr: 'A2+', base: 'A2', itp: '400–432', toafl: '± 400–450', junior: '± 235–245 per bagian' },
  5: { cefr: 'B1', base: 'B1', itp: '433–499', toafl: '± 450–500', junior: '245–285 per bagian' },
  6: { cefr: 'B1+ / B2', base: 'B2', itp: '500–560', toafl: '± 500–560', junior: '285–300 per bagian' }
};
const cefrClass = (c) => `cefr-${String(c || '').slice(0, 2).toLowerCase()}`;
const cefrChip = (c, pre = 'CEFR') => `<span class="chip cefr ${cefrClass(c)}" title="${esc(CEFR[String(c).slice(0, 2)]?.label || '')}">${pre} ${esc(c)}</span>`;
const cefrFromScore = (t) => (t >= 620 ? 'C1' : t >= 543 ? 'B2' : t >= 433 ? 'B1' : t >= 343 ? 'A2' : 'A1');
const BANDS = {
  1: { name: 'Dasar', cefr: 'A2', max: 500, ar: 'الْمُسْتَوَى الْأَسَاسِيُّ', d: 'Setara TOEFL ITP Level 2 / TOEFL Junior. Target skor 343–432.', d_ar: 'Simakan sehari-hari dan tarakib dasar. Target skor 343–432; standar lulus S1 UIN Jakarta (375–400) ada di jenjang ini.' },
  2: { name: 'Menengah', cefr: 'B1', max: 580, ar: 'الْمُسْتَوَى الْمُتَوَسِّطُ', d: 'Setara TOEFL ITP Level 1 bagian bawah. Target skor 433–542.', d_ar: 'Dialog panjang, ceramah pendek, kana/inna, nawashib & jawazim. Target skor 433–542, di atas standar S2 UIN Jakarta (450).' },
  3: { name: 'Lanjut', cefr: 'B2', max: 610, ar: 'الْمُسْتَوَى الْمُتَقَدِّمُ', d: 'Setara TOEFL ITP Level 1 tingkat B2. Target skor 543–619.', d_ar: 'Ceramah akademik, teks argumentatif, dan i‘rab lanjut. Target skor 543–619.' },
  4: { name: 'Mahir', cefr: 'C1', max: 677, ar: 'الْمُسْتَوَى الْمُتَمَيِّزُ', d: 'Tingkat tertinggi TOEFL ITP (C1). Target skor 620–677.', d_ar: 'Diskusi ilmiah, teks turats & akademik, uslub nahwu tingkat tinggi. Target skor 620–677, puncak skala TOAFL.' }
};
const BAND_LIST = Object.keys(BANDS).map(Number);
const SECTION = {
  listening: { ic: '🎧', id: 'Menyimak', en: 'Listening Comprehension', ar: 'فَهْمُ الْمَسْمُوعِ' },
  structure: { ic: '🧩', id: 'Struktur & ungkapan', en: 'Structure & Written Expression', ar: 'التَّرَاكِيبُ وَالتَّعْبِيرَاتُ' },
  reading: { ic: '📖', id: 'Bacaan', en: 'Reading Comprehension', ar: 'فَهْمُ الْمَقْرُوءِ' }
};
const SEC_ORDER = ['listening', 'structure', 'reading'];
const examName = (lang) => (lang === 'en' ? 'TOEFL' : 'TOAFL');

// ringkasan hasil riset (sumber: ETS — TOEFL ITP, TOEFL Junior, TOEFL iBT 2026; PPB UIN Jakarta; kajian TOAFL di jurnal PTKIN)
const TEST_INFO = {
  en: {
    full: 'Test of English as a Foreign Language',
    lead: 'Di Indonesia, tes TOEFL yang paling banyak dipakai sekolah dan kampus adalah TOEFL ITP (kertas/digital, pilihan ganda). Untuk santri MTs, TOEFL Junior lebih sesuai usia; untuk kuliah ke luar negeri dipakai TOEFL iBT.',
    sections: [['Listening Comprehension', 50, '35 menit', '31–68'], ['Structure & Written Expression', 40, '25 menit', '31–68'], ['Reading Comprehension', 50, '55 menit', '31–67']],
    total: [140, '115 menit', '310–677'],
    cuts: [['C1', 620, 62, 64, 60], ['B2', 543, 55, 53, 55], ['B1', 433, 46, 43, 41], ['A2', 343, 38, 32, 33]],
    notes: [
      'TOEFL ITP Level 2 (Pra-TOEFL): 95 soal, 70 menit, skor 200–500, dipetakan ke CEFR A2–B1.',
      'TOEFL Junior Standard: tiga bagian × 42 soal (Listening, Language Form & Meaning, Reading), skor 200–300 per bagian (total 600–900). CEFR A2 ≈ 210–240, B1 ≈ 245–285, B2 ≈ 290–300 per bagian.',
      'Level tertinggi yang diukur TOEFL ITP Level 1 adalah C1 (skor 620–677). Level C2 tidak dipetakan untuk TOEFL ITP; untuk membuktikan C2 dipakai TOEFL iBT (skor 6).',
      'TOEFL iBT sejak 21 Januari 2026 memakai skala 1–6: 3–3,5 ≈ B1, 4–4,5 ≈ B2, 5–5,5 ≈ C1, 6 ≈ C2.',
      'Syarat umum di Indonesia: kelulusan S1/S2 400–550 (ITP); beasiswa luar negeri biasanya ≥ 550.'
    ]
  },
  ar: {
    full: 'Test of Arabic as a Foreign Language · اِخْتِبَارُ كَفَاءَةِ اللُّغَةِ الْعَرَبِيَّةِ',
    lead: 'TOAFL disusun pusat bahasa perguruan tinggi Islam (mis. UIN Jakarta, UIN Malang) dengan format mirip TOEFL PBT. Jumlah soal sedikit berbeda antarlembaga, tetapi bagiannya sama.',
    sections: [['فَهْمُ الْمَسْمُوعِ · Menyimak', '± 50', '30–40 menit', '± 31–68'], ['التَّرَاكِيبُ وَالتَّعْبِيرَاتُ · Struktur', '± 40', '± 25 menit', '± 31–68'], ['فَهْمُ الْمَقْرُوءِ · Bacaan & kosakata', '40–60', '± 50 menit', '± 31–67']],
    total: ['± 140–150', '± 2 jam', '± 310–677'],
    cuts: [['C1', 620, 62, 64, 60], ['B2', 543, 55, 53, 55], ['B1', 433, 46, 43, 41], ['A2', 343, 38, 32, 33]],
    notes: [
      'Menyimak (فهم المسموع): ± 20 kalimat pendek, ± 15 dialog dua orang, ± 15 dialog panjang/ceramah — ditanya makna, maksud, dan kesimpulan.',
      'Struktur (التراكيب والتعبيرات): ± 20 soal melengkapi kalimat dan ± 20 soal mencari kata yang salah (تَحْدِيدُ الْخَطَأِ).',
      'Bacaan: sinonim kata dalam konteks, isi dan makna tersirat paragraf, serta penggunaan kata (i‘rab, isytiqaq, makna huruf).',
      'Standar kelulusan PPB UIN Jakarta: S1 375 (prodi umum) / 400 (prodi keagamaan); S2 450.',
      'Skala TOAFL gaya PBT berpuncak di ± 677. Jenjang Mahir di aplikasi ini melatih rentang tertinggi (620–677, setara C1).',
      'TOAFL belum punya pemetaan CEFR resmi. Kajian validasi menempatkan bagian struktur & bacaan di sekitar A2–B1. Aplikasi ini memakai patokan yang sama dengan TOEFL ITP agar mudah dibandingkan (prediksi).'
    ]
  }
};

const PREP_GUIDE = {
  en: {
    listening: {
      what: 'Percakapan pendek (2 orang), percakapan panjang, dan ceramah/pengumuman. Yang diuji: gagasan utama, detail, angka & waktu, dan makna tersirat (apa yang dimaksud, apa yang akan dilakukan pembicara).',
      tips: ['Baca pilihan jawaban sebelum audio diputar: tebak topik dan kata kunci.', 'Pada percakapan pendek, jawaban biasanya ada pada kalimat orang KEDUA.', 'Waspadai kata yang terdengar mirip (sound-alike): jawaban yang mengulang kata dari audio belum tentu benar.', 'Idiom & ungkapan sering diuji: "I\'d better…", "You\'ll manage", "postpone".', 'Ceramah: catat topik di awal, contoh (for instance), dan kesimpulan (so, the key point…).'],
      drill: ['Dengarkan 1 audio pendek sehari (VOA Learning English, 1×1×) lalu tulis 3 kata kunci.', 'Latih dikte (Digital Dictation) untuk menajamkan pendengaran ejaan.']
    },
    structure: {
      what: 'Bagian A: melengkapi kalimat (Structure). Bagian B: memilih satu dari empat bagian bergaris bawah yang salah (Written Expression).',
      tips: ['Cari dulu SUBJEK dan KATA KERJA utama. Kalimat tanpa kata kerja → jawabannya kata kerja.', 'Kesesuaian subjek–kata kerja: each/every/the number of → tunggal; a number of → jamak.', 'Paralelisme: kata yang dijajarkan dengan and/or harus sebentuk (reading, writing, and speaking).', 'Inversi setelah kata negatif di awal kalimat: Not until…, Rarely…, Never… + did/do/have + subjek.', 'Jangan memakai dua penghubung untuk satu hubungan (Although … but ✗).'],
      drill: ['Checklist pola: tenses, pasif, relative clause (who/which/whose), gerund vs infinitive, conditional, perbandingan, word form (adj/adv/noun), preposisi tetap.']
    },
    reading: {
      what: 'Teks akademik 250–350 kata. Pertanyaan: gagasan utama, detail, kosakata dalam konteks, rujukan kata ganti (it/they/this), inferensi, dan tujuan penulis.',
      tips: ['Baca kalimat pertama tiap paragraf untuk memetakan isi.', 'Soal kosakata: ganti kata dengan tiap pilihan, lihat mana yang paling pas dengan kalimatnya.', 'Rujukan: cari kata benda sebelum kata ganti yang cocok jumlahnya (tunggal/jamak).', 'Soal "NOT mentioned": coret pilihan yang ADA di teks.', 'Atur waktu: ± 1 menit per soal.'],
      drill: ['Baca 1 artikel pendek sehari, tulis gagasan utamanya dalam 1 kalimat bahasa Inggris.']
    },
    plan: ['Pekan 1–2: kuasai jenjang Dasar (A2) — targetkan nilai ≥ 75 di ketiga set.', 'Pekan 3–4: jenjang Menengah (B1) — fokus pada pola struktur yang sering salah.', 'Pekan 5–6: jenjang Lanjut (B2) dan simulasi berkala; bandingkan skor tiap pekan.', 'Pekan 7+: jenjang Mahir (C1) — kuliah panjang, teks akademik berlapis, dan inversi/subjunctive; targetkan simulasi ≥ 620.']
  },
  ar: {
    listening: {
      what: 'Kalimat pendek, dialog dua orang, dialog panjang, dan ceramah. Yang diuji: الْفِكْرَةُ الرَّئِيسَةُ، التَّفَاصِيلُ، الْأَعْدَادُ وَالْأَوْقَاتُ، dan makna tersirat.',
      tips: ['Baca soal dan pilihan sebelum audio diputar: cari kata tanya (أَيْنَ، مَتَى، كَمْ، لِمَاذَا، مَاذَا سَيَفْعَلُ).', 'Pada dialog, jawaban sering ada pada tanggapan orang kedua.', 'Hafalkan angka, jam, hari, dan bulan karena sering ditanyakan.', 'Kenali ungkapan percakapan: لَا تَقْلَقْ، عَلَى رَأْسِي، إِنْ شَاءَ اللهُ، مَا رَأْيُكَ؟', 'Ceramah: tangkap ide pokok di awal dan kesimpulan di akhir (وَالْخُلَاصَةُ، وَالدَّرْسُ…).'],
      drill: ['Simak 1 audio Arab pendek sehari (stage Istima\') lalu tulis 3 mufradat baru.', 'Perkuat dengan Imla\' Roqmi agar telinga peka terhadap hamzah, ta marbuthah, dan mad.']
    },
    structure: {
      what: 'Bagian A: melengkapi kalimat dengan bentuk yang tepat. Bagian B: تَحْدِيدُ الْخَطَأِ — memilih satu kata bergaris bawah yang salah.',
      tips: ['Tentukan dulu jenis kalimat (ismiyyah/fi‘liyyah) dan kedudukan kata yang kosong.', 'Marfu‘: mubtada’, khabar, fa‘il, na’ib fa‘il, isim kana, khabar inna.', 'Manshub: maf‘ul bih, hal, tamyiz, maf‘ul li-ajlih, khabar kana, isim inna, mudhari‘ setelah أَنْ/لَنْ/كَيْ.', 'Majrur: setelah huruf jar dan sebagai mudhaf ilaih; mudhari‘ majzum setelah لَمْ/لَا النَّاهِيَة.', 'Naʿt mengikuti manʿut (i‘rab, jenis, jumlah, ma‘rifah/nakirah); ‘adad 3–10 berlawanan jenis dengan ma‘dud.'],
      drill: ['Checklist: isim isyarah & dhamir, idhafah, kana & inna, af‘al khamsah, ‘adad–ma‘dud, mamnu‘ min ash-sharf, mabni lil-majhul, isim maushul.']
    },
    reading: {
      what: 'Teks bacaan berharakat sebagian. Pertanyaan: gagasan utama, detail, makna kata (sinonim), rujukan dhamir, inferensi, dan i‘rab kata dalam teks.',
      tips: ['Baca judul dan kalimat pertama tiap paragraf.', 'Untuk makna kata, perhatikan wazan dan akar kata (isytiqaq).', 'Rujukan dhamir: cocokkan jenis (mudzakkar/muannats) dan jumlahnya.', 'Soal i‘rab: tentukan dulu fungsi kata dalam kalimat, baru tanda i‘rab-nya.'],
      drill: ['Baca 1 paragraf sehari dari kitab/majalah Arab sederhana; garis bawahi 5 kata baru dan tentukan akarnya.']
    },
    plan: ['Pekan 1–2: jenjang Dasar (A2) — tarakib dasar: naʿt, idhafah, jar-majrur.', 'Pekan 3–4: jenjang Menengah (B1) — kana/inna, nawashib & jawazim, ‘adad.', 'Pekan 5–6: jenjang Lanjut (B2) — hal, tamyiz, majhul; simulasi TOAFL berkala.', 'Pekan 7+: jenjang Mahir (C1) — la nafiyah lil-jins, istitsna’, ta‘ajjub, al-asma’ al-khamsah, teks turats; targetkan simulasi ≥ 620.']
  }
};

/* =====================================================================
   2. LENCANA BERJENJANG
   ===================================================================== */
const RARITY = { c: 'Umum', r: 'Langka', e: 'Epik', l: 'Legendaris' };
const BCAT = { start: 'Langkah awal', ia: "Istima' Arab", ie: 'Listening Inggris', ma: "Imla' Roqmi", me: 'Digital Dictation', cross: 'Lintas bidang', perf: 'Prestasi', habit: 'Kebiasaan', prep: 'TOAFL & TOEFL' };
const TRACK_KEYS = [
  { k: 'ia', st: 'ar', track: 'istima', lang: 'ar', name: "Istima' Arab", ic: 'ع', href: '#/learn/ar',
    ranks: [["Mustami' Mubtadi'", 'مُسْتَمِعٌ مُبْتَدِئٌ'], ["Mustami' Nasyith", 'مُسْتَمِعٌ نَشِيطٌ'], ["Sami' Fathin", 'سَامِعٌ فَطِنٌ'], ["Sami' Mahir", 'سَامِعٌ مَاهِرٌ'], ["Hafizh al-Masmu'", 'حَافِظُ الْمَسْمُوعِ'], ["Imam al-Istima'", 'إِمَامُ الِاسْتِمَاعِ']] },
  { k: 'ie', st: 'en', track: 'istima', lang: 'en', name: 'Listening Inggris', ic: '🎧', href: '#/learn/en',
    ranks: [['Rookie Listener'], ['Sharp Ear'], ['Sound Tracker'], ['Echo Master'], ['Audio Ace'], ['Listening Legend']] },
  { k: 'ma', st: 'imla', track: 'imla', lang: 'ar', name: "Imla' Roqmi", ic: '✍️', href: '#/imla/ar',
    ranks: [["Katib Mubtadi'", 'كَاتِبٌ مُبْتَدِئٌ'], ['Katib Mutqin', 'كَاتِبٌ مُتْقِنٌ'], ["Khaththath Nasyi'", 'خَطَّاطٌ نَاشِئٌ'], ['Katib Mahir', 'كَاتِبٌ مَاهِرٌ'], ["Katib Bari'", 'كَاتِبٌ بَارِعٌ'], ['Syaikh al-Kuttab', 'شَيْخُ الْكُتَّابِ']] },
  { k: 'me', st: 'imla_en', track: 'imla', lang: 'en', name: 'Digital Dictation', ic: '⌨️', href: '#/imla/en',
    ranks: [['Word Catcher'], ['Spelling Scout'], ['Keyboard Knight'], ['Spelling Ranger'], ['Dictation Pro'], ['Grand Scribe']] }
];
const lvRarity = (l) => (l <= 2 ? 'c' : l <= 4 ? 'r' : l === 5 ? 'e' : 'l');
const BADGE_CAT = [
  // langkah awal & prestasi lama
  { code: 'first_step', ic: '🎧', name: 'Langkah Pertama', desc: 'Menyelesaikan latihan pertama', cat: 'start', r: 'c', prog: (p) => [p.stats.attempts, 1] },
  { code: 'imla_first', ic: '🖋️', name: 'Katib Pemula', desc: "Menyelesaikan Imla' Roqmi atau Dictation pertama", cat: 'start', r: 'c' },
  { code: 'bilingual', ic: '🌐', name: 'Dwibahasa', desc: 'Berlatih bahasa Arab dan Inggris', cat: 'start', r: 'c' },
  { code: 'level_up', ic: '🚀', name: 'Naik Tingkat', desc: 'Membuka level baru', cat: 'start', r: 'c' },
  { code: 'profile_done', ic: '🪪', name: 'Kenalan Dulu', desc: 'Melengkapi profil: foto atau avatar, hobi, bahasa kegemaran, target, dan moto', cat: 'start', r: 'c', prog: (p) => [profileScore(p.profile), 5] },
  { code: 'jump', ic: '⚡', name: 'Lompat Level', desc: 'Lulus jalur loncat (stage 1–2 level atas)', cat: 'perf', r: 'r' },
  { code: 'perfect', ic: '💯', name: 'Sempurna', desc: "Nilai 100 di latihan istima'", cat: 'perf', r: 'r' },
  { code: 'imla_perfect', ic: '✍️', name: "Imla' Sempurna", desc: "Nilai 100 di Imla' Roqmi atau Dictation", cat: 'perf', r: 'r' },
  { code: 'stars_5', ic: '⭐', name: 'Bintang Lima', desc: '5 stage dengan 3 bintang', cat: 'perf', r: 'c', prog: (p) => [p.x.stars3, 5] },
  { code: 'stars_15', ic: '🌟', name: 'Rasi Bintang', desc: '15 stage dengan 3 bintang', cat: 'perf', r: 'r', prog: (p) => [p.x.stars3, 15] },
  { code: 'units_10', ic: '📚', name: 'Rajin Menyimak', desc: 'Mengerjakan 10 stage berbeda', cat: 'perf', r: 'c', prog: (p) => [p.x.unitsTried, 10] },
  { code: 'units_30', ic: '🏅', name: 'Pendengar Tekun', desc: 'Mengerjakan 30 stage berbeda', cat: 'perf', r: 'r', prog: (p) => [p.x.unitsTried, 30] },
  { code: 'perfect_3', ic: '🎯', name: 'Hattrick Sempurna', desc: 'Tiga kali meraih nilai 100', cat: 'perf', r: 'r', prog: (p) => [p.stats.perfect, 3] },
  { code: 'perfect_10', ic: '💎', name: 'Tanpa Cacat', desc: 'Sepuluh kali meraih nilai 100', cat: 'perf', r: 'e', prog: (p) => [p.stats.perfect, 10] },
  { code: 'imla_perfect_5', ic: '🪶', name: 'Katib Presisi', desc: "Lima kali nilai 100 di Imla'/Dictation", cat: 'perf', r: 'r' },
  { code: 'perfect_level', ic: '👑', name: 'Perfeksionis', desc: 'Semua stage dalam satu level tuntas dengan ★★★', cat: 'perf', r: 'e' },
  { code: 'comeback', ic: '🔁', name: 'Bangkit Lagi', desc: 'Mengulang stage dan nilainya naik ≥ 30 poin sampai lulus', cat: 'perf', r: 'r' },
  { code: 'speedy', ic: '⏱️', name: 'Kilat', desc: "Nilai ≥ 90 di stage istima' dalam 3 menit", cat: 'perf', r: 'r' },
  { code: 'quiz_ace', ic: '🎓', name: 'Jago Ujian', desc: 'Nilai ujian level ≥ 90', cat: 'perf', r: 'e' },
  { code: 'exam_pass', ic: '🏁', name: 'Lulus Ujian Level', desc: 'Lulus satu ujian level', cat: 'perf', r: 'r', prog: (p) => [p.stats.exams_passed, 1] },
  { code: 'exam_3', ic: '🎖️', name: 'Penakluk Ujian', desc: 'Lulus tiga ujian level berbeda', cat: 'perf', r: 'e', prog: (p) => [p.stats.exams_passed, 3] },
  { code: 'master_ar', ic: '🕌', name: "Ahli Istima'", desc: 'Menuntaskan Mutaqaddim 2 Arab', cat: 'ia', r: 'l' },
  { code: 'master_en', ic: '🏆', name: 'Listening Master', desc: 'Menuntaskan Mutaqaddim 2 Inggris', cat: 'ie', r: 'l' },
  // lintas bidang
  { code: 'duo_listen', ic: '👂', name: 'Telinga Dwibahasa', desc: "Tuntas level 2 di Istima' Arab dan Listening Inggris", cat: 'cross', r: 'r', prog: (p) => [Math.min(p.x.mx.ia, 2) + Math.min(p.x.mx.ie, 2), 4] },
  { code: 'duo_write', ic: '🖊️', name: 'Pena Dwibahasa', desc: "Tuntas level 2 di Imla' Roqmi dan Digital Dictation", cat: 'cross', r: 'r', prog: (p) => [Math.min(p.x.mx.ma, 2) + Math.min(p.x.mx.me, 2), 4] },
  { code: 'tri_track', ic: '🧭', name: 'Penjelajah Tiga Jalur', desc: 'Menuntaskan minimal 1 level di tiga jalur', cat: 'cross', r: 'r', prog: (p) => [p.x.tracksDone, 3] },
  { code: 'quad_track', ic: '🧩', name: 'Empat Penjuru', desc: 'Menuntaskan minimal 1 level di keempat jalur', cat: 'cross', r: 'e', prog: (p) => [p.x.tracksDone, 4] },
  { code: 'quad_mid', ic: '🛡️', name: 'Ksatria Lab', desc: 'Menuntaskan level 3 di keempat jalur', cat: 'cross', r: 'e', prog: (p) => [Object.values(p.x.mx).reduce((s, m) => s + Math.min(m, 3), 0), 12] },
  { code: 'arab_kamil', ic: '🌙', name: 'Arabiyyun Kamil', desc: "Menuntaskan Mutaqaddim 2 di Istima' Arab dan Imla' Roqmi", cat: 'cross', r: 'l', prog: (p) => [p.x.mx.ia + p.x.mx.ma, 12] },
  { code: 'english_all', ic: '🦅', name: 'English All-Rounder', desc: 'Menuntaskan Mutaqaddim 2 di Listening dan Dictation', cat: 'cross', r: 'l', prog: (p) => [p.x.mx.ie + p.x.mx.me, 12] },
  { code: 'quad_master', ic: '💠', name: 'Grandmaster Lab', desc: 'Menuntaskan Mutaqaddim 2 di keempat jalur', cat: 'cross', r: 'l', prog: (p) => [Object.values(p.x.mx).reduce((s, m) => s + m, 0), 24] },
  // kebiasaan
  { code: 'streak_2', ic: '📆', name: 'Mulai Konsisten', desc: 'Berlatih 2 pekan berturut-turut', cat: 'habit', r: 'c', prog: (p) => [p.student.streak, 2] },
  { code: 'streak_4', ic: '🔥', name: 'Istiqamah', desc: 'Berlatih 4 pekan berturut-turut', cat: 'habit', r: 'r', prog: (p) => [p.student.streak, 4] },
  { code: 'streak_8', ic: '☄️', name: 'Istiqamah Emas', desc: 'Berlatih 8 pekan berturut-turut', cat: 'habit', r: 'e', prog: (p) => [p.student.streak, 8] },
  { code: 'fajr', ic: '🌅', name: 'Pejuang Subuh', desc: 'Berlatih pada sesi lab pagi (04.00–06.15)', cat: 'habit', r: 'c' },
  { code: 'night', ic: '🌙', name: 'Pejuang Malam', desc: 'Berlatih pada sesi lab malam (20.00–22.00)', cat: 'habit', r: 'c' },
  { code: 'try_25', ic: '💪', name: 'Rajin Berlatih', desc: '25 kali latihan', cat: 'habit', r: 'c', prog: (p) => [p.stats.attempts, 25] },
  { code: 'try_50', ic: '🧗', name: 'Pantang Menyerah', desc: '50 kali latihan', cat: 'habit', r: 'r', prog: (p) => [p.stats.attempts, 50] },
  { code: 'try_100', ic: '🏔️', name: 'Seratus Latihan', desc: '100 kali latihan', cat: 'habit', r: 'e', prog: (p) => [p.stats.attempts, 100] },
  { code: 'xp_500', ic: '✨', name: 'Pengumpul XP', desc: 'Mengumpulkan 500 XP', cat: 'habit', r: 'c', prog: (p) => [p.student.xp, 500] },
  { code: 'xp_1000', ic: '🌠', name: 'Seribu XP', desc: 'Mengumpulkan 1.000 XP', cat: 'habit', r: 'r', prog: (p) => [p.student.xp, 1000] },
  { code: 'xp_2500', ic: '🪐', name: 'Kolektor XP', desc: 'Mengumpulkan 2.500 XP', cat: 'habit', r: 'e', prog: (p) => [p.student.xp, 2500] },
  { code: 'xp_5000', ic: '🌌', name: 'Legenda XP', desc: 'Mengumpulkan 5.000 XP', cat: 'habit', r: 'l', prog: (p) => [p.student.xp, 5000] },
  // TOAFL & TOEFL
  { code: 'prep_first', ic: '📘', name: 'Persiapan Dimulai', desc: 'Mengerjakan set latihan TOAFL/TOEFL pertama', cat: 'prep', r: 'c' },
  { code: 'prep_9', ic: '📗', name: 'Sembilan Set Tuntas', desc: 'Lulus 9 set latihan TOAFL/TOEFL', cat: 'prep', r: 'e', prog: (p) => [(p.prep?.ar?.passed || 0) + (p.prep?.en?.passed || 0), 9] },
  { code: 'sim_first', ic: '📝', name: 'Simulasi Pertama', desc: 'Mengikuti simulasi TOAFL/TOEFL', cat: 'prep', r: 'c' },
  { code: 'toafl_b1', ic: '🟦', name: 'TOAFL Siap B1', desc: 'Skor simulasi TOAFL ≥ 433 (CEFR B1)', cat: 'prep', r: 'r', prog: (p) => [p.x.sim.ar, 433] },
  { code: 'toafl_500', ic: '🔷', name: 'TOAFL 500+', desc: 'Skor simulasi TOAFL ≥ 500', cat: 'prep', r: 'e', prog: (p) => [p.x.sim.ar, 500] },
  { code: 'toafl_b2', ic: '🔵', name: 'TOAFL B2', desc: 'Skor simulasi TOAFL ≥ 543 (CEFR B2)', cat: 'prep', r: 'l', prog: (p) => [p.x.sim.ar, 543] },
  { code: 'toefl_b1', ic: '🟩', name: 'TOEFL Siap B1', desc: 'Skor simulasi TOEFL ≥ 433 (CEFR B1)', cat: 'prep', r: 'r', prog: (p) => [p.x.sim.en, 433] },
  { code: 'toefl_500', ic: '🔶', name: 'TOEFL 500+', desc: 'Skor simulasi TOEFL ≥ 500', cat: 'prep', r: 'e', prog: (p) => [p.x.sim.en, 500] },
  { code: 'toefl_b2', ic: '🟡', name: 'TOEFL B2', desc: 'Skor simulasi TOEFL ≥ 543 (CEFR B2)', cat: 'prep', r: 'l', prog: (p) => [p.x.sim.en, 543] },
  { code: 'toafl_c1', ic: '👑', name: 'TOAFL C1 · Mahir', desc: 'Skor simulasi TOAFL ≥ 620 (CEFR C1, tingkat tertinggi)', cat: 'prep', r: 'l', prog: (p) => [p.x.sim.ar, 620] },
  { code: 'toefl_c1', ic: '🏆', name: 'TOEFL C1 · Proficient', desc: 'Skor simulasi TOEFL ≥ 620 (CEFR C1, tingkat tertinggi)', cat: 'prep', r: 'l', prog: (p) => [p.x.sim.en, 620] },
  { code: 'prep_all', ic: '🎖️', name: 'Tuntas Persiapan', desc: 'Lulus semua set latihan TOAFL atau TOEFL (4 jenjang × 3 bagian)', cat: 'prep', r: 'e', prog: (p) => [Math.max(p.prep?.ar?.passed || 0, p.prep?.en?.passed || 0), 12] }
];
TRACK_KEYS.forEach((t) => {
  t.ranks.forEach(([nm, ar], i) => {
    const lv = i + 1;
    BADGE_CAT.push({ code: `lv_${t.k}_${lv}`, ic: t.ic, lvl: lv, name: nm, ar, desc: `Menuntaskan ${LV6[lv].name} · ${t.name}`, cat: t.k, r: lvRarity(lv), track: t.k,
      prog: (p) => { const L = p.states?.[t.st]?.levels?.[lv - 1]; return L ? [L.passed, Math.max(L.n, 1)] : [0, 1]; } });
  });
});
// gabungkan ke daftar lama agar kode lama (hasil latihan, admin) ikut mengenali lencana baru
BADGE_CAT.forEach((b) => { const i = BADGES.findIndex((x) => x.code === b.code); if (i >= 0) BADGES[i] = b; else BADGES.push(b); });
const badgeOf = (code) => BADGE_CAT.find((b) => b.code === code) || BADGES.find((b) => b.code === code) || { code, ic: '🏅', name: code, desc: '', cat: 'perf', r: 'c' };

// medali SVG (warna sesuai kelangkaan); emoji/huruf di tengah, pita angka level untuk lencana level
const MEDAL_COL = { c: ['#DCE8FD', '#7FA8F7', '#3B6FD8'], r: ['#9CC0FF', '#2F74F0', '#123E9C'], e: ['#B9B0FF', '#6A57F2', '#2D1F9E'], l: ['#FFE9A6', '#F5B70A', '#B97800'] };
let medalSeq = 0;
function medalSVG(b, on = true, size = 64) {
  const id = `md${++medalSeq}`; const c = MEDAL_COL[b.r || 'c'];
  const glyph = String(b.ic || '🏅'); const isAr = /[؀-ۿ]/.test(glyph);
  return `<svg class="medal ${on ? 'on' : 'off'} r-${b.r || 'c'}" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
    <defs><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>
    <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <clipPath id="${id}c"><path d="M32 3 56 17v30L32 61 8 47V17z"/></clipPath></defs>
    ${b.r === 'l' || b.r === 'e' ? `<g class="rays" opacity=".5">${Array.from({ length: 12 }, (_, i) => `<rect x="31" y="-2" width="2" height="10" rx="1" fill="${c[1]}" transform="rotate(${i * 30} 32 32)"/>`).join('')}</g>` : ''}
    <path d="M32 3 56 17v30L32 61 8 47V17z" fill="url(#${id}g)" stroke="${c[2]}" stroke-width="1.5"/>
    <path d="M32 9 51 20v24L32 55 13 44V20z" fill="#fff" fill-opacity=".92"/>
    <g clip-path="url(#${id}c)"><rect class="shine" x="-40" y="0" width="26" height="64" fill="url(#${id}s)" transform="skewX(-20)"/></g>
    <text x="32" y="${isAr ? 39 : 38}" text-anchor="middle" font-size="${isAr ? 22 : 20}" ${isAr ? 'font-family="Noto Naskh Arabic,serif" font-weight="700" fill="#0B2A5B"' : ''}>${esc(glyph)}</text>
    ${b.lvl ? `<g><rect x="20" y="50" width="24" height="11" rx="5.5" fill="${c[2]}"/><text x="32" y="58.5" text-anchor="middle" font-size="8.5" font-weight="800" fill="#fff" font-family="Plus Jakarta Sans,sans-serif">LV ${b.lvl}</text></g>` : ''}
    ${on ? '' : '<g><circle cx="49" cy="49" r="9" fill="#33445F"/><text x="49" y="53" text-anchor="middle" font-size="10">🔒</text></g>'}
  </svg>`;
}

/* =====================================================================
   3. DATA PROFIL TURUNAN, LEVEL PEMAIN
   ===================================================================== */
function deriveProfile(p) {
  const mx = {}; let stars3 = 0; let unitsTried = 0; const lvState = {};
  TRACK_KEYS.forEach((t) => {
    const st = p.states?.[t.st]; mx[t.k] = 0; lvState[t.k] = [];
    (st?.levels || []).forEach((L) => {
      if (L.complete) mx[t.k] = Math.max(mx[t.k], L.level);
      (L.units || []).forEach((u) => { if (u.stars >= 3) stars3++; if (u.tries > 0) unitsTried++; });
      lvState[t.k].push(L);
    });
  });
  const sim = { ar: 0, en: 0 };
  (p.sims || []).forEach((s) => { const t = Number(s.extra?.total) || 0; if (t > sim[s.lang]) sim[s.lang] = t; });
  p.x = { mx, stars3, unitsTried, lvState, sim, tracksDone: Object.values(mx).filter((m) => m >= 1).length };
  p.stats = p.stats || {}; p.student = p.student || {};
  return p;
}
const PLAYER_TITLES = [[1, 'Thalib Jadid', 'طَالِبٌ جَدِيدٌ'], [3, "Mustami' Muda", 'مُسْتَمِعٌ نَاشِئٌ'], [5, 'Pejuang Bahasa', 'مُجَاهِدُ اللُّغَةِ'], [7, 'Penjelajah Lab', 'رَحَّالَةُ الْمُخْتَبَرِ'], [10, 'Ahli Bahasa', 'خَبِيرُ اللُّغَةِ'], [13, 'Master Lab', 'أُسْتَاذُ الْمُخْتَبَرِ'], [16, 'Legenda Lab', 'أُسْطُورَةُ الْمُخْتَبَرِ']];
function playerLevel(xp) {
  xp = Math.max(0, Number(xp) || 0);
  const lv = Math.floor(Math.sqrt(xp / 30)) + 1; const cur = 30 * (lv - 1) ** 2; const nxt = 30 * lv ** 2;
  const t = PLAYER_TITLES.filter((x) => lv >= x[0]).pop();
  return { lv, cur, nxt, pct: Math.round(((xp - cur) * 100) / Math.max(1, nxt - cur)), title: t[1], ar: t[2], tier: Math.min(6, Math.ceil(lv / 3)) };
}

/* =====================================================================
   4. GALERI LENCANA
   ===================================================================== */
function badgeGalleryHTML(p, { filter = 'all', compact = false } = {}) {
  const earned = new Map((p.badges || []).map((b) => [b.code, b.earned_at]));
  const list = BADGE_CAT.filter((b) => filter === 'all' || (filter === 'earned' ? earned.has(b.code) : b.cat === filter));
  const rank = { l: 0, e: 1, r: 2, c: 3 };
  list.sort((a, b) => (earned.has(b.code) - earned.has(a.code)) || (BADGE_CAT.indexOf(a) - BADGE_CAT.indexOf(b)) || (rank[a.r] - rank[b.r]));
  return `<div class="medals ${compact ? 'compact' : ''}">${list.map((b) => {
    const on = earned.has(b.code); let pr = '';
    if (!on && b.prog) { try { const [v, m] = b.prog(p); const pc = Math.max(0, Math.min(100, Math.round((Number(v) || 0) * 100 / (m || 1)))); pr = `<div class="mprog" title="${num(v)} / ${num(m)}"><i style="width:${pc}%"></i></div><small class="muted">${num(Math.min(v, m))}/${num(m)}</small>`; } catch { /* */ } }
    return `<div class="mcard ${on ? 'on' : 'off'} r-${b.r}" tabindex="0" data-bcode="${esc(b.code)}">${medalSVG(b, on, compact ? 52 : 64)}<b>${esc(b.name)}</b>${b.ar ? `<small class="ar-inline mar">${esc(b.ar)}</small>` : ''}<small class="muted mdesc">${esc(b.desc)}</small><span class="rar r-${b.r}">${RARITY[b.r]}</span>${on ? `<small class="mdate">${fmtD(earned.get(b.code))}</small>` : pr}</div>`;
  }).join('') || '<div class="empty">Belum ada lencana di kategori ini.</div>'}</div>`;
}
function badgeFilterHTML(p) {
  const earned = new Set((p.badges || []).map((b) => b.code));
  const cnt = (c) => BADGE_CAT.filter((b) => b.cat === c).length; const got = (c) => BADGE_CAT.filter((b) => b.cat === c && earned.has(b.code)).length;
  return `<div class="lang-tabs bfilter"><button data-bf="all" class="on">Semua <small>${earned.size}/${BADGE_CAT.length}</small></button><button data-bf="earned">Diraih</button>${Object.entries(BCAT).map(([k, n]) => `<button data-bf="${k}">${esc(n)} <small>${got(k)}/${cnt(k)}</small></button>`).join('')}</div>`;
}
function bindBadgeGallery(root, p) {
  $$('[data-bf]', root).forEach((b) => { b.onclick = () => { $$('[data-bf]', root).forEach((x) => x.classList.toggle('on', x === b)); $('[data-bgal]', root).innerHTML = badgeGalleryHTML(p, { filter: b.dataset.bf }); }; });
}
// lencana baru setelah latihan: kartu muncul bergantian
function newBadgesHTML(codes) {
  const list = (codes || []).map(badgeOf);
  if (!list.length) return '';
  return `<div class="card mt16 newbadges"><h3>🎉 Lencana baru</h3><div class="medals pop">${list.map((b, i) => `<div class="mcard on r-${b.r}" style="animation-delay:${i * 0.18}s">${medalSVG(b, true, 72)}<b>${esc(b.name)}</b><small class="muted mdesc">${esc(b.desc)}</small><span class="rar r-${b.r}">${RARITY[b.r]}</span></div>`).join('')}</div></div>`;
}

/* =====================================================================
   5. PETA SKILL (SVG interaktif) & RADAR
   ===================================================================== */
const SM = { W: 1000, H: 700, cx: 500, cy: 350 };
const SM_BRANCH = { ia: -150, ie: -30, ma: 150, me: 30 };
const smAng = (k, lv) => SM_BRANCH[k] * Math.PI / 180 + (k === 'ia' || k === 'me' ? 1 : -1) * lv * 1.6 * Math.PI / 180;
function smPos(k, lv) {
  const a = smAng(k, lv); const r = 92 + lv * 60;
  return [SM.cx + Math.cos(a) * r, SM.cy + Math.sin(a) * r * 0.86];
}
// posisi keterangan simpul: tegak lurus cabang, menjauh dari sumbu tengah (tidak menabrak simpul tetangga)
function smSubPos(k, lv) {
  const a = smAng(k, lv); const dx = Math.cos(a); const dy = Math.sin(a);
  let px = -dy; let py = dx; if (Math.sign(px) !== Math.sign(dx)) { px = dy; py = -dx; }
  return [px * 38, py * 38 * 0.95 + 4];
}
const lvShort = (l) => ['M1', 'M2', 'W1', 'W2', 'Q1', 'Q2'][l - 1];
function skillMapHTML(p, { admin = false } = {}) {
  const pl = playerLevel(p.student.xp); const C = 2 * Math.PI * 21;
  const nodes = []; const paths = []; const labels = [];
  TRACK_KEYS.forEach((t) => {
    const lvs = p.x.lvState[t.k] || [];
    const pts = [[SM.cx, SM.cy], ...[1, 2, 3, 4, 5, 6].map((l) => smPos(t.k, l))];
    const d = pts.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ');
    const done = p.x.mx[t.k]; const reach = lvs.filter((L) => L.open).length;
    paths.push(`<path d="${d}" class="sm-base"/>`);
    if (reach) paths.push(`<path d="${pts.slice(0, reach + 1).map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ')}" class="sm-open"/>`);
    if (done) paths.push(`<path d="${pts.slice(0, done + 1).map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ')}" class="sm-done" style="--len:${done * 70}"/>`);
    [1, 2, 3, 4, 5, 6].forEach((l) => {
      const L = lvs[l - 1] || { level: l, n: 0, passed: 0, open: false, complete: false, units: [] };
      const [x, y] = smPos(t.k, l); const perfect = L.complete && (L.units || []).every((u) => u.stars >= 3);
      const st = L.complete ? (perfect ? 'perfect' : 'done') : L.open ? (L.passed ? 'prog' : 'open') : 'lock';
      const frac = L.n ? L.passed / L.n : 0;
      nodes.push(`<g class="sm-node st-${st}" data-sm="${t.k}:${l}" tabindex="0" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" style="--d:${(l * 0.09 + 0.2).toFixed(2)}s">
        <circle r="27" class="halo"/><circle r="21" class="core"/>
        <circle r="21" class="ring" stroke-dasharray="${(C * frac).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90)"/>
        <text class="nlab" y="5">${lvShort(l)}</text>
        ${L.complete ? '<g class="chk" transform="translate(16 -16)"><circle r="8"/><path d="M-3.5 0 L-1 2.6 L3.8 -2.6"/></g>' : st === 'lock' ? '<text class="lck" x="16" y="-10">🔒</text>' : ''}
        ${perfect ? '<text class="crown" y="-28">★</text>' : ''}
        <text class="nsub" x="${smSubPos(t.k, l)[0].toFixed(1)}" y="${smSubPos(t.k, l)[1].toFixed(1)}">${L.n ? `${L.passed}/${L.n}` : '–'}</text></g>`);
    });
    const [ex, ey] = smPos(t.k, 6.9); const rank = done ? t.ranks[done - 1][0] : 'Belum ada gelar';
    const right = ex > SM.cx;
    labels.push(`<g class="sm-lab" transform="translate(${ex.toFixed(1)} ${(ey + (ey < SM.cy ? -16 : 18)).toFixed(1)})"><text text-anchor="${right ? 'end' : 'start'}" class="tn">${esc(t.name)}</text><text text-anchor="${right ? 'end' : 'start'}" y="17" class="tr">${esc(rank)}${done ? ` · CEFR ${LV_INTL[done].cefr}` : ''}</text></g>`);
  });
  const earned = new Set((p.badges || []).map((b) => b.code));
  const cross = [
    ['duo_listen', SM.cx, 70, ['ia', 'ie'], 2], ['duo_write', SM.cx, SM.H - 58, ['ma', 'me'], 2],
    ['arab_kamil', 70, SM.cy, ['ia', 'ma'], 6], ['english_all', SM.W - 70, SM.cy, ['ie', 'me'], 6]
  ].map(([code, x, y, ks, lv]) => {
    const b = badgeOf(code); const on = earned.has(code);
    const links = ks.map((k) => { const [px, py] = smPos(k, lv); return `<path d="M${x} ${y} Q ${(x + px) / 2} ${(y + py) / 2 + (y < SM.cy ? -30 : 30)} ${px.toFixed(1)} ${py.toFixed(1)}" class="sm-link ${on ? 'on' : ''}"/>`; }).join('');
    return `${links}<g class="sm-cross ${on ? 'on' : ''}" data-smb="${code}" tabindex="0" transform="translate(${x} ${y})"><rect x="-22" y="-22" width="44" height="44" rx="12" transform="rotate(45)" class="dia"/><text y="7" class="cic">${esc(b.ic)}</text><text y="${y < SM.cy ? -34 : 44}" class="nsub">${esc(b.name)}</text></g>`;
  }).join('');
  const parts = Array.from({ length: 22 }, (_, i) => `<circle class="pt" cx="${(37 * i * 7) % SM.W}" cy="${(53 * i * 11) % SM.H}" r="${1 + (i % 3)}" style="animation-delay:${(i % 7) * 0.7}s"/>`).join('');
  return `<div class="skillmap" data-skillmap>
    <svg viewBox="0 0 ${SM.W} ${SM.H}" class="sm-svg" role="img" aria-label="Peta skill">
      <defs><radialGradient id="smBg" cx="50%" cy="50%" r="70%"><stop offset="0" stop-color="#1D5BD6" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <linearGradient id="smCore" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5B93F5"/><stop offset="1" stop-color="#0B2A5B"/></linearGradient>
      <linearGradient id="smGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE58A"/><stop offset="1" stop-color="#E8A317"/></linearGradient></defs>
      <rect width="${SM.W}" height="${SM.H}" fill="url(#smBg)"/>
      <g class="sm-parts">${parts}</g>
      <g class="sm-rings"><circle cx="${SM.cx}" cy="${SM.cy}" r="150"/><circle cx="${SM.cx}" cy="${SM.cy}" r="270"/><circle cx="${SM.cx}" cy="${SM.cy}" r="390"/></g>
      ${paths.join('')}${cross}${nodes.join('')}${labels.join('')}
      <g class="sm-center" transform="translate(${SM.cx} ${SM.cy})"><circle r="62" class="c-halo"/><circle r="52" fill="url(#smCore)"/>
        <circle r="52" class="c-xp" stroke-dasharray="${(2 * Math.PI * 52 * pl.pct / 100).toFixed(1)} 999" transform="rotate(-90)"/>
        <text y="-6" class="c-ini">${esc(initials(p.student.full_name))}</text><text y="16" class="c-lv">LEVEL ${pl.lv}</text><text y="78" class="c-title">${esc(pl.title)}</text></g>
    </svg>
    <div class="sm-tip hidden" data-smtip></div>
    <div class="sm-legend"><span><i class="lg lock"></i>Terkunci</span><span><i class="lg open"></i>Terbuka</span><span><i class="lg prog"></i>Sedang dikerjakan</span><span><i class="lg done"></i>Tuntas</span><span><i class="lg perfect"></i>Tuntas ★★★</span><span><i class="lg dia"></i>Penguasaan lintas bidang</span><span><b>M</b> Mubtadi' · <b>W</b> Mutawassith · <b>Q</b> Mutaqaddim · angka = stage lulus</span></div>
    <div class="sm-panel" data-smpanel><div class="muted">Klik salah satu simpul untuk melihat rincian stage, bintang, dan nilai terbaik${admin ? '' : ', lalu langsung berlatih'}.</div></div></div>`;
}
function bindSkillMap(root, p, { admin = false } = {}) {
  const box = $('[data-skillmap]', root); if (!box) return;
  const tip = $('[data-smtip]', box); const panel = $('[data-smpanel]', box);
  const info = (k, l) => { const t = TRACK_KEYS.find((x) => x.k === k); const L = (p.x.lvState[k] || [])[l - 1] || { n: 0, passed: 0, units: [] }; return { t, L }; };
  const showTip = (e, html) => { tip.innerHTML = html; tip.classList.remove('hidden'); const r = box.getBoundingClientRect(); tip.style.left = `${Math.min(r.width - 230, Math.max(8, e.clientX - r.left + 14))}px`; tip.style.top = `${Math.max(8, e.clientY - r.top + 14)}px`; };
  $$('.sm-node', box).forEach((n) => {
    const [k, l] = n.dataset.sm.split(':'); const lv = Number(l);
    n.addEventListener('mousemove', (e) => { const { t, L } = info(k, lv); showTip(e, `<b>${esc(t.name)}</b><br>${esc(LV6[lv].name)} · ${L.passed}/${L.n} stage lulus<br><small>${L.complete ? 'Tuntas ✓' : L.open ? 'Terbuka' : 'Terkunci'} · target CEFR ${LV_INTL[lv].cefr}</small>`); });
    n.addEventListener('mouseleave', () => tip.classList.add('hidden'));
    const open = () => {
      $$('.sm-node', box).forEach((x) => x.classList.toggle('sel', x === n));
      const { t, L } = info(k, lv); const rank = t.ranks[lv - 1];
      panel.innerHTML = `<div class="row between"><div><small class="muted">${esc(t.name)}</small><h3 class="mb0">${esc(LV6[lv].name)} <span class="ar-inline" style="color:var(--b600)">${LV6[lv].ar}</span></h3></div><div class="row">${cefrChip(LV_INTL[lv].cefr)}${medalSVG(badgeOf(`lv_${k}_${lv}`), L.complete, 46)}</div></div>
        <div class="muted mt8" style="font-size:13px">Gelar saat tuntas: <b>${esc(rank[0])}</b>${rank[1] ? ` <span class="ar-inline">${esc(rank[1])}</span>` : ''}</div>
        <div class="bar mt8"><i style="width:${L.n ? Math.round(L.passed * 100 / L.n) : 0}%"></i></div>
        <div class="sm-units mt8">${(L.units || []).map((u) => `<${!admin && u.open ? `a href="#/unit/${u.id}"` : 'div'} class="sm-unit ${u.passed ? 'ok' : u.open ? 'op' : 'lk'}"><span class="n">${u.passed ? '✓' : u.open ? u.pos : '🔒'}</span><span class="t ${t.lang === 'ar' ? 'ar-inline' : ''}">${esc(u.title)}</span><span class="s">${u.tries ? `${starsHTML(u.stars)} <b>${num(u.best)}</b> <small class="muted">${u.tries}×</small>` : '<small class="muted">belum</small>'}</span></${!admin && u.open ? 'a' : 'div'}>`).join('') || '<div class="empty">Belum ada stage.</div>'}</div>`;
      panel.classList.add('flash'); setTimeout(() => panel.classList.remove('flash'), 500);
    };
    n.addEventListener('click', open); n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
  $$('.sm-cross', box).forEach((n) => {
    const b = badgeOf(n.dataset.smb); const on = (p.badges || []).some((x) => x.code === b.code);
    n.addEventListener('mousemove', (e) => showTip(e, `<b>${esc(b.ic)} ${esc(b.name)}</b><br><small>${esc(b.desc)}</small><br><small>${on ? 'Sudah diraih ✓' : 'Belum diraih'}</small>`));
    n.addEventListener('mouseleave', () => tip.classList.add('hidden'));
  });
}
const RADAR_AX = [
  ['Gagasan utama', ['gist']], ['Detail & angka', ['detail', 'number']], ['Kosakata', ['vocab']], ['Makna tersirat', ['inference']],
  ['Struktur', ['tarkib', 'grammar', 'error']], ['Produksi', ['muhakah', 'tabir']], ['Dikte', ['imla']], ['Bacaan', ['reading']]
];
function radarHTML(skills) {
  const m = {}; (skills || []).forEach((s) => { m[s.skill] = s; });
  const vals = RADAR_AX.map(([n, ks]) => { let t = 0; let w = 0; ks.forEach((k) => { if (m[k]) { t += Number(m[k].pct) * Number(m[k].total); w += Number(m[k].total); } }); return { n, v: w ? t / w : null, w }; });
  const R = 108; const cx = 230; const cy = 146; const N = vals.length;
  const pt = (i, r) => [cx + Math.sin((2 * Math.PI * i) / N) * r, cy - Math.cos((2 * Math.PI * i) / N) * r];
  const grid = [0.25, 0.5, 0.75, 1].map((f) => `<polygon points="${vals.map((_, i) => pt(i, R * f).map((x) => x.toFixed(1)).join(',')).join(' ')}" class="rg"/>`).join('');
  const axes = vals.map((x, i) => { const [ax, ay] = pt(i, R); const [lx, ly] = pt(i, R + 18); return `<line x1="${cx}" y1="${cy}" x2="${ax.toFixed(1)}" y2="${ay.toFixed(1)}" class="ra"/><text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="${lx > cx + 5 ? 'start' : lx < cx - 5 ? 'end' : 'middle'}" class="rl">${esc(x.n)}${x.v != null ? ` ${Math.round(x.v)}%` : ''}</text>`; }).join('');
  const poly = vals.map((x, i) => pt(i, R * (x.v == null ? 0 : x.v / 100)).map((y) => y.toFixed(1)).join(',')).join(' ');
  const dots = vals.map((x, i) => (x.v == null ? '' : `<circle cx="${pt(i, R * x.v / 100)[0].toFixed(1)}" cy="${pt(i, R * x.v / 100)[1].toFixed(1)}" r="3.5" class="rd"/>`)).join('');
  return `<svg viewBox="0 0 460 296" class="radar">${grid}${axes}<polygon points="${poly}" class="rp"/>${dots}</svg>${vals.every((x) => x.v == null) ? '<small class="muted">Radar terisi setelah kamu mengerjakan soal.</small>' : ''}`;
}
// grafik garis kecil (nilai dari waktu ke waktu)
function trendSVG(rows, { w = 520, h = 150, cuts = null, max = 100, key = 'score' } = {}) {
  const pts = (rows || []).map((r) => Number(r[key])).filter((v) => !isNaN(v));
  if (pts.length < 2) return `<div class="empty" style="padding:18px">Grafik muncul setelah minimal 2 pengerjaan.</div>`;
  const min = cuts ? Math.min(310, ...pts) : 0; const mx = cuts ? Math.max(max, ...pts) : max;
  const X = (i) => 26 + (i * (w - 40)) / (pts.length - 1); const Y = (v) => h - 20 - ((v - min) * (h - 34)) / Math.max(1, mx - min);
  const d = pts.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');
  const area = `${d} L${X(pts.length - 1).toFixed(1)} ${h - 20} L${X(0).toFixed(1)} ${h - 20} Z`;
  const grid = cuts ? '' : [25, 50, 75, 100].map((v) => `<line x1="26" x2="${w - 14}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="tg"/><text x="22" y="${(Y(v) + 3).toFixed(1)}" text-anchor="end" class="tcl">${v}</text>`).join('');
  const cutLines = (cuts || []).map(([lab, v]) => (v >= min && v <= mx ? `<line x1="26" x2="${w - 14}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="tc"/><text x="${w - 14}" y="${(Y(v) - 3).toFixed(1)}" text-anchor="end" class="tcl">${lab} ${v}</text>` : '')).join('');
  return `<svg viewBox="0 0 ${w} ${h}" class="trend">${grid}${cutLines}<path d="${area}" class="ta"/><path d="${d}" class="tl"/>${pts.map((v, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="3" class="td"><title>${num(v)}</title></circle>`).join('')}</svg>`;
}
const sparkSVG = (vals, w = 90, h = 26) => {
  const v = (vals || []).map(Number).filter((x) => !isNaN(x)); if (v.length < 2) return '<small class="muted">–</small>';
  const X = (i) => 2 + (i * (w - 4)) / (v.length - 1); const Y = (x) => h - 3 - (x * (h - 6)) / 100;
  const up = v[v.length - 1] >= v[0];
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="spark ${up ? 'up' : 'down'}"><path d="${v.map((x, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(x).toFixed(1)}`).join(' ')}"/><circle cx="${X(v.length - 1).toFixed(1)}" cy="${Y(v[v.length - 1]).toFixed(1)}" r="2.5"/></svg>`;
};

/* =====================================================================
   6. PROFIL SANTRI (peta skill · lencana · sertifikat · statistik)
   ===================================================================== */
function profileHeaderHTML(p) {
  const pl = playerLevel(p.student.xp); const s = p.student;
  return `<section class="hero phero">${WAVE}<div class="row" style="position:relative;gap:22px;align-items:center">
    <div class="pavatar t${pl.tier}"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" class="pa-bg"/><circle cx="60" cy="60" r="54" class="pa-xp" stroke-dasharray="${(2 * Math.PI * 54 * pl.pct / 100).toFixed(1)} 999" transform="rotate(-90 60 60)"/></svg>${(() => { const x = avatarInner(p.profile, s.full_name, true); return `<button type="button" class="pa-ini ${x.cls}" data-pedit title="Ubah foto atau avatar" aria-label="Ubah foto atau avatar">${x.html}</button>`; })()}<span class="pa-lv">LV ${pl.lv}</span></div>
    <div style="flex:1;min-width:220px"><small>${esc(pl.title)} · <span class="ar-inline">${esc(pl.ar)}</span></small><h1 class="mb0">${esc(s.full_name)}</h1>${p.profile?.motto ? `<div class="pmotto" dir="auto" data-noi18n>“${esc(p.profile.motto)}”</div>` : ''}
      <div class="muted">${esc(whoLabel(s))}${s.stambuk && s.kind === 'santri' ? ' · ' + esc(s.stambuk) : ''}${s.origin ? ' · ' + esc(s.origin) : ''}</div>
      <div class="xpbar mt8"><i style="width:${pl.pct}%"></i><span>${num(s.xp)} XP · ${num(pl.nxt - s.xp)} XP lagi ke level ${pl.lv + 1}</span></div></div>
    <div class="row" style="gap:24px"><div class="stat"><b>${num((p.badges || []).length)}</b><span>Lencana</span></div><div class="stat"><b>${num(p.stats.units_passed)}</b><span>Stage lulus</span></div><div class="stat"><b>${num(p.stats.avg, 1)}</b><span>Rata-rata</span></div><div class="stat"><b>${num(s.streak)}🔥</b><span>Pekan beruntun</span></div></div></div></section>`;
}
function trackCardsHTML(p) {
  return `<div class="grid g4 mt16">${TRACK_KEYS.map((t) => { const done = p.x.mx[t.k]; const lvs = p.x.lvState[t.k] || []; const passed = lvs.reduce((s, L) => s + L.passed, 0); const tot = lvs.reduce((s, L) => s + L.n, 0);
    return `<div class="tcard"><div class="row between"><span class="tic ${t.lang === 'ar' && t.ic === 'ع' ? 'ar' : ''}">${esc(t.ic)}</span>${done ? cefrChip(LV_INTL[done].cefr) : '<span class="chip gray">Belum tuntas</span>'}</div><b class="mt8">${esc(t.name)}</b><small class="muted">${done ? esc(t.ranks[done - 1][0]) : 'Tuntaskan Mubtadi\' 1 untuk gelar pertama'}</small>
      <div class="lvdots">${[1, 2, 3, 4, 5, 6].map((l) => { const L = lvs[l - 1]; return `<i class="${L?.complete ? 'd' : L?.open ? 'o' : ''}" title="${esc(LV6[l].name)}"></i>`; }).join('')}</div><small class="muted">${passed}/${tot} stage lulus</small></div>`; }).join('')}</div>`;
}
async function renderProfilePage(tab = 'map') {
  if (!needStudent()) return;
  shell('profile', spinner());
  const [me, raw] = await Promise.all([loadMe(true), rpc('lab_profile', { p_token: S.token })]);
  const p = deriveProfile(raw);
  const tabs = [['map', '🗺️ Peta skill'], ['badges', '🏅 Lencana'], ['certs', '🎓 Sertifikat'], ['stats', '📈 Statistik & identitas']];
  shell('profile', `${profileHeaderHTML(p)}
    <div class="row between mt16"><div class="lang-tabs ptabs">${tabs.map(([k, n]) => `<button data-pt="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</div><button class="btn ghost sm" id="out2">Keluar dari akun</button></div>
    <div id="pabout" class="mt16">${profileAboutHTML(p.profile)}</div>
    <div id="pbody" class="mt16"></div>`);
  $('#out2').onclick = logoutStudent;
  $$('[data-pedit]').forEach((b) => { b.onclick = () => openProfileEditor(p.profile, p.student.full_name, () => renderProfilePage(tab)); });
  const draw = async (t) => {
    $$('[data-pt]').forEach((b) => b.classList.toggle('on', b.dataset.pt === t)); history.replaceState(null, '', `#/profile/${t}`);
    const el = $('#pbody');
    if (t === 'map') {
      el.innerHTML = `<div class="card pad0 smcard">${skillMapHTML(p)}</div>${trackCardsHTML(p)}
        <div class="grid g2 mt16"><div class="card"><div class="card-h"><h3>🕸️ Radar kemampuan</h3><small>dari semua soal yang dikerjakan</small></div>${radarHTML(p.skills)}</div>
        <div class="card"><div class="card-h"><h3>🌍 Setara standar internasional</h3><a href="#/prep/ar">TOAFL · TOEFL →</a></div>${intlSummaryHTML(p)}</div></div>`;
      bindSkillMap(el, p);
    } else if (t === 'badges') {
      el.innerHTML = `<div class="card"><div class="card-h"><h3>Koleksi lencana</h3><small>${(p.badges || []).length} dari ${BADGE_CAT.length} · Umum · Langka · Epik · Legendaris</small></div>${badgeFilterHTML(p)}<div data-bgal class="mt16">${badgeGalleryHTML(p)}</div></div>`;
      bindBadgeGallery(el, p);
    } else if (t === 'certs') {
      el.innerHTML = spinner();
      try {
        const [certs, tcs] = await Promise.all([rpc('lab_my_certificates', { p_token: S.token }), rpc('lab_my_test_certs', { p_token: S.token }).catch(() => [])]);
        el.innerHTML = `${testCertListHTML(tcs)}<div class="row between mt24 mb8"><h3 class="mb0">🏅 Sertifikat level Istima' & Imla'</h3><small class="muted">${certs.length} sertifikat</small></div>${certListHTML(certs, p)}`;
        bindCertList(el, certs); bindTestCertList(el, tcs);
      } catch (e) { handleErr(e); }
    } else {
      const P = me.progress || {};
      const lvRow = (key, lang) => ((P[key] || {}).levels || []).map((l) => `<div class="row between" style="padding:7px 0;border-bottom:1px solid var(--line2)"><span>${lvChip(lang, l.level)} <span class="ar-inline" style="color:var(--muted)">${LV6[l.level].ar}</span></span><span>${l.complete ? '<span class="chip ok">Tuntas ✓</span>' : l.open ? `<span class="chip">${l.passed}/${l.n} stage</span>` : '<span class="chip gray">🔒</span>'}</span></div>`).join('') || '<div class="empty">–</div>';
      el.innerHTML = `<div class="grid g3"><div class="card"><h3>Identitas</h3>${[[me.kind === 'umum' ? 'Nama pengguna' : me.kind === 'guru' ? 'Bagian' : 'Nomor stambuk', idLabel(me)], ['Asal', me.origin], ['Kelas', whoLabel(me)], ['Gelombang', (me.waves || []).map((w) => w.name).join(', ')], ['Peringkat', `#${num(me.rank_kelas)} dari ${num(me.kelas_size)}`], ['Waktu belajar', `${num(p.stats.minutes)} menit`], ['Pertama berlatih', p.stats.first_at ? fmtD(p.stats.first_at) : '–']].map(([k, v]) => `<div class="row between" style="padding:7px 0;border-bottom:1px solid var(--line2)"><small>${esc(k)}</small><b style="text-align:right">${esc(v || '–')}</b></div>`).join('')}</div>
        <div class="card"><h3>Istima' Arab</h3>${lvRow('ar', 'ar')}<h3 class="mt16">Listening Inggris</h3>${lvRow('en', 'en')}</div>
        <div class="card"><h3>Imla' Roqmi</h3>${lvRow('imla', 'ar')}<h3 class="mt16">Digital Dictation</h3>${lvRow('imla_en', 'en')}</div></div>
        <div class="card mt16"><div class="card-h"><h3>Perkembangan nilai</h3><small>${(p.trend || []).length} pengerjaan terakhir</small></div>${trendSVG(p.trend, { w: 1100, h: 230 })}</div>`;
    }
  };
  $$('[data-pt]').forEach((b) => { b.onclick = () => draw(b.dataset.pt); });
  draw(tabs.some((x) => x[0] === tab) ? tab : 'map');
}
route(/^\/profile\/(map|badges|certs|stats)$/, (t) => renderProfilePage(t));
function intlSummaryHTML(p) {
  const row = (t) => { const done = p.x.mx[t.k]; const target = Math.min(6, done + 1); return `<div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line2)"><span><b>${esc(t.name)}</b><br><small class="muted">${done ? `Tuntas ${esc(LV6[done].name)}` : 'Belum ada level tuntas'}</small></span><span style="text-align:right">${done ? cefrChip(LV_INTL[done].cefr) : '<span class="chip gray">Pra-A1</span>'}<br><small class="muted">berikutnya ${esc(LV_INTL[target].cefr)}</small></span></div>`; };
  const sim = (lang) => { const b = p.x.sim[lang]; return `<div class="row between" style="padding:8px 0"><span><b>Simulasi ${examName(lang)}</b><br><small class="muted">${b ? 'skor prediksi terbaik' : 'belum mengikuti simulasi'}</small></span><span>${b ? `<b style="font-size:20px">${num(b)}</b> ${cefrChip(cefrFromScore(b))}` : `<a class="btn ghost sm" href="#/prep/${lang}">Mulai</a>`}</span></div>`; };
  return TRACK_KEYS.map(row).join('') + sim('ar') + sim('en') + '<small class="muted">CEFR = Common European Framework of Reference. Kesetaraan level lab adalah target kurikulum; skor simulasi adalah prediksi, bukan skor resmi.</small>';
}

/* =====================================================================
   7. PERSIAPAN TOAFL & TOEFL
   ===================================================================== */
route(/^\/prep\/(ar|en)(?:\/(map|sim|bench|lib|guide|about))?$/, async (lang, tab = 'map') => {
  if (!needStudent()) return;
  tab = tab === 'guide' ? 'lib' : tab || 'map';
  shell('prep', spinner());
  const [, map] = await Promise.all([loadMe(), rpc('lab_course_map', { p_token: S.token, p_lang: lang, p_track: 'prep' })]);
  const E = examName(lang); const isAr = lang === 'ar'; const info = TEST_INFO[lang];
  const sims = map.sims || []; const best = sims.reduce((m, s) => Math.max(m, Number(s.extra?.total) || 0), 0);
  const bbest = Number(map.bench?.best) || 0; const est = bbest ? cefrFromScore(bbest) : best ? cefrFromScore(best) : null;
  shell('prep', `<section class="hero prephero">${WAVE}<div class="row between" style="position:relative;gap:20px">
      <div style="max-width:640px"><div class="row mb8"><span class="chip" style="background:rgba(255,255,255,.16);color:#fff">${isAr ? 'اِخْتِبَارُ اللُّغَةِ الْعَرَبِيَّةِ' : 'English proficiency'}</span></div>
        <h1 class="mb0">Persiapan ${E}</h1><div class="muted">${esc(info.full)}</div>
        <p class="mt8" style="color:rgba(255,255,255,.86);font-size:14px">${esc(info.lead)}</p></div>
      <div class="estbox"><small>${bbest ? 'Skor Ujian Patokan' : 'Perkiraan levelmu'}</small><b>${bbest ? num(bbest) : best ? num(best) : '–'}</b>${est ? cefrChip(est) : '<span class="chip" style="background:rgba(255,255,255,.18);color:#fff">Ikuti simulasi</span>'}<small>${bbest ? 'nilai patokan resmi lab' : `${sims.length} simulasi latihan`}</small></div></div></section>
    <div class="row between mt16"><div class="lang-tabs">${[['map', '🧭 Peta latihan'], ['sim', '⏱️ Simulasi latihan'], ['bench', `🎓 Ujian patokan${map.bench?.open && !map.bench?.done ? ' 🟢' : ''}`], ['lib', '📚 Pustaka materi'], ['about', 'ℹ️ Tentang tes']].map(([k, n]) => `<button data-pp="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="lang-tabs"><button data-pl="ar" class="${isAr ? 'on' : ''}">TOAFL · Arab</button><button data-pl="en" class="${!isAr ? 'on' : ''}">TOEFL · Inggris</button></div></div>
    <div id="ppb" class="mt16"></div>`);
  $$('[data-pl]').forEach((b) => { b.onclick = () => go(`/prep/${b.dataset.pl}/${tab}`); });
  const levels = (map.levels || []).filter((L) => BANDS[L.level]);
  const draw = (t) => {
    tab = t; $$('[data-pp]').forEach((b) => b.classList.toggle('on', b.dataset.pp === t)); history.replaceState(null, '', `#/prep/${lang}/${t}`);
    const el = $('#ppb');
    if (t === 'map') {
      el.innerHTML = `<a class="card lib-banner" href="#/prep/${lang}/lib"><span class="lib-head-ic">📚</span><div style="flex:1"><b>Pustaka materi ${E}</b><small class="muted">Belajar lengkap per kemampuan dulu: ${isAr ? 'istima\', nahwu, sharaf, qira\'ah, dan mufradat' : 'listening, structure, reading, dan kosakata'}, dari dasar sampai mahir.</small></div><span class="btn sm">Buka pustaka →</span></a><div class="col mt16" style="gap:16px">${levels.map((L) => { const B = BANDS[L.level]; const sim = L.sim || {};
        return `<div class="band b${L.level}"><div class="band-h"><div class="band-n">${L.level}</div><div style="flex:1"><h3 class="mb0">Jenjang ${B.name} <span class="ar-inline" style="color:var(--b600);font-weight:600">· ${B.ar}</span></h3><small class="muted">${esc((lang === 'ar' && B.d_ar) || B.d)}</small></div>${cefrChip(B.cefr, 'Target')}</div>
          <div class="band-b">${SEC_ORDER.map((sec) => { const u = (L.units || []).find((x) => x.section === sec); if (!u) return `<div class="pset empty-set"><span class="sic">${SECTION[sec].ic}</span><b>${esc(SECTION[sec][lang])}</b><small class="muted">Belum tersedia</small></div>`;
            const rd = lessonRead(u.id) || u.tries;
            return `<a class="pset ${u.passed ? 'done' : ''}" href="#/prep/lesson/${u.id}"><div class="row between"><span class="sic">${SECTION[sec].ic}</span>${u.tries ? starsHTML(u.stars) : '<span class="chip gray">Baru</span>'}</div><small class="muted">${esc(SECTION[sec].id)}</small><b class="${isAr ? 'ar-inline' : ''}">${esc(u.title)}</b><div class="pset-steps"><span class="${rd ? 'ok' : ''}">📘 Materi${rd ? ' ✓' : ''}</span><span class="${u.tries ? 'ok' : ''}">📝 Kuis ${u.qcount} soal${u.passed ? ' ✓' : ''}</span></div><div class="row between mt8"><small class="muted">${rd ? (u.tries ? 'Ulangi materi atau kuis' : 'Lanjut ke kuis') : 'Mulai dari materi'}</small>${u.best != null ? `<b>${num(u.best)}</b>` : ''}</div></a>`; }).join('')}
            <a class="pset sim ${sim.ready ? '' : 'disabled'}" href="${sim.ready ? `#/sim/${lang}/${L.level}` : 'javascript:void(0)'}"><div class="row between"><span class="sic">⏱️</span>${sim.best ? cefrChip(cefrFromScore(Number(sim.best))) : ''}</div><small class="muted">Simulasi berskor · soal baru</small><b>Simulasi ${E} ${esc(B.name)}</b><small class="muted">Targetnya sama dengan 3 set latihan jenjang ini, tetapi soalnya berbeda dan diacak setiap kali.</small><div class="row between mt8"><small class="muted">${Math.round((S.info?.sim_time_sec || 1800) / 60)} menit · 25 soal</small>${sim.best ? `<b>${num(sim.best)}</b>` : ''}</div></a></div></div>`; }).join('')}</div>`;
    } else if (t === 'sim') {
      const cuts = TEST_INFO[lang].cuts.map((c) => [c[0], c[1]]).reverse();
      el.innerHTML = `<div class="grid g2">${BAND_LIST.map((b) => `<div class="card simcard b${b}"><div class="row between"><h3 class="mb0">Simulasi ${esc(BANDS[b].name)}</h3>${cefrChip(BANDS[b].cefr, 'Target')}</div><p class="muted" style="font-size:14px">${esc((lang === 'ar' && BANDS[b].d_ar) || BANDS[b].d)} Soal diambil acak dari bank simulasi khusus (bukan dari set latihan): percakapan pendek, percakapan panjang atau ceramah, struktur, dan dua bacaan. Soal yang sudah pernah kamu dapat muncul paling akhir, jadi setiap simulasi berbeda. ${Math.round((S.info?.sim_time_sec || 1800) / 60)} menit.</p><div class="tc-note">🎓 Sertifikat simulasi: skor ≥ <b>${SIM_CERT_MIN[b]}</b>${(levels.find((L) => L.level === b)?.sim?.best || 0) >= SIM_CERT_MIN[b] ? ' · <b>sudah kamu raih ✓</b>' : ''}</div><a class="btn w100 mt8" href="#/sim/${lang}/${b}">Mulai simulasi →</a></div>`).join('')}</div>
        <div class="card mt16"><div class="card-h"><h3>Perkembangan skor simulasi</h3><small>garis putus = batas CEFR (ETS · TOEFL ITP)</small></div>${trendSVG(sims.map((s) => ({ score: Number(s.extra?.total) || 0 })), { cuts, max: 677, w: 1100, h: 230 })}</div>
        <div class="card mt16"><h3>Riwayat simulasi</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Waktu</th><th>Jenjang</th>${SEC_ORDER.map((s) => `<th class="num">${esc(SECTION[s].id)}</th>`).join('')}<th class="num">Skor</th><th>CEFR</th><th></th></tr></thead><tbody>${sims.slice().reverse().map((s) => `<tr><td>${fmtDT(s.at)}</td><td>${esc(BANDS[s.level]?.name || s.level)}</td>${SEC_ORDER.map((k) => { const x = s.extra?.sections?.[k]; return `<td class="num">${x ? `${x.scaled} <small class="muted">(${x.correct}/${x.total})</small>` : '–'}</td>`; }).join('')}<td class="num"><b>${num(s.extra?.total)}</b></td><td>${s.extra?.cefr ? cefrChip(s.extra.cefr) : ''}</td><td><a class="btn ghost sm" href="#/review/${s.id}">Pembahasan</a></td></tr>`).join('') || '<tr><td colspan="8" class="empty">Belum ada simulasi.</td></tr>'}</tbody></table></div>
        <small class="muted">Skor dihitung dari jumlah benar tiap bagian ke skala 31–68 (gaya TOEFL ITP/TOAFL), lalu total = rata-rata bagian × 10. Batas atas jenjang Dasar 500, Menengah 580, Lanjut 610 (B2), Mahir 677 (C1). Simulasi memakai bank soal tersendiri yang terpisah dari set latihan dan boleh diulang; untuk nilai patokan resmi lab, ikuti <a href="#/prep/${lang}/bench">Ujian patokan</a>. Semua sertifikat ada di <a href="#/profile/certs">Profil › Sertifikat</a>.</small></div>`;
    } else if (t === 'bench') {
      benchTab(el, lang, map.bench || {});
    } else if (t === 'lib') {
      pustakaTab(el, lang);
    } else if (t === 'guide') {
      const G = PREP_GUIDE[lang];
      el.innerHTML = `<div class="grid g3">${SEC_ORDER.map((s) => `<div class="card guide"><div class="row"><span class="sic big">${SECTION[s].ic}</span><div><h3 class="mb0">${esc(SECTION[s].id)}</h3><small class="${isAr ? 'ar-inline' : 'muted'}">${esc(SECTION[s][lang])}</small></div></div>
          <p class="mt8" style="font-size:14px">${esc(G[s].what)}</p><h4>Strategi</h4><ul class="steps">${G[s].tips.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><h4>Latihan rutin</h4><ul class="steps">${G[s].drill.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>
        <div class="card mt16"><h3>🗓️ Rencana belajar</h3><ol class="steps">${G.plan.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><p class="muted" style="font-size:14px">Hubungkan dengan jalur utama: ${isAr ? "Istima' Arab dan Imla' Roqmi" : 'Listening dan Digital Dictation'} melatih bagian menyimak; stage tarkib/kalimat serupa melatih struktur.</p></div>`;
    } else {
      el.innerHTML = `<div class="grid g2"><div class="card"><h3>Format ${E}</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Bagian</th><th class="num">Soal</th><th>Waktu</th><th>Skala</th></tr></thead><tbody>${info.sections.map((r) => `<tr><td>${esc(r[0])}</td><td class="num">${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td></tr>`).join('')}<tr><td><b>Total</b></td><td class="num"><b>${esc(info.total[0])}</b></td><td><b>${esc(info.total[1])}</b></td><td><b>${esc(info.total[2])}</b></td></tr></tbody></table></div>
          <ul class="steps mt16">${info.notes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
        <div class="card"><h3>Batas skor CEFR</h3><small class="muted">Skor minimum TOEFL ITP Level 1 tiap level CEFR (ETS).</small><div class="tbl-wrap mt8"><table class="tbl"><thead><tr><th>CEFR</th><th class="num">Total</th><th class="num">Listening</th><th class="num">Structure</th><th class="num">Reading</th><th>ACTFL ≈</th></tr></thead><tbody>${info.cuts.map((c) => `<tr><td>${cefrChip(c[0], '')}</td><td class="num"><b>${c[1]}</b></td><td class="num">${c[2]}</td><td class="num">${c[3]}</td><td class="num">${c[4]}</td><td><small>${esc(CEFR[c[0]].actfl)}</small></td></tr>`).join('')}</tbody></table></div>
          <h4 class="mt16">Level lab ↔ standar internasional</h4><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Level lab</th><th>CEFR</th><th>${E} (prediksi)</th>${!isAr ? '<th>TOEFL Junior</th>' : ''}</tr></thead><tbody>${LEVELS.map((l) => `<tr><td>${lvChip(lang, l)}</td><td>${cefrChip(LV_INTL[l].cefr, '')}</td><td>${esc(isAr ? LV_INTL[l].toafl : LV_INTL[l].itp)}</td>${!isAr ? `<td><small>${esc(LV_INTL[l].junior)}</small></td>` : ''}</tr>`).join('')}</tbody></table></div></div></div>
        <div class="card mt16"><h3>Apa artinya tiap level CEFR?</h3><div class="grid g3">${Object.entries(CEFR).map(([k, v]) => `<div class="cefrbox ${cefrClass(k)}"><b>${k}</b> <small>${esc(v.label)}</small><p>${esc(v.can)}</p><small class="muted">ACTFL ≈ ${esc(v.actfl)}</small></div>`).join('')}</div>
          <small class="muted">Sumber: ETS (TOEFL ITP test content & CEFR mapping study; TOEFL Junior scoring; TOEFL iBT score scale 2026), Council of Europe (CEFR), ACTFL Proficiency Guidelines, Pusat Pengembangan Bahasa UIN Syarif Hidayatullah Jakarta, dan kajian TOAFL di jurnal PTKIN.</small></div>`;
    }
  };
  $$('[data-pp]').forEach((b) => { b.onclick = () => draw(b.dataset.pp); });
  draw(['map', 'sim', 'bench', 'lib', 'about'].includes(tab) ? tab : 'map');
});
route(/^\/sim\/(ar|en)\/([1-4])$/, (lang, lv) => practice({ p_kind: 'sim', p_lang: lang, p_level: Number(lv) }));

// kartu hasil simulasi (dipakai halaman hasil & pembahasan)
function simResultHTML(x, lang) {
  if (!x) return '';
  const C = 2 * Math.PI * 58; const pct = Math.max(0, Math.min(1, (Number(x.total) - 310) / (677 - 310)));
  return `<div class="card mt16 simres"><div class="row" style="gap:26px;align-items:center">
    <div class="ring sring"><svg width="140" height="140"><circle cx="70" cy="70" r="58" stroke="var(--b100)" stroke-width="12" fill="none"/><circle cx="70" cy="70" r="58" stroke="url(#srg)" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}" transform="rotate(-90 70 70)"/><defs><linearGradient id="srg"><stop offset="0" stop-color="#5B93F5"/><stop offset="1" stop-color="#1546A8"/></linearGradient></defs></svg><div class="v"><div><b>${num(x.total)}</b><small>skor ${examName(lang)}</small></div></div></div>
    <div style="flex:1;min-width:240px"><div class="row mb8">${cefrChip(x.cefr)}<span class="chip gray">Jenjang ${esc(BANDS[x.band]?.name || '')}</span><span class="chip gray">skala 310–${BANDS[x.band]?.max || 677}</span></div>
      <h3 class="mb0">${esc(CEFR[x.cefr]?.label || '')}</h3><p class="muted" style="font-size:14px">${esc(CEFR[x.cefr]?.can || '')}</p>
      ${SEC_ORDER.map((s) => { const v = x.sections?.[s]; return v ? `<div class="skillbar"><span>${SECTION[s].ic} ${esc(SECTION[s].id)}</span><div class="bar"><i style="width:${Math.round(((v.scaled - 31) * 100) / 37)}%"></i></div><b>${v.scaled}</b></div>` : ''; }).join('')}</div></div>
    ${SIM_CERT_MIN[x.band] ? (Number(x.total) >= SIM_CERT_MIN[x.band] ? `<div class="tc-note ok">🎓 Skormu mencapai batas sertifikat simulasi jenjang ${esc(BANDS[x.band]?.name || '')} (≥ ${SIM_CERT_MIN[x.band]}). <a href="#/profile/certs">Lihat & cetak sertifikat →</a></div>` : `<div class="tc-note">🎓 Sertifikat simulasi jenjang ${esc(BANDS[x.band]?.name || '')} terbit bila skor terbaikmu mencapai <b>${SIM_CERT_MIN[x.band]}</b>. Kurang ${SIM_CERT_MIN[x.band] - Number(x.total)} poin lagi.</div>`) : ''}</div>`;
}

/* =====================================================================
   8. SERTIFIKAT
   ===================================================================== */
const trackFull = (track, lang) => (track === 'imla' ? (lang === 'en' ? 'Digital Dictation · Bahasa Inggris' : "Imla' Roqmi · Bahasa Arab") : lang === 'en' ? 'Listening · Bahasa Inggris' : "Istima' · Bahasa Arab");
const trackKey = (track, lang) => (track === 'imla' ? (lang === 'en' ? 'me' : 'ma') : lang === 'en' ? 'ie' : 'ia');
const fmtLong = (d) => (d ? new Date(d).toLocaleDateString('id-ID', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' }) : '');
const verifyUrl = (code) => `${location.origin}${location.pathname}#/verify/${encodeURIComponent(code)}`;
const CORNER = '<svg viewBox="0 0 120 120" class="corner"><path d="M4 4h70M4 4v70" stroke="currentColor" stroke-width="3" fill="none"/><path d="M14 14h44M14 14v44" stroke="currentColor" stroke-width="1.5" fill="none"/><g fill="none" stroke="currentColor" stroke-width="1.3"><path d="M30 30l12 0 0 12-12 0z" transform="rotate(45 36 36)"/><circle cx="36" cy="36" r="13"/><path d="M36 18v-8M36 54v8M18 36h-8M54 36h8"/></g></svg>';
function certAdvice(c) {
  const k = trackKey(c.track, c.lang); const next = c.level < 6 ? c.level + 1 : null;
  const weak = (c.skills || []).filter((s) => Number(s.total) >= 3).sort((a, b) => a.pct - b.pct).slice(0, 2);
  const tip = { gist: 'menangkap gagasan utama (dengar pertama tanpa mencatat, lalu sebutkan topiknya)', detail: 'menangkap detail (dengar ulang 0,75× sambil mencatat kata kunci)', number: 'angka, jam, dan tanggal', vocab: 'kosakata (pelajari mufradat sebelum menyimak)', inference: 'makna tersirat (tanyakan: apa maksud pembicara?)', tarkib: 'menyusun tarkib', muhakah: 'membuat kalimat serupa', tabir: 'menjawab dengan kalimat lengkap', imla: 'ejaan saat dikte (hamzah, ta marbuthah, alif maqshurah)', grammar: 'struktur kalimat', error: 'menemukan kesalahan struktur', reading: 'pemahaman bacaan' };
  const out = [];
  if (next) out.push(`Lanjutkan ke <b>${esc(LV6[next].name)}</b> (target CEFR ${esc(LV_INTL[next].cefr)}).`); else out.push('Semua level di jalur ini sudah tuntas. Pertahankan dengan latihan ulang berbintang tiga dan simulasi TOAFL/TOEFL.');
  if (c.track === 'istima' && !(c.exam && c.exam.passed)) out.push(`Ikuti <b>Ujian Level ${esc(LV6[c.level].name)}</b> untuk mengukuhkan capaian ini.`);
  weak.forEach((w) => out.push(`Perkuat ${esc(tip[w.skill] || w.skill)} — saat ini ${num(w.pct)}%.`));
  const other = TRACK_KEYS.find((t) => t.lang === c.lang && t.k !== k);
  if (other) out.push(`Seimbangkan dengan jalur <b>${esc(other.name)}</b> untuk lencana lintas bidang.`);
  out.push(c.lang === 'ar' ? `Siapkan <b>TOAFL</b>: mulai simulasi jenjang ${c.level >= 6 ? 'Lanjut/Mahir' : c.level >= 5 ? 'Menengah/Lanjut' : 'Dasar'}.` : `Siapkan <b>TOEFL</b>: mulai simulasi jenjang ${c.level >= 6 ? 'Lanjut/Mahir' : c.level >= 5 ? 'Menengah/Lanjut' : 'Dasar'}.`);
  return out;
}
function certFrontHTML(c) {
  const s = c.student; const st = c.settings || {}; const it = LV_INTL[c.level]; const lvTot = (c.levels || [])[c.level - 1] || {};
  const sig = (n, t) => `<div class="sig"><div class="sline"></div><b>${esc(n || '…………………………')}</b><small>${esc(t || '')}</small></div>`;
  return `<section class="cert-page front"><div class="cframe"><span class="cc tl">${CORNER}</span><span class="cc tr">${CORNER}</span><span class="cc bl">${CORNER}</span><span class="cc br">${CORNER}</span>
    <div class="cpat"></div>
    <div class="chead">${LOGO.replaceAll("lgM", "lgCert")}<div><b>${esc(st.app_name || 'Language Laboratory')}</b><small>Lab. Bahasa · <span class="ar-inline">مختبر اللغةِ</span> · ${esc(st.institution || '')}</small></div><span class="cno">No. ${esc(c.code)}</span></div>
    <div class="ctitle">Sertifikat Pencapaian</div><div class="ctitle-ar">شَهَادَةُ إِنْجَازٍ</div>
    <p class="cgive">diberikan kepada</p><div class="cname">${esc(s.full_name)}</div>
    <p class="cmeta">${esc(s.kind === 'santri' ? `Kelas ${s.rombel || s.kelas || ''}${s.stambuk ? ' · Stambuk ' + s.stambuk : ''}` : s.kind === 'guru' ? 'Guru' : 'Peserta umum')}${s.origin ? ' · ' + esc(s.origin) : ''}</p>
    <p class="cfor">atas keberhasilannya menuntaskan seluruh stage</p>
    <div class="clevel">Level ${esc(LV6[c.level].name)} <span class="ar-inline">· ${LV6[c.level].ar}</span></div>
    <p class="ctrack">jalur <b>${esc(trackFull(c.track, c.lang))}</b> · ${num(lvTot.passed)} stage lulus · ★ ${num(lvTot.stars)}/${num((lvTot.n || 0) * 3)} · rata-rata ${num(c.level_stats?.avg, 1)}</p>
    <div class="cintl"><span>Setara <b>CEFR ${esc(it.cefr)}</b></span><span>ACTFL ≈ ${esc(CEFR[it.base].actfl)}</span><span>${c.lang === 'en' ? 'TOEFL ITP' : 'TOAFL'} (prediksi) ${esc(c.lang === 'en' ? it.itp : it.toafl)}</span></div>
    <div class="cfoot">${sig(st.signer2_name, st.signer2_title)}
      <div class="cseal"><svg viewBox="0 0 120 120"><defs><linearGradient id="seal${c.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5B93F5"/><stop offset="1" stop-color="#0B2A5B"/></linearGradient></defs>${Array.from({ length: 24 }, (_, i) => `<path d="M60 4 64 14 56 14z" fill="#1D5BD6" transform="rotate(${i * 15} 60 60)"/>`).join('')}<circle cx="60" cy="60" r="44" fill="url(#seal${c.id})"/><circle cx="60" cy="60" r="38" fill="none" stroke="#fff" stroke-opacity=".6" stroke-dasharray="2 3"/><text x="60" y="56" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">LEVEL</text><text x="60" y="80" text-anchor="middle" fill="#fff" font-size="26" font-weight="800">${c.level}</text></svg></div>
      <div class="cdate"><small>${esc(st.place ? st.place + ', ' : '')}${esc(fmtLong(c.achieved_at))}</small>${sig(st.signer1_name, st.signer1_title)}</div></div>
    <div class="cverify">Verifikasi keaslian: ${esc(verifyUrl(c.code))}</div></div></section>`;
}
function certBackHTML(c) {
  const s = c.student; const k = trackKey(c.track, c.lang); const t = TRACK_KEYS.find((x) => x.k === k); const earned = (c.badges || []).map(badgeOf);
  const show = earned.filter((b) => b.cat === k || b.cat === 'cross' || b.r === 'l' || b.r === 'e').slice(-10);
  return `<section class="cert-page back"><div class="cframe thin"><div class="bhead"><div><small>RAPOR PERKEMBANGAN · <span class="ar-inline">تَقْرِيرُ التَّقَدُّمِ</span></small><h2 class="mb0">${esc(s.full_name)}</h2><small class="muted">${esc(trackFull(c.track, c.lang))} · capaian ${esc(fmtLong(c.achieved_at))} · No. ${esc(c.code)}</small></div>${medalSVG(badgeOf(`lv_${k}_${c.level}`), true, 64)}</div>
    <div class="bpath">${(c.levels || []).map((L) => `<div class="bstep ${L.complete ? 'd' : L.open ? 'o' : ''} ${L.level === c.level ? 'cur' : ''}"><span class="bn">${L.complete ? '✓' : L.level}</span><b>${esc(LV6[L.level].name)}</b><small>${L.passed}/${L.n} stage · ★${L.stars}</small><small class="bcefr">CEFR ${esc(LV_INTL[L.level].cefr)}</small></div>`).join('')}</div>
    <div class="bgrid"><div><h4>Ringkasan</h4><div class="bkpi"><div><b>${num(c.stats?.units_passed)}</b><small>stage lulus</small></div><div><b>${num(c.stats?.attempts)}</b><small>latihan</small></div><div><b>${num(c.stats?.avg, 1)}</b><small>rata-rata</small></div><div><b>${num(c.stats?.best)}</b><small>tertinggi</small></div><div><b>${num(c.stats?.minutes)}</b><small>menit belajar</small></div><div><b>${num(s.xp)}</b><small>total XP</small></div></div>
        <h4 class="mt8">Perkembangan nilai</h4>${trendSVG(c.trend, { w: 460, h: 120 })}</div>
      <div><h4>Kemampuan per kategori</h4>${(c.skills || []).slice().sort((a, b) => b.pct - a.pct).map((x) => `<div class="skillbar"><span>${esc(SKILL[x.skill] || x.skill)}</span><div class="bar"><i style="width:${x.pct}%"></i></div><b>${num(x.pct)}%</b></div>`).join('') || '<small class="muted">–</small>'}
        <h4 class="mt8">Lencana pilihan</h4><div class="bmedals">${show.map((b) => `<span title="${esc(b.name)}">${medalSVG(b, true, 40)}</span>`).join('') || '<small class="muted">–</small>'}</div></div></div>
    <div class="bnext"><h4>🧭 Arah selanjutnya</h4><ol>${certAdvice(c).map((x) => `<li>${x}</li>`).join('')}</ol></div>
    <div class="bsmall">Gelar di jalur ini: <b>${esc(t.ranks[c.level - 1][0])}</b>${t.ranks[c.level - 1][1] ? ` · <span class="ar-inline">${esc(t.ranks[c.level - 1][1])}</span>` : ''} · Rapor dibuat otomatis oleh ${esc(c.settings?.app_name || 'Language Laboratory')}.</div></div></section>`;
}
function certListHTML(certs) {
  if (!certs.length) return '<div class="card empty">Belum ada sertifikat. Tuntaskan semua stage dalam satu level untuk mendapatkan sertifikat pertamamu! 🎓</div>';
  const ord = ['ia', 'ie', 'ma', 'me'];
  certs.sort((a, b) => ord.indexOf(trackKey(a.track, a.lang)) - ord.indexOf(trackKey(b.track, b.lang)) || a.level - b.level);
  const groups = ord.map((k) => [k, certs.map((c, i) => [c, i]).filter(([c]) => trackKey(c.track, c.lang) === k)]).filter(([, g]) => g.length);
  return groups.map(([k, g]) => { const t = TRACK_KEYS.find((x) => x.k === k); return `<div class="row between mt16 mb8"><h3 class="mb0">${t.ic} ${esc(t.name)}</h3><small class="muted">${g.length} dari 6 level</small></div><div class="grid g3">${g.map(([c, i]) => `<div class="certcard"><div class="cc-top">${medalSVG(badgeOf(`lv_${trackKey(c.track, c.lang)}_${c.level}`), true, 54)}<div><small class="muted">${esc(trackFull(c.track, c.lang))}</small><b>${esc(LV6[c.level].name)}</b><span class="ar-inline">${LV6[c.level].ar}</span></div></div><div class="row between mt8">${cefrChip(LV_INTL[c.level].cefr)}<small class="muted">${esc(fmtD(c.achieved_at))}</small></div><button class="btn w100 mt8" data-cert="${i}">🎓 Lihat & cetak</button></div>`).join('')}</div>`; }).join('');
}
function bindCertList(root, certs) { $$('[data-cert]', root).forEach((b) => { b.onclick = () => printCerts([certs[Number(b.dataset.cert)]]); }); }
// lembar cetak: setiap sertifikat dua halaman (depan & belakang); untuk cetak bolak-balik pilih "Print on both sides"
function printCerts(list, title = 'Sertifikat') {
  const old = $('#certPrint'); if (old) old.remove();
  const box = document.createElement('div'); box.id = 'certPrint'; box.dir = 'ltr'; box.setAttribute('data-noi18n', ''); box.lang = 'id';
  box.innerHTML = `<div class="cp-bar no-print"><b>${esc(title)}</b><small>${list.length} sertifikat · ${list.length * 2} halaman A4 lanskap · cetak bolak-balik (flip on short edge)</small><span class="spacer"></span><label class="check"><input type="checkbox" id="cpBack" checked> Sertakan halaman belakang</label><button class="btn" id="cpPrint">🖨️ Cetak / simpan PDF</button><button class="btn ghost" id="cpClose">Tutup</button></div>
    <div class="cp-pages">${list.map((c) => (c.type === 'test' ? testCertFrontHTML(c) + testCertBackHTML(c) : certFrontHTML(c) + certBackHTML(c))).join('')}</div>`;
  document.body.appendChild(box); document.body.classList.add('cert-mode');
  const close = () => { box.remove(); document.body.classList.remove('cert-mode'); };
  $('#cpClose', box).onclick = close;
  $('#cpPrint', box).onclick = () => (typeof printCert === 'function' ? printCert() : window.print());
  $('#cpBack', box).onchange = (e) => box.classList.toggle('noback', !e.target.checked);
  window.addEventListener('hashchange', close, { once: true });
}
route(/^\/verify\/(.+)$/, async (code) => {
  app.innerHTML = `<div class="verify-wrap"><div class="card verify">${brandHTML('#/login')}<div id="vres" class="mt16">${spinner()}</div></div></div>`;
  try {
    const r = await rpc('lab_verify_cert', { p_code: code });
    const rows = !r.valid ? [] : r.type === 'test'
      ? [['Nomor', r.code], ['Nama', r.full_name], ['Kelas', r.kind === 'santri' ? (r.rombel || r.kelas || '–') : r.kind === 'guru' ? 'Guru' : 'Peserta umum'], ['Tes', `${examName(r.lang)} · ${r.test_kind === 'bench' ? 'Ujian Patokan' : `Simulasi Jenjang ${BANDS[r.band]?.name || r.band}`}`], ['Skor', `${r.total} · CEFR ${r.cefr || ''}`], ['Tanggal tes', fmtLong(r.achieved_at)], ['Berlaku sampai', fmtLong(r.valid_until)]]
      : [['Nomor', r.code], ['Nama', r.full_name], ['Kelas', r.kind === 'santri' ? (r.rombel || r.kelas || '–') : r.kind === 'guru' ? 'Guru' : 'Peserta umum'], ['Capaian', `${LV6[r.level].name} · ${trackFull(r.track, r.lang)}`], ['Setara', `CEFR ${LV_INTL[r.level].cefr}`], ['Tanggal', fmtLong(r.achieved_at)]];
    $('#vres').innerHTML = r.valid ? `<div class="vok">✓</div><h2>Sertifikat asli</h2><p class="muted">Data berikut tercatat di ${esc(r.institution || 'Language Laboratory')}.</p>
      <div class="col mt8">${rows.map(([k, v]) => `<div class="row between" style="border-bottom:1px solid var(--line2);padding:8px 0"><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('')}</div>`
      : `<div class="vbad">✕</div><h2>Sertifikat tidak ditemukan</h2><p class="muted">Periksa kembali nomor sertifikat: <b>${esc(code)}</b>.</p>`;
  } catch (e) { $('#vres').innerHTML = `<p class="muted">${esc(errMsg(e))}</p>`; }
});

/* =====================================================================
   9. KEYBOARD ARAB: TIP HURUF SULIT & KUNCI KEYBOARD LAYAR
   ===================================================================== */
const AR_TIPS = [
  ['ء', 'Hamzah sendiri', ['KeyX'], 'Di akhir kata setelah alif: سَمَاء'], ['أ', 'Alif hamzah atas', ['Shift', 'KeyH']], ['إ', 'Alif hamzah bawah', ['Shift', 'KeyY'], 'Hamzah berharakat kasrah: إِسْلَام'], ['آ', 'Alif mad', ['Shift', 'KeyN']],
  ['ؤ', 'Hamzah di atas wawu', ['KeyC']], ['ئ', 'Hamzah di atas ya', ['KeyZ']], ['ّ', 'Tasydid / syaddah', ['Shift', 'Backquote'], 'Ketik hurufnya dulu, lalu Shift + `'],
  ['ْ', 'Sukun', ['Shift', 'KeyX']], ['َ', 'Fathah', ['Shift', 'KeyQ']], ['ِ', 'Kasrah', ['Shift', 'KeyA']], ['ُ', 'Dhammah', ['Shift', 'KeyE']],
  ['ً', 'Tanwin fathah', ['Shift', 'KeyW'], 'كِتَابًا: ketik ب, Shift+W, lalu ا'], ['ٍ', 'Tanwin kasrah', ['Shift', 'KeyS']], ['ٌ', 'Tanwin dhammah', ['Shift', 'KeyR']],
  ['د', 'Dal', ['BracketRight'], 'Tombol ] di kanan huruf P'], ['ذ', 'Dzal', ['Backquote'], 'Tombol ` di kiri angka 1'], ['ج', 'Jim', ['BracketLeft'], 'Tombol [ di kanan P'],
  ['ة', 'Ta marbuthah', ['KeyM']], ['ى', 'Alif maqshurah', ['KeyN']], ['ط', 'Tha', ['Quote']], ['ظ', 'Zha', ['Slash']], ['ك', 'Kaf', ['Semicolon']], ['ز', 'Zai', ['Period']], ['و', 'Wawu', ['Comma']], ['ر', 'Ra', ['KeyV']],
  ['لا', 'Lam alif', ['KeyB']], ['لأ', 'Lam alif hamzah', ['Shift', 'KeyG']], ['لإ', 'Lam alif hamzah bawah', ['Shift', 'KeyT']], ['،', 'Koma Arab', ['Shift', 'KeyK']], ['؟', 'Tanda tanya Arab', ['Shift', 'Slash']], ['ـ', 'Tatwil (pemanjang)', ['Shift', 'KeyJ']]
];
const AR_RULES = ['Hamzah di awal kata selalu di atas/bawah alif: أَ أُ di atas, إِ di bawah.', 'Hamzah di tengah mengikuti harakat terkuat (kasrah → ئ, dhammah → ؤ, fathah → أ): سُئِلَ، يُؤْمِنُ، سَأَلَ.', 'Ta marbuthah (ة) dibaca "ah" saat berhenti; ha (ه) tetap "h".', 'Alif maqshurah (ى) tanpa titik di akhir kata: عَلَى، مُوسَى; ya (ي) bertitik.', 'Tanwin fathah ditulis dengan alif: كِتَابًا (kecuali setelah ة: مَدْرَسَةً).'];
const keyLabel = (c) => (c === 'Shift' ? 'Shift' : KB_LAT[c] || c.replace('Key', ''));
const oskLocked = () => S.info && S.info.osk_click === false;
function arTipsHTML() {
  const open = localStorage.getItem('lab_artips') !== '0';
  return `<details class="artips no-print" ${open ? 'open' : ''} data-artips><summary>💡 <b>Huruf & harakat yang sering dicari</b> <small class="muted">arahkan kursor ke tip untuk melihat letak tombolnya</small></summary>
    <div class="row mt8"><input class="inp sm" data-tipq placeholder="Cari: hamzah, tasydid, dal, tanwin…" style="max-width:280px"><small class="muted" data-tiprule>📌 ${esc(AR_RULES[Math.floor(Date.now() / 86400e3) % AR_RULES.length])}</small></div>
    <div class="tips">${AR_TIPS.map(([ch, nm, ks, note], i) => `<button type="button" class="tip" data-tip="${i}" title="${esc(note || nm)}" tabindex="-1"><span class="tch">${ch === 'ّ' || ch === 'ْ' || ch === 'َ' || ch === 'ِ' || ch === 'ُ' || ch === 'ً' || ch === 'ٍ' || ch === 'ٌ' ? 'ـ' + ch : ch}</span><span class="tnm">${esc(nm)}</span><span class="tks">${ks.map((k) => `<kbd>${esc(keyLabel(k))}</kbd>`).join('+')}</span></button>`).join('')}</div></details>`;
}
function bindArTips(root) {
  const box = $('[data-artips]', root); if (!box) return;
  box.addEventListener('toggle', () => localStorage.setItem('lab_artips', box.open ? '1' : '0'));
  const kbds = () => $$('.kbd', root);
  const clear = () => { $$('.kbd .k.tip-hl', root).forEach((k) => k.classList.remove('tip-hl')); kbds().forEach((k) => k.classList.remove('tipshift')); };
  $$('[data-tip]', box).forEach((b) => {
    const [, , ks] = AR_TIPS[Number(b.dataset.tip)];
    const on = () => { clear(); ks.forEach((c) => { if (c === 'Shift') kbds().forEach((k) => { k.classList.add('tipshift'); const sh = $('[data-kfn="shift"]', k); if (sh) sh.classList.add('tip-hl'); }); else $$(`.kbd [data-code="${c}"]`, root).forEach((k) => k.classList.add('tip-hl')); }); };
    b.addEventListener('mouseenter', on); b.addEventListener('focus', on); b.addEventListener('click', on);
    b.addEventListener('mouseleave', clear); b.addEventListener('blur', clear);
  });
  const q = $('[data-tipq]', box);
  if (q) q.oninput = () => { const v = q.value.trim().toLowerCase(); $$('[data-tip]', box).forEach((b) => { const [ch, nm, , note] = AR_TIPS[Number(b.dataset.tip)]; b.classList.toggle('hidden', !!v && !(`${nm} ${note || ''} ${ch}`.toLowerCase().includes(v))); }); };
}
