CREATE OR REPLACE FUNCTION public.everglow_edit(room text, action text, payload jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  me text := auth.uid()::text;
  g public.everglow_groups;
  ids text[] := array['classic-cozy','winter-wonderland','candy-gingerbread','midnight-starlight','rustic-nordic'];
  idx int;
  tid text;
  t jsonb;
  item text := payload->>'id';
  v jsonb := payload->'value';
  profile jsonb := ((payload->'profile') - 'email'::text) || jsonb_build_object('uid',me);
begin
  if me is null then raise exception 'Silakan masuk kembali.'; end if;
  if room is null or room !~ '^GLOW-[A-Z2-9]{10}$' then raise exception 'Kode grup tidak valid.'; end if;
  if payload is null or jsonb_typeof(payload) <> 'object' or pg_column_size(payload) > 16384 then raise exception 'Data terlalu besar atau tidak valid.'; end if;
  if action in ('create','join') and (jsonb_typeof(payload->'profile') is distinct from 'object' or length(coalesce(payload->'profile'->>'name','')) not between 1 and 80) then raise exception 'Profil tidak valid.'; end if;
  if action in ('ornament','move','remove','gift','ungift') and (item is null or item !~ '^[A-Za-z0-9_-]{1,100}$') then raise exception 'ID tidak valid.'; end if;
  if action in ('ornament','move','gift','settings') and jsonb_typeof(v) is distinct from 'object' then raise exception 'Data tidak valid.'; end if;
  if action in ('ornament','move') and (v ? 'photoData' or (action='move' and v ? 'photoPath')) then raise exception 'Data foto tidak valid.'; end if;
  if action='ornament' and v ? 'photoPath' and v->>'photoPath' <> room || '/' || (payload->>'themeId') || '/' || item || '.jpg' then raise exception 'Lokasi foto tidak valid.'; end if;
  if action='vote' and jsonb_typeof(v) is distinct from 'boolean' then raise exception 'Status kesiapan tidak valid.'; end if;
  if action = 'create' then
    insert into public.everglow_groups(code,members,meta,themes)
    values(room,jsonb_build_object(me,profile), jsonb_build_object(
      'createdBy',me,'code',room,'maxMembers',4,'currentThemeIndex',0,
      'createdAt',floor(extract(epoch from now())*1000),
      'groupName',left(coalesce(nullif(payload->'meta'->>'groupName',''),'Grup Everglow'),32)),
      jsonb_build_object(ids[1],jsonb_build_object('themeId',ids[1],'status','active',
      'lightsMode','twinkle','snowEnabled',true,'topperEnabled',false,'panoramaId','cozy-christmas',
      'ornaments','{}'::jsonb,'gifts','{}'::jsonb,'submitVotes','{}'::jsonb)));

    return false;
  end if;
  select * into g from public.everglow_groups where code=room for update;
  if not found then raise exception 'Kode grup tidak ditemukan.'; end if;
  if action='join' then
    if g.members ? me then return false; end if;
    if (select count(*) from jsonb_object_keys(g.members)) >= 4 then
      raise exception 'Grup sudah berisi empat orang.';
    end if;
    update public.everglow_groups set members=members || jsonb_build_object(me,profile),
      revision=revision+1 where code=room;
    return false;
  end if;
  if not (g.members ? me) then raise exception 'Akses ditolak.'; end if;
  idx := (g.meta->>'currentThemeIndex')::int + 1;
  tid := ids[idx];
  if tid is distinct from payload->>'themeId' then
    if action='finish' then return false; end if;
    raise exception 'Tema sudah berganti.';
  end if;
  t := g.themes->tid;
  if t is null or jsonb_typeof(t) <> 'object' then raise exception 'Tema tidak valid.'; end if;
  if t->>'status'='completed' then return false; end if;
  case action
    when 'ornament' then t := jsonb_set(t,array['ornaments',item],v);
    when 'move' then
      if t->'ornaments' ? item then
        t := jsonb_set(t,array['ornaments',item],(t->'ornaments'->item) || v);
      end if;
    when 'remove' then t := t #- array['ornaments',item];
    when 'gift' then t := jsonb_set(t,array['gifts',item],v);
    when 'ungift' then t := t #- array['gifts',item];
    when 'settings' then
      t := t || (v - (select coalesce(array_agg(k), array[]::text[]) from jsonb_object_keys(v) as keys(k) where k not in ('lightsMode','lightPalette','snowEnabled','topperEnabled','panoramaId')));
    when 'vote' then t := jsonb_set(t,array['submitVotes',me],v);
    when 'finish' then
      if exists (
        select 1 from jsonb_object_keys(g.members) as member(id)
        where t->'submitVotes'->member.id is distinct from 'true'::jsonb
      ) then raise exception 'Semua anggota grup harus siap sebelum tema diselesaikan.'; end if;
      t := t || jsonb_build_object('status','completed','topperEnabled',true,
        'submittedAt',floor(extract(epoch from now())*1000));
      if idx < array_length(ids,1) then
        g.themes := jsonb_set(g.themes,array[ids[idx+1]],jsonb_build_object(
          'themeId',ids[idx+1], 'status','active','lightsMode','twinkle',
          'snowEnabled',true,'topperEnabled',false,'ornaments','{}'::jsonb,
          'gifts','{}'::jsonb,'submitVotes','{}'::jsonb,
          'panoramaId', (array['cozy-christmas','snowy-winter','cozy-christmas','starry-night','warm-cabin'])[idx+1]));
        g.meta := jsonb_set(g.meta,'{currentThemeIndex}',to_jsonb(idx));
      end if;
    else raise exception 'Aksi tidak dikenal.';
  end case;
  update public.everglow_groups set themes=jsonb_set(g.themes,array[tid],t),
    meta=g.meta,revision=revision+1 where code=room;
  return action='vote' and v='true'::jsonb and not exists (
    select 1 from jsonb_object_keys(g.members) as member(id)
    where t->'submitVotes'->member.id is distinct from 'true'::jsonb
  );
end $function$;


-- Hanya anggota terautentikasi boleh memanggil fungsi.
revoke all on function public.everglow_edit(text,text,jsonb) from public, anon;
grant execute on function public.everglow_edit(text,text,jsonb) to authenticated;

-- Diperlukan agar perubahan grup dapat diterima melalui Realtime.
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'everglow_groups') then
    alter publication supabase_realtime add table public.everglow_groups;
  end if;
end $$;
