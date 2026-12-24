import { FormEvent, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, RotateCcw, Save, Sparkles } from 'lucide-react';
import {
  CURRICULUM_LABELS,
  ClassCurriculumProfile,
  CurriculumChoice,
  DIFFICULTY_LABELS,
  DifficultyLevel,
  GRADE_LEVELS,
  GradeLevel,
  LESSON_TYPE_LABELS,
  LessonSettings,
  LessonType,
  PRIVACY_AI_WARNING_TEXT,
  RESOURCE_OPTIONS,
  ResourceOption,
  TRANSITION_NOTICE_TEXT,
  VERIFY_CURRICULUM_TEXT,
  WORK_FORM_LABELS,
  WorkForm,
} from '../types/lesson';
import { getAgeGroup } from '../utils/lessonUtils';
import {
  PII_DETECTOR_DISCLAIMER,
  scanTextForPotentialPii,
} from '../utils/privacyCheck';

interface LessonSettingsFormProps {
  settings: LessonSettings;
  classProfiles: Partial<Record<GradeLevel, ClassCurriculumProfile>>;
  aiAvailable: boolean | null;
  isGenerating: boolean;
  generationError: string | null;
  generationSuccess: string | null;
  onChange: (next: LessonSettings) => void;
  onSelectGrade: (grade: GradeLevel) => void;
  onSaveClassProfile: (grade: GradeLevel) => void;
  onApplySettings: () => void;
  onGenerateAI: () => void;
  onLoadDemo: () => void;
  onClearForm: () => void;
}

const PRESET_DURATIONS = [30, 45, 60];

export function LessonSettingsForm({
  settings,
  classProfiles,
  aiAvailable,
  isGenerating,
  generationError,
  generationSuccess,
  onChange,
  onSelectGrade,
  onSaveClassProfile,
  onApplySettings,
  onGenerateAI,
  onLoadDemo,
  onClearForm,
}: LessonSettingsFormProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [profileSavedNotice, setProfileSavedNotice] = useState<string | null>(null);
  const [customDuration, setCustomDuration] = useState(
    !PRESET_DURATIONS.includes(settings.durationMinutes)
  );

  const ageGroup = getAgeGroup(settings.grade);
  const hasSavedProfile = Boolean(classProfiles[settings.grade]);
  const piiScan = scanTextForPotentialPii([
    { label: 'Temat lekcji', value: settings.topic },
    { label: 'Nazwa programu', value: settings.programName },
    { label: 'Tytuł i numer podręcznika', value: settings.textbookTitleAndNumber },
    { label: 'Notatki diecezjalne', value: settings.dioceseNotes },
    { label: 'Fragment wymagań', value: settings.curriculumExcerpt },
    { label: 'Własne uwagi katechety', value: settings.teacherRemarks },
    { label: 'Inne pomoce', value: settings.otherResources },
  ]);

  const toggleResource = (res: ResourceOption) => {
    const exists = settings.resources.includes(res);
    const nextResources = exists
      ? settings.resources.filter((r) => r !== res)
      : [...settings.resources, res];
    onChange({ ...settings, resources: nextResources });
  };

  const handleSaveProfileClick = () => {
    onSaveClassProfile(settings.grade);
    setProfileSavedNotice(`Zapisano ustawienia podstawy, programu i podręcznika dla klasy ${settings.grade}.`);
    setTimeout(() => setProfileSavedNotice(null), 3500);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onApplySettings();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--color-border-hairline)] pb-6">
        <div className="space-y-1.5">
          <h1 className="font-serif text-3xl font-semibold text-[var(--color-ink)]">
            Ustawienia lekcji
          </h1>
          <p className="text-sm text-[var(--color-ink-muted)] max-w-[65ch]">
            Określ klasę, temat, czas, tryb pracy oraz zapisz ustawienia podstawy programowej, podręcznika i własnych notatek diecezjalnych osobno dla każdej klasy.
          </p>
        </div>
        <button
          type="button"
          onClick={onLoadDemo}
          className="px-4 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
        >
          Wczytaj lekcję pokazową (klasa IV)
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-8">
          <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-6">
            <h2 className="font-serif text-xl font-semibold text-[var(--color-ink)]">
              Podstawowe informacje
            </h2>

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="block text-sm font-medium text-[var(--color-ink)]">
                  Klasa szkoły podstawowej
                </span>
                {hasSavedProfile && (
                  <span className="text-xs text-[var(--color-sage-ink)] font-medium">
                    Klasa {settings.grade} ma zapisane własne ustawienia podstawy i podręcznika
                  </span>
                )}
              </div>
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="Wybór klasy od I do VIII"
              >
                {GRADE_LEVELS.map((grade: GradeLevel) => {
                  const active = settings.grade === grade;
                  const saved = Boolean(classProfiles[grade]);
                  return (
                    <button
                      key={grade}
                      type="button"
                      onClick={() => onSelectGrade(grade)}
                      aria-pressed={active}
                      className={`min-w-[52px] min-h-[44px] px-3 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer border whitespace-nowrap ${
                        active
                          ? 'bg-[var(--color-accent)] text-white border-[var(--color-accent)]'
                          : saved
                          ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent)] border-[var(--color-accent)]/40 hover:bg-[var(--color-surface-subtle)]'
                          : 'bg-[var(--color-surface)] text-[var(--color-ink)] border-[var(--color-border-hairline)] hover:bg-[var(--color-surface-subtle)]'
                      }`}
                    >
                      {grade}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="lesson-topic"
                className="block text-sm font-medium text-[var(--color-ink)]"
              >
                Temat zajęć
              </label>
              <input
                id="lesson-topic"
                type="text"
                value={settings.topic}
                onChange={(e) => onChange({ ...settings, topic: e.target.value })}
                placeholder="np. Miłosierny Samarytanin – kto jest moim bliźnim?"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] text-sm placeholder:text-[var(--color-ink-muted)]/70"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label
                  htmlFor="school-year"
                  className="block text-sm font-medium text-[var(--color-ink)]"
                >
                  Rok szkolny
                </label>
                <input
                  id="school-year"
                  type="text"
                  value={settings.schoolYear}
                  onChange={(e) => onChange({ ...settings, schoolYear: e.target.value })}
                  placeholder="np. 2026/2027"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm tabular-nums"
                />
              </div>
              <div className="space-y-2">
                <label
                  htmlFor="lesson-date"
                  className="block text-sm font-medium text-[var(--color-ink)]"
                >
                  Planowana data lekcji (opcjonalnie)
                </label>
                <input
                  id="lesson-date"
                  type="date"
                  value={settings.lessonDate}
                  onChange={(e) => onChange({ ...settings, lessonDate: e.target.value })}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="block text-sm font-medium text-[var(--color-ink)]">
                Czas trwania lekcji (minuty)
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {PRESET_DURATIONS.map((minutes) => {
                  const active = !customDuration && settings.durationMinutes === minutes;
                  return (
                    <button
                      key={minutes}
                      type="button"
                      onClick={() => {
                        setCustomDuration(false);
                        onChange({ ...settings, durationMinutes: minutes });
                      }}
                      aria-pressed={active}
                      className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold border cursor-pointer transition-colors tabular-nums whitespace-nowrap ${
                        active
                          ? 'bg-[var(--color-accent)] text-white border-[var(--color-accent)]'
                          : 'bg-[var(--color-surface)] text-[var(--color-ink)] border-[var(--color-border-hairline)] hover:bg-[var(--color-surface-subtle)]'
                      }`}
                    >
                      {minutes} min
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setCustomDuration(true)}
                  aria-pressed={customDuration}
                  className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium border cursor-pointer transition-colors whitespace-nowrap ${
                    customDuration
                      ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent)] border-[var(--color-accent)]'
                      : 'bg-[var(--color-surface)] text-[var(--color-ink)] border-[var(--color-border-hairline)] hover:bg-[var(--color-surface-subtle)]'
                  }`}
                >
                  Własny czas
                </button>
                {customDuration && (
                  <div className="flex items-center gap-2">
                    <label htmlFor="custom-duration" className="sr-only">
                      Wpisz własny czas lekcji w minutach
                    </label>
                    <input
                      id="custom-duration"
                      type="number"
                      min={15}
                      max={180}
                      value={settings.durationMinutes}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        onChange({
                          ...settings,
                          durationMinutes: Number.isFinite(val) ? val : 45,
                        });
                      }}
                      className="w-24 min-h-[44px] px-3 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm tabular-nums"
                    />
                    <span className="text-sm text-[var(--color-ink-muted)]">min</span>
                  </div>
                )}
              </div>
            </div>

            {/* Przełącznik Nauczanie indywidualne */}
            <label
              className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                settings.individualTeaching
                  ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)]'
                  : 'border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)]/50 hover:bg-[var(--color-surface-subtle)]'
              }`}
            >
              <input
                type="checkbox"
                checked={settings.individualTeaching}
                onChange={(e) => {
                  const enabled = e.target.checked;
                  onChange({
                    ...settings,
                    individualTeaching: enabled,
                    workForm: enabled ? 'nauczanie_indywidualne' : 'cala_klasa',
                  });
                }}
                className="mt-1 w-4 h-4 accent-[#1e3a5f]"
              />
              <div className="space-y-0.5">
                <span className="block text-sm font-semibold text-[var(--color-ink)]">
                  Tryb: Nauczanie indywidualne
                </span>
                <span className="block text-xs leading-relaxed text-[var(--color-ink-muted)]">
                  Gdy włączone, konspekt i propozycje zadań będą dostosowane do pracy z jednym uczniem — bez ćwiczeń wymagających podziału na grupy lub pary.
                </span>
              </div>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label
                  htmlFor="lesson-type"
                  className="block text-sm font-medium text-[var(--color-ink)]"
                >
                  Rodzaj lekcji
                </label>
                <select
                  id="lesson-type"
                  value={settings.lessonType}
                  onChange={(e) =>
                    onChange({ ...settings, lessonType: e.target.value as LessonType })
                  }
                  className="w-full min-h-[44px] px-3 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm text-[var(--color-ink)]"
                >
                  {(Object.keys(LESSON_TYPE_LABELS) as LessonType[]).map((key) => (
                    <option key={key} value={key}>
                      {LESSON_TYPE_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="work-form"
                  className="block text-sm font-medium text-[var(--color-ink)]"
                >
                  Forma pracy
                </label>
                <select
                  id="work-form"
                  disabled={settings.individualTeaching}
                  value={settings.workForm}
                  onChange={(e) =>
                    onChange({ ...settings, workForm: e.target.value as WorkForm })
                  }
                  className="w-full min-h-[44px] px-3 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm text-[var(--color-ink)] disabled:opacity-60"
                >
                  {(Object.keys(WORK_FORM_LABELS) as WorkForm[]).map((key) => (
                    <option key={key} value={key}>
                      {WORK_FORM_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="block text-sm font-medium text-[var(--color-ink)]">
                Poziom trudności
              </span>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(DIFFICULTY_LABELS) as DifficultyLevel[]).map((level) => {
                  const active = settings.difficulty === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => onChange({ ...settings, difficulty: level })}
                      aria-pressed={active}
                      className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium border cursor-pointer transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[var(--color-accent)] text-white border-[var(--color-accent)]'
                          : 'bg-[var(--color-surface)] text-[var(--color-ink)] border-[var(--color-border-hairline)] hover:bg-[var(--color-surface-subtle)]'
                      }`}
                    >
                      {DIFFICULTY_LABELS[level]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="block text-sm font-medium text-[var(--color-ink)]">
                Dostępne pomoce dydaktyczne
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {RESOURCE_OPTIONS.map((resource) => {
                  const checked = settings.resources.includes(resource);
                  return (
                    <label
                      key={resource}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-sm cursor-pointer min-h-[44px] transition-colors ${
                        checked
                          ? 'bg-[var(--color-accent-soft)] border-[var(--color-accent)] text-[var(--color-accent)] font-medium'
                          : 'bg-[var(--color-surface)] border-[var(--color-border-hairline)] text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleResource(resource)}
                        className="w-4 h-4 accent-[#1e3a5f]"
                      />
                      <span>{resource}</span>
                    </label>
                  );
                })}
              </div>
              {settings.resources.includes('inne') && (
                <div className="pt-1">
                  <label htmlFor="other-resources" className="sr-only">
                    Wpisz inne dostępne pomoce
                  </label>
                  <input
                    id="other-resources"
                    type="text"
                    value={settings.otherResources}
                    onChange={(e) =>
                      onChange({ ...settings, otherResources: e.target.value })
                    }
                    placeholder="Wpisz inne pomoce, np. ilustracje, kartony"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
                  />
                </div>
              )}
            </div>
          </section>

          <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-serif text-xl font-semibold text-[var(--color-ink)]">
                Podstawa programowa, podręcznik i diecezja (klasa {settings.grade})
              </h2>
              <button
                type="button"
                onClick={handleSaveProfileClick}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[var(--color-accent)] text-[var(--color-accent)] text-xs font-semibold hover:bg-[var(--color-accent-soft)] cursor-pointer min-h-[38px] whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Zapisz dla klasy {settings.grade}</span>
              </button>
            </div>

            {profileSavedNotice && (
              <div
                role="status"
                className="rounded-lg border border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--color-sage-ink)]"
              >
                {profileSavedNotice}
              </div>
            )}

            <div className="space-y-2.5">
              <span className="block text-sm font-medium text-[var(--color-ink)]">
                Wybór podstawy programowej
              </span>
              <div className="space-y-2" role="radiogroup" aria-label="Wybór podstawy programowej">
                {(Object.keys(CURRICULUM_LABELS) as CurriculumChoice[]).map((choice) => {
                  const selected = settings.curriculumChoice === choice;
                  return (
                    <label
                      key={choice}
                      className={`flex items-start gap-3 px-4 py-3 rounded-lg border text-sm cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[var(--color-accent-soft)] border-[var(--color-accent)] text-[var(--color-ink)] font-medium'
                          : 'bg-[var(--color-surface)] border-[var(--color-border-hairline)] text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="curriculum-choice"
                        checked={selected}
                        onChange={() => onChange({ ...settings, curriculumChoice: choice })}
                        className="mt-0.5 w-4 h-4 accent-[#1e3a5f]"
                      />
                      <span>{CURRICULUM_LABELS[choice]}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] p-4 space-y-2 text-sm leading-relaxed text-[var(--color-amber-ink)]">
              <p>{TRANSITION_NOTICE_TEXT}</p>
              <p className="font-medium">{VERIFY_CURRICULUM_TEXT}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label
                  htmlFor="program-name"
                  className="block text-sm font-medium text-[var(--color-ink)]"
                >
                  Nazwa programu nauczania
                </label>
                <input
                  id="program-name"
                  type="text"
                  value={settings.programName}
                  onChange={(e) => onChange({ ...settings, programName: e.target.value })}
                  placeholder="Wpisz nazwę programu używanego w szkole"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="textbook-title"
                  className="block text-sm font-medium text-[var(--color-ink)]"
                >
                  Tytuł i numer podręcznika
                </label>
                <input
                  id="textbook-title"
                  type="text"
                  value={settings.textbookTitleAndNumber}
                  onChange={(e) =>
                    onChange({ ...settings, textbookTitleAndNumber: e.target.value })
                  }
                  placeholder="np. tytuł, wydawnictwo, numer dopuszczenia"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="curriculum-excerpt"
                className="block text-sm font-medium text-[var(--color-ink)]"
              >
                Wymagania programowe, które chcesz zrealizować (wpisane przez Ciebie)
              </label>
              <textarea
                id="curriculum-excerpt"
                rows={3}
                value={settings.curriculumExcerpt}
                onChange={(e) =>
                  onChange({ ...settings, curriculumExcerpt: e.target.value })
                }
                placeholder="Wklej sprawdzoną treść wymagań z dokumentu. W konspekcie będzie oznaczona jako materiał wprowadzony przez użytkownika."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm leading-relaxed"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="diocese-notes"
                className="block text-sm font-medium text-[var(--color-ink)]"
              >
                Własne notatki dotyczące wskazań diecezji gliwickiej (opcjonalnie)
              </label>
              <textarea
                id="diocese-notes"
                rows={3}
                value={settings.dioceseNotes}
                onChange={(e) => onChange({ ...settings, dioceseNotes: e.target.value })}
                placeholder="Aplikacja nie wpisuje domyślnych wytycznych diecezjalnych bez ich weryfikacji. Możesz zanotować tutaj aktualne wskazania swojej diecezji."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm leading-relaxed"
              />
            </div>
          </section>

          <section className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-5">
            <h2 className="font-serif text-xl font-semibold text-[var(--color-ink)]">
              Materiał biblijny i uwagi katechety
            </h2>

            <div className="space-y-2">
              <label
                htmlFor="biblical-ref"
                className="block text-sm font-medium text-[var(--color-ink)]"
              >
                Odnośnik biblijny (księga, rozdział, wersety)
              </label>
              <input
                id="biblical-ref"
                type="text"
                value={settings.biblicalReference}
                onChange={(e) =>
                  onChange({ ...settings, biblicalReference: e.target.value })
                }
                placeholder="np. Łk 10,25–37"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="biblical-text"
                className="block text-sm font-medium text-[var(--color-ink)]"
              >
                Cytat biblijny (wklejony samodzielnie z posiadanego wydania)
              </label>
              <textarea
                id="biblical-text"
                rows={4}
                value={settings.pastedBiblicalText}
                onChange={(e) =>
                  onChange({ ...settings, pastedBiblicalText: e.target.value })
                }
                placeholder="Wklej dokładny tekst z wydania, z którego możesz korzystać. Bez wklejonego tekstu aplikacja używa wyłącznie oznaczonej parafrazy."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm leading-relaxed"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="teacher-remarks"
                className="block text-sm font-medium text-[var(--color-ink)]"
              >
                Własne uwagi katechety
              </label>
              <textarea
                id="teacher-remarks"
                rows={3}
                value={settings.teacherRemarks}
                onChange={(e) =>
                  onChange({ ...settings, teacherRemarks: e.target.value })
                }
                placeholder="Ogólne wskazówki dydaktyczne (bez imion, nazwisk i danych osobowych uczniów)"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm leading-relaxed"
              />
            </div>
          </section>
        </div>

        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-6">
          <div className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-4">
            <h2 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
              Wskazówki dla grupy: {ageGroup.title}
            </h2>
            <ul className="space-y-2 text-sm text-[var(--color-ink-muted)] list-disc pl-5 leading-relaxed">
              {ageGroup.guidelines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {settings.individualTeaching && (
              <p className="text-xs leading-relaxed text-[var(--color-accent)] border-t border-[var(--color-border-hairline)] pt-3">
                Włączono tryb nauczania indywidualnego: ćwiczenia zostaną opisane z myślą o jednym uczniu.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-6 space-y-4">
            <h2 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
              Działania
            </h2>

            <button
              type="submit"
              className="w-full min-h-[46px] px-4 py-2.5 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] transition-colors cursor-pointer"
            >
              Zastosuj ustawienia i otwórz konspekt
            </button>

            <div className="pt-3 border-t border-[var(--color-border-hairline)] space-y-3">
              <div className="rounded-lg border border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] p-3 text-xs leading-relaxed text-[var(--color-amber-ink)] space-y-1.5">
                <p className="font-semibold">{PRIVACY_AI_WARNING_TEXT}</p>
                <p>{PII_DETECTOR_DISCLAIMER}</p>
              </div>

              {piiScan.findings.length > 0 && (
                <div
                  role={piiScan.hasBlockingFindings ? 'alert' : 'status'}
                  className={`rounded-lg border p-3 text-xs leading-relaxed space-y-1 ${
                    piiScan.hasBlockingFindings
                      ? 'border-[var(--color-rose-border)] bg-[var(--color-rose-bg)] text-[var(--color-rose-ink)]'
                      : 'border-[var(--color-amber-border)] bg-[var(--color-amber-bg)] text-[var(--color-amber-ink)]'
                  }`}
                >
                  <p className="font-semibold">
                    {piiScan.hasBlockingFindings
                      ? 'Wysyłka do AI została zablokowana — wykryto potencjalny identyfikator:'
                      : 'Sprawdź treść przed wysłaniem do AI:'}
                  </p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {piiScan.findings.map((finding, idx) => (
                      <li key={`${finding.kind}-${idx}`}>
                        <strong>{finding.fieldLabel}:</strong> {finding.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <button
                type="button"
                onClick={onGenerateAI}
                disabled={isGenerating || aiAvailable === false || piiScan.hasBlockingFindings}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-lg border border-[var(--color-accent)] bg-[var(--color-surface)] text-[var(--color-accent)] text-sm font-semibold hover:bg-[var(--color-accent-soft)] disabled:opacity-55 disabled:cursor-not-allowed transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                    <span>Przygotowuję propozycję…</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Wygeneruj nowy konspekt (AI)</span>
                  </>
                )}
              </button>

              <p className="text-[11px] leading-relaxed text-[var(--color-ink-muted)]">
                Ograniczenia AI: wygenerowany szkic może zawierać błędy, nieistniejące źródła lub niepoprawne odwołania biblijne. Zawsze zweryfikuj materiał przed lekcją.
              </p>

              {aiAvailable === false && (
                <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
                  Program działa obecnie bez funkcji AI (brak skonfigurowanego serwera proxy z kluczem API). Skorzystaj z przycisku „Zastosuj ustawienia i otwórz konspekt” lub z lekcji pokazowej i edytuj wszystkie treści ręcznie.
                </p>
              )}

              {generationError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-[var(--color-rose-border)] bg-[var(--color-rose-bg)] p-3 text-xs leading-relaxed text-[var(--color-rose-ink)]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{generationError}</span>
                </div>
              )}

              {generationSuccess && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-lg border border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] p-3 text-xs leading-relaxed text-[var(--color-sage-ink)]"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{generationSuccess}</span>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[var(--color-border-hairline)]">
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="w-full min-h-[44px] px-4 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Wyczyść formularz</span>
                </button>
              ) : (
                <div className="space-y-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] p-3">
                  <p className="text-xs text-[var(--color-ink)]">
                    Wyczyścić pola formularza? Treść aktualnego konspektu pozostanie bez zmian.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClearForm();
                        setConfirmClear(false);
                      }}
                      className="flex-1 min-h-[38px] px-3 py-1.5 rounded-md bg-[var(--color-accent)] text-white text-xs font-semibold cursor-pointer"
                    >
                      Tak, wyczyść
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="flex-1 min-h-[38px] px-3 py-1.5 rounded-md border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-xs font-medium cursor-pointer"
                    >
                      Anuluj
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
}
