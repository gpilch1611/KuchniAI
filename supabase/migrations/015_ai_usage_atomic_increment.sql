-- Atomic AI usage increment after a successful recipe generation (Edge Function, service role).
-- Serializes concurrent finalizations per user (FOR UPDATE) and prevents lost updates.

create or replace function public.increment_ai_usage_after_recipe(
  p_user_id uuid,
  p_today text,
  p_max_daily int,
  p_hourly boolean,
  p_now_ms bigint
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  r ai_usage%rowtype;
  eff int;
  new_count int;
  ms_left bigint;
begin
  select * into r from ai_usage where user_id = p_user_id for update;

  if not found then
    if p_max_daily < 1 then
      return jsonb_build_object('ok', false, 'reason', 'limit_daily');
    end if;
    insert into ai_usage (user_id, date, count, last_used, reward_count)
    values (p_user_id, p_today, 1, p_now_ms, 0);
    return jsonb_build_object('ok', true, 'count', 1);
  end if;

  if r.date is distinct from p_today then
    eff := 0;
  else
    eff := r.count;
  end if;

  if eff >= p_max_daily then
    return jsonb_build_object('ok', false, 'reason', 'limit_daily', 'count', eff);
  end if;

  if p_hourly and eff > 0 and r.date is not distinct from p_today then
    ms_left := 3600000::bigint - (p_now_ms - coalesce(r.last_used, 0)::bigint);
    if ms_left > 0 then
      return jsonb_build_object('ok', false, 'reason', 'limit_hourly', 'msLeft', ms_left);
    end if;
  end if;

  new_count := case when r.date is distinct from p_today then 1 else r.count + 1 end;

  update ai_usage set
    date = p_today,
    count = new_count,
    last_used = p_now_ms
  where user_id = p_user_id;

  return jsonb_build_object('ok', true, 'count', new_count);
end;
$$;

revoke all on function public.increment_ai_usage_after_recipe(uuid, text, int, boolean, bigint) from public;
grant execute on function public.increment_ai_usage_after_recipe(uuid, text, int, boolean, bigint) to service_role;
