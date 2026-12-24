import type {
  DoctrinalClaim,
  DoctrinalSource,
  LessonPlan,
  ReviewChecklist,
} from '../types/lesson.ts';
import { MISSING_SOURCE_LABEL } from '../types/lesson.ts';

export interface CheckFinding {
  id: string;
  category:
    | 'cytat_parafraza'
    | 'zrodla'
    | 'kkk'
    | 'sakramenty'
    | 'status_prezentacji';
  severity: 'ok' | 'warning' | 'error';
  message: string;
}

export interface ClaimVerificationResult {
  verified: boolean;
  label: string;
  source?: DoctrinalSource;
}

export function isSourceCompleteAndVerified(source?: DoctrinalSource): boolean {
  if (!source) return false;
  return (
    source.title.trim().length > 0 &&
    source.authorOrInstitution.trim().length > 0 &&
    source.sourceText.trim().length >= 10
  );
}

export function resolveClaimVerification(
  claim: DoctrinalClaim,
  sources: DoctrinalSource[]
): ClaimVerificationResult {
  if (!claim.sourceId) {
    return {
      verified: false,
      label: MISSING_SOURCE_LABEL,
    };
  }
  const source = sources.find((s) => s.id === claim.sourceId);
  if (!isSourceCompleteAndVerified(source)) {
    return {
      verified: false,
      label: MISSING_SOURCE_LABEL,
      source,
    };
  }
  return {
    verified: true,
    label: `Źródło dostępne do wglądu: ${source!.title}${
      source!.location ? ` (${source!.location})` : ''
    }`,
    source,
  };
}

export function detectQuoteWithoutSource(
  claims: DoctrinalClaim[],
  sources: DoctrinalSource[],
  pastedBiblicalQuote: string
): CheckFinding[] {
  const findings: CheckFinding[] = [];

  for (const claim of claims) {
    if (claim.contentKind === 'tekst_zrodlowy') {
      const check = resolveClaimVerification(claim, sources);
      if (!check.verified) {
        findings.push({
          id: `quote-no-src-${claim.id}`,
          category: 'cytat_parafraza',
          severity: 'error',
          message: `Fragment oznaczony jako „Tekst źródłowy” nie ma potwierdzonego pełnego tekstu źródłowego: „${claim.statement.slice(
            0,
            70
          )}”. Zmień oznaczenie na „Parafraza” albo wklej zweryfikowane źródło.`,
        });
      }
    }
  }

  if (pastedBiblicalQuote.trim().length > 0) {
    const hasQuoteSource = sources.some(
      (s) => isSourceCompleteAndVerified(s) && s.sourceText.trim().length >= 10
    );
    if (!hasQuoteSource) {
      findings.push({
        id: 'pasted-quote-missing-meta',
        category: 'cytat_parafraza',
        severity: 'warning',
        message:
          'Wklejono cytat biblijny, ale nie przypisano go jeszcze do wpisu w rejestrze źródeł (z tytułem, wydaniem i tekstem).',
      });
    }
  }

  return findings;
}

/**
 * Wykrywa odniesienia do punktów Katechizmu Kościoła Katolickiego (np. „KKK 1324”),
 * jeśli brakuje odpowiadającego źródła z wprowadzonym tekstem w rejestrze źródeł.
 */
export function detectUnverifiedCatechismRefs(
  text: string,
  sources: DoctrinalSource[]
): CheckFinding[] {
  const findings: CheckFinding[] = [];
  const regex = /\b(?:KKK|Katechizm(?:u|ie)?\s+Kościoła\s+Katolickiego)\s*(?:nr|pkt|p\.)?\s*(\d{1,4})/gi;
  const seen = new Set<string>();
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const paragraphNum = match[1];
    if (seen.has(paragraphNum)) continue;
    seen.add(paragraphNum);

    const hasVerifiedSource = sources.some((src) => {
      if (!isSourceCompleteAndVerified(src)) return false;
      const inTitle = /KKK|Katechizm/i.test(src.title);
      const inLocation = new RegExp(`\\b${paragraphNum}\\b`).test(src.location);
      return inTitle && inLocation;
    });

    if (!hasVerifiedSource) {
      findings.push({
        id: `unverified-kkk-${paragraphNum}`,
        category: 'kkk',
        severity: 'error',
        message: `Wykryto odniesienie do punktu KKK ${paragraphNum} bez potwierdzonego tekstu źródłowego w rejestrze źródeł. Nie używaj niezweryfikowanych numerów punktów Katechizmu.`,
      });
    }
  }

  return findings;
}

const SACRAMENT_ERROR_PATTERNS: { id: string; pattern: RegExp; message: string }[] = [
  {
    id: 'euch-only-symbol',
    pattern: /eucharysti\w*[^.]{0,60}(?:tylko|wyłącznie|jedynie)\s+symbol/i,
    message:
      'Uwaga doktrynalna (Eucharystia): wykryto sformułowanie sugerujące, że Eucharystia jest „tylko/wyłącznie symbolem”. Nauczanie Kościoła katolickiego wyznaje rzeczywistą obecność Chrystusa.',
  },
  {
    id: 'euch-not-real-presence',
    pattern:
      /(?:chrystus|jezus)[^.]{0,40}nie\s+jest\s+(?:rzeczywiście|naprawdę|realnie)\s+obecny[^.]{0,40}eucharysti/i,
    message:
      'Uwaga doktrynalna (Eucharystia): wykryto zdanie przeczące rzeczywistej obecności Chrystusa w Eucharystii.',
  },
  {
    id: 'euch-just-bread',
    pattern: /(?:hosti\w*|konsekrowan\w*\s+chleb)[^.]{0,40}(?:zwykł\w*|tylko)\s+chleb/i,
    message:
      'Uwaga doktrynalna (Eucharystia): wykryto sformułowanie sprowadzające konsekrowany chleb do „zwykłego chleba”.',
  },
  {
    id: 'baptism-no-grace',
    pattern:
      /chrzest[^.]{0,60}nie\s+(?:gładzi|usuwa|zmywa)\s+grzechu\s+pierworodnego/i,
    message:
      'Uwaga doktrynalna (chrzest): wykryto twierdzenie przeczące temu, że chrzest gładzi grzech pierworodny.',
  },
  {
    id: 'baptism-only-ritual',
    pattern: /chrzest[^.]{0,50}(?:tylko|wyłącznie|jedynie)\s+(?:tradycj|rytuał|zwyczaj|imprez)/i,
    message:
      'Uwaga doktrynalna (chrzest): wykryto sformułowanie redukujące sakrament chrztu wyłącznie do tradycji lub zwyczaju.',
  },
  {
    id: 'baptism-not-church',
    pattern: /chrzest[^.]{0,50}nie\s+włącza\s+do\s+kościoł/i,
    message:
      'Uwaga doktrynalna (chrzest): wykryto twierdzenie przeczące temu, że chrzest włącza człowieka do wspólnoty Kościoła.',
  },
];

export function detectObviousSacramentalErrors(text: string): CheckFinding[] {
  const findings: CheckFinding[] = [];
  for (const rule of SACRAMENT_ERROR_PATTERNS) {
    if (rule.pattern.test(text)) {
      findings.push({
        id: rule.id,
        category: 'sakramenty',
        severity: 'error',
        message: rule.message,
      });
    }
  }
  return findings;
}

export function canDisplayAsVerified(lesson: Pick<LessonPlan, 'reviewStatus'>): boolean {
  return lesson.reviewStatus === 'sprawdzony_przez_katechete';
}

export function areAllChecklistItemsChecked(checklist: ReviewChecklist): boolean {
  return Boolean(
    checklist.doctrinalCorrectness &&
      checklist.sourceAlignment &&
      checklist.quoteAndParaphraseLabeling &&
      checklist.ageAppropriateLanguage &&
      checklist.curriculumAlignment &&
      checklist.quizAnswerCorrectness &&
      checklist.additionalConsultationChecked
  );
}

export function collectLessonTextForChecks(lesson: LessonPlan): string {
  const parts: string[] = [
    lesson.title,
    lesson.biblicalQuotePasted,
    lesson.biblicalParaphrase,
    lesson.churchTeachingNote,
    lesson.didacticNote,
    lesson.mainGoal,
    ...lesson.specificGoals,
    ...lesson.stages.map((s) => `${s.label} ${s.teacherAction} ${s.studentPrompt}`),
    ...lesson.doctrinalClaims.map((c) => c.statement),
    ...lesson.summaryPoints,
  ];
  return parts.filter(Boolean).join('\n');
}

export function runAllDoctrinalChecks(
  lesson: LessonPlan,
  sources: DoctrinalSource[]
): CheckFinding[] {
  const findings: CheckFinding[] = [];
  const fullText = collectLessonTextForChecks(lesson);

  // 1. Cytat vs parafraza
  findings.push(
    ...detectQuoteWithoutSource(
      lesson.doctrinalClaims,
      sources,
      lesson.biblicalQuotePasted
    )
  );

  // 2. Twierdzenia religijne bez potwierdzonego źródła
  for (const claim of lesson.doctrinalClaims) {
    if (claim.contentKind === 'wymaga_sprawdzenia' || !resolveClaimVerification(claim, sources).verified) {
      if (claim.contentKind !== 'tekst_zrodlowy') {
        findings.push({
          id: `claim-unverified-${claim.id}`,
          category: 'zrodla',
          severity: 'warning',
          message: `${MISSING_SOURCE_LABEL}: „${claim.statement.slice(0, 80)}”.`,
        });
      }
    }
  }

  // 3. Numery punktów KKK bez zweryfikowanego tekstu źródłowego
  findings.push(...detectUnverifiedCatechismRefs(fullText, sources));

  // 4. Oczywiste błędy o Eucharystii i chrzcie
  findings.push(...detectObviousSacramentalErrors(fullText));

  // 5. Status prezentacji
  if (!canDisplayAsVerified(lesson)) {
    findings.push({
      id: 'status-draft',
      category: 'status_prezentacji',
      severity: 'warning',
      message:
        'Materiał nie ma statusu „Sprawdzony przez katechetę” — w trybie „Pokaż uczniom” nie może być przedstawiany jako sprawdzony.',
    });
  }

  if (findings.length === 0) {
    findings.push({
      id: 'all-automated-ok',
      category: 'zrodla',
      severity: 'ok',
      message:
        'Automatyczne kontrole nie wykryły braków ani oczywistych błędów. Pamiętaj, że wynik ten nie zastępuje merytorycznej oceny katechety.',
    });
  }

  return findings;
}

/**
 * Sprawdza, czy zmodyfikowano merytoryczną treść lekcji (poza samymi polami przeglądu/notatek).
 * Jeśli materiał był wcześniej „Sprawdzony przez katechetę”, automatycznie cofa status
 * do „Wersja robocza”, zwiększa numer wersji i dopisuje wpis do historii.
 */
export function hasSubstantiveLessonChanged(prev: LessonPlan, next: LessonPlan): boolean {
  const pickSubstantive = (l: LessonPlan) =>
    JSON.stringify({
      title: l.title,
      grade: l.grade,
      durationMinutes: l.durationMinutes,
      biblicalReference: l.biblicalReference,
      biblicalQuotePasted: l.biblicalQuotePasted,
      biblicalParaphrase: l.biblicalParaphrase,
      churchTeachingNote: l.churchTeachingNote,
      didacticNote: l.didacticNote,
      mainGoal: l.mainGoal,
      specificGoals: l.specificGoals,
      methodsAndForms: l.methodsAndForms,
      materials: l.materials,
      stages: l.stages,
      discussionQuestions: l.discussionQuestions,
      exerciseTitle: l.exerciseTitle,
      exerciseInstructions: l.exerciseInstructions,
      checkQuestions: l.checkQuestions,
      summaryPoints: l.summaryPoints,
      activities: l.activities,
      doctrinalClaims: l.doctrinalClaims,
    });
  return pickSubstantive(prev) !== pickSubstantive(next);
}

export function applyReviewInvalidationOnEdit(
  prev: LessonPlan,
  next: LessonPlan,
  sources: DoctrinalSource[]
): LessonPlan {
  if (
    prev.reviewStatus === 'sprawdzony_przez_katechete' &&
    hasSubstantiveLessonChanged(prev, next)
  ) {
    const nextVersion = (prev.reviewVersion || 1) + 1;
    const usedSourceTitles = next.doctrinalClaims
      .map((c) => sources.find((s) => s.id === c.sourceId)?.title)
      .filter((t): t is string => Boolean(t));

    return {
      ...next,
      reviewStatus: 'wersja_robocza',
      reviewVersion: nextVersion,
      reviewHistory: [
        {
          id: `hist-${Date.now()}`,
          version: nextVersion,
          date: new Date().toISOString(),
          status: 'wersja_robocza',
          summary: 'Materiał zmieniony po sprawdzeniu — wymaga ponownego przeglądu.',
          usedSourceTitles: Array.from(new Set(usedSourceTitles)),
        },
        ...(next.reviewHistory ?? []),
      ],
    };
  }
  return next;
}
