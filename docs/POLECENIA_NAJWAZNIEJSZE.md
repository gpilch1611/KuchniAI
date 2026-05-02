# Najważniejsze polecenia (prosto, bez żargonu)

Jedno miejsce: **terminal w Windows (PowerShell)**, **ten projekt (KuchniAI)**, **git**, **Node**, **testy**, **baza** — tylko to, co na co dzień ma sens. Wpisujesz polecenia, będąc w folderze projektu, np. `cd C:\Users\...\KuchniAI`.

---

## 1. Terminal — same podstawy (Windows)

| Polecenie                  | Co robi                                                             |
| -------------------------- | ------------------------------------------------------------------- |
| `cd C:\ścieżka\do\folderu` | **Wejdź** do folderu (change directory).                            |
| `cd ..`                    | **Krok w górę** (wyjście do folderu nadrzędnego).                   |
| `dir`                      | **Lista plików** w bieżącym folderze (jak „Eksplorator” w tekście). |
| `cls`                      | **Czyści ekran** terminala.                                         |

**Podpowiedź:** ścieżkę do folderu projektu możesz wkleić: przeciągnij folder z Eksploratora do okna terminala albo kliknij PPM w folderze → skopiuj ścieżkę.

---

## 2. Node i npm (biblioteki projektu)

Zainstalowane muszą być **Node.js** (zwykle z https://nodejs.org). W projekcie polecenia `npm ...` czytają plik `package.json`.

| Polecenie                        | Co robi                                                                                                                                                                                                                                                                                             |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node -v`                        | Pokazuje **wersję Node** — czy w ogóle jest zainstalowany.                                                                                                                                                                                                                                          |
| `npm -v`                         | Wersja **npm** (menedżer paczek).                                                                                                                                                                                                                                                                   |
| `npm install`                    | **Pobiera zależności** projektu (folder `node_modules`). Rób po sklonowaniu repozytorium albo gdy ktoś dodał nowe paczki w `package.json`.                                                                                                                                                          |
| `npm install --include=optional` | To samo co wyżej, ale uwzględnia **opcjonalne** paczki (np. binaria `esbuild` na różne systemy). **Tak robi GitHub CI** — żeby lokalnie i na serwerze było spójnie, użyj tej wersji przed commitem `package-lock.json`, jeśli CI krzyczy o brakujących opcjach.                                     |
| `npm ci --include=optional`      | **Czysta instalacja** dokładnie według `package-lock.json` (bez dopasowywania wersji). Na GitHubie CI używa **`npm ci`**. Jeśli tu dostajesz błąd „package.json and package-lock.json are **not in sync**”, najpierw zrób **`npm install --include=optional`**, potem **commit obu plików** i push. |

**Dlaczego CI pada przy „Install dependencies”?**  
Często dlatego, że zmieniłeś **`package.json`**, ale **nie wypchnąłeś zaktualizowanego `package-lock.json`** (albo lock był generowany inną komendą niż `npm install --include=optional`). Naprawa: komenda wyżej → `git add package.json package-lock.json` → commit → push.

---

## 3. Ten projekt — skrypty z `package.json` (najczęściej)

Wszystko uruchamiasz tak: `npm run nazwa` (spacja po `run`).

| Polecenie           | Co robi                                                                                                                                                              |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`       | **Serwer developerski** (Vite) — strona w przeglądarce, odświeża się przy zmianach. Często: `npm run dev -- --host` jeśli chcesz wejść z telefonu w tej samej sieci. |
| `npm run build`     | **Buduje wersję produkcyjną** do folderu `dist` — sprawdza, czy projekt „się składa” bez błędów.                                                                     |
| `npm run preview`   | **Podgląd** zbudowanej wersji (po `build`) — lokalnie, jak prawie produkcja.                                                                                         |
| `npm run smoke`     | Krótki **„dym test”** — szybka weryfikacja (skrypt w repo).                                                                                                          |
| `npm run test`      | **Testy jednostkowe** (Vitest; bez ciężkich testów E2E).                                                                                                             |
| `npm run test:e2e`  | **Testy end-to-end** (Playwright — otwiera przeglądarkę, klika po aplikacji).                                                                                        |
| `npm run typecheck` | Sprawdza **TypeScript** bez budowania (`tsc --noEmit`).                                                                                                              |
| `npm run db:push`   | **Supabase:** wypchniecie **migracji bazy** na połączony projekt (`supabase db push`) — tylko gdy świadomie aktualizujesz schemat bazy.                              |

**Typowy dzień:** `npm install` (jak trzeba) → `npm run dev` → praca w Cursorze → czasem `npm run build`, żeby złapać błędy.

---

## 4. Git (wersje kodu, GitHub)

| Polecenie                        | Co robi                                                                                             |
| -------------------------------- | --------------------------------------------------------------------------------------------------- |
| `git status`                     | **Co się zmieniło**, co nowego, **na jakiej gałęzi** jesteś — zacznij tutaj, jak coś jest niejasne. |
| `git branch`                     | Lista gałęzi; `*` = aktywna.                                                                        |
| `git pull`                       | **Ściąga zmiany z internetu** na bieżącą gałąź (np. `main` na początku dnia).                       |
| `git add .`                      | „Weź pod uwagę” **wszystkie** zmiany przed commitem.                                                |
| `git add plik`                   | Tylko **jeden plik**.                                                                               |
| `git commit -m "opis"`           | **Zapis migawki** lokalnie z krótkim opisem.                                                        |
| `git push`                       | **Wyślij commity na GitHub** (kopia w chmurze).                                                     |
| `git checkout main`              | Przejdź na gałąź **`main`**.                                                                        |
| `git checkout inna-gałąź`        | Przełączenie — **uwaga:** zmienia pliki na dysku; wcześniej commit albo stash.                      |
| `git stash push -u -m "notatka"` | **Schowaj** robocze zmiany (także **nowe pliki**).                                                  |
| `git stash pop`                  | **Oddaj** ostatnio schowane zmiany.                                                                 |
| `git log --oneline -10`          | Ostatnie **10 commitów** — krótka historia.                                                         |

**Commit** = zapis u siebie w historii. **Push** = wysłanie na serwer. **Pull** = pobranie z serwera.

**Koniec dnia (prosty schemat):** `git status` → jeśli są zmiany: `git add .` → `git commit -m "..."` → opcjonalnie `git push`.

---

## 5. Supabase (tylko gdy dotykasz backendu / migracji)

Wymaga **zalogowania** (`supabase login`) i **powiązanego projektu** (konfiguracja w repo / CLI). Nie uruchamiaj „na ślepo”, jeśli nie aktualizujesz bazy.

| Polecenie         | Co robi (w skrócie)                                                |
| ----------------- | ------------------------------------------------------------------ |
| `supabase login`  | Logowanie do konta Supabase w przeglądarce.                        |
| `supabase link`   | Powiązanie folderu z **projektem** w chmurze.                      |
| `npm run db:push` | To samo co **wysłanie migracji** z tego repo (`supabase db push`). |

Szczegóły masz w dokumentacji Supabase i w folderze `supabase/migrations` w projekcie.

---

## 6. Gdzie co jest w tym repo (orientacja)

| Co                              | Gdzie szukać                                                     |
| ------------------------------- | ---------------------------------------------------------------- |
| Front aplikacji                 | `main.jsx`, `KuchniAI.jsx`, folder `src/`                        |
| Testy E2E                       | `tests/e2e/`                                                     |
| Migracje bazy                   | `supabase/migrations/`                                           |
| Funkcje Edge (backend Supabase) | `supabase/functions/`                                            |
| Zmienne środowiska (wzór)       | `.env.example` — **nie commituj** prawdziwego `.env` z sekretami |

---

## 7. Dwie rzeczy na zapamiętanie

1. **Lokalny folder ≠ automatycznie GitHub.** Żeby „mieć pewność aktualnych plików”: `git pull` na właściwej gałęzi + po agentach w chmurze: **ściągnij ich gałąź / zmerguj PR**, potem znów `pull` na `main`.

2. **Zanim skoczysz na inną gałąź:** `commit` albo `git stash push -u`, inaczej łatwo o chaos lub „znikanie” wersji.

---

_Plik z myślą o KuchniAI; skrypty `npm run` odpowiadają `package.json` w korzeniu projektu._
