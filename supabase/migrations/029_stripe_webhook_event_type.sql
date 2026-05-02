-- B-04 (audyt): rozszerzenie logu deduplikacji Stripe o typ zdarzenia (event.id nadal PK).
alter table public.stripe_webhook_events
  add column if not exists event_type text not null default '';

comment on column public.stripe_webhook_events.event_type is 'Stripe event.type, np. checkout.session.completed (insert razem z id).';
