const DATABASE_NAME = "varta-index-db";
const STORE_NAME = "keyvalue";
const DATABASE_VERSION = 1;

const cache = new Map();
let databasePromise;

const openDatabase = () => {
  if (databasePromise) return databasePromise;

  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  return databasePromise;
};

const readAll = async (database) => {
  const transaction = database.transaction(STORE_NAME, "readonly");
  const request = transaction.objectStore(STORE_NAME).getAll();
  const keysRequest = transaction.objectStore(STORE_NAME).getAllKeys();

  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => {
      keysRequest.result.forEach((key, index) => cache.set(key, request.result[index]));
      resolve();
    };
    transaction.onerror = () => reject(transaction.error);
  });
};

export const storageReady = typeof indexedDB === "undefined"
  ? Promise.resolve()
  : openDatabase()
      .then(async (database) => {
        await readAll(database);
        const legacyKeys = ["token", "user", "pendingUser", "username", "email", "verificationPending"];
        const legacyEntries = legacyKeys
          .map((key) => [key, localStorage.getItem(key)])
          .filter(([, value]) => value !== null);

        if (legacyEntries.length === 0) return;
        const transaction = database.transaction(STORE_NAME, "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        legacyEntries.forEach(([key, value]) => {
          if (!cache.has(key)) {
            const parsedValue = key === "user" || key === "pendingUser"
              ? JSON.parse(value)
              : value;
            store.put(parsedValue, key);
            cache.set(key, parsedValue);
          }
          localStorage.removeItem(key);
        });
      })
      .catch((error) => {
      });

export const indexedStorage = {
  getItem(key) {
    const value = cache.get(key);
    return value === undefined ? null : typeof value === "string" ? value : JSON.stringify(value);
  },
  setItem(key, value) {
    const parsedValue = key === "user" || key === "pendingUser"
      ? JSON.parse(value)
      : value;
    cache.set(key, parsedValue);
    if (typeof indexedDB === "undefined") return;
    openDatabase().then((database) => {
      database.transaction(STORE_NAME, "readwrite").objectStore(STORE_NAME).put(parsedValue, key);
    });
  },
  removeItem(key) {
    cache.delete(key);
    if (typeof indexedDB === "undefined") return;
    openDatabase().then((database) => {
      database.transaction(STORE_NAME, "readwrite").objectStore(STORE_NAME).delete(key);
    });
  },
  clear() {
    cache.clear();
    if (typeof indexedDB === "undefined") return;
    openDatabase().then((database) => {
      database.transaction(STORE_NAME, "readwrite").clear();
    });
  },
};
