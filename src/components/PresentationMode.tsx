import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { LessonPlan, REVIEW_STATUS_LABELS } from '../types/lesson';
import { canDisplayAsVerified } from '../utils/doctrinalChecks';

interface PresentationModeProps {
  lesson: LessonPlan;
  onExit: () => void;
  onOpenReview?: () => void;
}

type FontScale = 'normal' | 'large' | 'xlarge';

type Slide =
  | {
      kind: 'title';
      shortLabel: string;
      title: string;
      subtitle: string;
      imageUrl?: string;
    }
  | {
      kind: 'text';
      shortLabel: string;
      kicker: string;
      title: string;
      body: string;
      imageUrl?: string;
    }
  | {
      kind: 'question';
      shortLabel: string;
      kicker: string;
      question: string;
      hint?: string;
    }
  | {
      kind: 'quiz';
      shortLabel: string;
      kicker: string;
      question: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }
  | {
      kind: 'summary';
      shortLabel: string;
      title: string;
      points: string[];
      homework?: string;
    };

export function PresentationMode({
  lesson,
  onExit,
  onOpenReview,
}: PresentationModeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isOlderGroup = lesson.grade === 'VII' || lesson.grade === 'VIII';
  const isVerifiedByTeacher = canDisplayAsVerified(lesson);
  const [draftPreviewConfirmed, setDraftPreviewConfirmed] = useState(isVerifiedByTeacher);

  const slides = useMemo<Slide[]>(() => {
    const list: Slide[] = [
      {
        kind: 'title',
        shortLabel: 'Temat',
        title: lesson.title,
        subtitle: `Klasa ${lesson.grade}${lesson.biblicalReference ? ` · ${lesson.biblicalReference}` : ''}`,
        imageUrl: isOlderGroup ? undefined : lesson.imageUrl,
      },
    ];

    if (lesson.stages[0]?.studentPrompt) {
      list.push({
        kind: 'question',
        shortLabel: 'Wstęp',
        kicker: 'Wprowadzenie',
        question: lesson.stages[0].studentPrompt,
      });
    }

    const pastedQuote = lesson.biblicalQuotePasted?.trim();
    list.push({
      kind: 'text',
      shortLabel: 'Historia',
      kicker: pastedQuote
        ? `Cytat biblijny (${lesson.biblicalReference})`
        : lesson.biblicalReference
        ? `Streszczenie biblijne – parafraza (${lesson.biblicalReference})`
        : 'Streszczenie treści (parafraza)',
      title: pastedQuote ? 'Tekst biblijny' : 'Historia do wspólnego poznania',
      body: pastedQuote || lesson.biblicalParaphrase,
      imageUrl: isOlderGroup ? undefined : lesson.imageUrl,
    });

    lesson.discussionQuestions.forEach((q, idx) => {
      list.push({
        kind: 'question',
        shortLabel: `Pytanie ${idx + 1}`,
        kicker: `Pytanie do rozmowy ${idx + 1} z ${lesson.discussionQuestions.length}`,
        question: q,
        hint: lesson.activities.openQuestions[idx]?.reflectionHint,
      });
    });

    list.push({
      kind: 'text',
      shortLabel: 'Zadanie',
      kicker: lesson.individualTeaching ? 'Zadanie indywidualne' : 'Zadanie dla klasy',
      title: lesson.exerciseTitle,
      body: lesson.exerciseInstructions,
    });

    lesson.activities.multipleChoice.forEach((mc, idx) => {
      list.push({
        kind: 'quiz',
        shortLabel: `Quiz ${idx + 1}`,
        kicker: `Pytanie sprawdzające ${idx + 1} z ${lesson.activities.multipleChoice.length}`,
        question: mc.question,
        options: mc.options,
        correctIndex: mc.correctIndex,
        explanation: mc.explanation,
      });
    });

    list.push({
      kind: 'summary',
      shortLabel: 'Podsumowanie',
      title: 'Podsumowanie',
      points: lesson.summaryPoints,
      homework: lesson.homeworkOption,
    });

    return list;
  }, [lesson, isOlderGroup]);

  const [index, setIndex] = useState(0);
  const [darkBoard, setDarkBoard] = useState(Boolean(lesson.adaptationChecklist?.highContrast));
  const [fontScale, setFontScale] = useState<FontScale>(
    lesson.adaptationChecklist?.largerFont ? 'large' : 'normal'
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [selectedQuizOption, setSelectedQuizOption] = useState<number | null>(null);
  const [imgError, setImgError] = useState(false);

  const slide = slides[index];
  const isFirst = index === 0;
  const isLast = index === slides.length - 1;

  const jumpTo = (target: number) => {
    setIndex(target);
    setShowAnswer(false);
    setSelectedQuizOption(null);
  };

  const goNext = useCallback(() => {
    setIndex((i) => Math.min(slides.length - 1, i + 1));
    setShowAnswer(false);
    setSelectedQuizOption(null);
  }, [slides.length]);

  const goPrev = useCallback(() => {
    setIndex((i) => Math.max(0, i - 1));
    setShowAnswer(false);
    setSelectedQuizOption(null);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Przeglądarka lub ramka podglądu może blokować API pełnego ekranu
    }
  };

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, onExit]);

  const surfaceClass = darkBoard
    ? 'bg-[#0f1720] text-[#f7f9fc]'
    : 'bg-[#fcfbf8] text-[#14191f]';
  const mutedClass = darkBoard ? 'text-[#b7c3d1]' : 'text-[#4e5762]';
  const borderClass = darkBoard ? 'border-[#2b394a]' : 'border-[#dad7cf]';
  const btnSecondary = darkBoard
    ? 'border-[#334458] bg-[#1a2533] text-[#f5f7fa] hover:bg-[#243245]'
    : 'border-[#c9c5bb] bg-white text-[#14191f] hover:bg-[#efede7]';

  const bodySizeClass =
    fontScale === 'xlarge'
      ? 'text-[clamp(1.35rem,2.7vw,2.15rem)]'
      : fontScale === 'large'
      ? 'text-[clamp(1.25rem,2.3vw,1.85rem)]'
      : 'text-[clamp(1.1rem,1.9vw,1.55rem)]';

  if (!draftPreviewConfirmed) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#f7f6f2] text-[#1d2228]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="draft-gate-title"
      >
        <div className="max-w-xl w-full rounded-xl border border-[#ead5b0] bg-white p-8 space-y-5">
          <p className="text-xs font-semibold text-[#7c4a0d]">
            Status materiału: {REVIEW_STATUS_LABELS[lesson.reviewStatus]} (wersja {lesson.reviewVersion || 1})
          </p>
          <h2 id="draft-gate-title" className="font-serif text-2xl font-semibold text-[#1d2228]">
            Ten materiał nie został jeszcze sprawdzony przez katechetę
          </h2>
          <p className="text-sm leading-relaxed text-[#58606a]">
            Aplikacja nie wyświetla uczniom wersji roboczej jako sprawdzonego materiału. Przed użyciem na lekcji przejdź do modułu <strong>Kontrola zgodności</strong> i zatwierdź przegląd, albo otwórz podgląd roboczy wyłącznie do własnego przygotowania.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {onOpenReview && (
              <button
                type="button"
                onClick={onOpenReview}
                className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#1e3a5f] text-white text-sm font-semibold cursor-pointer"
              >
                Przejdź do kontroli zgodności
              </button>
            )}
            <button
              type="button"
              onClick={() => setDraftPreviewConfirmed(true)}
              className="min-h-[44px] px-5 py-2.5 rounded-lg border border-[#c9c5bb] bg-white text-[#1d2228] text-sm font-medium cursor-pointer"
            >
              Otwórz podgląd roboczy
            </button>
            <button
              type="button"
              onClick={onExit}
              className="min-h-[44px] px-4 py-2.5 text-sm font-medium text-[#58606a] hover:underline cursor-pointer"
            >
              Anuluj
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 z-50 flex flex-col min-h-screen ${surfaceClass}`}
      role="dialog"
      aria-modal="true"
      aria-label="Tryb prezentacji dla uczniów"
    >
      {/* Górny pasek – bez notatek katechety */}
      <header className={`flex flex-wrap items-center justify-between gap-3 px-4 sm:px-8 py-3 border-b ${borderClass}`}>
        <div className="flex items-center gap-3">
          <p className={`text-sm sm:text-base font-medium tabular-nums ${mutedClass}`}>
            Slajd {index + 1} z {slides.length}
          </p>
          <select
            aria-label="Przejdź do wybranego slajdu"
            value={index}
            onChange={(e) => jumpTo(Number(e.target.value))}
            className={`min-h-[38px] px-2.5 py-1 rounded-lg border text-xs sm:text-sm cursor-pointer ${btnSecondary}`}
          >
            {slides.map((s, i) => (
              <option key={i} value={i}>
                {i + 1}. {s.shortLabel}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className={`hidden sm:inline-flex items-center rounded-lg border overflow-hidden ${borderClass}`}>
            {(
              [
                { id: 'normal', label: 'A' },
                { id: 'large', label: 'A+' },
                { id: 'xlarge', label: 'A++' },
              ] as { id: FontScale; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFontScale(opt.id)}
                aria-pressed={fontScale === opt.id}
                className={`px-3 py-1.5 text-xs font-semibold min-h-[38px] cursor-pointer ${
                  fontScale === opt.id
                    ? 'bg-[#1e3a5f] text-white'
                    : darkBoard
                    ? 'bg-[#1a2533] text-[#f5f7fa]'
                    : 'bg-white text-[#14191f]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setDarkBoard((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs sm:text-sm font-medium min-h-[38px] cursor-pointer whitespace-nowrap ${btnSecondary}`}
            aria-label={darkBoard ? 'Przełącz na jasną tablicę' : 'Przełącz na ciemną tablicę'}
          >
            {darkBoard ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
            <span className="hidden md:inline">{darkBoard ? 'Jasne tło' : 'Ciemne tło'}</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs sm:text-sm font-medium min-h-[38px] cursor-pointer whitespace-nowrap ${btnSecondary}`}
            aria-label={isFullscreen ? 'Wyjdź z pełnego ekranu' : 'Pełny ekran'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onExit}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-semibold min-h-[38px] cursor-pointer whitespace-nowrap ${btnSecondary}`}
          >
            <X className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Zakończ prezentację</span>
          </button>
        </div>
      </header>

      {/* Główny slajd */}
      <main className="flex-1 overflow-y-auto flex items-center justify-center px-6 sm:px-12 py-8 sm:py-12">
        <div className="w-full max-w-5xl mx-auto">
          {slide.kind === 'title' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className={slide.imageUrl && !imgError ? 'lg:col-span-6 space-y-5' : 'lg:col-span-12 space-y-5 text-center'}>
                <p className={`text-lg sm:text-xl font-medium ${mutedClass}`}>
                  {slide.subtitle}
                </p>
                <h1 className="font-serif text-[clamp(2rem,4.5vw,3.5rem)] font-semibold leading-[1.15]">
                  {slide.title}
                </h1>
              </div>
              {slide.imageUrl && !imgError && (
                <div className="lg:col-span-6">
                  <img
                    src={slide.imageUrl}
                    alt="Ilustracja do lekcji"
                    className={`w-full aspect-video object-cover rounded-xl border ${borderClass}`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                  />
                </div>
              )}
            </div>
          )}

          {slide.kind === 'text' && (
            <div className="space-y-6">
              <p className={`text-base sm:text-lg font-medium ${mutedClass}`}>
                {slide.kicker}
              </p>
              <h2 className="font-serif text-[clamp(1.75rem,3.5vw,2.75rem)] font-semibold leading-tight">
                {slide.title}
              </h2>
              <p className={`leading-[1.55] max-w-[65ch] whitespace-pre-line ${bodySizeClass}`}>
                {slide.body}
              </p>
            </div>
          )}

          {slide.kind === 'question' && (
            <div className="space-y-8 text-center max-w-4xl mx-auto">
              <p className={`text-base sm:text-lg font-medium ${mutedClass}`}>
                {slide.kicker}
              </p>
              <h2 className="font-serif text-[clamp(1.85rem,4vw,3.1rem)] font-semibold leading-[1.25]">
                {slide.question}
              </h2>

              {slide.hint && (
                <div className="space-y-4 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAnswer((prev) => !prev)}
                    className={`inline-flex items-center gap-2 px-5 py-3 rounded-lg border text-base font-semibold min-h-[48px] cursor-pointer ${btnSecondary}`}
                  >
                    {showAnswer ? (
                      <>
                        <EyeOff className="w-5 h-5" aria-hidden="true" />
                        <span>Ukryj podpowiedź</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-5 h-5" aria-hidden="true" />
                        <span>Pokaż podpowiedź</span>
                      </>
                    )}
                  </button>

                  {showAnswer && (
                    <div className={`text-left rounded-xl border p-6 leading-relaxed ${bodySizeClass} ${borderClass} ${darkBoard ? 'bg-[#1a2533]' : 'bg-[#f2f0e9]'}`}>
                      {slide.hint}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {slide.kind === 'quiz' && (
            <div className="space-y-6 max-w-4xl mx-auto">
              <p className={`text-base sm:text-lg font-medium ${mutedClass}`}>
                {slide.kicker}
              </p>
              <h2 className="font-serif text-[clamp(1.65rem,3.3vw,2.6rem)] font-semibold leading-snug">
                {slide.question}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {slide.options.map((opt, oIdx) => {
                  const isRevealed = showAnswer || selectedQuizOption !== null;
                  const isCorrect = oIdx === slide.correctIndex;
                  const isPicked = selectedQuizOption === oIdx;
                  let optStyle = btnSecondary;
                  if (isRevealed && isCorrect) {
                    optStyle = darkBoard
                      ? 'border-[#3fa178] bg-[#163628] text-[#dff5eb] font-semibold'
                      : 'border-[#1c5741] bg-[#e6f3ec] text-[#113d2d] font-semibold';
                  } else if (isRevealed && isPicked && !isCorrect) {
                    optStyle = darkBoard
                      ? 'border-[#c96a6a] bg-[#3a1f1f] text-[#f9e1e1]'
                      : 'border-[#8a2c2c] bg-[#fbeaea] text-[#6d1f1f]';
                  }
                  return (
                    <button
                      key={oIdx}
                      type="button"
                      onClick={() => setSelectedQuizOption(oIdx)}
                      className={`text-left px-5 py-4 rounded-xl border min-h-[64px] flex items-center gap-3 cursor-pointer transition-colors ${bodySizeClass} ${optStyle}`}
                    >
                      <span className="font-bold shrink-0">
                        {String.fromCharCode(65 + oIdx)}.
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowAnswer((prev) => !prev)}
                  className={`inline-flex items-center gap-2 px-5 py-3 rounded-lg border text-base font-semibold min-h-[48px] cursor-pointer ${btnSecondary}`}
                >
                  {showAnswer || selectedQuizOption !== null ? (
                    <>
                      <EyeOff className="w-5 h-5" aria-hidden="true" />
                      <span>Ukryj odpowiedź</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-5 h-5" aria-hidden="true" />
                      <span>Pokaż odpowiedź</span>
                    </>
                  )}
                </button>
              </div>

              {(showAnswer || selectedQuizOption !== null) && (
                <div
                  role="status"
                  className={`rounded-xl border p-5 leading-relaxed flex items-start gap-3 ${bodySizeClass} ${
                    darkBoard
                      ? 'border-[#3fa178] bg-[#163628] text-[#dff5eb]'
                      : 'border-[#1c5741] bg-[#eef6f2] text-[#144231]'
                  }`}
                >
                  <CheckCircle2 className="w-6 h-6 shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">
                      Poprawna odpowiedź: {String.fromCharCode(65 + slide.correctIndex)}. {slide.options[slide.correctIndex]}
                    </p>
                    <p className="mt-1">{slide.explanation}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {slide.kind === 'summary' && (
            <div className="space-y-6 max-w-4xl mx-auto">
              <h2 className="font-serif text-[clamp(1.9rem,4vw,3rem)] font-semibold">
                {slide.title}
              </h2>
              <ul className={`space-y-4 leading-snug list-disc pl-7 ${bodySizeClass}`}>
                {slide.points.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
              {slide.homework && (
                <div className={`mt-6 rounded-xl border p-5 text-base sm:text-lg leading-relaxed ${borderClass} ${mutedClass}`}>
                  {slide.homework}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Dolny pasek nawigacji */}
      <footer className={`flex items-center justify-between gap-4 px-5 sm:px-8 py-3.5 border-t ${borderClass}`}>
        <button
          type="button"
          onClick={goPrev}
          disabled={isFirst}
          className={`inline-flex items-center gap-2 px-6 py-3 rounded-lg border text-base font-semibold min-h-[50px] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${btnSecondary}`}
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          <span>Wstecz</span>
        </button>

        <div className="hidden md:flex items-center gap-1.5" role="group" aria-label="Szybki wybór slajdu">
          {slides.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => jumpTo(i)}
              aria-label={`Slajd ${i + 1}: ${s.shortLabel}`}
              aria-current={i === index ? 'step' : undefined}
              className={`h-2.5 rounded-full transition-all cursor-pointer ${
                i === index
                  ? darkBoard
                    ? 'w-8 bg-[#f5f7fa]'
                    : 'w-8 bg-[#1e3a5f]'
                  : darkBoard
                  ? 'w-2.5 bg-[#384a60] hover:bg-[#556d89]'
                  : 'w-2.5 bg-[#cbc7bd] hover:bg-[#999488]'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={isLast ? onExit : goNext}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1e3a5f] text-white hover:bg-[#152b47] text-base font-semibold min-h-[50px] cursor-pointer"
        >
          <span>{isLast ? 'Zakończ prezentację' : 'Dalej'}</span>
          {!isLast && <ArrowRight className="w-5 h-5" aria-hidden="true" />}
        </button>
      </footer>
    </div>
  );
}
