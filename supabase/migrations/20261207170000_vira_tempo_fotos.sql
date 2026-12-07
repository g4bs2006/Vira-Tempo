-- Foto de perfil (uma por pessoa, a mesma em todos os espaços).
-- Quem vê: a própria pessoa e quem divide algum espaço com ela. Quem muda: só ela.

create table vira_tempo.perfis (
  usuario_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  foto text,
  atualizado_em timestamptz not null default now()
);
comment on table vira_tempo.perfis is 'dados da pessoa que valem em todos os espaços (hoje, a foto: caminho no bucket vira-tempo-fotos).';
create trigger perfis_atualizado_em before update on vira_tempo.perfis
  for each row execute function vira_tempo.tocar_atualizado_em();

-- true se quem chamou divide algum espaço (ativo) com a pessoa
create or replace function vira_tempo.divide_espaco_com(p_usuario uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_usuario = (select auth.uid()) or exists (
    select 1 from vira_tempo.membros a
    join vira_tempo.membros b on b.espaco_id = a.espaco_id
    where a.usuario_id = (select auth.uid()) and a.saiu_em is null
      and b.usuario_id = p_usuario and b.saiu_em is null
  )
$$;
revoke execute on function vira_tempo.divide_espaco_com(uuid) from public, anon;
grant execute on function vira_tempo.divide_espaco_com(uuid) to authenticated, service_role;

alter table vira_tempo.perfis enable row level security;
create policy "perfis: quem divide espaço lê" on vira_tempo.perfis
  for select to authenticated using ((select vira_tempo.divide_espaco_com(usuario_id)));
create policy "perfis: cada um cria o seu" on vira_tempo.perfis
  for insert to authenticated with check (usuario_id = (select auth.uid()));
create policy "perfis: cada um muda o seu" on vira_tempo.perfis
  for update to authenticated using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));
create policy "perfis: cada um apaga o seu" on vira_tempo.perfis
  for delete to authenticated using (usuario_id = (select auth.uid()));
grant select, insert, update, delete on vira_tempo.perfis to authenticated, service_role;

-- Bucket privado: <usuario_id>/foto-<instante>.webp, até 1 MB, só imagem
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vira-tempo-fotos', 'vira-tempo-fotos', false, 1048576, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "vira-tempo-fotos: quem divide espaço vê" on storage.objects
  for select to authenticated using (
    bucket_id = 'vira-tempo-fotos'
    and (select vira_tempo.divide_espaco_com(((storage.foldername(name))[1])::uuid))
  );
create policy "vira-tempo-fotos: cada um põe a sua" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'vira-tempo-fotos' and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "vira-tempo-fotos: cada um troca a sua" on storage.objects
  for update to authenticated using (
    bucket_id = 'vira-tempo-fotos' and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "vira-tempo-fotos: cada um apaga a sua" on storage.objects
  for delete to authenticated using (
    bucket_id = 'vira-tempo-fotos' and (storage.foldername(name))[1] = (select auth.uid())::text
  );
