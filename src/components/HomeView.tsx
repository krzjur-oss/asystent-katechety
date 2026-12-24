import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  FileEdit,
  FolderOpen,
  HelpCircle,
  Presentation,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import {
  DEMO_IMAGE_HERO,
  LessonPlan,
  TRANSITION_NOTICE_TEXT,
  VERIFY_CURRICULUM_TEXT,
} from '../types/lesson';

interface HomeViewProps {
  activeLesson: LessonPlan;
  savedCount: number;
  onGoToSettings: () => void;
  onOpenLessonPlan: () => void;
  onOpenQuiz: () => void;
  onOpenMaterials: () => void;
  onLoadDemo: () => void;
  onStartPresentation: () => void;
  onOpenGuide: () => void;
}

export function HomeView({
  activeLesson,
  savedCount,
  onGoToSettings,
  onOpenLessonPlan,
  onOpenQuiz,
  onOpenMaterials,
  onLoadDemo,
  onStartPresentation,
  onOpenGuide,
}: HomeViewProps) {
  const [heroImgError, setHeroImgError] = useState(false);

  return (
    <div className="space-y-12">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
          <p className="text-sm font-medium text-[var(--color-ink-muted)]">
            Klasy I–VIII szkoły podstawowej
          </p>
          <h1 className="font-serif text-[clamp(2rem,3.5vw,3rem)] font-semibold leading-[1.16] tracking-tight text-[var(--color-ink)]">
            Spokojne przygotowanie i prowadzenie lekcji religii
          </h1>
          <p className="text-base leading-relaxed text-[var(--color-ink-muted)] max-w-[58ch]">
            Aplikacja łączy trzy główne zadania katechety: przygotowanie konspektu, prowadzenie lekcji na ekranie oraz angażowanie uczniów w ćwiczenia i quizy.
          </p>
          <p className="text-sm leading-relaxed text-[var(--color-ink-muted)] max-w-[58ch]">
            Narzędzie wspiera nauczyciela, ale pozostawia mu pełną kontrolę nad treścią – nie zastępuje jego oceny, programu nauczania ani zatwierdzonego podręcznika.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenLessonPlan}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] transition-colors cursor-pointer min-h-[46px] whitespace-nowrap"
            >
              <span>Kontynuuj ostatnią lekcję</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onStartPresentation}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] text-sm font-medium hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer min-h-[46px] whitespace-nowrap"
            >
              <Presentation className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Pokaż uczniom</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative h-full min-h-[260px] lg:min-h-[360px] rounded-xl overflow-hidden border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)]">
            {!heroImgError ? (
              <img
                src={DEMO_IMAGE_HERO}
                alt="Spokojne biurko nauczyciela w jasnej sali lekcyjnej: otwarty zeszyt, książka z zakładką i mały drewniany krzyż"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-[var(--color-ink-muted)] bg-[var(--color-surface-subtle)]">
                <BookOpen className="w-10 h-10 mb-3 opacity-60" aria-hidden="true" />
                <p className="font-serif text-lg text-[var(--color-ink)]">Katecheza w szkole</p>
                <p className="text-sm mt-1">Asystent katechety</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Pięć głównych możliwości na ekranie głównym */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <h2 className="font-serif text-2xl font-semibold text-[var(--color-ink)]">
            Najważniejsze funkcje
          </h2>
          <p className="text-xs text-[var(--color-ink-muted)]">
            Ostatnia lekcja: Klasa {activeLesson.grade} · {activeLesson.durationMinutes} min · {activeLesson.title}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <button
            type="button"
            onClick={onOpenLessonPlan}
            className="text-left rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-5 space-y-2 hover:border-[var(--color-accent)] hover:bg-[var(--color-surface-subtle)]/60 transition-colors cursor-pointer"
          >
            <FileEdit className="w-5 h-5 text-[var(--color-accent)]" aria-hidden="true" />
            <h3 className="font-serif text-base font-semibold text-[var(--color-ink)]">
              Przygotuj lekcję
            </h3>
            <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
              Tworzenie, ręczna edycja i wydruk konspektu lub karty pracy.
            </p>
          </button>

          <button
            type="button"
            onClick={onStartPresentation}
            className="text-left rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-5 space-y-2 hover:border-[var(--color-accent)] hover:bg-[var(--color-surface-subtle)]/60 transition-colors cursor-pointer"
          >
            <Presentation className="w-5 h-5 text-[var(--color-accent)]" aria-hidden="true" />
            <h3 className="font-serif text-base font-semibold text-[var(--color-ink)]">
              Prowadź lekcję
            </h3>
            <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
              Wyświetlanie slajdów uczniom bez notatek katechety.
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenQuiz}
            className="text-left rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-5 space-y-2 hover:border-[var(--color-accent)] hover:bg-[var(--color-surface-subtle)]/60 transition-colors cursor-pointer"
          >
            <HelpCircle className="w-5 h-5 text-[var(--color-accent)]" aria-hidden="true" />
            <h3 className="font-serif text-base font-semibold text-[var(--color-ink)]">
              Ćwiczenia i quizy
            </h3>
            <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
              7 typów aktywności z życzliwym wyjaśnieniem, bez rankingu.
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenMaterials}
            className="text-left rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-5 space-y-2 hover:border-[var(--color-accent)] hover:bg-[var(--color-surface-subtle)]/60 transition-colors cursor-pointer"
          >
            <FolderOpen className="w-5 h-5 text-[var(--color-accent)]" aria-hidden="true" />
            <h3 className="font-serif text-base font-semibold text-[var(--color-ink)]">
              Moje materiały
            </h3>
            <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
              Zapisane scenariusze ({savedCount}) oraz biblioteka biblijna.
            </p>
          </button>

          <button
            type="button"
            onClick={onGoToSettings}
            className="text-left rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-5 space-y-2 hover:border-[var(--color-accent)] hover:bg-[var(--color-surface-subtle)]/60 transition-colors cursor-pointer"
          >
            <Settings className="w-5 h-5 text-[var(--color-accent)]" aria-hidden="true" />
            <h3 className="font-serif text-base font-semibold text-[var(--color-ink)]">
              Ustawienia
            </h3>
            <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
              Klasa, program, podręcznik i tryb nauczania indywidualnego.
            </p>
          </button>
        </div>
      </section>

      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="space-y-1">
            <h2 className="font-serif text-2xl font-semibold text-[var(--color-ink)]">
              Dostosowanie do trzech grup wiekowych
            </h2>
            <p className="text-sm text-[var(--color-ink-muted)]">
              Pierwsza wersja obejmuje klasy I–VIII szkoły podstawowej (struktura pozwala w przyszłości rozbudować aplikację o przedszkole i szkoły ponadpodstawowe).
            </p>
          </div>
          <button
            type="button"
            onClick={onLoadDemo}
            className="text-sm font-medium text-[var(--color-accent)] hover:underline cursor-pointer whitespace-nowrap"
          >
            Wczytaj lekcję pokazową (klasa IV)
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="border-t border-[var(--color-border-hairline)] pt-5 space-y-2">
            <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
              Klasy I–III
            </h3>
            <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
              Krótkie opowiadanie, ilustracja, rozpoznawanie postaci, znaków i symboli oraz proste pytania z przykładami z życia dziecka.
            </p>
          </div>
          <div className="border-t border-[var(--color-border-hairline)] pt-5 space-y-2">
            <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
              Klasy IV–VI
            </h3>
            <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
              Uporządkowanie wydarzeń, poznawanie historii zbawienia, omówienie znaczenia historii i odniesienie jej do codzienności.
            </p>
          </div>
          <div className="border-t border-[var(--color-border-hairline)] pt-5 space-y-2">
            <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
              Klasy VII–VIII
            </h3>
            <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
              Analiza postaw bohaterów, rozmowa o motywacjach, sensie życia i moralności oraz odniesienie do bardziej złożonych sytuacji.
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] p-6 space-y-2.5">
          <div className="flex items-center gap-2 text-[var(--color-amber-ink)]">
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Okres przejściowy podstawy programowej</h2>
          </div>
          <p className="text-sm leading-relaxed text-[var(--color-amber-ink)]">
            {TRANSITION_NOTICE_TEXT}
          </p>
          <p className="text-sm leading-relaxed text-[var(--color-amber-ink)] font-medium">
            {VERIFY_CURRICULUM_TEXT}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-3">
          <div className="flex items-center gap-2 text-[var(--color-ink)]">
            <ShieldCheck className="w-4 h-4 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Prywatność i zasady pracy</h2>
          </div>
          <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
            Bez kont uczniów, bez imion i nazwisk, bez informacji o rodzinie lub stanie zdrowia i bez zapisywania indywidualnych wyników quizów. Zapis materiałów odbywa się lokalnie w przeglądarce z możliwością eksportu kopii.
          </p>
          <button
            type="button"
            onClick={onOpenGuide}
            className="text-sm font-medium text-[var(--color-accent)] hover:underline cursor-pointer"
          >
            Otwórz instrukcję obsługi i zakres funkcji
          </button>
        </div>
      </section>
    </div>
  );
}
