-- 21: mode ujian terkunci (simulasi & Ujian Patokan) + presentasi panduan materi set latihan

alter table public.lab_attempts add column if not exists lock jsonb;

create or replace function public.lab_lock_log(p_token uuid, p_attempt uuid, p_type text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_sid uuid := public.lab_sid(p_token); v jsonb;
begin
  if p_type is null or p_type not in ('blur', 'tab', 'fs', 'auto') then raise exception 'BAD_PARAMS'; end if;
  update public.lab_attempts a set lock = jsonb_build_object(
      'n', coalesce((a.lock ->> 'n')::int, 0) + case when p_type = 'auto' then 0 else 1 end,
      'auto', coalesce((a.lock ->> 'auto')::boolean, false) or p_type = 'auto',
      'log', case when jsonb_array_length(coalesce(a.lock -> 'log', '[]'::jsonb)) >= 60 then a.lock -> 'log'
                  else coalesce(a.lock -> 'log', '[]'::jsonb) || jsonb_build_array(jsonb_build_object('t', now(), 'k', p_type)) end)
   where a.id = p_attempt and a.student_id = v_sid and a.kind in ('sim', 'bench') and a.status = 'started'
   returning a.lock into v;
  if v is null then raise exception 'ATTEMPT_NOT_FOUND'; end if;
  return jsonb_build_object('n', (v ->> 'n')::int, 'max', coalesce((public.lab_setting('lock_max') #>> '{}')::int, 3));
end $function$;

create or replace function public.lab_present_sets(p_token uuid, p_lang text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare ok boolean := false;
begin
  if p_lang is null or p_lang not in ('ar', 'en') then raise exception 'BAD_PARAMS'; end if;
  begin perform public.lab_aid(p_token); ok := true; exception when others then ok := false; end;
  if not ok then perform public.lab_sid(p_token); end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'level', u.level, 'section', u.section, 'title', u.title, 'title_id', u.title_id,
                 'summary', u.summary, 'guide', u.guide, 'lesson', u.lesson, 'qcount', (select count(*) from public.lab_questions q where q.unit_id = u.id))
                 order by u.level, case u.section when 'listening' then 1 when 'structure' then 2 else 3 end, u.id), '[]'::jsonb)
          from public.lab_units u where u.track = 'prep' and u.lang = p_lang and u.published and u.section is not null);
end $function$;

CREATE OR REPLACE FUNCTION public.lab_public_info()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object('app_name', public.lab_setting('app_name'), 'institution', public.lab_setting('institution'),
    'pass_score', public.lab_setting('pass_score'), 'setup_needed', not exists (select 1 from public.lab_admins),
    'allow_register', coalesce((public.lab_setting('allow_register') #>> '{}')::boolean, true),
    'translate_quota', coalesce((public.lab_setting('translate_quota') #>> '{}')::int, 4),
    'imla_plays', coalesce((public.lab_setting('imla_plays') #>> '{}')::int, 3),
    'gate_sec', coalesce((public.lab_setting('gate_sec') #>> '{}')::int, 45),
    'osk_click', coalesce((public.lab_setting('osk_click') #>> '{}')::boolean, true),
    'sim_time_sec', coalesce((public.lab_setting('sim_time_sec') #>> '{}')::int, 1800),
    'lock_max', coalesce((public.lab_setting('lock_max') #>> '{}')::int, 3))
$function$;

CREATE OR REPLACE FUNCTION public.lab_admin_save_settings(p_token uuid, p_data jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare k text;
begin
  perform public.lab_aid(p_token, true);
  for k in select jsonb_object_keys(coalesce(p_data, '{}'::jsonb)) loop
    if k = any (array['app_name', 'institution', 'pass_score', 'exam_questions', 'star_thresholds', 'exam_time_sec', 'translate_quota',
                      'allow_register', 'imla_plays', 'imla_rate', 'tts_voices', 'gate_sec', 'osk_click', 'sim_time_sec',
                      'cert_place', 'cert_signer1_name', 'cert_signer1_title', 'cert_signer2_name', 'cert_signer2_title', 'profile_photo', 'lock_max'])
       and jsonb_typeof(p_data -> k) <> 'null' then
      insert into public.lab_settings(key, value, updated_at) values (k, p_data -> k, now())
      on conflict (key) do update set value = excluded.value, updated_at = now();
    end if;
  end loop;
  return public.lab_admin_settings(p_token);
end $function$;

CREATE OR REPLACE FUNCTION public.lab_admin_bench(p_token uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform public.lab_aid(p_token);
  return jsonb_build_object(
    'window', public.lab_bench_window(), 'open_ar', public.lab_bench_is_open('ar'), 'open_en', public.lab_bench_is_open('en'), 'now', now(), 'content', public.lab_setting('content_prep19'),
    'review', coalesce((public.lab_setting('bench_review') #>> '{}')::boolean, false), 'time', public.lab_setting('bench_time'),
    'bank', (select jsonb_object_agg(l, (select jsonb_object_agg(s, jsonb_build_object(
                 'bench', (select count(*) from public.lab_questions q join public.lab_units u on u.id = q.unit_id where u.track = 'bench' and u.lang = l and u.published and u.section = s),
                 'practice', (select count(*) from public.lab_questions q join public.lab_units u on u.id = q.unit_id where u.track = 'prep' and u.lang = l and u.published and u.section = s)))
               from unnest(array['listening', 'structure', 'reading']) s)) from unnest(array['ar', 'en']) l),
    'results', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'sid', s.id, 'stambuk', s.stambuk, 'name', s.full_name, 'kelas', coalesce(s.rombel, s.kelas::text),
                   'lang', a.lang, 'status', a.status, 'started_at', a.started_at, 'submitted_at', a.submitted_at, 'duration', a.duration_sec,
                   'total', a.extra -> 'total', 'cefr', a.extra -> 'cefr', 'sections', a.extra -> 'sections', 'meta', a.extra -> 'meta', 'late', a.extra -> 'late',
                   'void', coalesce((a.extra ->> 'void')::boolean, false), 'pool', a.extra -> 'pool', 'draft_at', a.extra -> 'draft' -> 'at', 'lock', a.lock)
                 order by coalesce(a.submitted_at, a.started_at) desc), '[]'::jsonb)
                from (select * from public.lab_attempts where kind = 'bench' order by coalesce(submitted_at, started_at) desc limit 1000) a
                join public.lab_students s on s.id = a.student_id));
end $function$;

CREATE OR REPLACE FUNCTION public.lab_attempt_review(p_token uuid, p_attempt uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_sid uuid := public.lab_sid(p_token); a public.lab_attempts;
begin
  select * into a from public.lab_attempts where id = p_attempt and student_id = v_sid and status = 'submitted';
  if not found then raise exception 'ATTEMPT_NOT_FOUND'; end if;
  return jsonb_build_object('attempt_id', a.id, 'kind', a.kind, 'track', a.track, 'lang', a.lang, 'level', a.level,
    'score', a.score, 'points', a.points, 'max_points', a.max_points, 'correct', a.correct_count, 'total', a.total, 'stars', a.stars,
    'passed', a.passed, 'xp', a.xp_earned, 'submitted_at', a.submitted_at, 'needs_review', a.needs_review, 'reviewed_at', a.reviewed_at, 'extra', a.extra, 'lock', a.lock,
    'unit', (select jsonb_build_object('id', u.id, 'title', u.title, 'seq', u.seq, 'level', u.level, 'track', u.track, 'tts_audio', u.tts_audio, 'section', u.section, 'passage', u.passage) from public.lab_units u where u.id = a.unit_id),
    'transcript', (select transcript from public.lab_units where id = a.unit_id and video_path is null and video_url is null),
    'review', case when a.kind = 'bench' and not coalesce((public.lab_setting('bench_review') #>> '{}')::boolean, false) then null else public.lab_review_json(a.id) end,
    'locked', a.kind = 'bench' and not coalesce((public.lab_setting('bench_review') #>> '{}')::boolean, false),
    'student', (select jsonb_build_object('full_name', s.full_name, 'stambuk', s.stambuk, 'rombel', s.rombel, 'kelas', s.kelas) from public.lab_students s where s.id = a.student_id));
end $function$;

CREATE OR REPLACE FUNCTION public.lab_admin_attempt(p_token uuid, p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a public.lab_attempts;
begin
  perform public.lab_aid(p_token);
  select * into a from public.lab_attempts where id = p_id and status = 'submitted';
  if not found then raise exception 'ATTEMPT_NOT_FOUND'; end if;
  return jsonb_build_object('attempt_id', a.id, 'kind', a.kind, 'track', a.track, 'lang', a.lang, 'level', a.level,
    'score', a.score, 'points', a.points, 'max_points', a.max_points, 'correct', a.correct_count, 'total', a.total, 'stars', a.stars,
    'passed', a.passed, 'submitted_at', a.submitted_at, 'needs_review', a.needs_review, 'reviewed_by', a.reviewed_by, 'reviewed_at', a.reviewed_at, 'lock', a.lock, 'extra', a.extra,
    'full_name', (select full_name from public.lab_students where id = a.student_id),
    'unit', (select jsonb_build_object('id', u.id, 'title', u.title, 'seq', u.seq, 'level', u.level) from public.lab_units u where u.id = a.unit_id),
    'review', public.lab_review_json(a.id));
end $function$;
