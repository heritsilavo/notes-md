-- AUTH-04 : partage et transfert de propriété des notes.
create table if not exists public.note_shares (
  note_supabase_id text not null,
  owner_id text not null,
  shared_with_user_id text not null,
  permission text not null default 'read' check (permission in ('read', 'edit')),
  created_at timestamptz not null default now(),
  primary key (note_supabase_id, shared_with_user_id)
);

create index if not exists note_shares_recipient_idx
  on public.note_shares (shared_with_user_id);

alter table public.note_shares enable row level security;

create or replace function public.note_owner_id(note_id text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select user_id from public.notes where supabase_id = note_id limit 1;
$$;

drop policy if exists notes_select_own on public.notes;
create policy notes_select_own
  on public.notes for select
  using (
    user_id = auth.uid()::text
    or exists (
      select 1 from public.note_shares s
      where s.note_supabase_id = notes.supabase_id
        and s.shared_with_user_id = auth.uid()::text
    )
  );

drop policy if exists notes_update_own on public.notes;
create policy notes_update_own
  on public.notes for update
  using (
    user_id = auth.uid()::text
    or exists (
      select 1 from public.note_shares s
      where s.note_supabase_id = notes.supabase_id
        and s.shared_with_user_id = auth.uid()::text
        and s.permission = 'edit'
    )
  )
  with check (user_id = public.note_owner_id(supabase_id));

drop policy if exists note_shares_select on public.note_shares;
create policy note_shares_select
  on public.note_shares for select
  using (owner_id = auth.uid()::text or shared_with_user_id = auth.uid()::text);

drop policy if exists note_shares_insert on public.note_shares;
create policy note_shares_insert
  on public.note_shares for insert
  with check (owner_id = auth.uid()::text);

drop policy if exists note_shares_delete on public.note_shares;
create policy note_shares_delete
  on public.note_shares for delete
  using (owner_id = auth.uid()::text);

create or replace function public.share_note(
  p_note_supabase_id text,
  p_recipient_email text,
  p_share_permission text default 'read'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  recipient_id text;
begin
  if p_share_permission not in ('read', 'edit') then
    raise exception 'invalid share permission';
  end if;

  if not exists (
    select 1 from public.notes
    where supabase_id = p_note_supabase_id and user_id = auth.uid()::text
  ) then
    raise exception 'only the owner can share this note';
  end if;

  select id::text into recipient_id
  from auth.users
  where lower(email) = lower(p_recipient_email)
  limit 1;

  if recipient_id is null then
    raise exception 'recipient account not found';
  end if;

  insert into public.note_shares(note_supabase_id, owner_id, shared_with_user_id, permission)
  values (p_note_supabase_id, auth.uid()::text, recipient_id, p_share_permission)
  on conflict (note_supabase_id, shared_with_user_id)
  do update set permission = excluded.permission;
end;
$$;

create or replace function public.transfer_note_ownership(
  p_note_supabase_id text,
  p_recipient_email text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  recipient_id text;
begin
  select id::text into recipient_id
  from auth.users
  where lower(email) = lower(p_recipient_email)
  limit 1;

  if recipient_id is null then
    raise exception 'recipient account not found';
  end if;

  update public.notes
  set user_id = recipient_id
  where supabase_id = p_note_supabase_id and user_id = auth.uid()::text;

  if not found then
    raise exception 'only the owner can transfer this note';
  end if;

  delete from public.note_shares where note_supabase_id = p_note_supabase_id;
end;
$$;

revoke all on function public.share_note(text, text, text) from public;
grant execute on function public.share_note(text, text, text) to authenticated;
revoke all on function public.transfer_note_ownership(text, text) from public;
grant execute on function public.transfer_note_ownership(text, text) to authenticated;
