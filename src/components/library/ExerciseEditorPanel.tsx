import { FormEvent, useState } from 'react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import {
  LIBRARY_EXERCISE_TYPE_LABELS,
  LibraryExerciseItem,
  LibraryExerciseType,
  LibraryLessonItem,
} from '../../types/library';
import { applyLibraryStatusOnEdit } from '../../utils/libraryUtils';
import {
  GradeMultiSelect,
  KeywordsAndSeasonFields,
  StatusSelector,
  parseCommaKeywords,
  parseLines,
} from './sharedFormParts';

interface ExerciseEditorPanelProps {
  initialItem?: LibraryExerciseItem;
  lessons: LibraryLessonItem[];
  initialLinkedLessonIds?: string[];
  onSave: (item: LibraryExerciseItem, linkedLessonIds: string[]) => void;
  onCancel: () => void;
}

function createEmptyExercise(): LibraryExerciseItem {
  return {
    id: `lib-ex-${Date.now()}`,
    title: '',
    grades: ['IV'],
    topic: '',
    exerciseType: 'pytanie_otwarte',
    instruction: '',
    content: '',
    options: ['', '', '', ''],
    correctIndex: 0,
    isTrue: true,
    orderingItems: [],
    matchingPairs: [
      { id: `mp-${Date.now()}-1`, term: '', definition: '' },
      { id: `mp-${Date.now()}-2`, term: '', definition: '' },
    ],
    teacherAnswerOrHint: '',
    sourcesText: '',
    estimatedMinutes: 7,
    keywords: [],
    liturgicalSeason: '',
    status: 'wersja_robocza',
    needsRecheck: false,
    updatedAt: new Date().toISOString(),
  };
}

export function ExerciseEditorPanel({
  initialItem,
  lessons,
  initialLinkedLessonIds = [],
  onSave,
  onCancel,
}: ExerciseEditorPanelProps) {
  const [draft, setDraft] = useState<LibraryExerciseItem>(() =>
    initialItem
      ? {
          ...initialItem,
          options: initialItem.options.length > 0 ? [...initialItem.options] : ['', '', '', ''],
          matchingPairs:
            initialItem.matchingPairs.length > 0
              ? initialItem.matchingPairs.map((m) => ({ ...m }))
              : [
                  { id: `mp-${Date.now()}-1`, term: '', definition: '' },
                  { id: `mp-${Date.now()}-2`, term: '', definition: '' },
                ],
        }
      : createEmptyExercise()
  );
  const [orderingText, setOrderingText] = useState(
    (initialItem?.orderingItems ?? []).join('\n')
  );
  const [keywordsText, setKeywordsText] = useState(
    (initialItem?.keywords ?? []).join(', ')
  );
  const [linkedLessonIds, setLinkedLessonIds] = useState<string[]>(initialLinkedLessonIds);
  const [confirmedChecked, setConfirmedChecked] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const toggleLesson = (id: string) => {
    setLinkedLessonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!draft.title.trim()) {
      setFormError('Wpisz tytuł ćwiczenia.');
      return;
    }
    if (
      draft.status === 'sprawdzony_przez_katechete' &&
      initialItem?.status !== 'sprawdzony_przez_katechete' &&
      !confirmedChecked
    ) {
      setFormError(
        'Zaznacz potwierdzenie pod wyborem statusu, aby oznaczyć ćwiczenie jako sprawdzone.'
      );
      return;
    }

    const prepared: LibraryExerciseItem = {
      ...draft,
      title: draft.title.trim(),
      topic: draft.topic.trim() || draft.title.trim(),
      options:
        draft.exerciseType === 'jednokrotny_wybor'
          ? draft.options.map((o) => o.trim()).filter(Boolean)
          : [],
      orderingItems:
        draft.exerciseType === 'uporzadkowanie' ? parseLines(orderingText) : [],
      matchingPairs:
        draft.exerciseType === 'dopasowanie'
          ? draft.matchingPairs.filter((m) => m.term.trim() || m.definition.trim())
          : [],
      keywords: parseCommaKeywords(keywordsText),
      updatedAt: new Date().toISOString(),
    };

    const finalItem = initialItem
      ? applyLibraryStatusOnEdit(initialItem, prepared)
      : prepared;

    onSave(finalItem, linkedLessonIds);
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
            {initialItem ? 'Edytuj ćwiczenie' : 'Dodaj nowe ćwiczenie'}
          </h2>
        </div>

        <button
          type="submit"
          className="min-h-[42px] px-5 py-2 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] cursor-pointer"
        >
          Zapisz ćwiczenie
        </button>
      </div>

      {initialItem && initialLinkedLessonIds.length > 1 && (
        <div role="note" className="rounded-lg border border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] px-4 py-3 text-xs text-[var(--color-amber-ink)]">
          Uwaga: to ćwiczenie jest przypisane do <strong>{initialLinkedLessonIds.length}</strong> konspektów. Zmiany będą widoczne we wszystkich powiązanych lekcjach.
        </div>
      )}

      {formError && (
        <div role="alert" className="rounded-lg border border-[var(--color-rose-border)] bg-[var(--color-rose-bg)] px-4 py-3 text-sm text-[var(--color-rose-ink)]">
          {formError}
        </div>
      )}

      <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="ex-title" className="block text-xs font-semibold text-[var(--color-ink)]">
              Tytuł ćwiczenia *
            </label>
            <input
              id="ex-title"
              type="text"
              required
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ex-topic" className="block text-xs font-semibold text-[var(--color-ink)]">
              Temat
            </label>
            <input
              id="ex-topic"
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 space-y-1.5">
            <label htmlFor="ex-type" className="block text-xs font-semibold text-[var(--color-ink)]">
              Rodzaj ćwiczenia
            </label>
            <select
              id="ex-type"
              value={draft.exerciseType}
              onChange={(e) =>
                setDraft({ ...draft, exerciseType: e.target.value as LibraryExerciseType })
              }
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
            >
              {(Object.keys(LIBRARY_EXERCISE_TYPE_LABELS) as LibraryExerciseType[]).map((key) => (
                <option key={key} value={key}>
                  {LIBRARY_EXERCISE_TYPE_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ex-min" className="block text-xs font-semibold text-[var(--color-ink)]">
              Przewidywany czas (min)
            </label>
            <input
              id="ex-min"
              type="number"
              min={1}
              max={90}
              value={draft.estimatedMinutes}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  estimatedMinutes: Math.max(1, Number(e.target.value) || 5),
                })
              }
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="ex-instruction" className="block text-xs font-semibold text-[var(--color-ink)]">
            Polecenie dla ucznia
          </label>
          <textarea
            id="ex-instruction"
            rows={2}
            value={draft.instruction}
            onChange={(e) => setDraft({ ...draft, instruction: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="ex-content" className="block text-xs font-semibold text-[var(--color-ink)]">
            Treść zadania / pytanie
          </label>
          <textarea
            id="ex-content"
            rows={3}
            value={draft.content}
            onChange={(e) => setDraft({ ...draft, content: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
          />
        </div>

        {/* Pola zależne od rodzaju ćwiczenia */}
        {draft.exerciseType === 'prawda_falsz' && (
          <div className="rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] p-4 space-y-2">
            <span className="block text-xs font-semibold text-[var(--color-ink)]">
              Poprawna odpowiedź (widoczna tylko w widoku katechety)
            </span>
            <div className="flex gap-3">
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="ex-tf"
                  checked={draft.isTrue}
                  onChange={() => setDraft({ ...draft, isTrue: true })}
                  className="accent-[var(--color-accent)]"
                />
                <span>Prawda</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="ex-tf"
                  checked={!draft.isTrue}
                  onChange={() => setDraft({ ...draft, isTrue: false })}
                  className="accent-[var(--color-accent)]"
                />
                <span>Fałsz</span>
              </label>
            </div>
          </div>
        )}

        {draft.exerciseType === 'jednokrotny_wybor' && (
          <div className="rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] p-4 space-y-2.5">
            <span className="block text-xs font-semibold text-[var(--color-ink)]">
              Warianty odpowiedzi (zaznacz poprawny — widoczny tylko dla katechety)
            </span>
            {draft.options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="ex-correct-opt"
                  checked={draft.correctIndex === idx}
                  onChange={() => setDraft({ ...draft, correctIndex: idx })}
                  aria-label={`Oznacz odpowiedź ${idx + 1} jako poprawną`}
                  className="h-4 w-4 accent-[var(--color-accent)] shrink-0"
                />
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => {
                    const next = [...draft.options];
                    next[idx] = e.target.value;
                    setDraft({ ...draft, options: next });
                  }}
                  placeholder={`Odpowiedź ${idx + 1}`}
                  className="flex-1 min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
                />
              </div>
            ))}
          </div>
        )}

        {draft.exerciseType === 'uporzadkowanie' && (
          <div className="space-y-1.5">
            <label htmlFor="ex-ordering" className="block text-xs font-semibold text-[var(--color-ink)]">
              Wydarzenia w poprawnej kolejności (po jednym w linii — widok ucznia pokaże je bez podpowiedzi kolejności)
            </label>
            <textarea
              id="ex-ordering"
              rows={5}
              value={orderingText}
              onChange={(e) => setOrderingText(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
        )}

        {draft.exerciseType === 'dopasowanie' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--color-ink)]">
                Pary pojęć (pojęcie – definicja)
              </span>
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    matchingPairs: [
                      ...prev.matchingPairs,
                      { id: `mp-${Date.now()}`, term: '', definition: '' },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--color-border-hairline)] text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Dodaj parę</span>
              </button>
            </div>
            {draft.matchingPairs.map((pair, idx) => (
              <div key={pair.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={pair.term}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      matchingPairs: prev.matchingPairs.map((m, i) =>
                        i === idx ? { ...m, term: e.target.value } : m
                      ),
                    }))
                  }
                  placeholder="Pojęcie"
                  className="sm:col-span-4 min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] text-sm"
                />
                <input
                  type="text"
                  value={pair.definition}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      matchingPairs: prev.matchingPairs.map((m, i) =>
                        i === idx ? { ...m, definition: e.target.value } : m
                      ),
                    }))
                  }
                  placeholder="Wyjaśnienie / definicja"
                  className="sm:col-span-7 min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] text-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      matchingPairs: prev.matchingPairs.filter((_, i) => i !== idx),
                    }))
                  }
                  aria-label="Usuń parę"
                  className="sm:col-span-1 p-2 rounded-lg border border-[var(--color-border-hairline)] text-[var(--color-ink-muted)] hover:text-[var(--color-rose-ink)] cursor-pointer inline-flex items-center justify-center min-h-[38px]"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="ex-teacher-ans" className="block text-xs font-semibold text-[var(--color-ink)]">
              Odpowiedzi i wskazówki dla katechety (ukryte w widoku ucznia)
            </label>
            <textarea
              id="ex-teacher-ans"
              rows={3}
              value={draft.teacherAnswerOrHint}
              onChange={(e) => setDraft({ ...draft, teacherAnswerOrHint: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ex-sources" className="block text-xs font-semibold text-[var(--color-ink)]">
              Źródła (opcjonalnie)
            </label>
            <textarea
              id="ex-sources"
              rows={3}
              value={draft.sourcesText}
              onChange={(e) => setDraft({ ...draft, sourcesText: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
        </div>

        <KeywordsAndSeasonFields
          idPrefix="ex"
          keywordsText={keywordsText}
          onKeywordsTextChange={setKeywordsText}
          liturgicalSeason={draft.liturgicalSeason}
          onLiturgicalSeasonChange={(val) => setDraft({ ...draft, liturgicalSeason: val })}
        />
      </section>

      {/* Przypisanie do jednego lub wielu konspektów */}
      <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-3">
        <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
          Przypisz ćwiczenie do konspektów ({linkedLessonIds.length})
        </h3>
        <p className="text-xs text-[var(--color-ink-muted)]">
          Jedno ćwiczenie może być używane w kilku różnych konspektach lekcji.
        </p>
        {lessons.length === 0 ? (
          <p className="text-xs text-[var(--color-ink-muted)]">Najpierw dodaj konspekt w bibliotece.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {lessons.map((les) => (
              <label key={les.id} className="flex items-start gap-2.5 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={linkedLessonIds.includes(les.id)}
                  onChange={() => toggleLesson(les.id)}
                  className="mt-1 h-4 w-4 accent-[var(--color-accent)] shrink-0"
                />
                <span>
                  <span className="font-medium">{les.title}</span>{' '}
                  <span className="text-xs text-[var(--color-ink-muted)]">
                    (kl. {les.grades.join(', ')})
                  </span>
                </span>
              </label>
            ))}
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
          Zapisz ćwiczenie
        </button>
      </div>
    </form>
  );
}
