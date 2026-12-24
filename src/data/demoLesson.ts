import {
  BiblicalEntry,
  DEMO_IMAGE_SAMARITAN,
  DoctrinalSource,
  LessonPlan,
  LessonSettings,
  createEmptyAdaptationChecklist,
  createEmptyReviewChecklist,
} from '../types/lesson';

export const DEFAULT_SCHOOL_YEAR = '2026/2027';

export const DEMO_SETTINGS: LessonSettings = {
  grade: 'IV',
  topic: 'Miłosierny Samarytanin – kto jest moim bliźnim?',
  durationMinutes: 45,
  lessonType: 'wprowadzajaca',
  workForm: 'cala_klasa',
  individualTeaching: false,
  difficulty: 'podstawowy',
  resources: ['Pismo Święte', 'komputer', 'projektor', 'kartki'],
  otherResources: '',
  teacherRemarks: '',
  schoolYear: DEFAULT_SCHOOL_YEAR,
  lessonDate: '',
  programName: '',
  textbookTitleAndNumber: '',
  curriculumChoice: 'nie_wiem',
  curriculumExcerpt: '',
  dioceseNotes: '',
  biblicalReference: 'Łk 10,25–37',
  pastedBiblicalText: '',
};

export const DEMO_LESSON: LessonPlan = {
  id: 'demo-milosierny-samarytanin',
  source: 'demo',
  savedAt: '2026-12-24T00:00:00.000Z',
  schoolYear: DEFAULT_SCHOOL_YEAR,
  lessonDate: '',
  title: 'Miłosierny Samarytanin – kto jest moim bliźnim?',
  grade: 'IV',
  durationMinutes: 45,
  individualTeaching: false,
  biblicalReference: 'Łk 10,25–37',
  biblicalQuotePasted: '',
  biblicalParaphrase:
    'Pewien uczony w Prawie zapytał Jezusa, kto jest jego bliźnim. W odpowiedzi Jezus opowiedział przypowieść o człowieku podróżującym z Jerozolimy do Jerycha. Po drodze został on napadnięty przez zbójców, którzy go okradli, pobili i zostawili ciężko rannego przy drodze. Tą samą trasą przechodził najpierw kapłan, a potem lewita – obaj jednak zobaczyli leżącego człowieka i ominęli go z daleka. Wreszcie zatrzymał się przy nim Samarytanin, czyli podróżny pochodzący z grupy niechętnie traktowanej przez ówczesnych mieszkańców Judei. Zrobiło mu się żal poszkodowanego: oczyścił i opatrzył jego rany, zawiózł go na swoim zwierzęciu do gospody, zaopiekował się nim i zapłacił gospodarzowi za dalszą pomoc. Na zakończenie Jezus zapytał rozmówcę, kto z tych trzech osób okazał się bliźnim dla napadniętego, a gdy usłyszał, że ten, który okazał mu miłosierdzie, zachęcił go, aby postępował w podobny sposób.',
  churchTeachingNote:
    'W nauczaniu Kościoła katolickiego przypowieść ta wyjaśnia znaczenie przykazania miłości bliźniego. Bliźnim jest każdy człowiek potrzebujący pomocy – niezależnie od pochodzenia, wyglądu, przekonań czy tego, czy go dobrze znamy. Miłosierdzie wyraża się nie tylko w życzliwych słowach, lecz przede wszystkim w konkretnym, mądrym i bezinteresownym działaniu.',
  didacticNote:
    'W rozmowie z klasą warto odwołać się do prostych, bezpiecznych sytuacji szkolnych (np. ktoś upuścił zeszyty, jest nowy w klasie, czuje się samotny na przerwie). Należy pamiętać, że w przypadku realnego zagrożenia lub wypadku zadaniem dziecka jest przede wszystkim zawołać osobę dorosłą i zadbać o własne bezpieczeństwo.',
  mainGoal:
    'Uczeń rozumie przesłanie przypowieści o Miłosiernym Samarytaninie i potrafi wyjaśnić, na czym polega postawa bliźniego w codziennych sytuacjach szkolnych i domowych.',
  specificGoals: [
    'Uczeń opowiada przypowieść z Ewangelii według św. Łukasza (Łk 10,25–37) własnymi słowami.',
    'Uczeń wskazuje i porównuje zachowania bohaterów przypowieści (kapłan, lewita, Samarytanin).',
    'Uczeń wyjaśnia pojęcie „bliźni” w świetle nauczania Jezusa – jako każdego człowieka w potrzebie.',
    'Uczeń podaje dwa przykłady bezpiecznej i życzliwej pomocy w środowisku szkolnym lub sąsiedzkim.',
  ],
  methodsAndForms:
    'Rozmowa kierowana, praca z tekstem biblijnym (lub jego parafrazą), analiza prostej sytuacji życiowej, krótkie ćwiczenie oraz podsumowujący quiz sprawdzający zrozumienie treści.',
  materials: [
    'Pismo Święte (do odczytania wybranego przekładu Łk 10,25–37 przez katechetę lub ucznia)',
    'Komputer i projektor lub tablica interaktywna do wyświetlenia slajdów',
    'Kartki do ćwiczenia „Jak mogę zareagować?” (lub wydrukowana karta pracy)',
    'Długopisy lub kredki dla uczniów',
  ],
  stages: [
    {
      id: 'stage-1',
      label: 'Rozpoczęcie i zainteresowanie tematem',
      durationMinutes: 8,
      teacherAction:
        'Przywitanie klasy i krótka rozmowa na start. Katecheta prosi uczniów o wyobrażenie sobie prostej sytuacji: ktoś na szkolnym korytarzu upuszcza rzeczy, gdy wszyscy spieszą się na przerwę. Kto jest wtedy obok? Co powstrzymuje przed zatrzymaniem się? Zapisanie na tablicy 2–3 słów: pośpiech, obojętność, pomoc.',
      studentPrompt:
        'Wyobraź sobie, że na przerwie komuś wysypują się rzeczy z plecaka. Co może sprawić, że ktoś się zatrzyma, a co sprawia, że ktoś idzie dalej?',
      noteType: 'dydaktyka',
    },
    {
      id: 'stage-2',
      label: 'Wprowadzenie treści',
      durationMinutes: 7,
      teacherAction:
        'Wyjaśnienie, dlaczego w czasach Jezusa pytanie „kto jest moim bliźnim?” było ważne i budziło dyskusje. Krótkie, neutralne wprowadzenie kontekstu: droga między Jerozolimą a Jerychem była stroma i niebezpieczna; Samarytanie i Żydzi na ogół nie utrzymywali bliskich kontaktów.',
      studentPrompt:
        'Kogo najczęściej nazywamy „bliskim”? Czy bliźnim jest tylko przyjaciel lub ktoś z rodziny?',
      noteType: 'nauczanie_kosciola',
    },
    {
      id: 'stage-3',
      label: 'Praca z tekstem biblijnym albo innym materiałem',
      durationMinutes: 10,
      teacherAction:
        'Odczytanie fragmentu Łk 10,25–37 z posiadanego przez katechetę wydania Pisma Świętego albo wyświetlenie krótkiej parafrazy i ilustracji w trybie „Pokaż uczniom”. Po wysłuchaniu uczniowie wskazują kolejno wszystkie postaci występujące w przypowieści i krótko opisują ich zachowanie.',
      studentPrompt:
        'Kto przeszedł obok rannego podróżnego? Co zrobił Samarytanin inaczej niż poprzednie osoby?',
      noteType: 'biblia',
    },
    {
      id: 'stage-4',
      label: 'Ćwiczenie lub rozmowa',
      durationMinutes: 10,
      teacherAction:
        'Przeprowadzenie ćwiczenia „Zatrzymać się czy przejść obok?” (w parach lub indywidualnie) oraz wspólne omówienie 2–3 odpowiedzi. Przypomnienie, że dziecko pomaga bezpiecznie – w trudnej lub niebezpiecznej sytuacji zawsze wzywa dorosłego.',
      studentPrompt:
        'Wybierz jedną sytuację ze szkoły i zastanów się, jaka byłaby życzliwa i bezpieczna reakcja.',
      noteType: 'dydaktyka',
    },
    {
      id: 'stage-5',
      label: 'Podsumowanie',
      durationMinutes: 7,
      teacherAction:
        'Wspólne rozwiązanie krótkiego quizu (3 pytania jednokrotnego wyboru) bez oceniania uczniów i bez tworzenia rankingu. Podsumowanie głównej myśli: bliźnim jest każdy człowiek, któremu możemy okazać dobro i szacunek.',
      studentPrompt:
        'Sprawdźmy razem, co zapamiętaliśmy z dzisiejszej przypowieści. Jedno zdanie, które warto zabrać ze sobą po tej lekcji.',
      noteType: 'nauczanie_kosciola',
    },
    {
      id: 'stage-6',
      label: 'Opcjonalna propozycja zadania do wykonania',
      durationMinutes: 3,
      teacherAction:
        'Zaproponowanie dobrowolnego, lekkiego zadania domowego: zauważ w najbliższych dniach jedną sytuację, w której ktoś potrzebuje drobnej życzliwości (np. pożyczenia przyboru, wysłuchania, pomocy w porządkach) albo zapisz w zeszycie trzy słowa kojarzące się z postawą Samarytanina.',
      studentPrompt:
        'Propozycja na kolejne dni: zapisz w zeszycie trzy słowa opisujące dobrego bliźniego albo narysuj prosty znak życzliwości.',
      noteType: 'dydaktyka',
    },
  ],
  discussionQuestions: [
    'Dlaczego kapłan i lewita mogli ominąć leżącego człowieka? Co czasem sprawia, że dziś także przechodzimy obojętnie?',
    'Co w zachowaniu Samarytanina wymagało od niego najwięcej wysiłku – zatrzymanie się, opatrywanie ran, poświęcenie czasu czy podzielenie się pieniędzmi?',
    'Czy każdą trudną sytuację uczeń powinien rozwiązywać sam? Kiedy mądrą pomocą jest zawołanie dorosłego?',
  ],
  exerciseTitle: 'Ćwiczenie: „Zatrzymać się czy przejść obok?”',
  exerciseInstructions:
    'Przeczytaj trzy krótkie sytuacje i dla każdej dopisz jedną życzliwą, a przy tym bezpieczną reakcję: (1) Nowy uczeń stoi sam w czasie przerwy i nie wie, gdzie jest sala. (2) Koleżanka upuściła na korytarzu kartki z notatkami. (3) Na podwórku nieznajomy starszy człowiek źle się poczuł i usiadł na ławce (wskazówka: pamiętaj o bezpieczeństwie i wezwaniu dorosłego).',
  exerciseWorksheetLines: 5,
  checkQuestions: [
    'Jakiej odpowiedzi udzielił Jezus, gdy zapytano Go: „Kto jest moim bliźnim?”',
    'Na czym polega różnica między samą litością a postawą miłosierdzia opisaną w przypowieści?',
    'Wymień dwie bezpieczne formy pomocy, które możesz okazać w szkole.',
  ],
  adaptationTip:
    'Propozycja do rozważenia przez nauczyciela (nie stanowi diagnozy ucznia): przygotuj prostą kartę z trzema etapami historii (napad – ominięcie – pomoc). Podczas rozmowy dawaj więcej czasu na odpowiedź, nie wymagaj głośnego czytania i pozwól odpowiedzieć ustnie jednym zdaniem lub poprzez wskazanie właściwego zdania na karcie.',
  adaptationChecklist: createEmptyAdaptationChecklist(),
  homeworkOption:
    'Propozycja dobrowolna: wklej lub zapisz w zeszycie wybrane przez siebie hasło podsumowujące przypowieść (np. „Zauważam, nie omijam”).',
  summaryPoints: [
    'Bliźnim jest każdy człowiek potrzebujący pomocy – także ktoś, kogo nie znamy dobrze.',
    'Miłosierdzie to zauważenie drugiego człowieka i mądra, konkretna pomoc.',
    'W sytuacjach zagrażających zdrowiu lub bezpieczeństwu najlepszą pomocą ze strony dziecka jest szybkie zawiadomienie dorosłego.',
  ],
  teacherNotes: '',
  postLessonReflection: '',
  imageUrl: DEMO_IMAGE_SAMARITAN,
  activities: {
    multipleChoice: [
      {
        id: 'mc-1',
        question: 'Kto w przypowieści Jezusa zatrzymał się, aby pomóc rannemu podróżnemu?',
        options: ['Kapłan', 'Lewita', 'Samarytanin', 'Jeden ze zbójców'],
        correctIndex: 2,
        explanation:
          'Zatrzymał się dopiero Samarytanin, mimo że w tamtych czasach Samarytanie i mieszkańcy Judei rzadko sobie pomagali. Jezus pokazał w ten sposób, że dobroć nie zna granic.',
      },
      {
        id: 'mc-2',
        question: 'Kogo – według przesłania tej przypowieści – nazywamy swoim bliźnim?',
        options: [
          'Tylko członków najbliższej rodziny',
          'Wyłącznie przyjaciół z klasy',
          'Każdego człowieka, który potrzebuje życzliwości i pomocy',
          'Tylko osoby mieszkające w tym samym bloku',
        ],
        correctIndex: 2,
        explanation:
          'Jezus odwrócił pytanie uczonego w Prawie: nie chodzi o to, kogo zaliczyć do „swoich”, lecz o to, by samemu stać się bliźnim dla każdego potrzebującego.',
      },
      {
        id: 'mc-3',
        question: 'Co jest najmądrzejszą reakcją dziecka, gdy widzi dorosłą osobę, która nagle źle się poczuła?',
        options: [
          'Próbować samodzielnie ją podnieść i zaprowadzić do domu',
          'Natychmiast zawiadomić zaufanego dorosłego (np. rodzica, nauczyciela)',
          'Udawać, że się tego nie widzi',
          'Czekać godzinę, czy sama sobie poradzi',
        ],
        correctIndex: 1,
        explanation:
          'Odpowiedzialna pomoc uwzględnia nasze możliwości i bezpieczeństwo. Zawiadomienie dorosłego lub służb ratunkowych przez opiekuna to realna i bardzo ważna pomoc.',
      },
    ],
    trueFalse: [
      {
        id: 'tf-1',
        statement: 'Samarytanin nie tylko opatrzył rany podróżnego, ale także zadbał o jego dalszą opiekę w gospodzie.',
        isTrue: true,
        explanation:
          'Tak. Przypowieść podkreśla troskę wytrwałą i konkretną: opatrzenie ran, transport oraz opłacenie dalszego pobytu w gospodzie.',
      },
      {
        id: 'tf-2',
        statement: 'Przypowieść o Miłosiernym Samarytaninie została opowiedziana jako odpowiedź na pytanie, czy należy uczyć się geografii Judei.',
        isTrue: false,
        explanation:
          'Nie. Jezus opowiedział ją w odpowiedzi na pytanie uczonego w Prawie: „Kto jest moim bliźnim?” (Łk 10,29).',
      },
      {
        id: 'tf-3',
        statement: 'Miłosierdzie w codziennym życiu może oznaczać drobny gest, taki jak zauważenie samotnego kolegi i zaproszenie go do rozmowy.',
        isTrue: true,
        explanation:
          'Tak. W szkolnej codzienności konkretna życzliwość i brak obojętności są bliskim odpowiednikiem postawy z przypowieści.',
      },
    ],
    matching: [
      {
        id: 'mat-1',
        term: 'Przypowieść',
        definition: 'Krótkie opowiadanie Jezusa z życia wzięte, które pomaga zrozumieć ważną prawdę o Bogu i relacjach między ludźmi.',
      },
      {
        id: 'mat-2',
        term: 'Miłosierdzie',
        definition: 'Wrażliwość na trudną sytuację drugiego człowieka połączona z konkretnym działaniem, aby mu pomóc.',
      },
      {
        id: 'mat-3',
        term: 'Obojętność',
        definition: 'Przejście obok potrzebującej osoby tak, jakby jej nie było lub jakby nas to w ogóle nie dotyczyło.',
      },
      {
        id: 'mat-4',
        term: 'Bliźni',
        definition: 'Każdy człowiek spotkany na naszej drodze, niezależnie od tego, czy go dobrze znamy i czym się od nas różni.',
      },
    ],
    openQuestions: [
      {
        id: 'oq-1',
        question: 'Jak myślisz: dlaczego czasem trudniej jest zatrzymać się przy kimś w szkole, niż tylko powiedzieć o nim dobre słowo?',
        reflectionHint:
          'Warto zwrócić uwagę na pośpiech, obawę przed opinią grupy albo niepewność, jak zareagować. Pomaga już sama życzliwa obecność i brak wyśmiewania.',
      },
      {
        id: 'oq-2',
        question: 'Czym różni się pomaganie dla pochwały od pomagania bezinteresownego?',
        reflectionHint:
          'Pomaganie dla pochwały skupia się na „ja”; bezinteresowna pomoc skupia się na rzeczywistej potrzebie drugiego człowieka, nawet gdy nikt inny tego nie zauważa.',
      },
    ],
    ordering: [
      {
        id: 'ord-1',
        text: 'Podróżny w drodze z Jerozolimy do Jerycha zostaje napadnięty i porzucony przy drodze.',
        correctOrder: 1,
      },
      {
        id: 'ord-2',
        text: 'Kapłan widzi leżącego człowieka, ale przechodzi obok i idzie dalej.',
        correctOrder: 2,
      },
      {
        id: 'ord-3',
        text: 'Lewita również zauważa poszkodowanego, jednak mija go z daleka.',
        correctOrder: 3,
      },
      {
        id: 'ord-4',
        text: 'Samarytanin zatrzymuje się, opatruje rany i przewozi rannego do gospody.',
        correctOrder: 4,
      },
      {
        id: 'ord-5',
        text: 'Samarytanin płaci gospodarzowi i prosi o dalszą opiekę nad poszkodowanym.',
        correctOrder: 5,
      },
    ],
    heroScenarios: [
      {
        id: 'hs-1',
        situation:
          'Na przerwie nowy uczeń siedzi sam przy ławce i nie potrafi znaleźć sali na kolejną lekcję. Kilka osób śpieszy się do sklepiku.',
        question: 'Co zrobiłby człowiek kierujący się postawą Miłosiernego Samarytanina?',
        reflection:
          'Zatrzymałby się na chwilę, życzliwie się przedstawił i wskazał drogę do właściwej sali (albo zaprowadził tam razem). To prosty, bezpieczny gest bez szukania pochwały.',
      },
      {
        id: 'hs-2',
        situation:
          'W szatni ktoś z klasy upuścił worek i część rzeczy rozsypała się po podłodze. Część osób żartuje i przechodzi dalej.',
        question: 'Jaką spokojną i mądrą reakcję można wybrać w takiej sytuacji?',
        reflection:
          'Pomóc spokojnie pozbierać rzeczy i nie przyłączać się do wyśmiewania. Wobec żartów wystarcza krótka, życzliwa postawa: „Pomóżmy to szybko zebrać”.',
      },
    ],
    finishSentences: [
      {
        id: 'fs-1',
        stem: 'W przypowieści Jezusa moim bliźnim jest…',
        exampleCompletion: '…każdy człowiek, który potrzebuje życzliwości, szacunku lub mądrej pomocy.',
      },
      {
        id: 'fs-2',
        stem: 'Miłosierdzie różni się od obojętności tym, że…',
        exampleCompletion: '…nie kończy się na spojrzeniu z daleka, ale prowadzi do konkretnego dobra.',
      },
      {
        id: 'fs-3',
        stem: 'Gdy sytuacja jest niebezpieczna albo przekracza moje możliwości, najlepiej…',
        exampleCompletion: '…niezwłocznie zawiadomić zaufaną osobę dorosłą.',
      },
    ],
  },
  reviewStatus: 'wersja_robocza',
  reviewVersion: 1,
  reviewChecklist: createEmptyReviewChecklist(),
  reviewHistory: [
    {
      id: 'hist-demo-init',
      version: 1,
      date: '2026-12-24T00:00:00.000Z',
      status: 'wersja_robocza',
      summary: 'Utworzono przykładową lekcję pokazową jako wersję roboczą do sprawdzenia przez katechetę.',
      usedSourceTitles: [],
    },
  ],
  doctrinalClaims: [
    {
      id: 'claim-1',
      statement:
        'Przypowieść o Miłosiernym Samarytaninie (Łk 10,25–37) przedstawiona jest w formie krótkiego streszczenia własnymi słowami.',
      contentKind: 'parafraza',
      sourceId: 'src-lk-10-25-37',
    },
    {
      id: 'claim-2',
      statement:
        'Bliźnim jest każdy człowiek potrzebujący pomocy — niezależnie od pochodzenia czy znajomości.',
      contentKind: 'komentarz_dydaktyczny',
      sourceId: 'src-lk-10-25-37',
    },
  ],
};

export const DEMO_DOCTRINAL_SOURCES: DoctrinalSource[] = [
  {
    id: 'src-lk-10-25-37',
    title: 'Ewangelia według św. Łukasza (Przypowieść o Miłosiernym Samarytaninie)',
    authorOrInstitution: 'Pismo Święte',
    location: 'Łk 10,25–37',
    editionOrVersion: 'Nie wskazano — wklej tekst z posiadanego wydania',
    updatedAt: '2026-12-24',
    sourceText: '',
    origin: 'uzytkownik',
  },
];

export const DEMO_BIBLICAL_LIBRARY: BiblicalEntry[] = [
  {
    id: 'bib-lk-10-25-37',
    reference: 'Łk 10,25–37',
    title: 'Przypowieść o Miłosiernym Samarytaninie',
    quotePasted: '',
    paraphrase: DEMO_LESSON.biblicalParaphrase,
    commentary: DEMO_LESSON.churchTeachingNote,
    guidingQuestions: [
      'Jakie pytanie zapoczątkowało opowiedzenie tej przypowieści?',
      'Które trzy postaci przeszły drogą z Jerozolimy do Jerycha?',
      'Jakie konkretne gesty wykonał Samarytanin?',
    ],
    exerciseIdea:
      'Uporządkuj wydarzenia z przypowieści i porównaj zachowania bohaterów w tabeli dwukolumnowej (kto przeszedł obok / kto pomógł).',
    updatedAt: '2026-12-24T00:00:00.000Z',
  },
];

export function createEmptySettings(): LessonSettings {
  return {
    grade: 'IV',
    topic: '',
    durationMinutes: 45,
    lessonType: 'wprowadzajaca',
    workForm: 'cala_klasa',
    individualTeaching: false,
    difficulty: 'podstawowy',
    resources: ['Pismo Święte', 'komputer', 'projektor', 'kartki'],
    otherResources: '',
    teacherRemarks: '',
    schoolYear: DEFAULT_SCHOOL_YEAR,
    lessonDate: '',
    programName: '',
    textbookTitleAndNumber: '',
    curriculumChoice: 'nie_wiem',
    curriculumExcerpt: '',
    dioceseNotes: '',
    biblicalReference: '',
    pastedBiblicalText: '',
  };
}
