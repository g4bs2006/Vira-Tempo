-- Sincronização (fase 3, decisão 0001): conflito resolvido por campo.
-- O aparelho manda só as colunas que mudou; nas entradas, os valores de cada
-- campo (planejado/realizado) são mesclados chave a chave. Duas edições em
-- campos diferentes da mesma linha sobrevivem; no mesmo campo, vence a última
-- que chega ao servidor.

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
  if p_tabela not in ('grupos', 'campos', 'periodos', 'metas', 'folgas', 'entradas', 'tarefas', 'eventos') then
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

  -- RLS vale (security invoker): só atualiza linhas do próprio espaço.
  execute format(
    'update vira_tempo.%1$I as alvo set %2$s from jsonb_populate_record(null::vira_tempo.%1$I, $1) as r where alvo.id = $2',
    p_tabela, v_sets
  ) using p_valores, p_id;
end;
$$;

comment on function vira_tempo.sincronizar(text, uuid, jsonb) is
  'aplica só as colunas mudadas de uma linha (conflito por campo); em entradas, mescla planejado/realizado chave a chave.';

revoke execute on function vira_tempo.sincronizar(text, uuid, jsonb) from public, anon;
grant execute on function vira_tempo.sincronizar(text, uuid, jsonb) to authenticated, service_role;

-- Tempo real: as mudanças de um aparelho chegam aos outros (RLS continua valendo).
alter publication supabase_realtime add table
  vira_tempo.grupos, vira_tempo.campos, vira_tempo.periodos, vira_tempo.metas,
  vira_tempo.folgas, vira_tempo.entradas, vira_tempo.tarefas, vira_tempo.eventos;
