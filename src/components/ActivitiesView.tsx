import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { LessonPlan, OrderingItem } from '../types/lesson';
import { deterministicShuffle } from '../utils/lessonUtils';

interface ActivitiesViewProps {
  lesson: LessonPlan;
  onStartPresentation: () => void;
}

type ActivityTab =
  | 'multiple_choice'
  | 'true_false'
  | 'matching'
  | 'ordering'
  | 'open'
  | 'hero_scenario'
  | 'finish_sentence';

const TAB_LABELS: { id: ActivityTab; label: string }[] = [
  { id: 'multiple_choice', label: 'Jednokrotny wybór' },
  { id: 'true_false', label: 'Prawda czy fałsz' },
  { id: 'matching', label: 'Połącz w pary' },
  { id: 'ordering', label: 'Uporządkuj wydarzenia' },
  { id: 'open', label: 'Pytanie otwarte' },
  { id: 'hero_scenario', label: 'Co zrobiłby bohater?' },
  { id: 'finish_sentence', label: 'Dokończ zdanie' },
];

export function ActivitiesView({ lesson, onStartPresentation }: ActivitiesViewProps) {
  const [activeTab, setActiveTab] = useState<ActivityTab>('multiple_choice');

  // Opcje dostępności (bez diagnozowania uczniów)
  const [largerFont, setLargerFont] = useState(
    Boolean(lesson.adaptationChecklist?.largerFont)
  );
  const [highContrast, setHighContrast] = useState(
    Boolean(lesson.adaptationChecklist?.highContrast)
  );
  const [fewerOptions, setFewerOptions] = useState(
    Boolean(lesson.adaptationChecklist?.fewerQuizOptions)
  );

  const [mcAnswers, setMcAnswers] = useState<Record<string, number>>({});
  const [tfAnswers, setTfAnswers] = useState<Record<string, boolean>>({});
  const [matchingChoices, setMatchingChoices] = useState<Record<string, string>>({});
  const [matchingChecked, setMatchingChecked] = useState(false);
  const [shownHints, setShownHints] = useState<Record<string, boolean>>({});
  const [finishInputs, setFinishInputs] = useState<Record<string, string>>({});

  const shuffledDefs = useMemo(
    () => deterministicShuffle(lesson.activities.matching.map((p) => p.definition)),
    [lesson.id, lesson.activities.matching]
  );

  const initialOrder = useMemo<OrderingItem[]>(() => {
    const base = [...lesson.activities.ordering];
    if (base.length <= 1) return base;
    return [...base.slice(2), ...base.slice(0, 2)];
  }, [lesson.id, lesson.activities.ordering]);
  const [orderItems, setOrderItems] = useState<OrderingItem[]>(initialOrder);
  const [orderChecked, setOrderChecked] = useState(false);

  const moveOrderItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= orderItems.length) return;
    const next = [...orderItems];
    [next[index], next[target]] = [next[target], next[index]];
    setOrderItems(next);
    setOrderChecked(false);
  };

  const resetActiveTab = () => {
    if (activeTab === 'multiple_choice') setMcAnswers({});
    if (activeTab === 'true_false') setTfAnswers({});
    if (activeTab === 'matching') {
      setMatchingChoices({});
      setMatchingChecked(false);
    }
    if (activeTab === 'ordering') {
      setOrderItems(initialOrder);
      setOrderChecked(false);
    }
    if (activeTab === 'open' || activeTab === 'hero_scenario') setShownHints({});
    if (activeTab === 'finish_sentence') {
      setFinishInputs({});
      setShownHints({});
    }
  };

  const allOrderCorrect = orderItems.every((item, idx) => item.correctOrder === idx + 1);
  const fontClass = largerFont ? 'text-base sm:text-lg' : 'text-sm';
  const cardSurface = highContrast
    ? 'bg-white text-black border-2 border-black'
    : 'bg-[var(--color-surface)] text-[var(--color-ink)] border border-[var(--color-border-hairline)]';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--color-border-hairline)] pb-5">
        <div className="space-y-1.5">
          <h1 className="font-serif text-3xl font-semibold text-[var(--color-ink)]">
            Ćwiczenia i quizy
          </h1>
          <p className="text-sm text-[var(--color-ink-muted)] max-w-[65ch]">
            <span>{lesson.title}</span>
            <span aria-hidden="true"> · </span>
            <span>Klasa {lesson.grade}</span>
            <span className="block mt-1">
              Quiz sprawdza wiedzę i rozumienie treści, a nie osobistą wiarę czy praktyki religijne. Brak rankingu i zapisywania wyników uczniów.
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onStartPresentation}
          className="px-4 py-2.5 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
        >
          Pokaż pytania na tablicy
        </button>
      </div>

      {/* Opcje dostępności */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="font-medium text-[var(--color-ink-muted)]">Ułatwienia widoku:</span>
        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] cursor-pointer min-h-[36px]">
          <input
            type="checkbox"
            checked={largerFont}
            onChange={(e) => setLargerFont(e.target.checked)}
            className="w-3.5 h-3.5 accent-[#1e3a5f]"
          />
          <span>Większa czcionka</span>
        </label>
        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] cursor-pointer min-h-[36px]">
          <input
            type="checkbox"
            checked={highContrast}
            onChange={(e) => setHighContrast(e.target.checked)}
            className="w-3.5 h-3.5 accent-[#1e3a5f]"
          />
          <span>Wysoki kontrast</span>
        </label>
        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] cursor-pointer min-h-[36px]">
          <input
            type="checkbox"
            checked={fewerOptions}
            onChange={(e) => {
              setFewerOptions(e.target.checked);
              setMcAnswers({});
            }}
            className="w-3.5 h-3.5 accent-[#1e3a5f]"
          />
          <span>Mniej odpowiedzi w pytaniu</span>
        </label>
      </div>

      {/* 7 zakładek */}
      <div
        className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)]"
        role="tablist"
        aria-label="Rodzaje aktywności"
      >
        {TAB_LABELS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm font-semibold'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className={`rounded-xl p-6 md:p-8 space-y-6 ${cardSurface}`}>
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-serif text-xl font-semibold">
            {TAB_LABELS.find((t) => t.id === activeTab)?.label}
          </h2>
          <button
            type="button"
            onClick={resetActiveTab}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] text-xs font-medium hover:bg-[var(--color-surface-subtle)] cursor-pointer min-h-[38px]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Zacznij od nowa</span>
          </button>
        </div>

        {/* 1. Jednokrotny wybór */}
        {activeTab === 'multiple_choice' && (
          <div className="space-y-8">
            {lesson.activities.multipleChoice.map((q, qIdx) => {
              const displayedIndices = fewerOptions
                ? Array.from(
                    new Set([
                      q.correctIndex,
                      q.options.findIndex((_, idx) => idx !== q.correctIndex),
                    ])
                  )
                    .filter((i) => i >= 0)
                    .sort((a, b) => a - b)
                : q.options.map((_, i) => i);

              const chosen = mcAnswers[q.id];
              const answered = chosen !== undefined;
              const isCorrect = chosen === q.correctIndex;

              return (
                <section
                  key={q.id}
                  className="space-y-3 border-t border-[var(--color-border-hairline)] pt-6 first:border-t-0 first:pt-0"
                >
                  <p className="text-xs font-medium opacity-75 tabular-nums">
                    Pytanie {qIdx + 1} z {lesson.activities.multipleChoice.length}
                  </p>
                  <h3 className={`font-semibold leading-snug ${largerFont ? 'text-xl' : 'text-base'}`}>
                    {q.question}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {displayedIndices.map((originalIdx, visualPos) => {
                      const opt = q.options[originalIdx];
                      const isSelected = chosen === originalIdx;
                      const isRightOption = originalIdx === q.correctIndex;
                      let stateClass =
                        'border-[var(--color-border-hairline)] hover:bg-[var(--color-surface-subtle)]';
                      if (answered) {
                        if (isRightOption) {
                          stateClass =
                            'border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)] font-semibold';
                        } else if (isSelected && !isRightOption) {
                          stateClass =
                            'border-[var(--color-rose-border)] bg-[var(--color-rose-bg)] text-[var(--color-rose-ink)]';
                        }
                      }
                      return (
                        <button
                          key={originalIdx}
                          type="button"
                          onClick={() =>
                            setMcAnswers((prev) => ({ ...prev, [q.id]: originalIdx }))
                          }
                          className={`text-left px-4 py-3 rounded-lg border min-h-[48px] transition-colors cursor-pointer flex items-center gap-3 ${fontClass} ${stateClass}`}
                        >
                          <span className="font-semibold shrink-0 w-6">
                            {String.fromCharCode(65 + visualPos)}.
                          </span>
                          <span className="leading-snug">{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {answered && (
                    <div
                      role="status"
                      className={`rounded-lg border p-4 leading-relaxed flex items-start gap-2.5 ${fontClass} ${
                        isCorrect
                          ? 'border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)]'
                          : 'border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] text-[var(--color-amber-ink)]'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <HelpCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <div className="space-y-1">
                        <p className="font-semibold">
                          {isCorrect
                            ? 'Dobrze!'
                            : `Poprawna odpowiedź: ${q.options[q.correctIndex]}`}
                        </p>
                        <p>{q.explanation}</p>
                      </div>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {/* 2. Prawda czy fałsz */}
        {activeTab === 'true_false' && (
          <div className="space-y-6">
            {lesson.activities.trueFalse.map((item, idx) => {
              const chosen = tfAnswers[item.id];
              const answered = chosen !== undefined;
              const isCorrect = chosen === item.isTrue;

              return (
                <section
                  key={item.id}
                  className="space-y-3 border-t border-[var(--color-border-hairline)] pt-5 first:border-t-0 first:pt-0"
                >
                  <p className="text-xs font-medium opacity-75 tabular-nums">
                    Stwierdzenie {idx + 1} z {lesson.activities.trueFalse.length}
                  </p>
                  <p className={`font-medium leading-relaxed ${largerFont ? 'text-xl' : 'text-base'}`}>
                    {item.statement}
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {[
                      { label: 'Prawda', value: true },
                      { label: 'Fałsz', value: false },
                    ].map((opt) => {
                      const active = chosen === opt.value;
                      let btnClass =
                        'border-[var(--color-border-hairline)] hover:bg-[var(--color-surface-subtle)]';
                      if (answered && opt.value === item.isTrue) {
                        btnClass =
                          'border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)] font-semibold';
                      } else if (answered && active && opt.value !== item.isTrue) {
                        btnClass =
                          'border-[var(--color-rose-border)] bg-[var(--color-rose-bg)] text-[var(--color-rose-ink)]';
                      }
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() =>
                            setTfAnswers((prev) => ({ ...prev, [item.id]: opt.value }))
                          }
                          className={`min-h-[44px] min-w-[120px] px-5 py-2.5 rounded-lg border font-medium transition-colors cursor-pointer ${fontClass} ${btnClass}`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {answered && (
                    <div
                      role="status"
                      className={`rounded-lg border p-4 leading-relaxed flex items-start gap-2.5 ${fontClass} ${
                        isCorrect
                          ? 'border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)]'
                          : 'border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] text-[var(--color-amber-ink)]'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <div>
                        <p className="font-semibold">
                          {isCorrect
                            ? 'Dobrze!'
                            : `Poprawna odpowiedź: ${item.isTrue ? 'Prawda' : 'Fałsz'}`}
                        </p>
                        <p>{item.explanation}</p>
                      </div>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {/* 3. Połącz w pary */}
        {activeTab === 'matching' && (
          <div className="space-y-5">
            <div className="space-y-4">
              {lesson.activities.matching.map((pair) => {
                const selectedDef = matchingChoices[pair.id] ?? '';
                const isCorrect = selectedDef === pair.definition;
                return (
                  <div
                    key={pair.id}
                    className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start border-t border-[var(--color-border-hairline)] pt-4 first:border-t-0 first:pt-0"
                  >
                    <label
                      htmlFor={`match-${pair.id}`}
                      className={`md:col-span-3 font-serif font-semibold pt-2 ${largerFont ? 'text-lg' : 'text-base'}`}
                    >
                      {pair.term}
                    </label>
                    <div className="md:col-span-9 space-y-2">
                      <select
                        id={`match-${pair.id}`}
                        value={selectedDef}
                        onChange={(e) => {
                          setMatchingChoices((prev) => ({
                            ...prev,
                            [pair.id]: e.target.value,
                          }));
                          setMatchingChecked(false);
                        }}
                        className={`w-full min-h-[44px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] ${fontClass}`}
                      >
                        <option value="">— wybierz wyjaśnienie —</option>
                        {shuffledDefs.map((def, i) => (
                          <option key={i} value={def}>
                            {def}
                          </option>
                        ))}
                      </select>

                      {matchingChecked && (
                        <p
                          className={`text-xs leading-relaxed flex items-start gap-1.5 ${
                            isCorrect
                              ? 'text-[var(--color-sage-ink)] font-medium'
                              : 'text-[var(--color-amber-ink)]'
                          }`}
                        >
                          {isCorrect ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>Dobrze dopasowane!</span>
                            </>
                          ) : (
                            <>
                              <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>Właściwe wyjaśnienie: „{pair.definition}”</span>
                            </>
                          )}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setMatchingChecked(true)}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold cursor-pointer"
            >
              Sprawdź dopasowania
            </button>
          </div>
        )}

        {/* 4. Uporządkuj wydarzenia */}
        {activeTab === 'ordering' && (
          <div className="space-y-5">
            <p className={`opacity-75 ${fontClass}`}>
              Ułóż wydarzenia we właściwej kolejności za pomocą przycisków „Wyżej” i „Niżej”.
            </p>
            <ol className="space-y-2.5">
              {orderItems.map((item, idx) => {
                const isSlotRight = orderChecked && item.correctOrder === idx + 1;
                const isSlotWrong = orderChecked && item.correctOrder !== idx + 1;
                return (
                  <li
                    key={item.id}
                    className={`flex items-center justify-between gap-4 p-4 rounded-lg border ${
                      isSlotRight
                        ? 'border-[var(--color-sage-border)] bg-[var(--color-sage-bg)]'
                        : isSlotWrong
                        ? 'border-[var(--color-amber-border)] bg-[var(--color-amber-bg)]'
                        : 'border-[var(--color-border-hairline)]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="font-semibold text-sm opacity-70 tabular-nums w-6 pt-0.5 shrink-0">
                        {idx + 1}.
                      </span>
                      <div className="space-y-0.5">
                        <p className={`leading-relaxed ${fontClass}`}>{item.text}</p>
                        {orderChecked && isSlotWrong && (
                          <p className="text-xs text-[var(--color-amber-ink)]">
                            Właściwe miejsce w kolejności: {item.correctOrder}.
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveOrderItem(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Przesuń wydarzenie ${idx + 1} wyżej`}
                        className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[var(--color-border-hairline)] hover:bg-[var(--color-surface-subtle)] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveOrderItem(idx, 1)}
                        disabled={idx === orderItems.length - 1}
                        aria-label={`Przesuń wydarzenie ${idx + 1} niżej`}
                        className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[var(--color-border-hairline)] hover:bg-[var(--color-surface-subtle)] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setOrderChecked(true)}
                className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold cursor-pointer"
              >
                Sprawdź kolejność
              </button>
              {orderChecked && (
                <p
                  role="status"
                  className={`text-sm font-medium ${
                    allOrderCorrect ? 'text-[var(--color-sage-ink)]' : 'text-[var(--color-amber-ink)]'
                  }`}
                >
                  {allOrderCorrect
                    ? 'Bardzo dobrze! Kolejność wydarzeń jest poprawna.'
                    : 'Sprawdź wskazówki przy zaznaczonych zdaniach i spróbuj ponownie.'}
                </p>
              )}
            </div>
          </div>
        )}

        {/* 5. Pytanie otwarte */}
        {activeTab === 'open' && (
          <div className="space-y-6">
            {lesson.activities.openQuestions.map((item, idx) => {
              const revealed = Boolean(shownHints[item.id]);
              return (
                <section
                  key={item.id}
                  className="border-t border-[var(--color-border-hairline)] pt-5 first:border-t-0 first:pt-0 space-y-3"
                >
                  <p className="text-xs font-medium opacity-75 tabular-nums">
                    Pytanie do rozmowy {idx + 1}
                  </p>
                  <p className={`font-serif font-semibold leading-snug ${largerFont ? 'text-2xl' : 'text-lg'}`}>
                    {item.question}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setShownHints((prev) => ({ ...prev, [item.id]: !revealed }))
                    }
                    className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-lg border border-[var(--color-border-hairline)] text-xs font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)] cursor-pointer"
                  >
                    {revealed ? (
                      <>
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                        <span>Ukryj wskazówkę</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4" aria-hidden="true" />
                        <span>Pokaż wskazówkę do rozmowy</span>
                      </>
                    )}
                  </button>
                  {revealed && (
                    <div className={`rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] p-4 leading-relaxed ${fontClass}`}>
                      {item.reflectionHint}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {/* 6. Co zrobiłby bohater? */}
        {activeTab === 'hero_scenario' && (
          <div className="space-y-6">
            {(lesson.activities.heroScenarios ?? []).map((item, idx) => {
              const revealed = Boolean(shownHints[item.id]);
              return (
                <section
                  key={item.id}
                  className="border-t border-[var(--color-border-hairline)] pt-5 first:border-t-0 first:pt-0 space-y-3"
                >
                  <p className="text-xs font-medium opacity-75 tabular-nums">
                    Sytuacja {idx + 1}
                  </p>
                  <p className={`leading-relaxed rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] p-4 ${fontClass}`}>
                    {item.situation}
                  </p>
                  <p className={`font-serif font-semibold leading-snug ${largerFont ? 'text-xl' : 'text-lg'}`}>
                    {item.question}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setShownHints((prev) => ({ ...prev, [item.id]: !revealed }))
                    }
                    className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-lg border border-[var(--color-border-hairline)] text-xs font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)] cursor-pointer"
                  >
                    {revealed ? (
                      <>
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                        <span>Ukryj propozycję odpowiedzi</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4" aria-hidden="true" />
                        <span>Pokaż propozycję odpowiedzi</span>
                      </>
                    )}
                  </button>
                  {revealed && (
                    <div className={`rounded-lg border border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)] p-4 leading-relaxed ${fontClass}`}>
                      {item.reflection}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {/* 7. Dokończ zdanie */}
        {activeTab === 'finish_sentence' && (
          <div className="space-y-6">
            <p className={`opacity-75 ${fontClass}`}>
              Możesz uzupełnić zdania wspólnie na tablicy albo ustnie. Wypowiedzi nie są zapisywane ani oceniane.
            </p>
            {(lesson.activities.finishSentences ?? []).map((item, idx) => {
              const revealed = Boolean(shownHints[item.id]);
              return (
                <section
                  key={item.id}
                  className="border-t border-[var(--color-border-hairline)] pt-5 first:border-t-0 first:pt-0 space-y-3"
                >
                  <label
                    htmlFor={`finish-${item.id}`}
                    className={`block font-serif font-semibold leading-snug ${largerFont ? 'text-xl' : 'text-lg'}`}
                  >
                    {idx + 1}. {item.stem}
                  </label>
                  <input
                    id={`finish-${item.id}`}
                    type="text"
                    value={finishInputs[item.id] ?? ''}
                    onChange={(e) =>
                      setFinishInputs((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Wpisz lub powiedz swoją propozycję dokończenia…"
                    className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] ${fontClass}`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShownHints((prev) => ({ ...prev, [item.id]: !revealed }))
                    }
                    className="inline-flex items-center gap-2 min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--color-border-hairline)] text-xs font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)] cursor-pointer"
                  >
                    {revealed ? 'Ukryj przykład' : 'Pokaż przykładowe dokończenie'}
                  </button>
                  {revealed && (
                    <p className={`rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] p-3 ${fontClass}`}>
                      <span className="font-semibold">{item.stem}</span> {item.exampleCompletion}
                    </p>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
