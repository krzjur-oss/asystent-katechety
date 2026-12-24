export const DB_NAME = 'katecheza_szkola_db';
export const DB_VERSION = 1;
export const STORE_NAME = 'kv';

/**
 * Pełna lista kluczy localStorage należących wyłącznie do aplikacji
 * „Katecheza w szkole – asystent katechety”.
 * Usuwanie danych lokalnych kasuje wyłącznie te klucze i magazyn aplikacji,
 * nie naruszając danych innych stron w tej samej przeglądarce.
 */
export const APP_LOCAL_STORAGE_KEYS = [
  'katecheza_szkola_settings_v2',
  'katecheza_szkola_lesson_v2',
  'katecheza_szkola_class_profiles_v1',
  'katecheza_szkola_saved_lessons_v1',
  'katecheza_szkola_biblical_lib_v1',
  'katecheza_szkola_doctrinal_sources_v1',
  'katecheza_szkola_no_ai_notice_dismissed_v1',
  'katecheza_szkola_teacher_library_v1',
  'katecheza_szkola_last_seen_version_v1',
] as const;

export const APP_IDB_KEYS = [
  'settings',
  'lesson',
  'classProfiles',
  'savedLessons',
  'biblicalLibrary',
  'doctrinalSources',
  'noAiNoticeDismissed',
  'teacherLibrary',
  'lastSeenVersion',
] as const;

let dbPromise: Promise<IDBDatabase> | null = null;

function isIndexedDbSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  if (!isIndexedDbSupported()) {
    return Promise.reject(new Error('INDEXEDDB_UNAVAILABLE'));
  }
  if (!dbPromise) {
    dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        dbPromise = null;
        reject(request.error ?? new Error('INDEXEDDB_OPEN_FAILED'));
      };
    });
  }
  return dbPromise;
}

export async function dbGet<T>(key: string): Promise<T | undefined> {
  try {
    const db = await openDatabase();
    return await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return undefined;
  }
}

export async function dbSet<T>(key: string, value: T): Promise<boolean> {
  try {
    const db = await openDatabase();
    return await new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } catch {
    return false;
  }
}

export async function dbListKeys(): Promise<string[]> {
  try {
    const db = await openDatabase();
    return await new Promise<string[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAllKeys();
      req.onsuccess = () =>
        resolve((req.result ?? []).map((key) => String(key)));
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function dbClearAll(): Promise<boolean> {
  try {
    const db = await openDatabase();
    return await new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } catch {
    return false;
  }
}

function readLocalStorage<T>(key: string): T | undefined {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return undefined;
    const raw = window.localStorage.getItem(key);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as T;
    return parsed !== null && parsed !== undefined ? parsed : undefined;
  } catch {
    return undefined;
  }
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface KvStoreLike {
  get<T>(key: string): Promise<T | undefined>;
  set<T>(key: string, value: T): Promise<boolean>;
  clear(): Promise<boolean>;
}

/**
 * Idempotentna migracja z localStorage do IndexedDB (wersjonowana).
 * Nie usuwa starszych wpisów localStorage automatycznie, aby nie stracić danych w razie błędu przeglądarki.
 */
export async function migrateValueWithAdapter<T>(
  kv: KvStoreLike,
  legacyStorage: StorageLike | null,
  dbKey: string,
  legacyLocalStorageKey: string,
  fallback: T
): Promise<{ value: T; migrated: boolean }> {
  const fromDb = await kv.get<T>(dbKey);
  if (fromDb !== undefined) {
    return { value: fromDb, migrated: false };
  }
  if (legacyStorage) {
    try {
      const raw = legacyStorage.getItem(legacyLocalStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as T;
        if (parsed !== null && parsed !== undefined) {
          await kv.set(dbKey, parsed);
          return { value: parsed, migrated: true };
        }
      }
    } catch {
      // uszkodzony wpis JSON w localStorage -> użyj bezpiecznego fallbacku
    }
  }
  return { value: fallback, migrated: false };
}

/**
 * Pobiera wartość z IndexedDB. Jeśli jej tam jeszcze nie ma, sprawdza starszy
 * wpis w localStorage i automatycznie migruje go do IndexedDB.
 */
export async function dbGetWithMigration<T>(
  dbKey: string,
  legacyLocalStorageKey: string,
  fallback: T
): Promise<T> {
  const fromDb = await dbGet<T>(dbKey);
  if (fromDb !== undefined) {
    return fromDb;
  }
  const fromLegacy = readLocalStorage<T>(legacyLocalStorageKey);
  if (fromLegacy !== undefined) {
    await dbSet(dbKey, fromLegacy);
    return fromLegacy;
  }
  return fallback;
}

export interface ClearDataResult {
  clearedIndexedDb: boolean;
  removedLocalStorageKeys: number;
  removedCacheCount: number;
}

/**
 * Usuwa wyłącznie dane zapisane lokalnie przez tę aplikację:
 * - wszystkie wpisy w magazynie `kv` bazy `katecheza_szkola_db`,
 * - znane klucze `localStorage` aplikacji (`katecheza_szkola_*`),
 * - ewentualne własne cache aplikacji (prefix `katecheza-`).
 * Nie narusza danych innych aplikacji ani całej pamięci przeglądarki.
 */
export async function clearAllAppLocalData(deps?: {
  kv?: KvStoreLike;
  localStorage?: StorageLike | null;
  cachesApi?: { keys(): Promise<string[]>; delete(name: string): Promise<boolean> } | null;
}): Promise<ClearDataResult> {
  const clearedIndexedDb = deps?.kv
    ? await deps.kv.clear()
    : await dbClearAll();

  let removedLocalStorageKeys = 0;
  const ls =
    deps?.localStorage !== undefined
      ? deps.localStorage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;

  if (ls) {
    for (const key of APP_LOCAL_STORAGE_KEYS) {
      try {
        if (ls.getItem(key) !== null) {
          ls.removeItem(key);
          removedLocalStorageKeys += 1;
        }
      } catch {
        // ignoruj błędy dostępu do pojedynczego klucza
      }
    }
  }

  let removedCacheCount = 0;
  const cacheStorage =
    deps?.cachesApi !== undefined
      ? deps.cachesApi
      : typeof window !== 'undefined' && 'caches' in window
        ? window.caches
        : null;

  if (cacheStorage) {
    try {
      const names = await cacheStorage.keys();
      for (const name of names) {
        if (name.startsWith('katecheza-')) {
          const deleted = await cacheStorage.delete(name);
          if (deleted) removedCacheCount += 1;
        }
      }
    } catch {
      // ignoruj brak dostępu do Cache API
    }
  }

  return { clearedIndexedDb, removedLocalStorageKeys, removedCacheCount };
}
