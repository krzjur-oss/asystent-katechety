import { useEffect } from 'react';
import { X } from 'lucide-react';

interface GuideModalProps {
  aiAvailable: boolean | null;
  onClose: () => void;
}

export function GuideModal({ aiAvailable, onClose }: GuideModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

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
          <h2 id="guide-modal-title" className="font-serif text-2xl font-semibold text-[var(--color-ink)]">
            Instrukcja obsługi i zakres funkcji
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij okno instrukcji"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[var(--color-border-hairline)] hover:bg-[var(--color-surface-subtle)] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <section className="space-y-2 text-sm leading-relaxed text-[var(--color-ink)]">
          <h3 className="font-serif text-lg font-semibold">Najważniejsze elementy aplikacji</h3>
          <ol className="list-decimal pl-5 space-y-1.5 text-[var(--color-ink-muted)]">
            <li><strong className="text-[var(--color-ink)]">Start:</strong> pięć głównych skrótów oraz przycisk „Kontynuuj ostatnią lekcję”.</li>
            <li><strong className="text-[var(--color-ink)]">Ustawienia:</strong> klasa (I–VIII), tryb „Nauczanie indywidualne”, osobne zapisy podstawy (2018 / 2025), programu, podręcznika i notatek dla diecezji gliwickiej dla każdej klasy.</li>
            <li><strong className="text-[var(--color-ink)]">Konspekt:</strong> pełna edycja każdego elementu, dodawanie/usuwanie etapów, sprawdzanie sumy czasu, notatka po lekcji oraz trzy czyste wydruki A4: <em>Konspekt dla katechety</em>, <em>Karta pracy dla ucznia</em> i <em>Karta odpowiedzi</em>.</li>
            <li><strong className="text-[var(--color-ink)]">Pokaż uczniom:</strong> tryb tablicy interaktywnej z dużą czcionką (A / A+ / A++), kontrastem, wyborem slajdu, pełnym ekranem i przyciskiem „Pokaż odpowiedź”.</li>
            <li><strong className="text-[var(--color-ink)]">Quizy:</strong> 7 typów aktywności (jednokrotny wybór, prawda/fałsz, połącz w pary, uporządkuj wydarzenia, pytanie otwarte, co zrobiłby bohater?, dokończ zdanie) z opcją mniejszej liczby odpowiedzi.</li>
            <li><strong className="text-[var(--color-ink)]">Moje materiały:</strong> lokalne zapisywanie scenariuszy, filtr po klasach, wyszukiwarka, kopie, eksport/import JSON i TXT oraz biblioteka biblijna (cytat / parafraza / komentarz).</li>
            <li><strong className="text-[var(--color-ink)]">Kontrola zgodności z nauczaniem Kościoła:</strong> w zakładce „Konspekt” znajdziesz rejestr źródeł, oznaczanie cytatu i parafrazy, 7-punktową listę kontrolną, statusy (<em>wersja robocza</em>, <em>do konsultacji</em>, <em>sprawdzony przez katechetę</em>, <em>wycofany do poprawy</em>), historię wersji oraz automatyczne wykrywanie niezweryfikowanych punktów KKK i oczywistych błędów sakramentalnych.</li>
          </ol>
        </section>

        <section className="rounded-lg border border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] p-4 text-xs leading-relaxed text-[var(--color-amber-ink)] space-y-1.5">
          <p className="font-semibold">Brak kościelnego zatwierdzenia i udostępnianie</p>
          <p>
            Aplikacja i sztuczna inteligencja nie gwarantują bezbłędności doktrynalnej. Przycisk potwierdzenia oznacza wyłącznie indywidualną decyzję katechety, a nie urzędowe zatwierdzenie przez władzę kościelną.
          </p>
          <p>
            Jeżeli aplikacja lub przygotowane materiały mają zostać udostępnione innym szkołom albo publicznie, skonsultuj ich treść, formę i sposób udostępniania z właściwym wydziałem katechetycznym.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed">
          <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
            Generowanie AI i dalsza rozbudowa
          </h3>
          <p className="text-[var(--color-ink-muted)]">
            {aiAvailable === true
              ? 'Usługa generowania konspektów AI po stronie serwera jest obecnie dostępna. Zapytania wysyłane są przez serwer bez przechowywania treści przez model (store: false). Każda propozycja wymaga sprawdzenia przez katechetę.'
              : 'Generowanie nowych konspektów AI wymaga skonfigurowania klucza po stronie serwera (zmienna środowiskowa GEMINI_API_KEY). W aplikacji nie ma pola na klucz API.'}
          </p>
          <p className="text-[var(--color-ink-muted)]">
            Pierwsza wersja obejmuje klasy I–VIII szkoły podstawowej. W przyszłości aplikację można rozbudować o przedszkole i szkoły ponadpodstawowe.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed">
          <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
            Ochrona danych i zapis lokalny
          </h3>
          <p className="text-[var(--color-ink-muted)]">
            Aplikacja nie wymaga kont uczniów, nie zbiera imion, nazwisk, informacji o rodzinie ani stanie zdrowia i nie zapisuje wyników quizów. Zapis materiałów odbywa się lokalnie w przeglądarce (localStorage) — ważne scenariusze warto eksportować do pliku JSON lub TXT.
          </p>
          <p className="text-[var(--color-ink-muted)]">
            Ograniczenie zbieranych pól nie rozstrzyga automatycznie wszystkich kwestii RODO. Przed wdrożeniem w szkole sprawdź zasady ochrony danych obowiązujące w placówce oraz ustawienia używanych usług.
          </p>
        </section>

        <div className="pt-2 border-t border-[var(--color-border-hairline)] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] cursor-pointer"
          >
            Zamknij
          </button>
        </div>
      </div>
    </div>
  );
}
