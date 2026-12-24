export type GradeLevel = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI' | 'VII' | 'VIII';

export type AgeGroupKey = 'I-III' | 'IV-VI' | 'VII-VIII';

export type LessonType =
  | 'wprowadzajaca'
  | 'poglebiajaca'
  | 'powtorzeniowa'
  | 'swieto_okres';

export type WorkForm =
  | 'cala_klasa'
  | 'grupy'
  | 'pary'
  | 'indywidualna'
  | 'nauczanie_indywidualne';

export type DifficultyLevel = 'podstawowy' | 'rozszerzony';

export type CurriculumChoice = '2018' | '2025' | 'nie_wiem';

export type ResourceOption =
  | 'Pismo Święte'
  | 'komputer'
  | 'projektor'
  | 'tablica interaktywna'
  | 'kartki'
  | 'inne';

export interface ClassCurriculumProfile {
  curriculumChoice: CurriculumChoice;
  programName: string;
  textbookTitleAndNumber: string;
  curriculumExcerpt: string;
  dioceseNotes: string;
}

export interface LessonSettings {
  grade: GradeLevel;
  topic: string;
  durationMinutes: number;
  lessonType: LessonType;
  workForm: WorkForm;
  individualTeaching: boolean;
  difficulty: DifficultyLevel;
  resources: ResourceOption[];
  otherResources: string;
  teacherRemarks: string;
  schoolYear: string;
  lessonDate: string;
  programName: string;
  textbookTitleAndNumber: string;
  curriculumChoice: CurriculumChoice;
  curriculumExcerpt: string;
  dioceseNotes: string;
  biblicalReference: string;
  pastedBiblicalText: string;
}

export interface LessonStage {
  id: string;
  label: string;
  durationMinutes: number;
  teacherAction: string;
  studentPrompt: string;
  noteType: 'dydaktyka' | 'biblia' | 'nauczanie_kosciola';
}

export interface MultipleChoiceItem {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface TrueFalseItem {
  id: string;
  statement: string;
  isTrue: boolean;
  explanation: string;
}

export interface MatchingPair {
  id: string;
  term: string;
  definition: string;
}

export interface OpenDiscussionItem {
  id: string;
  question: string;
  reflectionHint: string;
}

export interface OrderingItem {
  id: string;
  text: string;
  correctOrder: number;
}

export interface HeroScenarioItem {
  id: string;
  situation: string;
  question: string;
  reflection: string;
}

export interface FinishSentenceItem {
  id: string;
  stem: string;
  exampleCompletion: string;
}

export interface LessonActivities {
  multipleChoice: MultipleChoiceItem[];
  trueFalse: TrueFalseItem[];
  matching: MatchingPair[];
  openQuestions: OpenDiscussionItem[];
  ordering: OrderingItem[];
  heroScenarios: HeroScenarioItem[];
  finishSentences: FinishSentenceItem[];
}

export interface AdaptationChecklist {
  largerFont: boolean;
  highContrast: boolean;
  shorterInstructions: boolean;
  fewerQuizOptions: boolean;
  stepByStep: boolean;
  extraTime: boolean;
  oralInsteadOfWritten: boolean;
  hideDistractions: boolean;
}

export interface LessonPlan {
  id: string;
  source: 'demo' | 'ai' | 'manual';
  savedAt?: string;
  schoolYear: string;
  lessonDate: string;
  title: string;
  grade: GradeLevel;
  durationMinutes: number;
  individualTeaching: boolean;
  biblicalReference: string;
  biblicalQuotePasted: string;
  biblicalParaphrase: string;
  churchTeachingNote: string;
  didacticNote: string;
  mainGoal: string;
  specificGoals: string[];
  methodsAndForms: string;
  materials: string[];
  stages: LessonStage[];
  discussionQuestions: string[];
  exerciseTitle: string;
  exerciseInstructions: string;
  exerciseWorksheetLines: number;
  checkQuestions: string[];
  adaptationTip: string;
  adaptationChecklist: AdaptationChecklist;
  homeworkOption: string;
  summaryPoints: string[];
  teacherNotes: string;
  postLessonReflection: string;
  imageUrl?: string;
  activities: LessonActivities;
  reviewStatus: ReviewStatus;
  reviewVersion: number;
  lastReviewedAt?: string;
  reviewChecklist: ReviewChecklist;
  reviewHistory: ReviewHistoryEntry[];
  doctrinalClaims: DoctrinalClaim[];
}

export interface BiblicalEntry {
  id: string;
  reference: string;
  title: string;
  quotePasted: string;
  paraphrase: string;
  commentary: string;
  guidingQuestions: string[];
  exerciseIdea: string;
  translationOrEdition?: string;
  authorOrTranslator?: string;
  sourceNote?: string;
  updatedAt: string;
}

export const GRADE_LEVELS: GradeLevel[] = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

export const LESSON_TYPE_LABELS: Record<LessonType, string> = {
  wprowadzajaca: 'Nowa treść (lekcja wprowadzająca)',
  poglebiajaca: 'Utrwalenie i pogłębienie',
  powtorzeniowa: 'Powtórzenie',
  swieto_okres: 'Zajęcia świąteczne / okres liturgiczny',
};

export const WORK_FORM_LABELS: Record<WorkForm, string> = {
  cala_klasa: 'Z całą klasą',
  grupy: 'Praca w grupach',
  pary: 'Praca w parach',
  indywidualna: 'Praca indywidualna',
  nauczanie_indywidualne: 'Nauczanie indywidualne',
};

export const DIFFICULTY_LABELS: Record<DifficultyLevel, string> = {
  podstawowy: 'Poziom podstawowy',
  rozszerzony: 'Poziom rozszerzony',
};

export const CURRICULUM_LABELS: Record<CurriculumChoice, string> = {
  '2018': 'Podstawa z 2018 r.',
  '2025': 'Nowa podstawa z 2025 r.',
  nie_wiem: 'Nie wiem — sprawdzę program i podręcznik',
};

export const RESOURCE_OPTIONS: ResourceOption[] = [
  'Pismo Święte',
  'komputer',
  'projektor',
  'tablica interaktywna',
  'kartki',
  'inne',
];

export const ADAPTATION_LABELS: Record<keyof AdaptationChecklist, string> = {
  largerFont: 'Większa czcionka',
  highContrast: 'Wysoki kontrast',
  shorterInstructions: 'Krótsze polecenia',
  fewerQuizOptions: 'Mniejsza liczba odpowiedzi w pytaniu',
  stepByStep: 'Podział dłuższego zadania na etapy',
  extraTime: 'Dodatkowy czas na wykonanie ćwiczenia',
  oralInsteadOfWritten: 'Możliwość pracy ustnej zamiast pisemnej',
  hideDistractions: 'Ukrycie elementów rozpraszających',
};

export const TRANSITION_NOTICE_TEXT =
  'Nowa podstawa i zgodne z nią materiały są wprowadzane etapami. Najwcześniejsze terminy to: od 1 września 2027 r. dla klas I, IV i VII; od 1 września 2028 r. dla klas II, V i VIII; od 1 września 2029 r. dla klasy III. W okresie przejściowym sprawdź program i zatwierdzony podręcznik używany w Twojej szkole oraz aktualne wskazania diecezji.';

export const VERIFY_CURRICULUM_TEXT =
  'Sprawdź zgodność konspektu z programem, podręcznikiem oraz aktualnymi wskazaniami swojej diecezji.';

export const VERIFY_LESSON_TEXT =
  'Materiał wymaga sprawdzenia przez katechetę przed wykorzystaniem na lekcji.';

export const PRIVACY_AI_WARNING_TEXT =
  'Nie wpisuj danych pozwalających zidentyfikować ucznia ani informacji o jego zdrowiu, rodzinie, sytuacji osobistej czy przekonaniach. Treść wysłana do generatora AI opuszcza urządzenie i trafia do skonfigurowanego dostawcy.';

export const DEMO_IMAGE_HERO = './src/assets/images/hero_katecheza_desk_1798105244655.jpg';
export const DEMO_IMAGE_SAMARITAN = './src/assets/images/parable_good_samaritan_1798105243076.jpg';

export type ContentTag =
  | 'tekst_zrodlowy'
  | 'parafraza'
  | 'komentarz_dydaktyczny'
  | 'wymaga_sprawdzenia';

export type ReviewStatus =
  | 'wersja_robocza'
  | 'do_konsultacji'
  | 'sprawdzony_przez_katechete'
  | 'wycofany_do_poprawy';

export interface DoctrinalSource {
  id: string;
  title: string;
  authorOrInstitution: string;
  location: string;
  editionOrVersion: string;
  updatedAt: string;
  sourceText: string;
  origin: 'uzytkownik' | 'administrator';
}

export interface DoctrinalClaim {
  id: string;
  statement: string;
  contentKind: ContentTag;
  sourceId?: string;
}

export interface ReviewChecklist {
  doctrinalCorrectness: boolean;
  sourceAlignment: boolean;
  quoteAndParaphraseLabeling: boolean;
  ageAppropriateLanguage: boolean;
  curriculumAlignment: boolean;
  quizAnswerCorrectness: boolean;
  additionalConsultationChecked: boolean;
  additionalConsultationNote: string;
}

export interface ReviewHistoryEntry {
  id: string;
  version: number;
  date: string;
  status: ReviewStatus;
  summary: string;
  usedSourceTitles: string[];
}

export const CONTENT_TAG_LABELS: Record<ContentTag, string> = {
  tekst_zrodlowy: 'Tekst źródłowy',
  parafraza: 'Parafraza',
  komentarz_dydaktyczny: 'Komentarz lub propozycja dydaktyczna',
  wymaga_sprawdzenia: 'Treść wymagająca sprawdzenia',
};

export const REVIEW_STATUS_LABELS: Record<ReviewStatus, string> = {
  wersja_robocza: 'Wersja robocza',
  do_konsultacji: 'Do konsultacji',
  sprawdzony_przez_katechete: 'Sprawdzony przez katechetę',
  wycofany_do_poprawy: 'Wycofany do poprawy',
};

export const REVIEW_CHECKLIST_LABELS: {
  key: Exclude<keyof ReviewChecklist, 'additionalConsultationNote'>;
  label: string;
}[] = [
  { key: 'doctrinalCorrectness', label: 'Poprawność doktrynalna' },
  { key: 'sourceAlignment', label: 'Zgodność ze wskazanym źródłem' },
  {
    key: 'quoteAndParaphraseLabeling',
    label: 'Właściwe oznaczenie cytatu i parafrazy',
  },
  { key: 'ageAppropriateLanguage', label: 'Język odpowiedni do wieku' },
  {
    key: 'curriculumAlignment',
    label: 'Zgodność z wybranym programem nauczania',
  },
  { key: 'quizAnswerCorrectness', label: 'Poprawność odpowiedzi w quizie' },
  {
    key: 'additionalConsultationChecked',
    label: 'Sprawdzono ewentualną potrzebę dodatkowej konsultacji',
  },
];

export const MISSING_SOURCE_LABEL =
  'Wymaga sprawdzenia — brak potwierdzonego źródła';

export const TEACHER_APPROVAL_BUTTON_LABEL =
  'Sprawdziłem materiał do wykorzystania na mojej lekcji';

export const TEACHER_APPROVAL_EXPLANATION =
  'Jest to indywidualna decyzja katechety, a nie urzędowe zatwierdzenie przez władzę kościelną.';

export const PUBLIC_SHARING_CONSULTATION_NOTICE =
  'Jeżeli aplikacja lub przygotowane materiały mają zostać udostępnione innym szkołom albo publicznie, skonsultuj ich treść, formę i sposób udostępniania z właściwym wydziałem katechetycznym.';

export const NO_DOCTRINAL_GUARANTEE_NOTICE =
  'Sama aplikacja ani sztuczna inteligencja nie gwarantują bezbłędności doktrynalnej. Ostateczna ocena treści należy zawsze do katechety.';

export function createEmptyReviewChecklist(): ReviewChecklist {
  return {
    doctrinalCorrectness: false,
    sourceAlignment: false,
    quoteAndParaphraseLabeling: false,
    ageAppropriateLanguage: false,
    curriculumAlignment: false,
    quizAnswerCorrectness: false,
    additionalConsultationChecked: false,
    additionalConsultationNote: '',
  };
}

export function createEmptyAdaptationChecklist(): AdaptationChecklist {
  return {
    largerFont: false,
    highContrast: false,
    shorterInstructions: false,
    fewerQuizOptions: false,
    stepByStep: false,
    extraTime: true,
    oralInsteadOfWritten: false,
    hideDistractions: false,
  };
}

export function createEmptyClassProfile(): ClassCurriculumProfile {
  return {
    curriculumChoice: 'nie_wiem',
    programName: '',
    textbookTitleAndNumber: '',
    curriculumExcerpt: '',
    dioceseNotes: '',
  };
}
