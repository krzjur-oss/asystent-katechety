import { useEffect, useState } from 'react';
import { Download, Trash2, X } from 'lucide-react';
import { PII_DETECTOR_DISCLAIMER } from '../utils/privacyCheck';
import { APP_VERSION } from '../data/appVersion';

interface GuideModalProps {
  aiAvailable: boolean | null;
  onExportLibraryBackup: () => void;
  onClearAllLocalData: () => Promise<void>;
  onOpenVersionModal?: () => void;
  onClose: () => void;
}

export function GuideModal({
  aiAvailable,
  onExportLibraryBackup,
  onClearAllLocalData,
  onOpenVersionModal,
  onClose,
}: GuideModalProps) {
  const [activeTab, setActiveTab] = useState<'guide' | 'privacy'>('guide');
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearNotice, setClearNotice] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleConfirmDelete = async () => {
    setClearing(true);
    setClearNotice(null);
    try {
      await onClearAllLocalData();
      setConfirmClear(false);
      setClearNotice(
        'Usunięto dane zapisane lokalnie przez tę aplikację (IndexedDB, klucze localStorage aplikacji i jej lokalne cache).'
      );
    } finally {
      setClearing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 md:p-8 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--color-border-hairline)] pb-4">
          <div className="space-y-2">
            <h2 id="guide-modal-title" className="font-serif text-2xl font-semibold text-[var(--color-ink)]">
              Instrukcja obsługi i prywatność
            </h2>
            <div className="inline-flex rounded-lg bg-[var(--color-surface-subtle)] p-1 border border-[var(--color-border-hairline)]" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'guide'}
                onClick={() => setActiveTab('guide')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  activeTab === 'guide'
                    ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                Instrukcja obsługi
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'privacy'}
                onClick={() => setActiveTab('privacy')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  activeTab === 'privacy'
                    ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                Prywatność i bezpieczeństwo
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij okno instrukcji"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[var(--color-border-hairline)] hover:bg-[var(--color-surface-subtle)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {activeTab === 'guide' && (
          <div className="space-y-6">
            <section className="space-y-2 text-sm leading-relaxed text-[var(--color-ink)]">
              <h3 className="font-serif text-lg font-semibold">Najważniejsze elementy aplikacji</h3>
              <ol className="list-decimal pl-5 space-y-1.5 text-[var(--color-ink-muted)]">
                <li><strong className="text-[var(--color-ink)]">Start:</strong> pięć głównych skrótów oraz przycisk „Kontynuuj ostatnią lekcję”.</li>
                <li><strong className="text-[var(--color-ink)]">Ustawienia:</strong> klasa (I–VIII), tryb „Nauczanie indywidualne”, osobne zapisy podstawy (2018 / 2025), programu, podręcznika i notatek diecezjalnych dla każdej klasy.</li>
                <li><strong className="text-[var(--color-ink)]">Konspekt:</strong> pełna edycja każdego elementu, dodawanie/usuwanie etapów, sprawdzanie sumy czasu, notatka po lekcji oraz trzy czyste wydruki A4: <em>Konspekt dla katechety</em>, <em>Karta pracy dla ucznia</em> i <em>Karta odpowiedzi</em>.</li>
                <li><strong className="text-[var(--color-ink)]">Pokaż uczniom:</strong> tryb tablicy interaktywnej z dużą czcionką (A / A+ / A++), kontrastem, wyborem slajdu, pełnym ekranem i przyciskiem „Pokaż odpowiedź”.</li>
                <li><strong className="text-[var(--color-ink)]">Quizy:</strong> 7 typów aktywności z opcją mniejszej liczby odpowiedzi (bez kont uczniów i bez rankingów).</li>
                <li><strong className="text-[var(--color-ink)]">Biblioteka materiałów:</strong> dodawanie, edycja, kopiowanie, wyszukiwanie, łączenie i drukowanie konspektów, ćwiczeń, quizów i kart pracy oraz eksport/import kopii JSON.</li>
                <li><strong className="text-[var(--color-ink)]">Kontrola zgodności z nauczaniem Kościoła:</strong> rejestr źródeł, oznaczanie cytatu i parafrazy, 7-punktowa lista kontrolna, statusy oraz historia wersji.</li>
              </ol>
            </section>

            <section className="rounded-lg border border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] p-4 text-xs leading-relaxed text-[var(--color-amber-ink)] space-y-1.5">
              <p className="font-semibold">Brak kościelnego zatwierdzenia i ograniczenia AI</p>
              <p>
                Aplikacja i sztuczna inteligencja nie gwarantują bezbłędności doktrynalnej, prawnej ani programowej. Status <strong>„Sprawdzony przez katechetę”</strong> oznacza wyłącznie indywidualną decyzję nauczyciela, a nie zatwierdzenie przez Kościół lub diecezję.
              </p>
              <p>
                Treści generowane przez AI mogą zawierać błędy, nieistniejące źródła, błędne odwołania biblijne lub nieaktualne informacje. Przed lekcją zawsze sprawdź treść, źródła, cytaty i adekwatność do wieku uczniów.
              </p>
              <p>
                Jeżeli aplikacja lub przygotowane materiały mają zostać udostępnione innym szkołom albo publicznie, skonsultuj ich treść i sposób udostępniania z właściwym wydziałem katechetycznym.
              </p>
            </section>

            <section className="space-y-2 text-sm leading-relaxed">
              <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
                Generowanie AI
              </h3>
              <p className="text-[var(--color-ink-muted)]">
                {aiAvailable === true
                  ? 'Usługa generowania konspektów AI po stronie serwera jest obecnie dostępna. Treść wysłana z formularza opuszcza urządzenie i trafia do skonfigurowanego dostawcy AI. Każda propozycja zapisywana jest jako „Wersja robocza” i wymaga weryfikacji.'
                  : 'Funkcja generowania konspektów AI nie jest obecnie skonfigurowana po stronie serwera. Wszystkie pozostałe funkcje aplikacji działają w pełni ręcznie i bez kluczy API w przeglądarce.'}
              </p>
            </section>
          </div>
        )}

        {activeTab === 'privacy' && (
          <div className="space-y-5 text-sm leading-relaxed">
            <section className="space-y-2">
              <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
                Zapis lokalny w przeglądarce (IndexedDB)
              </h3>
              <p className="text-[var(--color-ink-muted)]">
                Aplikacja nie wymaga kont uczniów, nie zbiera imion i nazwisk ani nie zapisuje wyników quizów. Twoje ustawienia, konspekty, profile klas, biblioteka biblijna, rejestr źródeł i biblioteka materiałów są zapisywane lokalnie w bazie <strong className="text-[var(--color-ink)]">IndexedDB</strong> (<code>katecheza_szkola_db</code>) w przeglądarce, z automatyczną jednorazową migracją starszych wpisów z <code>localStorage</code>.
              </p>
              <p className="text-xs text-[var(--color-ink-muted)]">
                Dane lokalne <strong>nie są szyfrowane</strong> przez aplikację — mogą być dostępne dla innych osób korzystających z tego samego profilu przeglądarki lub urządzenia. Nie są automatycznie synchronizowane między urządzeniami i mogą zostać utracone po wyczyszczeniu danych przeglądarki.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
                Przekazywanie treści do dostawcy AI
              </h3>
              <p className="text-[var(--color-ink-muted)]">
                Gdy korzystasz z generatora AI, tekst z formularza (temat, uwagi, program, podręcznik, notatki diecezjalne, fragment wymagań) opuszcza urządzenie i jest przekazywany przez backend do skonfigurowanego dostawcy AI.
              </p>
              <p className="text-xs text-[var(--color-ink-muted)]">
                Parametr API <code>store: false</code> (używany w adapterze Gemini) nie jest uniwersalną gwarancją braku retencji po stronie dostawcy ani innych integracji (Magisterium AI, OpenAI, API zgodne z OpenAI). Warunki przetwarzania, lokalizacja danych, podwykonawcy oraz ewentualne transfery poza EOG zależą od konkretnego dostawcy, planu i umowy.
              </p>
              <p className="text-xs text-[var(--color-amber-ink)] rounded-lg border border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] p-3">
                {PII_DETECTOR_DISCLAIMER}
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
                Dokumentacja prawna i wdrożeniowa
              </h3>
              <p className="text-xs text-[var(--color-ink-muted)]">
                W repozytorium znajdują się szczegółowe dokumenty dla administratora wdrożenia: <code>PRIVACY.md</code>, szablon <code>PRIVACY_NOTICE_TEMPLATE_PL.md</code> (wymagający uzupełnienia danych administratora i podstaw prawnych), <code>LEGAL_COMPLIANCE_CHECKLIST_PL.md</code> oraz <code>SECURITY.md</code>. Ograniczenie zbieranych pól nie rozstrzyga automatycznie wszystkich obowiązków RODO.
              </p>
            </section>

            <section className="rounded-xl border border-[var(--color-rose-border)] bg-[var(--color-rose-bg)]/50 p-4 space-y-3">
              <div className="space-y-1">
                <h3 className="font-serif text-base font-semibold text-[var(--color-rose-ink)]">
                  Usuwanie danych lokalnych
                </h3>
                <p className="text-xs leading-relaxed text-[var(--color-ink)]">
                  Poniższa akcja usuwa wyłącznie dane tej aplikacji z tego urządzenia: magazyn IndexedDB (<code>katecheza_szkola_db</code>), znane klucze <code>localStorage</code> aplikacji oraz ewentualne cache z prefiksem <code>katecheza-</code>. Nie kasuje danych innych stron ani całej pamięci przeglądarki.
                </p>
              </div>

              {clearNotice && (
                <div
                  role="status"
                  className="rounded-lg border border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] px-3 py-2 text-xs text-[var(--color-sage-ink)]"
                >
                  {clearNotice}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onExportLibraryBackup}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs font-semibold text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pobierz kopię biblioteki (zalecane)</span>
                </button>

                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border border-[var(--color-rose-ink)] bg-[var(--color-surface)] text-xs font-semibold text-[var(--color-rose-ink)] hover:bg-[var(--color-rose-bg)] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Usuń wszystkie dane zapisane lokalnie</span>
                  </button>
                ) : (
                  <div className="w-full rounded-lg border border-[var(--color-rose-border)] bg-[var(--color-surface)] p-3 space-y-2.5">
                    <p className="text-xs text-[var(--color-ink)]">
                      <strong>Potwierdź usunięcie:</strong> wszystkie zapisane konspekty, ustawienia klas, biblioteka materiałów, biblioteka biblijna i rejestr źródeł zostaną usunięte z tej przeglądarki. Tej operacji nie można cofnąć (chyba że masz pobraną kopię JSON).
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={clearing}
                        onClick={() => void handleConfirmDelete()}
                        className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[var(--color-rose-ink)] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        {clearing ? 'Usuwam…' : 'Tak, usuń dane aplikacji'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="min-h-[38px] px-4 py-1.5 rounded-lg border border-[var(--color-border-hairline)] text-xs font-medium cursor-pointer"
                      >
                        Anuluj
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        <div className="pt-3 border-t border-[var(--color-border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--color-ink-muted)]">
            <span className="tabular-nums">Wersja programu: {APP_VERSION}</span>
            {onOpenVersionModal && (
              <button
                type="button"
                onClick={onOpenVersionModal}
                className="font-medium text-[var(--color-accent)] hover:underline cursor-pointer"
              >
                Zobacz historię zmian i aktualizacje
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] cursor-pointer shrink-0"
          >
            Zamknij
          </button>
        </div>
      </div>
    </div>
  );
}
