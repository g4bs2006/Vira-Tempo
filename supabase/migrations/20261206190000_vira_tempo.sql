-- Vira-Tempo: schema próprio no projeto PequiDev (repo g4bs2006/Vira-Tempo).
-- Espelha o modelo do plano (seção 7) e as decisões:
--   0001 local-first: ids gerados no aparelho, lápide (excluida), atualizado_em para sincronizar;
--   0002 saldo calculado, nunca guardado: não há tabela de saldo;
--   0003 biblioteca de campos e períodos: campos com identidade estável, período escolhe grupos;
--   0004 todo dado pertence a um espaço; um espaço pessoal por conta.
-- Datas: dia sem hora é `date`; horário é minutos desde a meia-noite (0–1439);
-- fuso America/Sao_Paulo; semana começa no domingo (0 = domingo).

create schema vira_tempo;
comment on schema vira_tempo is 'Vira-Tempo: agenda em que cada dia é uma planilha (repo g4bs2006/Vira-Tempo).';

-- Dados pessoais: só quem entrou (authenticated) e só o que é do seu espaço (RLS).
grant usage on schema vira_tempo to authenticated, service_role;
alter default privileges in schema vira_tempo grant select, insert, update, delete on tables to authenticated, service_role;
alter default privileges in schema vira_tempo revoke execute on functions from public;
alter default privileges in schema vira_tempo grant execute on functions to authenticated, service_role;

-- ——— Funções de apoio ———

create or replace function vira_tempo.tocar_atualizado_em()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

-- ——— Espaços (0004) ———

create table vira_tempo.espacos (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null default 'Pessoal' check (length(nome) between 1 and 80),
  pessoal boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
comment on table vira_tempo.espacos is 'onde os dados moram. Hoje um espaço pessoal por conta (decisão 0004).';
create unique index espacos_um_pessoal_por_dono on vira_tempo.espacos (dono_id) where pessoal;

-- true se o espaço é de quem chamou. security definer para não depender do RLS de espacos.
create or replace function vira_tempo.eh_meu_espaco(p_espaco_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from vira_tempo.espacos e
    where e.id = p_espaco_id and e.dono_id = (select auth.uid())
  )
$$;
comment on function vira_tempo.eh_meu_espaco(uuid) is 'true se o espaço pertence a quem chamou.';

-- O espaço pessoal de quem chamou; cria na primeira vez (sem gatilho em auth.users,
-- porque o projeto é compartilhado com outros apps).
create or replace function vira_tempo.meu_espaco()
returns vira_tempo.espacos
language plpgsql
security invoker
set search_path = ''
as $$
declare
  e vira_tempo.espacos;
begin
  if auth.uid() is null then
    raise exception 'é preciso entrar para ter um espaço';
  end if;
  select * into e from vira_tempo.espacos where dono_id = auth.uid() and pessoal;
  if not found then
    insert into vira_tempo.espacos (dono_id) values (auth.uid())
    on conflict (dono_id) where pessoal do nothing;
    select * into e from vira_tempo.espacos where dono_id = auth.uid() and pessoal;
  end if;
  return e;
end;
$$;
comment on function vira_tempo.meu_espaco() is 'devolve (e cria na primeira vez) o espaço pessoal de quem chamou.';

-- ——— Biblioteca: grupos e campos (0003) ———

create table vira_tempo.grupos (
  id uuid primary key default gen_random_uuid(),
  espaco_id uuid not null references vira_tempo.espacos (id) on delete cascade,
  nome text not null check (length(nome) between 1 and 80),
  icone text not null default 'circulo',
  tipo text not null check (tipo in ('ficha', 'repetivel')),
  ordem integer not null default 0,
  excluida boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
comment on table vira_tempo.grupos is 'conjunto de campos. ficha = uma entrada por dia; repetivel = várias.';

create table vira_tempo.campos (
  id uuid primary key default gen_random_uuid(),
  espaco_id uuid not null references vira_tempo.espacos (id) on delete cascade,
  grupo_id uuid not null references vira_tempo.grupos (id) on delete cascade,
  nome text not null check (length(nome) between 1 and 80),
  ordem integer not null default 0,
  -- ConfigCampo do domínio: {"tipo": "duracao"}, {"tipo": "selecao", "opcoes": [...]}...
  config jsonb not null check (
    config ->> 'tipo' in ('simnao', 'numero', 'duracao', 'selecao', 'multiselecao', 'texto', 'avaliacao', 'horario')
  ),
  obrigatorio boolean not null default false,
  -- ValorPadrao: {"tipo": "fixo", "valor": ...} ou {"tipo": "ultimo"}
  padrao jsonb,
  excluida boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
comment on table vira_tempo.campos is 'tipo + configuração (plano, seção 8). Identidade estável entre períodos.';

-- ——— Períodos, metas e folgas ———

create table vira_tempo.periodos (
  id uuid primary key default gen_random_uuid(),
  espaco_id uuid not null references vira_tempo.espacos (id) on delete cascade,
  nome text not null check (length(nome) between 1 and 80),
  padrao boolean not null default false,
  inicio date,
  fim date,
  grupo_ids uuid[] not null default '{}',
  excluida boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (padrao or (inicio is not null and fim is not null and inicio <= fim)),
  check (not padrao or (inicio is null and fim is null))
);
comment on table vira_tempo.periodos is 'escolhe grupos e metas num intervalo. O padrão não tem datas e cobre o resto.';
create unique index periodos_um_padrao_por_espaco on vira_tempo.periodos (espaco_id) where padrao and not excluida;

-- Períodos nomeados não se sobrepõem (sem btree_gist, para não instalar extensão no projeto compartilhado).
create or replace function vira_tempo.conferir_sobreposicao_de_periodo()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.padrao or new.excluida then
    return new;
  end if;
  if exists (
    select 1 from vira_tempo.periodos p
    where p.espaco_id = new.espaco_id and p.id <> new.id
      and not p.padrao and not p.excluida
      and p.inicio <= new.fim and new.inicio <= p.fim
  ) then
    raise exception 'o período % se sobrepõe a outro período', new.nome using errcode = '23P01';
  end if;
  return new;
end;
$$;

create table vira_tempo.metas (
  id uuid primary key default gen_random_uuid(),
  espaco_id uuid not null references vira_tempo.espacos (id) on delete cascade,
  periodo_id uuid not null references vira_tempo.periodos (id) on delete cascade,
  nome text not null check (length(nome) between 1 and 80),
  grupo_id uuid not null references vira_tempo.grupos (id) on delete cascade,
  campo_id uuid not null references vira_tempo.campos (id) on delete cascade,
  -- {"campoId": ..., "opcaoId": ...}
  filtro jsonb,
  agregacao text not null check (agregacao in ('soma', 'contagem')),
  -- vigência: [{"aPartirDe": "AAAA-MM-DD", "valor": 240}, ...]
  alvos jsonb not null check (jsonb_typeof(alvos) = 'array' and jsonb_array_length(alvos) > 0),
  frequencia text not null check (frequencia in ('dia', 'semana')),
  dias_da_semana smallint[] not null default '{}' check (dias_da_semana <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]),
  -- {"tipo": "sem"} | {"tipo": "divida"|"banco", "tetoPorOcorrencia"?: n, "dividaMaxima"?: n}
  politica jsonb not null default '{"tipo": "divida", "tetoPorOcorrencia": 120}'
    check (politica ->> 'tipo' in ('sem', 'divida', 'banco')),
  ordem integer not null default 0,
  excluida boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
comment on table vira_tempo.metas is 'grupo + campo + filtro + agregação + alvo + quando vale + política. O saldo é calculado (0002).';

create table vira_tempo.folgas (
  id uuid primary key default gen_random_uuid(),
  espaco_id uuid not null references vira_tempo.espacos (id) on delete cascade,
  dia date not null,
  motivo text,
  excluida boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
comment on table vira_tempo.folgas is 'num dia de folga as metas não valem e não geram dívida.';
create unique index folgas_um_por_dia on vira_tempo.folgas (espaco_id, dia) where not excluida;

-- ——— Entradas: o planejado × realizado ———

create table vira_tempo.entradas (
  id uuid primary key default gen_random_uuid(),
  espaco_id uuid not null references vira_tempo.espacos (id) on delete cascade,
  grupo_id uuid not null references vira_tempo.grupos (id) on delete cascade,
  dia date not null,
  estado text not null check (estado in ('planejada', 'realizada', 'naofeita')),
  -- valores por campo: {"<campo_id>": valor}. Duração e horário em minutos.
  planejado jsonb not null default '{}',
  realizado jsonb not null default '{}',
  inicio smallint check (inicio between 0 and 1439),
  fim smallint check (fim between 0 and 2879),
  excluida boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
comment on table vira_tempo.entradas is 'uma linha de um grupo num dia. Com horário, vira bloco na agenda.';
create index entradas_espaco_dia on vira_tempo.entradas (espaco_id, dia);
create index entradas_espaco_grupo_dia on vira_tempo.entradas (espaco_id, grupo_id, dia desc);

-- ——— Tarefas e eventos ———

create table vira_tempo.tarefas (
  id uuid primary key default gen_random_uuid(),
  espaco_id uuid not null references vira_tempo.espacos (id) on delete cascade,
  titulo text not null check (length(titulo) between 1 and 200),
  prazo date,
  feita_em date,
  -- [{"id": ..., "titulo": ..., "feito": bool}]
  subitens jsonb not null default '[]' check (jsonb_typeof(subitens) = 'array'),
  excluida boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
comment on table vira_tempo.tarefas is 'algo a fazer com prazo. Persegue: passa para o dia seguinte até ser feita.';
create index tarefas_espaco_prazo on vira_tempo.tarefas (espaco_id, prazo);

create table vira_tempo.eventos (
  id uuid primary key default gen_random_uuid(),
  espaco_id uuid not null references vira_tempo.espacos (id) on delete cascade,
  titulo text not null check (length(titulo) between 1 and 200),
  dia date not null,
  inicio smallint not null check (inicio between 0 and 1439),
  fim smallint not null check (fim between 0 and 2879),
  local text,
  excluida boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (fim >= inicio)
);
comment on table vira_tempo.eventos is 'compromisso com horário. Não tem "feito".';
create index eventos_espaco_dia on vira_tempo.eventos (espaco_id, dia);

-- ——— Gatilhos, índices de chave estrangeira e RLS ———

create trigger periodos_sem_sobreposicao
  before insert or update on vira_tempo.periodos
  for each row execute function vira_tempo.conferir_sobreposicao_de_periodo();

do $$
declare
  t text;
begin
  foreach t in array array['espacos', 'grupos', 'campos', 'periodos', 'metas', 'folgas', 'entradas', 'tarefas', 'eventos']
  loop
    execute format('create trigger %1$s_atualizado_em before update on vira_tempo.%1$I for each row execute function vira_tempo.tocar_atualizado_em()', t);
    execute format('alter table vira_tempo.%1$I enable row level security', t);
  end loop;

  -- tabelas que pertencem a um espaço: só o dono do espaço vê e mexe
  foreach t in array array['grupos', 'campos', 'periodos', 'metas', 'folgas', 'entradas', 'tarefas', 'eventos']
  loop
    execute format('create index %1$s_espaco_id on vira_tempo.%1$I (espaco_id)', t);
    execute format('create policy "%1$s: dono do espaço lê" on vira_tempo.%1$I for select to authenticated using ((select vira_tempo.eh_meu_espaco(espaco_id)))', t);
    execute format('create policy "%1$s: dono do espaço cria" on vira_tempo.%1$I for insert to authenticated with check ((select vira_tempo.eh_meu_espaco(espaco_id)))', t);
    execute format('create policy "%1$s: dono do espaço altera" on vira_tempo.%1$I for update to authenticated using ((select vira_tempo.eh_meu_espaco(espaco_id))) with check ((select vira_tempo.eh_meu_espaco(espaco_id)))', t);
    execute format('create policy "%1$s: dono do espaço apaga" on vira_tempo.%1$I for delete to authenticated using ((select vira_tempo.eh_meu_espaco(espaco_id)))', t);
  end loop;
end;
$$;

create index campos_grupo_id on vira_tempo.campos (grupo_id);
create index metas_periodo_id on vira_tempo.metas (periodo_id);
create index metas_grupo_id on vira_tempo.metas (grupo_id);
create index metas_campo_id on vira_tempo.metas (campo_id);
create index entradas_grupo_id on vira_tempo.entradas (grupo_id);

create policy "espacos: dono lê" on vira_tempo.espacos for select to authenticated using (dono_id = (select auth.uid()));
create policy "espacos: dono cria" on vira_tempo.espacos for insert to authenticated with check (dono_id = (select auth.uid()));
create policy "espacos: dono altera" on vira_tempo.espacos for update to authenticated using (dono_id = (select auth.uid())) with check (dono_id = (select auth.uid()));
create policy "espacos: dono apaga" on vira_tempo.espacos for delete to authenticated using (dono_id = (select auth.uid()));

-- grant explícito nas tabelas já criadas (o default privileges vale para as próximas)
grant select, insert, update, delete on all tables in schema vira_tempo to authenticated, service_role;
revoke execute on all functions in schema vira_tempo from public, anon;
grant execute on function vira_tempo.meu_espaco() to authenticated, service_role;
grant execute on function vira_tempo.eh_meu_espaco(uuid) to authenticated, service_role;
