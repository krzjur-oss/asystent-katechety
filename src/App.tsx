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
  LessonStage,
  VERIFY_LESSON_TEXT,
  createEmptyAdaptationChecklist,
  createEmptyReviewChecklist,
} from './types/lesson';
import { applyReviewInvalidationOnEdit } from './utils/doctrinalChecks';
import { clearAllAppLocalData, dbGetWithMigration, dbSet } from './utils/db';
import { rescaleStageMinutes, triggerFileDownload } from './utils/lessonUtils';
import { scanTextForPotentialPii } from './utils/privacyCheck';
import { LibraryLessonItem, TeacherLibraryData } from './types/library';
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
const STORAGE_KEY_NO_AI_NOTICE_DISMISSED = 'katecheza_szkola_no_ai_notice_dismissed_v1';
const STORAGE_KEY_TEACHER_LIBRARY = 'katecheza_szkola_teacher_library_v1';
const STORAGE_KEY_LAST_SEEN_VERSION = 'katecheza_szkola_last_seen_version_v1';

function resolveApiUrl(pathname: string): string {
  const rawBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  if (!rawBase) return pathname;
  try {
    const parsed = new URL(rawBase);
    if (parsed.protocol !== 'https:') return pathname;
    return `${parsed.href.replace(/\/+$/, '')}${pathname}`;
  } catch {
    return pathname;
  }
}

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

function normalizeNoteType(value: unknown): LessonStage['noteType'] {
  if (value === 'biblia' || value === 'nauczanie_kosciola' || value === 'dydaktyka') {
    return value;
  }
  return 'dydaktyka';
}

function buildLessonFromAiPayload(
  raw: Record<string, unknown>,
  settings: LessonSettings
): LessonPlan {
  const safeStr = (val: unknown, fb = ''): string =>
    typeof val === 'string' && val.trim() ? val.trim() : fb;
  const safeStrArray = (val: unknown, fb: string[] = []): string[] =>
    Array.isArray(val)
      ? val.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      : fb;

  const rawStages = Array.isArray(raw.stages) ? raw.stages : [];
  const stages: LessonStage[] = rawStages.slice(0, 8).map((item, idx) => {
    const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const dur = Number(obj.durationMinutes);
    return {
      id: `ai-stage-${idx + 1}`,
      label: safeStr(obj.label, `Etap ${idx + 1}`),
      durationMinutes: Number.isFinite(dur) && dur >= 1 ? Math.round(dur) : 5,
      teacherAction: safeStr(obj.teacherAction, ''),
      studentPrompt: safeStr(obj.studentPrompt, ''),
      noteType: normalizeNoteType(obj.noteType),
    };
  });

  const normalizedStages =
    stages.length > 0
      ? rescaleStageMinutes(stages, settings.durationMinutes)
      : rescaleStageMinutes(DEMO_LESSON.stages, settings.durationMinutes);

  const mcRaw = Array.isArray(raw.multipleChoice) ? raw.multipleChoice : [];
  const multipleChoice = mcRaw
    .map((item, i) => {
      const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const options = safeStrArray(obj.options);
      const correctIndex = Number(obj.correctIndex);
      if (!obj.question || options.length < 2) return null;
      return {
        id: `ai-mc-${i + 1}`,
        question: safeStr(obj.question),
        options,
        correctIndex:
          Number.isInteger(correctIndex) && correctIndex >= 0 && correctIndex < options.length
            ? correctIndex
            : 0,
        explanation: safeStr(obj.explanation, ''),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const tfRaw = Array.isArray(raw.trueFalse) ? raw.trueFalse : [];
  const trueFalse = tfRaw
    .map((item, i) => {
      const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      if (!obj.statement) return null;
      return {
        id: `ai-tf-${i + 1}`,
        statement: safeStr(obj.statement),
        isTrue: Boolean(obj.isTrue),
        explanation: safeStr(obj.explanation, ''),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const matchRaw = Array.isArray(raw.matching) ? raw.matching : [];
  const matching = matchRaw
    .map((item, i) => {
      const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      if (!obj.term || !obj.definition) return null;
      return {
        id: `ai-mat-${i + 1}`,
        term: safeStr(obj.term),
        definition: safeStr(obj.definition),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const openRaw = Array.isArray(raw.openQuestions) ? raw.openQuestions : [];
  const openQuestions = openRaw
    .map((item, i) => {
      const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      if (!obj.question) return null;
      return {
        id: `ai-oq-${i + 1}`,
        question: safeStr(obj.question),
        reflectionHint: safeStr(obj.reflectionHint, ''),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const ordRaw = Array.isArray(raw.ordering) ? raw.ordering : [];
  const ordering = ordRaw
    .map((item, i) => {
      const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      if (!obj.text) return null;
      const ord = Number(obj.correctOrder);
      return {
        id: `ai-ord-${i + 1}`,
        text: safeStr(obj.text),
        correctOrder: Number.isInteger(ord) && ord >= 1 ? ord : i + 1,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => a.correctOrder - b.correctOrder)
    .map((item, i) => ({ ...item, correctOrder: i + 1 }));

  const heroRaw = Array.isArray(raw.heroScenarios) ? raw.heroScenarios : [];
  const heroScenarios = heroRaw
    .map((item, i) => {
      const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      if (!obj.situation || !obj.question) return null;
      return {
        id: `ai-hs-${i + 1}`,
        situation: safeStr(obj.situation),
        question: safeStr(obj.question),
        reflection: safeStr(obj.reflection, ''),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const finishRaw = Array.isArray(raw.finishSentences) ? raw.finishSentences : [];
  const finishSentences = finishRaw
    .map((item, i) => {
      const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      if (!obj.stem) return null;
      return {
        id: `ai-fs-${i + 1}`,
        stem: safeStr(obj.stem),
        exampleCompletion: safeStr(obj.exampleCompletion, ''),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return {
    id: `ai-${Date.now()}`,
    source: 'ai',
    savedAt: new Date().toISOString(),
    schoolYear: settings.schoolYear || DEFAULT_SCHOOL_YEAR,
    lessonDate: settings.lessonDate,
    title: safeStr(raw.title, settings.topic),
    grade: settings.grade,
    durationMinutes: settings.durationMinutes,
    individualTeaching: settings.individualTeaching,
    biblicalReference: safeStr(raw.biblicalReference, settings.biblicalReference),
    biblicalQuotePasted: settings.pastedBiblicalText,
    biblicalParaphrase: safeStr(raw.biblicalParaphrase, ''),
    churchTeachingNote: safeStr(raw.churchTeachingNote, ''),
    didacticNote: safeStr(raw.didacticNote, ''),
    mainGoal: safeStr(raw.mainGoal, ''),
    specificGoals: safeStrArray(raw.specificGoals),
    methodsAndForms: safeStr(raw.methodsAndForms, ''),
    materials: safeStrArray(raw.materials),
    stages: normalizedStages,
    discussionQuestions: safeStrArray(raw.discussionQuestions),
    exerciseTitle: safeStr(raw.exerciseTitle, 'Ćwiczenie'),
    exerciseInstructions: safeStr(raw.exerciseInstructions, ''),
    exerciseWorksheetLines: 5,
    checkQuestions: safeStrArray(raw.checkQuestions),
    adaptationTip: safeStr(raw.adaptationTip, ''),
    adaptationChecklist: createEmptyAdaptationChecklist(),
    homeworkOption: safeStr(raw.homeworkOption, ''),
    summaryPoints: safeStrArray(raw.summaryPoints),
    teacherNotes: settings.teacherRemarks,
    postLessonReflection: '',
    reviewStatus: 'wersja_robocza',
    reviewVersion: 1,
    reviewChecklist: createEmptyReviewChecklist(),
    reviewHistory: [
      {
        id: `hist-ai-${Date.now()}`,
        version: 1,
        date: new Date().toISOString(),
        status: 'wersja_robocza',
        summary:
          'Propozycja AI utworzona jako wersja robocza — wymaga sprawdzenia przez katechetę.',
        usedSourceTitles: [],
      },
    ],
    doctrinalClaims: [
      ...(safeStr(raw.biblicalParaphrase)
        ? [
            {
              id: `claim-ai-biblia-${Date.now()}`,
              statement: safeStr(raw.biblicalParaphrase).slice(0, 220),
              contentKind: 'parafraza' as const,
            },
          ]
        : []),
      ...(safeStr(raw.churchTeachingNote)
        ? [
            {
              id: `claim-ai-nauczanie-${Date.now() + 1}`,
              statement: safeStr(raw.churchTeachingNote).slice(0, 220),
              contentKind: 'wymaga_sprawdzenia' as const,
            },
          ]
        : []),
    ],
    activities: {
      multipleChoice:
        multipleChoice.length > 0 ? multipleChoice : DEMO_LESSON.activities.multipleChoice,
      trueFalse: trueFalse.length > 0 ? trueFalse : DEMO_LESSON.activities.trueFalse,
      matching: matching.length > 0 ? matching : DEMO_LESSON.activities.matching,
      openQuestions:
        openQuestions.length > 0 ? openQuestions : DEMO_LESSON.activities.openQuestions,
      ordering: ordering.length > 0 ? ordering : DEMO_LESSON.activities.ordering,
      heroScenarios:
        heroScenarios.length > 0 ? heroScenarios : DEMO_LESSON.activities.heroScenarios,
      finishSentences:
        finishSentences.length > 0 ? finishSentences : DEMO_LESSON.activities.finishSentences,
    },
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

  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [noAiNoticeDismissed, setNoAiNoticeDismissed] = useState<boolean>(() =>
    loadSaved<boolean>(STORAGE_KEY_NO_AI_NOTICE_DISMISSED, false)
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [generationSuccess, setGenerationSuccess] = useState<string | null>(null);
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
        dbDismissed,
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
        dbGetWithMigration<boolean>(
          'noAiNoticeDismissed',
          STORAGE_KEY_NO_AI_NOTICE_DISMISSED,
          false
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
      setNoAiNoticeDismissed(Boolean(dbDismissed));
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

  useEffect(() => {
    let active = true;
    fetch(resolveApiUrl('/api/ai-status'))
      .then((res) => (res.ok ? res.json() : { available: false }))
      .then((data: { available?: boolean }) => {
        if (active) setAiAvailable(Boolean(data.available));
      })
      .catch(() => {
        if (active) setAiAvailable(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleDismissNoAiNotice = () => {
    setNoAiNoticeDismissed(true);
    persistSetting('noAiNoticeDismissed', STORAGE_KEY_NO_AI_NOTICE_DISMISSED, true);
  };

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
    setGenerationError(null);
    setGenerationSuccess(null);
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
    setGenerationError(null);
    setGenerationSuccess(null);
    setLessonSubView('konspekt');
    navigate('konspekt');
  };

  const handleGenerateAI = async () => {
    setGenerationError(null);
    setGenerationSuccess(null);

    if (settings.topic.trim().length < 3) {
      setGenerationError('Wpisz temat lekcji (co najmniej 3 znaki), aby przygotować nową propozycję konspektu.');
      return;
    }

    if (aiAvailable === false) {
      setGenerationError(
        'Aplikacja działa obecnie bez funkcji AI. Możesz korzystać z lekcji pokazowej i ręcznie edytować każdą część konspektu, quizów oraz karty pracy.'
      );
      return;
    }

    const piiScan = scanTextForPotentialPii([
      { label: 'Temat lekcji', value: settings.topic },
      { label: 'Nazwa programu', value: settings.programName },
      { label: 'Tytuł i numer podręcznika', value: settings.textbookTitleAndNumber },
      { label: 'Notatki diecezjalne', value: settings.dioceseNotes },
      { label: 'Fragment wymagań', value: settings.curriculumExcerpt },
      { label: 'Własne uwagi katechety', value: settings.teacherRemarks },
      { label: 'Inne pomoce', value: settings.otherResources },
    ]);
    if (piiScan.hasBlockingFindings) {
      setGenerationError(
        'Wysyłka do AI została zablokowana: wykryto potencjalny identyfikator osobowy (np. PESEL, e-mail lub numer telefonu). Usuń te dane z formularza i spróbuj ponownie.'
      );
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch(resolveApiUrl('/api/generate-lesson'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grade: settings.grade,
          topic: settings.topic,
          durationMinutes: settings.durationMinutes,
          lessonType: settings.lessonType,
          workForm: settings.workForm,
          individualTeaching: settings.individualTeaching,
          difficulty: settings.difficulty,
          resources: settings.resources,
          otherResources: settings.otherResources,
          teacherRemarks: settings.teacherRemarks,
          programName: settings.programName,
          textbookTitleAndNumber: settings.textbookTitleAndNumber,
          dioceseNotes: settings.dioceseNotes,
          curriculumChoice: settings.curriculumChoice,
          curriculumExcerpt: settings.curriculumExcerpt,
          biblicalReference: settings.biblicalReference,
        }),
      });

      const data = (await response.json()) as {
        lesson?: Record<string, unknown>;
        error?: string;
      };

      if (!response.ok || !data.lesson) {
        setGenerationError(
          data.error ||
            'Nie udało się wygenerować konspektu. Możesz skorzystać z lekcji pokazowej i ręcznie ją edytować.'
        );
        return;
      }

      const nextLesson = buildLessonFromAiPayload(data.lesson, settings);
      setLesson(nextLesson);
      saveLessonIntoLibrary(nextLesson);
      setGenerationSuccess('Przygotowano nową propozycję konspektu. Sprawdź treść przed lekcją.');
      navigate('konspekt');
    } catch {
      setGenerationError(
        'Brak połączenia z usługą serwera. Spróbuj ponownie lub skorzystaj z lekcji pokazowej.'
      );
    } finally {
      setIsGenerating(false);
    }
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
    setGenerationError(null);
    setGenerationSuccess(null);
  };

  const handleClearFormAndReset = () => {
    setSettings(createEmptySettings());
    setGenerationError(null);
    setGenerationSuccess(null);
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

        {aiAvailable === false && !noAiNoticeDismissed && (
          <div
            role="note"
            className="no-print mb-6 rounded-xl border border-[var(--color-border-hairline)] bg-[var(--color-surface)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <Info
                className="w-5 h-5 text-[var(--color-accent)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1 text-sm leading-relaxed">
                <p className="font-semibold text-[var(--color-ink)]">
                  Aplikacja działa w trybie bez funkcji AI
                </p>
                <p className="text-[var(--color-ink-muted)]">
                  Nie wykryto serwera z kluczem AI (np. przy uruchomieniu statycznym na GitHub Pages). Wszystkie główne funkcje — lekcja pokazowa, ręczne tworzenie i edycja konspektu, tryb prezentacji, quizy, wydruk A4, „Moje materiały” oraz kontrola zgodności — działają w pełni lokalnie w przeglądarce.
                </p>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  Ze względów bezpieczeństwa aplikacja nie zawiera pola na klucze API w przeglądarce; generator AI wymaga połączenia z własnym serwerem proxy (szczegóły w README.md).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismissNoAiNotice}
              className="px-4 py-2 rounded-lg border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-accent-soft)] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              Rozumiem, pracuj bez AI
            </button>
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
            aiAvailable={aiAvailable}
            isGenerating={isGenerating}
            generationError={generationError}
            generationSuccess={generationSuccess}
            onChange={setSettings}
            onSelectGrade={handleSelectGrade}
            onSaveClassProfile={handleSaveClassProfile}
            onApplySettings={handleApplySettings}
            onGenerateAI={handleGenerateAI}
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
            aiAvailable={aiAvailable}
            onChangeTeacherLibrary={setTeacherLibrary}
            onGenerateAiLessonDraft={async (topic, grade, durationMinutes) => {
              if (aiAvailable !== true) return null;
              const piiScan = scanTextForPotentialPii([
                { label: 'Tytuł / temat konspektu', value: topic },
              ]);
              if (piiScan.hasBlockingFindings) return null;
              try {
                const res = await fetch(resolveApiUrl('/api/generate-lesson'), {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    grade,
                    topic,
                    durationMinutes,
                    lessonType: 'wprowadzajaca',
                    workForm: 'cala_klasa',
                    individualTeaching: false,
                    difficulty: 'podstawowy',
                    resources: ['Pismo Święte', 'kartki'],
                    otherResources: '',
                    teacherRemarks: '',
                    programName: '',
                    textbookTitleAndNumber: '',
                    dioceseNotes: '',
                    curriculumChoice: 'nie_wiem',
                    curriculumExcerpt: '',
                    biblicalReference: '',
                  }),
                });
                if (!res.ok) return null;
                const data = (await res.json()) as { lesson?: Record<string, unknown> };
                if (!data.lesson) return null;
                const l = data.lesson;
                const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
                const arr = (v: unknown) =>
                  Array.isArray(v)
                    ? v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
                    : [];
                const rawStages = Array.isArray(l.stages) ? l.stages : [];
                return {
                  title: str(l.title) || topic,
                  topic,
                  mainGoal: str(l.mainGoal),
                  specificGoals: arr(l.specificGoals),
                  methods: str(l.methodsAndForms),
                  resources: arr(l.materials),
                  biblicalParaphrase: str(l.biblicalParaphrase),
                  sourcesText: str(l.biblicalReference)
                    ? `${str(l.biblicalReference)} (parafraza AI — sprawdź przed lekcją)`
                    : '',
                  summaryQuestions: arr(l.checkQuestions),
                  parts: rawStages.map((s, idx) => {
                    const obj = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
                    return {
                      id: `ai-lib-p-${Date.now()}-${idx}`,
                      title: str(obj.label) || `Część ${idx + 1}`,
                      durationMinutes: Math.max(1, Math.round(Number(obj.durationMinutes) || 5)),
                      description: str(obj.teacherAction),
                      note: str(obj.studentPrompt),
                    };
                  }),
                  status: 'wersja_robocza' as const,
                } satisfies Partial<LibraryLessonItem>;
              } catch {
                return null;
              }
            }}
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
          aiAvailable={aiAvailable}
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
            setNoAiNoticeDismissed(false);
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
