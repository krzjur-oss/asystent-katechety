# Ewidencja licencji zasobów (`ASSET_LICENSES.md`)

> Poniższa tabela obejmuje wszystkie pliki graficzne, ikony i fonty wykorzystywane przez aplikację. Elementy, których status prawny lub warunki dalszego rozpowszechniania nie zostały niezależnie potwierdzone, oznaczono jako **`DO WERYFIKACJI`**.

| Ścieżka / źródło | Nazwa / identyfikator | Źródło | Autor / podmiot uprawniony | Licencja i wersja | Wymagane oznaczenia | Status weryfikacji |
|---|---|---|---|---|---|---|
| `src/assets/images/hero_katecheza_desk_1798105244655.jpg` | Hero desk illustration | Wygenerowany zasób w ramach środowiska AI Studio (`generate_image`) | Właściciel projektu / zgodnie z regulaminem narzędzia generującego | `DO WERYFIKACJI` (zależne od regulaminu usługi generowania obrazów) | Brak potwierdzonego obowiązku | **DO WERYFIKACJI** |
| `src/assets/images/parable_good_samaritan_1798105243076.jpg` | Parable Good Samaritan illustration | Wygenerowany zasób w ramach środowiska AI Studio (`generate_image`) | Właściciel projektu / zgodnie z regulaminem narzędzia generującego | `DO WERYFIKACJI` (zależne od regulaminu usługi generowania obrazów) | Brak potwierdzonego obowiązku | **DO WERYFIKACJI** |
| `public/icon.svg` | Ikona wektorowa aplikacji (księga + krzyżyk) | Utworzona lokalnie na potrzeby aplikacji | Właściciel repozytorium (`DO WERYFIKACJI`) | Brak pliku `LICENSE` w repozytorium | `DO WERYFIKACJI` | **DO WERYFIKACJI** |
| `public/pwa-192x192.png` | Ikona PWA 192×192 | Wygenerowana z `public/icon.svg` | Właściciel repozytorium (`DO WERYFIKACJI`) | Brak pliku `LICENSE` w repozytorium | `DO WERYFIKACJI` | **DO WERYFIKACJI** |
| `public/pwa-512x512.png` | Ikona PWA 512×512 | Wygenerowana z `public/icon.svg` | Właściciel repozytorium (`DO WERYFIKACJI`) | Brak pliku `LICENSE` w repozytorium | `DO WERYFIKACJI` | **DO WERYFIKACJI** |
| `public/pwa-maskable-512x512.png` | Ikona PWA maskable 512×512 | Wygenerowana z `public/icon.svg` | Właściciel repozytorium (`DO WERYFIKACJI`) | Brak pliku `LICENSE` w repozytorium | `DO WERYFIKACJI` | **DO WERYFIKACJI** |
| `public/apple-touch-icon.png` | Ikona iOS Apple Touch | Wygenerowana z `public/icon.svg` | Właściciel repozytorium (`DO WERYFIKACJI`) | Brak pliku `LICENSE` w repozytorium | `DO WERYFIKACJI` | **DO WERYFIKACJI** |
| `https://fonts.googleapis.com` (`Lora`) | Font `Lora` (ładowany z Google Fonts) | Google Fonts | Cyreal / Google Fonts | SIL Open Font License 1.1 (`DO WERYFIKACJI` w momencie wdrożenia) | Zgodnie z OFL 1.1 przy ewentualnym self-hostingu | **DO WERYFIKACJI** |
| `https://fonts.googleapis.com` (`Plus Jakarta Sans`) | Font `Plus Jakarta Sans` (ładowany z Google Fonts) | Google Fonts | Tokotype / Google Fonts | SIL Open Font License 1.1 (`DO WERYFIKACJI` w momencie wdrożenia) | Zgodnie z OFL 1.1 przy ewentualnym self-hostingu | **DO WERYFIKACJI** |
| Pakiet `lucide-react` | Ikony interfejsu | npm (`lucide-react@0.546.0`) | Eric Fennis / Lucide Contributors | ISC (zweryfikowano z `node_modules/lucide-react/package.json`) | Zachować notę licencyjną ISC | Zweryfikowano |
| `public/assets/aistudio/*` | Zrzuty ekranu i załączniki robocze z rozmowy | Załączone przez użytkownika podczas prac | Użytkownik / autor załączników | Wyłączone z precache PWA (`globIgnores: ['**/assets/aistudio/**']`) | **Nie rozpowszechniać publicznie bez przeglądu** | **DO WERYFIKACJI / ROZWAŻYĆ USUNIĘCIE PRZED PUBLIKACJĄ** |

## Uwaga dotycząca licencji repozytorium
W repozytorium nie utworzono automatycznie pliku `LICENSE`. Przed publicznym udostępnieniem kodu lub grafik właściciel praw powinien potwierdzić licencję na własny kod oraz usunąć z katalogu `public/assets/aistudio/` załączniki robocze, jeśli nie powinny być publikowane.
