const DB_NAME = 'katecheza_szkola_db';
const DB_VERSION = 1;
const STORE_NAME = 'kv';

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

function readLocalStorage<T>(key: string): T | undefined {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as T;
    return parsed !== null && parsed !== undefined ? parsed : undefined;
  } catch {
    return undefined;
  }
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
