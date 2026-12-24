# Bezpieczeństwo aplikacji „Katecheza w szkole – asystent katechety”

## 1. Zgłaszanie podatności

Jeśli wykryjesz podatność bezpieczeństwa, nie publikuj szczegółów w publicznym zgłoszeniu (*issue*). Przekaż opis problemu, kroki odtworzenia i ewentualny wpływ na adres kontaktowy opiekuna repozytorium:

- **Kontakt:** `[UZUPEŁNIĆ – ADRES E-MAIL OPIEKUNA PROJEKTU / SECURITY]`
- **Wspierane wersje:** bieżąca główna gałąź repozytorium (`main`).

## 2. Architektura i model zagrożeń

Aplikacja działa w dwóch wariantach:

1. **Tryb statyczny (np. GitHub Pages):** brak backendu, brak kluczy API w przeglądarce, wszystkie funkcje ręczne działają lokalnie w przeglądarce (IndexedDB + PWA/offline).
2. **Tryb pełny (Node.js / Express + `dist-server/server.js`):** serwer pośredniczy w wywołaniach AI (`GET /api/ai-status`, `POST /api/generate-lesson`), chroniąc klucze dostawców w zmiennych środowiskowych serwera.

### Główne wejścia niezaufane
- Żądania HTTP do `/api/ai-status` oraz `POST /api/generate-lesson` (nagłówki `Origin`, `Host`, `Authorization`, `Content-Type`, ciało JSON).
- Zmienna środowiskowa `AI_BASE_URL` (dla własnego endpointu zgodnego z OpenAI).
- Odpowiedzi modeli AI (niezaufany tekst / JSON).
- Importowane pliki JSON (kopie biblioteki materiałów i pojedyncze konspekty).
- Pola tekstowe użytkownika (ryzyko przypadkowego wprowadzenia danych osobowych uczniów przed wysłaniem do AI).

## 3. Wdrożone zabezpieczenia techniczne

- **Brak sekretów w przeglądarce:** klucze `GEMINI_API_KEY`, `MAGISTERIUM_API_KEY`, `OPENAI_API_KEY`, `AI_API_KEY` występują wyłącznie po stronie serwera. Żadna zmienna `VITE_*` nie zawiera sekretów.
- **Ograniczanie nadużyć backendu:** konfigurowalny limiter częstotliwości (`RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX_REQUESTS`) oraz limit jednoczesnych żądań AI (`MAX_CONCURRENT_REQUESTS`).
- **Opcjonalna ochrona dostępu backendu:** zmienna `API_ACCESS_TOKEN` wymusza nagłówek `Authorization: Bearer <token>` (porównywany w stałym czasie przez SHA-256 + `timingSafeEqual`). Jeżeli zmienna nie jest ustawiona, publiczny endpoint musi być chroniony w warstwie infrastruktury (WAF, gateway, kontrola dostępu hostingu).
- **Reverse proxy (`TRUST_PROXY`):** domyślnie `false`. Serwer ignoruje bezwarunkowe `TRUST_PROXY=true`, aby ograniczyć ryzyko fałszowania `X-Forwarded-For` — podaj dokładną liczbę hopów (`1..10`) lub listę IP/CIDR.
- **CORS i ochrona cross-origin:** konfiguracja przez `ALLOWED_ORIGINS` (brak wildcard `*` z poświadczeniami). Bez `ALLOWED_ORIGINS` żądania cross-origin `POST` są odrzucane (403).
- **Walidacja wejścia i wyjścia (Zod):** ścisłe typy (np. `"false"` nie jest konwertowane na `true`), limity długości i zakresu, `Content-Type: application/json`, limit rozmiaru body (`64kb`), obsługa błędów parsera JSON bez stack trace oraz walidacja odpowiedzi modelu AI (schemat, `noteType`, indeksy quizu, suma czasu etapów zgodna z `durationMinutes`). Niepoprawny wynik modelu zwraca HTTP `502`.
- **Ochrona przed SSRF i DNS rebinding:** `AI_BASE_URL` wymaga `https://`, brak danych uwierzytelniających i parametrów query/hash, walidację IP przy użyciu `ipaddr.js` (dozwolony wyłącznie publiczny zakres `unicast`), opcjonalną allowlistę `AI_ALLOWED_HOSTS`, rozwiązywanie i przypięcie publicznego IP w trakcie `https.request` oraz całkowite blokowanie przekierowań (`3xx`).
- **Nagłówki HTTP i CSP:** `helmet` (w produkcji restrykcyjna `Content-Security-Policy` bez `unsafe-inline`/`unsafe-eval`, `frame-ancestors`, `Referrer-Policy`, `X-Content-Type-Options: nosniff`, `Permissions-Policy`, opcjonalny `Strict-Transport-Security` gdy `ENABLE_HSTS=true`).
- **Limit odpowiedzi upstream i anulowanie:** twardy limit `512 KB` odpowiedzi od dostawcy AI, timeout `45 s`, anulowanie przy rozłączeniu klienta.
- **Bezpieczny import JSON i URL obrazów:** limit pliku `5 MB`, kontrola `schemaVersion`, limity liczby elementów, brak renderowania importowanych danych jako surowy HTML, filtrowanie `imageUrl` (wyłącznie lokalne zasoby `./src/assets/...` lub `https://`).
- **Ochrona prywatności przy wysyłce do AI:** ostrzeżenia przy polach formularza oraz lokalne wykrywanie silnych identyfikatorów (PESEL, e-mail, telefon) blokujące wysyłkę — bez logowania i przechowywania wykrytych wartości.

## 4. Znane ograniczenia i kwestie do nadzoru

- **Limiter w pamięci procesu:** `createRateLimiter` działa w pojedynczej instancji Node.js. Przy skalowaniu poziomym lub serwerach serverless zastosuj limiter współdzielony (np. Redis / WAF / API Gateway).
- **Brak szyfrowania danych lokalnych:** dane w IndexedDB (`katecheza_szkola_db`) nie są szyfrowane przez aplikację — osoby z dostępem do tego samego profilu przeglądarki mogą je odczytać.
- **Zależności narzędziowe (build-time):** skan `bun audit` na moment wdrożenia poprawek wykazał 3 umiarkowane (moderate) zgłoszenia w pośrednich zależnościach `vite-plugin-pwa > workbox-build > glob/minimatch` (używanych wyłącznie w czasie budowania statycznego, nie w kodzie przeglądarki ani serwera API). Należy monitorować aktualizacje `vite-plugin-pwa` / `workbox-build`.
- **Ochrona przed atakami w trybie dev:** w trybie developerskim (`NODE_ENV !== 'production'`) restrykcyjne CSP jest wyłączone ze względu na wymagania Vite. Nie uruchamiaj trybu developerskiego w środowisku produkcyjnym.
- **Brak logowania treści:** serwer nie zapisuje promptów ani treści użytkownika w logach, ale platforma hostingowa może prowadzić własne logi dostępowe (adres IP, nagłówki, znacznik czasu).
