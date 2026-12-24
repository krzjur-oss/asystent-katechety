# Katecheza w szkole – asystent katechety

Aplikacja webowa wspierająca świeckiego katechetę w Polsce w przygotowaniu i prowadzeniu lekcji religii rzymskokatolickiej w klasach I–VIII szkoły podstawowej. Zawiera konspekt lekcji, tryb prezentacji dla uczniów, interaktywne ćwiczenia i quizy, bibliotekę materiałów oraz moduł **Kontroli zgodności z nauczaniem Kościoła**.

> **Ważna uwaga:** Aplikacja wspiera pracę nauczyciela, ale nie zastępuje oceny merytorycznej katechety, obowiązującego programu nauczania ani zatwierdzonego podręcznika. Żadna wygenerowana propozycja AI nie posiada urzędowego zatwierdzenia kościelnego i zawsze zaczyna jako **„Wersja robocza”**.

## Uruchomienie lokalne

1. Zainstaluj zależności:
   ```bash
   npm install
   ```
2. Skopiuj plik `.env.example` do `.env` i skonfiguruj wybranego dostawcę AI (patrz niżej). Bez klucza aplikacja działa w pełni na lekcji pokazowej i edycji ręcznej.
3. Uruchom serwer developerski:
   ```bash
   npm run dev
   ```
   Aplikacja będzie dostępna pod adresem `http://localhost:3000`.

## Konfiguracja własnego klucza AI (wielu dostawców)

Wszystkie klucze API przechowywane są wyłącznie po stronie serwera (w pliku `.env` lub zmiennych środowiskowych hostingu) — nigdy nie są wysyłane do przeglądarki ani zapisywane w repozytorium.

### Opcja 1: Google Gemini (domyślna w AI Studio)
```env
AI_PROVIDER="gemini"
GEMINI_API_KEY="twoj_klucz_gemini"
```

### Opcja 2: Magisterium AI
```env
AI_PROVIDER="magisterium"
MAGISTERIUM_API_KEY="twoj_klucz_magisterium"
# opcjonalnie (domyślnie: magisterium-1 oraz https://www.magisterium.com/api/v1)
AI_MODEL="magisterium-1"
```

### Opcja 3: OpenAI
```env
AI_PROVIDER="openai"
OPENAI_API_KEY="twoj_klucz_openai"
# opcjonalnie (domyślnie: gpt-4o-mini)
AI_MODEL="gpt-4o-mini"
```

### Opcja 4: Inne API zgodne ze standardem OpenAI
```env
AI_PROVIDER="openai_compatible"
AI_API_KEY="twoj_klucz"
AI_BASE_URL="https://adres-dostawcy/v1"
AI_MODEL="nazwa-modelu"
```

Serwer akceptuje w `AI_BASE_URL` wyłącznie publiczne adresy `https://` i nie podąża za przekierowaniami HTTP. Jeśli nie ustawisz `AI_PROVIDER`, aplikacja automatycznie wybierze pierwszy dostępny klucz w kolejności: `GEMINI_API_KEY` → `MAGISTERIUM_API_KEY` → `OPENAI_API_KEY` → `AI_API_KEY` + `AI_BASE_URL`.

## Publikacja na GitHub Pages (tryb bez AI)

GitHub Pages udostępnia wyłącznie pliki statyczne (nie uruchamia serwera Node.js `server.ts`). Po opublikowaniu na GitHub Pages aplikacja automatycznie wykrywa brak serwera AI, wyświetla przy pierwszym uruchomieniu jasną informację i działa **w pełnym trybie bez funkcji AI** — dostępne są lekcja pokazowa, ręczne tworzenie i edycja konspektu, ustawienia klas i podstawy programowej, tryb prezentacji „Pokaż uczniom”, 7 typów ćwiczeń i quizów, wydruk A4, „Moje materiały” oraz moduł „Kontrola zgodności z nauczaniem Kościoła”.

Ze względów bezpieczeństwa aplikacja celowo nie zawiera pola do wpisywania kluczy API w przeglądarce (na hostingu statycznym klucz przechowywany po stronie klienta byłby narażony na odczyt przez skrypty, a większość dostawców blokuje bezpośrednie zapytania z przeglądarki). Jeżeli chcesz włączyć generator AI także przy frontendzie na GitHub Pages:

1. Uruchom backend (`server.ts`) na osobnym hostingu Node.js (np. Cloud Run, Render, Railway) i tam ustaw klucz w zmiennych środowiskowych (`GEMINI_API_KEY`, `MAGISTERIUM_API_KEY` lub `OPENAI_API_KEY`).
2. Podczas budowy wersji statycznej ustaw zmienną `VITE_API_BASE_URL="https://adres-twojego-backendu"` (np. w GitHub: **Settings → Secrets and variables → Actions → Variables**).

Aby włączyć automatyczną publikację z dołączonego workflow (`.github/workflows/deploy.yml`), w repozytorium na GitHubie przejdź do **Settings → Pages → Build and deployment → Source** i wybierz **GitHub Actions**.

## Instalacja jako PWA, tryb offline i IndexedDB

- Aplikację można zainstalować na komputerze lub urządzeniu mobilnym (przycisk **„Zainstaluj aplikację”** w stopce lub instrukcja dla iOS Safari).
- Dzięki *service workerowi* (konfiguracja `vite-plugin-pwa`) po pierwszym otwarciu wszystkie lokalne funkcje (konspekt, prezentacja, quizy, wydruk, materiały, kontrola zgodności) działają **w trybie offline**. Generator AI wymaga internetu i backendu.
- Dane są przechowywane lokalnie w bazie **IndexedDB** (`katecheza_szkola_db`) z automatyczną jednorazową migracją wcześniejszych zapisów z `localStorage`.

## Testy i budowa produkcyjna

```bash
node --test tests/doctrinalChecks.test.ts
npm run build
npm start
```
