import { getDatabase } from './database';
import { STORES, CachedAudio, CachedRitual } from './types';
import { v4 as uuidv4 } from 'uuid';

export const cacheAudioFile = async (ritualId: string, url: string): Promise<CachedAudio | null> => {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    
    const blob = await response.blob();
    const db = await getDatabase();
    
    const cachedAudio: CachedAudio = {
      id: uuidv4(),
      ritual_id: ritualId,
      url,
      blob,
      cached_at: new Date().toISOString(),
    };

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.AUDIO, 'readwrite');
      const store = tx.objectStore(STORES.AUDIO);
      const request = store.put(cachedAudio);
      request.onsuccess = () => resolve(cachedAudio);
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.error('Failed to cache audio:', error);
    return null;
  }
};

export const getCachedAudio = async (ritualId: string): Promise<string | null> => {
  const db = await getDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.AUDIO, 'readonly');
    const store = tx.objectStore(STORES.AUDIO);
    const index = store.index('ritual_id');
    const request = index.get(ritualId);
    request.onsuccess = () => {
      const result = request.result as CachedAudio | undefined;
      if (result?.blob) {
        resolve(URL.createObjectURL(result.blob));
      } else {
        resolve(null);
      }
    };
    request.onerror = () => reject(request.error);
  });
};

export const isAudioCached = async (ritualId: string): Promise<boolean> => {
  const db = await getDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.AUDIO, 'readonly');
    const store = tx.objectStore(STORES.AUDIO);
    const index = store.index('ritual_id');
    const request = index.count(ritualId);
    request.onsuccess = () => resolve(request.result > 0);
    request.onerror = () => reject(request.error);
  });
};

export const cacheRitual = async (ritual: CachedRitual): Promise<void> => {
  const db = await getDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.RITUALS, 'readwrite');
    const store = tx.objectStore(STORES.RITUALS);
    const request = store.put({ ...ritual, cached_at: new Date().toISOString() });
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

export const getCachedRituals = async (): Promise<CachedRitual[]> => {
  const db = await getDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.RITUALS, 'readonly');
    const store = tx.objectStore(STORES.RITUALS);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

export const clearAudioCache = async (): Promise<void> => {
  const db = await getDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.AUDIO, 'readwrite');
    const store = tx.objectStore(STORES.AUDIO);
    const request = store.clear();
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};
