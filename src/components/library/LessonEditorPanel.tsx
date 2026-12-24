import { FormEvent, useState } from 'react';
import { ArrowLeft, Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { PRIVACY_AI_WARNING_TEXT } from '../../types/lesson';
import {
  LIBRARY_LESSON_KIND_LABELS,
  LibraryLessonItem,
  LibraryLessonKind,
  LibraryLessonPart,
  TeacherLibraryData,
} from '../../types/library';
import {
  applyLibraryStatusOnEdit,
  compareLessonDuration,
} from '../../utils/libraryUtils';
import {
  PII_DETECTOR_DISCLAIMER,
  scanTextForPotentialPii,
} from '../../utils/privacyCheck';
import {
  GradeMultiSelect,
  KeywordsAndSeasonFields,
  StatusSelector,
  parseCommaKeywords,
  parseLines,
} from './sharedFormParts';

interface LessonEditorPanelProps {
  initialItem?: LibraryLessonItem;
  library: TeacherLibraryData;
  aiAvailable: boolean | null;
  onGenerateAiDraft?: (topic: string, grade: LibraryLessonItem['grades'][number], durationMinutes: number) => Promise<Partial<LibraryLessonItem> | null>;
  onSave: (item: LibraryLessonItem) => void;
  onCancel: () => void;
}

function createEmptyLesson(): LibraryLessonItem {
  return {
    id: `lib-les-${Date.now()}`,
    title: '',
    topic: '',
    grades: ['IV'],
    schoolYear: '',
    durationMinutes: 45,
    lessonKind: 'nowa_tresc',
    workForm: 'Cała klasa',
    curriculumInfo: '',
    programName: '',
    textbookName: '',
    mainGoal: '',
    specificGoals: [],
    teacherRequirements: '',
    sourcesText: '',
    biblicalParaphrase: '',
    resources: [],
    methods: '',
    parts: [
      {
        id: `part-${Date.now()}-1`,
        title: 'Wprowadzenie',
        durationMinutes: 10,
        description: '',
        note: '',
      },
      {
        id: `part-${Date.now()}-2`,
        title: 'Część główna',
        durationMinutes: 25,
        description: '',
        note: '',
      },
      {
        id: `part-${Date.now()}-3`,
        title: 'Podsumowanie',
        durationMinutes: 10,
        description: '',
        note: '',
      },
    ],
    summaryQuestions: [],
    teacherNotes: '',
    keywords: [],
    liturgicalSeason: '',
    status: 'wersja_robocza',
    needsRecheck: false,
    linkedExerciseIds: [],
    linkedQuizIds: [],
    linkedWorksheetIds: [],
    updatedAt: new Date().toISOString(),
  };
}

export function LessonEditorPanel({
  initialItem,
  library,
  aiAvailable,
  onGenerateAiDraft,
  onSave,
  onCancel,
}: LessonEditorPanelProps) {
  const [draft, setDraft] = useState<LibraryLessonItem>(() =>
    initialItem ? { ...initialItem, parts: initialItem.parts.map((p) => ({ ...p })) } : createEmptyLesson()
  );
  const [specificGoalsText, setSpecificGoalsText] = useState(
    (initialItem?.specificGoals ?? []).join('\n')
  );
  const [resourcesText, setResourcesText] = useState(
    (initialItem?.resources ?? []).join('\n')
  );
  const [summaryQuestionsText, setSummaryQuestionsText] = useState(
    (initialItem?.summaryQuestions ?? []).join('\n')
  );
  const [keywordsText, setKeywordsText] = useState(
    (initialItem?.keywords ?? []).join(', ')
  );
  const [confirmedChecked, setConfirmedChecked] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);

  const durationCheck = compareLessonDuration(draft.durationMinutes, draft.parts);

  const updatePart = (idx: number, patch: Partial<LibraryLessonPart>) => {
    setDraft((prev) => ({
      ...prev,
      parts: prev.parts.map((p, i) => (i === idx ? { ...p, ...patch } : p)),
    }));
  };

  const addPart = () => {
    setDraft((prev) => ({
      ...prev,
      parts: [
        ...prev.parts,
        {
          id: `part-${Date.now()}`,
          title: `Część ${prev.parts.length + 1}`,
          durationMinutes: 5,
          description: '',
          note: '',
        },
      ],
    }));
  };

  const removePart = (idx: number) => {
    if (draft.parts.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      parts: prev.parts.filter((_, i) => i !== idx),
    }));
  };

  const toggleLinked = (
    field: 'linkedExerciseIds' | 'linkedQuizIds' | 'linkedWorksheetIds',
    id: string
  ) => {
    setDraft((prev) => {
      const exists = prev[field].includes(id);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((x) => x !== id) : [...prev[field], id],
      };
    });
  };

  const handleAiDraftClick = async () => {
    if (!onGenerateAiDraft || aiAvailable !== true) {
      setAiMessage(
        'Funkcja AI nie jest obecnie skonfigurowana. Uzupełnij konspekt ręcznie — wszystkie pola działają bez AI.'
      );
      return;
    }
    const seedTopic = draft.topic.trim() || draft.title.trim();
    if (seedTopic.length < 3) {
      setAiMessage('Wpisz najpierw tytuł lub temat lekcji (min. 3 znaki).');
      return;
    }
    const piiScan = scanTextForPotentialPii([
      { label: 'Tytuł / temat lekcji', value: seedTopic },
    ]);
    if (piiScan.hasBlockingFindings) {
      setAiMessage(
        'Wysyłka zablokowana: w tytule lub temacie wykryto potencjalny identyfikator (np. PESEL, e-mail lub numer telefonu). Usuń go i spróbuj ponownie.'
      );
      return;
    }
    setAiBusy(true);
    setAiMessage(null);
    try {
      const partial = await onGenerateAiDraft(
        seedTopic,
        draft.grades[0] ?? 'IV',
        draft.durationMinutes
      );
      if (!partial) {
        setAiMessage('Nie udało się pobrać szkicu AI. Możesz kontynuować ręczną edycję.');
        return;
      }
      setDraft((prev) => ({
        ...prev,
        ...partial,
        id: prev.id,
        status: 'wersja_robocza',
        needsRecheck: false,
      }));
      if (partial.specificGoals) setSpecificGoalsText(partial.specificGoals.join('\n'));
      if (partial.resources) setResourcesText(partial.resources.join('\n'));
      if (partial.summaryQuestions) setSummaryQuestionsText(partial.summaryQuestions.join('\n'));
      setConfirmedChecked(false);
      setAiMessage('Wstawiono szkic AI jako „Wersja robocza”. Sprawdź wszystkie treści przed lekcją.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!draft.title.trim()) {
      setFormError('Wpisz tytuł konspektu.');
      return;
    }
    if (
      draft.status === 'sprawdzony_przez_katechete' &&
      initialItem?.status !== 'sprawdzony_przez_katechete' &&
      !confirmedChecked
    ) {
      setFormError(
        'Zaznacz potwierdzenie pod wyborem statusu, aby oznaczyć materiał jako „Sprawdzony przez katechetę”.'
      );
      return;
    }

    const prepared: LibraryLessonItem = {
      ...draft,
      title: draft.title.trim(),
      topic: draft.topic.trim() || draft.title.trim(),
      specificGoals: parseLines(specificGoalsText),
      resources: parseLines(resourcesText),
      summaryQuestions: parseLines(summaryQuestionsText),
      keywords: parseCommaKeywords(keywordsText),
      updatedAt: new Date().toISOString(),
    };

    const finalItem = initialItem
      ? applyLibraryStatusOnEdit(initialItem, prepared)
      : { ...prepared, status: prepared.status || 'wersja_robocza' };

    onSave(finalItem);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border-hairline)] pb-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-accent)] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Wróć do biblioteki</span>
          </button>
          <h2 className="font-serif text-2xl font-semibold text-[var(--color-ink)]">
            {initialItem ? 'Edytuj konspekt lekcji' : 'Dodaj nowy konspekt lekcji'}
          </h2>
        </div>

        <button
          type="submit"
          className="min-h-[42px] px-5 py-2 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] cursor-pointer"
        >
          Zapisz konspekt
        </button>
      </div>

      {formError && (
        <div role="alert" className="rounded-lg border border-[var(--color-rose-border)] bg-[var(--color-rose-bg)] px-4 py-3 text-sm text-[var(--color-rose-ink)]">
          {formError}
        </div>
      )}

      {/* Opcjonalna pomoc AI */}
      <div className="rounded-xl border border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 text-xs leading-relaxed text-[var(--color-amber-ink)]">
          <p className="font-semibold">{PRIVACY_AI_WARNING_TEXT}</p>
          <p>{PII_DETECTOR_DISCLAIMER}</p>
          <p>
            {aiAvailable === true
              ? 'Opcjonalnie możesz wstawić roboczy szkic AI (zawsze zapisany jako „Wersja robocza”).'
              : 'Usługa AI nie jest obecnie skonfigurowana — wypełnij formularz ręcznie.'}
          </p>
          {aiMessage && <p className="font-semibold">{aiMessage}</p>}
        </div>
        <button
          type="button"
          onClick={() => void handleAiDraftClick()}
          disabled={aiBusy || aiAvailable !== true}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--color-amber-ink)] bg-[var(--color-surface)] text-xs font-semibold text-[var(--color-amber-ink)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer min-h-[40px] whitespace-nowrap shrink-0"
        >
          {aiBusy ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{aiBusy ? 'Tworzę szkic…' : 'Propozycja szkicu (AI)'}</span>
        </button>
      </div>

      {/* Dane podstawowe */}
      <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-5">
        <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
          Informacje podstawowe
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="les-title" className="block text-xs font-semibold text-[var(--color-ink)]">
              Tytuł konspektu *
            </label>
            <input
              id="les-title"
              type="text"
              required
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              placeholder="np. Miłosierny Samarytanin – kto jest moim bliźnim?"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="les-topic" className="block text-xs font-semibold text-[var(--color-ink)]">
              Temat lekcji
            </label>
            <input
              id="les-topic"
              type="text"
              value={draft.topic}
              onChange={(e) => setDraft({ ...draft, topic: e.target.value })}
              placeholder="Jeśli pusty, użyty zostanie tytuł"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
        </div>

        <GradeMultiSelect
          selected={draft.grades}
          onChange={(grades) => setDraft({ ...draft, grades })}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="les-year" className="block text-xs font-semibold text-[var(--color-ink)]">
              Rok szkolny (opcjonalnie)
            </label>
            <input
              id="les-year"
              type="text"
              value={draft.schoolYear}
              onChange={(e) => setDraft({ ...draft, schoolYear: e.target.value })}
              placeholder="np. 2026/2027"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="les-duration" className="block text-xs font-semibold text-[var(--color-ink)]">
              Planowany czas lekcji (min)
            </label>
            <input
              id="les-duration"
              type="number"
              min={5}
              max={180}
              value={draft.durationMinutes}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  durationMinutes: Math.max(5, Math.min(180, Number(e.target.value) || 45)),
                })
              }
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm tabular-nums"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="les-kind" className="block text-xs font-semibold text-[var(--color-ink)]">
              Rodzaj zajęć
            </label>
            <select
              id="les-kind"
              value={draft.lessonKind}
              onChange={(e) =>
                setDraft({ ...draft, lessonKind: e.target.value as LibraryLessonKind })
              }
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
            >
              {(Object.keys(LIBRARY_LESSON_KIND_LABELS) as LibraryLessonKind[]).map((k) => (
                <option key={k} value={k}>
                  {LIBRARY_LESSON_KIND_LABELS[k]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="les-workform" className="block text-xs font-semibold text-[var(--color-ink)]">
              Forma pracy
            </label>
            <input
              id="les-workform"
              type="text"
              value={draft.workForm}
              onChange={(e) => setDraft({ ...draft, workForm: e.target.value })}
              placeholder="np. cała klasa, grupy, indywidualna"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="les-curriculum" className="block text-xs font-semibold text-[var(--color-ink)]">
              Wybrana podstawa programowa (info)
            </label>
            <input
              id="les-curriculum"
              type="text"
              value={draft.curriculumInfo}
              onChange={(e) => setDraft({ ...draft, curriculumInfo: e.target.value })}
              placeholder="np. do sprawdzenia (2018 / 2025)"
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="les-program" className="block text-xs font-semibold text-[var(--color-ink)]">
              Nazwa programu (opcjonalnie)
            </label>
            <input
              id="les-program"
              type="text"
              value={draft.programName}
              onChange={(e) => setDraft({ ...draft, programName: e.target.value })}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="les-textbook" className="block text-xs font-semibold text-[var(--color-ink)]">
              Podręcznik (opcjonalnie)
            </label>
            <input
              id="les-textbook"
              type="text"
              value={draft.textbookName}
              onChange={(e) => setDraft({ ...draft, textbookName: e.target.value })}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
        </div>

        <KeywordsAndSeasonFields
          idPrefix="les"
          keywordsText={keywordsText}
          onKeywordsTextChange={setKeywordsText}
          liturgicalSeason={draft.liturgicalSeason}
          onLiturgicalSeasonChange={(val) => setDraft({ ...draft, liturgicalSeason: val })}
        />
      </section>

      {/* Cele, źródła, pomoce i metody */}
      <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-4">
        <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
          Cele, wymagania, źródła i metody
        </h3>

        <div className="space-y-1.5">
          <label htmlFor="les-main-goal" className="block text-xs font-semibold text-[var(--color-ink)]">
            Cel główny
          </label>
          <textarea
            id="les-main-goal"
            rows={2}
            value={draft.mainGoal}
            onChange={(e) => setDraft({ ...draft, mainGoal: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="les-spec-goals" className="block text-xs font-semibold text-[var(--color-ink)]">
              Cele szczegółowe (po jednym w linii)
            </label>
            <textarea
              id="les-spec-goals"
              rows={3}
              value={specificGoalsText}
              onChange={(e) => setSpecificGoalsText(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="les-req" className="block text-xs font-semibold text-[var(--color-ink)]">
              Wymagania wpisane przez katechetę
            </label>
            <textarea
              id="les-req"
              rows={3}
              value={draft.teacherRequirements}
              onChange={(e) => setDraft({ ...draft, teacherRequirements: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="les-sources" className="block text-xs font-semibold text-[var(--color-ink)]">
              Źródła biblijne i doktrynalne
            </label>
            <textarea
              id="les-sources"
              rows={2}
              value={draft.sourcesText}
              onChange={(e) => setDraft({ ...draft, sourcesText: e.target.value })}
              placeholder="np. Łk 10,25–37 (parafraza) — bez wymyślonych numerów punktów"
              className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="les-paraphrase" className="block text-xs font-semibold text-[var(--color-ink)]">
              Parafraza lub tekst historii biblijnej
            </label>
            <textarea
              id="les-paraphrase"
              rows={2}
              value={draft.biblicalParaphrase}
              onChange={(e) => setDraft({ ...draft, biblicalParaphrase: e.target.value })}
              placeholder="Oznaczaj parafrazę własnymi słowami; dosłowny cytat wklejaj tylko z posiadanego wydania."
              className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="les-resources" className="block text-xs font-semibold text-[var(--color-ink)]">
              Potrzebne pomoce (po jednej w linii)
            </label>
            <textarea
              id="les-resources"
              rows={3}
              value={resourcesText}
              onChange={(e) => setResourcesText(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="les-methods" className="block text-xs font-semibold text-[var(--color-ink)]">
              Metody pracy
            </label>
            <textarea
              id="les-methods"
              rows={3}
              value={draft.methods}
              onChange={(e) => setDraft({ ...draft, methods: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
        </div>
      </section>

      {/* Przebieg lekcji z sumowaniem czasu */}
      <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
              Przebieg lekcji
            </h3>
            <p
              className={`text-xs font-medium tabular-nums ${
                durationCheck.state === 'match'
                  ? 'text-[var(--color-sage-ink)]'
                  : 'text-[var(--color-amber-ink)]'
              }`}
            >
              Suma czasu części: {durationCheck.sum} min / planowany czas: {durationCheck.planned} min
              {durationCheck.state === 'match' && ' (zgodny)'}
              {durationCheck.state === 'over' && ` (za dużo o ${durationCheck.diff} min)`}
              {durationCheck.state === 'under' && ` (zostało ${Math.abs(durationCheck.diff)} min)`}
            </p>
          </div>

          <button
            type="button"
            onClick={addPart}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs font-semibold hover:bg-[var(--color-surface-subtle)] cursor-pointer min-h-[38px]"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Dodaj część</span>
          </button>
        </div>

        <div className="space-y-3">
          {draft.parts.map((part, idx) => (
            <div
              key={part.id}
              className="rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] p-4 space-y-3"
            >
              <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
                <input
                  type="text"
                  value={part.title}
                  onChange={(e) => updatePart(idx, { title: e.target.value })}
                  aria-label={`Tytuł części ${idx + 1}`}
                  placeholder="Nazwa części lekcji"
                  className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm font-medium"
                />
                <div className="flex items-center gap-2 shrink-0">
                  <label className="text-xs text-[var(--color-ink-muted)]" htmlFor={`part-min-${part.id}`}>
                    Czas (min):
                  </label>
                  <input
                    id={`part-min-${part.id}`}
                    type="number"
                    min={0}
                    max={180}
                    value={part.durationMinutes}
                    onChange={(e) =>
                      updatePart(idx, {
                        durationMinutes: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-20 min-h-[40px] px-2.5 py-1.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => removePart(idx)}
                    disabled={draft.parts.length <= 1}
                    aria-label={`Usuń część ${idx + 1}`}
                    className="p-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:text-[var(--color-rose-ink)] disabled:opacity-40 cursor-pointer min-h-[40px]"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <textarea
                rows={2}
                value={part.description}
                onChange={(e) => updatePart(idx, { description: e.target.value })}
                placeholder="Opis działań katechety i uczniów"
                className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
              />
              <input
                type="text"
                value={part.note}
                onChange={(e) => updatePart(idx, { note: e.target.value })}
                placeholder="Notatka dla katechety (opcjonalnie)"
                className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Pytania podsumowujące i notatki */}
      <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="les-summary-q" className="block text-xs font-semibold text-[var(--color-ink)]">
            Pytania podsumowujące (po jednym w linii)
          </label>
          <textarea
            id="les-summary-q"
            rows={4}
            value={summaryQuestionsText}
            onChange={(e) => setSummaryQuestionsText(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="les-notes" className="block text-xs font-semibold text-[var(--color-ink)]">
            Notatki katechety (bez danych osobowych uczniów)
          </label>
          <textarea
            id="les-notes"
            rows={4}
            value={draft.teacherNotes}
            onChange={(e) => setDraft({ ...draft, teacherNotes: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
          />
        </div>
      </section>

      {/* Przypisywanie istniejących materiałów */}
      <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-5">
        <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
          Przypisz materiały z biblioteki
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--color-ink)]">
              Ćwiczenia ({draft.linkedExerciseIds.length})
            </p>
            {library.exercises.length === 0 ? (
              <p className="text-xs text-[var(--color-ink-muted)]">Brak ćwiczeń w bibliotece.</p>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {library.exercises.map((ex) => (
                  <label key={ex.id} className="flex items-start gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.linkedExerciseIds.includes(ex.id)}
                      onChange={() => toggleLinked('linkedExerciseIds', ex.id)}
                      className="mt-0.5 h-4 w-4 accent-[var(--color-accent)] shrink-0"
                    />
                    <span>{ex.title}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--color-ink)]">
              Quizy ({draft.linkedQuizIds.length})
            </p>
            {library.quizzes.length === 0 ? (
              <p className="text-xs text-[var(--color-ink-muted)]">Brak quizów w bibliotece.</p>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {library.quizzes.map((q) => (
                  <label key={q.id} className="flex items-start gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.linkedQuizIds.includes(q.id)}
                      onChange={() => toggleLinked('linkedQuizIds', q.id)}
                      className="mt-0.5 h-4 w-4 accent-[var(--color-accent)] shrink-0"
                    />
                    <span>{q.title}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--color-ink)]">
              Karty pracy ({draft.linkedWorksheetIds.length})
            </p>
            {library.worksheets.length === 0 ? (
              <p className="text-xs text-[var(--color-ink-muted)]">Brak kart pracy w bibliotece.</p>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {library.worksheets.map((ws) => (
                  <label key={ws.id} className="flex items-start gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.linkedWorksheetIds.includes(ws.id)}
                      onChange={() => toggleLinked('linkedWorksheetIds', ws.id)}
                      className="mt-0.5 h-4 w-4 accent-[var(--color-accent)] shrink-0"
                    />
                    <span>{ws.title}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <StatusSelector
        status={draft.status}
        initialStatus={initialItem?.status}
        needsRecheck={draft.needsRecheck}
        confirmedChecked={confirmedChecked}
        onConfirmChange={setConfirmedChecked}
        onStatusChange={(status) => {
          setDraft({ ...draft, status });
          if (status !== 'sprawdzony_przez_katechete') setConfirmedChecked(false);
        }}
      />

      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[42px] px-4 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm font-medium cursor-pointer"
        >
          Anuluj
        </button>
        <button
          type="submit"
          className="min-h-[42px] px-6 py-2 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] cursor-pointer"
        >
          Zapisz konspekt
        </button>
      </div>
    </form>
  );
}
