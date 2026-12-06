-- Lembretes (fase 6): push do próximo bloco e da revisão da noite.
-- O servidor manda o push (o aparelho pode estar fechado); sem internet o
-- lembrete pode falhar, o registro nunca (plano, seção 6).

-- Preferências: uma linha por espaço, sincronizada como as outras tabelas.
create table vira_tempo.lembretes (
  id uuid primary key default gen_random_uuid(),
  espaco_id uuid not null references vira_tempo.espacos (id) on delete cascade,
  proximo_bloco boolean not null default false,
  -- minutos antes do início do bloco
  antecedencia smallint not null default 10 check (antecedencia between 0 and 120),
  revisao_noite boolean not null default false,
  -- minutos desde a meia-noite (fuso America/Sao_Paulo)
  hora_revisao smallint not null default 1290 check (hora_revisao between 0 and 1439),
  excluida boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
comment on table vira_tempo.lembretes is 'o que lembrar e quando. Uma linha por espaço.';
create unique index lembretes_um_por_espaco on vira_tempo.lembretes (espaco_id);

-- Cada aparelho que aceitou notificações (Web Push).
create table vira_tempo.inscricoes_push (
  id uuid primary key default gen_random_uuid(),
  espaco_id uuid not null references vira_tempo.espacos (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  aparelho text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
comment on table vira_tempo.inscricoes_push is 'aparelhos que recebem os lembretes.';
create index inscricoes_push_espaco on vira_tempo.inscricoes_push (espaco_id);

alter table vira_tempo.lembretes enable row level security;
alter table vira_tempo.inscricoes_push enable row level security;
do $$
declare t text;
begin
  foreach t in array array['lembretes', 'inscricoes_push'] loop
    execute format('create policy "%1$s: dono do espaço lê" on vira_tempo.%1$I for select to authenticated using ((select vira_tempo.eh_meu_espaco(espaco_id)))', t);
    execute format('create policy "%1$s: dono do espaço cria" on vira_tempo.%1$I for insert to authenticated with check ((select vira_tempo.eh_meu_espaco(espaco_id)))', t);
    execute format('create policy "%1$s: dono do espaço altera" on vira_tempo.%1$I for update to authenticated using ((select vira_tempo.eh_meu_espaco(espaco_id))) with check ((select vira_tempo.eh_meu_espaco(espaco_id)))', t);
    execute format('create policy "%1$s: dono do espaço apaga" on vira_tempo.%1$I for delete to authenticated using ((select vira_tempo.eh_meu_espaco(espaco_id)))', t);
    execute format('create trigger %1$s_atualizado_em before update on vira_tempo.%1$I for each row execute function vira_tempo.tocar_atualizado_em()', t);
  end loop;
end $$;
grant select, insert, update, delete on vira_tempo.lembretes, vira_tempo.inscricoes_push to authenticated, service_role;

-- a sincronização por campo passa a aceitar a tabela de lembretes
create or replace function vira_tempo.sincronizar(p_tabela text, p_id uuid, p_valores jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_colunas text[];
  v_sets text;
begin
  if p_tabela not in ('grupos', 'campos', 'periodos', 'metas', 'folgas', 'entradas', 'tarefas', 'eventos', 'modelos', 'lembretes') then
    raise exception 'tabela inválida: %', p_tabela;
  end if;

  select array_agg(k) into v_colunas
  from jsonb_object_keys(p_valores) as k
  where k not in ('id', 'espaco_id', 'criado_em', 'atualizado_em');
  if v_colunas is null then
    return;
  end if;

  select string_agg(
    case
      when p_tabela = 'entradas' and c in ('planejado', 'realizado')
        then format('%1$I = coalesce(alvo.%1$I, ''{}''::jsonb) || coalesce(r.%1$I, ''{}''::jsonb)', c)
      else format('%1$I = r.%1$I', c)
    end, ', ')
  into v_sets
  from unnest(v_colunas) as c;

  execute format(
    'update vira_tempo.%1$I as alvo set %2$s from jsonb_populate_record(null::vira_tempo.%1$I, $1) as r where alvo.id = $2',
    p_tabela, v_sets
  ) using p_valores, p_id;
end;
$$;
alter publication supabase_realtime add table vira_tempo.lembretes;

-- ——— Só o servidor: fora do schema exposto pela API ———
create schema if not exists vira_tempo_privado;
revoke all on schema vira_tempo_privado from public, anon, authenticated;

-- Par de chaves VAPID, gerado pela função de lembretes na primeira vez.
create table vira_tempo_privado.chaves_vapid (
  id boolean primary key default true check (id),
  publica text not null,
  privada text not null,
  criado_em timestamptz not null default now()
);

-- O que já foi enviado: o mesmo lembrete nunca sai duas vezes.
create table vira_tempo_privado.lembretes_enviados (
  chave text primary key,
  enviado_em timestamptz not null default now()
);

-- A chave pública, para o aparelho se inscrever.
create or replace function vira_tempo.chave_publica_push()
returns text
language sql
stable
security definer
set search_path = ''
as $$ select publica from vira_tempo_privado.chaves_vapid $$;
revoke execute on function vira_tempo.chave_publica_push() from public, anon;
grant execute on function vira_tempo.chave_publica_push() to authenticated, service_role;

-- Os lembretes que vencem agora, já marcados como enviados (idempotente).
-- Janela de 3 minutos para tolerar atraso do agendador.
create or replace function vira_tempo_privado.lembretes_devidos(p_agora timestamptz default now())
returns table (chave text, espaco_id uuid, titulo text, corpo text, url text)
language sql
security definer
set search_path = ''
as $$
  with agora as (
    select (p_agora at time zone 'America/Sao_Paulo')::date as dia,
           (extract(hour from p_agora at time zone 'America/Sao_Paulo') * 60
             + extract(minute from p_agora at time zone 'America/Sao_Paulo'))::int as minuto
  ),
  blocos as (
    select 'bloco:' || e.id || ':' || e.dia || ':' || e.inicio as chave,
           e.espaco_id,
           g.nome as titulo,
           case when l.antecedencia = 0 then 'Começa agora'
                else 'Começa às ' || to_char(make_time(e.inicio / 60, e.inicio % 60, 0), 'HH24:MI') end as corpo,
           '/' as url
    from vira_tempo.entradas e
    join vira_tempo.lembretes l on l.espaco_id = e.espaco_id and l.proximo_bloco and not l.excluida
    join vira_tempo.grupos g on g.id = e.grupo_id
    cross join agora a
    where e.dia = a.dia and not e.excluida and e.estado = 'planejada' and e.inicio is not null
      and e.inicio - l.antecedencia between a.minuto - 2 and a.minuto
  ),
  noite as (
    select 'noite:' || l.espaco_id || ':' || a.dia as chave,
           l.espaco_id,
           'Virar a ampulheta' as titulo,
           'Feche os blocos de hoje e veja o que passa para amanhã.' as corpo,
           '/virar' as url
    from vira_tempo.lembretes l cross join agora a
    where l.revisao_noite and not l.excluida
      and l.hora_revisao between a.minuto - 2 and a.minuto
  ),
  candidatos as (
    select * from blocos union all select * from noite
  ),
  marcados as (
    insert into vira_tempo_privado.lembretes_enviados (chave)
    select c.chave from candidatos c
    on conflict do nothing
    returning lembretes_enviados.chave
  )
  select c.chave, c.espaco_id, c.titulo, c.corpo, c.url
  from candidatos c join marcados m on m.chave = c.chave
$$;
revoke execute on function vira_tempo_privado.lembretes_devidos(timestamptz) from public, anon, authenticated;

-- Limpeza: o histórico de envios só precisa de alguns dias.
create or replace function vira_tempo_privado.limpar_enviados()
returns void language sql security definer set search_path = '' as $$
  delete from vira_tempo_privado.lembretes_enviados where enviado_em < now() - interval '3 days'
$$;
revoke execute on function vira_tempo_privado.limpar_enviados() from public, anon, authenticated;
