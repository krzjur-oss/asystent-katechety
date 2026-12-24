import dotenv from 'dotenv';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { createApiApp, type AiRuntimeConfig } from './src/server/appFactory.ts';
import {
  DEFAULT_MAX_UPSTREAM_RESPONSE_BYTES,
  DEFAULT_UPSTREAM_TIMEOUT_MS,
  parseAllowedHosts,
  redactSensitiveText,
  safeHttpsJsonPost,
  validateExternalHttpsBaseUrl,
} from './src/server/security.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LESSON_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    biblicalReference: { type: 'string' },
    biblicalParaphrase: { type: 'string' },
    churchTeachingNote: { type: 'string' },
    didacticNote: { type: 'string' },
    mainGoal: { type: 'string' },
    specificGoals: { type: 'array', items: { type: 'string' } },
    methodsAndForms: { type: 'string' },
    materials: { type: 'array', items: { type: 'string' } },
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
    discussionQuestions: { type: 'array', items: { type: 'string' } },
    exerciseTitle: { type: 'string' },
    exerciseInstructions: { type: 'string' },
    checkQuestions: { type: 'array', items: { type: 'string' } },
    adaptationTip: { type: 'string' },
    homeworkOption: { type: 'string' },
    summaryPoints: { type: 'array', items: { type: 'string' } },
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

const DEFAULT_BASE_URLS = {
  magisterium: 'https://www.magisterium.com/api/v1',
  openai: 'https://api.openai.com/v1',
} as const;

const DEFAULT_MODELS: Record<AiRuntimeConfig['provider'], string> = {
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

function getAllowedAiHosts(): Set<string> {
  return parseAllowedHosts(process.env.AI_ALLOWED_HOSTS);
}

function resolveAiConfig(): AiRuntimeConfig | null {
  const explicit = (process.env.AI_PROVIDER || '').trim().toLowerCase();
  const customKey = process.env.AI_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  const magisteriumKey = process.env.MAGISTERIUM_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  const customModel = (process.env.AI_MODEL || '').trim();
  const allowedHosts = getAllowedAiHosts();
  const customBaseUrl = validateExternalHttpsBaseUrl(
    process.env.AI_BASE_URL,
    allowedHosts
  );

  const pickProvider = (): AiRuntimeConfig['provider'] | null => {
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
    const apiKey = isUsableApiKey(customKey)
      ? customKey.trim()
      : isUsableApiKey(geminiKey)
        ? geminiKey.trim()
        : '';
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
    return {
      provider,
      providerLabel: 'Magisterium AI',
      apiKey,
      baseUrl: customBaseUrl || DEFAULT_BASE_URLS.magisterium,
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
    return {
      provider,
      providerLabel: 'OpenAI',
      apiKey,
      baseUrl: customBaseUrl || DEFAULT_BASE_URLS.openai,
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
  config: AiRuntimeConfig,
  systemInstruction: string,
  userPrompt: string,
  signal: AbortSignal
): Promise<string> {
  const ai = new GoogleGenAI({
    apiKey: config.apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const timeoutController = new AbortController();
  const timer = setTimeout(() => timeoutController.abort(), DEFAULT_UPSTREAM_TIMEOUT_MS);
  const onParentAbort = () => timeoutController.abort();
  signal.addEventListener('abort', onParentAbort, { once: true });

  try {
    const result = await Promise.race([
      ai.interactions.create({
        model: config.model,
        system_instruction: systemInstruction,
        input: userPrompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: LESSON_RESPONSE_SCHEMA,
        },
      }),
      new Promise<never>((_, reject) => {
        timeoutController.signal.addEventListener(
          'abort',
          () => {
            const err = new Error('REQUEST_TIMEOUT');
            err.name = 'TimeoutError';
            reject(err);
          },
          { once: true }
        );
      }),
    ]);

    return (result.output_text ?? '').trim();
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', onParentAbort);
  }
}

async function generateWithOpenAiCompatible(
  config: AiRuntimeConfig,
  systemInstruction: string,
  userPrompt: string,
  signal: AbortSignal
): Promise<string> {
  if (!config.baseUrl) {
    throw new Error('MISSING_BASE_URL');
  }

  const jsonContract = [
    '',
    'ZWRÓĆ WYŁĄCZNIE poprawny obiekt JSON (bez dodatkowego komentarza przed ani po JSON) zgodny z poniższym schematem:',
    JSON.stringify(LESSON_RESPONSE_SCHEMA),
  ].join('\n');

  const response = await safeHttpsJsonPost({
    url: `${config.baseUrl}/chat/completions`,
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
    timeoutMs: DEFAULT_UPSTREAM_TIMEOUT_MS,
    maxResponseBytes: DEFAULT_MAX_UPSTREAM_RESPONSE_BYTES,
    signal,
    allowedHosts: getAllowedAiHosts(),
  });

  if (response.status === 401 || response.status === 403) {
    throw new Error('API_KEY_INVALID');
  }
  if (response.status === 429) {
    throw new Error('RESOURCE_EXHAUSTED');
  }
  if (response.status < 200 || response.status >= 300) {
    throw new Error(`UPSTREAM_HTTP_${response.status}`);
  }

  let data: { choices?: Array<{ message?: { content?: string | null } }> };
  try {
    data = JSON.parse(response.bodyText) as typeof data;
  } catch {
    throw new Error('INVALID_JSON_OUTPUT');
  }

  return (data.choices?.[0]?.message?.content ?? '').trim();
}

function logStartupDiagnostics() {
  if (process.env.AI_BASE_URL && !validateExternalHttpsBaseUrl(process.env.AI_BASE_URL, getAllowedAiHosts())) {
    console.warn('Ostrzeżenie konfiguracji: AI_BASE_URL został odrzucony (wymagany publiczny adres https:// zgodny z AI_ALLOWED_HOSTS).');
  }
  if ((process.env.TRUST_PROXY || '').trim().toLowerCase() === 'true') {
    console.warn('Ostrzeżenie konfiguracji: TRUST_PROXY=true zostało zignorowane; podaj liczbę hopów lub listę IP/CIDR.');
  }
  const activeConfig = resolveAiConfig();
  if (!activeConfig) {
    console.log('Tryb bez AI: brak skonfigurowanego klucza dostawcy.');
  } else {
    console.log(`Dostawca AI aktywny: ${activeConfig.providerLabel}.`);
  }
}

async function startServer() {
  const distPath = path.join(__dirname, 'dist');
  const distFallback = path.join(__dirname, '..', 'dist');
  const resolvedDist = fs.existsSync(distPath) ? distPath : distFallback;
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(resolvedDist);

  const app = createApiApp({
    isProd,
    resolveAiConfig,
    generateRawLesson: (config, systemInstruction, userPrompt, signal) =>
      config.provider === 'gemini'
        ? generateWithGemini(config, systemInstruction, userPrompt, signal)
        : generateWithOpenAiCompatible(config, systemInstruction, userPrompt, signal),
    extractJsonObject,
  });

  if (isProd) {
    app.use(express.static(resolvedDist));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(resolvedDist, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  logStartupDiagnostics();

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Serwer Katecheza w szkole nasłuchuje na porcie ${port}`);
  });
}

startServer().catch((err: unknown) => {
  const message = err instanceof Error ? redactSensitiveText(err.message) : 'Nieznany błąd';
  console.error('Błąd uruchamiania serwera:', message);
  process.exit(1);
});
