import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Edit3,
  Eye,
  EyeOff,
  Presentation,
  Printer,
  X,
} from 'lucide-react';
import {
  AnyLibraryItem,
  LIBRARY_EXERCISE_TYPE_LABELS,
  LIBRARY_KIND_LABELS,
  LIBRARY_LESSON_KIND_LABELS,
  LIBRARY_STATUS_LABELS,
  PRE_LESSON_CHECK_REMINDER,
  TeacherLibraryData,
} from '../../types/library';
import { compareLessonDuration } from '../../utils/libraryUtils';

interface MaterialPreviewPrintViewProps {
  entry: AnyLibraryItem;
  library: TeacherLibraryData;
  initialAudience?: 'uczen' | 'katecheta';
  onEdit: () => void;
  onBack: () => void;
}

export function MaterialPreviewPrintView({
  entry,
  library,
  initialAudience = 'uczen',
  onEdit,
  onBack,
}: MaterialPreviewPrintViewProps) {
  const [audience, setAudience] = useState<'uczen' | 'katecheta'>(
    entry.kind === 'konspekt' ? 'katecheta' : initialAudience
  );
  const [quizPresenterOpen, setQuizPresenterOpen] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [revealAnswer, setRevealAnswer] = useState(false);

  useEffect(() => {
    if (!quizPresenterOpen || entry.kind !== 'quiz') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setQuizPresenterOpen(false);
      } else if (e.key === 'ArrowRight') {
        setSlideIdx((i) => Math.min(entry.item.questions.length - 1, i + 1));
        setRevealAnswer(false);
      } else if (e.key === 'ArrowLeft') {
        setSlideIdx((i) => Math.max(0, i - 1));
        setRevealAnswer(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quizPresenterOpen, entry]);

  const handlePrint = () => {
    window.print();
  };

  const { kind, item } = entry;
  const supportsAudienceToggle =
    kind === 'cwiczenie' || kind === 'karta_pracy' || kind === 'quiz';

  return (
    <div className="space-y-5">
      {/* Pasek narzędzi (ukryty w druku) */}
      <div className="no-print flex flex-col gap-4 border-b border-[var(--color-border-hairline)] pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-accent)] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Wróć do biblioteki</span>
            </button>
            <p className="text-xs text-[var(--color-ink-muted)]">
              {LIBRARY_KIND_LABELS[kind]} · Klasa {item.grades.join(', ')} ·{' '}
              <span className="font-semibold text-[var(--color-ink)]">
                {LIBRARY_STATUS_LABELS[item.status]}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {kind === 'quiz' && item.questions.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSlideIdx(0);
                  setRevealAnswer(false);
                  setQuizPresenterOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--color-accent)] text-white text-xs font-semibold hover:bg-[var(--color-accent-hover)] cursor-pointer min-h-[40px]"
              >
                <Presentation className="w-4 h-4" aria-hidden="true" />
                <span>Wyświetl pytania klasie</span>
              </button>
            )}
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs font-semibold cursor-pointer min-h-[40px]"
            >
              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edytuj</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[var(--color-ink)] bg-[var(--color-surface)] text-xs font-semibold cursor-pointer min-h-[40px]"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {kind === 'karta_pracy' || kind === 'cwiczenie' || kind === 'quiz'
                  ? audience === 'uczen'
                    ? 'Drukuj wersję ucznia'
                    : 'Drukuj wersję katechety'
                  : 'Drukuj konspekt'}
              </span>
            </button>
          </div>
        </div>

        {supportsAudienceToggle && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)]"
              role="tablist"
              aria-label="Wersja podglądu i wydruku"
            >
              <button
                type="button"
                role="tab"
                aria-selected={audience === 'uczen'}
                onClick={() => setAudience('uczen')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold min-h-[38px] cursor-pointer ${
                  audience === 'uczen'
                    ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                Wersja dla ucznia (bez odpowiedzi)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={audience === 'katecheta'}
                onClick={() => setAudience('katecheta')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold min-h-[38px] cursor-pointer ${
                  audience === 'katecheta'
                    ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                Wersja dla katechety (z odpowiedziami)
              </button>
            </div>

            <p className="text-xs text-[var(--color-ink-muted)]">
              Podgląd wydruku A4 (czytelny w czerni i bieli).
            </p>
          </div>
        )}

        <div className="rounded-lg border border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] px-4 py-2.5 text-xs text-[var(--color-amber-ink)]">
          {PRE_LESSON_CHECK_REMINDER}
          {item.status === 'wersja_robocza' &&
            ' Ten materiał ma status „Wersja robocza”.'}
        </div>
      </div>

      {/* Arkusz podglądu i wydruku B&W */}
      <article className="print-sheet rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 md:p-10 space-y-6 text-[var(--color-ink)]">
        {/* === KONSPEKT === */}
        {kind === 'konspekt' && (() => {
          const check = compareLessonDuration(item.durationMinutes, item.parts);
          const linkedExercises = library.exercises.filter((e) =>
            item.linkedExerciseIds.includes(e.id)
          );
          const linkedQuizzes = library.quizzes.filter((q) =>
            item.linkedQuizIds.includes(q.id)
          );
          const linkedWorksheets = library.worksheets.filter((w) =>
            item.linkedWorksheetIds.includes(w.id)
          );

          return (
            <div className="space-y-6">
              <header className="border-b-2 border-[var(--color-ink)] pb-4 space-y-1.5">
                <p className="text-xs uppercase tracking-wider font-semibold">
                  Konspekt lekcji · {LIBRARY_STATUS_LABELS[item.status]}
                </p>
                <h1 className="font-serif text-3xl font-semibold">{item.title}</h1>
                <p className="text-sm">
                  Klasa: {item.grades.join(', ')} · Czas: {item.durationMinutes} min ·{' '}
                  {LIBRARY_LESSON_KIND_LABELS[item.lessonKind]}
                  {item.schoolYear ? ` · Rok: ${item.schoolYear}` : ''}
                  {item.liturgicalSeason ? ` · ${item.liturgicalSeason}` : ''}
                </p>
                {(item.curriculumInfo || item.programName || item.textbookName) && (
                  <p className="text-xs">
                    {item.curriculumInfo && `Podstawa: ${item.curriculumInfo}. `}
                    {item.programName && `Program: ${item.programName}. `}
                    {item.textbookName && `Podręcznik: ${item.textbookName}.`}
                  </p>
                )}
              </header>

              {item.mainGoal && (
                <section className="space-y-1 print-break-inside-avoid">
                  <h2 className="font-serif text-lg font-semibold">Cel główny</h2>
                  <p className="text-sm leading-relaxed">{item.mainGoal}</p>
                </section>
              )}

              {item.specificGoals.length > 0 && (
                <section className="space-y-1 print-break-inside-avoid">
                  <h2 className="font-serif text-lg font-semibold">Cele szczegółowe</h2>
                  <ul className="list-disc pl-5 text-sm space-y-1">
                    {item.specificGoals.map((g, i) => <li key={i}>{g}</li>)}
                  </ul>
                </section>
              )}

              {(item.teacherRequirements || item.sourcesText || item.biblicalParaphrase) && (
                <section className="space-y-2 border-t border-[var(--color-border-hairline)] pt-4 print-break-inside-avoid">
                  <h2 className="font-serif text-lg font-semibold">Wymagania i źródła</h2>
                  {item.teacherRequirements && (
                    <p className="text-sm"><strong>Wymagania:</strong> {item.teacherRequirements}</p>
                  )}
                  {item.sourcesText && (
                    <p className="text-sm"><strong>Źródła:</strong> {item.sourcesText}</p>
                  )}
                  {item.biblicalParaphrase && (
                    <div className="border border-[var(--color-border-hairline)] rounded-lg p-3.5 text-sm leading-relaxed">
                      <p className="text-xs font-semibold uppercase mb-1">
                        Parafraza (opowiedzenie własnymi słowami)
                      </p>
                      <p>{item.biblicalParaphrase}</p>
                    </div>
                  )}
                </section>
              )}

              {(item.methods || item.workForm || item.resources.length > 0) && (
                <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border-t border-[var(--color-border-hairline)] pt-4 print-break-inside-avoid">
                  <div>
                    <h2 className="font-serif text-base font-semibold mb-1">Formy i metody</h2>
                    <p>{[item.workForm, item.methods].filter(Boolean).join(' · ') || '—'}</p>
                  </div>
                  <div>
                    <h2 className="font-serif text-base font-semibold mb-1">Pomoce</h2>
                    {item.resources.length > 0 ? (
                      <ul className="list-disc pl-5 space-y-0.5">
                        {item.resources.map((r, i) => <li key={i}>{r}</li>)}
                      </ul>
                    ) : (
                      <p>—</p>
                    )}
                  </div>
                </section>
              )}

              <section className="space-y-3 border-t border-[var(--color-border-hairline)] pt-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-serif text-lg font-semibold">Przebieg lekcji</h2>
                  <span className="text-xs tabular-nums">
                    Suma części: {check.sum} min / plan: {check.planned} min
                  </span>
                </div>
                <ol className="space-y-3">
                  {item.parts.map((part, i) => (
                    <li
                      key={part.id}
                      className="border border-[var(--color-border-hairline)] rounded-lg p-3.5 space-y-1 print-break-inside-avoid"
                    >
                      <div className="flex justify-between gap-3 text-sm font-semibold">
                        <span>{i + 1}. {part.title}</span>
                        <span className="tabular-nums shrink-0">{part.durationMinutes} min</span>
                      </div>
                      {part.description && <p className="text-sm leading-relaxed">{part.description}</p>}
                      {part.note && (
                        <p className="text-xs text-[var(--color-ink-muted)]">
                          <strong>Notatka:</strong> {part.note}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              </section>

              {item.summaryQuestions.length > 0 && (
                <section className="space-y-1 border-t border-[var(--color-border-hairline)] pt-4 print-break-inside-avoid">
                  <h2 className="font-serif text-lg font-semibold">Pytania podsumowujące</h2>
                  <ul className="list-disc pl-5 text-sm space-y-1">
                    {item.summaryQuestions.map((q, i) => <li key={i}>{q}</li>)}
                  </ul>
                </section>
              )}

              {item.teacherNotes && (
                <section className="space-y-1 border-t border-[var(--color-border-hairline)] pt-4 print-break-inside-avoid">
                  <h2 className="font-serif text-lg font-semibold">Notatki katechety</h2>
                  <p className="text-sm whitespace-pre-wrap">{item.teacherNotes}</p>
                </section>
              )}

              {(linkedExercises.length > 0 ||
                linkedQuizzes.length > 0 ||
                linkedWorksheets.length > 0) && (
                <section className="space-y-2 border-t border-[var(--color-border-hairline)] pt-4 print-break-inside-avoid">
                  <h2 className="font-serif text-lg font-semibold">Przypisane materiały</h2>
                  <ul className="list-disc pl-5 text-sm space-y-1">
                    {linkedExercises.map((e) => (
                      <li key={e.id}>Ćwiczenie: {e.title}</li>
                    ))}
                    {linkedQuizzes.map((q) => (
                      <li key={q.id}>Quiz: {q.title} ({q.questions.length} pyt.)</li>
                    ))}
                    {linkedWorksheets.map((w) => (
                      <li key={w.id}>Karta pracy: {w.title}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          );
        })()}

        {/* === ĆWICZENIE === */}
        {kind === 'cwiczenie' && (
          <div className="space-y-5">
            <header className="border-b-2 border-[var(--color-ink)] pb-4 space-y-1">
              <p className="text-xs uppercase tracking-wider font-semibold">
                {audience === 'uczen'
                  ? 'Ćwiczenie dla ucznia'
                  : 'Ćwiczenie – wersja dla katechety (z odpowiedziami)'}
              </p>
              <h1 className="font-serif text-2xl font-semibold">{item.title}</h1>
              <p className="text-xs">
                Klasa: {item.grades.join(', ')} · {LIBRARY_EXERCISE_TYPE_LABELS[item.exerciseType]} · ok. {item.estimatedMinutes} min
              </p>
            </header>

            {item.instruction && (
              <p className="text-sm font-semibold leading-relaxed">{item.instruction}</p>
            )}
            {item.content && (
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{item.content}</p>
            )}

            {item.exerciseType === 'prawda_falsz' && (
              <p className="text-sm font-medium pt-2">☐ Prawda &nbsp;&nbsp;&nbsp; ☐ Fałsz</p>
            )}

            {item.exerciseType === 'jednokrotny_wybor' && (
              <ul className="space-y-2 text-sm">
                {item.options.map((opt, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span>{audience === 'katecheta' && idx === item.correctIndex ? '☑' : '☐'}</span>
                    <span className={audience === 'katecheta' && idx === item.correctIndex ? 'font-bold underline' : ''}>
                      {opt}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {item.exerciseType === 'uporzadkowanie' && (
              <ol className="space-y-2 text-sm">
                {(audience === 'uczen'
                  ? [...item.orderingItems].sort((a, b) => a.localeCompare(b, 'pl'))
                  : item.orderingItems
                ).map((line, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono shrink-0">
                      {audience === 'katecheta' ? `${idx + 1}.` : '(   )'}
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ol>
            )}

            {item.exerciseType === 'dopasowanie' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-semibold mb-2">Pojęcia:</p>
                  <ul className="list-disc pl-5 space-y-1">
                    {item.matchingPairs.map((m) => <li key={m.id}>{m.term}</li>)}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold mb-2">Wyjaśnienia:</p>
                  <ul className="list-disc pl-5 space-y-1">
                    {(audience === 'uczen'
                      ? [...item.matchingPairs].reverse()
                      : item.matchingPairs
                    ).map((m) => (
                      <li key={m.id}>
                        {audience === 'katecheta' ? `${m.term}: ` : ''}
                        {m.definition}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {(item.exerciseType === 'pytanie_otwarte' || item.exerciseType === 'polecenie') &&
              audience === 'uczen' && (
                <div className="space-y-5 pt-4">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="border-b border-black/50 h-4" />
                  ))}
                </div>
              )}

            {/* Sekcja odpowiedzi i wskazówek — WYŁĄCZNIE dla katechety */}
            {audience === 'katecheta' && (
              <section className="border-t-2 border-dashed border-[var(--color-ink)] pt-4 space-y-2 text-sm print-break-inside-avoid">
                <h2 className="font-serif text-base font-semibold">
                  Odpowiedzi i wskazówki dla katechety
                </h2>
                {item.exerciseType === 'prawda_falsz' && (
                  <p>
                    <strong>Poprawna odpowiedź:</strong> {item.isTrue ? 'Prawda' : 'Fałsz'}
                  </p>
                )}
                <p className="whitespace-pre-wrap">
                  {item.teacherAnswerOrHint || 'Brak dodatkowych wskazówek.'}
                </p>
                {item.sourcesText && (
                  <p className="text-xs"><strong>Źródła:</strong> {item.sourcesText}</p>
                )}
              </section>
            )}
          </div>
        )}

        {/* === QUIZ === */}
        {kind === 'quiz' && (
          <div className="space-y-6">
            <header className="border-b-2 border-[var(--color-ink)] pb-4 space-y-1">
              <p className="text-xs uppercase tracking-wider font-semibold">
                {audience === 'uczen'
                  ? 'Quiz dla ucznia (bez odpowiedzi)'
                  : 'Quiz – klucz odpowiedzi dla katechety'}
              </p>
              <h1 className="font-serif text-2xl font-semibold">{item.title}</h1>
              <p className="text-xs">
                Klasa: {item.grades.join(', ')} · {item.questions.length} pytań
              </p>
            </header>

            <ol className="space-y-5">
              {item.questions.map((q, idx) => (
                <li
                  key={q.id}
                  className="border border-[var(--color-border-hairline)] rounded-lg p-4 space-y-2.5 print-break-inside-avoid"
                >
                  <p className="text-sm font-semibold">
                    {idx + 1}. {q.question}
                  </p>
                  <ul className="space-y-1 text-sm pl-1">
                    {q.options.map((opt, oi) => {
                      const isCorrect =
                        q.questionType === 'prawda_falsz'
                          ? (oi === 0 && q.isTrue) || (oi === 1 && !q.isTrue)
                          : oi === q.correctIndex;
                      return (
                        <li key={oi} className="flex items-start gap-2">
                          <span>{audience === 'katecheta' && isCorrect ? '☑' : '☐'}</span>
                          <span className={audience === 'katecheta' && isCorrect ? 'font-bold underline' : ''}>
                            {opt}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  {audience === 'katecheta' && (q.explanation || q.sourceText) && (
                    <div className="pt-2 border-t border-dashed border-[var(--color-border-hairline)] text-xs space-y-0.5">
                      {q.explanation && <p><strong>Wyjaśnienie:</strong> {q.explanation}</p>}
                      {q.sourceText && <p><strong>Źródło:</strong> {q.sourceText}</p>}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* === KARTA PRACY === */}
        {kind === 'karta_pracy' && (
          <div className="space-y-6">
            <header className="border-b-2 border-[var(--color-ink)] pb-4 space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-xs uppercase tracking-wider font-semibold">
                  {audience === 'uczen'
                    ? 'Karta pracy dla ucznia'
                    : 'Karta pracy – wersja dla katechety (z odpowiedziami)'}
                </p>
                {audience === 'uczen' && item.includeDateField && (
                  <p className="text-xs">Data: ___________________</p>
                )}
              </div>
              <h1 className="font-serif text-2xl font-semibold">{item.title}</h1>
              <p className="text-xs">
                Temat: {item.topic} · Klasa: {item.grades.join(', ')}
              </p>
              {item.introduction && (
                <p className="text-sm leading-relaxed pt-1">{item.introduction}</p>
              )}
            </header>

            <div className="space-y-6">
              {item.tasks.map((task) => (
                <section
                  key={task.id}
                  className="border border-black/40 rounded-lg p-4 space-y-2 print-break-inside-avoid"
                >
                  <h2 className="font-serif text-base font-semibold">{task.title}</h2>
                  {task.instruction && (
                    <p className="text-sm font-medium">{task.instruction}</p>
                  )}
                  {task.content && (
                    <p className="text-sm whitespace-pre-wrap leading-relaxed">{task.content}</p>
                  )}
                  {audience === 'uczen' && task.answerLines > 0 && (
                    <div className="pt-2 space-y-5">
                      {Array.from({ length: task.answerLines }).map((_, i) => (
                        <div key={i} className="border-b border-black/50 h-3" />
                      ))}
                    </div>
                  )}
                  {audience === 'katecheta' && task.teacherAnswer && (
                    <div className="mt-2 pt-2 border-t border-dashed border-black/50 text-xs">
                      <strong>Odpowiedź / wskazówka:</strong> {task.teacherAnswer}
                    </div>
                  )}
                </section>
              ))}
            </div>

            {audience === 'katecheta' && item.teacherNotesAndAnswers && (
              <section className="border-t-2 border-dashed border-[var(--color-ink)] pt-4 space-y-1 text-sm print-break-inside-avoid">
                <h2 className="font-serif text-base font-semibold">
                  Ogólne notatki dla katechety
                </h2>
                <p className="whitespace-pre-wrap">{item.teacherNotesAndAnswers}</p>
              </section>
            )}
          </div>
        )}
      </article>

      {/* Pełnoekranowy tryb wyświetlania pytań quizu klasie (bez nazwisk i rankingów) */}
      {quizPresenterOpen && kind === 'quiz' && item.questions[slideIdx] && (() => {
        const q = item.questions[slideIdx];
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Wyświetlanie pytań quizu klasie"
            className="no-print fixed inset-0 z-50 bg-[var(--color-canvas)] text-[var(--color-ink)] flex flex-col p-6 md:p-10"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[var(--color-border-hairline)] pb-4">
              <p className="text-sm font-medium text-[var(--color-ink-muted)]">
                {item.title} · Pytanie {slideIdx + 1} z {item.questions.length}
              </p>
              <button
                type="button"
                onClick={() => setQuizPresenterOpen(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm font-semibold cursor-pointer min-h-[42px]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>Zamknij</span>
              </button>
            </div>

            <div className="flex-1 flex flex-col justify-center max-w-4xl mx-auto w-full space-y-8 py-8">
              <h2 className="font-serif text-3xl md:text-4xl font-semibold leading-snug text-center">
                {q.question}
              </h2>

              <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {q.options.map((opt, oi) => {
                  const isCorrect =
                    q.questionType === 'prawda_falsz'
                      ? (oi === 0 && q.isTrue) || (oi === 1 && !q.isTrue)
                      : oi === q.correctIndex;
                  return (
                    <li
                      key={oi}
                      className={`rounded-xl border p-5 text-xl font-medium ${
                        revealAnswer && isCorrect
                          ? 'border-[var(--color-sage-ink)] bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)] font-semibold'
                          : 'border-[var(--color-border-hairline)] bg-[var(--color-surface)]'
                      }`}
                    >
                      {opt}
                    </li>
                  );
                })}
              </ul>

              <div className="text-center space-y-4">
                <button
                  type="button"
                  onClick={() => setRevealAnswer((v) => !v)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[var(--color-accent)] text-white text-base font-semibold hover:bg-[var(--color-accent-hover)] cursor-pointer min-h-[48px]"
                >
                  {revealAnswer ? (
                    <>
                      <EyeOff className="w-5 h-5" aria-hidden="true" />
                      <span>Ukryj poprawną odpowiedź</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-5 h-5" aria-hidden="true" />
                      <span>Pokaż poprawną odpowiedź</span>
                    </>
                  )}
                </button>

                {revealAnswer && (q.explanation || q.sourceText) && (
                  <div className="max-w-2xl mx-auto rounded-xl border border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] p-4 text-sm text-[var(--color-sage-ink)] space-y-1">
                    {q.explanation && <p>{q.explanation}</p>}
                    {q.sourceText && <p className="text-xs opacity-90">Źródło: {q.sourceText}</p>}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[var(--color-border-hairline)] pt-4">
              <button
                type="button"
                disabled={slideIdx === 0}
                onClick={() => {
                  setSlideIdx((i) => Math.max(0, i - 1));
                  setRevealAnswer(false);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm font-semibold disabled:opacity-40 cursor-pointer min-h-[44px]"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Poprzednie</span>
              </button>
              <button
                type="button"
                disabled={slideIdx === item.questions.length - 1}
                onClick={() => {
                  setSlideIdx((i) => Math.min(item.questions.length - 1, i + 1));
                  setRevealAnswer(false);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold disabled:opacity-40 cursor-pointer min-h-[44px]"
              >
                <span>Następne</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
