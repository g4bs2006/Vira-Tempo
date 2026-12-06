-- Agenda a função de lembretes a cada minuto (pg_cron + pg_net).
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'vira-tempo-lembretes',
  '* * * * *',
  $$ select net.http_post(
       url := 'https://aycoiszeubfwdtemeldj.supabase.co/functions/v1/lembretes',
       headers := '{"Content-Type": "application/json"}'::jsonb,
       body := '{}'::jsonb,
       timeout_milliseconds := 20000
     ) $$
);
