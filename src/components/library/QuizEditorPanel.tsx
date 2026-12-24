import { FormEvent, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Trash2 } from 'lucide-react';
import {
  LibraryLessonItem,
  LibraryQuizItem,
  LibraryQuizQuestion,
} from '../../types/library';
import { applyLibraryStatusOnEdit } from '../../utils/libraryUtils';
import {
  GradeMultiSelect,
  KeywordsAndSeasonFields,
  StatusSelector,
  parseCommaKeywords,
} from './sharedFormParts';

interface QuizEditorPanelProps {
  initialItem?: LibraryQuizItem;
  lessons: LibraryLessonItem[];
  initialLinkedLessonIds?: string[];
  onSave: (item: LibraryQuizItem, linkedLessonIds: string[]) => void;
  onCancel: () => void;
}

function createQuestion(index: number): LibraryQuizQuestion {
  return {
    id: `lib-q-${Date.now()}-${index}`,
    question: '',
    questionType: 'jednokrotny_wybor',
    options: ['', '', '', ''],
    correctIndex: 0,
    isTrue: true,
    explanation: '',
    sourceText: '',
  };
}

function createEmptyQuiz(): LibraryQuizItem {
  return {
    id: `lib-quiz-${Date.now()}`,
    title: '',
    grades: ['IV'],
    topic: '',
    questions: [createQuestion(1)],
    keywords: [],
    liturgicalSeason: '',
    status: 'wersja_robocza',
    needsRecheck: false,
    updatedAt: new Date().toISOString(),
  };
}

export function QuizEditorPanel({
  initialItem,
  lessons,
  initialLinkedLessonIds = [],
  onSave,
  onCancel,
}: QuizEditorPanelProps) {
  const [draft, setDraft] = useState<LibraryQuizItem>(() =>
    initialItem
      ? {
          ...initialItem,
          questions: initialItem.questions.map((q) => ({ ...q, options: [...q.options] })),
        }
      : createEmptyQuiz()
  );
  const [keywordsText, setKeywordsText] = useState(
    (initialItem?.keywords ?? []).join(', ')
  );
  const [linkedLessonIds, setLinkedLessonIds] = useState<string[]>(initialLinkedLessonIds);
  const [confirmedChecked, setConfirmedChecked] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const updateQuestion = (idx: number, patch: Partial<LibraryQuizQuestion>) => {
    setDraft((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => (i === idx ? { ...q, ...patch } : q)),
    }));
  };

  const moveQuestion = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= draft.questions.length) return;
    setDraft((prev) => {
      const next = [...prev.questions];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return { ...prev, questions: next };
    });
  };

  const toggleLesson = (id: string) => {
    setLinkedLessonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!draft.title.trim()) {
      setFormError('Wpisz tytuł quizu.');
      return;
    }
    if (draft.questions.length === 0 || draft.questions.every((q) => !q.question.trim())) {
      setFormError('Dodaj co najmniej jedno pytanie z treścią.');
      return;
    }
    if (
      draft.status === 'sprawdzony_przez_katechete' &&
      initialItem?.status !== 'sprawdzony_przez_katechete' &&
      !confirmedChecked
    ) {
      setFormError(
        'Zaznacz potwierdzenie pod wyborem statusu, aby oznaczyć quiz jako sprawdzony.'
      );
      return;
    }

    const cleanedQuestions: LibraryQuizQuestion[] = draft.questions
      .filter((q) => q.question.trim().length > 0)
      .map((q) => {
        if (q.questionType === 'prawda_falsz') {
          return {
            ...q,
            question: q.question.trim(),
            options: ['Prawda', 'Fałsz'],
            correctIndex: q.isTrue ? 0 : 1,
          };
        }
        const opts = q.options.map((o) => o.trim()).filter(Boolean);
        return {
          ...q,
          question: q.question.trim(),
          options: opts.length >= 2 ? opts : ['Opcja A', 'Opcja B'],
          correctIndex:
            q.correctIndex >= 0 && q.correctIndex < Math.max(opts.length, 2)
              ? q.correctIndex
              : 0,
        };
      });

    const prepared: LibraryQuizItem = {
      ...draft,
      title: draft.title.trim(),
      topic: draft.topic.trim() || draft.title.trim(),
      questions: cleanedQuestions,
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
            {initialItem ? 'Edytuj quiz' : 'Dodaj nowy quiz'}
          </h2>
        </div>

        <button
          type="submit"
          className="min-h-[42px] px-5 py-2 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] cursor-pointer"
        >
          Zapisz quiz
        </button>
      </div>

      <p className="text-xs text-[var(--color-ink-muted)] rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] px-4 py-2.5">
        Quiz służy wyłącznie do wspólnego utrwalania treści — nie wymaga kont uczniów, nie tworzy rankingów i nie zapisuje wyników pod nazwiskami.
      </p>

      {formError && (
        <div role="alert" className="rounded-lg border border-[var(--color-rose-border)] bg-[var(--color-rose-bg)] px-4 py-3 text-sm text-[var(--color-rose-ink)]">
          {formError}
        </div>
      )}

      <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="quiz-title" className="block text-xs font-semibold text-[var(--color-ink)]">
              Tytuł quizu *
            </label>
            <input
              id="quiz-title"
              type="text"
              required
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="quiz-topic" className="block text-xs font-semibold text-[var(--color-ink)]">
              Temat
            </label>
            <input
              id="quiz-topic"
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

        <KeywordsAndSeasonFields
          idPrefix="quiz"
          keywordsText={keywordsText}
          onKeywordsTextChange={setKeywordsText}
          liturgicalSeason={draft.liturgicalSeason}
          onLiturgicalSeasonChange={(val) => setDraft({ ...draft, liturgicalSeason: val })}
        />
      </section>

      <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
            Pytania w quizie ({draft.questions.length})
          </h3>
          <button
            type="button"
            onClick={() =>
              setDraft((prev) => ({
                ...prev,
                questions: [...prev.questions, createQuestion(prev.questions.length + 1)],
              }))
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs font-semibold hover:bg-[var(--color-surface-subtle)] cursor-pointer min-h-[38px]"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Dodaj pytanie</span>
          </button>
        </div>

        <div className="space-y-4">
          {draft.questions.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--color-ink)]">
                  Pytanie {idx + 1}
                </span>
                <div className="flex items-center gap-1.5">
                  <select
                    value={q.questionType}
                    aria-label={`Typ pytania ${idx + 1}`}
                    onChange={(e) => {
                      const nextType = e.target.value as LibraryQuizQuestion['questionType'];
                      updateQuestion(idx, {
                        questionType: nextType,
                        options:
                          nextType === 'prawda_falsz'
                            ? ['Prawda', 'Fałsz']
                            : q.options.length >= 2 && q.options[0] !== 'Prawda'
                              ? q.options
                              : ['', '', '', ''],
                        correctIndex: 0,
                        isTrue: true,
                      });
                    }}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs"
                  >
                    <option value="jednokrotny_wybor">Jednokrotny wybór</option>
                    <option value="prawda_falsz">Prawda / Fałsz</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => moveQuestion(idx, -1)}
                    disabled={idx === 0}
                    aria-label={`Przesuń pytanie ${idx + 1} w górę`}
                    className="p-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveQuestion(idx, 1)}
                    disabled={idx === draft.questions.length - 1}
                    aria-label={`Przesuń pytanie ${idx + 1} w dół`}
                    className="p-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        questions: prev.questions.filter((_, i) => i !== idx),
                      }))
                    }
                    disabled={draft.questions.length <= 1}
                    aria-label={`Usuń pytanie ${idx + 1}`}
                    className="p-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:text-[var(--color-rose-ink)] disabled:opacity-40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <textarea
                rows={2}
                value={q.question}
                onChange={(e) => updateQuestion(idx, { question: e.target.value })}
                placeholder="Wpisz treść pytania…"
                className="w-full px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
              />

              {q.questionType === 'prawda_falsz' ? (
                <div className="flex gap-4 text-sm">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name={`q-tf-${q.id}`}
                      checked={q.isTrue}
                      onChange={() => updateQuestion(idx, { isTrue: true, correctIndex: 0 })}
                      className="accent-[var(--color-accent)]"
                    />
                    <span>Prawda (poprawna)</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name={`q-tf-${q.id}`}
                      checked={!q.isTrue}
                      onChange={() => updateQuestion(idx, { isTrue: false, correctIndex: 1 })}
                      className="accent-[var(--color-accent)]"
                    />
                    <span>Fałsz (poprawna)</span>
                  </label>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    Zaznacz prawidłową odpowiedź:
                  </p>
                  {q.options.map((opt, oi) => (
                    <div key={oi} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`q-opt-${q.id}`}
                        checked={q.correctIndex === oi}
                        onChange={() => updateQuestion(idx, { correctIndex: oi })}
                        aria-label={`Oznacz opcję ${oi + 1} jako poprawną`}
                        className="h-4 w-4 accent-[var(--color-accent)] shrink-0"
                      />
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => {
                          const next = [...q.options];
                          next[oi] = e.target.value;
                          updateQuestion(idx, { options: next });
                        }}
                        placeholder={`Odpowiedź ${oi + 1}`}
                        className="flex-1 min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={q.explanation}
                  onChange={(e) => updateQuestion(idx, { explanation: e.target.value })}
                  placeholder="Krótkie wyjaśnienie poprawnej odpowiedzi"
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs"
                />
                <input
                  type="text"
                  value={q.sourceText}
                  onChange={(e) => updateQuestion(idx, { sourceText: e.target.value })}
                  placeholder="Źródło (opcjonalnie, np. Parafraza Łk 10,25–37)"
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {lessons.length > 0 && (
        <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-3">
          <h3 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
            Przypisz quiz do konspektów ({linkedLessonIds.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {lessons.map((les) => (
              <label key={les.id} className="flex items-start gap-2.5 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={linkedLessonIds.includes(les.id)}
                  onChange={() => toggleLesson(les.id)}
                  className="mt-1 h-4 w-4 accent-[var(--color-accent)] shrink-0"
                />
                <span>{les.title}</span>
              </label>
            ))}
          </div>
        </section>
      )}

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
          Zapisz quiz
        </button>
      </div>
    </form>
  );
}
