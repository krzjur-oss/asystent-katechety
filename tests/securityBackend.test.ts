import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApiApp, type AiRuntimeConfig } from '../src/server/appFactory.ts';
import {
  isIpAddressBlocked,
  parseTrustProxy,
  resolveAndVerifyPublicIps,
  validateExternalHttpsBaseUrl,
} from '../src/server/security.ts';

function validRequestBody(overrides: Record<string, unknown> = {}) {
  return {
    grade: 'IV',
    topic: 'Miłosierny Samarytanin',
    durationMinutes: 45,
    lessonType: 'wprowadzajaca',
    workForm: 'cala_klasa',
    difficulty: 'podstawowy',
    curriculumChoice: 'nie_wiem',
    individualTeaching: false,
    resources: ['Pismo Święte'],
    otherResources: '',
    programName: '',
    textbookTitleAndNumber: '',
    dioceseNotes: '',
    curriculumExcerpt: '',
    biblicalReference: 'Łk 10,25–37',
    teacherRemarks: '',
    ...overrides,
  };
}

function validAiLessonPayload(durationMinutes = 45) {
  return {
    title: 'Miłosierny Samarytanin',
    biblicalReference: 'Łk 10,25–37',
    biblicalParaphrase: 'Parafraza przypowieści o pomocy rannemu podróżnemu.',
    churchTeachingNote: 'Komentarz o miłości bliźniego.',
    didacticNote: 'Uwagi dydaktyczne dla katechety.',
    mainGoal: 'Uczeń rozumie postawę bliźniego.',
    specificGoals: ['Cel 1', 'Cel 2'],
    methodsAndForms: 'Rozmowa kierowana',
    materials: ['Pismo Święte'],
    stages: [
      {
        label: 'Rozpoczęcie',
        durationMinutes: Math.max(1, durationMinutes - 35),
        teacherAction: 'Wprowadzenie.',
        studentPrompt: 'Pytanie wstępne.',
        noteType: 'dydaktyka',
      },
      {
        label: 'Praca z tekstem',
        durationMinutes: 15,
        teacherAction: 'Parafraza.',
        studentPrompt: 'Zastanów się.',
        noteType: 'biblia',
      },
      {
        label: 'Podsumowanie',
        durationMinutes: 20,
        teacherAction: 'Wspólne wnioski.',
        studentPrompt: 'Co zapamiętujesz?',
        noteType: 'nauczanie_kosciola',
      },
    ],
    discussionQuestions: ['Kto jest moim bliźnim?'],
    exerciseTitle: 'Uporządkuj',
    exerciseInstructions: 'Ponumeruj wydarzenia.',
    checkQuestions: ['Kto pomógł rannemu?'],
    adaptationTip: 'Dłuższy czas.',
    homeworkOption: 'Propozycja zadania.',
    summaryPoints: ['Dobroć nie zna granic.'],
    multipleChoice: [
      {
        question: 'Kto pomógł?',
        options: ['Kapłan', 'Lewita', 'Samarytanin', 'Nikt'],
        correctIndex: 2,
        explanation: 'Pomógł Samarytanin.',
      },
    ],
    trueFalse: [
      {
        statement: 'Samarytanin się zatrzymał.',
        isTrue: true,
        explanation: 'Tak.',
      },
    ],
    matching: [{ term: 'Bliźni', definition: 'Człowiek w potrzebie' }],
    openQuestions: [{ question: 'Dlaczego pomagamy?', reflectionHint: 'Rozważ.' }],
    ordering: [{ text: 'Podróżny zostaje napadnięty.', correctOrder: 1 }],
    heroScenarios: [
      {
        situation: 'Nowy uczeń stoi sam.',
        question: 'Co zrobisz?',
        reflection: 'Życzliwość.',
      },
    ],
    finishSentences: [
      { stem: 'Bliźnim jest...', exampleCompletion: 'każdy w potrzebie.' },
    ],
  };
}

async function withServer(
  options: Parameters<typeof createApiApp>[0],
  fn: (baseUrl: string) => Promise<void>
) {
  const app = createApiApp(options);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr === 'object');
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

const dummyConfig: AiRuntimeConfig = {
  provider: 'openai',
  providerLabel: 'OpenAI',
  apiKey: 'sk-test-secret-do-not-leak-1234567890',
  model: 'gpt-4o-mini',
  baseUrl: 'https://api.openai.com/v1',
};

test('SSRF validation blocks localhost, private IPv4, IPv6 loopback/link-local, mapped IPv4, decimal/hex IPs, credentials, query, and non-allowlisted hosts', async () => {
  assert.equal(validateExternalHttpsBaseUrl('http://api.openai.com/v1'), null);
  assert.equal(validateExternalHttpsBaseUrl('https://localhost/v1'), null);
  assert.equal(validateExternalHttpsBaseUrl('https://127.0.0.1/v1'), null);
  assert.equal(validateExternalHttpsBaseUrl('https://10.0.0.1/v1'), null);
  assert.equal(validateExternalHttpsBaseUrl('https://172.16.0.5/v1'), null);
  assert.equal(validateExternalHttpsBaseUrl('https://192.168.1.10/v1'), null);
  assert.equal(validateExternalHttpsBaseUrl('https://169.254.169.254/latest/meta-data'), null);
  assert.equal(validateExternalHttpsBaseUrl('https://100.64.0.1/v1'), null);
  assert.equal(validateExternalHttpsBaseUrl('https://[::1]/v1'), null);
  assert.equal(validateExternalHttpsBaseUrl('https://[fe80::1]/v1'), null);
  assert.equal(validateExternalHttpsBaseUrl('https://[::ffff:127.0.0.1]/v1'), null);
  assert.equal(validateExternalHttpsBaseUrl('https://2130706433/v1'), null);
  assert.equal(validateExternalHttpsBaseUrl('https://0x7f000001/v1'), null);
  assert.equal(validateExternalHttpsBaseUrl('https://service.local/v1'), null);
  assert.equal(validateExternalHttpsBaseUrl('https://metadata.google.internal/v1'), null);
  assert.equal(validateExternalHttpsBaseUrl('https://user:pass@api.openai.com/v1'), null);
  assert.equal(validateExternalHttpsBaseUrl('https://api.openai.com/v1?foo=bar'), null);
  assert.equal(validateExternalHttpsBaseUrl('https://api.openai.com/v1'), 'https://api.openai.com/v1');

  const allowlist = new Set(['www.magisterium.com']);
  assert.equal(
    validateExternalHttpsBaseUrl('https://www.magisterium.com/api/v1', allowlist),
    'https://www.magisterium.com/api/v1'
  );
  assert.equal(validateExternalHttpsBaseUrl('https://api.openai.com/v1', allowlist), null);

  assert.equal(isIpAddressBlocked('127.0.0.1'), true);
  assert.equal(isIpAddressBlocked('::ffff:169.254.169.254'), true);
  assert.equal(isIpAddressBlocked('8.8.8.8'), false);

  // DNS rebinding guard: hostname resolves to private IP -> blocked
  await assert.rejects(
    () =>
      resolveAndVerifyPublicIps('evil.example.com', async () => [
        { address: '127.0.0.1', family: 4 },
      ]),
    /SSRF_BLOCKED_IP/
  );

  // TRUST_PROXY=true must not blindly enable trust proxy
  assert.equal(parseTrustProxy('true'), false);
  assert.equal(parseTrustProxy('1'), 1);
  assert.equal(parseTrustProxy('false'), false);
});

test('API returns 503 when AI not configured and sets production security headers/CSP', async () => {
  await withServer(
    {
      isProd: true,
      resolveAiConfig: () => null,
      generateRawLesson: async () => '',
      extractJsonObject: () => ({}),
      env: { ENABLE_HSTS: 'false' },
    },
    async (baseUrl) => {
      const statusRes = await fetch(`${baseUrl}/api/ai-status`);
      assert.equal(statusRes.status, 200);
      assert.equal(statusRes.headers.get('x-content-type-options'), 'nosniff');
      assert.ok(statusRes.headers.get('content-security-policy')?.includes("object-src 'none'"));
      assert.equal(statusRes.headers.get('x-powered-by'), null);
      const statusBody = (await statusRes.json()) as { available: boolean };
      assert.equal(statusBody.available, false);

      const genRes = await fetch(`${baseUrl}/api/generate-lesson`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validRequestBody()),
      });
      assert.equal(genRes.status, 503);
    }
  );
});

test('API validates input types strictly (individualTeaching string "false", malformed JSON, oversized body, wrong Content-Type, wrong method)', async () => {
  await withServer(
    {
      isProd: false,
      resolveAiConfig: () => dummyConfig,
      generateRawLesson: async () => JSON.stringify(validAiLessonPayload()),
      extractJsonObject: (raw) => JSON.parse(raw),
      env: {},
    },
    async (baseUrl) => {
      // string "false" must fail strict boolean validation
      const boolRes = await fetch(`${baseUrl}/api/generate-lesson`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validRequestBody({ individualTeaching: 'false' })),
      });
      assert.equal(boolRes.status, 400);

      // malformed JSON -> clean JSON 400 without stack trace
      const badJsonRes = await fetch(`${baseUrl}/api/generate-lesson`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{bad json',
      });
      assert.equal(badJsonRes.status, 400);
      const badJsonText = await badJsonRes.text();
      assert.ok(!badJsonText.includes('SyntaxError'));

      // oversized body > 64kb -> 413
      const bigBody = JSON.stringify(validRequestBody({ teacherRemarks: 'a'.repeat(70_000) }));
      const bigRes = await fetch(`${baseUrl}/api/generate-lesson`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bigBody,
      });
      assert.equal(bigRes.status, 413);

      // wrong Content-Type -> 415
      const ctRes = await fetch(`${baseUrl}/api/generate-lesson`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: 'hello',
      });
      assert.equal(ctRes.status, 415);

      // wrong HTTP method -> 405
      const methodRes = await fetch(`${baseUrl}/api/generate-lesson`, { method: 'GET' });
      assert.equal(methodRes.status, 405);
    }
  );
});

test('API enforces auth token, CORS origin allowlist, rate limit, and concurrency cap', async () => {
  let releaseSlow!: () => void;
  const slowGate = new Promise<void>((resolve) => {
    releaseSlow = resolve;
  });

  await withServer(
    {
      isProd: false,
      resolveAiConfig: () => dummyConfig,
      generateRawLesson: async () => {
        await slowGate;
        return JSON.stringify(validAiLessonPayload());
      },
      extractJsonObject: (raw) => JSON.parse(raw),
      env: {
        API_ACCESS_TOKEN: 'super-secret-token-12345',
        ALLOWED_ORIGINS: 'https://allowed.example.com',
        RATE_LIMIT_MAX_REQUESTS: '3',
        RATE_LIMIT_WINDOW_MS: '60000',
        MAX_CONCURRENT_REQUESTS: '1',
      },
    },
    async (baseUrl) => {
      // Disallowed origin -> 403
      const badOriginRes = await fetch(`${baseUrl}/api/generate-lesson`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://evil.example.com',
          Authorization: 'Bearer super-secret-token-12345',
        },
        body: JSON.stringify(validRequestBody()),
      });
      assert.equal(badOriginRes.status, 403);

      // Missing/invalid token -> 401
      const noAuthRes = await fetch(`${baseUrl}/api/generate-lesson`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validRequestBody()),
      });
      assert.equal(noAuthRes.status, 401);

      // Concurrency cap: 1st request holds slot, 2nd gets 429
      const first = fetch(`${baseUrl}/api/generate-lesson`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer super-secret-token-12345',
        },
        body: JSON.stringify(validRequestBody()),
      });
      await new Promise((r) => setTimeout(r, 40));
      const second = await fetch(`${baseUrl}/api/generate-lesson`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer super-secret-token-12345',
        },
        body: JSON.stringify(validRequestBody()),
      });
      assert.equal(second.status, 429);

      releaseSlow();
      const firstRes = await first;
      assert.equal(firstRes.status, 200);

      // 3rd request allowed, 4th exceeds rate limit (max 3) -> 429
      const third = await fetch(`${baseUrl}/api/generate-lesson`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer super-secret-token-12345',
        },
        body: JSON.stringify(validRequestBody()),
      });
      assert.equal(third.status, 200);

      const fourth = await fetch(`${baseUrl}/api/generate-lesson`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer super-secret-token-12345',
        },
        body: JSON.stringify(validRequestBody()),
      });
      assert.equal(fourth.status, 429);
      assert.ok(fourth.headers.get('retry-after'));
    }
  );
});

test('API validates AI output schema, stage duration sum, upstream errors, timeout, and never leaks API keys', async () => {
  // 1. Mismatched stage duration -> 502
  await withServer(
    {
      isProd: false,
      resolveAiConfig: () => dummyConfig,
      generateRawLesson: async () => JSON.stringify(validAiLessonPayload(60)),
      extractJsonObject: (raw) => JSON.parse(raw),
      env: {},
    },
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/generate-lesson`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validRequestBody({ durationMinutes: 45 })),
      });
      assert.equal(res.status, 502);
    }
  );

  // 2. Invalid schema (bad noteType) -> 502
  await withServer(
    {
      isProd: false,
      resolveAiConfig: () => dummyConfig,
      generateRawLesson: async () => {
        const payload = validAiLessonPayload(45);
        payload.stages[0].noteType = 'nieprawidlowy';
        return JSON.stringify(payload);
      },
      extractJsonObject: (raw) => JSON.parse(raw),
      env: {},
    },
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/generate-lesson`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validRequestBody()),
      });
      assert.equal(res.status, 502);
    }
  );

  // 3. Non-JSON output -> 502
  await withServer(
    {
      isProd: false,
      resolveAiConfig: () => dummyConfig,
      generateRawLesson: async () => 'To nie jest JSON',
      extractJsonObject: () => {
        throw new Error('INVALID_JSON_OUTPUT');
      },
      env: {},
    },
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/generate-lesson`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validRequestBody()),
      });
      assert.equal(res.status, 502);
    }
  );

  // 4. Upstream 401/403/429/500 & Timeout -> safe messages without API key
  for (const [errFactory, expectedStatus] of [
    [() => new Error('UPSTREAM_HTTP_401 sk-test-secret-do-not-leak-1234567890'), 502],
    [() => new Error('UPSTREAM_HTTP_403'), 502],
    [() => new Error('UPSTREAM_HTTP_429'), 429],
    [() => new Error('UPSTREAM_HTTP_500'), 502],
    [
      () => {
        const e = new Error('REQUEST_TIMEOUT');
        e.name = 'TimeoutError';
        return e;
      },
      504,
    ],
  ] as const) {
    await withServer(
      {
        isProd: false,
        resolveAiConfig: () => dummyConfig,
        generateRawLesson: async () => {
          throw errFactory();
        },
        extractJsonObject: (raw) => JSON.parse(raw),
        env: {},
      },
      async (baseUrl) => {
        const res = await fetch(`${baseUrl}/api/generate-lesson`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(validRequestBody()),
        });
        assert.equal(res.status, expectedStatus);
        const text = await res.text();
        assert.ok(!text.includes(dummyConfig.apiKey));
      }
    );
  }
});
