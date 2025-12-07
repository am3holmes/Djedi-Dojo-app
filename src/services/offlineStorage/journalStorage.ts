import { getDatabase } from './database';
import { STORES, OfflineJournalEntry } from './types';
import { v4 as uuidv4 } from 'uuid';

export const saveJournalEntry = async (
  content: string,
  prompt: string,
  userId?: string
): Promise<OfflineJournalEntry> => {
  const db = await getDatabase();
  const entry: OfflineJournalEntry = {
    id: uuidv4(),
    user_id: userId,
    content,
    prompt,
    created_at: new Date().toISOString(),
    synced: 0,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.JOURNAL, 'readwrite');
    const store = tx.objectStore(STORES.JOURNAL);
    const request = store.add(entry);
    request.onsuccess = () => resolve(entry);
    request.onerror = () => reject(request.error);
  });
};

export const getJournalEntries = async (userId?: string): Promise<OfflineJournalEntry[]> => {
  const db = await getDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.JOURNAL, 'readonly');
    const store = tx.objectStore(STORES.JOURNAL);
    const request = store.getAll();
    request.onsuccess = () => {
      let entries = request.result as OfflineJournalEntry[];
      if (userId) {
        entries = entries.filter(e => e.user_id === userId || !e.user_id);
      }
      entries.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      resolve(entries);
    };
    request.onerror = () => reject(request.error);
  });
};

// Get unsynced entries by filtering in JS (avoids IndexedDB key type issues)
export const getUnsyncedJournalEntries = async (): Promise<OfflineJournalEntry[]> => {
  const db = await getDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.JOURNAL, 'readonly');
    const store = tx.objectStore(STORES.JOURNAL);
    const request = store.getAll();
    request.onsuccess = () => {
      const entries = request.result as OfflineJournalEntry[];
      // Filter for unsynced: synced === 0 or synced === false (for legacy data)
      const unsynced = entries.filter(e => !e.synced);
      resolve(unsynced);
    };
    request.onerror = () => reject(request.error);
  });
};

export const markJournalEntrySynced = async (id: string): Promise<void> => {
  const db = await getDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.JOURNAL, 'readwrite');
    const store = tx.objectStore(STORES.JOURNAL);
    const getReq = store.get(id);
    getReq.onsuccess = () => {
      const entry = getReq.result;
      if (entry) {
        entry.synced = 1;
        store.put(entry);
      }
      resolve();
    };
    getReq.onerror = () => reject(getReq.error);
  });
};

export const clearSyncedJournalEntries = async (): Promise<void> => {
  const db = await getDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.JOURNAL, 'readwrite');
    const store = tx.objectStore(STORES.JOURNAL);
    const request = store.getAll();
    request.onsuccess = () => {
      const entries = request.result as OfflineJournalEntry[];
      // Delete synced entries (synced === 1 or synced === true for legacy)
      entries.filter(e => e.synced).forEach(e => store.delete(e.id));
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};
