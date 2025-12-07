import { getDatabase } from './offlineStorage/database';
import { STORES, CachedAudio, CachedRitual } from './offlineStorage/types';
import { v4 as uuidv4 } from 'uuid';
import { Ritual } from '@/components/djedi/ritualsData';
import { getScript } from '@/components/djedi/meditationScripts';

export interface DownloadProgress {
  ritualId: string;
  progress: number;
  status: 'idle' | 'downloading' | 'complete' | 'error';
  error?: string;
}

export type ProgressCallback = (progress: DownloadProgress) => void;

export const downloadRitualForOffline = async (
  ritual: Ritual,
  onProgress: ProgressCallback
): Promise<boolean> => {
  const ritualId = ritual.id;
  
  try {
    onProgress({ ritualId, progress: 0, status: 'downloading' });
    
    // Step 1: Cache the ritual metadata (20%)
    const db = await getDatabase();
    const cachedRitual: CachedRitual = {
      id: ritual.id,
      title: ritual.title,
      description: ritual.description,
      duration: ritual.duration,
      durationSeconds: ritual.durationSeconds,
      category: ritual.category,
      audioUrl: ritual.audioUrl,
      hasBreathwork: ritual.hasBreathwork,
      breathPattern: ritual.breathPattern,
      cached_at: new Date().toISOString(),
    };
    
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORES.RITUALS, 'readwrite');
      const store = tx.objectStore(STORES.RITUALS);
      const req = store.put(cachedRitual);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    
    onProgress({ ritualId, progress: 20, status: 'downloading' });
    
    // Step 2: Cache meditation script (40%)
    const script = getScript(ritual.id);
    if (script) {
      localStorage.setItem(`meditation_script_${ritual.id}`, JSON.stringify(script));
    }
    onProgress({ ritualId, progress: 40, status: 'downloading' });
    
    // Step 3: Download and cache audio if available (40% -> 100%)
    if (ritual.audioUrl) {
      const response = await fetch(ritual.audioUrl);
      if (!response.ok) throw new Error('Audio download failed');
      
      const reader = response.body?.getReader();
      const contentLength = +(response.headers.get('Content-Length') || 0);
      
      let receivedLength = 0;
      const chunks: Uint8Array[] = [];
      
      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          receivedLength += value.length;
          const audioProgress = contentLength ? (receivedLength / contentLength) * 60 : 30;
          onProgress({ ritualId, progress: 40 + audioProgress, status: 'downloading' });
        }
      }
      
      const blob = new Blob(chunks, { type: 'audio/mpeg' });
      const cachedAudio: CachedAudio = {
        id: uuidv4(),
        ritual_id: ritualId,
        url: ritual.audioUrl,
        blob,
        cached_at: new Date().toISOString(),
      };
      
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORES.AUDIO, 'readwrite');
        const store = tx.objectStore(STORES.AUDIO);
        const req = store.put(cachedAudio);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    }
    
    onProgress({ ritualId, progress: 100, status: 'complete' });
    return true;
  } catch (error) {
    onProgress({ ritualId, progress: 0, status: 'error', error: (error as Error).message });
    return false;
  }
};

export const isRitualCached = async (ritualId: string): Promise<boolean> => {
  try {
    const db = await getDatabase();
    return new Promise((resolve) => {
      const tx = db.transaction(STORES.RITUALS, 'readonly');
      const store = tx.objectStore(STORES.RITUALS);
      const req = store.get(ritualId);
      req.onsuccess = () => resolve(!!req.result);
      req.onerror = () => resolve(false);
    });
  } catch { return false; }
};

export const getCachedRitualIds = async (): Promise<string[]> => {
  try {
    const db = await getDatabase();
    return new Promise((resolve) => {
      const tx = db.transaction(STORES.RITUALS, 'readonly');
      const store = tx.objectStore(STORES.RITUALS);
      const req = store.getAllKeys();
      req.onsuccess = () => resolve(req.result as string[]);
      req.onerror = () => resolve([]);
    });
  } catch { return []; }
};

export const removeRitualFromCache = async (ritualId: string): Promise<void> => {
  const db = await getDatabase();
  await Promise.all([
    new Promise<void>((resolve) => {
      const tx = db.transaction(STORES.RITUALS, 'readwrite');
      tx.objectStore(STORES.RITUALS).delete(ritualId);
      tx.oncomplete = () => resolve();
    }),
    new Promise<void>((resolve) => {
      const tx = db.transaction(STORES.AUDIO, 'readwrite');
      const store = tx.objectStore(STORES.AUDIO);
      const idx = store.index('ritual_id');
      const req = idx.getKey(ritualId);
      req.onsuccess = () => {
        if (req.result) store.delete(req.result);
        resolve();
      };
    }),
  ]);
  localStorage.removeItem(`meditation_script_${ritualId}`);
};
