-- Supabase Dashboard의 Database → Extensions에서 pg_net을 먼저 활성화하세요.
-- Vault에는 아래 이름의 Secret 두 개가 미리 저장되어 있어야 합니다.
-- 1) discord_score_alert_url: https://PROJECT_REF.supabase.co/functions/v1/discord-score-alert
-- 2) discord_webhook_call_secret: Edge Function의 WEBHOOK_SECRET과 같은 값

create extension if not exists pg_net;

create or replace function public.notify_discord_score_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  function_url text;
  call_secret text;
begin
  -- 자동 승인 기록은 알리지 않습니다.
  if new.review_reason is null then
    return new;
  end if;

  select decrypted_secret into function_url
  from vault.decrypted_secrets
  where name = 'discord_score_alert_url';

  select decrypted_secret into call_secret
  from vault.decrypted_secrets
  where name = 'discord_webhook_call_secret';

  if function_url is null or call_secret is null then
    raise warning 'Discord alert Vault secrets are not configured';
    return new;
  end if;

  perform net.http_post(
    url := function_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-webhook-secret', call_secret
    ),
    body := jsonb_build_object(
      'type', 'INSERT',
      'table', TG_TABLE_NAME,
      'schema', TG_TABLE_SCHEMA,
      'record', to_jsonb(new),
      'old_record', null
    )
  );

  return new;
end;
$$;

revoke all on function public.notify_discord_score_review() from public, anon, authenticated;

drop trigger if exists notify_discord_score_review_after_insert
on public.score_submissions;

create trigger notify_discord_score_review_after_insert
after insert on public.score_submissions
for each row execute function public.notify_discord_score_review();
