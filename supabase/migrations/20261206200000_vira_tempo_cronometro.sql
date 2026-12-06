-- Cronômetro (fase 1, leva 2): a entrada guarda a hora em que o cronômetro
-- começou (decisão 0001: hora de início, não um contador). Nulo = parado.
alter table vira_tempo.entradas add column cronometro_inicio timestamptz;
comment on column vira_tempo.entradas.cronometro_inicio is 'quando o cronômetro desta entrada começou; nulo quando não está rodando.';
create index entradas_cronometro_rodando on vira_tempo.entradas (espaco_id) where cronometro_inicio is not null;
