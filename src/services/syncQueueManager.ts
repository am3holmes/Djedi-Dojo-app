import { supabase } from '@/lib/supabase';
import { getUnsyncedJournalEntries, markJournalEntrySynced, getUnsyncedCheckIns, markCheckInSynced, OfflineJournalEntry, OfflineCheckIn } from './offlineStorage';

export interface SyncProgress {
  total: number;
  completed: number;
  failed: number;
  inProgress: boolean;
  currentItem?: string;
  lastSyncTime?: string;
  errors: SyncError[];
}

export interface SyncError {
  id: string;
  type: 'journal' | 'checkin';
  message: string;
  timestamp: string;
  retryCount: number;
}

export interface ConflictResolution {
  id: string;
  type: 'journal' | 'checkin';
  localData: any;
  serverData: any;
  resolution: 'local' | 'server' | 'merge';
}

type SyncListener = (progress: SyncProgress) => void;

class SyncQueueManager {
  private listeners: Set<SyncListener> = new Set();
  private progress: SyncProgress = { total: 0, completed: 0, failed: 0, inProgress: false, errors: [] };
  private retryTimeouts: Map<string, NodeJS.Timeout> = new Map();
  private maxRetries = 5;
  private baseDelay = 1000;

  subscribe(listener: SyncListener) {
    this.listeners.add(listener);
    listener(this.progress);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach(l => l({ ...this.progress }));
  }

  private getBackoffDelay(retryCount: number): number {
    return Math.min(this.baseDelay * Math.pow(2, retryCount), 30000);
  }

  async getPendingCount(): Promise<number> {
    const journals = await getUnsyncedJournalEntries();
    const checkIns = await getUnsyncedCheckIns();
    return journals.length + checkIns.length;
  }

  getProgress(): SyncProgress {
    return { ...this.progress };
  }

  async startSync(userId: string): Promise<SyncProgress> {
    if (this.progress.inProgress) return this.progress;
    
    this.progress = { total: 0, completed: 0, failed: 0, inProgress: true, errors: [] };
    this.notify();

    const journals = await getUnsyncedJournalEntries();
    const checkIns = await getUnsyncedCheckIns();
    this.progress.total = journals.length + checkIns.length;
    this.notify();

    for (const entry of journals) {
      await this.syncJournalEntry(entry, userId, 0);
    }
    for (const checkIn of checkIns) {
      await this.syncCheckIn(checkIn, userId, 0);
    }

    this.progress.inProgress = false;
    this.progress.lastSyncTime = new Date().toISOString();
    this.notify();
    return this.progress;
  }

  private async syncJournalEntry(entry: OfflineJournalEntry, userId: string, retryCount: number) {
    this.progress.currentItem = `Journal: ${entry.content.slice(0, 30)}...`;
    this.notify();

    try {
      const conflict = await this.checkJournalConflict(entry, userId);
      if (conflict) {
        await this.resolveConflict(conflict, userId);
      } else {
        const { error } = await supabase.from('journal_entries').insert({
          user_id: userId, content: entry.content, prompt: entry.prompt, created_at: entry.created_at,
        });
        if (error) throw error;
      }
      await markJournalEntrySynced(entry.id);
      this.progress.completed++;
    } catch (err: any) {
      if (retryCount < this.maxRetries) {
        const delay = this.getBackoffDelay(retryCount);
        await new Promise(r => setTimeout(r, delay));
        return this.syncJournalEntry(entry, userId, retryCount + 1);
      }
      this.progress.failed++;
      this.progress.errors.push({ id: entry.id, type: 'journal', message: err.message, timestamp: new Date().toISOString(), retryCount });
    }
    this.notify();
  }

  private async syncCheckIn(checkIn: OfflineCheckIn, userId: string, retryCount: number) {
    this.progress.currentItem = `Check-in: ${checkIn.emotion}`;
    this.notify();

    try {
      const conflict = await this.checkCheckInConflict(checkIn, userId);
      if (conflict) {
        await this.resolveConflict(conflict, userId);
      } else {
        const { error } = await supabase.from('check_ins').insert({
          user_id: userId, energy_level: checkIn.energy_level, body_sensations: checkIn.body_sensations,
          emotion: checkIn.emotion, iam_statement: checkIn.iam_statement, created_at: checkIn.created_at,
        });
        if (error) throw error;
      }
      await markCheckInSynced(checkIn.id);
      this.progress.completed++;
    } catch (err: any) {
      if (retryCount < this.maxRetries) {
        const delay = this.getBackoffDelay(retryCount);
        await new Promise(r => setTimeout(r, delay));
        return this.syncCheckIn(checkIn, userId, retryCount + 1);
      }
      this.progress.failed++;
      this.progress.errors.push({ id: checkIn.id, type: 'checkin', message: err.message, timestamp: new Date().toISOString(), retryCount });
    }
    this.notify();
  }

  private async checkJournalConflict(entry: OfflineJournalEntry, userId: string): Promise<ConflictResolution | null> {
    const { data } = await supabase.from('journal_entries').select('*').eq('user_id', userId).eq('created_at', entry.created_at).single();
    if (data) return { id: entry.id, type: 'journal', localData: entry, serverData: data, resolution: 'local' };
    return null;
  }

  private async checkCheckInConflict(checkIn: OfflineCheckIn, userId: string): Promise<ConflictResolution | null> {
    const { data } = await supabase.from('check_ins').select('*').eq('user_id', userId).eq('created_at', checkIn.created_at).single();
    if (data) return { id: checkIn.id, type: 'checkin', localData: checkIn, serverData: data, resolution: 'local' };
    return null;
  }

  private async resolveConflict(conflict: ConflictResolution, userId: string) {
    // Default: prefer local (offline) changes - user's most recent input
    if (conflict.resolution === 'local' || conflict.resolution === 'merge') {
      if (conflict.type === 'journal') {
        await supabase.from('journal_entries').update({ content: conflict.localData.content, prompt: conflict.localData.prompt }).eq('id', conflict.serverData.id);
      } else {
        await supabase.from('check_ins').update({ energy_level: conflict.localData.energy_level, body_sensations: conflict.localData.body_sensations, emotion: conflict.localData.emotion, iam_statement: conflict.localData.iam_statement }).eq('id', conflict.serverData.id);
      }
    }
  }

  cancelSync() {
    this.retryTimeouts.forEach(t => clearTimeout(t));
    this.retryTimeouts.clear();
    this.progress.inProgress = false;
    this.notify();
  }
}

export const syncQueueManager = new SyncQueueManager();
