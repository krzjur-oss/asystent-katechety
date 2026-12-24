import { FormEvent, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Trash2 } from 'lucide-react';
import {
  LibraryExerciseItem,
  LibraryLessonItem,
  LibraryWorksheetItem,
  LibraryWorksheetTask,
} from '../../types/library';
import { applyLibraryStatusOnEdit } from '../../utils/libraryUtils';
import {
  GradeMultiSelect,
  KeywordsAndSeasonFields,
  StatusSelector,
  parseCommaKeywords,
} from './sharedFormParts';

interface WorksheetEditorPanelProps {
  initialItem?: LibraryWorksheetItem;
  lessons: LibraryLessonItem[];
  exercises: LibraryExerciseItem[];
  onSave: (item: LibraryWorksheetItem) => void;
  onCancel: () => void;
}

function createEmptyTask(index: number): LibraryWorksheetTask {
  return {
    id: `lib-wt-${Date.now()}-${index}`,
    title: `Zadanie ${index}`,
    instruction: '',
    content: '',
    answerLines: 3,
    includeDateLine: false,
    teacherAnswer: '',
  };
}

function createEmptyWorksheet(): LibraryWorksheetItem {
  return {
    id: `lib-ws-${Date.now()}`,
    title: '',
    topic: '',
    grades: ['IV'],
    introduction: '',
    includeDateField: true,
    tasks: [createEmptyTask(1)],
    teacherNotesAndAnswers: '',
    keywords: [],
    liturgicalSeason: '',
    status: 'wersja_robocza',
    needsRecheck: false,
    linkedLessonIds: [],
    updatedAt: new Date().toISOString(),
  };
}

function exerciseToTaskContent(ex: LibraryExerciseItem): string {
  if (ex.exerciseType === 'uporzadkowanie' && ex.orderingItems.length > 0) {
    return [
      ex.content,
      ...ex.orderingItems.map((line) => `( ) ${line}`),
    ]
      .filter(Boolean)
      .join('\n');
  }
  if (ex.exerciseType === 'jednokrotny_wybor' && ex.options.length > 0) {
    return [
      ex.content,
      ...ex.options.map((o) => `☐ ${o}`),
    ]
      .filter(Boolean)
      .join('\n');
  }
  if (ex.exerciseType === 'prawda_falsz') {
    return `${ex.content}\n☐ Prawda   ☐ Fałsz`.trim();
  }
  if (ex.exerciseType === 'dopasowanie' && ex.matchingPairs.length > 0) {
    return [
      ex.content,
      'Pojęcia: ' + ex.matchingPairs.map((m) => m.term).join(' | '),
      'Wyjaśnienia: ' + [...ex.matchingPairs].reverse().map((m) => m.definition).join(' | '),
    ]
      .filter(Boolean)
      .join('\n');
  }
  return ex.content;
}

export function WorksheetEditorPanel({
  initialItem,
  lessons,
  exercises,
  onSave,
  onCancel,
}: WorksheetEditorPanelProps) {
  const [draft, setDraft] = useState<LibraryWorksheetItem>(() =>
    initialItem
      ? { ...initialItem, tasks: initialItem.tasks.map((t) => ({ ...t })) }
      : createEmptyWorksheet()
  );
  const [selectedExerciseId, setSelectedExerciseId] = useState('');
  const [keywordsText, setKeywordsText] = useState(
    (initialItem?.keywords ?? []).join(', ')
  );
  const [confirmedChecked, setConfirmedChecked] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const updateTask = (idx: number, patch: Partial<LibraryWorksheetTask>) => {
    setDraft((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t, i) => (i === idx ? { ...t, ...patch } : t)),
    }));
  };

  const moveTask = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= draft.tasks.length) return;
    setDraft((prev) => {
      const next = [...prev.tasks];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return { ...prev, tasks: next };
    });
  };

  const addTaskFromExercise = () => {
    const ex = exercises.find((item) => item.id === selectedExerciseId);
    if (!ex) return;
    const task: LibraryWorksheetTask = {
      id: `lib-wt-ex-${Date.now()}`,
      title: `Zadanie ${draft.tasks.length + 1}. ${ex.title}`,
      instruction: ex.instruction,
      content: exerciseToTaskContent(ex),
      answerLines: ex.exerciseType === 'pytanie_otwarte' || ex.exerciseType === 'polecenie' ? 4 : 1,
      includeDateLine: false,
      teacherAnswer: ex.teacherAnswerOrHint,
      sourceExerciseId: ex.id,
    };
    setDraft((prev) => ({ ...prev, tasks: [...prev.tasks, task] }));
    setSelectedExerciseId('');
  };

  const toggleLesson = (id: string) => {
    setDraft((prev) => {
      const exists = prev.linkedLessonIds.includes(id);
      return {
        ...prev,
        linkedLessonIds: exists
          ? prev.linkedLessonIds.filter((x) => x !== id)
          : [...prev.linkedLessonIds, id],
      };
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!draft.title.trim()) {
      setFormError('Wpisz tytuł karty pracy.');
      return;
    }
    if (
      draft.status === 'sprawdzony_przez_katechete' &&
      initialItem?.status !== 'sprawdzony_przez_katechete' &&
      !confirmedChecked
    ) {
      setFormError(
        'Zaznacz potwierdzenie pod wyborem statusu, aby oznaczyć kartę pracy jako sprawdzoną.'
      );
      return;
    }

    const prepared: LibraryWorksheetItem = {
      ...draft,
      title: draft.title.trim(),
      topic: draft.topic.trim() || draft.title.trim(),
      keywords: parseCommaKeywords(keywordsText),
      updatedAt: new Date().toISOString(),
    };

    const finalItem = initialItem
      ? applyLibraryStatusOnEdit(initialItem, prepared)
      : prepared;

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
            {initialItem ? 'Edytuj kartę pracy' : 'Utwórz nową kartę pracy'}
          </h2>
        </div>

        <button
          type="submit"
          className="min-h-[42px] px-5 py-2 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] cursor-pointer"
        >
          Zapisz kartę pracy
        </button>
      </div>

      {formError && (
        <div role="alert" className="rounded-lg border border-[var(--color-rose-border)] bg-[var(--color-rose-bg)] px-4 py-3 text-sm text-[var(--color-rose-ink)]">
          {formError}
        </div>
      )}

      <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="ws-title" className="block text-xs font-semibold text-[var(--color-ink)]">
              Tytuł karty pracy *
            </label>
            <input
              id="ws-title"
              type="text"
              required
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ws-topic" className="block text-xs font-semibold text-[var(--color-ink)]">
              Temat
            </label>
            <input
              id="ws-topic"
              type="text"
              value={draft.topic}
              onChange={(e) => setDraft({ ...draft, topic: e.target.value })}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
        </div>

        <GradeMultiSelect
          selected={draft.grades}
          onChange={(grades) => setDraft({ ...draft, grades })}
        />

        <div className="space-y-1.5">
          <label htmlFor="ws-intro" className="block text-xs font-semibold text-[var(--color-ink)]">
            Krótkie wprowadzenie dla ucznia
          </label>
          <textarea
            id="ws-intro"
            rows={2}
            value={draft.introduction}
            onChange={(e) => setDraft({ ...draft, introduction: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
          />
        </div>

        <label className="inline-flex items-center gap-2.5 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={draft.includeDateField}
            onChange={(e) => setDraft({ ...draft, includeDateField: e.target.checked })}
            className="h-4 w-4 accent-[var(--color-accent)]"
          />
          <span>Dodaj pole na datę w nagłówku karty pracy</span>
        </label>

        <KeywordsAndSeasonFields
          idPrefix="ws"
          keywordsText={keywordsText}
          onKeywordsTextChange={setKeywordsText}
          liturgicalSeason={draft.liturgicalSeason}
          onLiturgicalSeasonChange={(val) => setDraft({ ...draft, liturgicalSeason: val })}
        />
      </section>

      <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
            Zadania w karcie pracy ({draft.tasks.length})
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            {exercises.length > 0 && (
              <div className="flex items-center gap-2">
                <select
                  aria-label="Wybierz istniejące ćwiczenie z biblioteki"
                  value={selectedExerciseId}
                  onChange={(e) => setSelectedExerciseId(e.target.value)}
                  className="min-h-[38px] max-w-xs px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs"
                >
                  <option value="">Wybierz ćwiczenie z biblioteki…</option>
                  {exercises.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={addTaskFromExercise}
                  disabled={!selectedExerciseId}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--color-accent)] text-[var(--color-accent)] text-xs font-semibold disabled:opacity-45 cursor-pointer whitespace-nowrap"
                >
                  Wstaw do karty
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  tasks: [...prev.tasks, createEmptyTask(prev.tasks.length + 1)],
                }))
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs font-semibold hover:bg-[var(--color-surface-subtle)] cursor-pointer min-h-[38px]"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Nowe zadanie</span>
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {draft.tasks.map((task, idx) => (
            <div
              key={task.id}
              className="rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  value={task.title}
                  onChange={(e) => updateTask(idx, { title: e.target.value })}
                  aria-label={`Tytuł zadania ${idx + 1}`}
                  className="flex-1 min-w-[200px] min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm font-semibold"
                />
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => moveTask(idx, -1)}
                    disabled={idx === 0}
                    aria-label={`Przesuń zadanie ${idx + 1} w górę`}
                    className="p-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveTask(idx, 1)}
                    disabled={idx === draft.tasks.length - 1}
                    aria-label={`Przesuń zadanie ${idx + 1} w dół`}
                    className="p-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        tasks: prev.tasks.filter((_, i) => i !== idx),
                      }))
                    }
                    disabled={draft.tasks.length <= 1}
                    aria-label={`Usuń zadanie ${idx + 1}`}
                    className="p-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:text-[var(--color-rose-ink)] disabled:opacity-40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={task.instruction}
                onChange={(e) => updateTask(idx, { instruction: e.target.value })}
                placeholder="Polecenie do zadania"
                className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
              />
              <textarea
                rows={3}
                value={task.content}
                onChange={(e) => updateTask(idx, { content: e.target.value })}
                placeholder="Treść zadania dla ucznia"
                className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
              />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-start">
                <div className="space-y-1">
                  <label className="block text-xs text-[var(--color-ink-muted)]" htmlFor={`lines-${task.id}`}>
                    Linie na odpowiedź ucznia
                  </label>
                  <input
                    id={`lines-${task.id}`}
                    type="number"
                    min={0}
                    max={12}
                    value={task.answerLines}
                    onChange={(e) =>
                      updateTask(idx, {
                        answerLines: Math.max(0, Math.min(12, Number(e.target.value) || 0)),
                      })
                    }
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm tabular-nums"
                  />
                </div>
                <div className="md:col-span-2 space-y-1">
                  <label className="block text-xs text-[var(--color-ink-muted)]" htmlFor={`tans-${task.id}`}>
                    Odpowiedź / wskazówka dla katechety (niewidoczna w wersji ucznia)
                  </label>
                  <textarea
                    id={`tans-${task.id}`}
                    rows={2}
                    value={task.teacherAnswer}
                    onChange={(e) => updateTask(idx, { teacherAnswer: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="ws-tnotes" className="block text-xs font-semibold text-[var(--color-ink)]">
            Ogólne notatki i odpowiedzi dla katechety (niewidoczne w wersji ucznia)
          </label>
          <textarea
            id="ws-tnotes"
            rows={3}
            value={draft.teacherNotesAndAnswers}
            onChange={(e) =>
              setDraft({ ...draft, teacherNotesAndAnswers: e.target.value })
            }
            className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
          />
        </div>

        {lessons.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-[var(--color-border-hairline)]">
            <p className="text-xs font-semibold text-[var(--color-ink)]">
              Przypisz kartę pracy do konspektów ({draft.linkedLessonIds.length})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {lessons.map((les) => (
                <label key={les.id} className="flex items-start gap-2.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.linkedLessonIds.includes(les.id)}
                    onChange={() => toggleLesson(les.id)}
                    className="mt-1 h-4 w-4 accent-[var(--color-accent)] shrink-0"
                  />
                  <span>{les.title}</span>
                </label>
              ))}
            </div>
          </div>
        )}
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
          Zapisz kartę pracy
        </button>
      </div>
    </form>
  );
}
