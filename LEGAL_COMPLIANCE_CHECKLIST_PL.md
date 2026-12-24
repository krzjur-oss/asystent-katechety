# Checklista zgodności prawnej i wdrożeniowej (`LEGAL_COMPLIANCE_CHECKLIST_PL.md`)

> Dokument rozdziela zabezpieczenia **wdrożone w kodzie** od kwestii **wymagających decyzji administratora wdrożenia lub konsultacji prawnej**. Nie stanowi deklaracji pełnej zgodności z RODO, AI Act ani prawem autorskim.

## A. RODO i ochrona danych w szkole

| Punkt kontrolny | Stan w kodzie aplikacji | Wymagana decyzja administratora / prawnika |
|---|---|---|
| Ustalenie ról administratora i podmiotów przetwarzających | Kod nie narzuca centralnego konta ani bazy użytkowników | Określić, kto jest administratorem (np. szkoła, organ prowadzący, katecheta przy użyciu własnym) oraz kto jest procesorem (hosting, dostawca AI) |
| Podstawy prawne i cele przetwarzania | Nie wpisano zmyślonych podstaw prawnych | Ustalić podstawę prawną (art. 6 RODO) dla każdego wdrożenia, jeżeli przetwarzane są dane osobowe |
| Ocena, czy dochodzi do przetwarzania danych osobowych | Aplikacja nie ma kont uczniów ani rankingów; zawiera lokalny filtr ostrzegający przed PESEL/e-mail/telefonem | Zweryfikować praktyczny sposób pracy katechetów (czy nie wpisują danych w wolnych polach tekstowych lub notatkach) |
| Dane szczególnych kategorii (art. 9 RODO) | Brak ewidencji przekonań religijnych uczniów; ostrzeżenia przy formularzach | Ocenić ryzyko przypadkowego wpisania informacji o przekonaniach, zdrowiu lub sytuacji rodzinnej |
| Obowiązek informacyjny (art. 13/14 RODO) | Przygotowano szablon `PRIVACY_NOTICE_TEMPLATE_PL.md` | Uzupełnić placeholdery i udostępnić informację użytkownikom, jeśli dotyczy |
| Umowy powierzenia (art. 28 RODO) | Backend przekazuje żądania do skonfigurowanego dostawcy AI | Sprawdzić, czy dany dostawca hostingu/AI pełni rolę procesora i czy zawarto wymaganą umowę (DPA) |
| Transfery danych poza EOG | Dokumentacja wskazuje na zależność od dostawcy i planu | Zweryfikować lokalizację przetwarzania, podwykonawców i zabezpieczenia (np. decyzja o adekwatności, SCC) |
| Retencja logów i kopii zapasowych | Brak centralnych logów treści po stronie `server.ts` | Ustalić retencję logów infrastruktury hostingowej oraz zasady przechowywania pobranych kopii JSON |
| Ocena skutków dla ochrony danych (DPIA) | Kod nie rozstrzyga, czy DPIA jest wymagana | Przeprowadzić wstępną ocenę i zdecydować, czy dla wybranego wdrożenia (szczególnie z AI) wymagana jest DPIA |
| Procedura incydentów i praw osób | Dodano funkcję lokalnego usuwania danych w `GuideModal` | Ustalić procedurę reakcji na incydent (np. przypadkowe wysłanie danych osobowych do AI) i obsługę żądań |

### Przypomnienie — art. 13b ustawy o systemie oświaty
Należy pamiętać, że **art. 13b ustawy o systemie oświaty** dotyczy poufności informacji o uczniach, w tym informacji o ich przekonaniach religijnych i światopoglądowych. Aplikacja **nie zawiera** funkcji profilowania wiary, praktyk religijnych ani światopoglądu uczniów — nie należy też wykorzystywać wolnych pól tekstowych do zapisywania takich informacji o konkretnych uczniach.

## B. Prawa autorskie i licencje

| Punkt kontrolny | Stan w repozytorium | Wymagana decyzja właściciela / administratora |
|---|---|---|
| Licencja własnego kodu (`LICENSE`) | Nie dodano automatycznie pliku `LICENSE` | Właściciel praw do kodu powinien zdecydować o wyborze licencji (np. MIT) i zatwierdzić plik `LICENSE` |
| Zależności zewnętrzne | Wykaz zweryfikowany w `THIRD_PARTY_NOTICES.md` | Monitorować zmiany licencji przy aktualizacjach zależności |
| Zasoby graficzne i fonty | Ewidencja w `ASSET_LICENSES.md` (część zasobów oznaczona `DO WERYFIKACJI`) | Potwierdzić źródło i uprawnienia do rozpowszechniania każdego zasobu przed publikacją publiczną |
| Teksty biblijne i cytaty | Rozróżniono cytat / parafrazę / komentarz; dodano opcjonalne pola wydania, tłumacza i uwagi o źródle; brak wklejonego dosłownego cytatu w zestawie demo | Użytkownik musi samodzielnie potwierdzić prawo/licencję do wklejanego tłumaczenia; użycie edukacyjne nie legalizuje automatycznie każdego kopiowania ani publikacji |

## C. Rozporządzenie AI Act i odpowiedzialne użycie AI

Aplikacja **nie przypisuje** systemowi kategorii ryzyka AI Act bez analizy konkretnego wdrożenia i przeznaczenia.

- **Co wdrożono w kodzie:**
  - Wygenerowane materiały są zawsze oznaczane jako propozycja AI / `Wersja robocza`.
  - Wymóg weryfikacji przez katechetę przed użyciem (status `Sprawdzony przez katechetę` wymaga świadomego potwierdzenia; zmiana treści cofa status do ponownego sprawdzenia).
  - Brak automatycznej deklaracji zgodności doktrynalnej, prawnej lub urzędowego zatwierdzenia.
  - Rozdzielenie treści biblijnej (parafrazy), nauczania Kościoła i propozycji dydaktycznej.
  - Brak funkcji oceniania uczniów, profilowania przekonań, przewidywania zachowań lub decyzji edukacyjnych.
  - Krótkie informacje o ograniczeniach generatywnej AI (halucynacje źródeł, błędy odwołań, nieaktualne informacje).
- **Co wymaga oceny administratora wdrożenia:**
  - Określenie faktycznej roli (dostawca / podmiot stosujący *deployer*) oraz klasyfikacji ryzyka w świetle obowiązującego prawa UE.
  - Zapewnienie odpowiednich kompetencji AI (*AI literacy*) osób korzystających z generatora konspektów.
  - Sprawdzenie, czy szkoła/diecezja dopuszcza użycie wybranego zewnętrznego modelu AI w pracy dydaktycznej.
  - Procedura weryfikacji merytorycznej i źródłowej każdego wygenerowanego konspektu przed lekcją.
