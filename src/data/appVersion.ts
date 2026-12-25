export type ChangeCategory = 'nowosc' | 'bezpieczenstwo' | 'poprawka' | 'zmiana';

export interface ChangelogItem {
  category: ChangeCategory;
  text: string;
}

export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  summary: string;
  changes: ChangelogItem[];
}

export const CHANGE_CATEGORY_LABELS: Record<ChangeCategory, string> = {
  nowosc: 'Nowość',
  bezpieczenstwo: 'Bezpieczeństwo',
  poprawka: 'Poprawka',
  zmiana: 'Zmiana',
};

export const APP_VERSION: string =
  typeof __APP_VERSION__ !== 'undefined' && __APP_VERSION__ ? __APP_VERSION__ : '1.5.0';

export const APP_BUILD_DATE: string =
  typeof __APP_BUILD_DATE__ !== 'undefined' && __APP_BUILD_DATE__
    ? __APP_BUILD_DATE__
    : '2026-12-25';

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.5.0',
    date: '2026-12-25',
    title: 'Usunięcie generatora AI — 100% pracy lokalnej i offline',
    summary:
      'Usunięto w całości generator AI oraz serwer backendowy. Aplikacja jest teraz w pełni statycznym narzędziem PWA gotowym do publikacji na GitHub Pages bez kluczy API.',
    changes: [
      {
        category: 'zmiana',
        text: 'Usunięto generator AI, backend Node.js/Express oraz zbędne zależności serwerowe — żadne treści nie opuszczają przeglądarki użytkownika.',
      },
      {
        category: 'zmiana',
        text: 'Usunięto przyciski generowania AI, baner „tryb bez funkcji AI” oraz formularzowe blokady wysyłki do AI; wszystkie funkcje ręczne, biblioteka materiałów, quizy, prezentacja i wydruki A4 pozostały bez zmian.',
      },
      {
        category: 'poprawka',
        text: 'Uproszczono uruchamianie i publikację na GitHub Pages do czystego Vite SPA (bez zmiennej VITE_API_BASE_URL i bez serwera WebSocket z middleware Express).',
      },
      {
        category: 'bezpieczenstwo',
        text: 'Zachowano pełną kompatybilność wsteczną z lokalną bazą IndexedDB (katecheza_szkola_db) oraz istniejącymi kopiami zapasowymi JSON.',
      },
    ],
  },
  {
    version: '1.4.0',
    date: '2026-12-24',
    title: 'Wersjonowanie, historia zmian i informacje o aktualizacjach',
    summary:
      'Aplikacja pokazuje teraz aktualny numer wersji, datę kompilacji, pełną listę zmian oraz informuje o dostępnych i zainstalowanych aktualizacjach.',
    changes: [
      {
        category: 'nowosc',
        text: 'Dodano widoczny numer wersji w stopce aplikacji oraz okno „Wersja programu i historia zmian”.',
      },
      {
        category: 'nowosc',
        text: 'Dodano powiadomienie po aktualizacji do nowszej wersji z bezpośrednim skrótem do listy zmian.',
      },
      {
        category: 'nowosc',
        text: 'Dodano ręczny przycisk „Sprawdź aktualizacje” współpracujący z trybem PWA i obsługą offline.',
      },
      {
        category: 'zmiana',
        text: 'Zsynchronizowano numer wersji między package.json, aplikacją oraz plikiem CHANGELOG.md.',
      },
    ],
  },
  {
    version: '1.3.0',
    date: '2026-12-24',
    title: 'Wzmocnienie bezpieczeństwa, prywatności i dokumentacji',
    summary:
      'Wdrożono poprawki po audycie backendu AI, ochrony danych uczniów, importu plików oraz procesu wydawniczego.',
    changes: [
      {
        category: 'bezpieczenstwo',
        text: 'Dodano limit zapytań, limit jednoczesnych wywołań AI, allowlistę CORS, opcjonalny token dostępu, nagłówki bezpieczeństwa (helmet/CSP) oraz ścisłą walidację Zod wejścia i odpowiedzi modelu.',
      },
      {
        category: 'bezpieczenstwo',
        text: 'Rozszerzono walidację adresów zewnętrznych dostawców AI (ipaddr.js, przypięcie zweryfikowanego IP, blokada przekierowań i limit rozmiaru odpowiedzi).',
      },
      {
        category: 'bezpieczenstwo',
        text: 'Dodano lokalny filtr ostrzegania i blokady dla silnych identyfikatorów (PESEL, e-mail, numer telefonu) przed wysłaniem formularza do AI — bez zapisywania wykrytych wartości.',
      },
      {
        category: 'nowosc',
        text: 'Dodano zakładkę „Prywatność i bezpieczeństwo” w oknie instrukcji oraz funkcję „Usuń wszystkie dane zapisane lokalnie” z opcją wcześniejszego pobrania kopii.',
      },
      {
        category: 'poprawka',
        text: 'Dodano limit 5 MB i sprawdzanie wersji formatu przy imporcie JSON, filtrowanie URL obrazów oraz opcjonalne metadane wydania i tłumacza w bibliotece biblijnej.',
      },
      {
        category: 'zmiana',
        text: 'Dodano kompilację backendu produkcyjnego (dist-server/server.js), skan podatności w CI oraz dokumenty SECURITY.md, PRIVACY.md, szablon klauzuli prywatności, checklistę prawną i ewidencję licencji.',
      },
    ],
  },
  {
    version: '1.2.0',
    date: '2026-12-24',
    title: 'Biblioteka materiałów katechety',
    summary:
      'Rozbudowano dział „Materiały” o pełny panel nauczyciela do ręcznego tworzenia, łączenia i drukowania materiałów.',
    changes: [
      {
        category: 'nowosc',
        text: 'Dodano panel „Biblioteka materiałów” dla konspektów, ćwiczeń (6 typów), quizów i kart pracy.',
      },
      {
        category: 'nowosc',
        text: 'Dodano tryb wyświetlania pytań quizu klasie z przyciskiem pokazania poprawnej odpowiedzi (bez kont uczniów i rankingów).',
      },
      {
        category: 'nowosc',
        text: 'Dodano podgląd i wyraźnie rozdzielony wydruk czarno-biały: wersja ucznia (bez odpowiedzi) oraz wersja katechety (z odpowiedziami).',
      },
      {
        category: 'nowosc',
        text: 'Dodano eksport i import kopii zapasowej biblioteki (JSON) z wykrywaniem duplikatów oraz zestaw demonstracyjny „Miłosierny Samarytanin”.',
      },
    ],
  },
  {
    version: '1.1.0',
    date: '2026-12-24',
    title: 'Tryb offline (PWA), IndexedDB i publikacja na GitHub Pages',
    summary:
      'Aplikację można zainstalować na urządzeniu i używać bez internetu; poprawiono też działanie na hostingu statycznym.',
    changes: [
      {
        category: 'nowosc',
        text: 'Wdrożono PWA (manifest, ikony, service worker, przycisk instalacji oraz wskaźnik trybu offline).',
      },
      {
        category: 'nowosc',
        text: 'Dodano lokalną bazę IndexedDB (katecheza_szkola_db) z automatyczną jednorazową migracją starszych danych z localStorage.',
      },
      {
        category: 'zmiana',
        text: 'Zapewniono pełną pracę w trybie bez funkcji AI na GitHub Pages oraz obsługę wielu dostawców AI wyłącznie po stronie serwera.',
      },
      {
        category: 'poprawka',
        text: 'Rozwiązano konflikt zależności esbuild w GitHub Actions podczas instalacji pakietów.',
      },
    ],
  },
  {
    version: '1.0.0',
    date: '2026-12-24',
    title: 'Pierwsza wersja „Katecheza w szkole – asystent katechety”',
    summary:
      'Podstawowe środowisko pracy katechety dla klas I–VIII szkoły podstawowej.',
    changes: [
      {
        category: 'nowosc',
        text: 'Edytowalny konspekt lekcji, profile klas I–VIII, tryb nauczania indywidualnego oraz wybór podstawy programowej (2018 / 2025).',
      },
      {
        category: 'nowosc',
        text: 'Tryb prezentacji „Pokaż uczniom”, 7 typów ćwiczeń i quizów, wydruki A4, biblioteka biblijna oraz eksport JSON/TXT.',
      },
      {
        category: 'nowosc',
        text: 'Moduł „Kontrola zgodności z nauczaniem Kościoła” z rejestrem źródeł, oznaczaniem cytatu i parafrazy, listą kontrolną i historią wersji.',
      },
    ],
  },
];

function parseSemver(version: string): [number, number, number] | null {
  const cleaned = version.trim().replace(/^v/i, '');
  const match = /^(\d+)\.(\d+)\.(\d+)/.exec(cleaned);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/**
 * Porównuje dwie wersje SemVer (a względem b).
 * Zwraca -1 gdy a < b, 0 gdy równe, 1 gdy a > b.
 */
export function compareVersions(a: string, b: string): -1 | 0 | 1 {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) {
    if (a === b) return 0;
    return a.localeCompare(b) < 0 ? -1 : 1;
  }
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] < pb[i]) return -1;
    if (pa[i] > pb[i]) return 1;
  }
  return 0;
}

/**
 * Określa, czy użytkownik powinien zobaczyć informację po aktualizacji aplikacji.
 * Przy pierwszym uruchomieniu (brak zapisanej wersji) nie wyświetla fałszywego komunikatu „zaktualizowano”.
 */
export function hasBeenUpdatedSince(
  lastSeenVersion: string | null | undefined,
  currentVersion: string
): boolean {
  if (!lastSeenVersion || !lastSeenVersion.trim()) return false;
  return compareVersions(lastSeenVersion, currentVersion) < 0;
}

export function getChangesSince(
  lastSeenVersion: string | null | undefined
): ChangelogEntry[] {
  if (!lastSeenVersion || !lastSeenVersion.trim()) return CHANGELOG;
  return CHANGELOG.filter((entry) => compareVersions(entry.version, lastSeenVersion) > 0);
}
