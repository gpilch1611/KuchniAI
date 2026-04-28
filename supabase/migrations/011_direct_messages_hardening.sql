-- 011_direct_messages_hardening.sql
-- Harden DM identity integrity + idempotent legacy imports.

alter table direct_messages
  add column if not exists source_key text;

create unique index if not exists idx_direct_messages_source_key_unique
  on direct_messages(source_key)
  where source_key is not null;

create or replace function enforce_direct_message_names()
returns trigger
language plpgsql
as $$
declare
  sender_username text;
  recipient_username text;
begin
  if auth.uid() is null or auth.uid() <> new.sender_id then
    raise exception 'direct_messages sender_id must match auth.uid()';
  end if;

  select p.username into sender_username
  from profiles p
  where p.id = new.sender_id;

  select p.username into recipient_username
  from profiles p
  where p.id = new.recipient_id;

  if sender_username is null or recipient_username is null then
    raise exception 'direct_messages participants must exist in profiles';
  end if;

  new.sender_name := sender_username;
  new.recipient_name := recipient_username;
  return new;
end;
$$;

drop trigger if exists trg_direct_messages_enforce_names on direct_messages;
create trigger trg_direct_messages_enforce_names
before insert on direct_messages
for each row execute function enforce_direct_message_names();

update direct_messages dm
set sender_name = ps.username,
    recipient_name = pr.username
from profiles ps, profiles pr
where ps.id = dm.sender_id
  and pr.id = dm.recipient_id
  and (coalesce(dm.sender_name, '') = '' or coalesce(dm.recipient_name, '') = '');
