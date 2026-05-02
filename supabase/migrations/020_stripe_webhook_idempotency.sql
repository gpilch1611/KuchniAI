-- Idempotent Stripe webhook handling (dedupe by Stripe event id).
create table if not exists stripe_webhook_events (
  id text primary key,
  received_at timestamptz not null default now()
);

alter table stripe_webhook_events enable row level security;

comment on table stripe_webhook_events is 'Stripe event IDs already processed by stripe-webhook Edge Function; prevents duplicate side effects on retries.';
