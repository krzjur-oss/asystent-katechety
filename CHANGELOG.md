# Historia zmian (CHANGELOG)

Aplikacja **„Katecheza w szkole – asystent katechety”** stosuje wersjonowanie semantyczne (`MAJOR.MINOR.PATCH`). Numer wersji w tym pliku jest zsynchronizowany z `package.json` oraz `src/data/appVersion.ts`.

## [1.5.0] – 2026-12-25
### Usunięcie generatora AI — 100% pracy lokalnej i offline
Usunięto w całości generator AI oraz serwer backendowy. Aplikacja jest teraz w pełni statycznym narzędziem PWA gotowym do publikacji na GitHub Pages bez kluczy API.

- **Zmiana:** Usunięto generator AI, backend Node.js/Express oraz zbędne zależności serwerowe — żadne treści nie opuszczają przeglądarki użytkownika.
- **Zmiana:** Usunięto przyciski generowania AI, baner „tryb bez funkcji AI” oraz formularzowe blokady wysyłki do AI; wszystkie funkcje ręczne, biblioteka materiałów, quizy, prezentacja i wydruki A4 pozostały bez zmian.
- **Poprawka:** Uproszczono uruchamianie i publikację na GitHub Pages do czystego Vite SPA (bez zmiennej `VITE_API_BASE_URL` i bez serwera WebSocket z middleware Express).
- **Bezpieczeństwo:** Zachowano pełną kompatybilność wsteczną z lokalną bazą IndexedDB (`katecheza_szkola_db`) oraz istniejącymi kopiami zapasowymi JSON.

## [1.4.0] – 2026-12-24
### Wersjonowanie, historia zmian i informacje o aktualizacjach
Aplikacja pokazuje teraz aktualny numer wersji, datę kompilacji, pełną listę zmian oraz informuje o dostępnych i zainstalowanych aktualizacjach.

- **Nowość:** Dodano widoczny numer wersji w stopce aplikacji oraz okno „Wersja programu i historia zmian”.
- **Nowość:** Dodano powiadomienie po aktualizacji do nowszej wersji z bezpośrednim skrótem do listy zmian.
- **Nowość:** Dodano ręczny przycisk „Sprawdź aktualizacje” współpracujący z trybem PWA i obsługą offline.
- **Zmiana:** Zsynchronizowano numer wersji między `package.json`, aplikacją oraz plikiem `CHANGELOG.md`.

## [1.3.0] – 2026-12-24
### Wzmocnienie bezpieczeństwa, prywatności i dokumentacji
Wdrożono poprawki po audycie backendu AI, ochrony danych uczniów, importu plików oraz procesu wydawniczego.

- **Bezpieczeństwo:** Dodano limit zapytań, limit jednoczesnych wywołań AI, allowlistę CORS, opcjonalny token dostępu, nagłówki bezpieczeństwa (helmet/CSP) oraz ścisłą walidację Zod wejścia i odpowiedzi modelu.
- **Bezpieczeństwo:** Rozszerzono walidację adresów zewnętrznych dostawców AI (`ipaddr.js`, przypięcie zweryfikowanego IP, blokada przekierowań i limit rozmiaru odpowiedzi).
- **Bezpieczeństwo:** Dodano lokalny filtr ostrzegania i blokady dla silnych identyfikatorów (PESEL, e-mail, numer telefonu) przed wysłaniem formularza do AI — bez zapisywania wykrytych wartości.
- **Nowość:** Dodano zakładkę „Prywatność i bezpieczeństwo” w oknie instrukcji oraz funkcję „Usuń wszystkie dane zapisane lokalnie” z opcją wcześniejszego pobrania kopii.
- **Poprawka:** Dodano limit 5 MB i sprawdzanie wersji formatu przy imporcie JSON, filtrowanie URL obrazów oraz opcjonalne metadane wydania i tłumacza w bibliotece biblijnej.
- **Zmiana:** Dodano kompilację backendu produkcyjnego (`dist-server/server.js`), skan podatności w CI oraz dokumenty `SECURITY.md`, `PRIVACY.md`, szablon klauzuli prywatności, checklistę prawną i ewidencję licencji.

## [1.2.0] – 2026-12-24
### Biblioteka materiałów katechety
Rozbudowano dział „Materiały” o pełny panel nauczyciela do ręcznego tworzenia, łączenia i drukowania materiałów.

- **Nowość:** Dodano panel „Biblioteka materiałów” dla konspektów, ćwiczeń (6 typów), quizów i kart pracy.
- **Nowość:** Dodano tryb wyświetlania pytań quizu klasie z przyciskiem pokazania poprawnej odpowiedzi (bez kont uczniów i rankingów).
- **Nowość:** Dodano podgląd i wyraźnie rozdzielony wydruk czarno-biały: wersja ucznia (bez odpowiedzi) oraz wersja katechety (z odpowiedziami).
- **Nowość:** Dodano eksport i import kopii zapasowej biblioteki (JSON) z wykrywaniem duplikatów oraz zestaw demonstracyjny „Miłosierny Samarytanin”.

## [1.1.0] – 2026-12-24
### Tryb offline (PWA), IndexedDB i publikacja na GitHub Pages
Aplikację można zainstalować na urządzeniu i używać bez internetu; poprawiono też działanie na hostingu statycznym.

- **Nowość:** Wdrożono PWA (manifest, ikony, service worker, przycisk instalacji oraz wskaźnik trybu offline).
- **Nowość:** Dodano lokalną bazę IndexedDB (`katecheza_szkola_db`) z automatyczną jednorazową migracją starszych danych z `localStorage`.
- **Zmiana:** Zapewniono pełną pracę w trybie bez funkcji AI na GitHub Pages oraz obsługę wielu dostawców AI wyłącznie po stronie serwera.
- **Poprawka:** Rozwiązano konflikt zależności `esbuild` w GitHub Actions podczas instalacji pakietów.

## [1.0.0] – 2026-12-24
### Pierwsza wersja „Katecheza w szkole – asystent katechety”
Podstawowe środowisko pracy katechety dla klas I–VIII szkoły podstawowej.

- **Nowość:** Edytowalny konspekt lekcji, profile klas I–VIII, tryb nauczania indywidualnego oraz wybór podstawy programowej (2018 / 2025).
- **Nowość:** Tryb prezentacji „Pokaż uczniom”, 7 typów ćwiczeń i quizów, wydruki A4, biblioteka biblijna oraz eksport JSON/TXT.
- **Nowość:** Moduł „Kontrola zgodności z nauczaniem Kościoła” z rejestrem źródeł, oznaczaniem cytatu i parafrazy, listą kontrolną i historią wersji.
