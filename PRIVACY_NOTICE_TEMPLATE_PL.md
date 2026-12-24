# Szablon informacji o prywatności (do uzupełnienia przed wdrożeniem)

> **Ważne dla administratora wdrożenia:** Poniższy dokument jest wyłącznie **szablonem roboczym**. Nie stanowi gotowej klauzuli informacyjnej RODO, dopóki wszystkie pola w nawiasach kwadratowych nie zostaną uzupełnione, sprawdzone pod kątem faktycznego hostingu i dostawców oraz zweryfikowane przez administratora danych lub prawnika.

---

## Informacja o przetwarzaniu danych — „Katecheza w szkole – asystent katechety”

### 1. Administrator danych
- **Nazwa administratora:** `[NAZWA ADMINISTRATORA – np. szkoła / parafia / osoba prowadząca wdrożenie]`
- **Adres / siedziba:** `[ADRES]`
- **Dane kontaktowe:** `[ADRES E-MAIL / TELEFON]`
- **Inspektor Ochrony Danych (jeśli wyznaczono):** `[IMIĘ I NAZWISKO ORAZ KONTAKT – JEŚLI DOTYCZY]`

### 2. Charakter aplikacji
Aplikacja jest narzędziem wspierającym katechetę w przygotowaniu i prowadzeniu lekcji religii. Nie służy do ewidencjonowania przekonań religijnych ani światopoglądu uczniów, nie wymaga zakładania kont uczniów i nie zbiera wyników quizów pod nazwiskami.

### 3. Praca lokalna na urządzeniu użytkownika
Podczas korzystania z aplikacji bez generatora AI dane (ustawienia lekcji, konspekty, profile klas, biblioteka materiałów, biblioteka biblijna, rejestr źródeł) są zapisywane lokalnie w przeglądarce użytkownika w bazie **IndexedDB** (`katecheza_szkola_db`), z awaryjnym zapisem w `localStorage`. Dane te nie są automatycznie wysyłane do administratora aplikacji i mogą być usunięte w dowolnym momencie w oknie **Instrukcja obsługi i prywatność → Usuń wszystkie dane zapisane lokalnie** lub w ustawieniach przeglądarki.

### 4. Korzystanie z opcjonalnego generatora AI
- **Czy generator AI jest włączony w tym wdrożeniu:** `[TAK / NIE]`
- **Dostawca usługi AI (jeśli włączono):** `[NAZWA DOSTAWCY, NP. Google / Magisterium AI / OpenAI / INNY]`
- **Zakres danych wysyłanych do AI:** pola formularza lekcji (klasa, temat, czas, forma pracy, wybrane pomoce, nazwa programu, podręcznik, notatki diecezjalne, fragment wymagań, uwagi katechety, odnośnik biblijny). Użytkownik nie powinien wpisywać w tych polach danych identyfikujących uczniów ani informacji o ich zdrowiu, rodzinie lub przekonaniach.
- **Cel i podstawa prawna (jeśli dochodzi do przetwarzania danych osobowych):** `[DO UZUPEŁNIENIA – PODSTAWA PRAWNA Z ART. 6 / ART. 9 RODO, JEŚLI DOTYCZY]`
- **Okres przechowywania (retencja) po stronie dostawcy AI i hostingu:** `[DO UZUPEŁNIENIA NA PODSTAWIE UMOWY I DOKUMENTACJI DOSTAWCY]`
- **Transfery danych poza EOG (jeśli występują):** `[TAK / NIE – JEŚLI TAK, WSKAZAĆ PODSTAWĘ I ZABEZPIECZENIA]`

### 5. Dane techniczne i podmioty przetwarzające
- **Hosting aplikacji:** `[NAZWA HOSTINGU, NP. GitHub Pages / Cloud Run / INNY]`
- **Dane techniczne (logi serwera, np. adres IP, czas żądania, nagłówki HTTP):** `[ZAKRES I RETENCJA LOGÓW – DO POTWIERDZENIA U DOSTAWCY HOSTINGU]`
- **Fonty zewnętrzne (Google Fonts):** `[CZY FONTY ŁADOWANE SĄ Z fonts.googleapis.com / fonts.gstatic.com, CZY LOKALNIE]`
- **Inni odbiorcy / podmioty przetwarzające:** `[WYKAZ POTWIERDZONYCH ODBIORCÓW LUB „BRAK”]`

### 6. Prawa osób, których dane dotyczą
W zakresie, w jakim w konkretnym wdrożeniu dochodzi do przetwarzania danych osobowych przez administratora, osobom tym mogą przysługiwać prawa wynikające z RODO (w szczególności prawo dostępu do danych, sprostowania, usunięcia, ograniczenia przetwarzania, sprzeciwu, przenoszenia danych oraz wniesienia skargi do Prezesa Urzędu Ochrony Danych Osobowych): `[DO UZUPEŁNIENIA STOSOWNIE DO ROLI ADMINISTRATORA I PODSTAWY PRAWNEJ]`.

### 7. Kontakt w sprawach prywatności
`[SPOSÓB KONTAKTU Z ADMINISTRATOREM / IOD]`
