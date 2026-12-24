# Prompt naprawczy – Asystent Katechety
## Audyt bezpieczeństwa i zgodności z prawem Polski/UE

**Projekt:** `asystent-katechety-main`  
**Cel:** wdrożenie poprawek bezpieczeństwa, prywatności, dokumentacji prawnej i jakości procesu wydawniczego na podstawie audytu repozytorium.  
**Zasada nadrzędna:** poprawiaj istniejący projekt, nie twórz go od nowa.

---

## 1. Rola i sposób pracy

Działasz jako doświadczony inżynier bezpieczeństwa aplikacji webowych, programista TypeScript/React/Node.js oraz specjalista privacy-by-design. Pracujesz bezpośrednio na dostarczonym repozytorium.

Przed rozpoczęciem:
1. Przeanalizuj całe repozytorium, a nie tylko pliki wymienione w tym promptcie.
2. Ustal faktyczny stan kodu i zweryfikuj, czy wskazane niżej problemy nadal występują.
3. Nie zakładaj, że wstępny audyt jest nieomylny. Jeśli problem nie występuje albo został już naprawiony, nie wprowadzaj zbędnej zmiany – odnotuj to w raporcie.
4. Zidentyfikuj używane wersje bibliotek, skrypty, środowisko uruchomieniowe, hosting oraz sposób komunikacji frontend–backend.
5. Zrób kopię/commit bazowy lub pracuj na osobnej gałęzi, jeśli środowisko na to pozwala.

Po analizie przedstaw krótki plan zmian, a następnie wykonaj je. Nie kończ na samych zaleceniach.

## 2. Bezwzględne ograniczenia – zachowanie aplikacji

Nie wolno:
- przebudowywać aplikacji od zera;
- zmieniać jej nazwy, identyfikacji wizualnej, kolorystyki ani ogólnego układu interfejsu bez konieczności;
- usuwać lub ograniczać istniejących funkcji użytkowych;
- zmieniać logiki dydaktycznej i merytorycznej konspektów bez uzasadnienia;
- usuwać obsługi klas I–VIII, trybu nauczania indywidualnego, dwóch podstaw programowych, ustawień programu/podręcznika/notatek diecezjalnych;
- usuwać sześciu etapów konspektu, quizów i siedmiu typów aktywności;
- usuwać trybu prezentacji „Pokaż uczniom”, wydruków A4, biblioteki biblijnej, kontroli zgodności z nauczaniem Kościoła, historii wersji, importu/eksportu JSON/TXT, PWA ani trybu offline;
- zmieniać bez potrzeby formatu danych użytkownika lub nazw kluczowych pól JSON;
- wprowadzać obowiązkowych kont użytkowników, jeżeli nie są niezbędne dla konkretnego wdrożenia;
- umieszczać sekretów API w kodzie frontendowym, plikach `VITE_*`, repozytorium, logach lub odpowiedziach HTTP;
- deklarować zgodności z RODO, AI Act lub prawem autorskim bez sprawdzenia warunków faktycznego wdrożenia.

Zachowaj kompatybilność wsteczną zapisanych materiałów. Każda konieczna migracja danych musi być wersjonowana, bezpieczna, idempotentna i przetestowana na danych ze starszych wersji. Nie usuwaj danych użytkownika podczas migracji.

## 3. Priorytet P0 – bezpieczeństwo backendu AI

### 3.1. Ochrona endpointów

Sprawdź `server.ts`, w szczególności:
- `GET /api/ai-status`
- `POST /api/generate-lesson`

Wprowadź zabezpieczenia adekwatne do architektury i sposobu wdrożenia:

1. Dodaj ograniczanie częstotliwości żądań (rate limiting) dla endpointu generowania. Limity powinny być konfigurowalne zmiennymi środowiskowymi, mieć rozsądne wartości domyślne i zwracać HTTP 429 z bezpiecznym komunikatem.
2. Zastosuj limity jednoczesnych żądań i ochronę przed kosztownymi seriami generowania.
3. Uwzględnij, że aplikacja może działać za reverse proxy. Nie ufaj bezwarunkowo `X-Forwarded-For`; skonfiguruj `trust proxy` zgodnie z dokumentacją i topologią hostingu. Nie ustawiaj go globalnie na `true` bez uzasadnienia.
4. Jeżeli backend ma być publiczny, zapewnij możliwość włączenia uwierzytelniania/ochrony dostępu po stronie serwera. Nie dodawaj sekretu do frontendu. Preferuj integrację z mechanizmem tożsamości hostingu lub krótkotrwałe tokeny sesyjne. Nie implementuj pozornego „sekretnego nagłówka” w statycznym frontendzie jako skutecznego uwierzytelniania – każdy użytkownik może go odczytać.
5. Jeśli uwierzytelnianie nie jest konfigurowane, udokumentuj, że publiczny endpoint pozostaje dostępny i musi być chroniony przez warstwę infrastruktury (np. gateway, WAF, kontrolę dostępu hostingu). Nie blokuj lokalnego trybu developerskiego.
6. Zabezpiecz endpoint przed żądaniami cross-origin/CSRF stosownie do wybranego modelu uwierzytelniania. Wprowadź allowlistę originów konfigurowaną po stronie serwera. Nie stosuj `Access-Control-Allow-Origin: *` razem z poświadczeniami.
7. Dodaj limity rozmiaru body oraz obsługę błędów parsera JSON bez ujawniania stack trace.
8. Ogranicz metody HTTP i typy treści do wymaganych przez API.
9. Rozważ limity całkowitego czasu obsługi żądania i poprawne anulowanie żądania upstream, gdy klient się rozłączy.

### 3.2. Walidacja wejścia i wyjścia

Obecne ręczne ograniczenia pól w `POST /api/generate-lesson` należy zachować i uzupełnić.

1. Wprowadź centralny schemat walidacji wejścia (np. Zod lub równoważne narzędzie, o ile nie powoduje nieuzasadnionego rozrostu zależności).
2. Waliduj typy, długości, zakresy, enumy, liczbę elementów tablic i wartości logiczne. Nie konwertuj dowolnych wartości na `Boolean` w sposób, który może dawać zaskakujące wyniki (np. tekst `"false"`).
3. Zamiast po cichu przycinać błędne wartości, zwracaj czytelny błąd walidacji, z wyjątkiem sytuacji, w których bezpieczna normalizacja jest jawnie uzasadniona.
4. Zdefiniuj schemat odpowiedzi konspektu i waliduj nim wynik modelu AI po `extractJsonObject`, zanim zostanie zwrócony do klienta.
5. Zweryfikuj wymagane pola, typy, długości tekstów, zakresy czasu, liczbę etapów, dozwolone `noteType`, strukturę quizów, indeksy odpowiedzi i poprawność tablic.
6. Sprawdź spójność sumy czasu etapów z `durationMinutes`. Nie zakładaj, że odpowiedź modelu jest prawidłowa tylko dlatego, że jest poprawnym JSON-em.
7. W przypadku niepoprawnej odpowiedzi zwróć kontrolowany błąd 502; nie przekazuj niezwalidowanego obiektu.
8. Ogranicz rozmiar odpowiedzi upstream i obsłuż błędny JSON / nieoczekiwany format odpowiedzi dostawcy.
9. Nie zapisuj promptów ani pełnych treści użytkownika w logach produkcyjnych.

### 3.3. Konfiguracja dostawców AI i SSRF

Sprawdź `validateExternalHttpsBaseUrl`, `resolveAiConfig` i funkcje komunikacji z dostawcami.

1. Zachowaj wymóg HTTPS dla niestandardowego `AI_BASE_URL`.
2. Rozszerz walidację adresów o poprawne parsowanie IPv4, IPv6, adresów IPv4-mapped IPv6, localhost, zakresów prywatnych, link-local, multicast, adresów zarezerwowanych i nazw lokalnych.
3. Zabezpiecz się przed DNS rebinding. Sama kontrola nazwy hosta przed wykonaniem `fetch` może być niewystarczająca. Zastosuj bezpieczny mechanizm rozwiązywania i weryfikacji adresów IP albo ogranicz niestandardowe hosty do jawnej allowlisty. Nie twórz własnego, nieprzetestowanego parsera IP.
4. Zachowaj `redirect: 'error'` lub równoważne blokowanie przekierowań.
5. Nie dopuszczaj danych uwierzytelniających w URL.
6. Upewnij się, że błędy upstream nie ujawniają kluczy, nagłówków, pełnych URL z parametrami ani treści wrażliwych.
7. Klucze API pobieraj wyłącznie ze zmiennych środowiskowych/secret managera. Dodaj walidację konfiguracji przy starcie i bezpieczne komunikaty diagnostyczne.
8. Nie zmieniaj bez potrzeby obsługi Gemini, Magisterium AI, OpenAI i OpenAI-compatible.

### 3.4. Nagłówki HTTP i polityka przeglądarki

Dodaj i przetestuj odpowiednie nagłówki bezpieczeństwa, np. za pomocą `helmet` lub równoważnego rozwiązania:
- `Content-Security-Policy` – polityka dopasowana do rzeczywistych zasobów aplikacji;
- `X-Content-Type-Options: nosniff`;
- `Referrer-Policy`;
- `Permissions-Policy`;
- `Strict-Transport-Security` wyłącznie w środowisku HTTPS i po poprawnym skonfigurowaniu domeny;
- ochrona przed osadzaniem aplikacji w obcych ramkach (`frame-ancestors` / odpowiedni nagłówek).

CSP nie może być wdrożona metodą „na ślepo”. Najpierw zinwentaryzuj źródła skryptów, stylów, fontów, obrazów, połączeń API i service workera. Nie dodawaj szerokiego `unsafe-eval` ani `unsafe-inline`, jeśli można ich uniknąć. Jeżeli wymaga tego Vite lub konkretna biblioteka, opisz powód i ogranicz wyjątek.

Ustal bezpieczne wartości CORS. Nie traktuj CORS jako zamiennika uwierzytelniania.

## 4. Priorytet P0 – prywatność i dane uczniów

Aplikacja jest przeznaczona do wsparcia katechety i może być używana w środowisku szkolnym. Zaprojektuj ją zgodnie z zasadą privacy by design i privacy by default.

### 4.1. Ograniczenie danych przekazywanych do AI

Pola takie jak:
- `teacherRemarks`,
- `dioceseNotes`,
- `curriculumExcerpt`,
- `programName`,
- `textbookTitleAndNumber`,
- temat i inne pola tekstowe

mogą zawierać przypadkowo dane osobowe. Nie zakładaj, że ostrzeżenie w instrukcji wystarcza.

Wprowadź warstwową ochronę:
1. Widoczne ostrzeżenie bezpośrednio przy polach przekazywanych do AI: nie wpisywać danych pozwalających zidentyfikować ucznia ani informacji o jego zdrowiu, rodzinie, sytuacji osobistej czy przekonaniach.
2. Przed wysłaniem do AI zastosuj kontrolę wykrywającą typowe dane identyfikujące (np. adres e-mail, numer telefonu, PESEL – bez gromadzenia wykrytych wartości). Wykrycie powinno skutkować ostrzeżeniem i możliwością poprawienia treści, a w przypadku silnych identyfikatorów – domyślnie blokadą wysyłki.
3. Poinformuj, że automatyczne wykrywanie nie rozpoznaje wszystkich danych osobowych i nie zastępuje ostrożności użytkownika.
4. Nie twórz centralnego logu treści ani historii wykrytych danych.
5. Nie wysyłaj danych uczniów do żadnego dostawcy AI.
6. Nie zapisuj danych osobowych uczniów w analityce, telemetrii ani raportach błędów.
7. Nie obiecuj, że filtr zapewnia pełną anonimizację. W razie niepewności stosuj termin „mechanizm ostrzegania/ograniczania ryzyka”, a nie „anonimizacja”.

Nie usuwaj legalnych i potrzebnych pól konfiguracyjnych katechety; zabezpiecz sposób ich wykorzystania.

### 4.2. Dane lokalne i IndexedDB

Zachowaj IndexedDB (`katecheza_szkola_db`) oraz migrację z `localStorage`.

1. Zinwentaryzuj wszystkie przechowywane obiekty, pola i wersje schematu.
2. Opracuj jasną informację: jakie dane są zapisywane, gdzie, w jakim celu i jak użytkownik może je usunąć.
3. Dodaj widoczną funkcję „Usuń wszystkie dane zapisane lokalnie” z potwierdzeniem i wyraźnym opisem skutków.
4. Upewnij się, że usunięcie obejmuje wszystkie store'y IndexedDB, starsze klucze `localStorage` należące do aplikacji oraz ewentualne lokalne cache, jeśli ich usunięcie jest bezpieczne. Nie kasuj danych innych aplikacji ani całej pamięci przeglądarki.
5. Przed usunięciem zaproponuj eksport kopii zapasowej, ale nie wymuszaj go.
6. Dodaj testy migracji, eksportu, importu, usuwania i obsługi uszkodzonych danych.
7. Nie szyfruj danych hasłem stałym zaszytym w kodzie – to nie zapewnia realnej ochrony. Jeśli proponujesz szyfrowanie, opisz model kluczy, odzyskiwanie i ograniczenia. Nie wprowadzaj szyfrowania, które może doprowadzić do nieodwracalnej utraty materiałów.
8. Nie deklaruj, że dane w IndexedDB są szyfrowane, jeśli nie jest to rzeczywiście zaimplementowane.
9. Uwzględnij, że dane lokalne mogą być dostępne osobom korzystającym z tego samego profilu przeglądarki/urządzenia.

### 4.3. Dostawcy AI i transfer danych

Zaktualizuj opis integracji tak, aby:
- wyjaśniał, że treść wysłana do generatora opuszcza urządzenie i jest przekazywana do skonfigurowanego dostawcy AI;
- odróżniał parametr API `store: false` od gwarancji braku retencji po stronie dostawcy;
- nie twierdził, że wszystkie integracje mają identyczne ustawienia retencji;
- wskazywał, że warunki przetwarzania, lokalizacja danych, podwykonawcy i transfery poza EOG zależą od konkretnego dostawcy, planu i umowy;
- zalecał administratorowi szkolnemu weryfikację dokumentacji dostawcy, umowy powierzenia (jeśli ma zastosowanie), transferów i ustawień prywatności przed użyciem danych osobowych.

Nie wpisuj do dokumentacji niezweryfikowanych deklaracji dostawców. Nie obiecuj użytkownikom, że „AI niczego nie przechowuje”.

## 5. Priorytet P1 – dokumentacja prywatności i zgodności

Dodaj do aplikacji czytelny dokument/sekcję „Prywatność i bezpieczeństwo” oraz odpowiednią treść w instrukcji. Nie zastępuj dokumentacji prawnej samym modalem.

Przygotuj szablon informacji o prywatności, który:
- wyraźnie oznacza pola wymagające uzupełnienia przez administratora wdrożenia (np. `[NAZWA ADMINISTRATORA]`, `[DANE KONTAKTOWE]`, `[INSPEKTOR OCHRONY DANYCH – JEŚLI DOTYCZY]`);
- nie wymyśla administratora, podstawy prawnej ani okresu retencji;
- rozdziela działanie lokalne od korzystania z generatora AI;
- opisuje dane techniczne, które mogą być przetwarzane przez hosting (np. logi serwera), o ile faktycznie są zbierane;
- opisuje odbiorców/podmioty przetwarzające dopiero po ich potwierdzeniu;
- informuje o prawach osób, których dane dotyczą, w zakresie adekwatnym do roli administratora;
- nie przedstawia aplikacji jako narzędzia do ewidencjonowania przekonań religijnych uczniów.

Dodaj komentarz dla administratora wdrożenia: szablon nie jest gotową klauzulą RODO, dopóki pola nie zostaną uzupełnione i zweryfikowane dla konkretnego wdrożenia.

### 5.1. RODO – kwestie do udokumentowania, nie do rozstrzygania kodem

W dokumentacji wdrożeniowej dodaj checklistę dla administratora:
- ustalenie ról administratora i podmiotów przetwarzających;
- podstawy prawne i cele przetwarzania;
- ocena, czy w ogóle występuje przetwarzanie danych osobowych;
- ocena danych szczególnych kategorii z art. 9 RODO;
- obowiązek informacyjny z art. 13/14 RODO, jeśli ma zastosowanie;
- umowy z dostawcami/hostingiem, w tym art. 28 RODO, jeśli dostawca jest procesorem;
- transfery danych poza EOG i odpowiednie zabezpieczenia, jeśli występują;
- retencja logów i kopii zapasowych;
- ocena potrzeby DPIA – nie stwierdzaj automatycznie, że DPIA jest wymagana lub niewymagana;
- procedura incydentów i realizacji praw osób.

Dodaj przypomnienie, że art. 13b ustawy o systemie oświaty dotyczy poufności informacji o uczniach, w tym informacji o ich przekonaniach religijnych i światopoglądowych. Nie projektuj funkcji profilowania wiary, praktyk religijnych ani światopoglądu uczniów.

## 6. Priorytet P1 – prawa autorskie i licencje

### 6.1. Licencja repozytorium

Sprawdź wszystkie pliki i zależności pod kątem istniejących licencji. Nie wybieraj automatycznie licencji dla całego repozytorium, jeśli prawa do wszystkich elementów nie są znane.

1. Jeśli autor ma prawa do kodu i chce go udostępnić, przygotuj propozycję pliku `LICENSE` (np. MIT), ale nie dodawaj jej bez potwierdzenia właściciela praw.
2. Jeśli prawa do części kodu lub zasobów są niejasne, pozostaw wyraźne oznaczenie do uzupełnienia i opisz konsekwencje.
3. Dodaj `THIRD_PARTY_NOTICES.md` z wykazem zależności i ich licencji, generowanym lub weryfikowanym na podstawie rzeczywistych metadanych.
4. Nie kopiuj tekstów licencji niezgodnie z warunkami ich rozpowszechniania.

### 6.2. Grafiki i materiały

Sporządź `ASSET_LICENSES.md` dla wszystkich plików graficznych, ikon, fontów i innych zasobów. Dla każdego wpisu uwzględnij:
- ścieżkę;
- nazwę/identyfikator zasobu;
- źródło;
- autora lub podmiot uprawniony;
- licencję i jej wersję;
- wymagane oznaczenia;
- status weryfikacji.

Jeżeli źródło lub licencja nie są znane, oznacz `DO WERYFIKACJI` i nie deklaruj prawa do dalszego rozpowszechniania. Nie usuwaj automatycznie grafiki bez uzgodnienia, chyba że jest oczywiście niedozwolona i nie ma bezpiecznej możliwości jej dalszego użycia – w takim przypadku opisz problem i zaproponuj zamiennik.

### 6.3. Teksty biblijne i cytaty

Zachowaj możliwość wprowadzania przez użytkownika cytatów, parafraz i komentarzy, ale:
- rozróżniaj tekst własny, cytat, parafrazę i komentarz;
- umożliwiaj podanie wydania/tłumaczenia, autora/tłumacza i źródła;
- nie generuj długich dosłownych fragmentów chronionych przekładów z pamięci modelu;
- nie sugeruj, że samo wykorzystanie w celach edukacyjnych automatycznie legalizuje każde kopiowanie lub publiczne udostępnianie;
- dodaj neutralną informację, że użytkownik odpowiada za posiadanie praw/licencji lub podstawy do wykorzystania danego tekstu;
- zachowaj obecne funkcje biblioteki biblijnej i oznaczania cytat/parafraza/komentarz.

Nie rozstrzygaj automatycznie, że dany cytat mieści się w dozwolonym użytku. Zakres dozwolonego użytku zależy od okoliczności i właściwych przepisów.

## 7. Priorytet P1 – AI Act i odpowiedzialne korzystanie z AI

Zachowaj funkcję generowania konspektów jako narzędzie wspierające nauczyciela.

1. Wyraźnie oznaczaj wygenerowane treści jako propozycję AI / wersję roboczą.
2. Zachowaj wymóg weryfikacji przez katechetę.
3. Nie deklaruj automatycznej zgodności doktrynalnej, prawnej, programowej ani urzędowego zatwierdzenia.
4. Zachowaj rozdzielenie treści biblijnej, nauczania Kościoła i propozycji dydaktycznej.
5. Nie twórz funkcji automatycznego oceniania uczniów, profilowania ich przekonań, przewidywania zachowania ani podejmowania decyzji dotyczących dostępu do edukacji.
6. Dodaj krótką informację o ograniczeniach generatywnej AI: możliwe błędy, nieistniejące źródła, niepoprawne odwołania biblijne i nieaktualne informacje.
7. Dodaj instrukcję dla użytkownika, że przed wykorzystaniem materiału na lekcji należy sprawdzić treść, źródła, cytaty i adekwatność do wieku uczniów.
8. W dokumentacji wdrożeniowej dodaj checklistę oceny obowiązków wynikających z AI Act, w tym kompetencji AI osób używających systemu. Nie przypisuj systemowi kategorii ryzyka bez analizy faktycznego przeznaczenia i funkcji.

## 8. P1 – łańcuch dostaw, CI/CD i zależności

Sprawdź `package.json`, lockfile, `.github/workflows/deploy.yml` i skrypty.

1. Ustal, czy projektem zarządza npm czy Bun. Nie utrzymuj niespójnego procesu instalacji.
2. Jeśli wybierzesz npm, zapewnij prawidłowy `package-lock.json` i używaj `npm ci`. Jeśli Bun – używaj wersji Bun przypiętej w workflow i `bun install --frozen-lockfile`.
3. Nie usuwaj lockfile bez zastąpienia go właściwym plikiem blokady.
4. Włącz skanowanie podatności zależności (np. `npm audit`/odpowiednik, Dependabot lub OSV Scanner) jako osobny krok CI. Nie ukrywaj wyników przez `--no-audit`.
5. Ustal politykę obsługi podatności: krytyczne/wysokie blokują wydanie albo wymagają jawnego uzasadnienia wyjątku.
6. Przypnij GitHub Actions do bezpiecznych, aktualnych wersji; tam, gdzie jest to uzasadnione, użyj pełnych SHA commitów i aktualizuj je kontrolowanym procesem.
7. Ogranicz uprawnienia `GITHUB_TOKEN` do minimum.
8. Nie uruchamiaj kodu z niezaufanych pull requestów z dostępem do sekretów.
9. Dodaj testy i build do CI.
10. Zweryfikuj skrypt `start`. Obecne `node server.ts` może nie być zgodne z obsługą TypeScript przez używaną wersję Node. Zastosuj poprawny, jawny sposób uruchomienia produkcyjnego serwera (np. kompilacja TypeScript do JavaScript albo uruchomienie przez wspierany runtime). Nie polegaj na przypadkowym zachowaniu środowiska.
11. Zweryfikuj komendę testów. Pliki `.ts` uruchamiane przez `node --test` muszą być obsługiwane przez docelową wersję Node albo przez odpowiedni loader/runner. Zapewnij powtarzalne działanie w CI i lokalnie.
12. Nie zmieniaj publikacji GitHub Pages w sposób, który przypadkowo publikuje backend lub sekrety. GitHub Pages ma pozostać trybem statycznym bez kluczy AI.

## 9. P2 – jakość kodu i odporność

1. Sprawdź obsługę błędów w API, IndexedDB, importowaniu/eksportowaniu JSON i service workerze.
2. Zweryfikuj import JSON: limit wielkości pliku, walidacja schematu, wersja formatu, obsługa błędnych i złośliwie spreparowanych danych.
3. Zapewnij, że dane importowane nie są renderowane jako HTML bez bezpiecznego kodowania.
4. Sprawdź generowanie wydruków i prezentacji pod kątem niebezpiecznego renderowania treści użytkownika.
5. Sprawdź, czy service worker nie buforuje odpowiedzi zawierających sekrety, dane użytkownika lub odpowiedzi AI w sposób niezamierzony.
6. Sprawdź cache i strategię aktualizacji PWA, aby użytkownik nie pozostawał bez końca na starej wersji aplikacji.
7. Dodaj testy dla krytycznych ścieżek, nie zmieniając zachowania interfejsu.
8. Nie wprowadzaj telemetrii ani zewnętrznej analityki bez wyraźnej potrzeby, dokumentacji i oceny prywatności.

## 10. Aktualizacja instrukcji i komunikatów UI

Zaktualizuj `GuideModal.tsx` i inne właściwe miejsca, w których opisano prywatność lub AI.

W szczególności:
- popraw informację o lokalnym przechowywaniu z `localStorage` na rzeczywisty mechanizm IndexedDB, z wyjaśnieniem migracji starszych zapisów;
- nie twierdź, że wszystkie usługi AI nie przechowują treści;
- wyjaśnij, że wysłanie konspektu do AI oznacza przekazanie treści skonfigurowanemu dostawcy;
- ostrzeż przed wpisywaniem danych osobowych uczniów;
- opisz lokalne usuwanie danych;
- wyjaśnij, że wygenerowane treści wymagają weryfikacji;
- nie przedstawiaj statusu „sprawdzony przez katechetę” jako urzędowej aprobaty kościelnej;
- zachowaj prosty, zrozumiały język polski i obecny wygląd aplikacji.

Nie umieszczaj w interfejsie długiej, prawniczej ściany tekstu. Szczegółową checklistę i szablon informacji umieść w dokumentacji.

## 11. Testy wymagane przed uznaniem prac za zakończone

Dodaj lub zaktualizuj testy automatyczne. Co najmniej:

### Backend/API
- brak konfiguracji AI;
- poprawne i niepoprawne parametry wejściowe;
- nieprawidłowy typ `individualTeaching`;
- zbyt długie pola i zbyt duże body;
- niepoprawny JSON;
- brak/nieprawidłowy klucz API;
- odpowiedź upstream 401/403/429/5xx;
- timeout;
- odpowiedź AI niebędąca JSON;
- JSON o nieprawidłowym schemacie;
- niezgodna suma czasu etapów;
- rate limit i limit równoległych żądań;
- nieautoryzowany dostęp, jeśli włączono tryb ochrony;
- niedozwolony origin;
- próby SSRF: localhost, prywatne IPv4, IPv6 loopback/link-local, adresy zarezerwowane, nietypowe zapisy IP, hosty lokalne i przekierowania.

### Dane lokalne
- migracja `localStorage` → IndexedDB;
- migracja uruchomiona wielokrotnie;
- import poprawnego pliku;
- import pliku uszkodzonego i o niezgodnej wersji;
- przekroczenie limitu importu;
- eksport i ponowny import bez utraty danych;
- usuwanie danych lokalnych;
- zachowanie danych po aktualizacji aplikacji.

### Frontend
- brak wyświetlania danych importowanych jako wykonywalny HTML;
- poprawna obsługa błędów AI;
- poprawne działanie offline;
- poprawne działanie PWA po aktualizacji;
- zachowanie wszystkich dotychczasowych funkcji i wydruków.

### Jakość wydania
Uruchom i napraw:
- instalację zależności z lockfile;
- lint/typecheck;
- testy;
- build produkcyjny;
- uruchomienie backendu produkcyjnego;
- test statycznego wydania GitHub Pages.

Nie deklaruj testu jako zaliczonego, jeśli nie został rzeczywiście wykonany. Podaj komendę, wynik i ewentualny powód pominięcia.

## 12. Dokumenty, które należy utworzyć lub zaktualizować

Utwórz w repozytorium:

1. `SECURITY.md`
   - zgłaszanie podatności;
   - wspierane wersje;
   - model zagrożeń;
   - konfiguracja produkcyjna;
   - lista zabezpieczeń i ograniczeń.

2. `PRIVACY.md`
   - opis przepływu danych;
   - IndexedDB i localStorage;
   - dane przekazywane do AI;
   - dane techniczne hostingu;
   - retencja – wyłącznie wartości potwierdzone lub pola do uzupełnienia;
   - role administratora i dostawców jako kwestie do ustalenia dla wdrożenia.

3. `PRIVACY_NOTICE_TEMPLATE_PL.md`
   - szablon informacji dla użytkownika z widocznymi placeholderami;
   - bez wymyślania administratora, podstaw prawnych, retencji i odbiorców.

4. `LEGAL_COMPLIANCE_CHECKLIST_PL.md`
   - RODO, art. 9, art. 13/14, art. 28 i ewentualna DPIA;
   - art. 13b ustawy o systemie oświaty;
   - prawa autorskie i licencje;
   - AI Act i kompetencje AI;
   - warunki dostawców AI i transfery poza EOG;
   - wyraźne rozróżnienie: co wynika z kodu, a co wymaga decyzji administratora/prawnika.

5. `ASSET_LICENSES.md`
   - ewidencja grafik, fontów, ikon i innych zasobów;
   - nieznane źródła oznaczone `DO WERYFIKACJI`.

6. `THIRD_PARTY_NOTICES.md`
   - rzeczywiste zależności i ich licencje.

7. `CHANGELOG_SECURITY.md`
   - lista zmian, uzasadnienie i ryzyko regresji.

8. Zaktualizuj `README.md`
   - poprawne komendy instalacji, testów i produkcyjnego uruchomienia;
   - rozdzielenie trybu GitHub Pages (statycznego, bez backendu AI) od wdrożenia z backendem;
   - konfiguracja sekretów i zmiennych środowiskowych;
   - ostrzeżenia dotyczące danych osobowych i dostawców AI.

## 13. Kryteria akceptacji

Prace można uznać za zakończone tylko wtedy, gdy:

- [ ] zachowano obecny interfejs i wszystkie dotychczasowe funkcje;
- [ ] klucze AI nie są dostępne w przeglądarce ani artefaktach statycznych;
- [ ] endpoint AI ma realne ograniczenia nadużyć;
- [ ] odpowiedzi modelu są walidowane przed zwróceniem do frontendu;
- [ ] błędy nie ujawniają sekretów ani szczegółów wewnętrznych;
- [ ] walidacja `AI_BASE_URL` uwzględnia ryzyko SSRF i DNS rebinding albo stosuje bezpieczną allowlistę;
- [ ] polityka CORS, nagłówki i CSP są dopasowane do faktycznego wdrożenia;
- [ ] użytkownik otrzymuje rzetelną informację o przekazywaniu treści do dostawcy AI;
- [ ] aplikacja ostrzega i ogranicza ryzyko wysłania danych uczniów;
- [ ] dostępna jest funkcja usuwania danych lokalnych bez kasowania danych spoza aplikacji;
- [ ] migracja i formaty importu/eksportu pozostają kompatybilne;
- [ ] dokumentacja prawna nie zawiera zmyślonych danych ani bezwarunkowych deklaracji zgodności;
- [ ] źródła licencji zasobów są udokumentowane albo jawnie oznaczone jako niezweryfikowane;
- [ ] CI wykonuje instalację powtarzalną, testy, typecheck i build;
- [ ] testy bezpieczeństwa i regresji przechodzą;
- [ ] przygotowano raport zmian i znanych ograniczeń.

## 14. Raport końcowy po wykonaniu prac

Na końcu przedstaw raport w języku polskim, zawierający:

1. Podsumowanie wykonanych zmian.
2. Tabelę: ID problemu, plik/obszar, zmiana, status.
3. Problemy, których nie udało się naprawić, wraz z przyczyną.
4. Wyniki wszystkich wykonanych testów i dokładne komendy.
5. Zmiany w konfiguracji środowiska i nowe zmienne.
6. Instrukcję wdrożenia dla:
   - GitHub Pages – tryb statyczny bez AI;
   - hostingu Node.js – backend AI;
   - lokalnego uruchomienia.
7. Checklistę czynności, które musi wykonać właściciel/admin wdrożenia (np. uzupełnienie danych administratora, umowy z dostawcami, weryfikacja licencji).
8. Ocenę ryzyka po poprawkach: krytyczne/wysokie/średnie/niskie.
9. Jasne rozróżnienie między:
   - poprawkami technicznymi wykonanymi w kodzie;
   - dokumentacją przygotowaną jako szablon;
   - kwestiami prawnymi wymagającymi decyzji administratora lub konsultacji prawnej.

**Nie używaj sformułowania „aplikacja jest w pełni zgodna z RODO/prawem”.** Możesz wskazać, że konkretne wymagania techniczne zostały wdrożone i przetestowane. Ostateczna zgodność zależy również od administratora, dostawców, umów, konfiguracji i rzeczywistego sposobu używania aplikacji.

---

## 15. Ostatnia instrukcja

Pracuj ostrożnie i iteracyjnie. Nie wprowadzaj zmian tylko po to, aby zwiększyć liczbę modyfikacji. Jeśli istniejący mechanizm jest prawidłowy, zachowaj go. Jeśli naprawa wymaga decyzji właściciela (np. wybór licencji, administratora danych, dostawcy hostingu lub modelu uwierzytelniania), nie podejmuj jej za niego – przygotuj bezpieczny wariant i oznacz punkt do zatwierdzenia.

Najważniejszy rezultat to bezpieczniejsza i lepiej udokumentowana wersja obecnej aplikacji, bez utraty jej funkcjonalności dydaktycznych, trybu offline i przenośności.
