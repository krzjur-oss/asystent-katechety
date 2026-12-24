import type {
  AnyLibraryItem,
  BackupImportMode,
  DuplicateAction,
  DuplicateConflict,
  LibraryExerciseItem,
  LibraryFilters,
  LibraryLessonItem,
  LibraryLessonPart,
  LibraryMaterialKind,
  LibraryMaterialStatus,
  LibraryQuizItem,
  LibraryWorksheetItem,
  TeacherLibraryData,
} from '../types/library.ts';
import type { GradeLevel } from '../types/lesson.ts';

const VALID_GRADES = new Set<string>(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']);
const VALID_STATUSES = new Set<string>([
  'wersja_robocza',
  'do_sprawdzenia',
  'sprawdzony_przez_katechete',
  'do_poprawy',
]);
const VALID_EXERCISE_TYPES = new Set<string>([
  'pytanie_otwarte',
  'prawda_falsz',
  'jednokrotny_wybor',
  'uporzadkowanie',
  'dopasowanie',
  'polecenie',
]);
const VALID_LESSON_KINDS = new Set<string>([
  'nowa_tresc',
  'powtorzenie',
  'utrwalenie',
  'swiateczne',
]);

export const MAX_BACKUP_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
export const SUPPORTED_LIBRARY_SCHEMA_VERSION = 1;
const MAX_LESSONS = 1000;
const MAX_EXERCISES = 2000;
const MAX_QUIZZES = 1000;
const MAX_WORKSHEETS = 1000;

export function createDemoTeacherLibrary(): TeacherLibraryData {
  const now = '2026-12-24T00:00:00.000Z';

  const demoExercise: LibraryExerciseItem = {
    id: 'lib-ex-samarytanin-kolejnosc',
    title: 'Kolejność wydarzeń: Miłosierny Samarytanin',
    grades: ['IV'],
    topic: 'Miłosierny Samarytanin – kto jest moim bliźnim?',
    exerciseType: 'uporzadkowanie',
    instruction: 'Ułóż wydarzenia z przypowieści (parafraza Łk 10,25–37) we właściwej kolejności od 1 do 5.',
    content: 'Zwróć uwagę na to, kto przeszedł obok rannego podróżnego, a kto zatrzymał się, by mu pomóc.',
    options: [],
    correctIndex: 0,
    isTrue: true,
    orderingItems: [
      'Podróżny w drodze z Jerozolimy do Jerycha zostaje napadnięty i ranny porzucony przy drodze.',
      'Kapłan widzi leżącego człowieka, ale mija go z daleka.',
      'Lewita również przechodzi obok poszkodowanego i nie zatrzymuje się.',
      'Samarytanin zatrzymuje się, opatruje rany i zawozi rannego do gospody.',
      'Samarytanin płaci gospodarzowi i prosi o dalszą opiekę nad poszkodowanym.',
    ],
    matchingPairs: [],
    teacherAnswerOrHint:
      'Prawidłowa kolejność odpowiada kolejności podanej powyżej (1–5). Podczas omawiania podkreśl, że pomoc dziecka w niebezpiecznej sytuacji polega na wezwaniu dorosłego.',
    sourcesText: 'Parafraza na podstawie Łk 10,25–37 (brak wklejonego dosłownego cytatu).',
    estimatedMinutes: 7,
    keywords: ['Samarytanin', 'bliźni', 'miłosierdzie', 'kolejność'],
    liturgicalSeason: 'Okres zwykły',
    status: 'wersja_robocza',
    needsRecheck: false,
    updatedAt: now,
  };

  const demoQuiz: LibraryQuizItem = {
    id: 'lib-quiz-samarytanin',
    title: 'Quiz: Kto jest moim bliźnim? (3 pytania)',
    grades: ['IV'],
    topic: 'Miłosierny Samarytanin – kto jest moim bliźnim?',
    questions: [
      {
        id: 'lib-q-1',
        question: 'Kto zatrzymał się w przypowieści Jezusa, aby pomóc rannemu podróżnemu?',
        questionType: 'jednokrotny_wybor',
        options: ['Kapłan', 'Lewita', 'Samarytanin', 'Jeden ze zbójców'],
        correctIndex: 2,
        isTrue: true,
        explanation:
          'Zatrzymał się dopiero Samarytanin, pokazując, że dobroć nie zależy od pochodzenia ani znajomości.',
        sourceText: 'Parafraza Łk 10,25–37',
      },
      {
        id: 'lib-q-2',
        question: 'Kogo – według przesłania przypowieści – nazywamy swoim bliźnim?',
        questionType: 'jednokrotny_wybor',
        options: [
          'Tylko najbliższą rodzinę',
          'Wyłącznie przyjaciół z klasy',
          'Każdego człowieka potrzebującego życzliwości i pomocy',
          'Tylko sąsiadów z tego samego bloku',
        ],
        correctIndex: 2,
        isTrue: true,
        explanation:
          'Bliźnim jest każdy człowiek w potrzebie, któremu możemy okazać szacunek i mądrą pomoc.',
        sourceText: 'Parafraza Łk 10,25–37',
      },
      {
        id: 'lib-q-3',
        question: 'Samarytanin opatrzył rany podróżnego i zadbał o jego dalszą opiekę w gospodzie.',
        questionType: 'prawda_falsz',
        options: ['Prawda', 'Fałsz'],
        correctIndex: 0,
        isTrue: true,
        explanation:
          'Tak. Przypowieść podkreśla troskę konkretną i wytrwałą – nie kończy się na jednym geście.',
        sourceText: 'Parafraza Łk 10,25–37',
      },
    ],
    keywords: ['Samarytanin', 'quiz', 'bliźni', 'miłosierdzie'],
    liturgicalSeason: 'Okres zwykły',
    status: 'wersja_robocza',
    needsRecheck: false,
    updatedAt: now,
  };

  const demoLessonId = 'lib-les-samarytanin';

  const demoWorksheet: LibraryWorksheetItem = {
    id: 'lib-ws-samarytanin',
    title: 'Karta pracy: Zatrzymać się czy przejść obok?',
    topic: 'Miłosierny Samarytanin – kto jest moim bliźnim?',
    grades: ['IV'],
    introduction:
      'Przypomnij sobie parafrazę przypowieści o Miłosiernym Samarytaninie (Łk 10,25–37) i wykonaj dwa krótkie zadania.',
    includeDateField: true,
    tasks: [
      {
        id: 'lib-ws-t1',
        title: 'Zadanie 1. Uporządkuj wydarzenia',
        instruction:
          'Ponumeruj wydarzenia od 1 do 5 zgodnie z przebiegiem opowiadania o Miłosiernym Samarytaninie.',
        content: [
          '( ) Samarytanin płaci gospodarzowi i prosi o dalszą opiekę nad poszkodowanym.',
          '( ) Podróżny w drodze z Jerozolimy do Jerycha zostaje napadnięty i ranny.',
          '( ) Lewita przechodzi obok poszkodowanego i nie zatrzymuje się.',
          '( ) Samarytanin zatrzymuje się, opatruje rany i zawozi rannego do gospody.',
          '( ) Kapłan widzi leżącego człowieka, ale mija go z daleka.',
        ].join('\n'),
        answerLines: 1,
        includeDateLine: false,
        teacherAnswer: 'Poprawna kolejność: 5, 1, 3, 4, 2.',
        sourceExerciseId: demoExercise.id,
      },
      {
        id: 'lib-ws-t2',
        title: 'Zadanie 2. Życzliwa i bezpieczna reakcja',
        instruction:
          'Napisz po jednym zdaniu, jak można mądrze i bezpiecznie zareagować w podanych sytuacjach szkolnych:',
        content:
          'a) Nowy uczeń stoi sam na przerwie i nie wie, gdzie jest sala.\nb) Na podwórku ktoś starszy źle się poczuł (pamiętaj o bezpieczeństwie!).',
        answerLines: 4,
        includeDateLine: false,
        teacherAnswer:
          'a) Przywitać się, wskazać drogę lub zaprosić do rozmowy. b) Natychmiast zawołać zaufaną osobę dorosłą (nie działać samemu w sytuacji zagrożenia).',
      },
    ],
    teacherNotesAndAnswers:
      'Zadania nie wymagają wpisywania danych osobowych uczniów. Podczas omawiania zwróć uwagę na bezpieczeństwo dzieci w sytuacjach nagłych.',
    keywords: ['Samarytanin', 'karta pracy', 'miłosierdzie', 'szkoła'],
    liturgicalSeason: 'Okres zwykły',
    status: 'wersja_robocza',
    needsRecheck: false,
    linkedLessonIds: [demoLessonId],
    updatedAt: now,
  };

  const demoLesson: LibraryLessonItem = {
    id: demoLessonId,
    title: 'Miłosierny Samarytanin – kto jest moim bliźnim?',
    topic: 'Miłosierny Samarytanin – kto jest moim bliźnim?',
    grades: ['IV'],
    schoolYear: '2026/2027',
    durationMinutes: 45,
    lessonKind: 'nowa_tresc',
    workForm: 'Cała klasa / praca indywidualna lub w parach',
    curriculumInfo: 'Do weryfikacji z obowiązującą podstawą programową w szkole.',
    programName: '',
    textbookName: '',
    mainGoal:
      'Uczeń rozumie przesłanie przypowieści o Miłosiernym Samarytaninie i potrafi podać przykłady życzliwej, bezpiecznej postawy bliźniego.',
    specificGoals: [
      'Uczeń opowiada przypowieść (Łk 10,25–37) własnymi słowami.',
      'Uczeń porównuje postawy kapłana, lewity i Samarytanina.',
      'Uczeń wyjaśnia, że bliźnim jest każdy człowiek w potrzebie.',
    ],
    teacherRequirements: 'Wpisz wymagania z obowiązującego w szkole programu nauczania.',
    sourcesText: 'Ewangelia według św. Łukasza – Łk 10,25–37 (parafraza; cytat wklej z posiadanego wydania).',
    biblicalParaphrase:
      'Uczony w Prawie zapytał Jezusa, kto jest jego bliźnim. Jezus opowiedział o podróżnym napadniętym między Jerozolimą a Jerychem. Kapłan i lewita ominęli leżącego człowieka, natomiast zatrzymał się przy nim Samarytanin: opatrzył jego rany, zawiózł go do gospody i opłacił dalszą opiekę. Jezus zachęcił rozmówcę, by okazywał miłosierdzie każdemu potrzebującemu.',
    resources: ['Pismo Święte', 'Tablica lub projektor', 'Wydrukowana karta pracy'],
    methods: 'Rozmowa kierowana, praca z parafrazą tekstu biblijnego, ćwiczenie porządkujące, quiz podsumowujący.',
    parts: [
      {
        id: 'lib-p1',
        title: 'Rozpoczęcie i wprowadzenie sytuacyjne',
        durationMinutes: 8,
        description: 'Krótka rozmowa: jak reagujemy, gdy komuś na korytarzu wysypują się zeszyty?',
        note: 'Nie oceniaj osobistych doświadczeń uczniów.',
      },
      {
        id: 'lib-p2',
        title: 'Praca z przypowieścią (Łk 10,25–37)',
        durationMinutes: 12,
        description: 'Odczytanie fragmentu z posiadanego wydania lub przedstawienie parafrazy i omówienie bohaterów.',
        note: 'Wskazać, że treść w aplikacji to parafraza.',
      },
      {
        id: 'lib-p3',
        title: 'Ćwiczenie i karta pracy',
        durationMinutes: 15,
        description: 'Uporządkowanie wydarzeń z przypowieści i wykonanie zadań z karty pracy.',
        note: 'Podkreślić zasadę bezpiecznej pomocy (wezwanie dorosłego).',
      },
      {
        id: 'lib-p4',
        title: 'Quiz i podsumowanie',
        durationMinutes: 10,
        description: 'Wspólne przejście przez 3 pytania quizu bez oceniania i bez rankingu.',
        note: 'Zakończyć jednym zdaniem podsumowania.',
      },
    ],
    summaryQuestions: [
      'Kogo w przypowieści Jezusa nazywamy bliźnim?',
      'Czym różni się miłosierdzie od obojętności?',
      'Kiedy najlepszą pomocą ze strony dziecka jest zawołanie dorosłego?',
    ],
    teacherNotes:
      'Przykładowy materiał demonstracyjny oznaczony jako „Wersja robocza”. Przed lekcją sprawdź zgodność z podręcznikiem.',
    keywords: ['Samarytanin', 'bliźni', 'miłosierdzie', 'Łk 10,25-37', 'przypowieść'],
    liturgicalSeason: 'Okres zwykły',
    status: 'wersja_robocza',
    needsRecheck: false,
    linkedExerciseIds: [demoExercise.id],
    linkedQuizIds: [demoQuiz.id],
    linkedWorksheetIds: [demoWorksheet.id],
    updatedAt: now,
  };

  return {
    schemaVersion: 1,
    exportedAt: now,
    lessons: [demoLesson],
    exercises: [demoExercise],
    quizzes: [demoQuiz],
    worksheets: [demoWorksheet],
  };
}

export function sumLessonPartMinutes(parts: LibraryLessonPart[]): number {
  return parts.reduce((acc, part) => acc + (Number.isFinite(part.durationMinutes) ? Math.max(0, Math.round(part.durationMinutes)) : 0), 0);
}

export function compareLessonDuration(plannedMinutes: number, parts: LibraryLessonPart[]) {
  const sum = sumLessonPartMinutes(parts);
  const diff = sum - plannedMinutes;
  return {
    sum,
    planned: plannedMinutes,
    diff,
    state: diff === 0 ? 'match' : diff > 0 ? 'over' : 'under',
  } as const;
}

export function findLessonsUsingMaterial(
  library: TeacherLibraryData,
  kind: Exclude<LibraryMaterialKind, 'konspekt'>,
  materialId: string
): LibraryLessonItem[] {
  return library.lessons.filter((lesson) => {
    if (kind === 'cwiczenie') return lesson.linkedExerciseIds.includes(materialId);
    if (kind === 'quiz') return lesson.linkedQuizIds.includes(materialId);
    return lesson.linkedWorksheetIds.includes(materialId);
  });
}

export function findWorksheetsUsingExercise(
  library: TeacherLibraryData,
  exerciseId: string
): LibraryWorksheetItem[] {
  return library.worksheets.filter((ws) =>
    ws.tasks.some((task) => task.sourceExerciseId === exerciseId)
  );
}

function stableContentSignature<T extends { status?: string; needsRecheck?: boolean; updatedAt?: string; lastReviewedAt?: string }>(
  item: T
): string {
  const { status: _s, needsRecheck: _n, updatedAt: _u, lastReviewedAt: _l, ...rest } = item;
  return JSON.stringify(rest);
}

/**
 * Jeśli materiał miał status „Sprawdzony przez katechetę” i zmieniono jego treść,
 * automatycznie oznacza nową wersję jako „Do sprawdzenia” (wymaga ponownej weryfikacji).
 */
export function applyLibraryStatusOnEdit<
  T extends {
    status: LibraryMaterialStatus;
    needsRecheck?: boolean;
    updatedAt: string;
    lastReviewedAt?: string;
  }
>(previous: T, next: T): T {
  const now = new Date().toISOString();
  const contentChanged =
    stableContentSignature(previous) !== stableContentSignature(next);

  if (
    previous.status === 'sprawdzony_przez_katechete' &&
    next.status === 'sprawdzony_przez_katechete' &&
    contentChanged
  ) {
    return {
      ...next,
      status: 'do_sprawdzenia',
      needsRecheck: true,
      updatedAt: now,
    };
  }

  if (next.status === 'sprawdzony_przez_katechete' && previous.status !== 'sprawdzony_przez_katechete') {
    return {
      ...next,
      needsRecheck: false,
      lastReviewedAt: now,
      updatedAt: now,
    };
  }

  return {
    ...next,
    updatedAt: now,
  };
}

export function collectAllLibraryItems(library: TeacherLibraryData): AnyLibraryItem[] {
  return [
    ...library.lessons.map((item) => ({ kind: 'konspekt' as const, item })),
    ...library.exercises.map((item) => ({ kind: 'cwiczenie' as const, item })),
    ...library.quizzes.map((item) => ({ kind: 'quiz' as const, item })),
    ...library.worksheets.map((item) => ({ kind: 'karta_pracy' as const, item })),
  ].sort((a, b) => (b.item.updatedAt || '').localeCompare(a.item.updatedAt || ''));
}

export function filterLibraryItems(
  library: TeacherLibraryData,
  filters: LibraryFilters
): AnyLibraryItem[] {
  const q = filters.query.trim().toLowerCase();
  const topicFilter = filters.topic.trim().toLowerCase();
  const keywordFilter = filters.keyword.trim().toLowerCase();
  const seasonFilter = filters.liturgicalSeason.trim().toLowerCase();

  return collectAllLibraryItems(library).filter(({ kind, item }) => {
    if (filters.kind !== 'ALL' && kind !== filters.kind) return false;
    if (filters.status !== 'ALL' && item.status !== filters.status) return false;
    if (filters.grade !== 'ALL' && !item.grades.includes(filters.grade)) return false;
    if (topicFilter && !item.topic.toLowerCase().includes(topicFilter)) return false;
    if (
      keywordFilter &&
      !item.keywords.some((kw) => kw.toLowerCase().includes(keywordFilter))
    ) {
      return false;
    }
    if (
      seasonFilter &&
      !(item.liturgicalSeason || '').toLowerCase().includes(seasonFilter)
    ) {
      return false;
    }
    if (q) {
      const hay = [
        item.title,
        item.topic,
        ...item.keywords,
        item.liturgicalSeason || '',
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((x): x is string => typeof x === 'string').map((s) => s.trim()).filter(Boolean);
}

function asGrades(value: unknown): GradeLevel[] {
  if (!Array.isArray(value)) return ['IV'];
  const filtered = value.filter(
    (g): g is GradeLevel => typeof g === 'string' && VALID_GRADES.has(g)
  );
  return filtered.length > 0 ? filtered : ['IV'];
}

function asStatus(value: unknown): LibraryMaterialStatus {
  if (typeof value === 'string' && VALID_STATUSES.has(value)) {
    return value as LibraryMaterialStatus;
  }
  return 'wersja_robocza';
}

export function validateAndParseLibraryBackup(
  rawJson: string
): { ok: true; data: TeacherLibraryData } | { ok: false; error: string } {
  if (typeof rawJson !== 'string' || rawJson.length === 0) {
    return {
      ok: false,
      error: 'Wybrany plik jest pusty lub nieczytelny.',
    };
  }
  if (rawJson.length > MAX_BACKUP_FILE_BYTES) {
    return {
      ok: false,
      error: 'Plik kopii biblioteki przekracza dopuszczalny limit rozmiaru (5 MB).',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      error: 'Wybrany plik nie jest poprawnym plikiem JSON. Upewnij się, że wczytujesz kopię biblioteki wyeksportowaną z aplikacji.',
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'Niewłaściwy format pliku kopii biblioteki (oczekiwano obiektu z listami materiałów).',
    };
  }

  const obj = parsed as Record<string, unknown>;
  if (
    obj.schemaVersion !== undefined &&
    obj.schemaVersion !== SUPPORTED_LIBRARY_SCHEMA_VERSION
  ) {
    return {
      ok: false,
      error: `Nieobsługiwana wersja formatu kopii biblioteki (${String(obj.schemaVersion)}). Obsługiwana wersja to ${SUPPORTED_LIBRARY_SCHEMA_VERSION}.`,
    };
  }

  const hasAnySection =
    Array.isArray(obj.lessons) ||
    Array.isArray(obj.exercises) ||
    Array.isArray(obj.quizzes) ||
    Array.isArray(obj.worksheets);

  if (!hasAnySection) {
    return {
      ok: false,
      error:
        'Plik JSON nie zawiera sekcji biblioteki (konspekty, ćwiczenia, quizy ani karty pracy).',
    };
  }

  const now = new Date().toISOString();

  const lessons: LibraryLessonItem[] = Array.isArray(obj.lessons)
    ? obj.lessons.slice(0, MAX_LESSONS)
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .map((x, idx) => ({
          id: asString(x.id, `imp-les-${Date.now()}-${idx}`),
          title: asString(x.title, `Zaimportowany konspekt ${idx + 1}`),
          topic: asString(x.topic, asString(x.title)),
          grades: asGrades(x.grades),
          schoolYear: asString(x.schoolYear),
          durationMinutes: Number.isFinite(Number(x.durationMinutes))
            ? Math.max(5, Math.round(Number(x.durationMinutes)))
            : 45,
          lessonKind: VALID_LESSON_KINDS.has(asString(x.lessonKind))
            ? (asString(x.lessonKind) as LibraryLessonItem['lessonKind'])
            : 'nowa_tresc',
          workForm: asString(x.workForm),
          curriculumInfo: asString(x.curriculumInfo),
          programName: asString(x.programName),
          textbookName: asString(x.textbookName),
          mainGoal: asString(x.mainGoal),
          specificGoals: asStringArray(x.specificGoals),
          teacherRequirements: asString(x.teacherRequirements),
          sourcesText: asString(x.sourcesText),
          biblicalParaphrase: asString(x.biblicalParaphrase),
          resources: asStringArray(x.resources),
          methods: asString(x.methods),
          parts: Array.isArray(x.parts)
            ? x.parts
                .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
                .map((p, pi) => ({
                  id: asString(p.id, `imp-part-${idx}-${pi}`),
                  title: asString(p.title, `Część ${pi + 1}`),
                  durationMinutes: Number.isFinite(Number(p.durationMinutes))
                    ? Math.max(0, Math.round(Number(p.durationMinutes)))
                    : 0,
                  description: asString(p.description),
                  note: asString(p.note),
                }))
            : [],
          summaryQuestions: asStringArray(x.summaryQuestions),
          teacherNotes: asString(x.teacherNotes),
          keywords: asStringArray(x.keywords),
          liturgicalSeason: asString(x.liturgicalSeason),
          status: asStatus(x.status),
          needsRecheck: Boolean(x.needsRecheck),
          linkedExerciseIds: asStringArray(x.linkedExerciseIds),
          linkedQuizIds: asStringArray(x.linkedQuizIds),
          linkedWorksheetIds: asStringArray(x.linkedWorksheetIds),
          updatedAt: asString(x.updatedAt, now),
          lastReviewedAt: typeof x.lastReviewedAt === 'string' ? x.lastReviewedAt : undefined,
        }))
    : [];

  const exercises: LibraryExerciseItem[] = Array.isArray(obj.exercises)
    ? obj.exercises.slice(0, MAX_EXERCISES)
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .map((x, idx) => ({
          id: asString(x.id, `imp-ex-${Date.now()}-${idx}`),
          title: asString(x.title, `Zaimportowane ćwiczenie ${idx + 1}`),
          grades: asGrades(x.grades),
          topic: asString(x.topic),
          exerciseType: VALID_EXERCISE_TYPES.has(asString(x.exerciseType))
            ? (asString(x.exerciseType) as LibraryExerciseItem['exerciseType'])
            : 'polecenie',
          instruction: asString(x.instruction),
          content: asString(x.content),
          options: asStringArray(x.options),
          correctIndex: Number.isInteger(Number(x.correctIndex)) ? Number(x.correctIndex) : 0,
          isTrue: Boolean(x.isTrue),
          orderingItems: asStringArray(x.orderingItems),
          matchingPairs: Array.isArray(x.matchingPairs)
            ? x.matchingPairs
                .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
                .map((m, mi) => ({
                  id: asString(m.id, `imp-mp-${idx}-${mi}`),
                  term: asString(m.term),
                  definition: asString(m.definition),
                }))
            : [],
          teacherAnswerOrHint: asString(x.teacherAnswerOrHint),
          sourcesText: asString(x.sourcesText),
          estimatedMinutes: Number.isFinite(Number(x.estimatedMinutes))
            ? Math.max(0, Math.round(Number(x.estimatedMinutes)))
            : 5,
          keywords: asStringArray(x.keywords),
          liturgicalSeason: asString(x.liturgicalSeason),
          status: asStatus(x.status),
          needsRecheck: Boolean(x.needsRecheck),
          updatedAt: asString(x.updatedAt, now),
          lastReviewedAt: typeof x.lastReviewedAt === 'string' ? x.lastReviewedAt : undefined,
        }))
    : [];

  const quizzes: LibraryQuizItem[] = Array.isArray(obj.quizzes)
    ? obj.quizzes.slice(0, MAX_QUIZZES)
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .map((x, idx) => ({
          id: asString(x.id, `imp-quiz-${Date.now()}-${idx}`),
          title: asString(x.title, `Zaimportowany quiz ${idx + 1}`),
          grades: asGrades(x.grades),
          topic: asString(x.topic),
          questions: Array.isArray(x.questions)
            ? x.questions
                .filter((q): q is Record<string, unknown> => Boolean(q && typeof q === 'object'))
                .map((q, qi) => ({
                  id: asString(q.id, `imp-q-${idx}-${qi}`),
                  question: asString(q.question),
                  questionType:
                    q.questionType === 'prawda_falsz' ? 'prawda_falsz' : 'jednokrotny_wybor',
                  options: asStringArray(q.options),
                  correctIndex: Number.isInteger(Number(q.correctIndex))
                    ? Number(q.correctIndex)
                    : 0,
                  isTrue: Boolean(q.isTrue),
                  explanation: asString(q.explanation),
                  sourceText: asString(q.sourceText),
                }))
            : [],
          keywords: asStringArray(x.keywords),
          liturgicalSeason: asString(x.liturgicalSeason),
          status: asStatus(x.status),
          needsRecheck: Boolean(x.needsRecheck),
          updatedAt: asString(x.updatedAt, now),
          lastReviewedAt: typeof x.lastReviewedAt === 'string' ? x.lastReviewedAt : undefined,
        }))
    : [];

  const worksheets: LibraryWorksheetItem[] = Array.isArray(obj.worksheets)
    ? obj.worksheets.slice(0, MAX_WORKSHEETS)
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .map((x, idx) => ({
          id: asString(x.id, `imp-ws-${Date.now()}-${idx}`),
          title: asString(x.title, `Zaimportowana karta pracy ${idx + 1}`),
          topic: asString(x.topic),
          grades: asGrades(x.grades),
          introduction: asString(x.introduction),
          includeDateField: x.includeDateField !== false,
          tasks: Array.isArray(x.tasks)
            ? x.tasks
                .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
                .map((t, ti) => ({
                  id: asString(t.id, `imp-wt-${idx}-${ti}`),
                  title: asString(t.title, `Zadanie ${ti + 1}`),
                  instruction: asString(t.instruction),
                  content: asString(t.content),
                  answerLines: Number.isFinite(Number(t.answerLines))
                    ? Math.max(0, Math.min(12, Math.round(Number(t.answerLines))))
                    : 3,
                  includeDateLine: Boolean(t.includeDateLine),
                  teacherAnswer: asString(t.teacherAnswer),
                  sourceExerciseId:
                    typeof t.sourceExerciseId === 'string' ? t.sourceExerciseId : undefined,
                }))
            : [],
          teacherNotesAndAnswers: asString(x.teacherNotesAndAnswers),
          keywords: asStringArray(x.keywords),
          liturgicalSeason: asString(x.liturgicalSeason),
          status: asStatus(x.status),
          needsRecheck: Boolean(x.needsRecheck),
          linkedLessonIds: asStringArray(x.linkedLessonIds),
          updatedAt: asString(x.updatedAt, now),
          lastReviewedAt: typeof x.lastReviewedAt === 'string' ? x.lastReviewedAt : undefined,
        }))
    : [];

  return {
    ok: true,
    data: {
      schemaVersion: 1,
      exportedAt: asString(obj.exportedAt, now),
      lessons,
      exercises,
      quizzes,
      worksheets,
    },
  };
}

export function detectBackupDuplicates(
  existing: TeacherLibraryData,
  incoming: TeacherLibraryData
): DuplicateConflict[] {
  const conflicts: DuplicateConflict[] = [];

  const scan = <T extends { id: string; title: string }>(
    kind: LibraryMaterialKind,
    existingList: T[],
    incomingList: T[]
  ) => {
    for (const inc of incomingList) {
      const byId = existingList.find((e) => e.id === inc.id);
      if (byId) {
        conflicts.push({
          key: `${kind}:${inc.id}`,
          kind,
          incomingId: inc.id,
          existingId: byId.id,
          title: inc.title,
          reason: 'id',
        });
        continue;
      }
      const normalizedTitle = inc.title.trim().toLowerCase();
      const byTitle = existingList.find(
        (e) => e.title.trim().toLowerCase() === normalizedTitle
      );
      if (byTitle && normalizedTitle) {
        conflicts.push({
          key: `${kind}:${inc.id}`,
          kind,
          incomingId: inc.id,
          existingId: byTitle.id,
          title: inc.title,
          reason: 'title',
        });
      }
    }
  };

  scan('konspekt', existing.lessons, incoming.lessons);
  scan('cwiczenie', existing.exercises, incoming.exercises);
  scan('quiz', existing.quizzes, incoming.quizzes);
  scan('karta_pracy', existing.worksheets, incoming.worksheets);

  return conflicts;
}

export function mergeLibraryBackup(
  existing: TeacherLibraryData,
  incoming: TeacherLibraryData,
  mode: BackupImportMode,
  resolutions: Record<string, DuplicateAction> = {}
): TeacherLibraryData {
  if (mode === 'replace') {
    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      lessons: incoming.lessons,
      exercises: incoming.exercises,
      quizzes: incoming.quizzes,
      worksheets: incoming.worksheets,
    };
  }

  const stamp = Date.now();
  const mergeList = <T extends { id: string; title: string }>(
    kind: LibraryMaterialKind,
    baseList: T[],
    addList: T[]
  ): T[] => {
    const out = [...baseList];
    addList.forEach((inc, idx) => {
      const conflictKey = `${kind}:${inc.id}`;
      const existingByIdIdx = out.findIndex((e) => e.id === inc.id);
      const existingByTitleIdx = out.findIndex(
        (e) => e.title.trim().toLowerCase() === inc.title.trim().toLowerCase()
      );
      const matchedIdx = existingByIdIdx >= 0 ? existingByIdIdx : existingByTitleIdx;

      if (matchedIdx < 0) {
        out.push(inc);
        return;
      }

      const action = resolutions[conflictKey] ?? 'keep_both';
      if (action === 'skip') {
        return;
      }
      if (action === 'replace') {
        out[matchedIdx] = { ...inc, id: out[matchedIdx].id };
        return;
      }
      out.push({
        ...inc,
        id: `${inc.id}-imp-${stamp}-${idx}`,
        title: `${inc.title} (import)`,
      });
    });
    return out;
  };

  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    lessons: mergeList('konspekt', existing.lessons, incoming.lessons),
    exercises: mergeList('cwiczenie', existing.exercises, incoming.exercises),
    quizzes: mergeList('quiz', existing.quizzes, incoming.quizzes),
    worksheets: mergeList('karta_pracy', existing.worksheets, incoming.worksheets),
  };
}
