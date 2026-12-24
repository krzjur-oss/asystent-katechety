import express from 'express';
import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_GRADES = new Set(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']);
const ALLOWED_LESSON_TYPES = new Set([
  'wprowadzajaca',
  'poglebiajaca',
  'powtorzeniowa',
  'swieto_okres',
]);
const ALLOWED_WORK_FORMS = new Set([
  'cala_klasa',
  'grupy',
  'pary',
  'indywidualna',
  'nauczanie_indywidualne',
]);
const ALLOWED_DIFFICULTIES = new Set(['podstawowy', 'rozszerzony']);
const ALLOWED_CURRICULA = new Set(['2018', '2025', 'nie_wiem']);

const LESSON_TYPE_MAP: Record<string, string> = {
  wprowadzajaca: 'lekcja wprowadzająca',
  poglebiajaca: 'lekcja pogłębiająca',
  powtorzeniowa: 'lekcja powtórzeniowa',
  swieto_okres: 'zajęcia związane ze świętem lub okresem liturgicznym',
};

const WORK_FORM_MAP: Record<string, string> = {
  cala_klasa: 'cała klasa',
  grupy: 'praca w grupach',
  pary: 'praca w parach',
  indywidualna: 'praca indywidualna',
  nauczanie_indywidualne: 'nauczanie indywidualne',
};

function sanitizeString(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function getAgeGuidanceForPrompt(grade: string): string {
  if (grade === 'I' || grade === 'II' || grade === 'III') {
    return 'Klasy I–III: krótkie i proste komunikaty, konkretne przykłady z życia dziecka, opowiadania biblijne językiem dla młodszych dzieci, rozpoznawanie znaków/gestów/symboli, nieskomplikowane ćwiczenia.';
  }
  if (grade === 'IV' || grade === 'V' || grade === 'VI') {
    return 'Klasy IV–VI: poznawanie historii zbawienia, analiza prostych fragmentów biblijnych, łączenie treści wiary z życiem rodzinnym, szkolnym i społecznym, pytania wymagające krótkiego uzasadnienia.';
  }
  return 'Klasy VII–VIII: pytania o sens życia, wiarę, moralność i relacje, analizowanie sytuacji życiowych, refleksja i uzasadnianie odpowiedzi, kultura dialogu i szacunek wobec innych, łączenie treści religijnych ze współczesną kulturą.';
}

const LESSON_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    biblicalReference: { type: 'string' },
    biblicalParaphrase: { type: 'string' },
    churchTeachingNote: { type: 'string' },
    didacticNote: { type: 'string' },
    mainGoal: { type: 'string' },
    specificGoals: {
      type: 'array',
      items: { type: 'string' },
    },
    methodsAndForms: { type: 'string' },
    materials: {
      type: 'array',
      items: { type: 'string' },
    },
    stages: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          durationMinutes: { type: 'integer' },
          teacherAction: { type: 'string' },
          studentPrompt: { type: 'string' },
          noteType: { type: 'string' },
        },
        required: ['label', 'durationMinutes', 'teacherAction', 'studentPrompt', 'noteType'],
      },
    },
    discussionQuestions: {
      type: 'array',
      items: { type: 'string' },
    },
    exerciseTitle: { type: 'string' },
    exerciseInstructions: { type: 'string' },
    checkQuestions: {
      type: 'array',
      items: { type: 'string' },
    },
    adaptationTip: { type: 'string' },
    homeworkOption: { type: 'string' },
    summaryPoints: {
      type: 'array',
      items: { type: 'string' },
    },
    multipleChoice: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          options: { type: 'array', items: { type: 'string' } },
          correctIndex: { type: 'integer' },
          explanation: { type: 'string' },
        },
        required: ['question', 'options', 'correctIndex', 'explanation'],
      },
    },
    trueFalse: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          statement: { type: 'string' },
          isTrue: { type: 'boolean' },
          explanation: { type: 'string' },
        },
        required: ['statement', 'isTrue', 'explanation'],
      },
    },
    matching: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          term: { type: 'string' },
          definition: { type: 'string' },
        },
        required: ['term', 'definition'],
      },
    },
    openQuestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          reflectionHint: { type: 'string' },
        },
        required: ['question', 'reflectionHint'],
      },
    },
    ordering: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          text: { type: 'string' },
          correctOrder: { type: 'integer' },
        },
        required: ['text', 'correctOrder'],
      },
    },
    heroScenarios: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          situation: { type: 'string' },
          question: { type: 'string' },
          reflection: { type: 'string' },
        },
        required: ['situation', 'question', 'reflection'],
      },
    },
    finishSentences: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          stem: { type: 'string' },
          exampleCompletion: { type: 'string' },
        },
        required: ['stem', 'exampleCompletion'],
      },
    },
  },
  required: [
    'title',
    'biblicalReference',
    'biblicalParaphrase',
    'churchTeachingNote',
    'didacticNote',
    'mainGoal',
    'specificGoals',
    'methodsAndForms',
    'materials',
    'stages',
    'discussionQuestions',
    'exerciseTitle',
    'exerciseInstructions',
    'checkQuestions',
    'adaptationTip',
    'homeworkOption',
    'summaryPoints',
    'multipleChoice',
    'trueFalse',
    'matching',
    'openQuestions',
    'ordering',
    'heroScenarios',
    'finishSentences',
  ],
};

type AiProviderId = 'gemini' | 'magisterium' | 'openai' | 'openai_compatible';

interface ResolvedAiConfig {
  provider: AiProviderId;
  providerLabel: string;
  apiKey: string;
  model: string;
  baseUrl?: string;
}

const DEFAULT_BASE_URLS = {
  magisterium: 'https://www.magisterium.com/api/v1',
  openai: 'https://api.openai.com/v1',
} as const;

const DEFAULT_MODELS: Record<AiProviderId, string> = {
  gemini: 'gemini-helium',
  magisterium: 'magisterium-1',
  openai: 'gpt-4o-mini',
  openai_compatible: 'gpt-4o-mini',
};

function isUsableApiKey(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (trimmed.length < 10) return false;
  if (
    trimmed === 'MY_GEMINI_API_KEY' ||
    trimmed === 'MY_AI_API_KEY' ||
    trimmed === 'MY_MAGISTERIUM_API_KEY' ||
    trimmed === 'MY_OPENAI_API_KEY'
  ) {
    return false;
  }
  return true;
}

function isBlockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.startsWith('127.') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    host.startsWith('169.254.') ||
    host.startsWith('fc') ||
    host.startsWith('fd') ||
    host.startsWith('fe80:')
  ) {
    return true;
  }
  const m172 = /^172\.(\d{1,3})\./.exec(host);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

function validateExternalHttpsBaseUrl(raw: string | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    if (isBlockedHostname(parsed.hostname)) return null;
    return parsed.href.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

function resolveAiConfig(): ResolvedAiConfig | null {
  const explicit = (process.env.AI_PROVIDER || '').trim().toLowerCase();
  const customKey = process.env.AI_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  const magisteriumKey = process.env.MAGISTERIUM_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  const customModel = (process.env.AI_MODEL || '').trim();
  const customBaseUrl = validateExternalHttpsBaseUrl(process.env.AI_BASE_URL);

  const pickProvider = (): AiProviderId | null => {
    if (
      explicit === 'gemini' ||
      explicit === 'magisterium' ||
      explicit === 'openai' ||
      explicit === 'openai_compatible'
    ) {
      return explicit;
    }
    if (isUsableApiKey(geminiKey)) return 'gemini';
    if (isUsableApiKey(magisteriumKey)) return 'magisterium';
    if (isUsableApiKey(openaiKey)) return 'openai';
    if (isUsableApiKey(customKey) && customBaseUrl) return 'openai_compatible';
    return null;
  };

  const provider = pickProvider();
  if (!provider) return null;

  if (provider === 'gemini') {
    const apiKey = isUsableApiKey(customKey) ? customKey.trim() : isUsableApiKey(geminiKey) ? geminiKey.trim() : '';
    if (!apiKey) return null;
    return {
      provider,
      providerLabel: 'Gemini',
      apiKey,
      model: customModel || DEFAULT_MODELS.gemini,
    };
  }

  if (provider === 'magisterium') {
    const apiKey = isUsableApiKey(customKey)
      ? customKey.trim()
      : isUsableApiKey(magisteriumKey)
        ? magisteriumKey.trim()
        : '';
    if (!apiKey) return null;
    const baseUrl = customBaseUrl || DEFAULT_BASE_URLS.magisterium;
    return {
      provider,
      providerLabel: 'Magisterium AI',
      apiKey,
      baseUrl,
      model: customModel || DEFAULT_MODELS.magisterium,
    };
  }

  if (provider === 'openai') {
    const apiKey = isUsableApiKey(customKey)
      ? customKey.trim()
      : isUsableApiKey(openaiKey)
        ? openaiKey.trim()
        : '';
    if (!apiKey) return null;
    const baseUrl = customBaseUrl || DEFAULT_BASE_URLS.openai;
    return {
      provider,
      providerLabel: 'OpenAI',
      apiKey,
      baseUrl,
      model: customModel || DEFAULT_MODELS.openai,
    };
  }

  if (!isUsableApiKey(customKey) || !customBaseUrl) return null;
  return {
    provider: 'openai_compatible',
    providerLabel: 'API zgodne z OpenAI',
    apiKey: customKey.trim(),
    baseUrl: customBaseUrl,
    model: customModel || DEFAULT_MODELS.openai_compatible,
  };
}

function extractJsonObject(rawText: string): Record<string, unknown> {
  const cleaned = rawText.trim();
  const fencedMatch = /```(?:json)?\s*([\s\S]*?)```/i.exec(cleaned);
  const candidate = fencedMatch ? fencedMatch[1].trim() : cleaned;

  const tryParse = (text: string): Record<string, unknown> | null => {
    try {
      const val = JSON.parse(text) as unknown;
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        return val as Record<string, unknown>;
      }
      return null;
    } catch {
      return null;
    }
  };

  const direct = tryParse(candidate);
  if (direct) return direct;

  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    const sliced = tryParse(candidate.slice(firstBrace, lastBrace + 1));
    if (sliced) return sliced;
  }

  throw new Error('INVALID_JSON_OUTPUT');
}

async function generateWithGemini(
  config: ResolvedAiConfig,
  systemInstruction: string,
  userPrompt: string
): Promise<string> {
  const ai = new GoogleGenAI({
    apiKey: config.apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  const interaction = await ai.interactions.create({
    model: config.model,
    system_instruction: systemInstruction,
    input: userPrompt,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: LESSON_RESPONSE_SCHEMA,
    },
  });
  return interaction.output_text?.trim() ?? '';
}

async function generateWithOpenAiCompatible(
  config: ResolvedAiConfig,
  systemInstruction: string,
  userPrompt: string
): Promise<string> {
  if (!config.baseUrl) {
    throw new Error('MISSING_BASE_URL');
  }
  const jsonContract = [
    '',
    'ZWRÓĆ WYŁĄCZNIE poprawny obiekt JSON (bez dodatkowego komentarza przed ani po JSON) zgodny z poniższym schematem:',
    JSON.stringify(LESSON_RESPONSE_SCHEMA),
  ].join('\n');

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(45_000),
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: 'system', content: `${systemInstruction}\n${jsonContract}` },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (response.status === 401 || response.status === 403) {
    throw new Error('API_KEY_INVALID');
  }
  if (response.status === 429) {
    throw new Error('RESOURCE_EXHAUSTED');
  }
  if (!response.ok) {
    throw new Error(`UPSTREAM_HTTP_${response.status}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  return (data.choices?.[0]?.message?.content ?? '').trim();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/ai-status', (_req, res) => {
    const config = resolveAiConfig();
    res.json({
      available: config !== null,
      providerLabel: config?.providerLabel ?? null,
    });
  });

  app.post('/api/generate-lesson', async (req, res) => {
    const config = resolveAiConfig();
    if (!config) {
      res.status(503).json({
        error:
          'Funkcja generowania konspektów z pomocą AI nie jest obecnie skonfigurowana po stronie serwera. Możesz korzystać z lekcji pokazowej i ręcznie edytować każdą część konspektu.',
      });
      return;
    }

    const body = req.body ?? {};
    const grade = sanitizeString(body.grade, 8);
    const topic = sanitizeString(body.topic, 180);
    const durationRaw = Number(body.durationMinutes);
    const durationMinutes = Number.isFinite(durationRaw)
      ? Math.min(180, Math.max(15, Math.round(durationRaw)))
      : 45;
    const lessonType = sanitizeString(body.lessonType, 32);
    const workForm = sanitizeString(body.workForm, 32);
    const difficulty = sanitizeString(body.difficulty, 24);
    const curriculumChoice = sanitizeString(body.curriculumChoice, 16);
    const individualTeaching = Boolean(body.individualTeaching);
    const programName = sanitizeString(body.programName, 200);
    const textbookTitleAndNumber = sanitizeString(body.textbookTitleAndNumber, 200);
    const dioceseNotes = sanitizeString(body.dioceseNotes, 600);
    const curriculumExcerpt = sanitizeString(body.curriculumExcerpt, 1200);
    const biblicalReference = sanitizeString(body.biblicalReference, 80);
    const teacherRemarks = sanitizeString(body.teacherRemarks, 600);
    const otherResources = sanitizeString(body.otherResources, 160);
    const resources = Array.isArray(body.resources)
      ? body.resources
          .filter((item: unknown): item is string => typeof item === 'string')
          .map((s: string) => s.trim().slice(0, 60))
          .slice(0, 10)
      : [];

    if (!ALLOWED_GRADES.has(grade)) {
      res.status(400).json({ error: 'Wybierz prawidłową klasę szkoły podstawowej (I–VIII).' });
      return;
    }
    if (topic.length < 3) {
      res.status(400).json({ error: 'Wpisz temat lekcji (co najmniej 3 znaki).' });
      return;
    }
    if (
      !ALLOWED_LESSON_TYPES.has(lessonType) ||
      !ALLOWED_WORK_FORMS.has(workForm) ||
      !ALLOWED_DIFFICULTIES.has(difficulty) ||
      !ALLOWED_CURRICULA.has(curriculumChoice)
    ) {
      res.status(400).json({ error: 'Nieprawidłowe parametry ustawień lekcji.' });
      return;
    }

    const resourcesList = [...resources, otherResources].filter(Boolean).join(', ') || 'kartki, tablica';

    const systemInstruction = [
      'Jesteś doświadczonym metodykiem nauczania religii rzymskokatolickiej w Polsce, wspierającym świeckiego katechetę w szkole podstawowej (klasy I–VIII).',
      'Tworzysz przejrzysty, życzliwy, rzetelny konspekt lekcji wyłącznie w języku polskim, zgodny z nauczaniem Kościoła katolickiego.',
      'ZASADY MERYTORYCZNE I BEZPIECZEŃSTWA (bezwzględne):',
      '1. Nie twórz dosłownych cytatów z Pisma Świętego z pamięci. Zawsze pisz streszczenie jako parafrazę w polu biblicalParaphrase.',
      '2. Nie wymyślaj numerów wymagań podstawy programowej, tytułów dokumentów kościelnych, numerów punktów ani informacji o zatwierdzeniu kościelnym.',
      '3. Wyraźnie oddzielaj treść biblijną (parafraza), nauczanie Kościoła (churchTeachingNote) i propozycję dydaktyczną (didacticNote).',
      '4. Nie zakładaj, że każdy uczeń ma takie samo doświadczenie religijne. Unikaj języka stygmatyzującego oraz krzywdzących przykładów dotyczących chorób, niepełnosprawności lub trudnej sytuacji rodzinnej.',
      '5. Quizy mają sprawdzać rozumienie treści, a nie oceniać osobistą wiarę, modlitwę lub praktyki religijne ucznia.',
      '6. Przebieg lekcji (stages) musi zawierać dokładnie 6 etapów w kolejności: (1) Rozpoczęcie i zainteresowanie tematem, (2) Wprowadzenie treści, (3) Praca z tekstem biblijnym albo innym materiałem, (4) Ćwiczenie lub rozmowa, (5) Podsumowanie, (6) Opcjonalna propozycja zadania do wykonania.',
      `7. Suma pól durationMinutes w 6 etapach MUSI wynosić dokładnie ${durationMinutes}.`,
      '8. Pole noteType w każdym etapie może przyjmować wyłącznie jedną z wartości: "dydaktyka", "biblia", "nauczanie_kosciola".',
      '9. Podaj 3–5 celów szczegółowych (specificGoals), 2–3 pytania sprawdzające zrozumienie (checkQuestions), 3 pytania do rozmowy (discussionQuestions), 3 pytania jednokrotnego wyboru (multipleChoice, 4 opcje każde, correctIndex od 0 do 3), 3 stwierdzenia prawda/fałsz (trueFalse), 4 pary pojęć (matching), 2 pytania otwarte (openQuestions), 4–5 wydarzeń/kroków do uporządkowania (ordering, correctOrder od 1), 2 sytuacje typu „Co zrobiłby bohater?” (heroScenarios) oraz 3 początki zdań do dokończenia (finishSentences).',
      '10. Nie deklaruj, że konspekt posiada zatwierdzenie kościelne ani urzędową zgodność z programem.',
      individualTeaching
        ? '11. TRYB NAUCZANIA INDYWIDUALNEGO: wszystkie zadania, pytania i ćwiczenia muszą być możliwe do wykonania przez jednego ucznia z nauczycielem — nie proponuj podziału na grupy ani pracy w parach.'
        : '',
    ].filter(Boolean).join('\n');

    const promptParts = [
      `Przygotuj konspekt lekcji religii:`,
      `- Klasa: ${grade} (${getAgeGuidanceForPrompt(grade)})`,
      `- Temat lekcji: ${topic}`,
      `- Czas trwania: ${durationMinutes} minut (suma etapów dokładnie ${durationMinutes})`,
      `- Rodzaj zajęć: ${LESSON_TYPE_MAP[lessonType]}`,
      `- Forma pracy: ${individualTeaching ? 'nauczanie indywidualne (jeden uczeń)' : WORK_FORM_MAP[workForm]}`,
      `- Poziom trudności: ${difficulty}`,
      `- Dostępne środki: ${resourcesList}`,
      biblicalReference ? `- Sugerowane odniesienie biblijne: ${biblicalReference}` : `- Odniesienie biblijne: dobierz odpowiednie wyłącznie jeśli jesteś pewien poprawnego oznaczenia księgi, rozdziału i wersetów; w przeciwnym razie zostaw puste pole.`,
      programName ? `- Nazwa programu nauczania (od nauczyciela): ${programName}` : '',
      textbookTitleAndNumber ? `- Tytuł i numer podręcznika (od nauczyciela): ${textbookTitleAndNumber}` : '',
      dioceseNotes ? `- Notatki dotyczące wskazań diecezji (od nauczyciela): ${dioceseNotes}` : '',
      curriculumExcerpt ? `- Fragment podstawy/wymagań wklejony przez nauczyciela: ${curriculumExcerpt}` : '',
      teacherRemarks ? `- Własne uwagi katechety: ${teacherRemarks}` : '',
    ].filter(Boolean);

    try {
      const userPrompt = promptParts.join('\n');
      const rawText =
        config.provider === 'gemini'
          ? await generateWithGemini(config, systemInstruction, userPrompt)
          : await generateWithOpenAiCompatible(config, systemInstruction, userPrompt);

      if (!rawText) {
        res.status(502).json({
          error: 'Serwer nie otrzymał treści konspektu od usługi AI. Spróbuj ponownie lub skorzystaj z edycji ręcznej.',
        });
        return;
      }

      const parsed = extractJsonObject(rawText);
      res.json({ lesson: parsed, durationMinutes, grade });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      const name = err instanceof Error ? err.name : '';
      if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
        res.status(502).json({
          error: 'Klucz API usługi AI po stronie serwera wymaga sprawdzenia w ustawieniach środowiska.',
        });
        return;
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error: 'Przekroczono chwilowy limit zapytań do usługi AI. Odczekaj chwilę i spróbuj ponownie.',
        });
        return;
      }
      if (name === 'TimeoutError' || name === 'AbortError') {
        res.status(504).json({
          error: 'Usługa AI nie odpowiedziała w wyznaczonym czasie. Spróbuj ponownie lub edytuj lekcję ręcznie.',
        });
        return;
      }
      if (message.includes('INVALID_JSON_OUTPUT')) {
        res.status(502).json({
          error: 'Wybrany model AI zwrócił nieoczekiwany format odpowiedzi. Spróbuj ponownie lub sprawdź konfigurację modelu.',
        });
        return;
      }
      res.status(502).json({
        error: 'Nie udało się wygenerować konspektu z pomocą AI. Spróbuj ponownie lub edytuj lekcję ręcznie.',
      });
    }
  });

  const distPath = path.join(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distPath);

  if (isProd) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Serwer Katecheza w szkole nasłuchuje na porcie ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Błąd uruchamiania serwera:', err);
  process.exit(1);
});
