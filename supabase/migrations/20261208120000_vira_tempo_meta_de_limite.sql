-- Meta de limite (decisão 0014): "pelo menos" (padrão) ou "no máximo".
alter table vira_tempo.metas
  add column if not exists sentido text not null default 'minimo'
  check (sentido in ('minimo', 'maximo'));
