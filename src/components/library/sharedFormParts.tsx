import { AlertTriangle } from 'lucide-react';
import { GRADE_LEVELS, GradeLevel } from '../../types/lesson';
import {
  LIBRARY_STATUS_LABELS,
  LITURGICAL_SEASON_SUGGESTIONS,
  LibraryMaterialStatus,
  PRE_LESSON_CHECK_REMINDER,
  TEACHER_CHECKED_CONFIRMATION_TEXT,
} from '../../types/library';

interface GradeMultiSelectProps {
  selected: GradeLevel[];
  onChange: (next: GradeLevel[]) => void;
  label?: string;
}

export function GradeMultiSelect({
  selected,
  onChange,
  label = 'Klasa lub kilka klas (I–VIII)',
}: GradeMultiSelectProps) {
  const toggle = (grade: GradeLevel) => {
    const exists = selected.includes(grade);
    if (exists && selected.length === 1) return;
    onChange(
      exists
        ? selected.filter((g) => g !== grade)
        : GRADE_LEVELS.filter((g) => g === grade || selected.includes(g))
    );
  };

  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-semibold text-[var(--color-ink)]">
        {label}
      </span>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
        {GRADE_LEVELS.map((grade) => {
          const active = selected.includes(grade);
          return (
            <button
              key={grade}
              type="button"
              onClick={() => toggle(grade)}
              aria-pressed={active}
              className={`min-w-[42px] min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--color-accent)] text-white border-[var(--color-accent)]'
                  : 'bg-[var(--color-surface)] text-[var(--color-ink-muted)] border-[var(--color-border-hairline)] hover:text-[var(--color-ink)]'
              }`}
            >
              {grade}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface StatusSelectorProps {
  status: LibraryMaterialStatus;
  initialStatus?: LibraryMaterialStatus;
  needsRecheck?: boolean;
  confirmedChecked: boolean;
  onConfirmChange: (checked: boolean) => void;
  onStatusChange: (status: LibraryMaterialStatus) => void;
}

export function StatusSelector({
  status,
  initialStatus,
  needsRecheck,
  confirmedChecked,
  onConfirmChange,
  onStatusChange,
}: StatusSelectorProps) {
  const requiresConfirmation =
    status === 'sprawdzony_przez_katechete' &&
    initialStatus !== 'sprawdzony_przez_katechete';

  return (
    <div className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <label
          htmlFor="lib-material-status"
          className="text-xs font-semibold text-[var(--color-ink)]"
        >
          Status sprawdzenia materiału
        </label>
        <select
          id="lib-material-status"
          value={status}
          onChange={(e) => onStatusChange(e.target.value as LibraryMaterialStatus)}
          className="min-h-[40px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm font-medium text-[var(--color-ink)]"
        >
          {(Object.keys(LIBRARY_STATUS_LABELS) as LibraryMaterialStatus[]).map(
            (key) => (
              <option key={key} value={key}>
                {LIBRARY_STATUS_LABELS[key]}
              </option>
            )
          )}
        </select>
      </div>

      {needsRecheck && (
        <p className="text-xs font-medium text-[var(--color-amber-ink)]">
          Ten materiał był wcześniej sprawdzony, ale został zmieniony — wymaga ponownego sprawdzenia przed lekcją.
        </p>
      )}

      {requiresConfirmation && (
        <label className="flex items-start gap-2.5 rounded-lg border border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] p-3 text-xs leading-relaxed text-[var(--color-amber-ink)] cursor-pointer">
          <input
            type="checkbox"
            checked={confirmedChecked}
            onChange={(e) => onConfirmChange(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[var(--color-accent)] shrink-0"
          />
          <span>{TEACHER_CHECKED_CONFIRMATION_TEXT}</span>
        </label>
      )}

      <div className="flex items-start gap-2 text-xs text-[var(--color-ink-muted)] leading-relaxed">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{PRE_LESSON_CHECK_REMINDER}</span>
      </div>
    </div>
  );
}

interface KeywordsAndSeasonProps {
  keywordsText: string;
  onKeywordsTextChange: (val: string) => void;
  liturgicalSeason: string;
  onLiturgicalSeasonChange: (val: string) => void;
  idPrefix: string;
}

export function KeywordsAndSeasonFields({
  keywordsText,
  onKeywordsTextChange,
  liturgicalSeason,
  onLiturgicalSeasonChange,
  idPrefix,
}: KeywordsAndSeasonProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-1.5">
        <label
          htmlFor={`${idPrefix}-keywords`}
          className="block text-xs font-semibold text-[var(--color-ink)]"
        >
          Słowa kluczowe (oddzielone przecinkami)
        </label>
        <input
          id={`${idPrefix}-keywords`}
          type="text"
          value={keywordsText}
          onChange={(e) => onKeywordsTextChange(e.target.value)}
          placeholder="np. miłosierdzie, bliźni, przypowieść"
          className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
        />
      </div>
      <div className="space-y-1.5">
        <label
          htmlFor={`${idPrefix}-season`}
          className="block text-xs font-semibold text-[var(--color-ink)]"
        >
          Okres liturgiczny (opcjonalnie)
        </label>
        <input
          id={`${idPrefix}-season`}
          type="text"
          list={`${idPrefix}-seasons-list`}
          value={liturgicalSeason}
          onChange={(e) => onLiturgicalSeasonChange(e.target.value)}
          placeholder="np. Wielki Post, Adwent, Okres zwykły"
          className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
        />
        <datalist id={`${idPrefix}-seasons-list`}>
          {LITURGICAL_SEASON_SUGGESTIONS.map((season) => (
            <option key={season} value={season} />
          ))}
        </datalist>
      </div>
    </div>
  );
}

export function parseCommaKeywords(text: string): string[] {
  return text
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseLines(text: string): string[] {
  return text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}
