-- Cor de cada grupo (decisão 0012). Vazia, o app usa a que combina com o ícone.
alter table vira_tempo.grupos
  add column cor text check (cor in ('lavanda', 'azul', 'menta', 'salvia', 'amarelo', 'pessego', 'rosa', 'indigo'));
comment on column vira_tempo.grupos.cor is 'cor pastel do grupo na agenda, no Hoje e nos gráficos.';
