# Wdrożenie produkcyjne KuchniAI (checklista)

Krótka lista rzeczy do sprawdzenia **przed** pokazaniem aplikacji szerokiej publiczności. Oznacz punkty po kolei w swoim projekcie Supabase / Stripe / hostingu.

## 1. Supabase — sekrety Edge Functions

W panelu Supabase (albo CLI: `supabase secrets set ...`) ustaw co najmniej:

| Sekret | Po co |
|--------|--------|
| `STRIPE_SECRET_KEY` | Płatności Stripe (po stronie serwera). |
| `STRIPE_WEBHOOK_SECRET` | Weryfikacja, że zdarzenia Stripe naprawdę pochodzą od Stripe. |
| `STRIPE_PRICE_*` | Identyfikatory cen z Stripe Dashboard (Basic/Premium/Pro — miesięczne i roczne). |
| Klucz AI (np. `GROQ_API_KEY` lub zgodnie z wdrożeniem funkcji `generate-recipe`) | Generowanie przepisów bez wycieku klucza do przeglądarki. |
| `APP_URL` | Pełny adres Twojej aplikacji, np. `https://twoja-domena.pl` — używany przy redirectach (checkout itd.). |
| `CORS_ALLOWED_ORIGIN` | **Zalecane na produkcji:** dokładna domena aplikacji, ewentualnie kilka po przecinku. Unikaj zostawiania domyślnego `*` na żywej stronie, jeśli możesz. |

Szablony komend znajdziesz w [`.env.example`](../.env.example).

## 2. Stripe — webhook

W **Stripe Dashboard → Developers → Webhooks** dodaj endpoint:

`https://<twój-project-ref>.supabase.co/functions/v1/stripe-webhook`

Nasłuchuj m.in. na: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted` (zgodnie z [supabase/functions/stripe-webhook](../supabase/functions/stripe-webhook/index.ts)).

Skopiuj **signing secret** do `STRIPE_WEBHOOK_SECRET` w Supabase.

## 3. Frontend — zmienne środowiska na hostingu

Na Vercel / Netlify / innym hostingu ustaw (zwykle jako build env):

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Te wartości **są widoczne w paczce JS** — to normalne dla klucza „anon”; ważne jest, żeby **RLS** w bazie było poprawnie skonfigurowane (już w migracjach projektu).

## 4. Baza danych

- Uruchom migracje na projekcie hosted: `supabase db push` lub pipeline migracji zgodnie z Twoją praktyką.
- Rozważ osobny projekt **staging** przed dotykaniem produkcji.

## 5. Po wdrożeniu — szybki smoke test

1. Otwórz aplikację na produkcyjnej domenie — logowanie / wylogowanie.
2. Jedna operacja AI (jeśli masz limit testowy).
3. W Stripe tryb testowy: jedna symulowana płatność i sprawdzenie, czy tier użytkownika się aktualizuje.

## 6. GitHub Actions — sekrety E2E (pełniejsze testy w CI)

Bez tych sekretów workflow nadal przechodzi, ale **pomijane są** testy w `tests/e2e/live-sync/*` (wymagają prawdziwego konta). Żeby uruchamiać je na każdym PR:

1. W repozytorium GitHub: **Settings → Secrets and variables → Actions → New repository secret**.
2. **Nazwa sekretu (pole „Name”):** GitHub dopuszcza tylko litery, cyfry i **podkreślenia** `_` — **bez** spacji, **bez** myślników `-`, **bez** kropek. Dlategu wpisuj dokładnie: `E2E_USERNAME` i `E2E_PASSWORD` (nie `E2E-USERNAME` itd.). Wartość (email / hasło) wklejasz w drugie pole — tam może być `+` w mailu, to jest OK.
3. Dodaj dwa sekrety:
   - `E2E_USERNAME` — email konta testowego (tylko do testów, nie produkcja).
   - `E2E_PASSWORD` — hasło tego konta.
4. Opcjonalnie: `E2E_WRONG_PASSWORD` — do testu negatywnego logowania ([auth-login-negative.spec.js](../tests/e2e/auth-login-negative.spec.js)).

**Dlaczego plik `.env.e2e` „nie idzie na Git”:** to **celowe** — hasła nie powinny trafiać do repozytorium. Lokalnie Playwright czyta `.env.e2e`; na GitHubie musisz **ręcznie** dodać te same dane jako sekrety (krok 1–3). To dwie różne drogi do tego samego celu.

Lokalnie możesz użyć `.env.e2e` lub `.env.local` (ignorowane przez git) — wzór w [`.env.example`](../.env.example).

---

*Ten plik jest częścią repozytorium — uzupełnij go o swoje konkretne domeny i nazwy projektów tylko lokalnie, jeśli nie chcesz ich commitować.*
