import { z } from 'zod';

export const ALLOWED_GRADES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'] as const;
export const ALLOWED_LESSON_TYPES = [
  'wprowadzajaca',
  'poglebiajaca',
  'powtorzeniowa',
  'swieto_okres',
] as const;
export const ALLOWED_WORK_FORMS = [
  'cala_klasa',
  'grupy',
  'pary',
  'indywidualna',
  'nauczanie_indywidualne',
] as const;
export const ALLOWED_DIFFICULTIES = ['podstawowy', 'rozszerzony'] as const;
export const ALLOWED_CURRICULA = ['2018', '2025', 'nie_wiem'] as const;
export const ALLOWED_NOTE_TYPES = [
  'dydaktyka',
  'biblia',
  'nauczanie_kosciola',
] as const;

const trimmedString = (max: number) => z.string().trim().max(max);

export const generateLessonRequestSchema = z
  .object({
    grade: z.enum(ALLOWED_GRADES),
    topic: z.string().trim().min(3, 'Wpisz temat lekcji (co najmniej 3 znaki).').max(180),
    durationMinutes: z.number().int().min(15).max(180),
    lessonType: z.enum(ALLOWED_LESSON_TYPES),
    workForm: z.enum(ALLOWED_WORK_FORMS),
    difficulty: z.enum(ALLOWED_DIFFICULTIES),
    curriculumChoice: z.enum(ALLOWED_CURRICULA),
    individualTeaching: z.boolean(),
    programName: trimmedString(200).optional().default(''),
    textbookTitleAndNumber: trimmedString(200).optional().default(''),
    dioceseNotes: trimmedString(600).optional().default(''),
    curriculumExcerpt: trimmedString(1200).optional().default(''),
    biblicalReference: trimmedString(80).optional().default(''),
    teacherRemarks: trimmedString(600).optional().default(''),
    otherResources: trimmedString(160).optional().default(''),
    resources: z.array(trimmedString(60)).max(10).optional().default([]),
  })
  .strict();

export type ValidatedLessonRequest = z.infer<typeof generateLessonRequestSchema>;

const aiStageSchema = z.object({
  label: z.string().trim().min(1).max(160),
  durationMinutes: z.number().int().min(1).max(180),
  teacherAction: z.string().trim().max(1500),
  studentPrompt: z.string().trim().max(1200),
  noteType: z.enum(ALLOWED_NOTE_TYPES),
});

const aiMultipleChoiceSchema = z
  .object({
    question: z.string().trim().min(1).max(500),
    options: z.array(z.string().trim().min(1).max(300)).min(2).max(6),
    correctIndex: z.number().int().min(0),
    explanation: z.string().trim().max(600),
  })
  .superRefine((item, ctx) => {
    if (item.correctIndex >= item.options.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'correctIndex wykracza poza liczbę opcji odpowiedzi.',
      });
    }
  });

const aiTrueFalseSchema = z.object({
  statement: z.string().trim().min(1).max(500),
  isTrue: z.boolean(),
  explanation: z.string().trim().max(600),
});

const aiMatchingSchema = z.object({
  term: z.string().trim().min(1).max(200),
  definition: z.string().trim().min(1).max(400),
});

const aiOpenQuestionSchema = z.object({
  question: z.string().trim().min(1).max(500),
  reflectionHint: z.string().trim().max(500),
});

const aiOrderingSchema = z.object({
  text: z.string().trim().min(1).max(400),
  correctOrder: z.number().int().min(1).max(20),
});

const aiHeroScenarioSchema = z.object({
  situation: z.string().trim().min(1).max(700),
  question: z.string().trim().min(1).max(400),
  reflection: z.string().trim().max(600),
});

const aiFinishSentenceSchema = z.object({
  stem: z.string().trim().min(1).max(300),
  exampleCompletion: z.string().trim().max(400),
});

export const aiLessonResponseSchema = z.object({
  title: z.string().trim().min(1).max(240),
  biblicalReference: z.string().trim().max(120),
  biblicalParaphrase: z.string().trim().max(2500),
  churchTeachingNote: z.string().trim().max(2000),
  didacticNote: z.string().trim().max(2000),
  mainGoal: z.string().trim().min(1).max(800),
  specificGoals: z.array(z.string().trim().min(1).max(500)).min(1).max(10),
  methodsAndForms: z.string().trim().max(800),
  materials: z.array(z.string().trim().min(1).max(200)).max(20),
  stages: z.array(aiStageSchema).min(1).max(10),
  discussionQuestions: z.array(z.string().trim().min(1).max(400)).max(10),
  exerciseTitle: z.string().trim().max(200),
  exerciseInstructions: z.string().trim().max(1500),
  checkQuestions: z.array(z.string().trim().min(1).max(400)).max(10),
  adaptationTip: z.string().trim().max(1000),
  homeworkOption: z.string().trim().max(800),
  summaryPoints: z.array(z.string().trim().min(1).max(400)).max(10),
  multipleChoice: z.array(aiMultipleChoiceSchema).max(10),
  trueFalse: z.array(aiTrueFalseSchema).max(10),
  matching: z.array(aiMatchingSchema).max(12),
  openQuestions: z.array(aiOpenQuestionSchema).max(10),
  ordering: z.array(aiOrderingSchema).max(12),
  heroScenarios: z.array(aiHeroScenarioSchema).max(8),
  finishSentences: z.array(aiFinishSentenceSchema).max(10),
});

export type ValidatedAiLesson = z.infer<typeof aiLessonResponseSchema>;

export function validateAiLessonOutput(
  raw: Record<string, unknown>,
  expectedDurationMinutes: number
): { ok: true; lesson: ValidatedAiLesson } | { ok: false; reason: string } {
  const result = aiLessonResponseSchema.safeParse(raw);
  if (!result.success) {
    return {
      ok: false,
      reason: 'INVALID_AI_SCHEMA',
    };
  }

  const stageSum = result.data.stages.reduce(
    (acc, stage) => acc + stage.durationMinutes,
    0
  );
  if (stageSum !== expectedDurationMinutes) {
    return {
      ok: false,
      reason: 'STAGE_DURATION_MISMATCH',
    };
  }

  return { ok: true, lesson: result.data };
}
