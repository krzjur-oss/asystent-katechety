import type { GradeLevel } from './lesson.ts';

export type LibraryMaterialKind =
  | 'konspekt'
  | 'cwiczenie'
  | 'quiz'
  | 'karta_pracy';

export type LibraryMaterialStatus =
  | 'wersja_robocza'
  | 'do_sprawdzenia'
  | 'sprawdzony_przez_katechete'
  | 'do_poprawy';

export type LibraryExerciseType =
  | 'pytanie_otwarte'
  | 'prawda_falsz'
  | 'jednokrotny_wybor'
  | 'uporzadkowanie'
  | 'dopasowanie'
  | 'polecenie';

export type LibraryLessonKind =
  | 'nowa_tresc'
  | 'powtorzenie'
  | 'utrwalenie'
  | 'swiateczne';

export const LIBRARY_KIND_LABELS: Record<LibraryMaterialKind, string> = {
  konspekt: 'Konspekt lekcji',
  cwiczenie: 'Ćwiczenie',
  quiz: 'Quiz',
  karta_pracy: 'Karta pracy',
};

export const LIBRARY_STATUS_LABELS: Record<LibraryMaterialStatus, string> = {
  wersja_robocza: 'Wersja robocza',
  do_sprawdzenia: 'Do sprawdzenia',
  sprawdzony_przez_katechete: 'Sprawdzony przez katechetę',
  do_poprawy: 'Do poprawy',
};

export const LIBRARY_EXERCISE_TYPE_LABELS: Record<LibraryExerciseType, string> = {
  pytanie_otwarte: 'Pytanie otwarte',
  prawda_falsz: 'Prawda lub fałsz',
  jednokrotny_wybor: 'Pytanie jednokrotnego wyboru',
  uporzadkowanie: 'Uporządkowanie wydarzeń',
  dopasowanie: 'Dopasowanie pojęć',
  polecenie: 'Zwykłe polecenie do wykonania',
};

export const LIBRARY_LESSON_KIND_LABELS: Record<LibraryLessonKind, string> = {
  nowa_tresc: 'Nowa treść',
  powtorzenie: 'Powtórzenie',
  utrwalenie: 'Utrwalenie',
  swiateczne: 'Zajęcia świąteczne / okres liturgiczny',
};

export const LITURGICAL_SEASON_SUGGESTIONS = [
  'Okres zwykły',
  'Adwent',
  'Boże Narodzenie',
  'Wielki Post',
  'Triduum Paschalne / Wielkanoc',
  'Wspomnienie / święto',
] as const;

export const PRE_LESSON_CHECK_REMINDER =
  'Przed lekcją sprawdź poprawność materiału, źródła oraz zgodność z programem i podręcznikiem stosowanym w Twojej szkole.';

export const TEACHER_CHECKED_CONFIRMATION_TEXT =
  'Potwierdzam, że samodzielnie sprawdziłem ten materiał do wykorzystania na mojej lekcji. To indywidualna decyzja katechety, a nie zatwierdzenie przez Kościół lub diecezję.';

export interface LibraryLessonPart {
  id: string;
  title: string;
  durationMinutes: number;
  description: string;
  note: string;
}

export interface LibraryLessonItem {
  id: string;
  title: string;
  topic: string;
  grades: GradeLevel[];
  schoolYear: string;
  durationMinutes: number;
  lessonKind: LibraryLessonKind;
  workForm: string;
  curriculumInfo: string;
  programName: string;
  textbookName: string;
  mainGoal: string;
  specificGoals: string[];
  teacherRequirements: string;
  sourcesText: string;
  biblicalParaphrase: string;
  resources: string[];
  methods: string;
  parts: LibraryLessonPart[];
  summaryQuestions: string[];
  teacherNotes: string;
  keywords: string[];
  liturgicalSeason: string;
  status: LibraryMaterialStatus;
  needsRecheck?: boolean;
  linkedExerciseIds: string[];
  linkedQuizIds: string[];
  linkedWorksheetIds: string[];
  updatedAt: string;
  lastReviewedAt?: string;
}

export interface LibraryMatchingPair {
  id: string;
  term: string;
  definition: string;
}

export interface LibraryExerciseItem {
  id: string;
  title: string;
  grades: GradeLevel[];
  topic: string;
  exerciseType: LibraryExerciseType;
  instruction: string;
  content: string;
  options: string[];
  correctIndex: number;
  isTrue: boolean;
  orderingItems: string[];
  matchingPairs: LibraryMatchingPair[];
  teacherAnswerOrHint: string;
  sourcesText: string;
  estimatedMinutes: number;
  keywords: string[];
  liturgicalSeason: string;
  status: LibraryMaterialStatus;
  needsRecheck?: boolean;
  updatedAt: string;
  lastReviewedAt?: string;
}

export interface LibraryQuizQuestion {
  id: string;
  question: string;
  questionType: 'jednokrotny_wybor' | 'prawda_falsz';
  options: string[];
  correctIndex: number;
  isTrue: boolean;
  explanation: string;
  sourceText: string;
}

export interface LibraryQuizItem {
  id: string;
  title: string;
  grades: GradeLevel[];
  topic: string;
  questions: LibraryQuizQuestion[];
  keywords: string[];
  liturgicalSeason: string;
  status: LibraryMaterialStatus;
  needsRecheck?: boolean;
  updatedAt: string;
  lastReviewedAt?: string;
}

export interface LibraryWorksheetTask {
  id: string;
  title: string;
  instruction: string;
  content: string;
  answerLines: number;
  includeDateLine: boolean;
  teacherAnswer: string;
  sourceExerciseId?: string;
}

export interface LibraryWorksheetItem {
  id: string;
  title: string;
  topic: string;
  grades: GradeLevel[];
  introduction: string;
  includeDateField: boolean;
  tasks: LibraryWorksheetTask[];
  teacherNotesAndAnswers: string;
  keywords: string[];
  liturgicalSeason: string;
  status: LibraryMaterialStatus;
  needsRecheck?: boolean;
  linkedLessonIds: string[];
  updatedAt: string;
  lastReviewedAt?: string;
}

export interface TeacherLibraryData {
  schemaVersion: 1;
  exportedAt: string;
  lessons: LibraryLessonItem[];
  exercises: LibraryExerciseItem[];
  quizzes: LibraryQuizItem[];
  worksheets: LibraryWorksheetItem[];
}

export type AnyLibraryItem =
  | { kind: 'konspekt'; item: LibraryLessonItem }
  | { kind: 'cwiczenie'; item: LibraryExerciseItem }
  | { kind: 'quiz'; item: LibraryQuizItem }
  | { kind: 'karta_pracy'; item: LibraryWorksheetItem };

export interface LibraryFilters {
  query: string;
  grade: 'ALL' | GradeLevel;
  kind: 'ALL' | LibraryMaterialKind;
  topic: string;
  keyword: string;
  liturgicalSeason: string;
  status: 'ALL' | LibraryMaterialStatus;
}

export type BackupImportMode = 'append' | 'replace';
export type DuplicateAction = 'keep_both' | 'skip' | 'replace';

export interface DuplicateConflict {
  key: string; // `${kind}:${incomingId}`
  kind: LibraryMaterialKind;
  incomingId: string;
  existingId: string;
  title: string;
  reason: 'id' | 'title';
}
