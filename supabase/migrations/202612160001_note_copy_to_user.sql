-- AUTH-04: envoyer une copie indépendante d'une note à un compte existant.
-- Les anciennes lignes note_shares sont conservées, mais ne donnent plus accès
-- aux notes ; aucun historique utilisateur n'est supprimé par cette migration.

do $$
declare
  policy_row record;
begin
  for policy_row in
    select policyname
    from pg_policies
    where schemaname = 'public' and tablename = 'notes'
  loop
    execute format('drop policy %I on public.notes', policy_row.policyname);
  end loop;
end;
$$;

create policy notes_select_own
  on public.notes for select
  using (user_id = auth.uid()::text);

create policy notes_insert_own
  on public.notes for insert
  with check (user_id = auth.uid()::text);

create policy notes_update_own
  on public.notes for update
  using (user_id = auth.uid()::text)
  with check (user_id = auth.uid()::text);

create policy notes_delete_own
  on public.notes for delete
  using (user_id = auth.uid()::text);

drop policy if exists note_shares_select on public.note_shares;
drop policy if exists note_shares_insert on public.note_shares;
drop policy if exists note_shares_delete on public.note_shares;
revoke all on table public.note_shares from anon, authenticated;

drop function if exists public.share_note(text, text, text);
drop function if exists public.transfer_note_ownership(text, text);
drop function if exists public.note_owner_id(text);

create or replace function public.copy_note_to_user(
  p_note_supabase_id text,
  p_recipient_email text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  source_note public.notes%rowtype;
  recipient_id text;
  copied_supabase_id text := gen_random_uuid()::text;
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;

  if p_recipient_email is null or btrim(p_recipient_email) = '' then
    raise exception 'recipient email is required';
  end if;

  select id::text into recipient_id
  from auth.users
  where lower(email) = lower(btrim(p_recipient_email))
  limit 1;

  if recipient_id is null then
    raise exception 'recipient account not found';
  end if;

  if recipient_id = auth.uid()::text then
    raise exception 'cannot send a copy to yourself';
  end if;

  select * into source_note
  from public.notes
  where supabase_id = p_note_supabase_id
    and user_id = auth.uid()::text
    and status <> 'deleted'
  limit 1;

  if not found then
    raise exception 'note not found or not owned by current user';
  end if;

  insert into public.notes
  select (jsonb_populate_record(
    null::public.notes,
    to_jsonb(source_note) || jsonb_build_object(
      'id', gen_random_uuid()::text,
      'supabase_id', copied_supabase_id,
      'user_id', recipient_id,
      'synced', true,
      'status', 'synced',
      'date_sync', now(),
      'date_modification', now(),
      'parents', '[]'::jsonb,
      'enfants', '[]'::jsonb
    )
  )).*;

  return copied_supabase_id;
end;
$$;

revoke all on function public.copy_note_to_user(text, text) from public, anon;
grant execute on function public.copy_note_to_user(text, text) to authenticated;
