import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import {
  DEFAULT_MAX_CONCURRENT_REQUESTS,
  DEFAULT_RATE_LIMIT_MAX_REQUESTS,
  DEFAULT_RATE_LIMIT_WINDOW_MS,
  createConcurrencyGuard,
  createRateLimiter,
  extractBearerToken,
  parseAllowedOrigins,
  parsePositiveIntEnv,
  parseTrustProxy,
  safeEqualToken,
} from './security.ts';
import {
  generateLessonRequestSchema,
  validateAiLessonOutput,
  type ValidatedLessonRequest,
} from './schemas.ts';

export interface AiRuntimeConfig {
  provider: 'gemini' | 'magisterium' | 'openai' | 'openai_compatible';
  providerLabel: string;
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export interface CreateApiAppOptions {
  isProd: boolean;
  resolveAiConfig: () => AiRuntimeConfig | null;
  generateRawLesson: (
    config: AiRuntimeConfig,
    systemInstruction: string,
    userPrompt: string,
    signal: AbortSignal
  ) => Promise<string>;
  extractJsonObject: (rawText: string) => Record<string, unknown>;
  env?: NodeJS.ProcessEnv;
}

const LESSON_TYPE_MAP: Record<ValidatedLessonRequest['lessonType'], string> = {
  wprowadzajaca: 'lekcja wprowadzająca',
  poglebiajaca: 'lekcja pogłębiająca',
  powtorzeniowa: 'lekcja powtórzeniowa',
  swieto_okres: 'zajęcia związane ze świętem lub okresem liturgicznym',
};

const WORK_FORM_MAP: Record<ValidatedLessonRequest['workForm'], string> = {
  cala_klasa: 'cała klasa',
  grupy: 'praca w grupach',
  pary: 'praca w parach',
  indywidualna: 'praca indywidualna',
  nauczanie_indywidualne: 'nauczanie indywidualne',
};

function getAgeGuidanceForPrompt(grade: ValidatedLessonRequest['grade']): string {
  if (grade === 'I' || grade === 'II' || grade === 'III') {
    return 'Klasy I–III: krótkie i proste komunikaty, konkretne przykłady z życia dziecka, opowiadania biblijne językiem dla młodszych dzieci, rozpoznawanie znaków/gestów/symboli, nieskomplikowane ćwiczenia.';
  }
  if (grade === 'IV' || grade === 'V' || grade === 'VI') {
    return 'Klasy IV–VI: poznawanie historii zbawienia, analiza prostych fragmentów biblijnych, łączenie treści wiary z życiem rodzinnym, szkolnym i społecznym, pytania wymagające krótkiego uzasadnienia.';
  }
  return 'Klasy VII–VIII: pytania o sens życia, wiarę, moralność i relacje, analizowanie sytuacji życiowych, refleksja i uzasadnianie odpowiedzi, kultura dialogu i szacunek wobec innych, łączenie treści religijnych ze współczesną kulturą.';
}

export function buildLessonPrompts(input: ValidatedLessonRequest): {
  systemInstruction: string;
  userPrompt: string;
} {
  const resourcesList =
    [...input.resources, input.otherResources].filter(Boolean).join(', ') ||
    'kartki, tablica';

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
    `7. Suma pól durationMinutes w 6 etapach MUSI wynosić dokładnie ${input.durationMinutes}.`,
    '8. Pole noteType w każdym etapie może przyjmować wyłącznie jedną z wartości: "dydaktyka", "biblia", "nauczanie_kosciola".',
    '9. Podaj 3–5 celów szczegółowych (specificGoals), 2–3 pytania sprawdzające zrozumienie (checkQuestions), 3 pytania do rozmowy (discussionQuestions), 3 pytania jednokrotnego wyboru (multipleChoice, 4 opcje każde, correctIndex od 0 do 3), 3 stwierdzenia prawda/fałsz (trueFalse), 4 pary pojęć (matching), 2 pytania otwarte (openQuestions), 4–5 wydarzeń/kroków do uporządkowania (ordering, correctOrder od 1), 2 sytuacje typu „Co zrobiłby bohater?” (heroScenarios) oraz 3 początki zdań do dokończenia (finishSentences).',
    '10. Nie deklaruj, że konspekt posiada zatwierdzenie kościelne ani urzędową zgodność z programem.',
    input.individualTeaching
      ? '11. TRYB NAUCZANIA INDYWIDUALNEGO: wszystkie zadania, pytania i ćwiczenia muszą być możliwe do wykonania przez jednego ucznia z nauczycielem — nie proponuj podziału na grupy ani pracy w parach.'
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  const promptParts = [
    'Przygotuj konspekt lekcji religii:',
    `- Klasa: ${input.grade} (${getAgeGuidanceForPrompt(input.grade)})`,
    `- Temat lekcji: ${input.topic}`,
    `- Czas trwania: ${input.durationMinutes} minut (suma etapów dokładnie ${input.durationMinutes})`,
    `- Rodzaj zajęć: ${LESSON_TYPE_MAP[input.lessonType]}`,
    `- Forma pracy: ${
      input.individualTeaching
        ? 'nauczanie indywidualne (jeden uczeń)'
        : WORK_FORM_MAP[input.workForm]
    }`,
    `- Poziom trudności: ${input.difficulty}`,
    `- Dostępne środki: ${resourcesList}`,
    input.biblicalReference
      ? `- Sugerowane odniesienie biblijne: ${input.biblicalReference}`
      : '- Odniesienie biblijne: dobierz odpowiednie wyłącznie jeśli jesteś pewien poprawnego oznaczenia księgi, rozdziału i wersetów; w przeciwnym razie zostaw puste pole.',
    input.programName
      ? `- Nazwa programu nauczania (od nauczyciela): ${input.programName}`
      : '',
    input.textbookTitleAndNumber
      ? `- Tytuł i numer podręcznika (od nauczyciela): ${input.textbookTitleAndNumber}`
      : '',
    input.dioceseNotes
      ? `- Notatki dotyczące wskazań diecezji (od nauczyciela): ${input.dioceseNotes}`
      : '',
    input.curriculumExcerpt
      ? `- Fragment podstawy/wymagań wklejony przez nauczyciela: ${input.curriculumExcerpt}`
      : '',
    input.teacherRemarks ? `- Własne uwagi katechety: ${input.teacherRemarks}` : '',
  ].filter(Boolean);

  return { systemInstruction, userPrompt: promptParts.join('\n') };
}

export function createApiApp(options: CreateApiAppOptions): Express {
  const env = options.env ?? process.env;
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', parseTrustProxy(env.TRUST_PROXY));

  const allowedOrigins = parseAllowedOrigins(env.ALLOWED_ORIGINS);
  const accessToken = (env.API_ACCESS_TOKEN || '').trim();
  const requireAccessToken = accessToken.length > 0;
  const enableHsts = options.isProd && env.ENABLE_HSTS === 'true';

  const frameAncestorsEnv = (env.CSP_FRAME_ANCESTORS || '').trim();
  const frameAncestors = frameAncestorsEnv
    ? frameAncestorsEnv.split(/\s+/).filter(Boolean)
    : ["'self'"];

  const connectSrcExtras = (env.CSP_CONNECT_SRC || '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => {
      try {
        const u = new URL(s);
        return u.protocol === 'https:';
      } catch {
        return false;
      }
    });

  app.use(
    helmet({
      // W dev/podglądzie Vite wstrzykuje inline skrypty; w produkcji włączamy restrykcyjne CSP.
      contentSecurityPolicy: options.isProd
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'"],
              styleSrc: ["'self'", 'https://fonts.googleapis.com'],
              fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
              imgSrc: ["'self'", 'data:', 'blob:'],
              connectSrc: ["'self'", ...connectSrcExtras],
              manifestSrc: ["'self'"],
              workerSrc: ["'self'"],
              objectSrc: ["'none'"],
              baseUri: ["'self'"],
              formAction: ["'self'"],
              frameAncestors,
            },
          }
        : false,
      crossOriginEmbedderPolicy: false,
      frameguard: false, // używamy dyrektywy CSP frame-ancestors
      hsts: enableHsts
        ? { maxAge: 15552000, includeSubDomains: true }
        : false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    })
  );

  app.use((_req, res, next) => {
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  // CORS z jawną allowlistą originów (nigdy "*" z poświadczeniami)
  app.use('/api', (req, res, next) => {
    const originHeader = req.get('Origin');
    if (originHeader) {
      const normalizedOrigin = originHeader.toLowerCase();
      const hostHeader = req.get('Host') || '';
      const sameHost =
        normalizedOrigin === `https://${hostHeader.toLowerCase()}` ||
        normalizedOrigin === `http://${hostHeader.toLowerCase()}`;

      const explicitlyAllowed = allowedOrigins.has(normalizedOrigin);

      if (allowedOrigins.size > 0 && !explicitlyAllowed && !sameHost) {
        res.status(403).json({
          error: 'Żądanie z niedozwolonego źródła (Origin).',
        });
        return;
      }

      if (explicitlyAllowed) {
        res.setHeader('Access-Control-Allow-Origin', originHeader);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      } else if (allowedOrigins.size === 0 && !sameHost && req.method !== 'GET') {
        // Bez skonfigurowanej allowlisty odrzucamy cross-origin POST (ochrona CSRF).
        res.status(403).json({
          error: 'Cross-origin POST wymaga jawnej konfiguracji ALLOWED_ORIGINS po stronie serwera.',
        });
        return;
      }
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  });

  app.use('/api', express.json({ limit: '64kb', strict: true }));

  // Bezpieczna obsługa błędów parsera JSON (bez stack trace)
  app.use('/api', (err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (!err || typeof err !== 'object') {
      next(err);
      return;
    }
    const maybeErr = err as { type?: string; status?: number };
    if (maybeErr.type === 'entity.too.large' || maybeErr.status === 413) {
      res.status(413).json({
        error: 'Rozmiar przesłanych danych przekracza dopuszczalny limit (64 KB).',
      });
      return;
    }
    if (maybeErr.type === 'entity.parse.failed' || maybeErr.status === 400) {
      res.status(400).json({
        error: 'Przesłane żądanie nie jest poprawnym formatem JSON.',
      });
      return;
    }
    res.status(500).json({
      error: 'Wystąpił wewnętrzny błąd obsługi żądania.',
    });
  });

  const rateWindowMs = parsePositiveIntEnv(
    env.RATE_LIMIT_WINDOW_MS,
    DEFAULT_RATE_LIMIT_WINDOW_MS,
    1000,
    24 * 60 * 60 * 1000
  );
  const rateMaxRequests = parsePositiveIntEnv(
    env.RATE_LIMIT_MAX_REQUESTS,
    DEFAULT_RATE_LIMIT_MAX_REQUESTS,
    1,
    500
  );
  const maxConcurrent = parsePositiveIntEnv(
    env.MAX_CONCURRENT_REQUESTS,
    DEFAULT_MAX_CONCURRENT_REQUESTS,
    1,
    50
  );

  const limiter = createRateLimiter({
    windowMs: rateWindowMs,
    maxRequests: rateMaxRequests,
  });
  const concurrency = createConcurrencyGuard(maxConcurrent);

  app.get('/api/ai-status', (req, res) => {
    if (req.method !== 'GET') {
      res.status(405).json({ error: 'Niedozwolona metoda HTTP.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    const config = options.resolveAiConfig();
    res.json({
      available: config !== null,
      providerLabel: config?.providerLabel ?? null,
      authRequired: requireAccessToken,
    });
  });

  app.all('/api/ai-status', (_req, res) => {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Niedozwolona metoda HTTP.' });
  });

  app.post('/api/generate-lesson', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');

    if (!req.is('application/json')) {
      res.status(415).json({
        error: 'Wymagany nagłówek Content-Type: application/json.',
      });
      return;
    }

    if (requireAccessToken) {
      const provided = extractBearerToken(req.get('Authorization'));
      if (!provided || !safeEqualToken(provided, accessToken)) {
        res.status(401).json({
          error: 'Brak uprawnień do wywołania endpointu generowania.',
        });
        return;
      }
    }

    const clientKey = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = limiter.check(clientKey);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        error: 'Przekroczono limit zapytań. Odczekaj chwilę i spróbuj ponownie.',
      });
      return;
    }

    const config = options.resolveAiConfig();
    if (!config) {
      res.status(503).json({
        error:
          'Funkcja generowania konspektów z pomocą AI nie jest obecnie skonfigurowana po stronie serwera. Możesz korzystać z lekcji pokazowej i ręcznie edytować każdą część konspektu.',
      });
      return;
    }

    const parsedReq = generateLessonRequestSchema.safeParse(req.body);
    if (!parsedReq.success) {
      const firstIssue = parsedReq.error.issues[0];
      res.status(400).json({
        error:
          firstIssue?.path?.includes('topic') && firstIssue.message
            ? firstIssue.message
            : 'Nieprawidłowe parametry ustawień lekcji.',
      });
      return;
    }

    if (!concurrency.tryAcquire()) {
      res.status(429).json({
        error:
          'Serwer przetwarza obecnie maksymalną liczbę jednoczesnych żądań AI. Spróbuj ponownie za moment.',
      });
      return;
    }

    const abortController = new AbortController();
    const onClientClose = () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    };
    res.on('close', onClientClose);

    try {
      const input = parsedReq.data;
      const { systemInstruction, userPrompt } = buildLessonPrompts(input);
      const rawText = await options.generateRawLesson(
        config,
        systemInstruction,
        userPrompt,
        abortController.signal
      );

      if (res.writableEnded || abortController.signal.aborted) {
        return;
      }

      if (!rawText) {
        res.status(502).json({
          error:
            'Serwer nie otrzymał treści konspektu od usługi AI. Spróbuj ponownie lub skorzystaj z edycji ręcznej.',
        });
        return;
      }

      const rawObject = options.extractJsonObject(rawText);
      const validated = validateAiLessonOutput(rawObject, input.durationMinutes);
      if (!validated.ok) {
        res.status(502).json({
          error:
            validated.reason === 'STAGE_DURATION_MISMATCH'
              ? 'Model AI zwrócił konspekt o niezgodnej sumie czasu etapów. Spróbuj ponownie lub edytuj konspekt ręcznie.'
              : 'Model AI zwrócił odpowiedź niezgodną z oczekiwanym schematem konspektu. Spróbuj ponownie lub edytuj lekcję ręcznie.',
        });
        return;
      }

      res.json({
        lesson: validated.lesson,
        durationMinutes: input.durationMinutes,
        grade: input.grade,
      });
    } catch (err: unknown) {
      if (res.writableEnded) return;
      const message = err instanceof Error ? err.message : String(err);
      const name = err instanceof Error ? err.name : '';

      if (
        message.includes('API_KEY_INVALID') ||
        message.includes('PERMISSION_DENIED') ||
        message.includes('UPSTREAM_HTTP_401') ||
        message.includes('UPSTREAM_HTTP_403')
      ) {
        res.status(502).json({
          error: 'Konfiguracja dostępu do usługi AI po stronie serwera wymaga sprawdzenia.',
        });
        return;
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('UPSTREAM_HTTP_429')) {
        res.status(429).json({
          error: 'Przekroczono chwilowy limit zapytań u dostawcy AI. Odczekaj chwilę i spróbuj ponownie.',
        });
        return;
      }
      if (name === 'TimeoutError' || name === 'AbortError') {
        res.status(504).json({
          error: 'Usługa AI nie odpowiedziała w wyznaczonym czasie. Spróbuj ponownie lub edytuj lekcję ręcznie.',
        });
        return;
      }
      if (message.includes('INVALID_JSON_OUTPUT') || message.includes('UPSTREAM_RESPONSE_TOO_LARGE')) {
        res.status(502).json({
          error: 'Wybrany model AI zwrócił nieoczekiwany format lub zbyt duży rozmiar odpowiedzi.',
        });
        return;
      }
      if (
        message.includes('SSRF_BLOCKED') ||
        message.includes('SSRF_HOST_NOT_ALLOWED') ||
        message.includes('UPSTREAM_REDIRECT_BLOCKED')
      ) {
        res.status(502).json({
          error: 'Konfiguracja adresu zewnętrznego dostawcy AI została odrzucona przez zabezpieczenia serwera.',
        });
        return;
      }

      res.status(502).json({
        error: 'Nie udało się wygenerować konspektu z pomocą AI. Spróbuj ponownie lub edytuj lekcję ręcznie.',
      });
    } finally {
      res.off('close', onClientClose);
      concurrency.release();
    }
  });

  app.all('/api/generate-lesson', (_req, res) => {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Niedozwolona metoda HTTP.' });
  });

  return app;
}
