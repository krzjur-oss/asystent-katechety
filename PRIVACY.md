# Informacja o przepływie danych i prywatności (`PRIVACY.md`)

> Ten dokument opisuje techniczny przepływ danych w aplikacji **„Katecheza w szkole – asystent katechety”**. Nie stanowi gotowej klauzuli informacyjnej RODO ani porady prawnej — szablon do uzupełnienia przez administratora wdrożenia znajduje się w pliku [`PRIVACY_NOTICE_TEMPLATE_PL.md`](./PRIVACY_NOTICE_TEMPLATE_PL.md).

## 1. Dwa tryby działania

| Tryb | Gdzie trafiają dane | Wymagany backend |
|---|---|---|
| **Praca lokalna (domyślna)** | Wyłącznie przeglądarka użytkownika (`IndexedDB` / awaryjnie `localStorage`) | Nie |
| **Generator AI (opcjonalny)** | Wybrane pola formularza wysyłane są przez backend (`POST /api/generate-lesson`) do skonfigurowanego dostawcy AI | Tak (`dist-server/server.js`) |

## 2. Dane przechowywane lokalnie na urządzeniu

Baza **IndexedDB**: `katecheza_szkola_db` (wersja schematu `1`, magazyn obiektów `kv`).  
W przypadku starszych zapisów wykonywana jest automatyczna jednorazowa migracja z `localStorage` bez usuwania starszych wpisów.

| Klucz IndexedDB | Starszy klucz `localStorage` | Zawartość | Cel |
|---|---|---|---|
| `settings` | `katecheza_szkola_settings_v2` | Bieżące ustawienia lekcji (klasa, temat, czas, forma pracy, program, podręcznik, notatki diecezjalne, uwagi katechety, odnośnik/cytat biblijny) | Wygoda powrotu do ostatniego formularza |
| `lesson` | `katecheza_szkola_lesson_v2` | Aktywny konspekt lekcji wraz z etapami, ćwiczeniami, statusem i historią wersji | Edycja, prezentacja i wydruk |
| `classProfiles` | `katecheza_szkola_class_profiles_v1` | Zapisane ustawienia podstawy programowej, programu i podręcznika osobno dla klas I–VIII | Szybkie przełączanie między klasami |
| `savedLessons` | `katecheza_szkola_saved_lessons_v1` | Lista zapisanych konspektów z zakładki „Zapisane konspekty” | Archiwum katechety na urządzeniu |
| `biblicalLibrary` | `katecheza_szkola_biblical_lib_v1` | Wpisy biblioteki biblijnej (cytat, parafraza, komentarz, opcjonalne dane wydania/tłumacza) | Wielokrotne używanie materiałów |
| `doctrinalSources` | `katecheza_szkola_doctrinal_sources_v1` | Rejestr źródeł używanych w module kontroli zgodności | Weryfikacja źródeł przez katechetę |
| `teacherLibrary` | `katecheza_szkola_teacher_library_v1` | Biblioteka materiałów: konspekty, ćwiczenia, quizy, karty pracy i powiązania | Panel nauczyciela i kopie JSON |
| `noAiNoticeDismissed` | `katecheza_szkola_no_ai_notice_dismissed_v1` | Informacja o zamknięciu komunikatu „tryb bez funkcji AI” | Preferencja interfejsu |

### Właściwości zapisu lokalnego
- Dane **nie są szyfrowane** przez aplikację. Mogą być dostępne osobom mającym dostęp do tego samego profilu przeglądarki lub urządzenia.
- Brak kont uczniów, brak profilowania wiary i brak zapisu wyników quizów pod nazwiskami.
- Dane można usunąć w oknie **Instrukcja obsługi i prywatność → Prywatność i bezpieczeństwo → Usuń wszystkie dane zapisane lokalnie** (usuwa wyłącznie dane tej aplikacji oraz ewentualne cache z prefiksem `katecheza-`).

## 3. Dane przekazywane do dostawcy AI

Wyłącznie po kliknięciu przycisku generowania AI (gdy skonfigurowany jest backend):
- `grade`, `topic`, `durationMinutes`, `lessonType`, `workForm`, `individualTeaching`, `difficulty`, `resources`, `otherResources`, `curriculumChoice`, `biblicalReference`, `programName`, `textbookTitleAndNumber`, `dioceseNotes`, `curriculumExcerpt`, `teacherRemarks`.
- Pole `pastedBiblicalText` (wklejony cytat biblijny) **nie jest wysyłane** do backendu AI z `LessonSettingsForm`.
- Wysłane treści **opuszczają urządzenie** i trafiają do dostawcy skonfigurowanego po stronie serwera (`Gemini`, `Magisterium AI`, `OpenAI` lub inne `API zgodne z OpenAI`).
- **Uwaga o retencji i `store: false`:** parametr API `store: false` ustawiony w adapterze Gemini **nie stanowi uniwersalnej gwarancji braku przechowywania treści** po stronie dostawcy (logi nadużyć, polityka retencji konta/planu) ani nie dotyczy pozostałych adapterów. Warunki przetwarzania, lokalizacja danych, podwykonawcy oraz ewentualne transfery poza EOG zależą od konkretnego dostawcy, wybranego planu i zawartej umowy.

Przed wysłaniem uruchomiony zostaje lokalny mechanizm ograniczania ryzyka (`scanTextForPotentialPii`), który blokuje typowe identyfikatory (PESEL, e-mail, numer telefonu) i ostrzega przy wybranych wzorcach. Wykryte wartości **nie są logowane ani zapisywane**. Mechanizm nie rozpoznaje wszystkich danych osobowych i nie zastępuje ostrożności użytkownika.

## 4. Dane techniczne i logi

- Aplikacja nie zawiera kodu analityki ani zewnętrznej telemetrii.
- HTML ładuje fonty (`Lora`, `Plus Jakarta Sans`) z Google Fonts (`fonts.googleapis.com`, `fonts.gstatic.com`), co technicznie wiąże się z wysłaniem żądania HTTP (m.in. adres IP, nagłówki przeglądarki) do serwerów Google, chyba że administrator wdrożenia zamieni fonty na lokalnie hostowane.
- Hosting statyczny (np. GitHub Pages) lub hosting Node.js może zbierać własne techniczne logi serwera (adres IP, ścieżka, czas żądania) — zakres i retencja: `[DO UZUPEŁNIENIA PRZEZ ADMINISTRATORA WDROŻENIA]`.

## 5. Role i okresy retencji

- Administrator danych dla konkretnego wdrożenia: `[DO UZUPEŁNIENIA]`
- Podmioty przetwarzające / dostawcy hostingu i AI: `[DO UZUPEŁNIENIA PO POTWIERDZENIU]`
- Okresy retencji logów i kopii zapasowych: `[DO UZUPEŁNIENIA]`
