# Katecheza w szkole – asystent katechety

Aplikacja webowa wspierająca świeckiego katechetę w Polsce w przygotowaniu i prowadzeniu lekcji religii rzymskokatolickiej w klasach I–VIII szkoły podstawowej. Zawiera edytowalny konspekt lekcji, tryb prezentacji dla uczniów, 7 typów ćwiczeń i quizów, bibliotekę materiałów, bibliotekę biblijną oraz moduł **Kontroli zgodności z nauczaniem Kościoła**.

> **Ważna uwaga:** Aplikacja wspiera pracę nauczyciela, ale nie zastępuje oceny merytorycznej katechety, obowiązującego programu nauczania ani zatwierdzonego podręcznika. Żaden materiał nie posiada urzędowego zatwierdzenia kościelnego i domyślnie zapisywany jest jako **„Wersja robocza”**.

## Praca w 100% lokalna i offline (bez AI i bez serwera)

Od wersji **1.5.0** aplikacja nie zawiera generatora AI ani backendu. Działa w całości po stronie przeglądarki jako statyczna aplikacja PWA:
- **Nie wymaga kluczy API** ani zewnętrznego serwera.
- **Nie wysyła treści lekcji, notatek ani materiałów** na żaden serwer.
- Działa również bez połączenia z internetem po pierwszym otwarciu / instalacji PWA.
- Mimo pracy wyłącznie lokalnej nie wpisuj w konspektach ani notatkach danych osobowych uczniów.

## Uruchomienie lokalne

1. Zainstaluj zależności:
   ```bash
   bun install --frozen-lockfile
   ```
   *(lub `npm install`)*
2. Uruchom środowisko deweloperskie:
   ```bash
   npm run dev
   ```
   Aplikacja będzie dostępna pod adresem `http://localhost:3000`.

## Publikacja na GitHub Pages

Projekt jest w pełni statyczną aplikacją Vite SPA. Aby włączyć automatyczną publikację (`.github/workflows/deploy.yml`), w repozytorium GitHub wybierz **Settings → Pages → Build and deployment → Source → GitHub Actions**.

## Instalacja jako PWA, tryb offline i IndexedDB

- Dane zapisywane są lokalnie w bazie **IndexedDB** (`katecheza_szkola_db`) z automatyczną jednorazową migracją wcześniejszych wpisów z `localStorage`.
- Dane lokalne **nie są szyfrowane** przez aplikację i mogą być widoczne dla innych użytkowników tego samego profilu przeglądarki.
- Aby usunąć wszystkie lokalne dane aplikacji z urządzenia, otwórz **Instrukcja obsługi i prywatność → Prywatność i bezpieczeństwo → Usuń wszystkie dane zapisane lokalnie**.

## Dokumentacja

- [`CHANGELOG.md`](./CHANGELOG.md) — historia zmian i wersjonowanie.
- [`SECURITY.md`](./SECURITY.md) oraz [`PRIVACY.md`](./PRIVACY.md) — dokumentacja archiwalna/informacyjna dotycząca bezpieczeństwa i prywatności.
- [`PRIVACY_NOTICE_TEMPLATE_PL.md`](./PRIVACY_NOTICE_TEMPLATE_PL.md) oraz [`LEGAL_COMPLIANCE_CHECKLIST_PL.md`](./LEGAL_COMPLIANCE_CHECKLIST_PL.md) — materiały pomocnicze przed publicznym wdrożeniem.
- [`ASSET_LICENSES.md`](./ASSET_LICENSES.md) oraz [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md) — ewidencja zasobów i zależności.

## Testy i weryfikacja

```bash
npm run lint
npm test
npm run build
```
