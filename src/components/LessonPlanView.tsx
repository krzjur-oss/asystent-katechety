import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  Clock,
  Copy,
  Download,
  Edit3,
  FileCheck2,
  FileText,
  Plus,
  Presentation,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  ADAPTATION_LABELS,
  AdaptationChecklist,
  CURRICULUM_LABELS,
  DIFFICULTY_LABELS,
  DoctrinalSource,
  LESSON_TYPE_LABELS,
  LessonPlan,
  LessonSettings,
  LessonStage,
  REVIEW_STATUS_LABELS,
  VERIFY_CURRICULUM_TEXT,
  VERIFY_LESSON_TEXT,
  WORK_FORM_LABELS,
  createEmptyAdaptationChecklist,
} from '../types/lesson';
import {
  formatLessonAsText,
  rescaleStageMinutes,
  sanitizeFilename,
  sumStageMinutes,
  triggerFileDownload,
} from '../utils/lessonUtils';
import { DoctrinalReviewPanel } from './DoctrinalReviewPanel';

interface LessonPlanViewProps {
  lesson: LessonPlan;
  settings: LessonSettings;
  sources: DoctrinalSource[];
  initialSubView?: 'konspekt' | 'zgodnosc';
  onChangeSubView?: (next: 'konspekt' | 'zgodnosc') => void;
  onUpdateLesson: (next: LessonPlan) => void;
  onAddSource: (source: DoctrinalSource) => void;
  onUpdateSource: (source: DoctrinalSource) => void;
  onDeleteSource: (id: string) => void;
  onSaveToMaterials: () => void;
  onDuplicateCurrent: () => void;
  onClearFormAndReset: () => void;
  onStartPresentation: () => void;
  onGoToSettings: () => void;
}

type PrintMode = 'konspekt' | 'karta_pracy' | 'karta_odpowiedzi';

const NOTE_TYPE_LABEL: Record<LessonStage['noteType'], string> = {
  biblia: 'Praca z tekstem biblijnym',
  nauczanie_kosciola: 'Komentarz / nauczanie Kościoła',
  dydaktyka: 'Propozycja dydaktyczna',
};

export function LessonPlanView({
  lesson,
  settings,
  sources,
  initialSubView = 'konspekt',
  onChangeSubView,
  onUpdateLesson,
  onAddSource,
  onUpdateSource,
  onDeleteSource,
  onSaveToMaterials,
  onDuplicateCurrent,
  onClearFormAndReset,
  onStartPresentation,
  onGoToSettings,
}: LessonPlanViewProps) {
  const [subView, setSubView] = useState<'konspekt' | 'zgodnosc'>(initialSubView);

  useEffect(() => {
    setSubView(initialSubView);
  }, [initialSubView]);

  const handleSelectSubView = (next: 'konspekt' | 'zgodnosc') => {
    setSubView(next);
    onChangeSubView?.(next);
  };
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const [printMode, setPrintMode] = useState<PrintMode>('konspekt');
  const [confirmClear, setConfirmClear] = useState(false);
  const [imgError, setImgError] = useState(false);

  const stageSum = sumStageMinutes(lesson.stages);
  const durationDiff = stageSum - lesson.durationMinutes;
  const checklist: AdaptationChecklist =
    lesson.adaptationChecklist ?? createEmptyAdaptationChecklist();

  const pastedQuote =
    lesson.biblicalQuotePasted?.trim() || settings.pastedBiblicalText.trim();

  const handleCopy = async () => {
    const text = formatLessonAsText(lesson, settings);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2600);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handlePrint = (mode: PrintMode) => {
    setPrintMode(mode);
    setTimeout(() => {
      window.print();
    }, 90);
  };

  const handleExportTxt = () => {
    triggerFileDownload(
      `${sanitizeFilename(lesson.title)}-klasa-${lesson.grade}.txt`,
      formatLessonAsText(lesson, settings),
      'text/plain;charset=utf-8'
    );
    setSavedFeedback('Pobrano plik tekstowy (.txt) z konspektem.');
    setTimeout(() => setSavedFeedback(null), 3000);
  };

  const handleNormalizeTimes = () => {
    onUpdateLesson({
      ...lesson,
      stages: rescaleStageMinutes(lesson.stages, lesson.durationMinutes),
    });
  };

  const updateStage = (idx: number, patch: Partial<LessonStage>) => {
    const nextStages = lesson.stages.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onUpdateLesson({ ...lesson, stages: nextStages });
  };

  const addStage = () => {
    onUpdateLesson({
      ...lesson,
      stages: [
        ...lesson.stages,
        {
          id: `stage-${Date.now()}`,
          label: 'Nowy etap zajęć',
          durationMinutes: 5,
          teacherAction: '',
          studentPrompt: '',
          noteType: 'dydaktyka',
        },
      ],
    });
  };

  const removeStage = (idx: number) => {
    if (lesson.stages.length <= 1) return;
    onUpdateLesson({
      ...lesson,
      stages: lesson.stages.filter((_, i) => i !== idx),
    });
  };

  const updateListItem = (
    field: 'specificGoals' | 'materials' | 'discussionQuestions' | 'checkQuestions' | 'summaryPoints',
    idx: number,
    value: string
  ) => {
    const next = [...lesson[field]];
    next[idx] = value;
    onUpdateLesson({ ...lesson, [field]: next });
  };

  const addListItem = (
    field: 'specificGoals' | 'materials' | 'discussionQuestions' | 'checkQuestions' | 'summaryPoints'
  ) => {
    onUpdateLesson({ ...lesson, [field]: [...lesson[field], ''] });
  };

  const removeListItem = (
    field: 'specificGoals' | 'materials' | 'discussionQuestions' | 'checkQuestions' | 'summaryPoints',
    idx: number
  ) => {
    onUpdateLesson({
      ...lesson,
      [field]: lesson[field].filter((_, i) => i !== idx),
    });
  };

  const toggleAdaptation = (key: keyof AdaptationChecklist) => {
    onUpdateLesson({
      ...lesson,
      adaptationChecklist: {
        ...checklist,
        [key]: !checklist[key],
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Pasek narzędzi (ukryty w druku) */}
      <div className="no-print flex flex-col gap-4 border-b border-[var(--color-border-hairline)] pb-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-serif text-3xl font-semibold text-[var(--color-ink)]">
              Konspekt lekcji
            </h1>
            <p className="text-sm text-[var(--color-ink-muted)]">
              <span>Klasa {lesson.grade}</span>
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums">{lesson.durationMinutes} min</span>
              {lesson.schoolYear && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>Rok {lesson.schoolYear}</span>
                </>
              )}
              {lesson.individualTeaching && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="font-medium text-[var(--color-accent)]">Nauczanie indywidualne</span>
                </>
              )}
              {lesson.source === 'demo' && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>Lekcja pokazowa</span>
                </>
              )}
              {lesson.source === 'ai' && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>Propozycja AI (do sprawdzenia)</span>
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              aria-pressed={isEditing}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer min-h-[42px] whitespace-nowrap border ${
                isEditing
                  ? 'bg-[var(--color-accent)] text-white border-[var(--color-accent)]'
                  : 'bg-[var(--color-surface)] text-[var(--color-ink)] border-[var(--color-border-hairline)] hover:bg-[var(--color-surface-subtle)]'
              }`}
            >
              <Edit3 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isEditing ? 'Zakończ edycję' : 'Edytuj konspekt'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSaveToMaterials();
                setSavedFeedback('Zapisano konspekt w zakładce „Moje materiały”.');
                setTimeout(() => setSavedFeedback(null), 3000);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] text-sm font-medium hover:bg-[var(--color-surface-subtle)] cursor-pointer min-h-[42px] whitespace-nowrap"
            >
              <BookmarkPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Zapisz</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onDuplicateCurrent();
                setSavedFeedback('Utworzono kopię konspektu w „Moich materiałach”.');
                setTimeout(() => setSavedFeedback(null), 3000);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] text-sm font-medium hover:bg-[var(--color-surface-subtle)] cursor-pointer min-h-[42px] whitespace-nowrap"
            >
              <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Kopia</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] text-sm font-medium hover:bg-[var(--color-surface-subtle)] cursor-pointer min-h-[42px] whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 shrink-0 text-[var(--color-sage-ink)]" aria-hidden="true" />
                  <span>Skopiowano</span>
                </>
              ) : (
                <span>Kopiuj tekst</span>
              )}
            </button>

            <button
              type="button"
              onClick={handleExportTxt}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] text-sm font-medium hover:bg-[var(--color-surface-subtle)] cursor-pointer min-h-[42px] whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>TXT</span>
            </button>

            <button
              type="button"
              onClick={onStartPresentation}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] transition-colors cursor-pointer min-h-[42px] whitespace-nowrap"
            >
              <Presentation className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Pokaż uczniom</span>
            </button>
          </div>
        </div>

        {/* Trzy rodzaje wydruków */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-medium text-[var(--color-ink-muted)] mr-1">
            Wersja do druku (A4):
          </span>
          <button
            type="button"
            onClick={() => handlePrint('konspekt')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer min-h-[38px] whitespace-nowrap ${
              printMode === 'konspekt'
                ? 'bg-[var(--color-accent-soft)] border-[var(--color-accent)] text-[var(--color-accent)]'
                : 'bg-[var(--color-surface)] border-[var(--color-border-hairline)] text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)]'
            }`}
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Konspekt dla katechety</span>
          </button>
          <button
            type="button"
            onClick={() => handlePrint('karta_pracy')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer min-h-[38px] whitespace-nowrap ${
              printMode === 'karta_pracy'
                ? 'bg-[var(--color-accent-soft)] border-[var(--color-accent)] text-[var(--color-accent)]'
                : 'bg-[var(--color-surface)] border-[var(--color-border-hairline)] text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Karta pracy dla ucznia</span>
          </button>
          <button
            type="button"
            onClick={() => handlePrint('karta_odpowiedzi')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer min-h-[38px] whitespace-nowrap ${
              printMode === 'karta_odpowiedzi'
                ? 'bg-[var(--color-accent-soft)] border-[var(--color-accent)] text-[var(--color-accent)]'
                : 'bg-[var(--color-surface)] border-[var(--color-border-hairline)] text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)]'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Karta odpowiedzi</span>
          </button>
        </div>

        {savedFeedback && (
          <div
            role="status"
            className="rounded-lg border border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] px-4 py-2.5 text-xs font-medium text-[var(--color-sage-ink)]"
          >
            {savedFeedback}
          </div>
        )}

        {/* Komunikat o konieczności weryfikacji */}
        <div
          role="note"
          className="rounded-lg border border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] px-4 py-3 text-sm text-[var(--color-amber-ink)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="font-semibold">{VERIFY_LESSON_TEXT}</p>
              <p className="text-xs leading-relaxed">
                {VERIFY_CURRICULUM_TEXT}{' '}
                {lesson.source === 'demo'
                  ? 'Przykładowy konspekt nie ma kościelnego ani urzędowego zatwierdzenia.'
                  : 'Materiał ma charakter roboczy i podlega ocenie katechety.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onGoToSettings}
              className="text-xs font-semibold underline hover:no-underline cursor-pointer whitespace-nowrap"
            >
              Ustawienia
            </button>
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1 text-xs font-medium hover:underline cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Wyczyść formularz</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    onClearFormAndReset();
                    setConfirmClear(false);
                  }}
                  className="px-2.5 py-1 rounded bg-[var(--color-amber-ink)] text-white font-semibold cursor-pointer"
                >
                  Potwierdź
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="underline cursor-pointer"
                >
                  Anuluj
                </button>
              </span>
            )}
          </div>
        </div>

        {/* Przełącznik Konspekt / Kontrola zgodności */}
        <div
          className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] w-fit"
          role="tablist"
          aria-label="Widoki konspektu"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'konspekt'}
            onClick={() => handleSelectSubView('konspekt')}
            className={`px-4 py-2 rounded-lg text-sm font-medium min-h-[40px] cursor-pointer whitespace-nowrap ${
              subView === 'konspekt'
                ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm font-semibold'
                : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
            }`}
          >
            Konspekt i wydruk
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'zgodnosc'}
            onClick={() => handleSelectSubView('zgodnosc')}
            className={`px-4 py-2 rounded-lg text-sm font-medium min-h-[40px] cursor-pointer whitespace-nowrap ${
              subView === 'zgodnosc'
                ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm font-semibold'
                : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
            }`}
          >
            Kontrola zgodności · {REVIEW_STATUS_LABELS[lesson.reviewStatus]} (v{lesson.reviewVersion || 1})
          </button>
        </div>
      </div>

      {subView === 'zgodnosc' ? (
        <DoctrinalReviewPanel
          lesson={lesson}
          sources={sources}
          onUpdateLesson={onUpdateLesson}
          onAddSource={onAddSource}
          onUpdateSource={onUpdateSource}
          onDeleteSource={onDeleteSource}
        />
      ) : (
      /* ARKUSZ GŁÓWNY / DRUK */
      <article className="print-sheet rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 md:p-10 space-y-8">
        {/* === 1. KONSPEKT DLA KATECHETY === */}
        {printMode === 'konspekt' && (
          <div className="space-y-8">
            <header className="border-b border-[var(--color-border-hairline)] pb-6 space-y-4">
              <p className="hidden print:block text-xs text-neutral-600">
                Katecheza w szkole – asystent katechety · Konspekt dla katechety · {VERIFY_LESSON_TEXT}
              </p>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[var(--color-ink-muted)]">
                  <span>Klasa {lesson.grade}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="tabular-nums">Czas: {lesson.durationMinutes} min</span>
                  <span aria-hidden="true"> · </span>
                  <span>{DIFFICULTY_LABELS[settings.difficulty]}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{CURRICULUM_LABELS[settings.curriculumChoice]}</span>
                </p>

                {isEditing ? (
                  <div className="space-y-3 no-print">
                    <div>
                      <label htmlFor="edit-title" className="block text-xs font-medium text-[var(--color-ink-muted)] mb-1">
                        Temat lekcji
                      </label>
                      <input
                        id="edit-title"
                        type="text"
                        value={lesson.title}
                        onChange={(e) => onUpdateLesson({ ...lesson, title: e.target.value })}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[var(--color-border-hairline)] font-serif text-xl font-semibold"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label htmlFor="edit-bib-ref" className="block text-xs text-[var(--color-ink-muted)] mb-1">
                          Odnośnik biblijny
                        </label>
                        <input
                          id="edit-bib-ref"
                          type="text"
                          value={lesson.biblicalReference}
                          onChange={(e) =>
                            onUpdateLesson({ ...lesson, biblicalReference: e.target.value })
                          }
                          className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="edit-duration" className="block text-xs text-[var(--color-ink-muted)] mb-1">
                          Czas (min)
                        </label>
                        <input
                          id="edit-duration"
                          type="number"
                          min={15}
                          max={180}
                          value={lesson.durationMinutes}
                          onChange={(e) =>
                            onUpdateLesson({
                              ...lesson,
                              durationMinutes: Math.max(15, Math.min(180, Number(e.target.value) || 45)),
                            })
                          }
                          className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label htmlFor="edit-year" className="block text-xs text-[var(--color-ink-muted)] mb-1">
                          Rok szkolny
                        </label>
                        <input
                          id="edit-year"
                          type="text"
                          value={lesson.schoolYear}
                          onChange={(e) => onUpdateLesson({ ...lesson, schoolYear: e.target.value })}
                          className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label htmlFor="edit-date" className="block text-xs text-[var(--color-ink-muted)] mb-1">
                          Data lekcji
                        </label>
                        <input
                          id="edit-date"
                          type="date"
                          value={lesson.lessonDate}
                          onChange={(e) => onUpdateLesson({ ...lesson, lessonDate: e.target.value })}
                          className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] text-sm"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <h2 className="font-serif text-2xl md:text-3xl font-semibold text-[var(--color-ink)] leading-snug">
                    {lesson.title}
                  </h2>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-sm text-[var(--color-ink-muted)]">
                <p>
                  <span className="font-medium text-[var(--color-ink)]">Rodzaj lekcji: </span>
                  {LESSON_TYPE_LABELS[settings.lessonType]}
                </p>
                <p>
                  <span className="font-medium text-[var(--color-ink)]">Forma pracy: </span>
                  {lesson.individualTeaching
                    ? 'Nauczanie indywidualne (jeden uczeń)'
                    : WORK_FORM_LABELS[settings.workForm]}
                </p>
                {lesson.schoolYear && (
                  <p>
                    <span className="font-medium text-[var(--color-ink)]">Rok szkolny: </span>
                    <span className="tabular-nums">{lesson.schoolYear}</span>
                  </p>
                )}
                {lesson.lessonDate && (
                  <p>
                    <span className="font-medium text-[var(--color-ink)]">Data lekcji: </span>
                    <span className="tabular-nums">{lesson.lessonDate}</span>
                  </p>
                )}
                {settings.programName.trim() && (
                  <p>
                    <span className="font-medium text-[var(--color-ink)]">Program: </span>
                    {settings.programName}
                  </p>
                )}
                {settings.textbookTitleAndNumber.trim() && (
                  <p>
                    <span className="font-medium text-[var(--color-ink)]">Podręcznik: </span>
                    {settings.textbookTitleAndNumber}
                  </p>
                )}
                {lesson.biblicalReference && (
                  <p>
                    <span className="font-medium text-[var(--color-ink)]">Odnośnik biblijny: </span>
                    {lesson.biblicalReference}
                  </p>
                )}
              </div>

              {settings.curriculumExcerpt.trim() && (
                <div className="rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] p-4 text-sm space-y-1">
                  <p className="font-semibold text-[var(--color-ink)] text-xs">
                    Wymagania programowe (wprowadzone przez użytkownika)
                  </p>
                  <p className="text-[var(--color-ink-muted)] whitespace-pre-line leading-relaxed">
                    {settings.curriculumExcerpt}
                  </p>
                </div>
              )}

              {settings.dioceseNotes.trim() && (
                <div className="rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] p-4 text-sm space-y-1">
                  <p className="font-semibold text-[var(--color-ink)] text-xs">
                    Notatki dotyczące wskazań diecezji (wprowadzone przez katechetę)
                  </p>
                  <p className="text-[var(--color-ink-muted)] whitespace-pre-line leading-relaxed">
                    {settings.dioceseNotes}
                  </p>
                </div>
              )}
            </header>

            {/* Cele */}
            <section className="grid grid-cols-1 md:grid-cols-12 gap-6 print-break-inside-avoid">
              <div className="md:col-span-5 space-y-2">
                <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
                  1. Cel główny
                </h3>
                {isEditing ? (
                  <textarea
                    rows={4}
                    value={lesson.mainGoal}
                    onChange={(e) => onUpdateLesson({ ...lesson, mainGoal: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm leading-relaxed"
                  />
                ) : (
                  <p className="text-sm leading-relaxed text-[var(--color-ink)]">
                    {lesson.mainGoal}
                  </p>
                )}
              </div>

              <div className="md:col-span-7 space-y-2">
                <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
                  2. Cele szczegółowe (z perspektywy ucznia)
                </h3>
                {isEditing ? (
                  <div className="space-y-2">
                    {lesson.specificGoals.map((goal, idx) => (
                      <div key={idx} className="flex gap-2">
                        <input
                          type="text"
                          value={goal}
                          onChange={(e) => updateListItem('specificGoals', idx, e.target.value)}
                          className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => removeListItem('specificGoals', idx)}
                          aria-label={`Usuń cel ${idx + 1}`}
                          className="p-2 rounded-lg border border-[var(--color-border-hairline)] text-[var(--color-ink-muted)] hover:text-[var(--color-rose-ink)] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addListItem('specificGoals')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-accent)] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Dodaj cel szczegółowy
                    </button>
                  </div>
                ) : (
                  <ul className="space-y-1.5 text-sm leading-relaxed text-[var(--color-ink)] list-disc pl-5">
                    {lesson.specificGoals.map((goal, idx) => (
                      <li key={idx}>{goal}</li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            {/* Metody i pomoce */}
            <section className="grid grid-cols-1 md:grid-cols-12 gap-6 border-t border-[var(--color-border-hairline)] pt-6 print-break-inside-avoid">
              <div className="md:col-span-5 space-y-2">
                <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
                  3. Metody i formy pracy
                </h3>
                {isEditing ? (
                  <textarea
                    rows={3}
                    value={lesson.methodsAndForms}
                    onChange={(e) => onUpdateLesson({ ...lesson, methodsAndForms: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm leading-relaxed"
                  />
                ) : (
                  <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
                    {lesson.methodsAndForms}
                  </p>
                )}
              </div>

              <div className="md:col-span-7 space-y-2">
                <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
                  4. Pomoce dydaktyczne
                </h3>
                {isEditing ? (
                  <div className="space-y-2">
                    {lesson.materials.map((mat, idx) => (
                      <div key={idx} className="flex gap-2">
                        <input
                          type="text"
                          value={mat}
                          onChange={(e) => updateListItem('materials', idx, e.target.value)}
                          className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => removeListItem('materials', idx)}
                          aria-label={`Usuń pomoc ${idx + 1}`}
                          className="p-2 rounded-lg border border-[var(--color-border-hairline)] text-[var(--color-ink-muted)] hover:text-[var(--color-rose-ink)] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addListItem('materials')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-accent)] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Dodaj pomoc dydaktyczną
                    </button>
                  </div>
                ) : (
                  <ul className="space-y-1.5 text-sm leading-relaxed text-[var(--color-ink-muted)] list-disc pl-5">
                    {lesson.materials.map((mat, idx) => (
                      <li key={idx}>{mat}</li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            {/* Rozróżnienie: Cytat biblijny / Parafraza / Komentarz */}
            <section className="border-t border-[var(--color-border-hairline)] pt-6 space-y-5 print-break-inside-avoid">
              <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
                5. Cytat biblijny, parafraza i komentarz
              </h3>

              {lesson.imageUrl && !imgError && (
                <div className="no-print max-w-lg rounded-lg overflow-hidden border border-[var(--color-border-hairline)]">
                  <img
                    src={lesson.imageUrl}
                    alt="Ilustracja do lekcji"
                    className="w-full aspect-video object-cover"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] p-4 space-y-2">
                  <p className="text-xs font-semibold text-[var(--color-ink)]">
                    Cytat biblijny (wklejony z wydania)
                  </p>
                  {isEditing ? (
                    <textarea
                      rows={6}
                      value={lesson.biblicalQuotePasted}
                      onChange={(e) =>
                        onUpdateLesson({ ...lesson, biblicalQuotePasted: e.target.value })
                      }
                      placeholder="Wklej dokładny tekst Pisma Świętego z posiadanego wydania."
                      className="w-full px-2.5 py-2 rounded border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm leading-relaxed"
                    />
                  ) : (
                    <p className="text-sm leading-relaxed text-[var(--color-ink-muted)] whitespace-pre-line font-serif italic">
                      {pastedQuote ||
                        'Nie wklejono dosłownego tekstu z wydania Pisma Świętego. Możesz dodać go w edycji lub w zakładce Ustawienia.'}
                    </p>
                  )}
                </div>

                <div className="rounded-lg border border-[var(--color-border-hairline)] p-4 space-y-2">
                  <p className="text-xs font-semibold text-[var(--color-accent)]">
                    Parafraza (własnymi słowami) {lesson.biblicalReference ? `· ${lesson.biblicalReference}` : ''}
                  </p>
                  {isEditing ? (
                    <textarea
                      rows={6}
                      value={lesson.biblicalParaphrase}
                      onChange={(e) =>
                        onUpdateLesson({ ...lesson, biblicalParaphrase: e.target.value })
                      }
                      className="w-full px-2.5 py-2 rounded border border-[var(--color-border-hairline)] text-sm leading-relaxed"
                    />
                  ) : (
                    <p className="text-sm leading-relaxed text-[var(--color-ink)]">
                      {lesson.biblicalParaphrase}
                    </p>
                  )}
                </div>

                <div className="rounded-lg border border-[var(--color-border-hairline)] p-4 space-y-2">
                  <p className="text-xs font-semibold text-[var(--color-accent)]">
                    Komentarz i nauczanie Kościoła
                  </p>
                  {isEditing ? (
                    <textarea
                      rows={6}
                      value={lesson.churchTeachingNote}
                      onChange={(e) =>
                        onUpdateLesson({ ...lesson, churchTeachingNote: e.target.value })
                      }
                      className="w-full px-2.5 py-2 rounded border border-[var(--color-border-hairline)] text-sm leading-relaxed"
                    />
                  ) : (
                    <p className="text-sm leading-relaxed text-[var(--color-ink)]">
                      {lesson.churchTeachingNote}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Przebieg zajęć */}
            <section className="border-t border-[var(--color-border-hairline)] pt-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
                  6. Przebieg zajęć
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span
                    className={`inline-flex items-center gap-1.5 tabular-nums font-medium ${
                      durationDiff === 0 ? 'text-[var(--color-sage-ink)]' : 'text-[var(--color-amber-ink)]'
                    }`}
                  >
                    <Clock className="w-4 h-4" aria-hidden="true" />
                    Suma czasów: {stageSum} / {lesson.durationMinutes} min
                  </span>
                  {durationDiff !== 0 && (
                    <button
                      type="button"
                      onClick={handleNormalizeTimes}
                      className="no-print text-xs font-semibold text-[var(--color-accent)] underline hover:no-underline cursor-pointer"
                    >
                      Dopasuj czasy do {lesson.durationMinutes} min
                    </button>
                  )}
                </div>
              </div>

              <div className="divide-y divide-[var(--color-border-hairline)] border-y border-[var(--color-border-hairline)]">
                {lesson.stages.map((stage, idx) => (
                  <div
                    key={stage.id}
                    className="py-4 grid grid-cols-1 md:grid-cols-12 gap-4 print-break-inside-avoid"
                  >
                    <div className="md:col-span-3 space-y-1">
                      <p className="text-xs text-[var(--color-ink-muted)]">
                        Etap {idx + 1} · {NOTE_TYPE_LABEL[stage.noteType]}
                      </p>
                      {isEditing ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={stage.label}
                            onChange={(e) => updateStage(idx, { label: e.target.value })}
                            className="w-full min-h-[38px] px-2.5 py-1.5 rounded border border-[var(--color-border-hairline)] text-sm font-semibold"
                          />
                          <div className="flex items-center gap-2">
                            <label htmlFor={`stage-min-${stage.id}`} className="text-xs text-[var(--color-ink-muted)]">
                              Czas:
                            </label>
                            <input
                              id={`stage-min-${stage.id}`}
                              type="number"
                              min={1}
                              max={120}
                              value={stage.durationMinutes}
                              onChange={(e) =>
                                updateStage(idx, {
                                  durationMinutes: Math.max(1, Number(e.target.value) || 1),
                                })
                              }
                              className="w-20 min-h-[36px] px-2 py-1 rounded border border-[var(--color-border-hairline)] text-sm tabular-nums"
                            />
                            <span className="text-xs text-[var(--color-ink-muted)]">min</span>
                          </div>
                          {lesson.stages.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeStage(idx)}
                              className="text-xs text-[var(--color-rose-ink)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Usuń etap
                            </button>
                          )}
                        </div>
                      ) : (
                        <>
                          <p className="font-semibold text-sm text-[var(--color-ink)]">
                            {stage.label}
                          </p>
                          <p className="text-sm font-semibold text-[var(--color-accent)] tabular-nums">
                            {stage.durationMinutes} min
                          </p>
                        </>
                      )}
                    </div>

                    <div className="md:col-span-9 space-y-2">
                      {isEditing ? (
                        <>
                          <textarea
                            rows={3}
                            value={stage.teacherAction}
                            onChange={(e) => updateStage(idx, { teacherAction: e.target.value })}
                            className="w-full px-3 py-2 rounded border border-[var(--color-border-hairline)] text-sm leading-relaxed"
                          />
                          <input
                            type="text"
                            value={stage.studentPrompt}
                            onChange={(e) => updateStage(idx, { studentPrompt: e.target.value })}
                            placeholder="Pytanie lub treść wyświetlana uczniom"
                            className="w-full min-h-[38px] px-3 py-1.5 rounded border border-[var(--color-border-hairline)] text-sm"
                          />
                        </>
                      ) : (
                        <>
                          <p className="text-sm leading-relaxed text-[var(--color-ink)]">
                            {stage.teacherAction}
                          </p>
                          {stage.studentPrompt && (
                            <p className="text-sm text-[var(--color-ink-muted)]">
                              <span className="font-medium text-[var(--color-ink)]">Dla uczniów: </span>
                              {stage.studentPrompt}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {isEditing && (
                <button
                  type="button"
                  onClick={addStage}
                  className="no-print inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-accent)] hover:underline cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Dodaj nowy etap lekcji
                </button>
              )}
            </section>

            {/* Ćwiczenie i pytania */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6 print-break-inside-avoid">
              <div className="space-y-3">
                <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
                  7. Ćwiczenie i pytania do rozmowy
                </h3>
                {isEditing ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={lesson.exerciseTitle}
                      onChange={(e) => onUpdateLesson({ ...lesson, exerciseTitle: e.target.value })}
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] text-sm font-semibold"
                    />
                    <textarea
                      rows={4}
                      value={lesson.exerciseInstructions}
                      onChange={(e) =>
                        onUpdateLesson({ ...lesson, exerciseInstructions: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm leading-relaxed"
                    />
                  </div>
                ) : (
                  <div className="rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] p-4 space-y-1.5">
                    <p className="text-sm font-semibold text-[var(--color-ink)]">
                      {lesson.exerciseTitle}
                    </p>
                    <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
                      {lesson.exerciseInstructions}
                    </p>
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[var(--color-ink)]">
                    Pytania do rozmowy:
                  </p>
                  {isEditing ? (
                    <div className="space-y-2">
                      {lesson.discussionQuestions.map((q, idx) => (
                        <div key={idx} className="flex gap-2">
                          <input
                            type="text"
                            value={q}
                            onChange={(e) =>
                              updateListItem('discussionQuestions', idx, e.target.value)
                            }
                            className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => removeListItem('discussionQuestions', idx)}
                            aria-label={`Usuń pytanie do rozmowy ${idx + 1}`}
                            className="p-2 rounded-lg border border-[var(--color-border-hairline)] text-[var(--color-ink-muted)] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => addListItem('discussionQuestions')}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-accent)] hover:underline cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Dodaj pytanie
                      </button>
                    </div>
                  ) : (
                    <ul className="space-y-1.5 text-sm text-[var(--color-ink-muted)] list-disc pl-5">
                      {lesson.discussionQuestions.map((q, idx) => (
                        <li key={idx}>{q}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
                  8. Pytania sprawdzające i podsumowanie
                </h3>
                {isEditing ? (
                  <div className="space-y-2">
                    {lesson.checkQuestions.map((q, idx) => (
                      <div key={idx} className="flex gap-2">
                        <input
                          type="text"
                          value={q}
                          onChange={(e) => updateListItem('checkQuestions', idx, e.target.value)}
                          className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => removeListItem('checkQuestions', idx)}
                          aria-label={`Usuń pytanie sprawdzające ${idx + 1}`}
                          className="p-2 rounded-lg border border-[var(--color-border-hairline)] text-[var(--color-ink-muted)] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addListItem('checkQuestions')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-accent)] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Dodaj pytanie sprawdzające
                    </button>
                  </div>
                ) : (
                  <ol className="space-y-1.5 text-sm text-[var(--color-ink)] list-decimal pl-5">
                    {lesson.checkQuestions.map((q, idx) => (
                      <li key={idx}>{q}</li>
                    ))}
                  </ol>
                )}

                <div className="rounded-lg border border-[var(--color-border-hairline)] p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-[var(--color-ink)]">
                    Podsumowanie lekcji:
                  </p>
                  <ul className="list-disc pl-5 text-sm space-y-1 text-[var(--color-ink-muted)]">
                    {lesson.summaryPoints.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* Możliwe dostosowanie */}
            <section className="border-t border-[var(--color-border-hairline)] pt-6 space-y-4 print-break-inside-avoid">
              <div className="space-y-1">
                <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
                  9. Możliwe dostosowanie do potrzeb ucznia
                </h3>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  Propozycja ułatwień do rozważenia przez nauczyciela — nie stanowi indywidualnej diagnozy ucznia.
                </p>
              </div>

              {isEditing ? (
                <textarea
                  rows={3}
                  value={lesson.adaptationTip}
                  onChange={(e) => onUpdateLesson({ ...lesson, adaptationTip: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm leading-relaxed"
                />
              ) : (
                <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
                  {lesson.adaptationTip}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {(Object.keys(ADAPTATION_LABELS) as (keyof AdaptationChecklist)[]).map((key) => {
                  const active = Boolean(checklist[key]);
                  return (
                    <label
                      key={key}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--color-accent-soft)] border-[var(--color-accent)] text-[var(--color-accent)] font-medium'
                          : 'bg-[var(--color-surface)] border-[var(--color-border-hairline)] text-[var(--color-ink-muted)]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => toggleAdaptation(key)}
                        className="w-3.5 h-3.5 accent-[#1e3a5f]"
                      />
                      <span>{ADAPTATION_LABELS[key]}</span>
                    </label>
                  );
                })}
              </div>
            </section>

            {/* Notatki katechety oraz refleksja po lekcji */}
            <section className="border-t border-[var(--color-border-hairline)] pt-6 grid grid-cols-1 md:grid-cols-2 gap-6 print-break-inside-avoid">
              <div className="space-y-2">
                <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
                  10. Własne notatki katechety
                </h3>
                <textarea
                  rows={4}
                  value={lesson.teacherNotes}
                  onChange={(e) => onUpdateLesson({ ...lesson, teacherNotes: e.target.value })}
                  placeholder="Uwagi organizacyjne lub dydaktyczne (bez danych osobowych uczniów)"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm leading-relaxed"
                />
              </div>

              <div className="space-y-2">
                <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
                  11. Notatka po lekcji
                </h3>
                <textarea
                  rows={4}
                  value={lesson.postLessonReflection}
                  onChange={(e) =>
                    onUpdateLesson({ ...lesson, postLessonReflection: e.target.value })
                  }
                  placeholder="Co się sprawdziło? Co zmienić następnym razem?"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm leading-relaxed"
                />
              </div>
            </section>
          </div>
        )}

        {/* === 2. KARTA PRACY DLA UCZNIA (BEZ ODPOWIEDZI) === */}
        {printMode === 'karta_pracy' && (
          <div className="space-y-6 text-neutral-900">
            <header className="border-b border-neutral-400 pb-4 space-y-2">
              <p className="text-xs text-neutral-600">
                Karta pracy dla ucznia · Klasa {lesson.grade}
                {lesson.biblicalReference ? ` · ${lesson.biblicalReference}` : ''}
              </p>
              <h2 className="font-serif text-2xl font-semibold text-neutral-900">
                {lesson.title}
              </h2>
              <p className="text-sm text-neutral-700">
                Klasa: {lesson.grade} &nbsp;&nbsp; Data: ______________
              </p>
            </header>

            <section className="space-y-2 print-break-inside-avoid">
              <h3 className="font-serif text-base font-semibold">
                Przeczytaj streszczenie (parafraza {lesson.biblicalReference})
              </h3>
              <p className="text-sm leading-relaxed">{lesson.biblicalParaphrase}</p>
            </section>

            <section className="space-y-2 print-break-inside-avoid">
              <h3 className="font-serif text-base font-semibold">
                1. Krótka wypowiedź – {lesson.exerciseTitle}
              </h3>
              <p className="text-sm leading-relaxed">{lesson.exerciseInstructions}</p>
              <div className="pt-2 space-y-5">
                {Array.from({ length: Math.max(4, lesson.exerciseWorksheetLines) }).map((_, i) => (
                  <div key={i} className="border-b border-neutral-400 h-5" />
                ))}
              </div>
            </section>

            {lesson.activities.matching.length > 0 && (
              <section className="space-y-2 print-break-inside-avoid">
                <h3 className="font-serif text-base font-semibold">
                  2. Połącz pojęcie z wyjaśnieniem
                </h3>
                <div className="grid grid-cols-12 gap-4 text-sm pt-1">
                  <div className="col-span-4 space-y-3">
                    {lesson.activities.matching.map((pair, idx) => (
                      <p key={pair.id} className="font-medium">
                        {idx + 1}. {pair.term}
                      </p>
                    ))}
                  </div>
                  <div className="col-span-8 space-y-2">
                    {[...lesson.activities.matching].reverse().map((pair, idx) => (
                      <p key={pair.id}>
                        {String.fromCharCode(65 + idx)}. {pair.definition}
                      </p>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-neutral-600 pt-1">
                  Odpowiedzi: 1–___ &nbsp; 2–___ &nbsp; 3–___ &nbsp; 4–___
                </p>
              </section>
            )}

            {lesson.activities.ordering.length > 0 && (
              <section className="space-y-2 print-break-inside-avoid">
                <h3 className="font-serif text-base font-semibold">
                  3. Uporządkuj wydarzenia (wpisz numery od 1 do {lesson.activities.ordering.length})
                </h3>
                <ul className="space-y-2 text-sm list-none pl-0">
                  {[...lesson.activities.ordering]
                    .sort((a, b) => a.text.localeCompare(b.text, 'pl'))
                    .map((item) => (
                      <li key={item.id} className="flex items-start gap-2">
                        <span className="inline-block w-6 h-5 border border-neutral-500 shrink-0 mt-0.5" />
                        <span>{item.text}</span>
                      </li>
                    ))}
                </ul>
              </section>
            )}

            <section className="space-y-2 print-break-inside-avoid">
              <h3 className="font-serif text-base font-semibold">
                4. Własny wniosek – dokończ zdanie
              </h3>
              <p className="text-sm">
                {lesson.activities.finishSentences[0]?.stem || 'Z dzisiejszej lekcji zapamiętam, że…'}
              </p>
              <div className="space-y-5 pt-1">
                <div className="border-b border-neutral-400 h-5" />
                <div className="border-b border-neutral-400 h-5" />
              </div>
            </section>

            <div className="no-print pt-4 border-t border-[var(--color-border-hairline)]">
              <button
                type="button"
                onClick={() => setPrintMode('konspekt')}
                className="px-4 py-2 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold cursor-pointer"
              >
                Wróć do widoku konspektu
              </button>
            </div>
          </div>
        )}

        {/* === 3. KARTA ODPOWIEDZI DLA NAUCZYCIELA === */}
        {printMode === 'karta_odpowiedzi' && (
          <div className="space-y-6 text-neutral-900">
            <header className="border-b border-neutral-400 pb-4 space-y-1">
              <p className="text-xs text-neutral-600">
                Karta odpowiedzi (wyłącznie dla katechety) · Klasa {lesson.grade}
              </p>
              <h2 className="font-serif text-2xl font-semibold text-neutral-900">
                {lesson.title}
              </h2>
            </header>

            <section className="space-y-2 print-break-inside-avoid">
              <h3 className="font-serif text-base font-semibold">
                Quiz – pytania jednokrotnego wyboru
              </h3>
              <ol className="list-decimal pl-5 space-y-2 text-sm">
                {lesson.activities.multipleChoice.map((q) => (
                  <li key={q.id}>
                    <p className="font-medium">{q.question}</p>
                    <p>
                      <strong>Odpowiedź:</strong> {String.fromCharCode(65 + q.correctIndex)}.{' '}
                      {q.options[q.correctIndex]}
                    </p>
                    <p className="text-xs text-neutral-700">{q.explanation}</p>
                  </li>
                ))}
              </ol>
            </section>

            <section className="space-y-2 print-break-inside-avoid">
              <h3 className="font-serif text-base font-semibold">Prawda czy fałsz</h3>
              <ol className="list-decimal pl-5 space-y-1.5 text-sm">
                {lesson.activities.trueFalse.map((item) => (
                  <li key={item.id}>
                    <span>{item.statement} — </span>
                    <strong>{item.isTrue ? 'Prawda' : 'Fałsz'}.</strong>{' '}
                    <span className="text-xs text-neutral-700">{item.explanation}</span>
                  </li>
                ))}
              </ol>
            </section>

            <section className="space-y-2 print-break-inside-avoid">
              <h3 className="font-serif text-base font-semibold">Dopasowywanie pojęć</h3>
              <ul className="list-disc pl-5 space-y-1 text-sm">
                {lesson.activities.matching.map((pair) => (
                  <li key={pair.id}>
                    <strong>{pair.term}:</strong> {pair.definition}
                  </li>
                ))}
              </ul>
            </section>

            <section className="space-y-2 print-break-inside-avoid">
              <h3 className="font-serif text-base font-semibold">Poprawna kolejność wydarzeń</h3>
              <ol className="list-decimal pl-5 space-y-1 text-sm">
                {[...lesson.activities.ordering]
                  .sort((a, b) => a.correctOrder - b.correctOrder)
                  .map((item) => (
                    <li key={item.id}>{item.text}</li>
                  ))}
              </ol>
            </section>

            <section className="space-y-2 print-break-inside-avoid">
              <h3 className="font-serif text-base font-semibold">
                Przykładowe uzupełnienia (Dokończ zdanie)
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-sm">
                {lesson.activities.finishSentences.map((fs) => (
                  <li key={fs.id}>
                    <strong>{fs.stem}</strong> {fs.exampleCompletion}
                  </li>
                ))}
              </ul>
            </section>

            <div className="no-print pt-4 border-t border-[var(--color-border-hairline)]">
              <button
                type="button"
                onClick={() => setPrintMode('konspekt')}
                className="px-4 py-2 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold cursor-pointer"
              >
                Wróć do widoku konspektu
              </button>
            </div>
          </div>
        )}
      </article>
      )}
    </div>
  );
}
