/**
 * Crash-proof IndexedDB storage for recently exported DumpGrids.
 * Avoids localStorage 5MB QuotaExceededError crashes.
 */

const DB_NAME = "dumpgrid_store_v1";
const STORE_NAME = "grids";
const MAX_ITEMS = 8;

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveGridToHistory(entry) {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);

    store.put({
      id: entry.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      dataUrl: entry.dataUrl,
      aspectId: entry.aspectId,
      layoutId: entry.layoutId,
      photoCount: entry.photoCount,
      width: entry.width,
      height: entry.height,
      ext: entry.ext || "png",
      createdAt: Date.now(),
    });

    await new Promise((res, rej) => {
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });

    // Prune older entries beyond MAX_ITEMS
    const all = await getGridHistory();
    if (all.length > MAX_ITEMS) {
      const pruneTx = db.transaction(STORE_NAME, "readwrite");
      const pruneStore = pruneTx.objectStore(STORE_NAME);
      all.slice(MAX_ITEMS).forEach((item) => pruneStore.delete(item.id));
    }
  } catch {
    // Gracefully ignore storage errors (e.g. private browsing)
  }
}

export async function getGridHistory() {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const items = await new Promise((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    return items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch {
    return [];
  }
}

export async function deleteGridFromHistory(id) {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    await new Promise((res) => {
      tx.oncomplete = res;
      tx.onerror = res;
    });
  } catch {
    // ignore
  }
}
