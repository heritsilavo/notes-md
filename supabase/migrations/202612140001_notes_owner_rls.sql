-- La colonne user_id existe déjà dans public.notes et contient l'identifiant
-- Supabase sous forme texte. Les anciennes lignes sans propriétaire restent
-- locales et ne sont pas publiées automatiquement.
alter table public.notes enable row level security;

create index if not exists notes_user_id_idx on public.notes (user_id);

drop policy if exists notes_select_own on public.notes;
create policy notes_select_own
  on public.notes for select
  using (user_id = auth.uid()::text);

drop policy if exists notes_insert_own on public.notes;
create policy notes_insert_own
  on public.notes for insert
  with check (user_id = auth.uid()::text);

drop policy if exists notes_update_own on public.notes;
create policy notes_update_own
  on public.notes for update
  using (user_id = auth.uid()::text)
  with check (user_id = auth.uid()::text);

drop policy if exists notes_delete_own on public.notes;
create policy notes_delete_own
  on public.notes for delete
  using (user_id = auth.uid()::text);
