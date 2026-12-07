-- Lembretes por pessoa (decisão 0013, etapa 6): o bloco avisa só quem é o
-- autor dele; cada pessoa recebe nos próprios aparelhos.
-- Função nova ao lado da antiga (que fica sem uso), sem apagar nada.
create function vira_tempo_privado.lembretes_devidos_por_pessoa(p_agora timestamptz default now())
returns table (chave text, espaco_id uuid, usuario_id uuid, titulo text, corpo text, url text)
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
    select 'bloco:' || e.id || ':' || e.dia || ':' || e.inicio || ':' || l.usuario_id as chave,
           e.espaco_id,
           l.usuario_id,
           g.nome as titulo,
           case when l.antecedencia = 0 then 'Começa agora'
                else 'Começa às ' || to_char(make_time(e.inicio / 60, e.inicio % 60, 0), 'HH24:MI') end as corpo,
           '/' as url
    from vira_tempo.entradas e
    join vira_tempo.lembretes l on l.espaco_id = e.espaco_id and l.proximo_bloco and not l.excluida
    join vira_tempo.grupos g on g.id = e.grupo_id
    join vira_tempo.membros m on m.espaco_id = l.espaco_id and m.usuario_id = l.usuario_id and m.saiu_em is null
    cross join agora a
    where e.dia = a.dia and not e.excluida and e.estado = 'planejada' and e.inicio is not null
      and (e.autor_id is null or e.autor_id = l.usuario_id)
      and e.inicio - l.antecedencia between a.minuto - 2 and a.minuto
  ),
  noite as (
    select 'noite:' || l.espaco_id || ':' || l.usuario_id || ':' || a.dia as chave,
           l.espaco_id,
           l.usuario_id,
           'Virar a ampulheta' as titulo,
           'Feche os blocos de hoje e veja o que passa para amanhã.' as corpo,
           '/virar' as url
    from vira_tempo.lembretes l
    join vira_tempo.membros m on m.espaco_id = l.espaco_id and m.usuario_id = l.usuario_id and m.saiu_em is null
    cross join agora a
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
  select c.chave, c.espaco_id, c.usuario_id, c.titulo, c.corpo, c.url
  from candidatos c join marcados m on m.chave = c.chave
$$;
revoke execute on function vira_tempo_privado.lembretes_devidos_por_pessoa(timestamptz) from public, anon, authenticated;
