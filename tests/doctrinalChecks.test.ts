import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyReviewInvalidationOnEdit,
  canDisplayAsVerified,
  detectObviousSacramentalErrors,
  detectQuoteWithoutSource,
  detectUnverifiedCatechismRefs,
  resolveClaimVerification,
} from '../src/utils/doctrinalChecks.ts';
import type { DoctrinalSource, LessonPlan } from '../src/types/lesson.ts';
import { MISSING_SOURCE_LABEL } from '../src/types/lesson.ts';

const verifiedBibSource: DoctrinalSource = {
  id: 'src-bib-1',
  title: 'Ewangelia według św. Łukasza',
  authorOrInstitution: 'Pismo Święte',
  location: 'Łk 10,25–37',
  editionOrVersion: 'Wydanie wprowadzone przez katechetę',
  updatedAt: '2026-12-24',
  sourceText: 'Tekst źródłowy wprowadzony samodzielnie przez katechetę z posiadanego wydania.',
  origin: 'uzytkownik',
};

const emptyNumberOnlySource: DoctrinalSource = {
  id: 'src-bare-kkk',
  title: 'Katechizm Kościoła Katolickiego',
  authorOrInstitution: 'Stolica Apostolska',
  location: 'KKK 1324',
  editionOrVersion: '',
  updatedAt: '2026-12-24',
  sourceText: '',
  origin: 'uzytkownik',
};

describe('Kontrola zgodności z nauczaniem Kościoła', () => {
  it('1. Rozróżnia cytat (tekst źródłowy) bez potwierdzonego źródła od parafrazy', () => {
    const quoteFindings = detectQuoteWithoutSource(
      [
        {
          id: 'c1',
          statement: 'Przytoczone słowa przypowieści bez załączonego wydania.',
          contentKind: 'tekst_zrodlowy',
        },
        {
          id: 'c2',
          statement: 'Streszczenie przypowieści własnymi słowami.',
          contentKind: 'parafraza',
        },
      ],
      [],
      ''
    );

    assert.equal(quoteFindings.length, 1);
    assert.equal(quoteFindings[0].category, 'cytat_parafraza');
    assert.equal(quoteFindings[0].severity, 'error');
  });

  it('2. Nie traktuje samego numeru źródła bez tekstu źródłowego jako dowodu poprawności', () => {
    const unverified = resolveClaimVerification(
      {
        id: 'c-bare',
        statement: 'Eucharystia jest źródłem i szczytem życia.',
        contentKind: 'komentarz_dydaktyczny',
        sourceId: emptyNumberOnlySource.id,
      },
      [emptyNumberOnlySource]
    );
    assert.equal(unverified.verified, false);
    assert.equal(unverified.label, MISSING_SOURCE_LABEL);

    const verified = resolveClaimVerification(
      {
        id: 'c-ok',
        statement: 'Przypowieść o Miłosiernym Samarytaninie.',
        contentKind: 'tekst_zrodlowy',
        sourceId: verifiedBibSource.id,
      },
      [verifiedBibSource]
    );
    assert.equal(verified.verified, true);
  });

  it('3. Wykrywa niezweryfikowane / potencjalnie wymyślone numery punktów Katechizmu', () => {
    const findingsNoSource = detectUnverifiedCatechismRefs(
      'Jak mówi KKK 1324 oraz KKK 9999, jest to ważne nauczanie.',
      [emptyNumberOnlySource]
    );
    assert.equal(findingsNoSource.length, 2);
    assert.equal(findingsNoSource[0].category, 'kkk');

    const realKkkSource: DoctrinalSource = {
      ...emptyNumberOnlySource,
      sourceText: 'Rzeczywisty tekst punktu wprowadzony z zatwierdzonego wydania Katechizmu.',
    };
    const findingsWithVerified1324 = detectUnverifiedCatechismRefs(
      'Porównaj z KKK 1324.',
      [realKkkSource]
    );
    assert.equal(findingsWithVerified1324.length, 0);
  });

  it('4. Wykrywa oczywiste błędy w treściach o Eucharystii i chrzcie', () => {
    const errors = detectObviousSacramentalErrors(
      'Eucharystia jest wyłącznie symbolem wspólnego posiłku. Chrzest to tylko tradycja rodzinna i chrzest nie gładzi grzechu pierworodnego.'
    );
    assert.equal(errors.length, 3);
    assert.ok(errors.every((e) => e.category === 'sakramenty' && e.severity === 'error'));

    const clean = detectObviousSacramentalErrors(
      'W Eucharystii Chrystus jest rzeczywiście obecny. Chrzest gładzi grzech pierworodny i włącza do wspólnoty Kościoła.'
    );
    assert.equal(clean.length, 0);
  });

  it('5. Nie pozwala traktować wersji roboczej jako sprawdzonej i cofa status po zmianie treści', () => {
    assert.equal(canDisplayAsVerified({ reviewStatus: 'wersja_robocza' }), false);
    assert.equal(canDisplayAsVerified({ reviewStatus: 'do_konsultacji' }), false);
    assert.equal(canDisplayAsVerified({ reviewStatus: 'wycofany_do_poprawy' }), false);
    assert.equal(canDisplayAsVerified({ reviewStatus: 'sprawdzony_przez_katechete' }), true);

    const baseLesson = {
      id: 'l1',
      source: 'demo',
      schoolYear: '2026/2027',
      lessonDate: '',
      title: 'Test',
      grade: 'IV',
      durationMinutes: 45,
      individualTeaching: false,
      biblicalReference: 'Łk 10,25–37',
      biblicalQuotePasted: '',
      biblicalParaphrase: 'Pierwotna parafraza',
      churchTeachingNote: 'Pierwotny komentarz',
      didacticNote: '',
      mainGoal: 'Cel',
      specificGoals: ['Cel 1'],
      methodsAndForms: 'Rozmowa',
      materials: ['Kartki'],
      stages: [],
      discussionQuestions: [],
      exerciseTitle: 'Ćwiczenie',
      exerciseInstructions: 'Instrukcja',
      exerciseWorksheetLines: 4,
      checkQuestions: [],
      adaptationTip: '',
      adaptationChecklist: {
        largerFont: false,
        highContrast: false,
        shorterInstructions: false,
        fewerQuizOptions: false,
        stepByStep: false,
        extraTime: true,
        oralInsteadOfWritten: false,
        hideDistractions: false,
      },
      homeworkOption: '',
      summaryPoints: [],
      teacherNotes: '',
      postLessonReflection: '',
      activities: {
        multipleChoice: [],
        trueFalse: [],
        matching: [],
        openQuestions: [],
        ordering: [],
        heroScenarios: [],
        finishSentences: [],
      },
      reviewStatus: 'sprawdzony_przez_katechete',
      reviewVersion: 1,
      reviewChecklist: {
        doctrinalCorrectness: true,
        sourceAlignment: true,
        quoteAndParaphraseLabeling: true,
        ageAppropriateLanguage: true,
        curriculumAlignment: true,
        quizAnswerCorrectness: true,
        additionalConsultationChecked: true,
        additionalConsultationNote: '',
      },
      reviewHistory: [],
      doctrinalClaims: [],
    } satisfies LessonPlan;

    const edited = applyReviewInvalidationOnEdit(
      baseLesson,
      { ...baseLesson, biblicalParaphrase: 'Zmieniona parafraza' },
      [verifiedBibSource]
    );
    assert.equal(edited.reviewStatus, 'wersja_robocza');
    assert.equal(edited.reviewVersion, 2);
    assert.equal(edited.reviewHistory.length, 1);
  });
});
