# Zadania do wykonania ręcznie (bez agenta)

Lista rzeczy wymagających dostępu do konta Supabase, panelu lub decyzji poza repo.

## Supabase — migracja `015_ai_usage_atomic_increment.sql`

Zdalna baza już ma tabele z wcześniejszych migracji; `supabase db push` od zera kończy się błędem (`relation already exists`), jeśli historia migracji CLI nie jest zsynchronizowana z produkcją.

**Opcja A — sam SQL (najszybsza)**  

1. Otwórz Supabase Dashboard projektu → **SQL Editor**.  
2. Wklej treść pliku [`supabase/migrations/015_ai_usage_atomic_increment.sql`](../supabase/migrations/015_ai_usage_atomic_increment.sql).  
3. Uruchom zapytanie i sprawdź brak błędów.

**Opcja B — naprawa historii migracji CLI**  

1. Zapoznaj się z dokumentacją: `supabase migration repair` (oznaczanie już zastosowanych migracji na remote).  
2. Po wyrównaniu historii ponów `supabase db push` tylko dla nowych plików.

## Supabase — wdrożenie Edge Function `generate-recipe`

Po dodaniu funkcji RPC kod funkcji wywołuje `increment_ai_usage_after_recipe`. Wdróż aktualny kod funkcji:

```bash
npx supabase functions deploy generate-recipe --project-ref <TWÓJ_REF>
```

(lub workflow CI/CD w repo, jeśli go używasz).

## Weryfikacja po wdrożeniu

- Wygeneruj przepis zalogowanym użytkownikiem — brak `ai_usage_write_failed` w UI.  
- W Dashboard → **Database** sprawdź, że funkcja `increment_ai_usage_after_recipe` istnieje i ma `GRANT EXECUTE` dla `service_role`.

## Supabase — migracja `029` + funkcja `stripe-webhook` (kolumna `event_type`)

**Kolejność:** najpierw SQL na bazie, potem deploy Edge (inaczej insert do `stripe_webhook_events` bez kolumny się wywali).

1. W **SQL Editor** uruchom treść [`supabase/migrations/029_stripe_webhook_event_type.sql`](../supabase/migrations/029_stripe_webhook_event_type.sql) (lub `npm run db:push` jeśli historia migracji jest zsynchronizowana).  
2. Wdróż funkcję: `npx supabase functions deploy stripe-webhook --project-ref <TWÓJ_REF>`

## Inne (nieblokujące)

- **Playwright / E2E** — jeśli chcesz automatyczny smoke test: zainstaluj `@playwright/test`, dodaj jeden scenariusz (start aplikacji → zamknięcie modala).  
- **Spójność stanu ProfileView vs modale globalne** — jeśli planujesz refaktor, opisz reguły (jeden hook modali vs lokalny stan profilu).

---

*Wygenerowano jako checklista operacji, których agent nie powinien wykonywać bez Twoich poświadczeń.*
