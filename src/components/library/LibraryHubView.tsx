import { ChangeEvent, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Copy,
  Download,
  Edit3,
  Eye,
  FolderOpen,
  Plus,
  Printer,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { GRADE_LEVELS, GradeLevel } from '../../types/lesson';
import {
  AnyLibraryItem,
  BackupImportMode,
  DuplicateAction,
  DuplicateConflict,
  LIBRARY_KIND_LABELS,
  LIBRARY_STATUS_LABELS,
  LibraryExerciseItem,
  LibraryFilters,
  LibraryLessonItem,
  LibraryMaterialKind,
  LibraryMaterialStatus,
  LibraryQuizItem,
  LibraryWorksheetItem,
  PRE_LESSON_CHECK_REMINDER,
  TeacherLibraryData,
} from '../../types/library';
import {
  MAX_BACKUP_FILE_BYTES,
  detectBackupDuplicates,
  filterLibraryItems,
  findLessonsUsingMaterial,
  findWorksheetsUsingExercise,
  mergeLibraryBackup,
  validateAndParseLibraryBackup,
} from '../../utils/libraryUtils';
import { triggerFileDownload } from '../../utils/lessonUtils';
import { LessonEditorPanel } from './LessonEditorPanel';
import { ExerciseEditorPanel } from './ExerciseEditorPanel';
import { QuizEditorPanel } from './QuizEditorPanel';
import { WorksheetEditorPanel } from './WorksheetEditorPanel';
import { MaterialPreviewPrintView } from './MaterialPreviewPrintView';

interface LibraryHubViewProps {
  library: TeacherLibraryData;
  aiAvailable: boolean | null;
  onChangeLibrary: (next: TeacherLibraryData) => void;
  onGenerateAiLessonDraft?: (
    topic: string,
    grade: GradeLevel,
    durationMinutes: number
  ) => Promise<Partial<LibraryLessonItem> | null>;
}

type HubMode =
  | { view: 'browse' }
  | { view: 'edit-lesson'; item?: LibraryLessonItem }
  | { view: 'edit-exercise'; item?: LibraryExerciseItem }
  | { view: 'edit-quiz'; item?: LibraryQuizItem }
  | { view: 'edit-worksheet'; item?: LibraryWorksheetItem }
  | { view: 'preview'; entry: AnyLibraryItem; audience?: 'uczen' | 'katecheta' };

const EMPTY_FILTERS: LibraryFilters = {
  query: '',
  grade: 'ALL',
  kind: 'ALL',
  topic: '',
  keyword: '',
  liturgicalSeason: '',
  status: 'ALL',
};

export function LibraryHubView({
  library,
  aiAvailable,
  onChangeLibrary,
  onGenerateAiLessonDraft,
}: LibraryHubViewProps) {
  const [mode, setMode] = useState<HubMode>({ view: 'browse' });
  const [filters, setFilters] = useState<LibraryFilters>(EMPTY_FILTERS);
  const [confirmDelete, setConfirmDelete] = useState<AnyLibraryItem | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Stan importu kopii JSON z wykrywaniem duplikatów i ostrzeżeniem przed nadpisaniem
  const [pendingImport, setPendingImport] = useState<TeacherLibraryData | null>(null);
  const [importMode, setImportMode] = useState<BackupImportMode>('append');
  const [duplicateActions, setDuplicateActions] = useState<Record<string, DuplicateAction>>({});
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmReplace, setConfirmReplace] = useState(false);

  const filteredItems = useMemo(
    () => filterLibraryItems(library, filters),
    [library, filters]
  );

  const duplicateConflicts = useMemo<DuplicateConflict[]>(() => {
    if (!pendingImport || importMode !== 'append') return [];
    return detectBackupDuplicates(library, pendingImport);
  }, [library, pendingImport, importMode]);

  const handleExportBackup = () => {
    const payload: TeacherLibraryData = {
      ...library,
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
    };
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      `biblioteka-katechetyczna-${dateStamp}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
    setFeedback('Pobrano kopię zapasową całej biblioteki w formacie JSON.');
  };

  const handleBackupFileSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    if (file.size > MAX_BACKUP_FILE_BYTES) {
      setImportError('Plik kopii biblioteki przekracza dopuszczalny limit rozmiaru (5 MB).');
      setPendingImport(null);
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = validateAndParseLibraryBackup(String(reader.result));
      if (!result.ok) {
        setImportError(result.error);
        setPendingImport(null);
        return;
      }
      setPendingImport(result.data);
      setImportMode('append');
      setDuplicateActions({});
      setConfirmReplace(false);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;
    if (importMode === 'replace' && !confirmReplace) {
      setConfirmReplace(true);
      return;
    }
    const merged = mergeLibraryBackup(
      library,
      pendingImport,
      importMode,
      duplicateActions
    );
    onChangeLibrary(merged);
    setFeedback(
      importMode === 'replace'
        ? 'Zastąpiono bibliotekę materiałami z kopii zapasowej.'
        : 'Dodano wybrane materiały z kopii zapasowej do biblioteki.'
    );
    setPendingImport(null);
    setConfirmReplace(false);
    setDuplicateActions({});
    setMode({ view: 'browse' });
  };

  const handleSaveLesson = (saved: LibraryLessonItem) => {
    const exists = library.lessons.some((l) => l.id === saved.id);
    const nextLessons = exists
      ? library.lessons.map((l) => (l.id === saved.id ? saved : l))
      : [saved, ...library.lessons];

    // Synchronizuj linkedLessonIds w kartach pracy
    const nextWorksheets = library.worksheets.map((ws) => {
      const linked = saved.linkedWorksheetIds.includes(ws.id);
      const hasLesson = ws.linkedLessonIds.includes(saved.id);
      if (linked && !hasLesson) {
        return { ...ws, linkedLessonIds: [...ws.linkedLessonIds, saved.id] };
      }
      if (!linked && hasLesson) {
        return {
          ...ws,
          linkedLessonIds: ws.linkedLessonIds.filter((id) => id !== saved.id),
        };
      }
      return ws;
    });

    onChangeLibrary({
      ...library,
      lessons: nextLessons,
      worksheets: nextWorksheets,
      exportedAt: new Date().toISOString(),
    });
    setFeedback(
      saved.needsRecheck
        ? `Zapisano zmiany w konspekcie „${saved.title}”. Ponieważ był wcześniej sprawdzony, jego status zmieniono na „Do sprawdzenia”.`
        : `Zapisano konspekt „${saved.title}”.`
    );
    setMode({ view: 'browse' });
  };

  const handleSaveExercise = (saved: LibraryExerciseItem, linkedLessonIds: string[]) => {
    const exists = library.exercises.some((e) => e.id === saved.id);
    const nextExercises = exists
      ? library.exercises.map((e) => (e.id === saved.id ? saved : e))
      : [saved, ...library.exercises];

    const nextLessons = library.lessons.map((les) => {
      const shouldLink = linkedLessonIds.includes(les.id);
      const alreadyLinked = les.linkedExerciseIds.includes(saved.id);
      if (shouldLink && !alreadyLinked) {
        return { ...les, linkedExerciseIds: [...les.linkedExerciseIds, saved.id] };
      }
      if (!shouldLink && alreadyLinked) {
        return {
          ...les,
          linkedExerciseIds: les.linkedExerciseIds.filter((id) => id !== saved.id),
        };
      }
      return les;
    });

    onChangeLibrary({
      ...library,
      exercises: nextExercises,
      lessons: nextLessons,
      exportedAt: new Date().toISOString(),
    });
    setFeedback(
      saved.needsRecheck
        ? `Zapisano ćwiczenie „${saved.title}”. Status zmieniono na „Do sprawdzenia” po edycji.`
        : `Zapisano ćwiczenie „${saved.title}”.`
    );
    setMode({ view: 'browse' });
  };

  const handleSaveQuiz = (saved: LibraryQuizItem, linkedLessonIds: string[]) => {
    const exists = library.quizzes.some((q) => q.id === saved.id);
    const nextQuizzes = exists
      ? library.quizzes.map((q) => (q.id === saved.id ? saved : q))
      : [saved, ...library.quizzes];

    const nextLessons = library.lessons.map((les) => {
      const shouldLink = linkedLessonIds.includes(les.id);
      const alreadyLinked = les.linkedQuizIds.includes(saved.id);
      if (shouldLink && !alreadyLinked) {
        return { ...les, linkedQuizIds: [...les.linkedQuizIds, saved.id] };
      }
      if (!shouldLink && alreadyLinked) {
        return {
          ...les,
          linkedQuizIds: les.linkedQuizIds.filter((id) => id !== saved.id),
        };
      }
      return les;
    });

    onChangeLibrary({
      ...library,
      quizzes: nextQuizzes,
      lessons: nextLessons,
      exportedAt: new Date().toISOString(),
    });
    setFeedback(
      saved.needsRecheck
        ? `Zapisano quiz „${saved.title}”. Status zmieniono na „Do sprawdzenia” po edycji.`
        : `Zapisano quiz „${saved.title}”.`
    );
    setMode({ view: 'browse' });
  };

  const handleSaveWorksheet = (saved: LibraryWorksheetItem) => {
    const exists = library.worksheets.some((w) => w.id === saved.id);
    const nextWorksheets = exists
      ? library.worksheets.map((w) => (w.id === saved.id ? saved : w))
      : [saved, ...library.worksheets];

    const nextLessons = library.lessons.map((les) => {
      const shouldLink = saved.linkedLessonIds.includes(les.id);
      const alreadyLinked = les.linkedWorksheetIds.includes(saved.id);
      if (shouldLink && !alreadyLinked) {
        return { ...les, linkedWorksheetIds: [...les.linkedWorksheetIds, saved.id] };
      }
      if (!shouldLink && alreadyLinked) {
        return {
          ...les,
          linkedWorksheetIds: les.linkedWorksheetIds.filter((id) => id !== saved.id),
        };
      }
      return les;
    });

    onChangeLibrary({
      ...library,
      worksheets: nextWorksheets,
      lessons: nextLessons,
      exportedAt: new Date().toISOString(),
    });
    setFeedback(
      saved.needsRecheck
        ? `Zapisano kartę pracy „${saved.title}”. Status zmieniono na „Do sprawdzenia” po edycji.`
        : `Zapisano kartę pracy „${saved.title}”.`
    );
    setMode({ view: 'browse' });
  };

  const handleDuplicate = (entry: AnyLibraryItem) => {
    const now = new Date().toISOString();
    const suffix = Date.now();
    if (entry.kind === 'konspekt') {
      const copy: LibraryLessonItem = {
        ...entry.item,
        id: `lib-les-copy-${suffix}`,
        title: `${entry.item.title} (kopia)`,
        status: 'wersja_robocza',
        needsRecheck: false,
        updatedAt: now,
      };
      onChangeLibrary({ ...library, lessons: [copy, ...library.lessons] });
    } else if (entry.kind === 'cwiczenie') {
      const copy: LibraryExerciseItem = {
        ...entry.item,
        id: `lib-ex-copy-${suffix}`,
        title: `${entry.item.title} (kopia)`,
        status: 'wersja_robocza',
        needsRecheck: false,
        updatedAt: now,
      };
      onChangeLibrary({ ...library, exercises: [copy, ...library.exercises] });
    } else if (entry.kind === 'quiz') {
      const copy: LibraryQuizItem = {
        ...entry.item,
        id: `lib-quiz-copy-${suffix}`,
        title: `${entry.item.title} (kopia)`,
        status: 'wersja_robocza',
        needsRecheck: false,
        updatedAt: now,
      };
      onChangeLibrary({ ...library, quizzes: [copy, ...library.quizzes] });
    } else {
      const copy: LibraryWorksheetItem = {
        ...entry.item,
        id: `lib-ws-copy-${suffix}`,
        title: `${entry.item.title} (kopia)`,
        status: 'wersja_robocza',
        needsRecheck: false,
        updatedAt: now,
      };
      onChangeLibrary({ ...library, worksheets: [copy, ...library.worksheets] });
    }
    setFeedback(`Utworzono kopię materiału „${entry.item.title}” jako wersję roboczą.`);
  };

  const handleDeleteConfirmed = (entry: AnyLibraryItem) => {
    if (entry.kind === 'konspekt') {
      onChangeLibrary({
        ...library,
        lessons: library.lessons.filter((l) => l.id !== entry.item.id),
        worksheets: library.worksheets.map((ws) => ({
          ...ws,
          linkedLessonIds: ws.linkedLessonIds.filter((id) => id !== entry.item.id),
        })),
      });
    } else if (entry.kind === 'cwiczenie') {
      onChangeLibrary({
        ...library,
        exercises: library.exercises.filter((e) => e.id !== entry.item.id),
        lessons: library.lessons.map((l) => ({
          ...l,
          linkedExerciseIds: l.linkedExerciseIds.filter((id) => id !== entry.item.id),
        })),
      });
    } else if (entry.kind === 'quiz') {
      onChangeLibrary({
        ...library,
        quizzes: library.quizzes.filter((q) => q.id !== entry.item.id),
        lessons: library.lessons.map((l) => ({
          ...l,
          linkedQuizIds: l.linkedQuizIds.filter((id) => id !== entry.item.id),
        })),
      });
    } else {
      onChangeLibrary({
        ...library,
        worksheets: library.worksheets.filter((w) => w.id !== entry.item.id),
        lessons: library.lessons.map((l) => ({
          ...l,
          linkedWorksheetIds: l.linkedWorksheetIds.filter((id) => id !== entry.item.id),
        })),
      });
    }
    setFeedback(`Usunięto materiał „${entry.item.title}”.`);
    setConfirmDelete(null);
  };

  const openEditorFor = (entry: AnyLibraryItem) => {
    if (entry.kind === 'konspekt') setMode({ view: 'edit-lesson', item: entry.item });
    else if (entry.kind === 'cwiczenie') setMode({ view: 'edit-exercise', item: entry.item });
    else if (entry.kind === 'quiz') setMode({ view: 'edit-quiz', item: entry.item });
    else setMode({ view: 'edit-worksheet', item: entry.item });
  };

  // Widoki edycji i podglądu
  if (mode.view === 'edit-lesson') {
    return (
      <LessonEditorPanel
        initialItem={mode.item}
        library={library}
        aiAvailable={aiAvailable}
        onGenerateAiDraft={onGenerateAiLessonDraft}
        onSave={handleSaveLesson}
        onCancel={() => setMode({ view: 'browse' })}
      />
    );
  }
  if (mode.view === 'edit-exercise') {
    return (
      <ExerciseEditorPanel
        initialItem={mode.item}
        lessons={library.lessons}
        initialLinkedLessonIds={
          mode.item
            ? findLessonsUsingMaterial(library, 'cwiczenie', mode.item.id).map((l) => l.id)
            : []
        }
        onSave={handleSaveExercise}
        onCancel={() => setMode({ view: 'browse' })}
      />
    );
  }
  if (mode.view === 'edit-quiz') {
    return (
      <QuizEditorPanel
        initialItem={mode.item}
        lessons={library.lessons}
        initialLinkedLessonIds={
          mode.item
            ? findLessonsUsingMaterial(library, 'quiz', mode.item.id).map((l) => l.id)
            : []
        }
        onSave={handleSaveQuiz}
        onCancel={() => setMode({ view: 'browse' })}
      />
    );
  }
  if (mode.view === 'edit-worksheet') {
    return (
      <WorksheetEditorPanel
        initialItem={mode.item}
        lessons={library.lessons}
        exercises={library.exercises}
        onSave={handleSaveWorksheet}
        onCancel={() => setMode({ view: 'browse' })}
      />
    );
  }
  if (mode.view === 'preview') {
    return (
      <MaterialPreviewPrintView
        entry={mode.entry}
        library={library}
        initialAudience={mode.audience}
        onEdit={() => openEditorFor(mode.entry)}
        onBack={() => setMode({ view: 'browse' })}
      />
    );
  }

  // Główny ekran panelu nauczyciela „Biblioteka materiałów”
  return (
    <div className="space-y-6">
      {/* Przyciski głównych działań */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setMode({ view: 'edit-lesson' })}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] cursor-pointer min-h-[42px]"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Dodaj konspekt</span>
        </button>
        <button
          type="button"
          onClick={() => setMode({ view: 'edit-exercise' })}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[var(--color-accent)] bg-[var(--color-surface)] text-[var(--color-accent)] text-sm font-semibold hover:bg-[var(--color-accent-soft)] cursor-pointer min-h-[42px]"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Dodaj ćwiczenie</span>
        </button>
        <button
          type="button"
          onClick={() => setMode({ view: 'edit-quiz' })}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[var(--color-accent)] bg-[var(--color-surface)] text-[var(--color-accent)] text-sm font-semibold hover:bg-[var(--color-accent-soft)] cursor-pointer min-h-[42px]"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Dodaj quiz</span>
        </button>
        <button
          type="button"
          onClick={() => setMode({ view: 'edit-worksheet' })}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[var(--color-accent)] bg-[var(--color-surface)] text-[var(--color-accent)] text-sm font-semibold hover:bg-[var(--color-accent-soft)] cursor-pointer min-h-[42px]"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Utwórz kartę pracy</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setFilters(EMPTY_FILTERS);
            setFeedback('Wyświetlono wszystkie materiały w bibliotece.');
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm font-medium cursor-pointer min-h-[42px]"
        >
          <FolderOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Przeglądaj materiały</span>
        </button>
        <button
          type="button"
          onClick={handleExportBackup}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm font-medium cursor-pointer min-h-[42px]"
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Pobierz kopię biblioteki</span>
        </button>
        <label className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm font-medium cursor-pointer min-h-[42px]">
          <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Wczytaj kopię biblioteki</span>
          <input
            type="file"
            accept=".json,application/json"
            onChange={handleBackupFileSelected}
            className="sr-only"
          />
        </label>
      </div>

      {/* Przypomnienie merytoryczne */}
      <div className="rounded-lg border border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] px-4 py-3 text-xs leading-relaxed text-[var(--color-amber-ink)]">
        <p className="font-semibold">{PRE_LESSON_CHECK_REMINDER}</p>
        <p className="mt-1">
          Dane biblioteki zapisywane są lokalnie na tym urządzeniu (baza IndexedDB w przeglądarce z awaryjnym zapisem w localStorage). Zapis może nie być dostępny na innym urządzeniu i może zostać utracony po usunięciu danych przeglądarki — regularnie korzystaj z przycisku „Pobierz kopię biblioteki”.
        </p>
      </div>

      {feedback && (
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

      {importError && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--color-rose-border)] bg-[var(--color-rose-bg)] px-4 py-3 text-sm text-[var(--color-rose-ink)] flex items-center justify-between gap-4"
        >
          <span>{importError}</span>
          <button
            type="button"
            onClick={() => setImportError(null)}
            className="text-xs font-semibold underline cursor-pointer shrink-0"
          >
            Zamknij
          </button>
        </div>
      )}

      {/* Panel decyzji przed importem kopii JSON */}
      {pendingImport && (
        <div
          role="dialog"
          aria-label="Import kopii biblioteki"
          className="rounded-xl border-2 border-[var(--color-accent)] bg-[var(--color-surface)] p-6 space-y-4"
        >
          <div className="space-y-1">
            <h2 className="font-serif text-xl font-semibold text-[var(--color-ink)]">
              Wczytano kopię biblioteki
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Zawartość pliku: {pendingImport.lessons.length} konspektów,{' '}
              {pendingImport.exercises.length} ćwiczeń,{' '}
              {pendingImport.quizzes.length} quizów,{' '}
              {pendingImport.worksheets.length} kart pracy.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-start gap-2.5 rounded-lg border border-[var(--color-border-hairline)] p-3.5 text-sm cursor-pointer">
              <input
                type="radio"
                name="import-mode"
                checked={importMode === 'append'}
                onChange={() => {
                  setImportMode('append');
                  setConfirmReplace(false);
                }}
                className="mt-1 accent-[var(--color-accent)]"
              />
              <span>
                <strong>1. Dodaj materiały do istniejącej biblioteki</strong>
                <span className="block text-xs text-[var(--color-ink-muted)]">
                  Obecne materiały zostaną zachowane.
                </span>
              </span>
            </label>
            <label className="flex items-start gap-2.5 rounded-lg border border-[var(--color-rose-border)] bg-[var(--color-rose-bg)] p-3.5 text-sm cursor-pointer">
              <input
                type="radio"
                name="import-mode"
                checked={importMode === 'replace'}
                onChange={() => {
                  setImportMode('replace');
                  setConfirmReplace(false);
                }}
                className="mt-1 accent-[var(--color-rose-ink)]"
              />
              <span className="text-[var(--color-rose-ink)]">
                <strong>2. Zastąp istniejącą bibliotekę</strong>
                <span className="block text-xs">
                  Wszystkie obecne materiały w bibliotece zostaną usunięte i zastąpione plikiem.
                </span>
              </span>
            </label>
          </div>

          {importMode === 'append' && duplicateConflicts.length > 0 && (
            <div className="rounded-lg border border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] p-4 space-y-3">
              <p className="text-xs font-semibold text-[var(--color-amber-ink)]">
                Wykryto możliwe duplikaty ({duplicateConflicts.length}). Wybierz, co zrobić z każdym z nich:
              </p>
              <div className="space-y-2">
                {duplicateConflicts.map((conflict) => (
                  <div
                    key={conflict.key}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[var(--color-surface)] rounded-lg border border-[var(--color-border-hairline)] px-3 py-2 text-xs"
                  >
                    <span>
                      <strong>{LIBRARY_KIND_LABELS[conflict.kind]}:</strong> {conflict.title}
                    </span>
                    <select
                      aria-label={`Decyzja dla duplikatu ${conflict.title}`}
                      value={duplicateActions[conflict.key] ?? 'keep_both'}
                      onChange={(e) =>
                        setDuplicateActions((prev) => ({
                          ...prev,
                          [conflict.key]: e.target.value as DuplicateAction,
                        }))
                      }
                      className="min-h-[34px] px-2.5 py-1 rounded border border-[var(--color-border-hairline)] text-xs"
                    >
                      <option value="keep_both">Zachowaj oba materiały</option>
                      <option value="skip">Pomiń importowany</option>
                      <option value="replace">Zastąp istniejący</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {importMode === 'replace' && confirmReplace && (
            <div className="flex items-start gap-2 rounded-lg border border-[var(--color-rose-border)] bg-[var(--color-rose-bg)] p-3 text-xs text-[var(--color-rose-ink)]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Ostrzeżenie: to nadpisze całą obecną bibliotekę. Kliknij „Potwierdzam zastąpienie”, aby kontynuować.
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                setPendingImport(null);
                setConfirmReplace(false);
              }}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm font-medium cursor-pointer"
            >
              Anuluj import
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              className={`min-h-[40px] px-5 py-2 rounded-lg text-white text-sm font-semibold cursor-pointer ${
                importMode === 'replace'
                  ? 'bg-[var(--color-rose-ink)]'
                  : 'bg-[var(--color-accent)]'
              }`}
            >
              {importMode === 'replace'
                ? confirmReplace
                  ? 'Potwierdzam zastąpienie'
                  : 'Zastąp bibliotekę'
                : 'Zatwierdź import'}
            </button>
          </div>
        </div>
      )}

      {/* Filtry i wyszukiwanie */}
      <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search
              className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="hub-search" className="sr-only">
              Szukaj po tytule, temacie i słowach kluczowych
            </label>
            <input
              id="hub-search"
              type="search"
              value={filters.query}
              onChange={(e) => setFilters({ ...filters, query: e.target.value })}
              placeholder="Szukaj po tytule, temacie, słowach kluczowych…"
              className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>

          <select
            aria-label="Filtruj według rodzaju materiału"
            value={filters.kind}
            onChange={(e) =>
              setFilters({ ...filters, kind: e.target.value as LibraryFilters['kind'] })
            }
            className="md:col-span-3 min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
          >
            <option value="ALL">Wszystkie rodzaje</option>
            {(Object.keys(LIBRARY_KIND_LABELS) as LibraryMaterialKind[]).map((k) => (
              <option key={k} value={k}>
                {LIBRARY_KIND_LABELS[k]}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtruj według klasy"
            value={filters.grade}
            onChange={(e) =>
              setFilters({ ...filters, grade: e.target.value as LibraryFilters['grade'] })
            }
            className="md:col-span-2 min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
          >
            <option value="ALL">Wszystkie klasy</option>
            {GRADE_LEVELS.map((g) => (
              <option key={g} value={g}>
                Klasa {g}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtruj według statusu"
            value={filters.status}
            onChange={(e) =>
              setFilters({ ...filters, status: e.target.value as LibraryFilters['status'] })
            }
            className="md:col-span-2 min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
          >
            <option value="ALL">Wszystkie statusy</option>
            {(Object.keys(LIBRARY_STATUS_LABELS) as LibraryMaterialStatus[]).map((s) => (
              <option key={s} value={s}>
                {LIBRARY_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            aria-label="Filtruj po temacie"
            value={filters.topic}
            onChange={(e) => setFilters({ ...filters, topic: e.target.value })}
            placeholder="Filtr tematu…"
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] text-xs"
          />
          <input
            type="text"
            aria-label="Filtruj po słowie kluczowym"
            value={filters.keyword}
            onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
            placeholder="Filtr słowa kluczowego…"
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] text-xs"
          />
          <input
            type="text"
            aria-label="Filtruj po okresie liturgicznym"
            value={filters.liturgicalSeason}
            onChange={(e) =>
              setFilters({ ...filters, liturgicalSeason: e.target.value })
            }
            placeholder="Filtr okresu liturgicznego…"
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] text-xs"
          />
        </div>
      </section>

      {/* Lista materiałów */}
      {filteredItems.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-10 text-center space-y-2">
          <FolderOpen className="w-8 h-8 mx-auto text-[var(--color-ink-muted)] opacity-60" aria-hidden="true" />
          <p className="font-serif text-lg text-[var(--color-ink)]">
            Brak materiałów pasujących do wyszukiwania
          </p>
          <p className="text-sm text-[var(--color-ink-muted)]">
            Wyczyść filtry albo dodaj nowy konspekt, ćwiczenie, quiz lub kartę pracy.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[var(--color-border-hairline)] rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)]">
          {filteredItems.map((entry) => {
            const { kind, item } = entry;
            const usages =
              kind === 'konspekt'
                ? []
                : findLessonsUsingMaterial(library, kind, item.id);
            const wsUsages =
              kind === 'cwiczenie'
                ? findWorksheetsUsingExercise(library, item.id)
                : [];

            return (
              <article
                key={`${kind}-${item.id}`}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-[65ch]">
                  <p className="text-xs font-medium text-[var(--color-ink-muted)]">
                    <span className="font-semibold text-[var(--color-accent)]">
                      {LIBRARY_KIND_LABELS[kind]}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>Klasa {item.grades.join(', ')}</span>
                    {item.liturgicalSeason && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>{item.liturgicalSeason}</span>
                      </>
                    )}
                    <span aria-hidden="true"> · </span>
                    <span
                      className={`font-semibold ${
                        item.status === 'sprawdzony_przez_katechete'
                          ? 'text-[var(--color-sage-ink)]'
                          : item.status === 'do_poprawy'
                            ? 'text-[var(--color-rose-ink)]'
                            : 'text-[var(--color-amber-ink)]'
                      }`}
                    >
                      {LIBRARY_STATUS_LABELS[item.status]}
                    </span>
                  </p>
                  <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    {item.topic && <span>Temat: {item.topic}</span>}
                    {item.keywords.length > 0 && (
                      <span> · Słowa kluczowe: {item.keywords.join(', ')}</span>
                    )}
                  </p>
                  {(usages.length > 0 || wsUsages.length > 0) && (
                    <p className="text-xs text-[var(--color-accent)]">
                      Używane w:{' '}
                      {[
                        usages.length > 0 ? `${usages.length} konsp.` : '',
                        wsUsages.length > 0 ? `${wsUsages.length} kartach pracy` : '',
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setMode({
                        view: 'preview',
                        entry,
                        audience: kind === 'konspekt' ? 'katecheta' : 'uczen',
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[var(--color-accent)] text-white text-xs font-semibold hover:bg-[var(--color-accent-hover)] cursor-pointer min-h-[38px]"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Otwórz</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditorFor(entry)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs font-medium cursor-pointer min-h-[38px]"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edytuj</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(entry)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs font-medium cursor-pointer min-h-[38px]"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Kopiuj</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setMode({
                        view: 'preview',
                        entry,
                        audience: kind === 'konspekt' ? 'katecheta' : 'uczen',
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs font-medium cursor-pointer min-h-[38px]"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Drukuj</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(entry)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-[var(--color-rose-ink)] text-xs font-medium hover:bg-[var(--color-rose-bg)] cursor-pointer min-h-[38px]"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Usuń</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Potwierdzenie usunięcia (z informacją o powiązaniach) */}
      {confirmDelete && (() => {
        const usages =
          confirmDelete.kind === 'konspekt'
            ? []
            : findLessonsUsingMaterial(library, confirmDelete.kind, confirmDelete.item.id);
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Potwierdzenie usunięcia materiału"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
            onClick={() => setConfirmDelete(null)}
          >
            <div
              className="w-full max-w-md rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="font-serif text-xl font-semibold text-[var(--color-ink)]">
                Usunąć materiał?
              </h2>
              <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">
                Czy na pewno chcesz usunąć{' '}
                <strong className="text-[var(--color-ink)]">
                  „{confirmDelete.item.title}”
                </strong>
                ?
              </p>
              {usages.length > 0 && (
                <div className="rounded-lg border border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] p-3 text-xs text-[var(--color-amber-ink)]">
                  <strong>Uwaga:</strong> ten materiał jest używany w{' '}
                  {usages.length} konspektach: {usages.map((u) => `„${u.title}”`).join(', ')}. Usunięcie odepnie go od tych konspektów.
                </div>
              )}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(null)}
                  className="min-h-[40px] px-4 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm font-medium cursor-pointer"
                >
                  Anuluj
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteConfirmed(confirmDelete)}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-[var(--color-rose-ink)] text-white text-sm font-semibold cursor-pointer"
                >
                  Usuń materiał
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
