import { getDatabase } from './database';
import { STORES, OfflineCheckIn } from './types';
import { v4 as uuidv4 } from 'uuid';

export const saveCheckIn = async (
  energyLevel: number,
  bodySensations: string[],
  emotion: string,
  iamStatement: string,
  userId?: string
): Promise<OfflineCheckIn> => {
  const db = await getDatabase();
  const checkIn: OfflineCheckIn = {
    id: uuidv4(),
    user_id: userId,
    energy_level: energyLevel,
    body_sensations: bodySensations,
    emotion,
    iam_statement: iamStatement,
    created_at: new Date().toISOString(),
    synced: 0,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.CHECKINS, 'readwrite');
    const store = tx.objectStore(STORES.CHECKINS);
    const request = store.add(checkIn);
    request.onsuccess = () => resolve(checkIn);
    request.onerror = () => reject(request.error);
  });
};

export const getCheckIns = async (userId?: string): Promise<OfflineCheckIn[]> => {
  const db = await getDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.CHECKINS, 'readonly');
    const store = tx.objectStore(STORES.CHECKINS);
    const request = store.getAll();
    request.onsuccess = () => {
      let checkIns = request.result as OfflineCheckIn[];
      if (userId) {
        checkIns = checkIns.filter(c => c.user_id === userId || !c.user_id);
      }
      checkIns.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      resolve(checkIns);
    };
    request.onerror = () => reject(request.error);
  });
};

// Get unsynced check-ins by filtering in JS (avoids IndexedDB key type issues)
export const getUnsyncedCheckIns = async (): Promise<OfflineCheckIn[]> => {
  const db = await getDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.CHECKINS, 'readonly');
    const store = tx.objectStore(STORES.CHECKINS);
    const request = store.getAll();
    request.onsuccess = () => {
      const checkIns = request.result as OfflineCheckIn[];
      // Filter for unsynced: synced === 0 or synced === false (for legacy data)
      const unsynced = checkIns.filter(c => !c.synced);
      resolve(unsynced);
    };
    request.onerror = () => reject(request.error);
  });
};

export const markCheckInSynced = async (id: string): Promise<void> => {
  const db = await getDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.CHECKINS, 'readwrite');
    const store = tx.objectStore(STORES.CHECKINS);
    const getReq = store.get(id);
    getReq.onsuccess = () => {
      const checkIn = getReq.result;
      if (checkIn) {
        checkIn.synced = 1;
        store.put(checkIn);
      }
      resolve();
    };
    getReq.onerror = () => reject(getReq.error);
  });
};

export const clearSyncedCheckIns = async (): Promise<void> => {
  const db = await getDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.CHECKINS, 'readwrite');
    const store = tx.objectStore(STORES.CHECKINS);
    const request = store.getAll();
    request.onsuccess = () => {
      const checkIns = request.result as OfflineCheckIn[];
      // Delete synced entries (synced === 1 or synced === true for legacy)
      checkIns.filter(c => c.synced).forEach(c => store.delete(c.id));
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};
