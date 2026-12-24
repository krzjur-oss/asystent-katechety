import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyLibraryStatusOnEdit,
  compareLessonDuration,
  createDemoTeacherLibrary,
  detectBackupDuplicates,
  filterLibraryItems,
  findLessonsUsingMaterial,
  findWorksheetsUsingExercise,
  mergeLibraryBackup,
  sumLessonPartMinutes,
  validateAndParseLibraryBackup,
} from '../src/utils/libraryUtils.ts';
import type { LibraryFilters, LibraryLessonItem } from '../src/types/library.ts';

function baseFilters(): LibraryFilters {
  return {
    query: '',
    grade: 'ALL',
    kind: 'ALL',
    topic: '',
    keyword: '',
    liturgicalSeason: '',
    status: 'ALL',
  };
}

test('demo library contains Miłosierny Samarytanin set marked as wersja_robocza with matching 45 min duration', () => {
  const demo = createDemoTeacherLibrary();

  assert.equal(demo.lessons.length, 1);
  assert.equal(demo.exercises.length, 1);
  assert.equal(demo.quizzes.length, 1);
  assert.equal(demo.worksheets.length, 1);

  const lesson = demo.lessons[0];
  assert.equal(lesson.title, 'Miłosierny Samarytanin – kto jest moim bliźnim?');
  assert.deepEqual(lesson.grades, ['IV']);
  assert.equal(lesson.durationMinutes, 45);
  assert.equal(lesson.status, 'wersja_robocza');
  assert.equal(sumLessonPartMinutes(lesson.parts), 45);

  const cmp = compareLessonDuration(lesson.durationMinutes, lesson.parts);
  assert.equal(cmp.state, 'match');
  assert.equal(cmp.diff, 0);

  assert.equal(demo.exercises[0].exerciseType, 'uporzadkowanie');
  assert.equal(demo.exercises[0].status, 'wersja_robocza');
  assert.equal(demo.quizzes[0].questions.length, 3);
  assert.equal(demo.quizzes[0].status, 'wersja_robocza');
  assert.equal(demo.worksheets[0].tasks.length, 2);
  assert.equal(demo.worksheets[0].status, 'wersja_robocza');
});

test('compareLessonDuration detects over and under planned duration', () => {
  const parts = [
    { id: '1', title: 'Wstęp', durationMinutes: 10, description: '', note: '' },
    { id: '2', title: 'Rozwinięcie', durationMinutes: 25, description: '', note: '' },
  ];

  const under = compareLessonDuration(45, parts);
  assert.equal(under.state, 'under');
  assert.equal(under.sum, 35);
  assert.equal(under.diff, -10);

  const over = compareLessonDuration(30, parts);
  assert.equal(over.state, 'over');
  assert.equal(over.sum, 35);
  assert.equal(over.diff, 5);
});

test('exercise linked to multiple lessons and referenced in worksheet is detected properly', () => {
  const demo = createDemoTeacherLibrary();
  const exerciseId = demo.exercises[0].id;
  const secondLesson: LibraryLessonItem = {
    ...demo.lessons[0],
    id: 'lib-les-drugi',
    title: 'Powtórzenie: przypowieści Jezusa',
    linkedExerciseIds: [exerciseId],
    linkedQuizIds: [],
    linkedWorksheetIds: [],
  };

  const library = {
    ...demo,
    lessons: [...demo.lessons, secondLesson],
  };

  const usingLessons = findLessonsUsingMaterial(library, 'cwiczenie', exerciseId);
  assert.equal(usingLessons.length, 2);
  assert.deepEqual(
    usingLessons.map((l) => l.id),
    [demo.lessons[0].id, 'lib-les-drugi']
  );

  const usingWorksheets = findWorksheetsUsingExercise(library, exerciseId);
  assert.equal(usingWorksheets.length, 1);
  assert.equal(usingWorksheets[0].id, demo.worksheets[0].id);
});

test('filterLibraryItems supports grade, kind, topic, keyword, liturgicalSeason, status, and text query', () => {
  const demo = createDemoTeacherLibrary();

  assert.equal(filterLibraryItems(demo, baseFilters()).length, 4);
  assert.equal(filterLibraryItems(demo, { ...baseFilters(), kind: 'quiz' }).length, 1);
  assert.equal(filterLibraryItems(demo, { ...baseFilters(), grade: 'V' }).length, 0);
  assert.equal(filterLibraryItems(demo, { ...baseFilters(), grade: 'IV' }).length, 4);
  assert.equal(
    filterLibraryItems(demo, { ...baseFilters(), status: 'sprawdzony_przez_katechete' }).length,
    0
  );
  assert.equal(
    filterLibraryItems(demo, { ...baseFilters(), topic: 'bliźnim' }).length,
    4
  );
  assert.equal(
    filterLibraryItems(demo, { ...baseFilters(), keyword: 'kolejność' }).length,
    1
  );
  assert.equal(
    filterLibraryItems(demo, { ...baseFilters(), liturgicalSeason: 'zwykły' }).length,
    4
  );
  assert.equal(
    filterLibraryItems(demo, { ...baseFilters(), query: 'zatrzymać się' }).length,
    1
  );
});

test('applyLibraryStatusOnEdit resets sprawdzony_przez_katechete to do_sprawdzenia when content changes', () => {
  const demo = createDemoTeacherLibrary();
  const checked = {
    ...demo.lessons[0],
    status: 'sprawdzony_przez_katechete' as const,
    needsRecheck: false,
    lastReviewedAt: '2026-12-24T01:00:00.000Z',
  };

  // Zmiana treści bez świadomej zmiany statusu -> wymusza ponowne sprawdzenie
  const edited = applyLibraryStatusOnEdit(checked, {
    ...checked,
    mainGoal: 'Zmieniony cel główny lekcji.',
  });
  assert.equal(edited.status, 'do_sprawdzenia');
  assert.equal(edited.needsRecheck, true);

  // Brak zmian merytorycznych -> zachowuje status sprawdzonego
  const unchanged = applyLibraryStatusOnEdit(checked, { ...checked });
  assert.equal(unchanged.status, 'sprawdzony_przez_katechete');
  assert.equal(unchanged.needsRecheck, false);

  // Świadoma zmiana z wersji roboczej na sprawdzony -> ustawia lastReviewedAt
  const promoted = applyLibraryStatusOnEdit(demo.lessons[0], {
    ...demo.lessons[0],
    status: 'sprawdzony_przez_katechete',
  });
  assert.equal(promoted.status, 'sprawdzony_przez_katechete');
  assert.equal(promoted.needsRecheck, false);
  assert.ok(promoted.lastReviewedAt);
});

test('validateAndParseLibraryBackup rejects invalid JSON and non-library objects', () => {
  const invalidJson = validateAndParseLibraryBackup('{to nie jest json');
  assert.equal(invalidJson.ok, false);

  const wrongArray = validateAndParseLibraryBackup('[]');
  assert.equal(wrongArray.ok, false);

  const wrongObject = validateAndParseLibraryBackup('{"hello":"world"}');
  assert.equal(wrongObject.ok, false);
});

test('detectBackupDuplicates and mergeLibraryBackup handle append (keep_both, skip, replace) and replace mode', () => {
  const existing = createDemoTeacherLibrary();
  const incoming = createDemoTeacherLibrary();
  incoming.lessons[0] = {
    ...incoming.lessons[0],
    mainGoal: 'Zaktualizowany cel z kopii.',
  };
  incoming.exercises.push({
    ...incoming.exercises[0],
    id: 'lib-ex-nowe',
    title: 'Nowe ćwiczenie z importu',
  });

  const parsed = validateAndParseLibraryBackup(JSON.stringify(incoming));
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  const conflicts = detectBackupDuplicates(existing, parsed.data);
  assert.equal(conflicts.length, 4); // lesson, exercise, quiz, worksheet by id

  // Tryb dopisania z różnymi decyzjami dla duplikatów
  const merged = mergeLibraryBackup(existing, parsed.data, 'append', {
    [`konspekt:${existing.lessons[0].id}`]: 'replace',
    [`cwiczenie:${existing.exercises[0].id}`]: 'skip',
    [`quiz:${existing.quizzes[0].id}`]: 'keep_both',
    [`karta_pracy:${existing.worksheets[0].id}`]: 'skip',
  });

  assert.equal(merged.lessons.length, 1);
  assert.equal(merged.lessons[0].mainGoal, 'Zaktualizowany cel z kopii.');
  assert.equal(merged.exercises.length, 2); // existing + new (dup skipped)
  assert.equal(merged.quizzes.length, 2); // kept both
  assert.equal(merged.worksheets.length, 1); // dup skipped

  // Tryb pełnego zastąpienia
  const replaced = mergeLibraryBackup(existing, parsed.data, 'replace');
  assert.equal(replaced.exercises.length, 2);
  assert.equal(replaced.quizzes.length, 1);
});
