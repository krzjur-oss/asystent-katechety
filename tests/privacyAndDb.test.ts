import assert from 'node:assert/strict';
import test from 'node:test';
import {
  APP_LOCAL_STORAGE_KEYS,
  clearAllAppLocalData,
  migrateValueWithAdapter,
  type KvStoreLike,
  type StorageLike,
} from '../src/utils/db.ts';
import {
  MAX_BACKUP_FILE_BYTES,
  createDemoTeacherLibrary,
  validateAndParseLibraryBackup,
} from '../src/utils/libraryUtils.ts';
import {
  isValidPeselChecksum,
  scanTextForPotentialPii,
} from '../src/utils/privacyCheck.ts';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike & { dump(): Record<string, string> } {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
    dump: () => Object.fromEntries(map.entries()),
  };
}

function createMemoryKv(): KvStoreLike & { keys(): string[] } {
  const map = new Map<string, unknown>();
  return {
    get: async <T>(key: string) => map.get(key) as T | undefined,
    set: async <T>(key: string, value: T) => {
      map.set(key, value);
      return true;
    },
    clear: async () => {
      map.clear();
      return true;
    },
    keys: () => [...map.keys()],
  };
}

test('PII detector blocks valid PESEL, email, and Polish phone without leaking values, and allows normal pedagogical text', () => {
  assert.equal(isValidPeselChecksum('44051401359'), true);
  assert.equal(isValidPeselChecksum('44051401350'), false);

  const safeScan = scanTextForPotentialPii([
    {
      label: 'Temat',
      value: 'Miłosierny Samarytanin (Łk 10,25–37) — uczeń rozumie postawę bliźniego.',
    },
  ]);
  assert.equal(safeScan.hasBlockingFindings, false);
  assert.equal(safeScan.findings.length, 0);

  const blockedScan = scanTextForPotentialPii([
    { label: 'Uwagi', value: 'Kontakt rodzic@example.pl, tel. 600 123 456, PESEL 44051401359' },
  ]);
  assert.equal(blockedScan.hasBlockingFindings, true);
  assert.ok(blockedScan.findings.some((f) => f.kind === 'email' && f.severity === 'block'));
  assert.ok(blockedScan.findings.some((f) => f.kind === 'phone' && f.severity === 'block'));
  assert.ok(blockedScan.findings.some((f) => f.kind === 'pesel' && f.severity === 'block'));

  // Nie zwracamy wykrytych wartości w komunikatach
  const joinedMessages = blockedScan.findings.map((f) => f.message).join(' ');
  assert.ok(!joinedMessages.includes('rodzic@example.pl'));
  assert.ok(!joinedMessages.includes('44051401359'));
  assert.ok(!joinedMessages.includes('600 123 456'));

  // Ostrzeżenie dla adresu i niepoprawnej sumy kontrolnej 11 cyfr
  const warnScan = scanTextForPotentialPii([
    { label: 'Notatki', value: 'Mieszka przy ul. Leśna 12, numer 44051401350' },
  ]);
  assert.equal(warnScan.hasBlockingFindings, false);
  assert.ok(warnScan.findings.some((f) => f.kind === 'street_address' && f.severity === 'warn'));
  assert.ok(warnScan.findings.some((f) => f.kind === 'possible_id_number' && f.severity === 'warn'));
});

test('IndexedDB migration from localStorage is idempotent and safely handles corrupted JSON', async () => {
  const kv = createMemoryKv();
  const ls = createMemoryStorage({
    katecheza_szkola_settings_v2: JSON.stringify({ grade: 'V', topic: 'Modlitwa' }),
    katecheza_szkola_lesson_v2: '{uszkodzony json',
  });

  // Pierwsza migracja przenosi dane do KV
  const first = await migrateValueWithAdapter(
    kv,
    ls,
    'settings',
    'katecheza_szkola_settings_v2',
    { grade: 'IV', topic: 'Domyślny' }
  );
  assert.equal(first.migrated, true);
  assert.deepEqual(first.value, { grade: 'V', topic: 'Modlitwa' });

  // Drugie uruchomienie jest idempotentne — czyta z KV, nie nadpisuje
  const second = await migrateValueWithAdapter(
    kv,
    ls,
    'settings',
    'katecheza_szkola_settings_v2',
    { grade: 'IV', topic: 'Domyślny' }
  );
  assert.equal(second.migrated, false);
  assert.deepEqual(second.value, { grade: 'V', topic: 'Modlitwa' });

  // Uszkodzony JSON w localStorage -> bezpieczny fallback
  const corrupted = await migrateValueWithAdapter(
    kv,
    ls,
    'lesson',
    'katecheza_szkola_lesson_v2',
    { title: 'Lekcja fallback' }
  );
  assert.equal(corrupted.migrated, false);
  assert.deepEqual(corrupted.value, { title: 'Lekcja fallback' });
});

test('clearAllAppLocalData deletes only this app keys and katecheza-* caches without touching other apps', async () => {
  const kv = createMemoryKv();
  await kv.set('teacherLibrary', { lessons: [] });

  const ls = createMemoryStorage({
    [APP_LOCAL_STORAGE_KEYS[0]]: '{"a":1}',
    [APP_LOCAL_STORAGE_KEYS[1]]: '{"b":2}',
    other_app_key: 'keep-me',
  });

  const cacheSet = new Set(['katecheza-runtime', 'other-app-cache']);
  const cachesApi = {
    keys: async () => [...cacheSet],
    delete: async (name: string) => cacheSet.delete(name),
  };

  const result = await clearAllAppLocalData({ kv, localStorage: ls, cachesApi });
  assert.equal(result.clearedIndexedDb, true);
  assert.equal(result.removedLocalStorageKeys, 2);
  assert.equal(result.removedCacheCount, 1);
  assert.equal(kv.keys().length, 0);
  assert.equal(ls.getItem(APP_LOCAL_STORAGE_KEYS[0]), null);
  assert.equal(ls.getItem('other_app_key'), 'keep-me');
  assert.equal(cacheSet.has('other-app-cache'), true);
  assert.equal(cacheSet.has('katecheza-runtime'), false);
});

test('backup validation enforces size limit, schemaVersion, and round-trips safely', () => {
  const demo = createDemoTeacherLibrary();
  const validJson = JSON.stringify(demo);
  const parsed = validateAndParseLibraryBackup(validJson);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.data.lessons.length, demo.lessons.length);
    assert.equal(parsed.data.exercises.length, demo.exercises.length);
    assert.equal(parsed.data.quizzes.length, demo.quizzes.length);
    assert.equal(parsed.data.worksheets.length, demo.worksheets.length);
  }

  const wrongVersion = validateAndParseLibraryBackup(
    JSON.stringify({ ...demo, schemaVersion: 99 })
  );
  assert.equal(wrongVersion.ok, false);

  const oversized = ' '.repeat(MAX_BACKUP_FILE_BYTES + 1);
  const oversizedResult = validateAndParseLibraryBackup(oversized);
  assert.equal(oversizedResult.ok, false);
});
