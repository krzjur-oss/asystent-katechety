import { useEffect, useRef, useState } from 'react';
import { BookOpen, Info, Presentation } from 'lucide-react';
import {
  DEFAULT_SCHOOL_YEAR,
  DEMO_BIBLICAL_LIBRARY,
  DEMO_DOCTRINAL_SOURCES,
  DEMO_LESSON,
  DEMO_SETTINGS,
  createEmptySettings,
} from './data/demoLesson';
import {
  BiblicalEntry,
  ClassCurriculumProfile,
  DoctrinalSource,
  GradeLevel,
  LessonPlan,
  LessonSettings,
  VERIFY_LESSON_TEXT,
  createEmptyAdaptationChecklist,
  createEmptyReviewChecklist,
} from './types/lesson';
import { applyReviewInvalidationOnEdit } from './utils/doctrinalChecks';
import { clearAllAppLocalData, dbGetWithMigration, dbSet } from './utils/db';
import { rescaleStageMinutes, triggerFileDownload } from './utils/lessonUtils';
import { TeacherLibraryData } from './types/library';
import { createDemoTeacherLibrary } from './utils/libraryUtils';
import { HomeView } from './components/HomeView';
import { LessonSettingsForm } from './components/LessonSettingsForm';
import { LessonPlanView } from './components/LessonPlanView';
import { ActivitiesView } from './components/ActivitiesView';
import { MaterialsView } from './components/MaterialsView';
import { PresentationMode } from './components/PresentationMode';
import { GuideModal } from './components/GuideModal';
import { VersionModal } from './components/VersionModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { APP_VERSION, hasBeenUpdatedSince } from './data/appVersion';
import { useAppUpdate } from './hooks/useAppUpdate';

type AppTab = 'start' | 'ustawienia' | 'konspekt' | 'quizy' | 'materialy';

const STORAGE_KEY_SETTINGS = 'katecheza_szkola_settings_v2';
const STORAGE_KEY_LESSON = 'katecheza_szkola_lesson_v2';
const STORAGE_KEY_PROFILES = 'katecheza_szkola_class_profiles_v1';
const STORAGE_KEY_SAVED_LESSONS = 'katecheza_szkola_saved_lessons_v1';
const STORAGE_KEY_BIBLICAL = 'katecheza_szkola_biblical_lib_v1';
const STORAGE_KEY_DOCTRINAL_SOURCES = 'katecheza_szkola_doctrinal_sources_v1';
const STORAGE_KEY_TEACHER_LIBRARY = 'katecheza_szkola_teacher_library_v1';
const STORAGE_KEY_LAST_SEEN_VERSION = 'katecheza_szkola_last_seen_version_v1';

const NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'start', label: 'Start' },
  { id: 'ustawienia', label: 'Ustawienia' },
  { id: 'konspekt', label: 'Konspekt' },
  { id: 'quizy', label: 'Quizy' },
  { id: 'materialy', label: 'Materiały' },
];

function loadSaved<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed !== null && parsed !== undefined ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function sanitizeImageUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return DEMO_LESSON.imageUrl;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/src/assets/')) return `.${trimmed}`;
  if (trimmed.startsWith('./src/assets/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return parsed.href;
  } catch {
    return DEMO_LESSON.imageUrl;
  }
  return DEMO_LESSON.imageUrl;
}

function hydrateLesson(raw: Partial<LessonPlan>): LessonPlan {
  return {
    ...DEMO_LESSON,
    ...raw,
    schoolYear: raw.schoolYear ?? DEFAULT_SCHOOL_YEAR,
    lessonDate: raw.lessonDate ?? '',
    individualTeaching: Boolean(raw.individualTeaching),
    imageUrl: sanitizeImageUrl(raw.imageUrl),
    biblicalQuotePasted: raw.biblicalQuotePasted ?? '',
    postLessonReflection: raw.postLessonReflection ?? '',
    adaptationChecklist: {
      ...createEmptyAdaptationChecklist(),
      ...(raw.adaptationChecklist ?? {}),
    },
    reviewStatus: raw.reviewStatus ?? 'wersja_robocza',
    reviewVersion:
      typeof raw.reviewVersion === 'number' && Number.isFinite(raw.reviewVersion) && raw.reviewVersion >= 1
        ? raw.reviewVersion
        : 1,
    lastReviewedAt: raw.lastReviewedAt,
    reviewChecklist: {
      ...createEmptyReviewChecklist(),
      ...(raw.reviewChecklist ?? {}),
    },
    reviewHistory: Array.isArray(raw.reviewHistory) ? raw.reviewHistory : [],
    doctrinalClaims: Array.isArray(raw.doctrinalClaims) ? raw.doctrinalClaims : [],
    activities: {
      ...DEMO_LESSON.activities,
      ...(raw.activities ?? {}),
      heroScenarios:
        raw.activities?.heroScenarios?.length
          ? raw.activities.heroScenarios
          : DEMO_LESSON.activities.heroScenarios,
      finishSentences:
        raw.activities?.finishSentences?.length
          ? raw.activities.finishSentences
          : DEMO_LESSON.activities.finishSentences,
    },
  };
}

function hydrateSettings(raw: Partial<LessonSettings>): LessonSettings {
  return {
    ...DEMO_SETTINGS,
    ...raw,
    individualTeaching: Boolean(raw.individualTeaching),
    schoolYear: raw.schoolYear ?? DEFAULT_SCHOOL_YEAR,
    lessonDate: raw.lessonDate ?? '',
    programName: raw.programName ?? '',
    textbookTitleAndNumber: raw.textbookTitleAndNumber ?? '',
    dioceseNotes: raw.dioceseNotes ?? '',
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('start');
  const [settings, setSettings] = useState<LessonSettings>(() =>
    hydrateSettings(loadSaved<Partial<LessonSettings>>(STORAGE_KEY_SETTINGS, DEMO_SETTINGS))
  );
  const [lesson, setLesson] = useState<LessonPlan>(() =>
    hydrateLesson(loadSaved<Partial<LessonPlan>>(STORAGE_KEY_LESSON, DEMO_LESSON))
  );
  const [classProfiles, setClassProfiles] = useState<
    Partial<Record<GradeLevel, ClassCurriculumProfile>>
  >(() => loadSaved(STORAGE_KEY_PROFILES, {}));
  const [savedLessons, setSavedLessons] = useState<LessonPlan[]>(() => {
    const raw = loadSaved<LessonPlan[]>(STORAGE_KEY_SAVED_LESSONS, [DEMO_LESSON]);
    return Array.isArray(raw) && raw.length > 0 ? raw.map(hydrateLesson) : [DEMO_LESSON];
  });
  const [biblicalLibrary, setBiblicalLibrary] = useState<BiblicalEntry[]>(() => {
    const raw = loadSaved<BiblicalEntry[]>(STORAGE_KEY_BIBLICAL, DEMO_BIBLICAL_LIBRARY);
    return Array.isArray(raw) && raw.length > 0 ? raw : DEMO_BIBLICAL_LIBRARY;
  });
  const [doctrinalSources, setDoctrinalSources] = useState<DoctrinalSource[]>(() => {
    const raw = loadSaved<DoctrinalSource[]>(
      STORAGE_KEY_DOCTRINAL_SOURCES,
      DEMO_DOCTRINAL_SOURCES
    );
    return Array.isArray(raw) ? raw : DEMO_DOCTRINAL_SOURCES;
  });
  const [teacherLibrary, setTeacherLibrary] = useState<TeacherLibraryData>(() => {
    const raw = loadSaved<TeacherLibraryData | null>(STORAGE_KEY_TEACHER_LIBRARY, null);
    if (raw && typeof raw === 'object' && Array.isArray(raw.lessons)) {
      return raw;
    }
    return createDemoTeacherLibrary();
  });

  const [lessonSubView, setLessonSubView] = useState<'konspekt' | 'zgodnosc'>('konspekt');
  const [presentationOpen, setPresentationOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [versionModalOpen, setVersionModalOpen] = useState(false);
  const [updatedFromVersion, setUpdatedFromVersion] = useState<string | null>(null);
  const [versionModalHighlightFrom, setVersionModalHighlightFrom] = useState<string | null>(null);
  const appUpdate = useAppUpdate();
  const dbHydratedRef = useRef(false);

  const persistSetting = <T,>(dbKey: string, legacyKey: string, value: T) => {
    void dbSet(dbKey, value).then((ok) => {
      if (!ok) {
        try {
          window.localStorage.setItem(legacyKey, JSON.stringify(value));
        } catch {
          // brak dostępu do localStorage
        }
      }
    });
  };

  useEffect(() => {
    let active = true;
    (async () => {
      const [
        dbSettings,
        dbLesson,
        dbProfiles,
        dbSavedLessons,
        dbBiblical,
        dbSources,
        dbTeacherLib,
        dbLastSeenVersion,
      ] = await Promise.all([
        dbGetWithMigration<Partial<LessonSettings>>(
          'settings',
          STORAGE_KEY_SETTINGS,
          DEMO_SETTINGS
        ),
        dbGetWithMigration<Partial<LessonPlan>>(
          'lesson',
          STORAGE_KEY_LESSON,
          DEMO_LESSON
        ),
        dbGetWithMigration<Partial<Record<GradeLevel, ClassCurriculumProfile>>>(
          'classProfiles',
          STORAGE_KEY_PROFILES,
          {}
        ),
        dbGetWithMigration<LessonPlan[]>(
          'savedLessons',
          STORAGE_KEY_SAVED_LESSONS,
          [DEMO_LESSON]
        ),
        dbGetWithMigration<BiblicalEntry[]>(
          'biblicalLibrary',
          STORAGE_KEY_BIBLICAL,
          DEMO_BIBLICAL_LIBRARY
        ),
        dbGetWithMigration<DoctrinalSource[]>(
          'doctrinalSources',
          STORAGE_KEY_DOCTRINAL_SOURCES,
          DEMO_DOCTRINAL_SOURCES
        ),
        dbGetWithMigration<TeacherLibraryData>(
          'teacherLibrary',
          STORAGE_KEY_TEACHER_LIBRARY,
          createDemoTeacherLibrary()
        ),
        dbGetWithMigration<string>(
          'lastSeenVersion',
          STORAGE_KEY_LAST_SEEN_VERSION,
          ''
        ),
      ]);

      if (!active) return;
      setSettings(hydrateSettings(dbSettings));
      setLesson(hydrateLesson(dbLesson));
      setClassProfiles(dbProfiles && typeof dbProfiles === 'object' ? dbProfiles : {});
      setSavedLessons(
        Array.isArray(dbSavedLessons) && dbSavedLessons.length > 0
          ? dbSavedLessons.map(hydrateLesson)
          : [DEMO_LESSON]
      );
      setBiblicalLibrary(
        Array.isArray(dbBiblical) && dbBiblical.length > 0
          ? dbBiblical
          : DEMO_BIBLICAL_LIBRARY
      );
      setDoctrinalSources(
        Array.isArray(dbSources) ? dbSources : DEMO_DOCTRINAL_SOURCES
      );
      if (dbTeacherLib && typeof dbTeacherLib === 'object' && Array.isArray(dbTeacherLib.lessons)) {
        setTeacherLibrary(dbTeacherLib);
      }
      const normalizedSeen =
        typeof dbLastSeenVersion === 'string' ? dbLastSeenVersion.trim() : '';
      if (!normalizedSeen) {
        persistSetting('lastSeenVersion', STORAGE_KEY_LAST_SEEN_VERSION, APP_VERSION);
      } else if (hasBeenUpdatedSince(normalizedSeen, APP_VERSION)) {
        setUpdatedFromVersion(normalizedSeen);
      }
      dbHydratedRef.current = true;
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!dbHydratedRef.current) return;
    persistSetting('settings', STORAGE_KEY_SETTINGS, settings);
  }, [settings]);

  useEffect(() => {
    if (!dbHydratedRef.current) return;
    persistSetting('lesson', STORAGE_KEY_LESSON, lesson);
  }, [lesson]);

  useEffect(() => {
    if (!dbHydratedRef.current) return;
    persistSetting('classProfiles', STORAGE_KEY_PROFILES, classProfiles);
  }, [classProfiles]);

  useEffect(() => {
    if (!dbHydratedRef.current) return;
    persistSetting('savedLessons', STORAGE_KEY_SAVED_LESSONS, savedLessons);
  }, [savedLessons]);

  useEffect(() => {
    if (!dbHydratedRef.current) return;
    persistSetting('biblicalLibrary', STORAGE_KEY_BIBLICAL, biblicalLibrary);
  }, [biblicalLibrary]);

  useEffect(() => {
    if (!dbHydratedRef.current) return;
    persistSetting(
      'doctrinalSources',
      STORAGE_KEY_DOCTRINAL_SOURCES,
      doctrinalSources
    );
  }, [doctrinalSources]);

  useEffect(() => {
    if (!dbHydratedRef.current) return;
    persistSetting('teacherLibrary', STORAGE_KEY_TEACHER_LIBRARY, teacherLibrary);
  }, [teacherLibrary]);

  const handleAcknowledgeUpdatedVersion = () => {
    setUpdatedFromVersion(null);
    persistSetting('lastSeenVersion', STORAGE_KEY_LAST_SEEN_VERSION, APP_VERSION);
  };

  const handleOpenChangelogFromBanner = () => {
    setVersionModalHighlightFrom(updatedFromVersion);
    setUpdatedFromVersion(null);
    persistSetting('lastSeenVersion', STORAGE_KEY_LAST_SEEN_VERSION, APP_VERSION);
    setVersionModalOpen(true);
  };

  const handleOpenVersionModal = () => {
    setVersionModalHighlightFrom(null);
    setVersionModalOpen(true);
  };

  const navigate = (tab: AppTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectGrade = (grade: GradeLevel) => {
    const profile = classProfiles[grade];
    if (profile) {
      setSettings((prev) => ({
        ...prev,
        grade,
        curriculumChoice: profile.curriculumChoice,
        programName: profile.programName,
        textbookTitleAndNumber: profile.textbookTitleAndNumber,
        curriculumExcerpt: profile.curriculumExcerpt,
        dioceseNotes: profile.dioceseNotes,
      }));
    } else {
      setSettings((prev) => ({ ...prev, grade }));
    }
  };

  const handleSaveClassProfile = (grade: GradeLevel) => {
    setClassProfiles((prev) => ({
      ...prev,
      [grade]: {
        curriculumChoice: settings.curriculumChoice,
        programName: settings.programName,
        textbookTitleAndNumber: settings.textbookTitleAndNumber,
        curriculumExcerpt: settings.curriculumExcerpt,
        dioceseNotes: settings.dioceseNotes,
      },
    }));
  };

  const saveLessonIntoLibrary = (target: LessonPlan) => {
    const stamped: LessonPlan = { ...target, savedAt: new Date().toISOString() };
    setSavedLessons((prev) => {
      const idx = prev.findIndex((item) => item.id === stamped.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = stamped;
        return next;
      }
      return [stamped, ...prev];
    });
  };

  const handleDuplicateLesson = (target: LessonPlan) => {
    const copy: LessonPlan = {
      ...target,
      id: `copy-${Date.now()}`,
      title: `${target.title} (kopia)`,
      savedAt: new Date().toISOString(),
    };
    setSavedLessons((prev) => [copy, ...prev]);
  };

  const handleLoadDemo = () => {
    setSettings(DEMO_SETTINGS);
    setLesson(DEMO_LESSON);
    navigate('konspekt');
  };

  const handleUpdateLesson = (next: LessonPlan) => {
    setLesson((prev) => applyReviewInvalidationOnEdit(prev, next, doctrinalSources));
  };

  const handleAddSource = (source: DoctrinalSource) => {
    setDoctrinalSources((prev) => [source, ...prev]);
  };

  const handleUpdateSource = (source: DoctrinalSource) => {
    setDoctrinalSources((prev) => prev.map((item) => (item.id === source.id ? source : item)));
  };

  const handleDeleteSource = (id: string) => {
    setDoctrinalSources((prev) => prev.filter((item) => item.id !== id));
  };

  const handleApplySettings = () => {
    const resourceMaterials = [
      ...settings.resources.filter((r) => r !== 'inne'),
      ...(settings.resources.includes('inne') && settings.otherResources.trim()
        ? [settings.otherResources.trim()]
        : []),
    ];

    const updatedStages = rescaleStageMinutes(lesson.stages, settings.durationMinutes);
    setLesson((prev) =>
      applyReviewInvalidationOnEdit(
        prev,
        {
          ...prev,
          grade: settings.grade,
          title: settings.topic.trim() || prev.title,
          durationMinutes: settings.durationMinutes,
          schoolYear: settings.schoolYear.trim() || DEFAULT_SCHOOL_YEAR,
          lessonDate: settings.lessonDate,
          individualTeaching: settings.individualTeaching,
          biblicalReference: settings.biblicalReference.trim() || prev.biblicalReference,
          biblicalQuotePasted: settings.pastedBiblicalText.trim() || prev.biblicalQuotePasted,
          materials: resourceMaterials.length > 0 ? resourceMaterials : prev.materials,
          teacherNotes: settings.teacherRemarks.trim()
            ? settings.teacherRemarks
            : prev.teacherNotes,
          stages: updatedStages,
          source: prev.source === 'demo' ? 'demo' : 'manual',
        },
        doctrinalSources
      )
    );
    setLessonSubView('konspekt');
    navigate('konspekt');
  };

  const handleUseBiblicalEntry = (entry: BiblicalEntry) => {
    setLesson((prev) =>
      applyReviewInvalidationOnEdit(
        prev,
        {
          ...prev,
          biblicalReference: entry.reference,
          biblicalQuotePasted: entry.quotePasted || prev.biblicalQuotePasted,
          biblicalParaphrase: entry.paraphrase || prev.biblicalParaphrase,
          churchTeachingNote: entry.commentary || prev.churchTeachingNote,
          discussionQuestions:
            entry.guidingQuestions.length > 0
              ? entry.guidingQuestions
              : prev.discussionQuestions,
        },
        doctrinalSources
      )
    );
    setSettings((prev) => ({
      ...prev,
      biblicalReference: entry.reference,
      pastedBiblicalText: entry.quotePasted || prev.pastedBiblicalText,
    }));
    setLessonSubView('konspekt');
    navigate('konspekt');
  };

  const handleClearForm = () => {
    setSettings(createEmptySettings());
  };

  const handleClearFormAndReset = () => {
    setSettings(createEmptySettings());
    navigate('ustawienia');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-canvas)] text-[var(--color-ink)]">
      <a
        href="#glowna-tresc"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[var(--color-accent)] focus:text-white"
      >
        Przejdź do głównej treści
      </a>

      {/* Trzystrefowy górny pasek nawigacji */}
      <header className="no-print border-b border-[var(--color-border-hairline)] bg-[var(--color-surface)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigate('start')}
            className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-[var(--color-ink)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Katecheza w szkole
          </button>

          <nav
            aria-label="Nawigacja główna"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[var(--color-accent)] text-[var(--color-ink)] font-semibold'
                      : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:border-[var(--color-border-hairline)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setPresentationOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <Presentation className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Pokaż uczniom</span>
          </button>
        </div>

        {/* Kompaktowa nawigacja mobilna */}
        <nav
          aria-label="Nawigacja mobilna"
          className="md:hidden border-t border-[var(--color-border-hairline)] bg-[var(--color-surface)] px-2 py-1.5 flex items-center justify-around gap-1 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`px-2.5 py-2 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer min-h-[38px] ${
                  active
                    ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent)] font-semibold'
                    : 'text-[var(--color-ink-muted)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main
        id="glowna-tresc"
        className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10"
      >
        {appUpdate.updateAvailable && !appUpdate.updateDismissed && (
          <div
            role="status"
            className="no-print mb-6 rounded-xl border border-[var(--color-sage-border)] bg-[var(--color-sage-bg)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <Info
                className="w-5 h-5 text-[var(--color-sage-ink)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1 text-sm leading-relaxed">
                <p className="font-semibold text-[var(--color-sage-ink)]">
                  Dostępna jest nowa wersja aplikacji
                </p>
                <p className="text-[var(--color-ink)]">
                  Odśwież stronę, aby wczytać aktualizację. Zapisane lokalnie konspekty i biblioteka materiałów pozostaną nienaruszone.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={appUpdate.applyUpdate}
                className="px-4 py-2 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
              >
                Odśwież teraz
              </button>
              <button
                type="button"
                onClick={appUpdate.dismissUpdateBanner}
                className="px-4 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
              >
                Później
              </button>
            </div>
          </div>
        )}

        {updatedFromVersion && (
          <div
            role="status"
            className="no-print mb-6 rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <Info
                className="w-5 h-5 text-[var(--color-accent)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1 text-sm leading-relaxed">
                <p className="font-semibold text-[var(--color-ink)]">
                  Aplikacja została zaktualizowana z wersji {updatedFromVersion} do {APP_VERSION}
                </p>
                <p className="text-[var(--color-ink-muted)]">
                  Możesz sprawdzić listę zmian i nowości w oknie historii wersji.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={handleOpenChangelogFromBanner}
                className="px-4 py-2 rounded-lg bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
              >
                Zobacz zmiany
              </button>
              <button
                type="button"
                onClick={handleAcknowledgeUpdatedVersion}
                className="px-4 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-accent-soft)] transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
              >
                Rozumiem
              </button>
            </div>
          </div>
        )}

        {activeTab === 'start' && (
          <HomeView
            activeLesson={lesson}
            savedCount={savedLessons.length}
            onGoToSettings={() => navigate('ustawienia')}
            onOpenLessonPlan={() => navigate('konspekt')}
            onOpenQuiz={() => navigate('quizy')}
            onOpenMaterials={() => navigate('materialy')}
            onLoadDemo={handleLoadDemo}
            onStartPresentation={() => setPresentationOpen(true)}
            onOpenGuide={() => setGuideOpen(true)}
          />
        )}

        {activeTab === 'ustawienia' && (
          <LessonSettingsForm
            settings={settings}
            classProfiles={classProfiles}
            onChange={setSettings}
            onSelectGrade={handleSelectGrade}
            onSaveClassProfile={handleSaveClassProfile}
            onApplySettings={handleApplySettings}
            onLoadDemo={handleLoadDemo}
            onClearForm={handleClearForm}
          />
        )}

        {activeTab === 'konspekt' && (
          <LessonPlanView
            lesson={lesson}
            settings={settings}
            sources={doctrinalSources}
            initialSubView={lessonSubView}
            onChangeSubView={setLessonSubView}
            onUpdateLesson={handleUpdateLesson}
            onAddSource={handleAddSource}
            onUpdateSource={handleUpdateSource}
            onDeleteSource={handleDeleteSource}
            onSaveToMaterials={() => saveLessonIntoLibrary(lesson)}
            onDuplicateCurrent={() => handleDuplicateLesson(lesson)}
            onClearFormAndReset={handleClearFormAndReset}
            onStartPresentation={() => setPresentationOpen(true)}
            onGoToSettings={() => navigate('ustawienia')}
          />
        )}

        {activeTab === 'quizy' && (
          <ActivitiesView
            lesson={lesson}
            onStartPresentation={() => setPresentationOpen(true)}
          />
        )}

        {activeTab === 'materialy' && (
          <MaterialsView
            activeLesson={lesson}
            settings={settings}
            savedLessons={savedLessons}
            biblicalLibrary={biblicalLibrary}
            teacherLibrary={teacherLibrary}
            onChangeTeacherLibrary={setTeacherLibrary}
            onSaveCurrentLesson={() => saveLessonIntoLibrary(lesson)}
            onOpenLesson={(target) => {
              setLesson(hydrateLesson(target));
              navigate('konspekt');
            }}
            onPresentLesson={(target) => {
              setLesson(hydrateLesson(target));
              setPresentationOpen(true);
            }}
            onDuplicateLesson={handleDuplicateLesson}
            onDeleteLesson={(id) =>
              setSavedLessons((prev) => prev.filter((item) => item.id !== id))
            }
            onImportLesson={(imported) => {
              const hydrated = hydrateLesson(imported);
              setSavedLessons((prev) => [hydrated, ...prev]);
              setLesson(hydrated);
            }}
            onSaveBiblicalEntry={(entry) =>
              setBiblicalLibrary((prev) => [entry, ...prev])
            }
            onDeleteBiblicalEntry={(id) =>
              setBiblicalLibrary((prev) => prev.filter((e) => e.id !== id))
            }
            onUseBiblicalEntryInLesson={handleUseBiblicalEntry}
          />
        )}
      </main>

      <footer className="no-print border-t border-[var(--color-border-hairline)] bg-[var(--color-surface)] mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[var(--color-ink-muted)]">
          <div className="flex items-center gap-2">
            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              Katecheza w szkole – asystent katechety · {VERIFY_LESSON_TEXT}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <PWAInstallButton />
            <button
              type="button"
              onClick={handleOpenVersionModal}
              className="text-left sm:text-right font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-accent)] hover:underline cursor-pointer whitespace-nowrap tabular-nums"
            >
              Wersja {APP_VERSION} · Zmiany
            </button>
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="text-left sm:text-right font-medium text-[var(--color-accent)] hover:underline cursor-pointer whitespace-nowrap"
            >
              Instrukcja obsługi i prywatność
            </button>
          </div>
        </div>
      </footer>

      {presentationOpen && (
        <PresentationMode
          lesson={lesson}
          onExit={() => setPresentationOpen(false)}
          onOpenReview={() => {
            setPresentationOpen(false);
            setLessonSubView('zgodnosc');
            navigate('konspekt');
          }}
        />
      )}

      {guideOpen && (
        <GuideModal
          onExportLibraryBackup={() => {
            const payload: TeacherLibraryData = {
              ...teacherLibrary,
              schemaVersion: 1,
              exportedAt: new Date().toISOString(),
            };
            const dateStamp = new Date().toISOString().slice(0, 10);
            triggerFileDownload(
              `biblioteka-katechetyczna-${dateStamp}.json`,
              JSON.stringify(payload, null, 2),
              'application/json;charset=utf-8'
            );
          }}
          onClearAllLocalData={async () => {
            await clearAllAppLocalData();
            setSettings(DEMO_SETTINGS);
            setLesson(DEMO_LESSON);
            setClassProfiles({});
            setSavedLessons([DEMO_LESSON]);
            setBiblicalLibrary(DEMO_BIBLICAL_LIBRARY);
            setDoctrinalSources(DEMO_DOCTRINAL_SOURCES);
            setTeacherLibrary(createDemoTeacherLibrary());
            setUpdatedFromVersion(null);
            setVersionModalHighlightFrom(null);
          }}
          onOpenVersionModal={() => {
            setGuideOpen(false);
            handleOpenVersionModal();
          }}
          onClose={() => setGuideOpen(false)}
        />
      )}

      {versionModalOpen && (
        <VersionModal
          highlightedSinceVersion={versionModalHighlightFrom}
          updateAvailable={appUpdate.updateAvailable}
          checkStatus={appUpdate.checkStatus}
          checkMessage={appUpdate.checkMessage}
          lastCheckedAt={appUpdate.lastCheckedAt}
          onCheckForUpdate={appUpdate.checkForUpdate}
          onApplyUpdate={appUpdate.applyUpdate}
          onClose={() => setVersionModalOpen(false)}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
