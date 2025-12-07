import { getDatabase } from './offlineStorage/database';
import { STORES, CachedRitual, CachedAudio } from './offlineStorage/types';

export interface StorageCategory {
  name: string;
  size: number;
  count: number;
  color: string;
}

export interface CachedRitualInfo {
  id: string;
  title: string;
  size: number;
  cachedAt: string;
}

export interface StorageUsage {
  total: number;
  categories: StorageCategory[];
  rituals: CachedRitualInfo[];
}

const calcBlobSize = (blob: Blob): number => blob.size;
const calcObjSize = (obj: any): number => new Blob([JSON.stringify(obj)]).size;

const getAllFromStore = <T>(db: IDBDatabase, storeName: string): Promise<T[]> => {
  return new Promise((resolve) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => resolve([]);
  });
};

const clearStore = (db: IDBDatabase, storeName: string): Promise<void> => {
  return new Promise((resolve) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve();
  });
};

export const getStorageUsage = async (): Promise<StorageUsage> => {
  const db = await getDatabase();
  const categories: StorageCategory[] = [];
  const rituals: CachedRitualInfo[] = [];
  let total = 0;

  const audioData = await getAllFromStore<CachedAudio>(db, STORES.AUDIO);
  const audioSize = audioData.reduce((sum, a) => sum + calcBlobSize(a.blob), 0);
  categories.push({ name: 'Audio Files', size: audioSize, count: audioData.length, color: '#D4AF37' });
  total += audioSize;

  const ritualsData = await getAllFromStore<CachedRitual>(db, STORES.RITUALS);
  const ritualsSize = ritualsData.reduce((sum, r) => sum + calcObjSize(r), 0);
  categories.push({ name: 'Ritual Data', size: ritualsSize, count: ritualsData.length, color: '#8B5CF6' });
  total += ritualsSize;

  for (const ritual of ritualsData) {
    const audio = audioData.find(a => a.ritual_id === ritual.id);
    rituals.push({
      id: ritual.id, title: ritual.title,
      size: calcObjSize(ritual) + (audio ? calcBlobSize(audio.blob) : 0),
      cachedAt: ritual.cached_at,
    });
  }

  const journals = await getAllFromStore(db, STORES.JOURNAL);
  const journalSize = journals.reduce((sum, j) => sum + calcObjSize(j), 0);
  categories.push({ name: 'Journal Entries', size: journalSize, count: journals.length, color: '#10B981' });
  total += journalSize;

  const checkIns = await getAllFromStore(db, STORES.CHECKINS);
  const checkInSize = checkIns.reduce((sum, c) => sum + calcObjSize(c), 0);
  categories.push({ name: 'Check-ins', size: checkInSize, count: checkIns.length, color: '#F59E0B' });
  total += checkInSize;

  let scriptSize = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith('meditation_script_')) scriptSize += (localStorage.getItem(key)?.length || 0) * 2;
  }
  categories.push({ name: 'Scripts', size: scriptSize, count: ritualsData.length, color: '#EC4899' });
  total += scriptSize;

  return { total, categories, rituals };
};

export const clearAllCache = async (): Promise<void> => {
  const db = await getDatabase();
  await Promise.all([clearStore(db, STORES.AUDIO), clearStore(db, STORES.RITUALS)]);
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k?.startsWith('meditation_script_')) keys.push(k);
  }
  keys.forEach(k => localStorage.removeItem(k));
};

export const clearUserData = async (): Promise<void> => {
  const db = await getDatabase();
  await Promise.all([clearStore(db, STORES.JOURNAL), clearStore(db, STORES.CHECKINS), clearStore(db, STORES.SYNC_QUEUE)]);
};

export const clearAllOfflineData = async (): Promise<void> => {
  await clearAllCache();
  await clearUserData();
};

export const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};
