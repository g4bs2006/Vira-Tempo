-- Espaço compartilhado (decisão 0013, docs/espaco-compartilhado.md).
-- Membros e convites; "é meu espaço" passa a ser "sou membro"; autor nas
-- entradas, responsável nas tarefas, pessoa nas metas e folgas, lembretes e
-- notificações por pessoa.

-- ——— Membros ———

create table vira_tempo.membros (
  espaco_id uuid not null references vira_tempo.espacos (id) on delete cascade,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  papel text not null check (papel in ('dono', 'membro')),
  nome text not null default 'Eu' check (length(nome) between 1 and 40),
  cor text not null default 'lavanda'
    check (cor in ('lavanda', 'azul', 'menta', 'salvia', 'amarelo', 'pessego', 'rosa', 'indigo')),
  entrou_em timestamptz not null default now(),
  saiu_em timestamptz,
  atualizado_em timestamptz not null default now(),
  primary key (espaco_id, usuario_id)
);
comment on table vira_tempo.membros is 'quem é de cada espaço. saiu_em preenchido = não é mais membro (os registros ficam).';
create index membros_usuario on vira_tempo.membros (usuario_id) where saiu_em is null;
create unique index membros_um_dono on vira_tempo.membros (espaco_id) where papel = 'dono' and saiu_em is null;
create trigger membros_atualizado_em before update on vira_tempo.membros
  for each row execute function vira_tempo.tocar_atualizado_em();

-- todo espaço que já existe: o dono vira membro
insert into vira_tempo.membros (espaco_id, usuario_id, papel)
select id, dono_id, 'dono' from vira_tempo.espacos
on conflict do nothing;

-- espaço novo (inclusive o pessoal, criado por meu_espaco): o dono entra como membro
create or replace function vira_tempo.espaco_dono_vira_membro()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into vira_tempo.membros (espaco_id, usuario_id, papel)
  values (new.id, new.dono_id, 'dono')
  on conflict do nothing;
  return new;
end;
$$;
revoke execute on function vira_tempo.espaco_dono_vira_membro() from public, anon, authenticated;
create trigger espacos_dono_vira_membro after insert on vira_tempo.espacos
  for each row execute function vira_tempo.espaco_dono_vira_membro();

-- "é meu espaço" = sou membro ativo. Todas as políticas usam esta função.
create or replace function vira_tempo.eh_meu_espaco(p_espaco_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from vira_tempo.membros m
    where m.espaco_id = p_espaco_id and m.usuario_id = (select auth.uid()) and m.saiu_em is null
  )
$$;
comment on function vira_tempo.eh_meu_espaco(uuid) is 'true se quem chamou é membro ativo do espaço.';

-- true se o usuário é (ou foi) membro do espaço: autor e responsável precisam ser
create or replace function vira_tempo.eh_da_casa(p_espaco_id uuid, p_usuario uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from vira_tempo.membros m where m.espaco_id = p_espaco_id and m.usuario_id = p_usuario
  )
$$;
revoke execute on function vira_tempo.eh_da_casa(uuid, uuid) from public, anon;

alter table vira_tempo.membros enable row level security;
create policy "membros: membros do espaço leem" on vira_tempo.membros
  for select to authenticated using ((select vira_tempo.eh_meu_espaco(espaco_id)));
-- cada um muda o próprio nome e a própria cor; o resto só pelas funções
create policy "membros: cada um muda o seu" on vira_tempo.membros
  for update to authenticated
  using (usuario_id = (select auth.uid()) and saiu_em is null)
  with check (usuario_id = (select auth.uid()));
revoke update on vira_tempo.membros from authenticated;
grant select on vira_tempo.membros to authenticated;
grant update (nome, cor) on vira_tempo.membros to authenticated;

-- espaços: membros leem; criar, renomear e apagar pelas funções (ou o pessoal, por meu_espaco)
drop policy "espacos: dono lê" on vira_tempo.espacos;
-- o dono sempre lê o próprio (meu_espaco cria o pessoal com insert … on conflict,
-- que exige poder ler a linha antes de o gatilho torná-lo membro)
create policy "espacos: dono e membros leem" on vira_tempo.espacos
  for select to authenticated using (dono_id = (select auth.uid()) or (select vira_tempo.eh_meu_espaco(id)));

-- ——— Convites ———

create table vira_tempo.convites (
  id uuid primary key default gen_random_uuid(),
  espaco_id uuid not null references vira_tempo.espacos (id) on delete cascade,
  codigo text not null unique check (codigo ~ '^[A-Z2-9]{6}$'),
  criado_por uuid not null default auth.uid() references auth.users (id) on delete cascade,
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '7 days',
  usado_por uuid references auth.users (id) on delete set null,
  usado_em timestamptz
);
comment on table vira_tempo.convites is 'convite de uso único para entrar num espaço compartilhado; vale 7 dias.';
create index convites_espaco on vira_tempo.convites (espaco_id);
alter table vira_tempo.convites enable row level security;
create policy "convites: dono do espaço lê" on vira_tempo.convites
  for select to authenticated using (
    exists (
      select 1 from vira_tempo.membros m
      where m.espaco_id = convites.espaco_id and m.usuario_id = (select auth.uid())
        and m.papel = 'dono' and m.saiu_em is null
    )
  );
revoke insert, update, delete on vira_tempo.convites from authenticated;

-- ——— Quem fez ———

alter table vira_tempo.entradas add column autor_id uuid references auth.users (id) on delete set null;
update vira_tempo.entradas en set autor_id = e.dono_id from vira_tempo.espacos e where e.id = en.espaco_id;
alter table vira_tempo.entradas alter column autor_id set default auth.uid();
create index entradas_autor on vira_tempo.entradas (autor_id);

alter table vira_tempo.tarefas add column responsavel_id uuid references auth.users (id) on delete set null;
alter table vira_tempo.metas add column pessoa_id uuid references auth.users (id) on delete set null;
comment on column vira_tempo.metas.pessoa_id is 'de quem é a meta; null = da turma toda.';
alter table vira_tempo.folgas add column pessoa_id uuid references auth.users (id) on delete set null;
comment on column vira_tempo.folgas.pessoa_id is 'de quem é a folga; null = da turma toda.';
drop index vira_tempo.folgas_um_por_dia;
create unique index folgas_um_por_dia on vira_tempo.folgas
  (espaco_id, dia, coalesce(pessoa_id, '00000000-0000-0000-0000-000000000000'::uuid)) where not excluida;

-- autor, responsável e pessoa precisam ser da casa
create or replace function vira_tempo.pessoas_da_casa()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v uuid;
begin
  if tg_table_name = 'entradas' then
    v := new.autor_id;
    if tg_op = 'UPDATE' and new.autor_id is not distinct from old.autor_id then v := null; end if;
  elsif tg_table_name = 'tarefas' then
    v := new.responsavel_id;
    if tg_op = 'UPDATE' and new.responsavel_id is not distinct from old.responsavel_id then v := null; end if;
  else
    v := new.pessoa_id;
    if tg_op = 'UPDATE' and new.pessoa_id is not distinct from old.pessoa_id then v := null; end if;
  end if;
  if v is not null and not vira_tempo.eh_da_casa(new.espaco_id, v) then
    raise exception 'essa pessoa não é deste espaço';
  end if;
  return new;
end;
$$;
revoke execute on function vira_tempo.pessoas_da_casa() from public, anon, authenticated;
create trigger entradas_pessoas_da_casa before insert or update on vira_tempo.entradas
  for each row execute function vira_tempo.pessoas_da_casa();
create trigger tarefas_pessoas_da_casa before insert or update on vira_tempo.tarefas
  for each row execute function vira_tempo.pessoas_da_casa();
create trigger metas_pessoas_da_casa before insert or update on vira_tempo.metas
  for each row execute function vira_tempo.pessoas_da_casa();
create trigger folgas_pessoas_da_casa before insert or update on vira_tempo.folgas
  for each row execute function vira_tempo.pessoas_da_casa();

-- ——— Lembretes e notificações: de cada pessoa ———

alter table vira_tempo.lembretes add column usuario_id uuid references auth.users (id) on delete cascade;
update vira_tempo.lembretes l set usuario_id = e.dono_id from vira_tempo.espacos e where e.id = l.espaco_id;
alter table vira_tempo.lembretes alter column usuario_id set default auth.uid();
alter table vira_tempo.lembretes alter column usuario_id set not null;
drop index vira_tempo.lembretes_um_por_espaco;
create unique index lembretes_um_por_pessoa on vira_tempo.lembretes (espaco_id, usuario_id);

alter table vira_tempo.inscricoes_push add column usuario_id uuid references auth.users (id) on delete cascade;
update vira_tempo.inscricoes_push i set usuario_id = e.dono_id from vira_tempo.espacos e where e.id = i.espaco_id;
alter table vira_tempo.inscricoes_push alter column usuario_id set default auth.uid();
alter table vira_tempo.inscricoes_push alter column usuario_id set not null;

do $$
declare t text;
begin
  foreach t in array array['lembretes', 'inscricoes_push'] loop
    execute format('drop policy "%1$s: dono do espaço lê" on vira_tempo.%1$I', t);
    execute format('drop policy "%1$s: dono do espaço cria" on vira_tempo.%1$I', t);
    execute format('drop policy "%1$s: dono do espaço altera" on vira_tempo.%1$I', t);
    execute format('drop policy "%1$s: dono do espaço apaga" on vira_tempo.%1$I', t);
    execute format('create policy "%1$s: cada um lê os seus" on vira_tempo.%1$I for select to authenticated using (usuario_id = (select auth.uid()) and (select vira_tempo.eh_meu_espaco(espaco_id)))', t);
    execute format('create policy "%1$s: cada um cria os seus" on vira_tempo.%1$I for insert to authenticated with check (usuario_id = (select auth.uid()) and (select vira_tempo.eh_meu_espaco(espaco_id)))', t);
    execute format('create policy "%1$s: cada um altera os seus" on vira_tempo.%1$I for update to authenticated using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()) and (select vira_tempo.eh_meu_espaco(espaco_id)))', t);
    execute format('create policy "%1$s: cada um apaga os seus" on vira_tempo.%1$I for delete to authenticated using (usuario_id = (select auth.uid()))', t);
  end loop;
end $$;

-- ——— Funções do espaço ———

-- o código: 6 letras sem as que se confundem (0/O, 1/I/L)
create or replace function vira_tempo_privado.novo_codigo()
returns text
language plpgsql
set search_path = ''
as $$
declare
  alfabeto constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bytes bytea := extensions.gen_random_bytes(6);
  r text := '';
begin
  for i in 0..5 loop
    r := r || substr(alfabeto, 1 + (get_byte(bytes, i) % length(alfabeto)), 1);
  end loop;
  return r;
end;
$$;
revoke execute on function vira_tempo_privado.novo_codigo() from public, anon, authenticated;

create or replace function vira_tempo.criar_espaco(p_nome text, p_meu_nome text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'é preciso entrar'; end if;
  insert into vira_tempo.espacos (dono_id, nome, pessoal)
  values (auth.uid(), trim(p_nome), false) returning id into v_id;
  if p_meu_nome is not null and length(trim(p_meu_nome)) > 0 then
    update vira_tempo.membros set nome = left(trim(p_meu_nome), 40)
    where espaco_id = v_id and usuario_id = auth.uid();
  end if;
  return v_id;
end;
$$;

-- os espaços de quem chamou, o pessoal primeiro
create or replace function vira_tempo.meus_espacos()
returns table (id uuid, nome text, pessoal boolean, papel text, membros bigint, meu_nome text, minha_cor text)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, e.nome, e.pessoal, m.papel,
    (select count(*) from vira_tempo.membros x where x.espaco_id = e.id and x.saiu_em is null),
    m.nome, m.cor
  from vira_tempo.membros m join vira_tempo.espacos e on e.id = m.espaco_id
  where m.usuario_id = (select auth.uid()) and m.saiu_em is null
  order by e.pessoal desc, e.criado_em
$$;

create or replace function vira_tempo.eh_dono(p_espaco_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from vira_tempo.membros m
    where m.espaco_id = p_espaco_id and m.usuario_id = (select auth.uid())
      and m.papel = 'dono' and m.saiu_em is null
  )
$$;

create or replace function vira_tempo.convidar(p_espaco_id uuid)
returns table (codigo text, expira_em timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_codigo text;
begin
  if not vira_tempo.eh_dono(p_espaco_id) then raise exception 'só o dono convida'; end if;
  if (select pessoal from vira_tempo.espacos where id = p_espaco_id) then
    raise exception 'o espaço pessoal não aceita convites';
  end if;
  loop
    v_codigo := vira_tempo_privado.novo_codigo();
    begin
      insert into vira_tempo.convites (espaco_id, codigo) values (p_espaco_id, v_codigo);
      exit;
    exception when unique_violation then
      -- código repetido: sorteia outro
    end;
  end loop;
  return query select c.codigo, c.expira_em from vira_tempo.convites c where c.codigo = v_codigo;
end;
$$;

-- o que a tela de entrar precisa saber, e nada mais
create or replace function vira_tempo.ver_convite(p_codigo text)
returns table (espaco text, quem_convidou text, situacao text)
language sql
stable
security definer
set search_path = ''
as $$
  select e.nome,
    coalesce((select m.nome from vira_tempo.membros m where m.espaco_id = c.espaco_id and m.usuario_id = c.criado_por), 'Alguém'),
    case
      when exists (select 1 from vira_tempo.membros m where m.espaco_id = c.espaco_id and m.usuario_id = (select auth.uid()) and m.saiu_em is null) then 'ja-membro'
      when c.usado_em is not null then 'usado'
      when c.expira_em < now() then 'expirado'
      else 'valido'
    end
  from vira_tempo.convites c join vira_tempo.espacos e on e.id = c.espaco_id
  where c.codigo = upper(trim(p_codigo))
$$;

create or replace function vira_tempo.aceitar_convite(p_codigo text, p_meu_nome text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  c vira_tempo.convites;
begin
  if auth.uid() is null then raise exception 'é preciso entrar'; end if;
  select * into c from vira_tempo.convites where codigo = upper(trim(p_codigo)) for update;
  if not found then raise exception 'convite não encontrado'; end if;
  if vira_tempo.eh_meu_espaco(c.espaco_id) then return c.espaco_id; end if;
  if c.usado_em is not null then raise exception 'convite já usado'; end if;
  if c.expira_em < now() then raise exception 'convite expirado'; end if;
  insert into vira_tempo.membros (espaco_id, usuario_id, papel, nome, cor)
  values (
    c.espaco_id, auth.uid(), 'membro', left(coalesce(nullif(trim(p_meu_nome), ''), 'Eu'), 40),
    -- uma cor que ainda não está em uso no espaço
    coalesce((
      select x from unnest(array['azul', 'menta', 'rosa', 'amarelo', 'pessego', 'salvia', 'indigo', 'lavanda']) x
      where x not in (select cor from vira_tempo.membros where espaco_id = c.espaco_id and saiu_em is null)
      limit 1
    ), 'azul')
  )
  on conflict (espaco_id, usuario_id) do update
    set saiu_em = null, papel = 'membro', nome = excluded.nome, entrou_em = now();
  update vira_tempo.convites set usado_por = auth.uid(), usado_em = now() where id = c.id;
  return c.espaco_id;
end;
$$;

create or replace function vira_tempo.sair_do_espaco(p_espaco_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select pessoal from vira_tempo.espacos where id = p_espaco_id) then
    raise exception 'não dá para sair do espaço pessoal';
  end if;
  if vira_tempo.eh_dono(p_espaco_id) then
    raise exception 'o dono passa o espaço para outra pessoa antes de sair';
  end if;
  update vira_tempo.membros set saiu_em = now()
  where espaco_id = p_espaco_id and usuario_id = auth.uid() and saiu_em is null;
  delete from vira_tempo.lembretes where espaco_id = p_espaco_id and usuario_id = auth.uid();
  delete from vira_tempo.inscricoes_push where espaco_id = p_espaco_id and usuario_id = auth.uid();
end;
$$;

create or replace function vira_tempo.remover_membro(p_espaco_id uuid, p_usuario uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not vira_tempo.eh_dono(p_espaco_id) then raise exception 'só o dono remove'; end if;
  if p_usuario = auth.uid() then raise exception 'o dono não remove a si mesmo'; end if;
  update vira_tempo.membros set saiu_em = now()
  where espaco_id = p_espaco_id and usuario_id = p_usuario and saiu_em is null;
  delete from vira_tempo.lembretes where espaco_id = p_espaco_id and usuario_id = p_usuario;
  delete from vira_tempo.inscricoes_push where espaco_id = p_espaco_id and usuario_id = p_usuario;
end;
$$;

create or replace function vira_tempo.passar_espaco(p_espaco_id uuid, p_usuario uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not vira_tempo.eh_dono(p_espaco_id) then raise exception 'só o dono passa o espaço'; end if;
  if not vira_tempo.eh_da_casa(p_espaco_id, p_usuario)
     or exists (select 1 from vira_tempo.membros where espaco_id = p_espaco_id and usuario_id = p_usuario and saiu_em is not null) then
    raise exception 'essa pessoa não é membro';
  end if;
  update vira_tempo.membros set papel = 'membro' where espaco_id = p_espaco_id and usuario_id = auth.uid();
  update vira_tempo.membros set papel = 'dono' where espaco_id = p_espaco_id and usuario_id = p_usuario;
  update vira_tempo.espacos set dono_id = p_usuario where id = p_espaco_id;
end;
$$;

create or replace function vira_tempo.renomear_espaco(p_espaco_id uuid, p_nome text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not vira_tempo.eh_dono(p_espaco_id) then raise exception 'só o dono renomeia'; end if;
  update vira_tempo.espacos set nome = trim(p_nome) where id = p_espaco_id;
end;
$$;

-- apagar é para todos: pede o nome digitado
create or replace function vira_tempo.apagar_espaco(p_espaco_id uuid, p_nome_digitado text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  e vira_tempo.espacos;
begin
  select * into e from vira_tempo.espacos where id = p_espaco_id;
  if not found or not vira_tempo.eh_dono(p_espaco_id) then raise exception 'só o dono apaga'; end if;
  if e.pessoal then raise exception 'o espaço pessoal não é apagado'; end if;
  if trim(p_nome_digitado) <> e.nome then raise exception 'o nome não confere'; end if;
  delete from vira_tempo.espacos where id = p_espaco_id;
end;
$$;

revoke execute on function
  vira_tempo.criar_espaco(text, text), vira_tempo.meus_espacos(), vira_tempo.eh_dono(uuid),
  vira_tempo.convidar(uuid), vira_tempo.ver_convite(text), vira_tempo.aceitar_convite(text, text),
  vira_tempo.sair_do_espaco(uuid), vira_tempo.remover_membro(uuid, uuid), vira_tempo.passar_espaco(uuid, uuid),
  vira_tempo.renomear_espaco(uuid, text), vira_tempo.apagar_espaco(uuid, text)
from public, anon;
grant execute on function
  vira_tempo.criar_espaco(text, text), vira_tempo.meus_espacos(), vira_tempo.eh_dono(uuid),
  vira_tempo.convidar(uuid), vira_tempo.ver_convite(text), vira_tempo.aceitar_convite(text, text),
  vira_tempo.sair_do_espaco(uuid), vira_tempo.remover_membro(uuid, uuid), vira_tempo.passar_espaco(uuid, uuid),
  vira_tempo.renomear_espaco(uuid, text), vira_tempo.apagar_espaco(uuid, text)
to authenticated, service_role;

-- tempo real: quem entra e sai aparece para os outros
alter publication supabase_realtime add table vira_tempo.membros;
