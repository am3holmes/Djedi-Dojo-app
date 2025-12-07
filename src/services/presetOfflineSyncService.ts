import { supabase } from '@/lib/supabase';
import { FilterPreset, CloudFilterPreset, toCloudPreset, toLocalPreset, fetchCloudPresets, getLocalPresets, saveLocalPresets, setSyncMeta } from './filterPresetsSyncService';

export type SyncAction = 'create' | 'update' | 'delete';

export interface PendingPresetChange {
  id: string;
  presetId: string;
  action: SyncAction;
  data: Partial<FilterPreset>;
  timestamp: string;
  retryCount: number;
}

export interface PresetSyncStatus {
  pendingCount: number;
  isSyncing: boolean;
  lastSyncAt: string | null;
  errors: string[];
}

const QUEUE_KEY = 'preset_sync_queue';
const STATUS_KEY = 'preset_sync_status';

type SyncListener = (status: PresetSyncStatus) => void;

class PresetOfflineSyncManager {
  private listeners: Set<SyncListener> = new Set();
  private status: PresetSyncStatus = { pendingCount: 0, isSyncing: false, lastSyncAt: null, errors: [] };
  private isOnline = navigator.onLine;

  constructor() {
    this.loadStatus();
    this.setupListeners();
  }

  private setupListeners() {
    window.addEventListener('online', () => { this.isOnline = true; this.autoSync(); });
    window.addEventListener('offline', () => { this.isOnline = false; this.notify(); });
  }

  subscribe(listener: SyncListener) {
    this.listeners.add(listener);
    listener(this.status);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach(l => l({ ...this.status }));
  }

  private loadStatus() {
    try {
      const stored = localStorage.getItem(STATUS_KEY);
      if (stored) this.status = { ...this.status, ...JSON.parse(stored) };
      this.status.pendingCount = this.getQueue().length;
    } catch {}
  }

  private saveStatus() {
    localStorage.setItem(STATUS_KEY, JSON.stringify({ lastSyncAt: this.status.lastSyncAt }));
  }

  getQueue(): PendingPresetChange[] {
    try {
      return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
    } catch { return []; }
  }

  private saveQueue(queue: PendingPresetChange[]) {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    this.status.pendingCount = queue.length;
    this.notify();
  }

  queueChange(presetId: string, action: SyncAction, data: Partial<FilterPreset> = {}) {
    const queue = this.getQueue();
    const existing = queue.findIndex(q => q.presetId === presetId && q.action === action);
    
    const change: PendingPresetChange = {
      id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      presetId, action, data, timestamp: new Date().toISOString(), retryCount: 0
    };

    if (existing >= 0) queue[existing] = change;
    else queue.push(change);
    
    this.saveQueue(queue);
    if (this.isOnline) this.autoSync();
  }

  getStatus(): PresetSyncStatus { return { ...this.status }; }
  isNetworkOnline(): boolean { return this.isOnline; }

  private async autoSync() {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) await this.syncAll(user.id);
  }

  async syncAll(userId: string): Promise<PresetSyncStatus> {
    if (this.status.isSyncing || !this.isOnline) return this.status;
    
    this.status.isSyncing = true;
    this.status.errors = [];
    this.notify();

    const queue = this.getQueue();
    const processed: string[] = [];

    for (const change of queue) {
      try {
        await this.processChange(change, userId);
        processed.push(change.id);
      } catch (e: any) {
        if (change.retryCount < 3) {
          change.retryCount++;
        } else {
          this.status.errors.push(`Failed: ${change.action} ${change.presetId}`);
          processed.push(change.id);
        }
      }
    }

    const remaining = queue.filter(q => !processed.includes(q.id));
    this.saveQueue(remaining);
    
    this.status.isSyncing = false;
    this.status.lastSyncAt = new Date().toISOString();
    this.saveStatus();
    this.notify();
    
    return this.status;
  }

  private async processChange(change: PendingPresetChange, userId: string) {
    const presets = getLocalPresets();
    const preset = presets.find(p => p.id === change.presetId);

    if (change.action === 'delete') {
      await supabase.from('filter_presets')
        .update({ deleted_at: new Date().toISOString() })
        .eq('user_id', userId).eq('local_id', change.presetId);
    } else if (preset) {
      const cloudData = toCloudPreset(preset, userId);
      const { data } = await supabase.from('filter_presets')
        .upsert(cloudData, { onConflict: 'user_id,local_id' }).select().single();
      
      if (data) {
        const idx = presets.findIndex(p => p.id === change.presetId);
        if (idx >= 0) {
          presets[idx] = { ...presets[idx], cloudId: data.id, syncedAt: new Date().toISOString() };
          saveLocalPresets(presets);
        }
      }
    }
  }

  clearQueue() {
    this.saveQueue([]);
  }
}

export const presetOfflineSyncManager = new PresetOfflineSyncManager();
