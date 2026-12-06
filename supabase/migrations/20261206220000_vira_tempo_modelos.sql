-- Modelos (fase 4): blocos prontos para aplicar num dia ou numa semana.
create table vira_tempo.modelos (
  id uuid primary key default gen_random_uuid(),
  espaco_id uuid not null references vira_tempo.espacos (id) on delete cascade,
  nome text not null check (length(nome) between 1 and 80),
  tipo text not null check (tipo in ('dia', 'semana')),
  -- [{"grupoId", "diaDaSemana" (0 = domingo; 0 no modelo de dia), "inicio", "fim", "valores"}]
  blocos jsonb not null default '[]' check (jsonb_typeof(blocos) = 'array'),
  excluida boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
comment on table vira_tempo.modelos is 'conjunto de blocos para aplicar num dia ou numa semana ("semana de estudo").';

create index modelos_espaco_id on vira_tempo.modelos (espaco_id);
create trigger modelos_atualizado_em before update on vira_tempo.modelos for each row execute function vira_tempo.tocar_atualizado_em();
alter table vira_tempo.modelos enable row level security;
create policy "modelos: dono do espaço lê" on vira_tempo.modelos for select to authenticated using ((select vira_tempo.eh_meu_espaco(espaco_id)));
create policy "modelos: dono do espaço cria" on vira_tempo.modelos for insert to authenticated with check ((select vira_tempo.eh_meu_espaco(espaco_id)));
create policy "modelos: dono do espaço altera" on vira_tempo.modelos for update to authenticated using ((select vira_tempo.eh_meu_espaco(espaco_id))) with check ((select vira_tempo.eh_meu_espaco(espaco_id)));
create policy "modelos: dono do espaço apaga" on vira_tempo.modelos for delete to authenticated using ((select vira_tempo.eh_meu_espaco(espaco_id)));
grant select, insert, update, delete on vira_tempo.modelos to authenticated, service_role;
alter publication supabase_realtime add table vira_tempo.modelos;

-- a sincronização por campo passa a aceitar modelos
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
  if p_tabela not in ('grupos', 'campos', 'periodos', 'metas', 'folgas', 'entradas', 'tarefas', 'eventos', 'modelos') then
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
