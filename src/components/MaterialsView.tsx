import { ChangeEvent, useMemo, useState } from 'react';
import {
  BookOpen,
  Copy,
  Download,
  FolderOpen,
  Plus,
  Presentation,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BiblicalEntry,
  GRADE_LEVELS,
  GradeLevel,
  LessonPlan,
  LessonSettings,
} from '../types/lesson';
import {
  LibraryLessonItem,
  TeacherLibraryData,
} from '../types/library';
import {
  formatLessonAsText,
  sanitizeFilename,
  triggerFileDownload,
} from '../utils/lessonUtils';
import { MAX_BACKUP_FILE_BYTES } from '../utils/libraryUtils';
import { LibraryHubView } from './library/LibraryHubView';

interface MaterialsViewProps {
  activeLesson: LessonPlan;
  settings: LessonSettings;
  savedLessons: LessonPlan[];
  biblicalLibrary: BiblicalEntry[];
  teacherLibrary: TeacherLibraryData;
  aiAvailable: boolean | null;
  onChangeTeacherLibrary: (next: TeacherLibraryData) => void;
  onGenerateAiLessonDraft?: (
    topic: string,
    grade: GradeLevel,
    durationMinutes: number
  ) => Promise<Partial<LibraryLessonItem> | null>;
  onSaveCurrentLesson: () => void;
  onOpenLesson: (lesson: LessonPlan) => void;
  onPresentLesson: (lesson: LessonPlan) => void;
  onDuplicateLesson: (lesson: LessonPlan) => void;
  onDeleteLesson: (id: string) => void;
  onImportLesson: (lesson: LessonPlan) => void;
  onSaveBiblicalEntry: (entry: BiblicalEntry) => void;
  onDeleteBiblicalEntry: (id: string) => void;
  onUseBiblicalEntryInLesson: (entry: BiblicalEntry) => void;
}

type MaterialsSubTab = 'biblioteka' | 'konspekty' | 'biblia';

export function MaterialsView({
  activeLesson,
  settings,
  savedLessons,
  biblicalLibrary,
  teacherLibrary,
  aiAvailable,
  onChangeTeacherLibrary,
  onGenerateAiLessonDraft,
  onSaveCurrentLesson,
  onOpenLesson,
  onPresentLesson,
  onDuplicateLesson,
  onDeleteLesson,
  onImportLesson,
  onSaveBiblicalEntry,
  onDeleteBiblicalEntry,
  onUseBiblicalEntryInLesson,
}: MaterialsViewProps) {
  const [subTab, setSubTab] = useState<MaterialsSubTab>('biblioteka');
  const [gradeFilter, setGradeFilter] = useState<'ALL' | GradeLevel>('ALL');
  const [query, setQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Formularz nowego wpisu w bibliotece biblijnej
  const [bibRef, setBibRef] = useState('');
  const [bibTitle, setBibTitle] = useState('');
  const [bibQuote, setBibQuote] = useState('');
  const [bibParaphrase, setBibParaphrase] = useState('');
  const [bibCommentary, setBibCommentary] = useState('');
  const [bibQuestions, setBibQuestions] = useState('');
  const [bibExercise, setBibExercise] = useState('');
  const [bibEdition, setBibEdition] = useState('');
  const [bibTranslator, setBibTranslator] = useState('');
  const [bibSourceNote, setBibSourceNote] = useState('');
  const [showBibForm, setShowBibForm] = useState(false);

  const filteredLessons = useMemo(() => {
    const q = query.trim().toLowerCase();
    return savedLessons.filter((item) => {
      const gradeMatch = gradeFilter === 'ALL' || item.grade === gradeFilter;
      const textMatch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.biblicalReference.toLowerCase().includes(q) ||
        item.schoolYear.toLowerCase().includes(q);
      return gradeMatch && textMatch;
    });
  }, [savedLessons, gradeFilter, query]);

  const handleExportJson = (lesson: LessonPlan) => {
    const payload = JSON.stringify(lesson, null, 2);
    triggerFileDownload(
      `${sanitizeFilename(lesson.title)}-klasa-${lesson.grade}.json`,
      payload,
      'application/json;charset=utf-8'
    );
    setFeedback(`Wyeksportowano kopię JSON dla lekcji „${lesson.title}”.`);
  };

  const handleExportTxt = (lesson: LessonPlan) => {
    const txt = formatLessonAsText(lesson, settings);
    triggerFileDownload(
      `${sanitizeFilename(lesson.title)}-klasa-${lesson.grade}.txt`,
      txt,
      'text/plain;charset=utf-8'
    );
    setFeedback(`Wyeksportowano wersję tekstową (.txt) dla lekcji „${lesson.title}”.`);
  };

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_BACKUP_FILE_BYTES) {
      setFeedback('Wybrany plik przekracza dopuszczalny limit rozmiaru (5 MB).');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw = String(reader.result);
        if (raw.length > MAX_BACKUP_FILE_BYTES) {
          setFeedback('Wybrany plik przekracza dopuszczalny limit rozmiaru (5 MB).');
          return;
        }
        const parsed = JSON.parse(raw) as LessonPlan;
        if (
          !parsed ||
          typeof parsed !== 'object' ||
          Array.isArray(parsed) ||
          typeof parsed.title !== 'string' ||
          !parsed.title.trim() ||
          !Array.isArray(parsed.stages)
        ) {
          setFeedback('Wybrany plik nie wygląda jak zapisany konspekt z tej aplikacji.');
          return;
        }
        onImportLesson({
          ...parsed,
          id: `imp-${Date.now()}`,
          savedAt: new Date().toISOString(),
        });
        setFeedback(`Zaimportowano konspekt „${parsed.title.trim()}”.`);
      } catch {
        setFeedback('Nie udało się odczytać pliku JSON.');
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleAddBiblicalEntry = () => {
    if (!bibRef.trim() || !bibTitle.trim()) {
      setFeedback('Uzupełnij odnośnik biblijny (np. Łk 10,25–37) oraz tytuł wpisu.');
      return;
    }
    const entry: BiblicalEntry = {
      id: `bib-${Date.now()}`,
      reference: bibRef.trim(),
      title: bibTitle.trim(),
      quotePasted: bibQuote.trim(),
      paraphrase: bibParaphrase.trim(),
      commentary: bibCommentary.trim(),
      guidingQuestions: bibQuestions
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      exerciseIdea: bibExercise.trim(),
      translationOrEdition: bibEdition.trim() || undefined,
      authorOrTranslator: bibTranslator.trim() || undefined,
      sourceNote: bibSourceNote.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };
    onSaveBiblicalEntry(entry);
    setBibRef('');
    setBibTitle('');
    setBibQuote('');
    setBibParaphrase('');
    setBibCommentary('');
    setBibQuestions('');
    setBibExercise('');
    setBibEdition('');
    setBibTranslator('');
    setBibSourceNote('');
    setShowBibForm(false);
    setFeedback(`Dodano wpis „${entry.reference} – ${entry.title}” do biblioteki biblijnej.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--color-border-hairline)] pb-5">
        <div className="space-y-1.5">
          <h1 className="font-serif text-3xl font-semibold text-[var(--color-ink)]">
            Biblioteka materiałów
          </h1>
          <p className="text-sm text-[var(--color-ink-muted)] max-w-[65ch]">
            Dodawaj, edytuj, wyszukuj, kopiuj, łącz i drukuj własne konspekty lekcji, ćwiczenia, quizy i karty pracy — oraz zachowuj wcześniejsze zapisane konspekty i bibliotekę biblijną.
          </p>
        </div>

        {subTab === 'konspekty' && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                onSaveCurrentLesson();
                setFeedback(`Zapisano aktualną lekcję „${activeLesson.title}” w Moich materiałach.`);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Zapisz bieżący konspekt</span>
            </button>

            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap">
              <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Importuj JSON</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="sr-only"
              />
            </label>
          </div>
        )}
      </div>

      {/* Podzakładki: Biblioteka materiałów / Zapisane konspekty / Biblioteka biblijna */}
      <div
        className="no-print flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] w-fit"
        role="tablist"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'biblioteka'}
          onClick={() => setSubTab('biblioteka')}
          className={`px-4 py-2 rounded-lg text-sm font-medium min-h-[40px] cursor-pointer whitespace-nowrap ${
            subTab === 'biblioteka'
              ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm font-semibold'
              : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
          }`}
        >
          Biblioteka materiałów (
          {teacherLibrary.lessons.length +
            teacherLibrary.exercises.length +
            teacherLibrary.quizzes.length +
            teacherLibrary.worksheets.length}
          )
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'konspekty'}
          onClick={() => setSubTab('konspekty')}
          className={`px-4 py-2 rounded-lg text-sm font-medium min-h-[40px] cursor-pointer whitespace-nowrap ${
            subTab === 'konspekty'
              ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm font-semibold'
              : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
          }`}
        >
          Zapisane konspekty ({savedLessons.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'biblia'}
          onClick={() => setSubTab('biblia')}
          className={`px-4 py-2 rounded-lg text-sm font-medium min-h-[40px] cursor-pointer whitespace-nowrap ${
            subTab === 'biblia'
              ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm font-semibold'
              : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
          }`}
        >
          Biblioteka biblijna ({biblicalLibrary.length})
        </button>
      </div>

      {subTab === 'biblioteka' && (
        <LibraryHubView
          library={teacherLibrary}
          aiAvailable={aiAvailable}
          onChangeLibrary={onChangeTeacherLibrary}
          onGenerateAiLessonDraft={onGenerateAiLessonDraft}
        />
      )}

      {subTab !== 'biblioteka' && (
        <div className="rounded-lg border border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] px-4 py-3 text-xs leading-relaxed text-[var(--color-amber-ink)]">
          Materiały zapisywane są lokalnie na tym urządzeniu (baza IndexedDB w przeglądarce z awaryjnym zapisem w localStorage). Zapis może nie być dostępny na innym urządzeniu i może zostać utracony po usunięciu danych przeglądarki.
        </div>
      )}

      {subTab !== 'biblioteka' && feedback && (
        <div
          role="status"
          className="rounded-lg border border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] px-4 py-3 text-sm text-[var(--color-sage-ink)] flex items-center justify-between gap-4"
        >
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline cursor-pointer shrink-0"
          >
            Ukryj
          </button>
        </div>
      )}

      {subTab === 'konspekty' && (
        <div className="space-y-5">
          {/* Wyszukiwanie i filtr klas */}
          <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="search-materials" className="sr-only">
                Szukaj po temacie lub odnośniku biblijnym
              </label>
              <input
                id="search-materials"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Szukaj po temacie, roku szkolnym lub odnośniku…"
                className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtr według klasy">
              <button
                type="button"
                onClick={() => setGradeFilter('ALL')}
                aria-pressed={gradeFilter === 'ALL'}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold min-h-[36px] cursor-pointer ${
                  gradeFilter === 'ALL'
                    ? 'bg-[var(--color-accent)] text-white border-[var(--color-accent)]'
                    : 'bg-[var(--color-surface)] text-[var(--color-ink-muted)] border-[var(--color-border-hairline)] hover:text-[var(--color-ink)]'
                }`}
              >
                Wszystkie
              </button>
              {GRADE_LEVELS.map((grade) => (
                <button
                  key={grade}
                  type="button"
                  onClick={() => setGradeFilter(grade)}
                  aria-pressed={gradeFilter === grade}
                  className={`min-w-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold min-h-[36px] cursor-pointer ${
                    gradeFilter === grade
                      ? 'bg-[var(--color-accent)] text-white border-[var(--color-accent)]'
                      : 'bg-[var(--color-surface)] text-[var(--color-ink-muted)] border-[var(--color-border-hairline)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  {grade}
                </button>
              ))}
            </div>
          </div>

          {filteredLessons.length === 0 ? (
            <div className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-10 text-center space-y-2">
              <FolderOpen className="w-8 h-8 mx-auto text-[var(--color-ink-muted)] opacity-60" aria-hidden="true" />
              <p className="font-serif text-lg text-[var(--color-ink)]">
                Brak zapisanych konspektów dla wybranego filtra
              </p>
              <p className="text-sm text-[var(--color-ink-muted)]">
                Kliknij „Zapisz bieżący konspekt”, aby zachować aktualnie przygotowaną lekcję.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-border-hairline)] rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)]">
              {filteredLessons.map((item) => (
                <article
                  key={item.id}
                  className="p-5 md:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 max-w-[65ch]">
                    <p className="text-xs font-medium text-[var(--color-ink-muted)]">
                      <span>Klasa {item.grade}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">{item.durationMinutes} min</span>
                      {item.schoolYear && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>Rok {item.schoolYear}</span>
                        </>
                      )}
                      {item.lessonDate && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>Data: {item.lessonDate}</span>
                        </>
                      )}
                      {item.biblicalReference && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>{item.biblicalReference}</span>
                        </>
                      )}
                    </p>
                    <h2 className="font-serif text-xl font-semibold text-[var(--color-ink)]">
                      {item.title}
                    </h2>
                    {item.postLessonReflection.trim() && (
                      <p className="text-xs text-[var(--color-ink-muted)] leading-relaxed">
                        <span className="font-semibold text-[var(--color-ink)]">
                          Po lekcji:{' '}
                        </span>
                        {item.postLessonReflection}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenLesson(item)}
                      className="px-3.5 py-2 rounded-lg bg-[var(--color-accent)] text-white text-xs font-semibold hover:bg-[var(--color-accent-hover)] cursor-pointer min-h-[38px]"
                    >
                      Otwórz
                    </button>
                    <button
                      type="button"
                      onClick={() => onPresentLesson(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs font-medium hover:bg-[var(--color-surface-subtle)] cursor-pointer min-h-[38px]"
                    >
                      <Presentation className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Prowadź</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDuplicateLesson(item);
                        setFeedback(`Utworzono kopię lekcji „${item.title}”.`);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs font-medium hover:bg-[var(--color-surface-subtle)] cursor-pointer min-h-[38px]"
                    >
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Kopia</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportTxt(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs font-medium hover:bg-[var(--color-surface-subtle)] cursor-pointer min-h-[38px]"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>TXT</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportJson(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs font-medium hover:bg-[var(--color-surface-subtle)] cursor-pointer min-h-[38px]"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>JSON</span>
                    </button>

                    {confirmDeleteId !== item.id ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Usuń lekcję ${item.title}`}
                        className="p-2 rounded-lg border border-[var(--color-border-hairline)] text-[var(--color-ink-muted)] hover:text-[var(--color-rose-ink)] cursor-pointer min-h-[38px] min-w-[38px] inline-flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteLesson(item.id);
                            setConfirmDeleteId(null);
                            setFeedback(`Usunięto konspekt „${item.title}”.`);
                          }}
                          className="px-2.5 py-1.5 rounded bg-[var(--color-rose-ink)] text-white font-semibold cursor-pointer"
                        >
                          Usuń
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="underline cursor-pointer"
                        >
                          Anuluj
                        </button>
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'biblia' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-[var(--color-ink-muted)] max-w-[65ch]">
              Rozróżnienie źródeł: <strong>cytat biblijny</strong> to dokładny tekst wklejony z posiadanego wydania; <strong>parafraza</strong> to opowiedzenie treści własnymi słowami; <strong>komentarz</strong> to wyjaśnienie znaczenia fragmentu.
            </p>
            <button
              type="button"
              onClick={() => setShowBibForm((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] cursor-pointer min-h-[44px] whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{showBibForm ? 'Zamknij formularz' : 'Dodaj fragment biblijny'}</span>
            </button>
          </div>

          {showBibForm && (
            <div className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-4">
              <h2 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
                Nowy wpis w bibliotece biblijnej
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="bib-ref" className="block text-xs font-semibold text-[var(--color-ink)]">
                    Odnośnik biblijny
                  </label>
                  <input
                    id="bib-ref"
                    type="text"
                    value={bibRef}
                    onChange={(e) => setBibRef(e.target.value)}
                    placeholder="np. Łk 10,25–37"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label htmlFor="bib-title" className="block text-xs font-semibold text-[var(--color-ink)]">
                    Tytuł / opis fragmentu
                  </label>
                  <input
                    id="bib-title"
                    type="text"
                    value={bibTitle}
                    onChange={(e) => setBibTitle(e.target.value)}
                    placeholder="np. Przypowieść o Miłosiernym Samarytaninie"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="bib-quote" className="block text-xs font-semibold text-[var(--color-ink)]">
                  Cytat biblijny (wklejony samodzielnie z określonego wydania – opcjonalnie)
                </label>
                <textarea
                  id="bib-quote"
                  rows={3}
                  value={bibQuote}
                  onChange={(e) => setBibQuote(e.target.value)}
                  placeholder="Wklej dokładny tekst tylko z wydania, z którego możesz korzystać."
                  className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="bib-paraphrase" className="block text-xs font-semibold text-[var(--color-ink)]">
                  Parafraza (własne streszczenie)
                </label>
                <textarea
                  id="bib-paraphrase"
                  rows={3}
                  value={bibParaphrase}
                  onChange={(e) => setBibParaphrase(e.target.value)}
                  placeholder="Opowiedzenie treści własnymi słowami odpowiednie do wieku uczniów."
                  className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="bib-commentary" className="block text-xs font-semibold text-[var(--color-ink)]">
                  Komentarz / wyjaśnienie znaczenia
                </label>
                <textarea
                  id="bib-commentary"
                  rows={2}
                  value={bibCommentary}
                  onChange={(e) => setBibCommentary(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="bib-questions" className="block text-xs font-semibold text-[var(--color-ink)]">
                    Pytania pomocnicze (po jednym w linii)
                  </label>
                  <textarea
                    id="bib-questions"
                    rows={3}
                    value={bibQuestions}
                    onChange={(e) => setBibQuestions(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="bib-exercise" className="block text-xs font-semibold text-[var(--color-ink)]">
                    Propozycja ćwiczenia do tekstu
                  </label>
                  <textarea
                    id="bib-exercise"
                    rows={3}
                    value={bibExercise}
                    onChange={(e) => setBibExercise(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="bib-edition" className="block text-xs font-semibold text-[var(--color-ink)]">
                    Wydanie / tłumaczenie (opcjonalnie)
                  </label>
                  <input
                    id="bib-edition"
                    type="text"
                    value={bibEdition}
                    onChange={(e) => setBibEdition(e.target.value)}
                    placeholder="np. nazwa wydania"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="bib-translator" className="block text-xs font-semibold text-[var(--color-ink)]">
                    Autor / tłumacz (opcjonalnie)
                  </label>
                  <input
                    id="bib-translator"
                    type="text"
                    value={bibTranslator}
                    onChange={(e) => setBibTranslator(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="bib-source-note" className="block text-xs font-semibold text-[var(--color-ink)]">
                    Uwaga o źródle (opcjonalnie)
                  </label>
                  <input
                    id="bib-source-note"
                    type="text"
                    value={bibSourceNote}
                    onChange={(e) => setBibSourceNote(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
                  />
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                Użytkownik odpowiada za posiadanie odpowiednich praw, licencji lub innej podstawy do wykorzystania wklejanego tekstu. Samo użycie w celach edukacyjnych nie legalizuje automatycznie każdego kopiowania ani publicznego udostępniania.
              </p>

              <button
                type="button"
                onClick={handleAddBiblicalEntry}
                className="min-h-[42px] px-5 py-2 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold cursor-pointer"
              >
                Zapisz w bibliotece biblijnej
              </button>
            </div>
          )}

          <div className="space-y-4">
            {biblicalLibrary.map((entry) => (
              <article
                key={entry.id}
                className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-[var(--color-accent)] inline-flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{entry.reference}</span>
                    </p>
                    <h3 className="font-serif text-xl font-semibold text-[var(--color-ink)]">
                      {entry.title}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onUseBiblicalEntryInLesson(entry);
                        setFeedback(`Wstawiono materiał „${entry.reference}” do bieżącego konspektu.`);
                      }}
                      className="px-3.5 py-2 rounded-lg bg-[var(--color-accent)] text-white text-xs font-semibold hover:bg-[var(--color-accent-hover)] cursor-pointer min-h-[38px]"
                    >
                      Użyj w bieżącym konspekcie
                    </button>
                    {entry.id !== 'bib-lk-10-25-37' && (
                      <button
                        type="button"
                        onClick={() => onDeleteBiblicalEntry(entry.id)}
                        aria-label={`Usuń wpis ${entry.reference}`}
                        className="p-2 rounded-lg border border-[var(--color-border-hairline)] text-[var(--color-ink-muted)] hover:text-[var(--color-rose-ink)] cursor-pointer min-h-[38px]"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] p-3.5 space-y-1">
                    <p className="text-xs font-semibold text-[var(--color-ink)]">
                      Cytat biblijny (wklejony)
                    </p>
                    <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                      {entry.quotePasted || 'Brak wklejonego tekstu – wklej cytat z posiadanego wydania Pisma Świętego.'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--color-border-hairline)] p-3.5 space-y-1">
                    <p className="text-xs font-semibold text-[var(--color-ink)]">
                      Parafraza (własnymi słowami)
                    </p>
                    <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                      {entry.paraphrase || '—'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--color-border-hairline)] p-3.5 space-y-1">
                    <p className="text-xs font-semibold text-[var(--color-ink)]">
                      Komentarz (znaczenie fragmentu)
                    </p>
                    <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                      {entry.commentary || '—'}
                    </p>
                  </div>
                </div>

                {(entry.translationOrEdition || entry.authorOrTranslator || entry.sourceNote) && (
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    {[
                      entry.translationOrEdition ? `Wydanie / tłumaczenie: ${entry.translationOrEdition}` : '',
                      entry.authorOrTranslator ? `Autor / tłumacz: ${entry.authorOrTranslator}` : '',
                      entry.sourceNote ? `Źródło: ${entry.sourceNote}` : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}

                {(entry.guidingQuestions.length > 0 || entry.exerciseIdea) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[var(--color-ink-muted)] border-t border-[var(--color-border-hairline)] pt-3">
                    {entry.guidingQuestions.length > 0 && (
                      <div>
                        <p className="font-semibold text-[var(--color-ink)] mb-1">
                          Pytania pomocnicze:
                        </p>
                        <ul className="list-disc pl-4 space-y-0.5">
                          {entry.guidingQuestions.map((q, i) => (
                            <li key={i}>{q}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {entry.exerciseIdea && (
                      <div>
                        <p className="font-semibold text-[var(--color-ink)] mb-1">
                          Propozycja ćwiczenia:
                        </p>
                        <p>{entry.exerciseIdea}</p>
                      </div>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
