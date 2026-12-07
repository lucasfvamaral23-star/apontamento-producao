-- =====================================================================
-- Enigma Serviços | BI de Produção — envio automático (dias úteis, 7h30 de Brasília)
-- Pré-requisitos: função "bi-diario" publicada (Edge Functions) e o segredo BI_TOKEN criado.
-- 1) Troque TROQUE_PELO_BI_TOKEN pelo mesmo valor do segredo BI_TOKEN.
-- 2) SQL Editor → New query → colar → Run.  Pode ser rodado de novo.
-- =====================================================================
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- 7h30 em Brasília = 10h30 UTC (sem horário de verão), segunda a sexta
select cron.unschedule('bi-diario') where exists (select 1 from cron.job where jobname = 'bi-diario');
select cron.schedule('bi-diario', '30 10 * * 1-5', $$
  select net.http_post(
    url     := 'https://vaipqfsmkfvrxluulros.supabase.co/functions/v1/bi-diario',
    headers := jsonb_build_object('Content-Type','application/json','x-bi-token','TROQUE_PELO_BI_TOKEN'),
    body    := '{}'::jsonb,
    timeout_milliseconds := 120000)
$$);

-- Conferir:   select jobname, schedule, active from cron.job;
-- Histórico:  select status, return_message, start_time from cron.job_run_details order by start_time desc limit 10;
-- Pausar:     select cron.unschedule('bi-diario');
