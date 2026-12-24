# Katecheza w szkole – asystent katechety

Aplikacja webowa wspierająca świeckiego katechetę w Polsce w przygotowaniu i prowadzeniu lekcji religii rzymskokatolickiej w klasach I–VIII szkoły podstawowej. Zawiera konspekt lekcji, tryb prezentacji dla uczniów, 7 typów ćwiczeń i quizów, bibliotekę materiałów, bibliotekę biblijną oraz moduł **Kontroli zgodności z nauczaniem Kościoła**.

> **Ważna uwaga:** Aplikacja wspiera pracę nauczyciela, ale nie zastępuje oceny merytorycznej katechety, obowiązującego programu nauczania ani zatwierdzonego podręcznika. Żadna wygenerowana propozycja AI nie posiada urzędowego zatwierdzenia kościelnego i zawsze zaczyna jako **„Wersja robocza”**.

## Dokumentacja bezpieczeństwa i prywatności
- [`SECURITY.md`](./SECURITY.md) — model zagrożeń, zabezpieczenia backendu/frontendu i znane ograniczenia.
- [`PRIVACY.md`](./PRIVACY.md) — inwentaryzacja danych lokalnych (IndexedDB) i przepływu do dostawców AI.
- [`PRIVACY_NOTICE_TEMPLATE_PL.md`](./PRIVACY_NOTICE_TEMPLATE_PL.md) — szablon informacji o prywatności do uzupełnienia przed wdrożeniem.
- [`LEGAL_COMPLIANCE_CHECKLIST_PL.md`](./LEGAL_COMPLIANCE_CHECKLIST_PL.md) — checklista RODO, art. 13b ustawy o systemie oświaty, praw autorskich i AI Act.
- [`ASSET_LICENSES.md`](./ASSET_LICENSES.md) oraz [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md) — ewidencja zasobów i zależności.
- [`CHANGELOG_SECURITY.md`](./CHANGELOG_SECURITY.md) — lista zmian audytowych.

## Uruchomienie lokalne

1. Zainstaluj zależności:
   ```bash
   npm ci
   ```
   *(lub `bun install --frozen-lockfile`, jeśli środowisko korzysta z Bun i `bun.lock`)*
2. Skopiuj plik `.env.example` do `.env` i opcjonalnie skonfiguruj wybranego dostawcę AI. Bez klucza aplikacja działa w pełni na lekcji pokazowej i edycji ręcznej.
3. Uruchom środowisko developerskie:
   ```bash
   npm run dev
   ```
   Aplikacja będzie dostępna pod adresem `http://localhost:3000`.

## Tryb produkcyjny (hosting Node.js z backendem AI)

Backend kompilowany jest jawnie do JavaScript (`dist-server/server.js`), dzięki czemu nie polega na eksperymentalnym uruchamianiu `.ts` bezpośrednio w Node:

```bash
npm run build
npm run build:server
NODE_ENV=production npm start
```

Wszystkie klucze API przechowywane są wyłącznie po stronie serwera (nigdy w przeglądarce ani zmiennych `VITE_*`). Przed wystawieniem publicznym skonfiguruj w zmiennych środowiskowych (patrz `.env.example`):
- wybranego dostawcę (`GEMINI_API_KEY`, `MAGISTERIUM_API_KEY`, `OPENAI_API_KEY` lub `AI_API_KEY` + `AI_BASE_URL` + opcjonalnie `AI_ALLOWED_HOSTS`),
- `ALLOWED_ORIGINS` (jeśli frontend działa pod inną domeną),
- `TRUST_PROXY` (liczba hopów lub lista IP/CIDR, gdy serwer stoi za reverse proxy — bezwarunkowe `true` jest ignorowane),
- `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX_REQUESTS`, `MAX_CONCURRENT_REQUESTS`,
- opcjonalnie `API_ACCESS_TOKEN` (jeśli brak, chroń publiczny endpoint w warstwie infrastruktury / WAF / hostingu),
- `ENABLE_HSTS="true"` wyłącznie za poprawnie skonfigurowanym HTTPS.

## Prywatność i dostawcy AI

- **Nie wpisuj danych osobowych uczniów** ani informacji o ich zdrowiu, rodzinie, sytuacji osobistej czy przekonaniach.
- Treści wysłane do generatora AI **opuszczają urządzenie** i trafiają do skonfigurowanego dostawcy AI.
- Parametr API `store: false` (używany w adapterze Gemini) nie gwarantuje braku retencji po stronie dostawcy ani innych integracji. Warunki przechowywania, lokalizacja danych i ewentualne transfery poza EOG zależą od dostawcy, planu i umowy.
- Przed wysłaniem formularz uruchamia lokalny filtr ostrzegawczy/blokujący dla typowych identyfikatorów (PESEL, e-mail, numer telefonu) bez zapisywania wykrytych wartości; nie rozpoznaje on jednak wszystkich danych osobowych i nie zastępuje ostrożności użytkownika.

## Publikacja na GitHub Pages (tryb statyczny bez AI)

GitHub Pages udostępnia wyłącznie pliki statyczne i **nie publikuje backendu ani sekretów**. Po wdrożeniu na GitHub Pages aplikacja automatycznie wykrywa brak serwera AI i działa w pełnym trybie ręcznym i offline (IndexedDB + PWA).

Aby włączyć automatyczną publikację (`.github/workflows/deploy.yml`), w repozytorium GitHub wybierz **Settings → Pages → Build and deployment → Source → GitHub Actions**.

## Instalacja jako PWA, tryb offline i IndexedDB

- Dane zapisywane są lokalnie w bazie **IndexedDB** (`katecheza_szkola_db`) z automatyczną jednorazową migracją wcześniejszych wpisów z `localStorage`.
- Dane lokalne **nie są szyfrowane** przez aplikację i mogą być widoczne dla innych użytkowników tego samego profilu przeglądarki.
- Aby usunąć wszystkie lokalne dane aplikacji z urządzenia, otwórz **Instrukcja obsługi i prywatność → Prywatność i bezpieczeństwo → Usuń wszystkie dane zapisane lokalnie**.

## Testy i weryfikacja

```bash
npm run lint
npm test
npm run build
npm run build:server
```
