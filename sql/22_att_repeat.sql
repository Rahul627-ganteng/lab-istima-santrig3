-- 22: ulangi acara kehadiran ke tanggal lain tanpa impor ulang (peserta disalin, status mulai dari "belum")
create or replace function public.lab_admin_att_repeat(p_token uuid, p_id bigint, p_dates date[])
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_aid uuid := public.lab_aid(p_token); e public.lab_att_events; d date; v_ev bigint; v_new boolean; n int; v_out jsonb := '[]'::jsonb;
begin
  select * into e from public.lab_att_events where id = p_id;
  if not found then raise exception 'NOT_FOUND'; end if;
  if p_dates is null or coalesce(array_length(p_dates, 1), 0) = 0 or array_length(p_dates, 1) > 90 then raise exception 'BAD_DATA'; end if;
  for d in select distinct x from unnest(p_dates) x where x is not null and x <> e.event_date and x between e.event_date - 366 and e.event_date + 366 order by 1 loop
    select id into v_ev from public.lab_att_events x
     where x.event_date = d and x.kind = e.kind and x.title = e.title and coalesce(x.wave_id, 0) = coalesce(e.wave_id, 0) order by id limit 1;
    v_new := v_ev is null;
    if v_new then
      insert into public.lab_att_events(title, kind, event_date, starts, ends, wave_id, place, created_by)
      values (e.title, e.kind, d, e.starts, e.ends, e.wave_id, e.place, v_aid) returning id into v_ev;
    end if;
    insert into public.lab_att(event_id, student_id, hostel, room, src_class, row_no)
      select v_ev, a.student_id, a.hostel, a.room, a.src_class, a.row_no from public.lab_att a where a.event_id = e.id
      on conflict (event_id, student_id) do nothing;
    get diagnostics n = row_count;
    v_out := v_out || jsonb_build_array(jsonb_build_object('date', d, 'id', v_ev, 'new', v_new, 'added', n));
  end loop;
  return jsonb_build_object('source', e.id, 'people', (select count(*) from public.lab_att where event_id = e.id), 'events', v_out);
end $function$;
