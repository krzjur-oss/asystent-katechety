import {
  ADAPTATION_LABELS,
  AdaptationChecklist,
  AgeGroupKey,
  CURRICULUM_LABELS,
  GradeLevel,
  LESSON_TYPE_LABELS,
  LessonPlan,
  LessonSettings,
  LessonStage,
  VERIFY_LESSON_TEXT,
  WORK_FORM_LABELS,
} from '../types/lesson';

export function getAgeGroup(grade: GradeLevel): {
  key: AgeGroupKey;
  title: string;
  guidelines: string[];
} {
  if (grade === 'I' || grade === 'II' || grade === 'III') {
    return {
      key: 'I-III',
      title: 'Klasy I–III',
      guidelines: [
        'Krótkie opowiadanie i proste komunikaty.',
        'Ilustracja oraz rozpoznawanie postaci, znaków, gestów i symboli.',
        'Konkretne przykłady z życia dziecka.',
        'Proste pytania i nieskomplikowane ćwiczenia.',
      ],
    };
  }
  if (grade === 'IV' || grade === 'V' || grade === 'VI') {
    return {
      key: 'IV-VI',
      title: 'Klasy IV–VI',
      guidelines: [
        'Uporządkowanie wydarzeń i poznawanie historii zbawienia.',
        'Analiza prostych fragmentów biblijnych i omówienie znaczenia historii.',
        'Odniesienie treści wiary do życia rodzinnego, szkolnego i społecznego.',
        'Pytania wymagające krótkiego uzasadnienia.',
      ],
    };
  }
  return {
    key: 'VII-VIII',
    title: 'Klasy VII–VIII',
    guidelines: [
      'Analiza postaw bohaterów i rozmowa o motywacjach.',
      'Pytania o sens życia, wiarę, moralność i relacje.',
      'Odniesienie do bardziej złożonych sytuacji życiowych i współczesnej kultury.',
      'Kultura dialogu, szacunek wobec innych i uzasadnianie odpowiedzi.',
    ],
  };
}

export function rescaleStageMinutes(
  stages: LessonStage[],
  targetMinutes: number
): LessonStage[] {
  if (stages.length === 0) return [];
  const safeTarget = Math.max(stages.length, Math.round(targetMinutes || 45));
  const currentSum = stages.reduce((acc, s) => acc + Math.max(1, s.durationMinutes), 0);

  if (currentSum === safeTarget) {
    return stages;
  }

  const raw = stages.map((s) => (Math.max(1, s.durationMinutes) / currentSum) * safeTarget);
  const rounded = raw.map((val) => Math.max(1, Math.floor(val)));
  let diff = safeTarget - rounded.reduce((acc, v) => acc + v, 0);

  const remainders = raw.map((val, idx) => ({ idx, rem: val - Math.floor(val) }));

  if (diff > 0) {
    remainders.sort((a, b) => b.rem - a.rem);
    let i = 0;
    while (diff > 0) {
      rounded[remainders[i % remainders.length].idx] += 1;
      diff -= 1;
      i += 1;
    }
  } else if (diff < 0) {
    remainders.sort((a, b) => a.rem - b.rem);
    let i = 0;
    let guard = 0;
    while (diff < 0 && guard < 200) {
      const targetIdx = remainders[i % remainders.length].idx;
      if (rounded[targetIdx] > 1) {
        rounded[targetIdx] -= 1;
        diff += 1;
      }
      i += 1;
      guard += 1;
    }
  }

  return stages.map((stage, idx) => ({
    ...stage,
    durationMinutes: rounded[idx],
  }));
}

export function sumStageMinutes(stages: LessonStage[]): number {
  return stages.reduce(
    (acc, s) => acc + (Number.isFinite(s.durationMinutes) ? s.durationMinutes : 0),
    0
  );
}

export function formatLessonAsText(lesson: LessonPlan, settings: LessonSettings): string {
  const lines: string[] = [];
  lines.push(`KONSPEKT LEKCJI RELIGII – „Katecheza w szkole – asystent katechety”`);
  lines.push(`UWAGA: ${VERIFY_LESSON_TEXT}`);
  lines.push('');
  lines.push(`Klasa: ${lesson.grade}`);
  lines.push(`Temat: ${lesson.title}`);
  lines.push(`Czas trwania: ${lesson.durationMinutes} min`);
  if (lesson.schoolYear.trim()) {
    lines.push(`Rok szkolny: ${lesson.schoolYear.trim()}`);
  }
  if (lesson.lessonDate.trim()) {
    lines.push(`Data przeprowadzenia lekcji: ${lesson.lessonDate.trim()}`);
  }
  lines.push(`Rodzaj zajęć: ${LESSON_TYPE_LABELS[settings.lessonType]}`);
  lines.push(
    `Forma pracy: ${lesson.individualTeaching ? 'Nauczanie indywidualne (tryb dla jednego ucznia)' : WORK_FORM_LABELS[settings.workForm]}`
  );
  lines.push(`Wybrana podstawa: ${CURRICULUM_LABELS[settings.curriculumChoice]}`);
  if (settings.programName.trim()) {
    lines.push(`Program nauczania: ${settings.programName.trim()}`);
  }
  if (settings.textbookTitleAndNumber.trim()) {
    lines.push(`Podręcznik (tytuł i numer): ${settings.textbookTitleAndNumber.trim()}`);
  }
  if (settings.dioceseNotes.trim()) {
    lines.push(`Notatki dotyczące wskazań diecezji: ${settings.dioceseNotes.trim()}`);
  }
  if (lesson.biblicalReference.trim()) {
    lines.push(`Odniesienie biblijne: ${lesson.biblicalReference.trim()}`);
  }
  if (settings.curriculumExcerpt.trim()) {
    lines.push('');
    lines.push(`Wymagania / fragment podstawy wprowadzony przez użytkownika:`);
    lines.push(settings.curriculumExcerpt.trim());
  }
  lines.push('');
  lines.push(`1. CEL GŁÓWNY`);
  lines.push(lesson.mainGoal);
  lines.push('');
  lines.push(`2. CELE SZCZEGÓŁOWE`);
  lesson.specificGoals.forEach((goal, i) => lines.push(`${i + 1}. ${goal}`));
  lines.push('');
  lines.push(`3. METODY I FORMY PRACY`);
  lines.push(lesson.methodsAndForms);
  lines.push('');
  lines.push(`4. POMOCE DYDAKTYCZNE`);
  lesson.materials.forEach((mat) => lines.push(`- ${mat}`));
  lines.push('');
  const pastedQuote = lesson.biblicalQuotePasted.trim() || settings.pastedBiblicalText.trim();
  if (pastedQuote) {
    lines.push(`CYTAT BIBLIJNY (tekst wklejony przez katechetę):`);
    lines.push(pastedQuote);
    lines.push('');
  }
  lines.push(`PARAFRAZA (streszczenie własnymi słowami):`);
  lines.push(lesson.biblicalParaphrase);
  lines.push('');
  lines.push(`KOMENTARZ / NAUCZANIE KOŚCIOŁA:`);
  lines.push(lesson.churchTeachingNote);
  lines.push('');
  lines.push(`5. PRZEBIEG ZAJĘĆ (suma: ${sumStageMinutes(lesson.stages)} min)`);
  lesson.stages.forEach((stage, i) => {
    lines.push(`${i + 1}. ${stage.label} (${stage.durationMinutes} min)`);
    lines.push(`   Przebieg: ${stage.teacherAction}`);
    if (stage.studentPrompt.trim()) {
      lines.push(`   Dla uczniów: ${stage.studentPrompt}`);
    }
  });
  lines.push('');
  lines.push(`6. ĆWICZENIE`);
  lines.push(`${lesson.exerciseTitle}`);
  lines.push(lesson.exerciseInstructions);
  lines.push('');
  lines.push(`7. PYTANIA DO ROZMOWY I PODSUMOWANIA`);
  lesson.discussionQuestions.forEach((q, i) => lines.push(`- ${q}`));
  lesson.checkQuestions.forEach((q, i) => lines.push(`${i + 1}. ${q}`));
  lines.push('');
  lines.push(`8. MOŻLIWE DOSTOSOWANIE`);
  lines.push(lesson.adaptationTip);
  const activeAdaptations = (Object.keys(ADAPTATION_LABELS) as (keyof AdaptationChecklist)[])
    .filter((k) => lesson.adaptationChecklist?.[k])
    .map((k) => ADAPTATION_LABELS[k]);
  if (activeAdaptations.length > 0) {
    lines.push(`Wybrane ułatwienia: ${activeAdaptations.join(', ')}`);
  }
  lines.push('');
  if (lesson.homeworkOption.trim()) {
    lines.push(`9. OPCJONALNA PROPOZYCJA ZADANIA`);
    lines.push(lesson.homeworkOption);
    lines.push('');
  }
  if (lesson.teacherNotes.trim()) {
    lines.push(`10. WŁASNE NOTATKI KATECHETY`);
    lines.push(lesson.teacherNotes);
    lines.push('');
  }
  if (lesson.postLessonReflection.trim()) {
    lines.push(`11. NOTATKA PO LEKCJI (Co się sprawdziło? Co zmienić?)`);
    lines.push(lesson.postLessonReflection);
  }
  return lines.join('\n');
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function sanitizeFilename(name: string): string {
  return name
    .toLowerCase()
    .replace(/[ą]/g, 'a')
    .replace(/[ć]/g, 'c')
    .replace(/[ę]/g, 'e')
    .replace(/[ł]/g, 'l')
    .replace(/[ń]/g, 'n')
    .replace(/[ó]/g, 'o')
    .replace(/[ś]/g, 's')
    .replace(/[źż]/g, 'z')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'konspekt';
}

export function deterministicShuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
