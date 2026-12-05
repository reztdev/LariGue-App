// Penyimpanan di HP (IndexedDB).
let handle;

function open() {
  handle ||= new Promise((resolve, reject) => {
    const req = indexedDB.open('larigue', 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('kv');
      req.result.createObjectStore('runs', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return handle;
}

async function tx(store, mode, action) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const req = action(t.objectStore(store));
    t.oncomplete = () => resolve(req.result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

export const get = (key) => tx('kv', 'readonly', (s) => s.get(key));
export const set = (key, value) => tx('kv', 'readwrite', (s) => s.put(value, key));
export const del = (key) => tx('kv', 'readwrite', (s) => s.delete(key));
export const allRuns = () => tx('runs', 'readonly', (s) => s.getAll());
export const putRun = (run) => tx('runs', 'readwrite', (s) => s.put(run));
export const deleteRun = (id) => tx('runs', 'readwrite', (s) => s.delete(id));
