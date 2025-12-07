// Offline storage types
// Note: synced uses 0/1 instead of boolean because IndexedDB doesn't support boolean keys

export interface OfflineJournalEntry {
  id: string;
  user_id?: string;
  content: string;
  prompt?: string;
  created_at: string;
  synced: 0 | 1; // 0 = not synced, 1 = synced (IndexedDB compatible)
}

export interface OfflineCheckIn {
  id: string;
  user_id?: string;
  energy_level: number;
  body_sensations: string[];
  emotion: string;
  iam_statement: string;
  created_at: string;
  synced: 0 | 1; // 0 = not synced, 1 = synced (IndexedDB compatible)
}

export interface CachedAudio {
  id: string;
  ritual_id: string;
  url: string;
  blob: Blob;
  cached_at: string;
}

export interface CachedRitual {
  id: string;
  title: string;
  description: string;
  duration: string;
  durationSeconds: number;
  category: string;
  audioUrl?: string;
  hasBreathwork: boolean;
  breathPattern?: { inhale: number; hold: number; exhale: number };
  cached_at: string;
}

export interface SyncQueueItem {
  id: string;
  type: 'journal' | 'checkin';
  data: OfflineJournalEntry | OfflineCheckIn;
  created_at: string;
  retries: number;
}

export interface OfflineUserData {
  id: string;
  user_id: string;
  profile: any;
  last_synced: string;
}

export const DB_NAME = 'djedi-dojo-offline';
export const DB_VERSION = 2; // Bumped to handle boolean to number migration

export const STORES = {
  JOURNAL: 'journal_entries',
  CHECKINS: 'check_ins',
  AUDIO: 'cached_audio',
  RITUALS: 'cached_rituals',
  SYNC_QUEUE: 'sync_queue',
  USER_DATA: 'user_data',
} as const;
