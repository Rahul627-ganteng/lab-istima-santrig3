-- Mukhtabar Istima' v2 — bagian 1: skema, normalisasi teks, penilaian soal ketik, status buka-kunci
-- 6 level (Mubtadi' 1–2, Mutawassith 1–2, Mutaqaddim 1–2) × 5 stage; jalur Istima' dan Imla' Roqmi terpisah.

create extension if not exists fuzzystrmatch with schema extensions;

-- ---------- skema ----------
alter table public.lab_units drop constraint if exists lab_units_level_check;
alter table public.lab_units add constraint lab_units_level_check check (level between 1 and 6);
alter table public.lab_units add column if not exists track text not null default 'istima';
alter table public.lab_units drop constraint if exists lab_units_track_check;
alter table public.lab_units add constraint lab_units_track_check check (track in ('istima', 'imla'));
alter table public.lab_units add column if not exists transcript text;
alter table public.lab_units add column if not exists guide text;
alter table public.lab_units drop constraint if exists lab_units_lang_level_seq_key;
drop index if exists public.lab_units_lang_level_seq_key;
create unique index if not exists lab_units_slot_key on public.lab_units(track, lang, level, seq);

alter table public.lab_questions drop constraint if exists lab_questions_skill_check;
alter table public.lab_questions add constraint lab_questions_skill_check
  check (skill in ('gist', 'detail', 'vocab', 'inference', 'number', 'tarkib', 'muhakah', 'tabir', 'imla'));
alter table public.lab_questions add column if not exists qtype text not null default 'mcq';
alter table public.lab_questions drop constraint if exists lab_questions_qtype_check;
alter table public.lab_questions add constraint lab_questions_qtype_check check (qtype in ('mcq', 'short', 'tarkib', 'jumlah', 'essay', 'imla'));
alter table public.lab_questions add column if not exists objective text;
alter table public.lab_questions add column if not exists hint text;
alter table public.lab_questions add column if not exists model_answer text;
alter table public.lab_questions add column if not exists accept jsonb;
alter table public.lab_questions add column if not exists points numeric(4,1) not null default 1;
alter table public.lab_questions add column if not exists audio_path text;
alter table public.lab_questions alter column options set default '[]'::jsonb;
alter table public.lab_questions alter column correct drop not null;

alter table public.lab_attempts add column if not exists track text not null default 'istima';
alter table public.lab_attempts add column if not exists points numeric(7,1);
alter table public.lab_attempts add column if not exists max_points numeric(7,1);
alter table public.lab_attempts add column if not exists checked jsonb not null default '{}'::jsonb;
alter table public.lab_attempts add column if not exists needs_review boolean not null default false;
alter table public.lab_attempts add column if not exists reviewed_by text;
alter table public.lab_attempts add column if not exists reviewed_at timestamptz;
create index if not exists lab_attempts_review_idx on public.lab_attempts(needs_review) where needs_review;

-- unlocked_ar/en sekarang = "buka penuh level 1..N" yang diatur admin (0 = ikuti aturan stage)
alter table public.lab_students drop constraint if exists lab_students_unlocked_ar_check;
alter table public.lab_students drop constraint if exists lab_students_unlocked_en_check;
alter table public.lab_students alter column unlocked_ar set default 0;
alter table public.lab_students alter column unlocked_en set default 0;
update public.lab_students set unlocked_ar = 0, unlocked_en = 0;
alter table public.lab_students add constraint lab_students_unlocked_ar_check check (unlocked_ar between 0 and 6);
alter table public.lab_students add constraint lab_students_unlocked_en_check check (unlocked_en between 0 and 6);
alter table public.lab_students drop constraint if exists lab_students_kind_check;
alter table public.lab_students add constraint lab_students_kind_check check (kind in ('santri', 'guru', 'umum', 'admin'));

insert into public.lab_settings(key, value) values
  ('translate_quota', '4'), ('imla_plays', '3'), ('imla_rate', '0.85'),
  ('exam_questions', '{"1":12,"2":15,"3":18,"4":20,"5":22,"6":25}')
on conflict (key) do update set value = excluded.value, updated_at = now();

-- ---------- normalisasi & kemiripan teks ----------
create or replace function public.lab_txt_norm(p_t text, p_lang text default 'ar', p_strict boolean default false)
returns text language plpgsql immutable set search_path = public as $$
declare s text := coalesce(p_t, '');
begin
  s := replace(s, '|', ' ');
  if p_lang = 'en' then
    s := lower(translate(s, '’‘', ''''''));
    s := regexp_replace(s, '[^a-z0-9'' ]+', ' ', 'g');
  else
    s := regexp_replace(s, '[ً-ٰٟـۖ-ۭ]', '', 'g');
    s := translate(s, 'ٱیک٠١٢٣٤٥٦٧٨٩', 'ايك0123456789');
    if not p_strict then
      s := translate(s, 'أإآ', 'ااا');
      s := translate(s, 'ىة', 'يه');
    end if;
    s := regexp_replace(s, '[^ء-ي0-9a-zA-Z ]+', ' ', 'g');
  end if;
  return btrim(regexp_replace(s, '\s+', ' ', 'g'));
end $$;

create or replace function public.lab_wc(p_t text) returns int language sql immutable set search_path = public as $$
  select case when coalesce(btrim(p_t), '') = '' then 0 else array_length(regexp_split_to_array(btrim(p_t), '\s+'), 1) end
$$;

create or replace function public.lab_sim_words(a text, b text) returns numeric language plpgsql immutable set search_path = public as $$
declare x text[] := regexp_split_to_array(coalesce(a, ''), '\s+'); y text[] := regexp_split_to_array(coalesce(b, ''), '\s+');
  n int := coalesce(array_length(x, 1), 0); m int := coalesce(array_length(y, 1), 0); prev int[]; cur int[]; i int; j int; c int;
begin
  if greatest(n, m) = 0 then return 1; end if;
  prev := array(select generate_series(0, m));
  for i in 1..n loop
    cur := array[i];
    for j in 1..m loop
      c := case when x[i] = y[j] then 0 else 1 end;
      cur := cur || least(prev[j + 1] + 1, cur[j] + 1, prev[j] + c);
    end loop;
    prev := cur;
  end loop;
  return round(1 - prev[m + 1]::numeric / greatest(n, m), 4);
end $$;

create or replace function public.lab_sim(a text, b text) returns numeric language plpgsql immutable set search_path = public as $$
declare la int := length(coalesce(a, '')); lb int := length(coalesce(b, '')); m int := greatest(la, lb);
begin
  if m = 0 then return 1; end if;
  if la <= 255 and lb <= 255 then return round(1 - extensions.levenshtein(coalesce(a, ''), coalesce(b, ''))::numeric / m, 4); end if;
  return public.lab_sim_words(a, b);
end $$;

-- ---------- penilaian satu soal ----------
-- hasil: {pts, max, ok, fb, sim?}. Soal pilihan ganda dinilai pasti; soal ketik dinilai otomatis (esai bisa dikoreksi ustadz).
create or replace function public.lab_grade(q public.lab_questions, p_ans jsonb, p_lang text)
returns jsonb language plpgsql stable set search_path = public as $$
declare
  mx numeric := coalesce(q.points, 1); acc jsonb := coalesce(q.accept, 'null'::jsonb); t text; n text; x text; alt text;
  best numeric := 0; frac numeric := 0; ok boolean := false; fb text; tgt text; wc int; minw int; minh int; hits int := 0; tot int := 0;
  g jsonb; found boolean; miss text[] := '{}'::text[]; lg text := case when p_lang = 'en' then 'en' else 'ar' end;
begin
  if q.qtype = 'mcq' then
    ok := p_ans is not null and jsonb_typeof(p_ans) in ('number', 'string') and (p_ans #>> '{}') ~ '^\d+$' and (p_ans #>> '{}')::int = q.correct;
    return jsonb_build_object('pts', case when ok then mx else 0 end, 'max', mx, 'ok', ok);
  end if;
  t := left(case when p_ans is null or jsonb_typeof(p_ans) = 'null' then '' else p_ans #>> '{}' end, 3000);

  if q.qtype = 'imla' then
    n := public.lab_txt_norm(t, 'ar', true); tgt := public.lab_txt_norm(q.model_answer, 'ar', true);
    if n = '' then return jsonb_build_object('pts', 0, 'max', mx, 'ok', false, 'sim', 0, 'fb', 'Belum ada tulisan.'); end if;
    best := case when n = tgt then 1 else public.lab_sim(n, tgt) end;
    if jsonb_typeof(acc) = 'array' then
      for x in select jsonb_array_elements_text(acc) loop best := greatest(best, public.lab_sim(n, public.lab_txt_norm(x, 'ar', true))); end loop;
    end if;
    ok := best >= 0.999;
    frac := case when ok then 1 when best < 0.3 then 0 else round(best, 2) end;
    fb := case when ok then 'Sempurna! Semua huruf tepat.'
               when best >= 0.9 then 'Hampir sempurna. Periksa huruf yang ditandai merah.'
               when best >= 0.7 then 'Lumayan. Dengarkan lagi bagian yang keliru dan perhatikan ejaannya.'
               else 'Masih banyak yang keliru. Dengarkan per potongan dan tulis pelan-pelan.' end;
    return jsonb_build_object('pts', round(mx * frac, 1), 'max', mx, 'ok', ok, 'sim', best, 'fb', fb);
  end if;

  n := public.lab_txt_norm(t, lg, false); wc := public.lab_wc(n);
  if n = '' then return jsonb_build_object('pts', 0, 'max', mx, 'ok', false, 'fb', 'Belum dijawab.'); end if;

  if q.qtype in ('short', 'tarkib') then
    for x in select jsonb_array_elements_text(case when jsonb_typeof(acc) = 'array' then acc
                                                   when jsonb_typeof(acc) = 'object' and jsonb_typeof(acc -> 'any') = 'array' then acc -> 'any'
                                                   else '[]'::jsonb end) loop
      tgt := public.lab_txt_norm(x, lg, false);
      if n = tgt then best := 1; exit; end if;
      best := greatest(best, public.lab_sim(n, tgt));
    end loop;
    if best >= 1 then frac := 1; ok := true; fb := 'Tepat.';
    elsif best >= 0.85 then frac := 0.5; fb := 'Hampir benar. Periksa lagi ejaannya.';
    else frac := 0; fb := 'Belum tepat. Bandingkan dengan jawaban model.'; end if;

  elsif q.qtype = 'jumlah' then
    minw := coalesce(nullif(acc ->> 'min_words', '')::int, 3);
    if coalesce(acc ->> 'not', '') <> '' and n = public.lab_txt_norm(acc ->> 'not', lg, false) then
      return jsonb_build_object('pts', 0, 'max', mx, 'ok', false, 'fb', 'Kalimatmu sama persis dengan contoh. Buat kalimat baru dengan pola yang sama.');
    end if;
    for g in select value from jsonb_array_elements(case when jsonb_typeof(acc -> 'must') = 'array' then acc -> 'must' else '[]'::jsonb end) loop
      tot := tot + 1; found := false;
      for alt in select unnest(string_to_array(g #>> '{}', '/')) loop
        if btrim(alt) <> '' and position(public.lab_txt_norm(alt, lg, false) in n) > 0 then found := true; exit; end if;
      end loop;
      if found then hits := hits + 1; else miss := array_append(miss, split_part(g #>> '{}', '/', 1)); end if;
    end loop;
    frac := case when tot = 0 then 1 else hits::numeric / tot end;
    if wc < minw then frac := frac * 0.5; end if;
    ok := frac >= 1;
    fb := case when ok then 'Bagus! Polanya tepat.' else concat_ws(' ',
            case when array_length(miss, 1) > 0 then 'Unsur yang belum ada: ' || array_to_string(miss, ' · ') || '.' end,
            case when wc < minw then 'Kalimat terlalu pendek (minimal ' || minw || ' kata).' end) end;

  elsif q.qtype = 'essay' then
    minw := coalesce(nullif(acc ->> 'min_words', '')::int, 5);
    for g in select value from jsonb_array_elements(case when jsonb_typeof(acc -> 'kw') = 'array' then acc -> 'kw' else '[]'::jsonb end) loop
      tot := tot + 1; found := false;
      for alt in select unnest(case when jsonb_typeof(g) = 'array' then array(select jsonb_array_elements_text(g)) else string_to_array(g #>> '{}', '/') end) loop
        if btrim(alt) <> '' and position(public.lab_txt_norm(alt, lg, false) in n) > 0 then found := true; exit; end if;
      end loop;
      if found then hits := hits + 1; end if;
    end loop;
    minh := coalesce(nullif(acc ->> 'min_hits', '')::int, greatest(1, ceil(tot * 0.6)::int));
    frac := case when tot = 0 then 1 else least(1, hits::numeric / minh) end;
    if wc < minw then frac := frac * 0.6; end if;
    frac := round(frac * 20) / 20; ok := frac >= 1;
    fb := case when ok then 'Gagasan pokok sudah lengkap.'
               else 'Gagasan pokok yang muncul: ' || hits || ' dari ' || greatest(minh, 1) || '.' ||
                    case when wc < minw then ' Jawaban terlalu pendek (minimal ' || minw || ' kata).' else '' end end
          || ' Nilai otomatis; ustadz/ustadzah bisa mengoreksi.';
  end if;
  return jsonb_build_object('pts', round(mx * frac, 1), 'max', mx, 'ok', ok, 'fb', fb);
end $$;

-- teks tersamar untuk dibacakan mesin suara (bukan pengaman kuat, hanya agar tidak terbaca sekilas)
create or replace function public.lab_veil(p text) returns text language sql immutable set search_path = public as $$
  select case when p is null then null else replace(encode(convert_to(reverse(p), 'UTF8'), 'base64'), E'\n', '') end
$$;

-- ---------- status buka-kunci per jalur & bahasa ----------
-- Aturan:
--  • Awal: Mubtadi' 1, Mubtadi' 2, dan Mutawassith 1 masing-masing stage 1–2 terbuka. Di dalam level, stage berikutnya terbuka setelah stage sebelumnya lulus.
--  • Lulus Mutawassith 1 stage 1–2 → seluruh Mubtadi' terbuka.
--  • Mubtadi' 1 & 2 tuntas (atau sudah loncat) → Mutaqaddim 1 stage 1–2 terbuka.
--  • Mutawassith 1 tuntas → Mutawassith 2 terbuka. Mutaqaddim 1 tuntas → Mutaqaddim 2 terbuka.
--  • Lulus Mutaqaddim 1 stage 1–2 → semua level sebelumnya terbuka.
--  • Guru & admin: semua terbuka. unlocked_ar/en = N → level 1..N terbuka penuh (diatur admin).
create or replace function public.lab_unlock_state(p_sid uuid, p_track text, p_lang text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  s public.lab_students; staff boolean; ov int; arr jsonb; e jsonb; lv int; n int; np int;
  comp boolean[] := array[false, false, false, false, false, false];
  fullv boolean[] := array[false, false, false, false, false, false];
  lopen boolean[] := array[false, false, false, false, false, false];
  gw boolean; gq boolean; prev_pass boolean := false; cur_lv int := 0; op boolean; levels jsonb := '[]'::jsonb; units jsonb;
begin
  select * into s from public.lab_students where id = p_sid;
  staff := coalesce(s.kind in ('guru', 'admin'), false);
  ov := case when p_lang = 'en' then coalesce(s.unlocked_en, 0) else coalesce(s.unlocked_ar, 0) end;
  select coalesce(jsonb_agg(to_jsonb(b) order by b.level, b.pos), '[]'::jsonb) into arr from (
    select u.id, u.level, u.seq, row_number() over (partition by u.level order by u.seq, u.id)::int as pos, u.title, u.title_id, u.duration_sec,
           (u.video_path is not null or u.video_url is not null) as has_media, (u.transcript is not null) as has_tts,
           (select count(*) from public.lab_questions q where q.unit_id = u.id)::int as qcount,
           x.best, coalesce(x.stars, 0)::int as stars, coalesce(x.tries, 0)::int as tries, coalesce(x.passed, false) as passed
    from public.lab_units u
    left join lateral (select max(a.score) best, max(a.stars) stars, count(*) tries, bool_or(a.passed) passed
                       from public.lab_attempts a where a.student_id = p_sid and a.unit_id = u.id and a.kind = 'unit' and a.status = 'submitted') x on true
    where u.track = p_track and u.lang = p_lang and u.published) b;

  for lv in 1..6 loop
    select count(*), count(*) filter (where (x ->> 'passed')::boolean) into n, np from jsonb_array_elements(arr) x where (x ->> 'level')::int = lv;
    comp[lv] := n > 0 and n = np;
  end loop;
  select coalesce(bool_and((x ->> 'passed')::boolean), false) into gw from jsonb_array_elements(arr) x where (x ->> 'level')::int = 3 and (x ->> 'pos')::int <= 2;
  select coalesce(bool_and((x ->> 'passed')::boolean), false) into gq from jsonb_array_elements(arr) x where (x ->> 'level')::int = 5 and (x ->> 'pos')::int <= 2;
  for lv in 1..6 loop
    fullv[lv] := staff or lv <= ov or (lv <= 2 and (gw or gq)) or (lv between 3 and 4 and gq);
    lopen[lv] := fullv[lv] or lv <= 3 or (lv = 4 and comp[3]) or (lv = 5 and ((comp[1] and comp[2]) or gw or gq)) or (lv = 6 and comp[5]);
  end loop;

  for lv in 1..6 loop
    units := '[]'::jsonb; prev_pass := false;
    for e in select x from jsonb_array_elements(arr) x where (x ->> 'level')::int = lv order by (x ->> 'pos')::int loop
      op := fullv[lv] or (lopen[lv] and ((e ->> 'pos')::int <= 2 or prev_pass));
      units := units || jsonb_build_array(e || jsonb_build_object('open', op));
      prev_pass := (e ->> 'passed')::boolean;
    end loop;
    select count(*), count(*) filter (where (x ->> 'passed')::boolean) into n, np from jsonb_array_elements(units) x;
    levels := levels || jsonb_build_array(jsonb_build_object('level', lv, 'open', lopen[lv] and n > 0, 'full', fullv[lv], 'complete', comp[lv],
                                                             'n', n, 'passed', np, 'units', units));
  end loop;
  return jsonb_build_object('track', p_track, 'lang', p_lang, 'staff', staff, 'override', ov, 'gate_w', gw, 'gate_q', gq, 'levels', levels);
end $$;

create or replace function public.lab_open_units(p_state jsonb) returns bigint[] language sql immutable set search_path = public as $$
  select coalesce(array_agg((u ->> 'id')::bigint), '{}'::bigint[])
  from jsonb_array_elements(p_state -> 'levels') l cross join lateral jsonb_array_elements(l -> 'units') u where (u ->> 'open')::boolean
$$;

-- ringkasan kemajuan: level tertinggi yang terbuka & jumlah stage lulus
create or replace function public.lab_progress_brief(p_sid uuid, p_track text, p_lang text)
returns jsonb language sql stable security definer set search_path = public as $$
  with st as (select public.lab_unlock_state(p_sid, p_track, p_lang) j)
  select jsonb_build_object(
    'top', (select max((l ->> 'level')::int) from st, jsonb_array_elements(st.j -> 'levels') l where (l ->> 'open')::boolean),
    'passed', (select sum((l ->> 'passed')::int) from st, jsonb_array_elements(st.j -> 'levels') l),
    'total', (select sum((l ->> 'n')::int) from st, jsonb_array_elements(st.j -> 'levels') l),
    'levels', (select jsonb_agg(jsonb_build_object('level', l -> 'level', 'open', l -> 'open', 'passed', l -> 'passed', 'n', l -> 'n', 'complete', l -> 'complete')) from st, jsonb_array_elements(st.j -> 'levels') l))
$$;

-- tinjauan jawaban satu pengerjaan (dipakai santri & admin)
create or replace function public.lab_review_json(p_attempt uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', q.id, 'unit_id', q.unit_id, 'qtype', q.qtype, 'skill', q.skill, 'prompt', q.prompt, 'options', q.options,
      'correct', q.correct, 'chosen', case when q.qtype = 'mcq' and (x.e ->> 'a') ~ '^\d+$' then (x.e ->> 'a')::int end,
      'answer', case when q.qtype <> 'mcq' then x.e ->> 'a' end,
      'pts', (x.e ->> 'pts')::numeric, 'max', (x.e ->> 'max')::numeric, 'ok', (x.e ->> 'ok')::boolean, 'fb', x.e ->> 'fb',
      'sim', (x.e ->> 'sim')::numeric, 'tchr', x.e ->> 'tchr',
      'model_answer', replace(q.model_answer, '|', ' '), 'explanation', q.explanation, 'objective', q.objective, 'hint', q.hint,
      'prompt_id', q.prompt_id) order by x.ord), '[]'::jsonb)
  from public.lab_attempts a
  cross join lateral jsonb_array_elements(coalesce(a.answers, '[]'::jsonb)) with ordinality as x(e, ord)
  join public.lab_questions q on q.id = (x.e ->> 'q')::bigint
  where a.id = p_attempt
$$;

-- isi bawaan untuk soal pilihan ganda lama: tujuan & petunjuk per aspek
update public.lab_questions set
  objective = coalesce(objective, case skill
    when 'gist' then 'Menangkap gagasan utama simakan.'
    when 'detail' then 'Menangkap informasi rinci (siapa, apa, di mana) dari simakan.'
    when 'vocab' then 'Memahami makna kosakata dalam konteks simakan.'
    when 'inference' then 'Menyimpulkan makna tersirat dari simakan.'
    when 'number' then 'Menangkap angka, waktu, dan tanggal dari simakan.' end),
  hint = coalesce(hint, case skill
    when 'gist' then 'Ingat topik yang paling sering dibicarakan dari awal sampai akhir. Abaikan rincian kecil.'
    when 'detail' then 'Cari kata kunci soal (nama, tempat, benda) lalu ingat kalimat di simakan yang memuatnya.'
    when 'vocab' then 'Lihat kata itu di kalimat simakan. Pilih arti yang paling cocok dengan kalimatnya, bukan arti kamus saja.'
    when 'inference' then 'Jawabannya tidak disebut langsung. Pikirkan maksud atau perasaan pembicara dari kata-katanya.'
    when 'number' then 'Fokus pada angka, jam, hari, atau tanggal. Putar ulang dengan kecepatan 0,75× bila perlu.' end)
where qtype = 'mcq';
-- Mukhtabar Istima' v2 — bagian 2: fungsi untuk santri/guru/umum (peta belajar, mulai, periksa imla, kumpulkan, tinjauan)

drop function if exists public.lab_course_map(uuid, text);
create or replace function public.lab_course_map(p_token uuid, p_lang text, p_track text default 'istima')
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_sid uuid := public.lab_sid(p_token); st jsonb; lv jsonb; out jsonb := '[]'::jsonb; l int;
begin
  if p_lang not in ('ar', 'en') or p_track not in ('istima', 'imla') then raise exception 'BAD_PARAMS'; end if;
  st := public.lab_unlock_state(v_sid, p_track, p_lang);
  for lv in select x from jsonb_array_elements(st -> 'levels') x loop
    l := (lv ->> 'level')::int;
    if p_track = 'istima' then
      lv := lv || jsonb_build_object('exam', jsonb_build_object(
        'ready', (lv ->> 'complete')::boolean or (st ->> 'staff')::boolean,
        'best', (select max(a.score) from public.lab_attempts a where a.student_id = v_sid and a.kind = 'exam' and a.track = 'istima' and a.lang = p_lang and a.level = l and a.status = 'submitted'),
        'passed', exists (select 1 from public.lab_attempts a where a.student_id = v_sid and a.kind = 'exam' and a.track = 'istima' and a.lang = p_lang and a.level = l and a.passed)));
    end if;
    out := out || jsonb_build_array(lv);
  end loop;
  return (st - 'levels') || jsonb_build_object('levels', out);
end $$;

create or replace function public.lab_unit_open(p_sid uuid, p_unit bigint)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare u public.lab_units;
begin
  select * into u from public.lab_units where id = p_unit;
  if not found then return false; end if;
  return p_unit = any(public.lab_open_units(public.lab_unlock_state(p_sid, u.track, u.lang)));
end $$;

create or replace function public.lab_start(p_token uuid, p_kind text, p_unit_id bigint default null, p_lang text default null,
                                            p_level integer default null, p_block integer default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_sid uuid := public.lab_sid(p_token); u public.lab_units; v_lang text; v_lvl int; v_track text := 'istima';
        v_qids bigint[]; v_aid uuid; v_groups jsonb; v_tl int; st jsonb; v_staff boolean;
begin
  if p_kind = 'unit' then
    select * into u from public.lab_units where id = p_unit_id and published;
    if not found then raise exception 'UNIT_NOT_FOUND'; end if;
    v_lang := u.lang; v_lvl := u.level; v_track := u.track;
    if not public.lab_unit_open(v_sid, u.id) then raise exception 'STAGE_LOCKED'; end if;
    select array_agg(id order by seq, id) into v_qids from public.lab_questions where unit_id = u.id;
  elsif p_kind = 'exam' then
    v_lang := p_lang; v_lvl := p_level;
    if v_lang is null or v_lang not in ('ar', 'en') or v_lvl is null or v_lvl not between 1 and 6 then raise exception 'BAD_PARAMS'; end if;
    st := public.lab_unlock_state(v_sid, 'istima', v_lang); v_staff := (st ->> 'staff')::boolean;
    if not v_staff and not coalesce((st -> 'levels' -> (v_lvl - 1) ->> 'complete')::boolean, false) then raise exception 'EXAM_LOCKED'; end if;
    select array_agg(z.id) into v_qids from (
      select q.id from public.lab_questions q join public.lab_units uu on uu.id = q.unit_id
      where uu.track = 'istima' and uu.lang = v_lang and uu.level = v_lvl and uu.published and q.qtype <> 'imla'
      order by random() limit coalesce((public.lab_setting('exam_questions') ->> v_lvl::text)::int, 20)) z;
    v_tl := coalesce((public.lab_setting('exam_time_sec') #>> '{}')::int, 2400);
  else
    raise exception 'BAD_KIND';
  end if;
  if v_qids is null or coalesce(array_length(v_qids, 1), 0) = 0 then raise exception 'NO_QUESTIONS'; end if;

  insert into public.lab_attempts(student_id, kind, track, lang, level, unit_id, question_ids)
  values (v_sid, p_kind, v_track, v_lang, v_lvl, case when p_kind = 'unit' then u.id end, v_qids)
  returning id into v_aid;

  select jsonb_agg(t.g order by t.useq) into v_groups from (
    select uu.seq as useq, jsonb_build_object(
      'unit', jsonb_build_object('id', uu.id, 'seq', uu.seq, 'level', uu.level, 'track', uu.track, 'title', uu.title, 'title_id', uu.title_id,
                                 'summary', uu.summary, 'guide', uu.guide, 'video_path', uu.video_path, 'video_url', uu.video_url,
                                 'source_name', uu.source_name, 'source_url', uu.source_url, 'license_note', uu.license_note,
                                 'duration_sec', uu.duration_sec, 'vocab', uu.vocab,
                                 'tts', case when uu.video_path is null and uu.video_url is null then public.lab_veil(uu.transcript) end),
      'questions', jsonb_agg(jsonb_build_object('id', q.id, 'qtype', q.qtype, 'prompt', q.prompt,
                               'options', case when q.qtype = 'mcq' then q.options else '[]'::jsonb end,
                               'skill', q.skill, 'objective', q.objective, 'hint', q.hint, 'points', q.points,
                               'has_tr', q.prompt_id is not null,
                               'say', case when q.qtype = 'imla' then public.lab_veil(q.model_answer) end,
                               'audio', q.audio_path,
                               'chunks', case when q.qtype = 'imla' then coalesce(array_length(string_to_array(q.model_answer, '|'), 1), 1) end)
                             order by array_position(v_qids, q.id))) as g
    from public.lab_questions q join public.lab_units uu on uu.id = q.unit_id
    where q.id = any(v_qids)
    group by uu.id
  ) t;

  return jsonb_build_object('attempt_id', v_aid, 'kind', p_kind, 'track', v_track, 'lang', v_lang, 'level', v_lvl,
                            'time_limit_sec', v_tl, 'groups', v_groups,
                            'imla_plays', coalesce((public.lab_setting('imla_plays') #>> '{}')::int, 3),
                            'imla_rate', coalesce((public.lab_setting('imla_rate') #>> '{}')::numeric, 0.85),
                            'tr', case when p_kind = 'unit' and v_track = 'istima' then public.lab_tr_state(v_sid, u.id) end);
end $$;

-- periksa satu butir imla (jawaban pertama yang dikunci; tidak bisa diubah setelah diperiksa)
create or replace function public.lab_check_item(p_token uuid, p_attempt uuid, p_question bigint, p_answer text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_sid uuid := public.lab_sid(p_token); a public.lab_attempts; q public.lab_questions; g jsonb;
begin
  select * into a from public.lab_attempts where id = p_attempt and student_id = v_sid for update;
  if not found then raise exception 'ATTEMPT_NOT_FOUND'; end if;
  if a.status = 'submitted' then raise exception 'ALREADY_SUBMITTED'; end if;
  if not (p_question = any(a.question_ids)) then raise exception 'NOT_FOUND'; end if;
  select * into q from public.lab_questions where id = p_question;
  if q.qtype <> 'imla' then raise exception 'BAD_KIND'; end if;
  if a.checked ? p_question::text then
    g := a.checked -> p_question::text;
  else
    g := public.lab_grade(q, to_jsonb(coalesce(p_answer, '')), 'ar') || jsonb_build_object('a', left(coalesce(p_answer, ''), 3000));
    update public.lab_attempts set checked = checked || jsonb_build_object(p_question::text, g) where id = a.id;
  end if;
  return g || jsonb_build_object('model', replace(q.model_answer, '|', ' '), 'note', q.explanation);
end $$;

create or replace function public.lab_submit(p_token uuid, p_attempt uuid, p_answers jsonb, p_duration integer default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_sid uuid := public.lab_sid(p_token); a public.lab_attempts; s public.lab_students; q public.lab_questions;
  v_res jsonb := '[]'::jsonb; g jsonb; v_pts numeric := 0; v_max numeric := 0; v_corr int := 0; v_tot int := 0; v_sc numeric; v_st smallint;
  v_th jsonb; v_pass int; v_passed boolean; v_xp int; v_first boolean; v_newb text[] := '{}'::text[]; v_today date := public.lab_today();
  v_streak int; n int; v_review boolean := false; st0 jsonb; st1 jsonb; o0 bigint[]; o1 bigint[]; v_new jsonb; qid bigint;
begin
  select * into a from public.lab_attempts where id = p_attempt and student_id = v_sid for update;
  if not found then raise exception 'ATTEMPT_NOT_FOUND'; end if;
  if a.status = 'submitted' then raise exception 'ALREADY_SUBMITTED'; end if;
  st0 := public.lab_unlock_state(v_sid, a.track, a.lang); o0 := public.lab_open_units(st0);

  foreach qid in array a.question_ids loop
    select * into q from public.lab_questions where id = qid;
    if not found then continue; end if;
    if a.checked ? qid::text then g := a.checked -> qid::text;
    else g := public.lab_grade(q, p_answers -> qid::text, a.lang) || jsonb_build_object('a', p_answers -> qid::text); end if;
    g := jsonb_build_object('q', qid) || g;
    v_res := v_res || jsonb_build_array(g);
    v_pts := v_pts + coalesce((g ->> 'pts')::numeric, 0); v_max := v_max + coalesce((g ->> 'max')::numeric, 0);
    v_tot := v_tot + 1; if (g ->> 'ok')::boolean then v_corr := v_corr + 1; end if;
    if q.qtype = 'essay' and coalesce(btrim(g ->> 'a'), '') <> '' then v_review := true; end if;
  end loop;

  v_sc := case when v_max > 0 then round(v_pts * 100.0 / v_max, 2) else 0 end;
  v_th := coalesce(public.lab_setting('star_thresholds'), '[60,75,90]'::jsonb);
  v_st := case when v_sc >= (v_th ->> 2)::numeric then 3 when v_sc >= (v_th ->> 1)::numeric then 2 when v_sc >= (v_th ->> 0)::numeric then 1 else 0 end;
  v_pass := coalesce((public.lab_setting('pass_score') #>> '{}')::int, 75);
  v_passed := v_sc >= v_pass;
  v_first := not exists (select 1 from public.lab_attempts x where x.student_id = v_sid and x.status = 'submitted' and x.kind = a.kind and x.track = a.track
                          and coalesce(x.unit_id, 0) = coalesce(a.unit_id, 0) and x.lang = a.lang and x.level = a.level);
  v_xp := round(v_sc / 10)::int + case a.kind when 'unit' then 5 else 30 end;
  if v_first then v_xp := v_xp + 10; end if;
  if v_sc = 100 then v_xp := v_xp + 10; end if;
  if a.kind = 'exam' and v_passed then v_xp := v_xp + 50; end if;

  update public.lab_attempts set answers = v_res, correct_count = v_corr, total = v_tot, score = v_sc, stars = v_st, points = v_pts, max_points = v_max,
         passed = v_passed, xp_earned = v_xp, status = 'submitted', submitted_at = now(), needs_review = v_review,
         duration_sec = coalesce(p_duration, extract(epoch from now() - a.started_at)::int)
   where id = a.id;

  select * into s from public.lab_students where id = v_sid for update;
  if s.last_active is null then v_streak := 1;
  elsif date_trunc('week', s.last_active) = date_trunc('week', v_today) then v_streak := greatest(s.streak_weeks, 1);
  elsif date_trunc('week', s.last_active) = date_trunc('week', v_today) - interval '7 days' then v_streak := s.streak_weeks + 1;
  else v_streak := 1; end if;
  update public.lab_students set xp = xp + v_xp, streak_weeks = v_streak, last_active = v_today, activated_at = coalesce(activated_at, now()) where id = v_sid;

  st1 := public.lab_unlock_state(v_sid, a.track, a.lang); o1 := public.lab_open_units(st1);
  select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'level', u.level, 'seq', u.seq, 'title', u.title) order by u.level, u.seq), '[]'::jsonb)
    into v_new from public.lab_units u where u.id = any(o1) and not (u.id = any(o0));

  if public.lab_award(v_sid, 'first_step') then v_newb := array_append(v_newb, 'first_step'); end if;
  if v_sc = 100 and a.track = 'istima' and public.lab_award(v_sid, 'perfect') then v_newb := array_append(v_newb, 'perfect'); end if;
  select count(*) into n from (select unit_id from public.lab_attempts where student_id = v_sid and kind = 'unit' and stars = 3 group by unit_id) z;
  if n >= 5 and public.lab_award(v_sid, 'stars_5') then v_newb := array_append(v_newb, 'stars_5'); end if;
  select count(distinct unit_id) into n from public.lab_attempts where student_id = v_sid and kind = 'unit' and status = 'submitted';
  if n >= 10 and public.lab_award(v_sid, 'units_10') then v_newb := array_append(v_newb, 'units_10'); end if;
  if n >= 30 and public.lab_award(v_sid, 'units_30') then v_newb := array_append(v_newb, 'units_30'); end if;
  if exists (select 1 from public.lab_attempts where student_id = v_sid and status = 'submitted' and lang = 'ar')
     and exists (select 1 from public.lab_attempts where student_id = v_sid and status = 'submitted' and lang = 'en')
     and public.lab_award(v_sid, 'bilingual') then v_newb := array_append(v_newb, 'bilingual'); end if;
  if v_streak >= 4 and public.lab_award(v_sid, 'streak_4') then v_newb := array_append(v_newb, 'streak_4'); end if;
  if a.kind = 'exam' and v_sc >= 90 and public.lab_award(v_sid, 'quiz_ace') then v_newb := array_append(v_newb, 'quiz_ace'); end if;
  if exists (select 1 from jsonb_array_elements(st1 -> 'levels') l where (l ->> 'open')::boolean
               and not coalesce((st0 -> 'levels' -> ((l ->> 'level')::int - 1) ->> 'open')::boolean, false))
     and public.lab_award(v_sid, 'level_up') then v_newb := array_append(v_newb, 'level_up'); end if;
  if ((st1 ->> 'gate_w')::boolean and not (st0 ->> 'gate_w')::boolean) or ((st1 ->> 'gate_q')::boolean and not (st0 ->> 'gate_q')::boolean) then
    if public.lab_award(v_sid, 'jump') then v_newb := array_append(v_newb, 'jump'); end if;
  end if;
  if a.track = 'istima' and coalesce((st1 -> 'levels' -> 5 ->> 'complete')::boolean, false) and public.lab_award(v_sid, 'master_' || a.lang) then
    v_newb := array_append(v_newb, 'master_' || a.lang);
  end if;
  if a.track = 'imla' then
    if public.lab_award(v_sid, 'imla_first') then v_newb := array_append(v_newb, 'imla_first'); end if;
    if v_sc = 100 and public.lab_award(v_sid, 'imla_perfect') then v_newb := array_append(v_newb, 'imla_perfect'); end if;
  end if;

  return jsonb_build_object('attempt_id', a.id, 'kind', a.kind, 'track', a.track, 'lang', a.lang, 'level', a.level, 'unit_id', a.unit_id,
                            'score', v_sc, 'points', v_pts, 'max_points', v_max, 'correct', v_corr, 'total', v_tot, 'stars', v_st,
                            'passed', v_passed, 'pass_score', v_pass, 'xp', v_xp, 'badges', to_jsonb(v_newb), 'streak', v_streak,
                            'needs_review', v_review, 'unlocked_new', v_new, 'review', public.lab_review_json(a.id),
                            'transcript', (select transcript from public.lab_units where id = a.unit_id and video_path is null and video_url is null));
end $$;

create or replace function public.lab_attempt_review(p_token uuid, p_attempt uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_sid uuid := public.lab_sid(p_token); a public.lab_attempts;
begin
  select * into a from public.lab_attempts where id = p_attempt and student_id = v_sid and status = 'submitted';
  if not found then raise exception 'ATTEMPT_NOT_FOUND'; end if;
  return jsonb_build_object('attempt_id', a.id, 'kind', a.kind, 'track', a.track, 'lang', a.lang, 'level', a.level,
    'score', a.score, 'points', a.points, 'max_points', a.max_points, 'correct', a.correct_count, 'total', a.total, 'stars', a.stars,
    'passed', a.passed, 'xp', a.xp_earned, 'submitted_at', a.submitted_at, 'needs_review', a.needs_review, 'reviewed_at', a.reviewed_at,
    'unit', (select jsonb_build_object('id', u.id, 'title', u.title, 'seq', u.seq, 'level', u.level, 'track', u.track) from public.lab_units u where u.id = a.unit_id),
    'transcript', (select transcript from public.lab_units where id = a.unit_id and video_path is null and video_url is null),
    'review', public.lab_review_json(a.id));
end $$;

create or replace function public.lab_history(p_token uuid, p_limit integer default 100)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_sid uuid := public.lab_sid(p_token);
begin
  return (select coalesce(jsonb_agg(to_jsonb(q) order by q.submitted_at desc), '[]'::jsonb) from (
    select a.id, a.kind, a.track, a.lang, a.level, a.score, a.correct_count, a.total, a.points, a.max_points, a.stars, a.passed, a.xp_earned,
           a.submitted_at, a.duration_sec, a.needs_review, u.title, u.seq
    from public.lab_attempts a left join public.lab_units u on u.id = a.unit_id
    where a.student_id = v_sid and a.status = 'submitted'
    order by a.submitted_at desc limit greatest(1, least(p_limit, 500))) q);
end $$;

create or replace function public.lab_register(p_data jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u text := lower(trim(coalesce(p_data ->> 'username', ''))); n text := trim(coalesce(p_data ->> 'full_name', ''));
        pw text := coalesce(p_data ->> 'password', ''); v uuid;
begin
  if not coalesce((public.lab_setting('allow_register') #>> '{}')::boolean, true) then raise exception 'REGISTER_CLOSED'; end if;
  if length(n) < 3 then raise exception 'NAME_TOO_SHORT'; end if;
  if u !~ '^[a-z0-9_.]{3,30}$' then raise exception 'BAD_USERNAME'; end if;
  if length(pw) < 6 then raise exception 'PASSWORD_TOO_SHORT'; end if;
  if exists (select 1 from public.lab_students where lower(username) = u) then raise exception 'USERNAME_TAKEN'; end if;
  insert into public.lab_students(kind, stambuk, username, password_hash, full_name, origin, unlocked_ar, unlocked_en)
  values ('umum', '@' || u, u, extensions.crypt(pw, extensions.gen_salt('bf')), left(n, 80), nullif(left(trim(coalesce(p_data ->> 'origin', '')), 80), ''), 0, 0)
  returning id into v;
  return public.lab_new_session(v);
exception when unique_violation then raise exception 'USERNAME_TAKEN';
end $$;

create or replace function public.lab_public_info()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('app_name', public.lab_setting('app_name'), 'institution', public.lab_setting('institution'),
    'pass_score', public.lab_setting('pass_score'), 'setup_needed', not exists (select 1 from public.lab_admins),
    'allow_register', coalesce((public.lab_setting('allow_register') #>> '{}')::boolean, true),
    'translate_quota', coalesce((public.lab_setting('translate_quota') #>> '{}')::int, 4),
    'imla_plays', coalesce((public.lab_setting('imla_plays') #>> '{}')::int, 3))
$$;

-- lab_me: tambahkan ringkasan kemajuan per jalur
do $$
declare d text;
begin
  select pg_get_functiondef('public.lab_me(uuid)'::regprocedure) into d;
  if position('lab_progress_brief' in d) = 0 then
    d := replace(d, $r$'unlocked', jsonb_build_object('ar', s.unlocked_ar, 'en', s.unlocked_en),$r$,
      $r$'unlocked', jsonb_build_object('ar', s.unlocked_ar, 'en', s.unlocked_en),
    'progress', jsonb_build_object('ar', public.lab_progress_brief(v_sid, 'istima', 'ar'), 'en', public.lab_progress_brief(v_sid, 'istima', 'en'),
                                   'imla', public.lab_progress_brief(v_sid, 'imla', 'ar')),$r$);
    d := replace(d, $r$'units_done', count(distinct unit_id) filter (where kind = 'unit'))$r$,
                    $r$'units_done', count(distinct unit_id) filter (where kind = 'unit' and track = 'istima'), 'imla_done', count(distinct unit_id) filter (where kind = 'unit' and track = 'imla'))$r$);
    d := replace(d, $r$select a.id, a.kind, a.lang, a.level, a.block,$r$, $r$select a.id, a.kind, a.track, a.lang, a.level, a.block,$r$);
    execute d;
  end if;
end $$;
-- Mukhtabar Istima' v2 — bagian 3: panel admin (materi, koreksi esai, nilai, laporan, ekspor, pratinjau sebagai santri)

drop function if exists public.lab_admin_units(uuid, text, integer);
create or replace function public.lab_admin_units(p_token uuid, p_lang text, p_level integer, p_track text default 'istima')
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.lab_aid(p_token);
  return (select coalesce(jsonb_agg(to_jsonb(t) order by t.seq), '[]'::jsonb) from (
    select u.id, u.track, u.seq, u.title, u.title_id, u.video_path, u.video_url, (u.transcript is not null) as has_tts, u.published, u.duration_sec, u.source_name,
           (select count(*) from public.lab_questions q where q.unit_id = u.id) as qcount,
           (select jsonb_object_agg(z.qtype, z.c) from (select qtype, count(*) c from public.lab_questions q where q.unit_id = u.id group by qtype) z) as qtypes,
           (select count(*) from public.lab_attempts a where a.unit_id = u.id and a.status = 'submitted') as attempts,
           (select round(avg(a.score), 1) from public.lab_attempts a where a.unit_id = u.id and a.status = 'submitted') as "avg"
    from public.lab_units u where u.lang = p_lang and u.level = p_level and u.track = p_track) t);
end $$;

create or replace function public.lab_admin_unit(p_token uuid, p_id bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u public.lab_units;
begin
  perform public.lab_aid(p_token);
  select * into u from public.lab_units where id = p_id;
  if not found then raise exception 'UNIT_NOT_FOUND'; end if;
  return jsonb_build_object('unit', to_jsonb(u),
    'questions', (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'seq', q.seq, 'qtype', q.qtype, 'prompt', q.prompt, 'options', q.options,
                   'correct', q.correct, 'explanation', q.explanation, 'skill', q.skill, 'prompt_id', q.prompt_id, 'options_id', q.options_id,
                   'objective', q.objective, 'hint', q.hint, 'model_answer', q.model_answer, 'accept', q.accept, 'points', q.points, 'audio_path', q.audio_path)
                   order by q.seq, q.id), '[]'::jsonb)
                  from public.lab_questions q where q.unit_id = p_id));
end $$;

create or replace function public.lab_admin_save_unit(p_token uuid, p_data jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_id bigint := nullif(p_data ->> 'id', '')::bigint; q jsonb; v_keep bigint[] := '{}'::bigint[]; v_qid bigint; i int := 0;
  l text := p_data ->> 'lang'; lv int := nullif(p_data ->> 'level', '')::int; sq int := nullif(p_data ->> 'seq', '')::int;
  tr text := coalesce(nullif(p_data ->> 'track', ''), 'istima'); sk text; qt text; opts jsonb; cor int;
begin
  perform public.lab_aid(p_token);
  if coalesce(trim(p_data ->> 'title'), '') = '' or coalesce(l, '') not in ('ar', 'en') or coalesce(lv, 0) not between 1 and 6
     or coalesce(sq, 0) < 1 or tr not in ('istima', 'imla') then raise exception 'BAD_DATA'; end if;
  begin
    if v_id is not null then
      update public.lab_units set track = tr, lang = l, level = lv, seq = sq, title = trim(p_data ->> 'title'), title_id = nullif(trim(p_data ->> 'title_id'), ''),
             summary = nullif(trim(p_data ->> 'summary'), ''), guide = nullif(trim(p_data ->> 'guide'), ''), transcript = nullif(trim(p_data ->> 'transcript'), ''),
             source_name = coalesce(nullif(trim(p_data ->> 'source_name'), ''), source_name), source_url = coalesce(nullif(trim(p_data ->> 'source_url'), ''), source_url),
             license_note = nullif(trim(p_data ->> 'license_note'), ''), duration_sec = nullif(p_data ->> 'duration_sec', '')::int,
             vocab = coalesce(p_data -> 'vocab', '[]'::jsonb), published = coalesce((p_data ->> 'published')::boolean, true), updated_at = now()
       where id = v_id;
      if not found then raise exception 'UNIT_NOT_FOUND'; end if;
    else
      insert into public.lab_units(track, lang, level, seq, title, title_id, summary, guide, transcript, source_name, source_url, license_note, duration_sec, vocab, published)
      values (tr, l, lv, sq, trim(p_data ->> 'title'), nullif(trim(p_data ->> 'title_id'), ''), nullif(trim(p_data ->> 'summary'), ''), nullif(trim(p_data ->> 'guide'), ''),
              nullif(trim(p_data ->> 'transcript'), ''), coalesce(nullif(trim(p_data ->> 'source_name'), ''), 'Tim Laboratorium Bahasa'),
              coalesce(nullif(trim(p_data ->> 'source_url'), ''), '-'), nullif(trim(p_data ->> 'license_note'), ''),
              nullif(p_data ->> 'duration_sec', '')::int, coalesce(p_data -> 'vocab', '[]'::jsonb), coalesce((p_data ->> 'published')::boolean, true))
      returning id into v_id;
    end if;
  exception when unique_violation then raise exception 'DUPLICATE';
  end;
  if p_data ? 'questions' then
    for q in select value from jsonb_array_elements(coalesce(p_data -> 'questions', '[]'::jsonb)) loop
      qt := coalesce(nullif(q ->> 'qtype', ''), 'mcq');
      if qt not in ('mcq', 'short', 'tarkib', 'jumlah', 'essay', 'imla') then qt := 'mcq'; end if;
      if qt = 'mcq' and (jsonb_typeof(q -> 'options') <> 'array' or jsonb_array_length(q -> 'options') < 2) then continue; end if;
      if qt <> 'imla' and coalesce(trim(q ->> 'prompt'), '') = '' then continue; end if;
      if qt = 'imla' and coalesce(trim(q ->> 'model_answer'), '') = '' then continue; end if;
      i := i + 1;
      sk := coalesce(nullif(q ->> 'skill', ''), case qt when 'tarkib' then 'tarkib' when 'jumlah' then 'muhakah' when 'essay' then 'tabir' when 'imla' then 'imla' else 'detail' end);
      if sk not in ('gist', 'detail', 'vocab', 'inference', 'number', 'tarkib', 'muhakah', 'tabir', 'imla') then sk := 'detail'; end if;
      opts := case when qt = 'mcq' then q -> 'options' else '[]'::jsonb end;
      cor := case when qt = 'mcq' then least(greatest(coalesce(nullif(q ->> 'correct', '')::int, 0), 0), jsonb_array_length(opts) - 1) end;
      v_qid := nullif(q ->> 'id', '')::bigint;
      if v_qid is not null then
        update public.lab_questions set seq = i, qtype = qt, prompt = coalesce(nullif(trim(q ->> 'prompt'), ''), 'اُكْتُبْ مَا تَسْمَعُ'), options = opts, correct = cor, skill = sk,
               explanation = nullif(trim(q ->> 'explanation'), ''), objective = nullif(trim(q ->> 'objective'), ''), hint = nullif(trim(q ->> 'hint'), ''),
               model_answer = nullif(trim(q ->> 'model_answer'), ''), accept = case when jsonb_typeof(q -> 'accept') in ('array', 'object') then q -> 'accept' end,
               points = coalesce(nullif(q ->> 'points', '')::numeric, 1),
               prompt_id = nullif(trim(q ->> 'prompt_id'), ''),
               options_id = case when jsonb_typeof(q -> 'options_id') = 'array' then q -> 'options_id' end
         where id = v_qid and unit_id = v_id;
        if not found then v_qid := null; end if;
      end if;
      if v_qid is null then
        insert into public.lab_questions(unit_id, seq, qtype, prompt, options, correct, skill, explanation, objective, hint, model_answer, accept, points, prompt_id, options_id)
        values (v_id, i, qt, coalesce(nullif(trim(q ->> 'prompt'), ''), 'اُكْتُبْ مَا تَسْمَعُ'), opts, cor, sk, nullif(trim(q ->> 'explanation'), ''),
                nullif(trim(q ->> 'objective'), ''), nullif(trim(q ->> 'hint'), ''), nullif(trim(q ->> 'model_answer'), ''),
                case when jsonb_typeof(q -> 'accept') in ('array', 'object') then q -> 'accept' end, coalesce(nullif(q ->> 'points', '')::numeric, 1),
                nullif(trim(q ->> 'prompt_id'), ''), case when jsonb_typeof(q -> 'options_id') = 'array' then q -> 'options_id' end)
        returning id into v_qid;
      end if;
      v_keep := array_append(v_keep, v_qid);
    end loop;
    delete from public.lab_questions where unit_id = v_id and not (id = any(v_keep));
  end if;
  return jsonb_build_object('id', v_id);
end $$;

create or replace function public.lab_admin_set_q_audio(p_token uuid, p_qid bigint, p_path text)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.lab_aid(p_token);
  update public.lab_questions set audio_path = nullif(p_path, '') where id = p_qid;
  if not found then raise exception 'NOT_FOUND'; end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.lab_admin_set_level(p_token uuid, p_id uuid, p_lang text, p_level integer)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.lab_aid(p_token);
  if coalesce(p_level, -1) not between 0 and 6 or p_lang not in ('ar', 'en') then raise exception 'BAD_DATA'; end if;
  if p_lang = 'ar' then update public.lab_students set unlocked_ar = p_level where id = p_id;
  else update public.lab_students set unlocked_en = p_level where id = p_id; end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.lab_admin_attempt(p_token uuid, p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.lab_attempts;
begin
  perform public.lab_aid(p_token);
  select * into a from public.lab_attempts where id = p_id and status = 'submitted';
  if not found then raise exception 'ATTEMPT_NOT_FOUND'; end if;
  return jsonb_build_object('attempt_id', a.id, 'kind', a.kind, 'track', a.track, 'lang', a.lang, 'level', a.level,
    'score', a.score, 'points', a.points, 'max_points', a.max_points, 'correct', a.correct_count, 'total', a.total, 'stars', a.stars,
    'passed', a.passed, 'submitted_at', a.submitted_at, 'needs_review', a.needs_review, 'reviewed_by', a.reviewed_by, 'reviewed_at', a.reviewed_at,
    'full_name', (select full_name from public.lab_students where id = a.student_id),
    'unit', (select jsonb_build_object('id', u.id, 'title', u.title, 'seq', u.seq, 'level', u.level) from public.lab_units u where u.id = a.unit_id),
    'review', public.lab_review_json(a.id));
end $$;

-- antrean koreksi esai
create or replace function public.lab_admin_review_queue(p_token uuid, p_f jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_done boolean := coalesce((p_f ->> 'done')::boolean, false); v_kelas int := nullif(p_f ->> 'kelas', '')::int;
        v_lang text := nullif(p_f ->> 'lang', ''); v_q text := nullif(trim(p_f ->> 'q'), '');
begin
  perform public.lab_aid(p_token);
  return (select coalesce(jsonb_agg(to_jsonb(t) order by t.submitted_at desc), '[]'::jsonb) from (
    select a.id, a.submitted_at, a.track, a.lang, a.level, a.kind, a.score, a.passed, a.needs_review, a.reviewed_by, a.reviewed_at,
           s.full_name, s.stambuk, s.kind as skind, s.kelas, s.rombel, u.seq, u.title,
           (select count(*) from jsonb_array_elements(a.answers) e join public.lab_questions q on q.id = (e ->> 'q')::bigint where q.qtype = 'essay') as essays
    from public.lab_attempts a join public.lab_students s on s.id = a.student_id left join public.lab_units u on u.id = a.unit_id
    where a.status = 'submitted' and exists (select 1 from jsonb_array_elements(a.answers) e join public.lab_questions q on q.id = (e ->> 'q')::bigint where q.qtype in ('essay', 'jumlah'))
      and (case when v_done then a.reviewed_at is not null else a.needs_review end)
      and (v_kelas is null or s.kelas = v_kelas) and (v_lang is null or a.lang = v_lang)
      and (v_q is null or s.full_name ilike '%' || v_q || '%' or s.stambuk ilike '%' || v_q || '%')
    order by a.submitted_at desc limit 500) t);
end $$;

-- koreksi nilai soal ketik oleh ustadz: p_grades = {"<qid>": {"pts": 2, "note": "…"}}
create or replace function public.lab_admin_grade(p_token uuid, p_attempt uuid, p_grades jsonb, p_done boolean default true)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_aid uuid := public.lab_aid(p_token); a public.lab_attempts; v_res jsonb := '[]'::jsonb; e jsonb; g jsonb; p numeric; mx numeric;
        v_pts numeric := 0; v_max numeric := 0; v_corr int := 0; v_sc numeric; v_th jsonb; v_pass int; v_name text;
begin
  select * into a from public.lab_attempts where id = p_attempt and status = 'submitted' for update;
  if not found then raise exception 'ATTEMPT_NOT_FOUND'; end if;
  select full_name into v_name from public.lab_admins where id = v_aid;
  for e in select x from jsonb_array_elements(a.answers) x loop
    g := p_grades -> (e ->> 'q');
    if g is not null and jsonb_typeof(g) = 'object' and (g ->> 'pts') is not null then
      mx := coalesce((e ->> 'max')::numeric, 1); p := least(greatest((g ->> 'pts')::numeric, 0), mx);
      e := e || jsonb_build_object('pts', p, 'ok', p >= mx, 'tchr', nullif(trim(coalesce(g ->> 'note', '')), ''), 'by', v_name);
    end if;
    v_res := v_res || jsonb_build_array(e);
    v_pts := v_pts + coalesce((e ->> 'pts')::numeric, 0); v_max := v_max + coalesce((e ->> 'max')::numeric, 0);
    if (e ->> 'ok')::boolean then v_corr := v_corr + 1; end if;
  end loop;
  v_sc := case when v_max > 0 then round(v_pts * 100.0 / v_max, 2) else 0 end;
  v_th := coalesce(public.lab_setting('star_thresholds'), '[60,75,90]'::jsonb);
  v_pass := coalesce((public.lab_setting('pass_score') #>> '{}')::int, 75);
  update public.lab_attempts set answers = v_res, points = v_pts, max_points = v_max, correct_count = v_corr, score = v_sc, passed = v_sc >= v_pass,
         stars = case when v_sc >= (v_th ->> 2)::numeric then 3 when v_sc >= (v_th ->> 1)::numeric then 2 when v_sc >= (v_th ->> 0)::numeric then 1 else 0 end,
         needs_review = case when p_done then false else needs_review end,
         reviewed_by = case when p_done then v_name else reviewed_by end, reviewed_at = case when p_done then now() else reviewed_at end
   where id = a.id;
  return public.lab_admin_attempt(p_token, a.id);
end $$;

create or replace function public.lab_admin_scores(p_token uuid, p_f jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_wave bigint := nullif(p_f ->> 'wave_id', '')::bigint; v_kelas int := nullif(p_f ->> 'kelas', '')::int;
  v_q text := nullif(trim(p_f ->> 'q'), ''); v_lang text := nullif(p_f ->> 'lang', ''); v_level int := nullif(p_f ->> 'level', '')::int;
  v_kind text := nullif(p_f ->> 'kind', ''); v_from date := nullif(p_f ->> 'from', '')::date; v_to date := nullif(p_f ->> 'to', '')::date;
  v_track text := nullif(p_f ->> 'track', ''); v_sk text := nullif(p_f ->> 'skind', '');
begin
  perform public.lab_aid(p_token);
  return (select coalesce(jsonb_agg(to_jsonb(t) order by t.submitted_at desc), '[]'::jsonb) from (
    select a.id, a.student_id, a.submitted_at, s.stambuk, s.stambuk2, s.full_name, s.kind as skind, s.kelas, s.rombel, s.thn, a.kind, a.track, a.lang, a.level,
           a.unit_id, u.seq, u.title, a.correct_count, a.total, a.points, a.max_points, a.score, a.stars, a.passed, a.duration_sec, a.needs_review, a.reviewed_at
    from public.lab_attempts a join public.lab_students s on s.id = a.student_id left join public.lab_units u on u.id = a.unit_id
    where a.status = 'submitted' and s.kind <> 'admin'
      and (v_wave is null or exists (select 1 from public.lab_wave_members m where m.wave_id = v_wave and m.student_id = a.student_id))
      and (v_kelas is null or s.kelas = v_kelas) and (v_sk is null or s.kind = v_sk)
      and (v_q is null or s.full_name ilike '%' || v_q || '%' or s.stambuk ilike '%' || v_q || '%' or coalesce(s.stambuk2, '') ilike '%' || v_q || '%')
      and (v_lang is null or a.lang = v_lang) and (v_level is null or a.level = v_level) and (v_kind is null or a.kind = v_kind)
      and (v_track is null or a.track = v_track)
      and (v_from is null or (a.submitted_at at time zone 'Asia/Jakarta')::date >= v_from)
      and (v_to is null or (a.submitted_at at time zone 'Asia/Jakarta')::date <= v_to)
    order by a.submitted_at desc limit 10000) t);
end $$;

-- laporan & evaluasi (filter: wave, lang, track, skind, kelas, from, to)
drop function if exists public.lab_admin_report(uuid, bigint, text, date, date);
create or replace function public.lab_admin_report(p_token uuid, p_f jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_pass int := coalesce((public.lab_setting('pass_score') #>> '{}')::int, 75); r jsonb; v_wname text;
  p_wave bigint := nullif(p_f ->> 'wave', '')::bigint; p_lang text := nullif(p_f ->> 'lang', ''); p_track text := nullif(p_f ->> 'track', '');
  p_sk text := coalesce(nullif(p_f ->> 'skind', ''), 'santri'); p_kelas int := nullif(p_f ->> 'kelas', '')::int;
  p_from date := nullif(p_f ->> 'from', '')::date; p_to date := nullif(p_f ->> 'to', '')::date;
begin
  perform public.lab_aid(p_token);
  if p_wave is not null then select name into v_wname from public.lab_waves where id = p_wave; end if;
  with ps as (
    select s.id, s.stambuk, s.full_name, s.kelas, s.rombel, s.xp from public.lab_students s
    where s.active and s.kind = p_sk and (p_kelas is null or s.kelas = p_kelas)
      and (p_wave is null or exists (select 1 from public.lab_wave_members m where m.wave_id = p_wave and m.student_id = s.id))
  ), aa as (
    select a.* from public.lab_attempts a join ps on ps.id = a.student_id
    where a.status = 'submitted' and (p_lang is null or a.lang = p_lang) and (p_track is null or a.track = p_track)
      and (p_from is null or (a.submitted_at at time zone 'Asia/Jakarta')::date >= p_from)
      and (p_to is null or (a.submitted_at at time zone 'Asia/Jakarta')::date <= p_to)
  ), an as (
    select aa.id as attempt_id, aa.student_id, (e ->> 'q')::bigint as qid, coalesce((e ->> 'ok')::boolean, false) as ok,
           coalesce((e ->> 'pts')::numeric, 0) as pts, coalesce((e ->> 'max')::numeric, 1) as mx
    from aa cross join lateral jsonb_array_elements(coalesce(aa.answers, '[]'::jsonb)) e
  ), fl as (
    select student_id, (array_agg(score order by submitted_at))[1] as f, (array_agg(score order by submitted_at desc))[1] as l, count(*) as n from aa group by student_id
  ), pu as (
    select a.student_id, a.track, a.lang, count(distinct a.unit_id) as passed_units, max(u.level) as top_level
    from public.lab_attempts a join ps on ps.id = a.student_id join public.lab_units u on u.id = a.unit_id
    where a.status = 'submitted' and a.kind = 'unit' and a.passed group by a.student_id, a.track, a.lang
  )
  select jsonb_build_object(
    'meta', jsonb_build_object('wave_name', v_wname, 'lang', p_lang, 'track', p_track, 'skind', p_sk, 'kelas', p_kelas,
             'from', coalesce(p_from, (select min((submitted_at at time zone 'Asia/Jakarta')::date) from aa)),
             'to', coalesce(p_to, public.lab_today()), 'generated_at', now(), 'pass_score', v_pass),
    'summary', jsonb_build_object(
       'participants', (select count(*) from ps), 'active', (select count(distinct student_id) from aa), 'attempts', (select count(*) from aa),
       'avg', (select round(avg(score), 1) from aa),
       'avg_istima', (select round(avg(score), 1) from aa where track = 'istima'), 'avg_imla', (select round(avg(score), 1) from aa where track = 'imla'),
       'pass_rate', (select round(100.0 * count(*) filter (where passed) / nullif(count(*), 0), 0) from aa),
       'units_per_active', (select round((count(distinct (student_id, unit_id)) filter (where kind = 'unit'))::numeric / nullif(count(distinct student_id), 0), 1) from aa),
       'review_pending', (select count(*) from aa where needs_review),
       'improvement', (select round(avg(l - f), 1) from fl where n >= 2)),
    'distribution', (select jsonb_agg(jsonb_build_object('band', b.band, 'n', (select count(*) from aa where aa.score >= b.lo and aa.score < b.hi)) order by b.lo)
                     from (values ('0–59', 0, 60), ('60–74', 60, 75), ('75–89', 75, 90), ('90–100', 90, 101)) as b(band, lo, hi)),
    'per_level', (select coalesce(jsonb_agg(to_jsonb(t) order by t.track, t.lang, t.level), '[]'::jsonb) from (
        select aa.track, aa.lang, aa.level, count(distinct aa.student_id) as students, count(*) as attempts, round(avg(aa.score), 1) as "avg",
               round(100.0 * count(*) filter (where aa.passed) / count(*), 0) as pass_rate
        from aa group by aa.track, aa.lang, aa.level) t),
    'reach', (select coalesce(jsonb_agg(to_jsonb(t) order by t.track, t.lang, t.top_level), '[]'::jsonb) from (
        select track, lang, top_level, count(*) as students from pu group by track, lang, top_level) t),
    'per_unit', (select coalesce(jsonb_agg(to_jsonb(t) order by t.track, t.lang, t.level, t.seq), '[]'::jsonb) from (
        select u.track, u.lang, u.level, u.seq, u.title, count(distinct aa.student_id) as students, count(*) as attempts, round(avg(aa.score), 1) as "avg",
               round(100.0 * count(*) filter (where aa.passed) / count(*), 0) as pass_rate
        from aa join public.lab_units u on u.id = aa.unit_id where aa.kind = 'unit'
        group by u.id, u.track, u.lang, u.level, u.seq, u.title) t),
    'per_skill', (select coalesce(jsonb_agg(to_jsonb(t) order by t.skill), '[]'::jsonb) from (
        select q.skill, count(*) as total, count(*) filter (where an.ok) as correct, round(100.0 * sum(an.pts) / nullif(sum(an.mx), 0), 0) as pct
        from an join public.lab_questions q on q.id = an.qid group by q.skill) t),
    'per_qtype', (select coalesce(jsonb_agg(to_jsonb(t) order by t.qtype), '[]'::jsonb) from (
        select q.qtype, count(*) as total, round(100.0 * sum(an.pts) / nullif(sum(an.mx), 0), 0) as pct
        from an join public.lab_questions q on q.id = an.qid group by q.qtype) t),
    'hardest', (select coalesce(jsonb_agg(to_jsonb(t) order by t.pct, t.responses desc), '[]'::jsonb) from (
        select u.track, u.lang, u.level, u.seq, q.qtype, coalesce(nullif(q.prompt, ''), q.model_answer) as prompt, count(*) as responses,
               round(100.0 * sum(an.pts) / nullif(sum(an.mx), 0), 0) as pct
        from an join public.lab_questions q on q.id = an.qid join public.lab_units u on u.id = q.unit_id
        group by q.id, u.track, u.lang, u.level, u.seq, q.qtype, q.prompt, q.model_answer having count(*) >= 3
        order by 8, 7 desc limit 12) t),
    'per_student', (select coalesce(jsonb_agg(to_jsonb(t) order by t."avg" desc nulls last, t.full_name), '[]'::jsonb) from (
        select ps.stambuk, ps.full_name, ps.kelas, ps.rombel, count(aa.id) as attempts,
               count(distinct aa.unit_id) filter (where aa.kind = 'unit') as units, round(avg(aa.score), 1) as "avg",
               round(avg(aa.score) filter (where aa.track = 'istima'), 1) as avg_istima, round(avg(aa.score) filter (where aa.track = 'imla'), 1) as avg_imla,
               max(aa.score) as best, ps.xp, fl.f as "first", fl.l as "last",
               (select top_level from pu where pu.student_id = ps.id and pu.track = 'istima' and pu.lang = 'ar') as lvl_ar,
               (select passed_units from pu where pu.student_id = ps.id and pu.track = 'istima' and pu.lang = 'ar') as st_ar,
               (select top_level from pu where pu.student_id = ps.id and pu.track = 'istima' and pu.lang = 'en') as lvl_en,
               (select passed_units from pu where pu.student_id = ps.id and pu.track = 'istima' and pu.lang = 'en') as st_en,
               (select top_level from pu where pu.student_id = ps.id and pu.track = 'imla') as lvl_imla,
               (select passed_units from pu where pu.student_id = ps.id and pu.track = 'imla') as st_imla
        from ps left join aa on aa.student_id = ps.id left join fl on fl.student_id = ps.id
        group by ps.id, ps.stambuk, ps.full_name, ps.kelas, ps.rombel, ps.xp, fl.f, fl.l) t)
  ) into r;
  return r;
end $$;

-- ekspor data mentah
create or replace function public.lab_admin_export(p_token uuid, p_what text, p_f jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_from date := nullif(p_f ->> 'from', '')::date; v_to date := nullif(p_f ->> 'to', '')::date;
begin
  perform public.lab_aid(p_token);
  if p_what = 'students' then
    return (select coalesce(jsonb_agg(to_jsonb(t) order by t.jenis, t.kelas nulls last, t.nama), '[]'::jsonb) from (
      select s.kind as jenis, s.stambuk, s.stambuk2, s.full_name as nama, s.kelas, s.rombel, s.absen, s.thn, s.bagian, s.username, s.origin as asal,
             s.gender, s.room as kamar, s.active as aktif, s.activated_at as aktivasi, s.last_active as terakhir_aktif, s.xp, s.streak_weeks as pekan_beruntun,
             s.unlocked_ar as buka_manual_ar, s.unlocked_en as buka_manual_en,
             (select count(distinct a.unit_id) from public.lab_attempts a where a.student_id = s.id and a.passed and a.kind = 'unit' and a.track = 'istima' and a.lang = 'ar') as stage_lulus_istima_ar,
             (select max(a.level) from public.lab_attempts a where a.student_id = s.id and a.passed and a.kind = 'unit' and a.track = 'istima' and a.lang = 'ar') as level_istima_ar,
             (select count(distinct a.unit_id) from public.lab_attempts a where a.student_id = s.id and a.passed and a.kind = 'unit' and a.track = 'imla') as stage_lulus_imla,
             (select max(a.level) from public.lab_attempts a where a.student_id = s.id and a.passed and a.kind = 'unit' and a.track = 'imla') as level_imla,
             (select count(distinct a.unit_id) from public.lab_attempts a where a.student_id = s.id and a.passed and a.kind = 'unit' and a.track = 'istima' and a.lang = 'en') as stage_lulus_istima_en,
             (select max(a.level) from public.lab_attempts a where a.student_id = s.id and a.passed and a.kind = 'unit' and a.track = 'istima' and a.lang = 'en') as level_istima_en,
             (select count(*) from public.lab_attempts a where a.student_id = s.id and a.status = 'submitted') as pengerjaan,
             (select round(avg(a.score), 1) from public.lab_attempts a where a.student_id = s.id and a.status = 'submitted') as rata_rata,
             (select string_agg(w.name, ', ') from public.lab_wave_members m join public.lab_waves w on w.id = m.wave_id where m.student_id = s.id) as gelombang
      from public.lab_students s where s.kind <> 'admin') t);
  elsif p_what = 'attempts' then
    return (select coalesce(jsonb_agg(to_jsonb(t) order by t.waktu desc), '[]'::jsonb) from (
      select a.id as attempt_id, a.submitted_at as waktu, s.kind as jenis_peserta, s.stambuk, s.stambuk2, s.full_name as nama, s.kelas, s.rombel, s.thn,
             a.track as jalur, a.kind as jenis, a.lang as bahasa, a.level, u.seq as stage, u.title as materi, a.correct_count as benar, a.total as jumlah_soal,
             a.points as poin, a.max_points as poin_maks, a.score as nilai, a.stars as bintang, a.passed as lulus, a.xp_earned as xp, a.duration_sec as durasi_detik,
             a.needs_review as perlu_koreksi, a.reviewed_by as dikoreksi_oleh, a.reviewed_at as dikoreksi_pada
      from public.lab_attempts a join public.lab_students s on s.id = a.student_id left join public.lab_units u on u.id = a.unit_id
      where a.status = 'submitted' and s.kind <> 'admin'
        and (v_from is null or (a.submitted_at at time zone 'Asia/Jakarta')::date >= v_from) and (v_to is null or (a.submitted_at at time zone 'Asia/Jakarta')::date <= v_to)
      limit 100000) t);
  elsif p_what = 'answers' then
    return (select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from (
      select a.id as attempt_id, a.submitted_at as waktu, s.stambuk, s.full_name as nama, s.kelas, a.track as jalur, a.lang as bahasa, a.level, u.seq as stage,
             q.id as soal_id, q.seq as no_soal, q.qtype as tipe, q.skill as kategori, left(coalesce(nullif(q.prompt, ''), q.model_answer), 300) as soal,
             case when q.qtype = 'mcq' then (case when (e ->> 'a') ~ '^\d+$' then q.options ->> ((e ->> 'a')::int) end) else e ->> 'a' end as jawaban,
             case when q.qtype = 'mcq' then q.options ->> q.correct else replace(q.model_answer, '|', ' ') end as kunci,
             (e ->> 'pts')::numeric as poin, (e ->> 'max')::numeric as poin_maks, (e ->> 'ok')::boolean as benar, e ->> 'tchr' as catatan_ustadz
      from public.lab_attempts a join public.lab_students s on s.id = a.student_id
      cross join lateral jsonb_array_elements(coalesce(a.answers, '[]'::jsonb)) e
      join public.lab_questions q on q.id = (e ->> 'q')::bigint left join public.lab_units u on u.id = a.unit_id
      where a.status = 'submitted' and s.kind <> 'admin'
        and (v_from is null or (a.submitted_at at time zone 'Asia/Jakarta')::date >= v_from) and (v_to is null or (a.submitted_at at time zone 'Asia/Jakarta')::date <= v_to)
      limit 200000) t);
  elsif p_what = 'questions' then
    return (select coalesce(jsonb_agg(to_jsonb(t) order by t.jalur, t.bahasa, t.level, t.stage, t.no_soal), '[]'::jsonb) from (
      select u.track as jalur, u.lang as bahasa, u.level, u.seq as stage, u.title as materi, u.published as tampil, q.id as soal_id, q.seq as no_soal,
             q.qtype as tipe, q.skill as kategori, q.points as poin, q.prompt as soal, q.prompt_id as arti_soal,
             (select string_agg(x, ' | ') from jsonb_array_elements_text(q.options) x) as pilihan, q.correct + 1 as kunci_pilihan,
             q.model_answer as jawaban_model, q.accept::text as aturan_nilai, q.objective as tujuan, q.hint as petunjuk, q.explanation as pembahasan
      from public.lab_questions q join public.lab_units u on u.id = q.unit_id) t);
  elsif p_what = 'units' then
    return (select coalesce(jsonb_agg(to_jsonb(t) order by t.jalur, t.bahasa, t.level, t.stage), '[]'::jsonb) from (
      select u.id, u.track as jalur, u.lang as bahasa, u.level, u.seq as stage, u.title as judul, u.title_id as judul_id, u.published as tampil,
             u.source_name as sumber, u.source_url as tautan_sumber, coalesce(u.video_path, u.video_url) as media, (u.transcript is not null) as ada_teks,
             (select count(*) from public.lab_questions q where q.unit_id = u.id) as soal,
             (select string_agg(v ->> 'term' || ' = ' || coalesce(v ->> 'meaning', ''), '; ') from jsonb_array_elements(u.vocab) v) as mufradat
      from public.lab_units u) t);
  elsif p_what = 'translations' then
    return (select coalesce(jsonb_agg(to_jsonb(t) order by t.waktu desc), '[]'::jsonb) from (
      select t.used_at as waktu, s.stambuk, s.full_name as nama, s.kelas, u.level, u.seq as stage, u.title as materi, t.question_id as soal_id
      from public.lab_tr_uses t join public.lab_students s on s.id = t.student_id left join public.lab_units u on u.id = t.unit_id) t);
  elsif p_what = 'badges' then
    return (select coalesce(jsonb_agg(to_jsonb(t) order by t.waktu desc), '[]'::jsonb) from (
      select b.earned_at as waktu, s.stambuk, s.full_name as nama, s.kind as jenis, s.kelas, b.code as lencana
      from public.lab_badges b join public.lab_students s on s.id = b.student_id where s.kind <> 'admin') t);
  elsif p_what = 'waves' then
    return (select coalesce(jsonb_agg(to_jsonb(t) order by t.gelombang, t.nama), '[]'::jsonb) from (
      select w.name as gelombang, w.lang as bahasa, w.start_date as mulai, w.end_date as selesai, w.active as aktif, s.stambuk, s.full_name as nama, s.kelas, m.joined_at as bergabung
      from public.lab_waves w left join public.lab_wave_members m on m.wave_id = w.id left join public.lab_students s on s.id = m.student_id) t);
  elsif p_what = 'schedules' then
    return (select coalesce(jsonb_agg(to_jsonb(t) order by t.mulai), '[]'::jsonb) from (
      select sc.title as judul, sc.kind as jenis, sc.lang as bahasa, sc.level, sc.kelas, sc.room as ruang, sc.starts_at as mulai, sc.ends_at as selesai, sc.notes as catatan,
             (select name from public.lab_waves w where w.id = sc.wave_id) as gelombang
      from public.lab_schedules sc) t);
  end if;
  raise exception 'BAD_DATA';
end $$;

create or replace function public.lab_admin_student_detail(p_token uuid, p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s public.lab_students;
begin
  perform public.lab_aid(p_token);
  select * into s from public.lab_students where id = p_id;
  if not found then raise exception 'NOT_FOUND'; end if;
  return jsonb_build_object(
    'student', to_jsonb(s) - 'password_hash',
    'attempts', (select coalesce(jsonb_agg(to_jsonb(t) order by t.submitted_at desc), '[]'::jsonb) from (
        select a.id, a.submitted_at, a.kind, a.track, a.lang, a.level, a.unit_id, u.seq, u.title, a.correct_count, a.total, a.points, a.max_points,
               a.score, a.stars, a.passed, a.duration_sec, a.needs_review, a.reviewed_at
        from public.lab_attempts a left join public.lab_units u on u.id = a.unit_id
        where a.student_id = p_id and a.status = 'submitted') t),
    'state', jsonb_build_object('ar', public.lab_unlock_state(p_id, 'istima', 'ar'), 'imla', public.lab_unlock_state(p_id, 'imla', 'ar'),
                                'en', public.lab_unlock_state(p_id, 'istima', 'en')),
    'skills', (select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from (
        select q.skill, count(*) as total, round(100.0 * sum(coalesce((e ->> 'pts')::numeric, 0)) / nullif(sum(coalesce((e ->> 'max')::numeric, 1)), 0), 0) as pct
        from public.lab_attempts a cross join lateral jsonb_array_elements(coalesce(a.answers, '[]'::jsonb)) e
        join public.lab_questions q on q.id = (e ->> 'q')::bigint
        where a.student_id = p_id and a.status = 'submitted' group by q.skill) t),
    'waves', (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'name', w.name) order by w.name), '[]'::jsonb)
              from public.lab_wave_members m join public.lab_waves w on w.id = m.wave_id where m.student_id = p_id),
    'badges', (select coalesce(jsonb_agg(jsonb_build_object('code', b.code, 'earned_at', b.earned_at) order by b.earned_at), '[]'::jsonb)
               from public.lab_badges b where b.student_id = p_id));
end $$;

-- pratinjau aplikasi santri sebagai admin/guru (akun bayangan, semua level terbuka, tidak masuk laporan)
create or replace function public.lab_admin_student_session(p_token uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_aid uuid := public.lab_aid(p_token); ad public.lab_admins; v uuid;
begin
  select * into ad from public.lab_admins where id = v_aid;
  select id into v from public.lab_students where kind = 'admin' and stambuk = 'admin:' || ad.username;
  if v is null then
    insert into public.lab_students(kind, stambuk, full_name, origin, unlocked_ar, unlocked_en)
    values ('admin', 'admin:' || ad.username, ad.full_name, 'Panel admin', 6, 6) returning id into v;
  end if;
  return public.lab_new_session(v);
end $$;

create or replace function public.lab_admin_save_settings(p_token uuid, p_data jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare k text;
begin
  perform public.lab_aid(p_token, true);
  for k in select jsonb_object_keys(coalesce(p_data, '{}'::jsonb)) loop
    if k = any (array['app_name', 'institution', 'pass_score', 'exam_questions', 'star_thresholds', 'exam_time_sec', 'translate_quota',
                      'allow_register', 'imla_plays', 'imla_rate']) and jsonb_typeof(p_data -> k) <> 'null' then
      insert into public.lab_settings(key, value, updated_at) values (k, p_data -> k, now())
      on conflict (key) do update set value = excluded.value, updated_at = now();
    end if;
  end loop;
  return public.lab_admin_settings(p_token);
end $$;

create or replace function public.lab_admin_dashboard(p_token uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  perform public.lab_aid(p_token);
  with pu as (
    select a.student_id, a.track, a.lang, max(u.level) as top_level
    from public.lab_attempts a join public.lab_units u on u.id = a.unit_id join public.lab_students s on s.id = a.student_id
    where a.status = 'submitted' and a.kind = 'unit' and a.passed and s.kind = 'santri' and s.active group by 1, 2, 3)
  select jsonb_build_object(
    'students_total', (select count(*) from public.lab_students where active and kind = 'santri'),
    'guru_total', (select count(*) from public.lab_students where active and kind = 'guru'),
    'umum_total', (select count(*) from public.lab_students where active and kind = 'umum'),
    'students_activated', (select count(*) from public.lab_students where active and kind = 'santri' and activated_at is not null),
    'active_7d', (select count(distinct student_id) from public.lab_attempts a join public.lab_students s on s.id = a.student_id where s.kind <> 'admin' and a.status = 'submitted' and a.submitted_at >= now() - interval '7 days'),
    'attempts_today', (select count(*) from public.lab_attempts where status = 'submitted' and (submitted_at at time zone 'Asia/Jakarta')::date = public.lab_today()),
    'attempts_7d', (select count(*) from public.lab_attempts where status = 'submitted' and submitted_at >= now() - interval '7 days'),
    'imla_7d', (select count(*) from public.lab_attempts where status = 'submitted' and track = 'imla' and submitted_at >= now() - interval '7 days'),
    'avg_7d', (select round(avg(score), 1) from public.lab_attempts where status = 'submitted' and submitted_at >= now() - interval '7 days'),
    'pass_rate_7d', (select round(100.0 * count(*) filter (where passed) / nullif(count(*), 0), 0) from public.lab_attempts where status = 'submitted' and submitted_at >= now() - interval '7 days'),
    'review_pending', (select count(*) from public.lab_attempts where needs_review),
    'activity', (select jsonb_agg(jsonb_build_object('d', x.d, 'n', (select count(*) from public.lab_attempts a where a.status = 'submitted' and (a.submitted_at at time zone 'Asia/Jakarta')::date = x.d)) order by x.d)
                 from (select public.lab_today() - i as d from generate_series(0, 13) i) x),
    'reach', jsonb_build_object(
        'ar', (select coalesce(jsonb_object_agg(top_level::text, c), '{}'::jsonb) from (select top_level, count(*) c from pu where track = 'istima' and lang = 'ar' group by 1) z),
        'imla', (select coalesce(jsonb_object_agg(top_level::text, c), '{}'::jsonb) from (select top_level, count(*) c from pu where track = 'imla' group by 1) z),
        'en', (select coalesce(jsonb_object_agg(top_level::text, c), '{}'::jsonb) from (select top_level, count(*) c from pu where track = 'istima' and lang = 'en' group by 1) z)),
    'top', (select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from (select full_name, kelas, rombel, kind, xp from public.lab_students where active and kind <> 'admin' and xp > 0 order by xp desc limit 5) t),
    'attention', (select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from (
        select s.id, s.full_name, s.kelas, round(avg(a.score), 1) as "avg" from public.lab_students s
        join public.lab_attempts a on a.student_id = s.id and a.status = 'submitted'
        where s.active and s.kind <> 'admin' group by s.id, s.full_name, s.kelas having count(*) >= 2 and avg(a.score) < 60 order by avg(a.score) limit 8) t),
    'recent', (select coalesce(jsonb_agg(to_jsonb(t) order by t.submitted_at desc), '[]'::jsonb) from (
        select a.submitted_at, s.full_name, s.kelas, s.kind as skind, a.kind, a.track, a.lang, a.level, a.score, u.title, u.seq
        from public.lab_attempts a join public.lab_students s on s.id = a.student_id left join public.lab_units u on u.id = a.unit_id
        where a.status = 'submitted' and s.kind <> 'admin' order by a.submitted_at desc limit 10) t),
    'storage_bytes', (select coalesce(sum((metadata ->> 'size')::bigint), 0) from storage.objects where bucket_id = 'lab-videos'),
    'units_total', (select count(*) from public.lab_units where published),
    'units_imla', (select count(*) from public.lab_units where published and track = 'imla'),
    'units_without_video', (select count(*) from public.lab_units where published and track = 'istima' and video_path is null and video_url is null and transcript is null),
    'questions_total', (select count(*) from public.lab_questions q join public.lab_units u on u.id = q.unit_id where u.published)
  ) into r;
  return r;
end $$;

-- daftar peserta: sembunyikan akun bayangan admin
do $$
declare d text;
begin
  select pg_get_functiondef('public.lab_admin_students(uuid, text, integer, bigint, text)'::regprocedure) into d;
  if position($r$s.kind <> 'admin'$r$ in d) = 0 then
    d := regexp_replace(d, 'from public\.lab_students s\s+where \(', $r$from public.lab_students s where s.kind <> 'admin' and ($r$, '');
    execute d;
  end if;
end $$;

-- ---------- hak akses ----------
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname like 'lab\_admin\_%' loop
    execute format('revoke execute on function %s from public', f.sig);
    execute format('grant execute on function %s to anon, authenticated, service_role', f.sig);
  end loop;
end $$;
grant execute on function public.lab_course_map(uuid, text, text), public.lab_start(uuid, text, bigint, text, integer, integer),
  public.lab_check_item(uuid, uuid, bigint, text), public.lab_submit(uuid, uuid, jsonb, integer), public.lab_attempt_review(uuid, uuid),
  public.lab_history(uuid, integer), public.lab_register(jsonb), public.lab_public_info(), public.lab_me(uuid)
  to anon, authenticated, service_role;
revoke execute on function public.lab_unlock_state(uuid, text, text), public.lab_unit_open(uuid, bigint), public.lab_progress_brief(uuid, text, text),
  public.lab_review_json(uuid), public.lab_grade(public.lab_questions, jsonb, text) from public, anon, authenticated;

-- level awal tidak lagi ditentukan kelas: semua mulai dari Mubtadi' 1 (stage terbuka mengikuti aturan)
create or replace function public.lab_level_for_kelas(k integer) returns smallint language sql immutable set search_path = public as $$ select 0::smallint $$;
do $$
declare d text;
begin
  select pg_get_functiondef('public.lab_admin_save_student(uuid, jsonb)'::regprocedure) into d;
  d := replace(d, $r$when kd = 'guru' then 3 else 1 end$r$, $r$else 0 end$r$);
  execute d;
  select pg_get_functiondef('public.lab_admin_import_guru(uuid, jsonb)'::regprocedure) into d;
  d := replace(d, $r$nullif(trim(r ->> 'origin'), ''), 3, 3)$r$, $r$nullif(trim(r ->> 'origin'), ''), 0, 0)$r$);
  execute d;
end $$;
-- Mukhtabar Istima' v2 — bagian 4: penerap isi materi (peta 6 level × 5 stage, stage baru, soal ketik, Imla')
create or replace function public.lab_v2_add_q(p_uid bigint, p_qs jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare q jsonb; s int; n int := 0;
begin
  select coalesce(max(seq), 0) into s from public.lab_questions where unit_id = p_uid;
  for q in select value from jsonb_array_elements(coalesce(p_qs, '[]'::jsonb)) loop
    s := s + 1; n := n + 1;
    insert into public.lab_questions(unit_id, seq, qtype, prompt, options, correct, skill, explanation, objective, hint, model_answer, accept, points, prompt_id, options_id)
    values (p_uid, s, q ->> 'qtype', q ->> 'prompt', coalesce(q -> 'options', '[]'::jsonb), nullif(q ->> 'correct', '')::smallint, q ->> 'skill',
            q ->> 'explanation', q ->> 'objective', q ->> 'hint', q ->> 'model_answer',
            case when jsonb_typeof(q -> 'accept') in ('array', 'object') then q -> 'accept' end,
            coalesce(nullif(q ->> 'points', '')::numeric, 1), q ->> 'prompt_id',
            case when jsonb_typeof(q -> 'options_id') = 'array' then q -> 'options_id' end);
  end loop;
  return n;
end $$;

create or replace function public.lab_v2_apply(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb; u jsonb; uid bigint; ids bigint[]; lic text; n_new int := 0; n_add int := 0; n_q int := 0;
begin
  select array_agg((x ->> 0)::bigint) into ids from jsonb_array_elements(p -> 'map') x;
  update public.lab_units set seq = seq + 1000 where id = any(ids) and seq < 100;
  for r in select value from jsonb_array_elements(p -> 'map') loop
    update public.lab_units set track = 'istima', level = (r ->> 1)::int, seq = (r ->> 2)::int, published = (r ->> 3)::boolean, updated_at = now()
     where id = (r ->> 0)::bigint;
  end loop;
  select license_note into lic from public.lab_units where id = 17;
  for u in select value from jsonb_array_elements(p -> 'units') loop
    select id into uid from public.lab_units where track = u ->> 'track' and lang = u ->> 'lang' and level = (u ->> 'level')::int and seq = (u ->> 'seq')::int;
    if uid is null then
      insert into public.lab_units(track, lang, level, seq, title, title_id, summary, guide, transcript, source_name, source_url, license_note, vocab, published, video_url)
      values (u ->> 'track', u ->> 'lang', (u ->> 'level')::int, (u ->> 'seq')::int, u ->> 'title', u ->> 'title_id', u ->> 'summary', u ->> 'guide', u ->> 'transcript',
              u ->> 'source_name', coalesce(u ->> 'source_url', '-'), case when u ->> 'license_note' = '@AJ' then lic else u ->> 'license_note' end,
              coalesce(u -> 'vocab', '[]'::jsonb), true, u ->> 'video_url')
      returning id into uid;
      n_new := n_new + 1;
      n_q := n_q + public.lab_v2_add_q(uid, u -> 'questions');
    end if;
  end loop;
  for r in select value from jsonb_array_elements(p -> 'add') loop
    uid := (r ->> 'id')::bigint;
    if exists (select 1 from public.lab_units where id = uid) and not exists (select 1 from public.lab_questions where unit_id = uid and qtype <> 'mcq') then
      update public.lab_units set vocab = coalesce(vocab, '[]'::jsonb) || coalesce(r -> 'vocab_add', '[]'::jsonb), updated_at = now() where id = uid;
      n_add := n_add + 1;
      n_q := n_q + public.lab_v2_add_q(uid, r -> 'questions');
    end if;
  end loop;
  -- ungkapan Inggris (lebih dari satu kata) ditandai sebagai ta'bir/idiom
  update public.lab_units set vocab = (select jsonb_agg(case when v ? 'type' then v when (v ->> 'term') like '% %' then v || '{"type":"ibarah"}'::jsonb else v end) from jsonb_array_elements(vocab) v)
   where lang = 'en' and jsonb_array_length(vocab) > 0;
  -- tujuan & petunjuk bawaan untuk pilihan ganda yang belum punya
  update public.lab_questions set
    objective = coalesce(objective, case skill
      when 'gist' then 'Menangkap gagasan utama simakan.' when 'detail' then 'Menangkap informasi rinci (siapa, apa, di mana) dari simakan.'
      when 'vocab' then 'Memahami makna kosakata dan ungkapan dalam konteks simakan.' when 'inference' then 'Menyimpulkan makna tersirat dari simakan.'
      when 'number' then 'Menangkap angka, waktu, dan tanggal dari simakan.' end),
    hint = coalesce(hint, case skill
      when 'gist' then 'Ingat topik yang paling sering dibicarakan dari awal sampai akhir. Abaikan rincian kecil.'
      when 'detail' then 'Cari kata kunci soal (nama, tempat, benda) lalu ingat kalimat di simakan yang memuatnya.'
      when 'vocab' then 'Lihat kata itu di kalimat simakan. Pilih arti yang paling cocok dengan kalimatnya, bukan arti kamus saja.'
      when 'inference' then 'Jawabannya tidak disebut langsung. Pikirkan maksud atau perasaan pembicara dari kata-katanya.'
      when 'number' then 'Fokus pada angka, jam, hari, atau tanggal. Putar ulang dengan kecepatan 0,75× bila perlu.' end)
  where qtype = 'mcq';
  return jsonb_build_object('new_units', n_new, 'updated_units', n_add, 'new_questions', n_q,
    'published', (select jsonb_object_agg(k, c) from (select track || '-' || lang || '-' || level as k, count(*) c from public.lab_units where published group by 1) z));
end $$;
revoke execute on function public.lab_v2_apply(jsonb), public.lab_v2_add_q(bigint, jsonb) from public, anon, authenticated;
