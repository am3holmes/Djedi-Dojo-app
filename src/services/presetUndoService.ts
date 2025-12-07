import { FilterPreset, getLocalPresets, saveLocalPresets } from './filterPresetsSyncService';
import { presetOfflineSyncManager } from './presetOfflineSyncService';
import { supabase } from '@/lib/supabase';

export type UndoOperationType = 'create' | 'rename' | 'delete';

export interface UndoOperation {
  id: string;
  type: UndoOperationType;
  presetId: string;
  previousState: FilterPreset | null;
  newState: FilterPreset | null;
  timestamp: number;
  timeoutId?: ReturnType<typeof setTimeout>;
  expired?: boolean;
  undone?: boolean;
  redone?: boolean;
}

type UndoCallback = (operation: UndoOperation | null) => void;
type HistoryCallback = (history: UndoOperation[], redoStack: UndoOperation[]) => void;
type ProgressCallback = (current: number, total: number, operation: UndoOperation) => void;

const UNDO_TIMEOUT = 5000;
const MAX_HISTORY = 10;

class PresetUndoManager {
  private operations: Map<string, UndoOperation> = new Map();
  private history: UndoOperation[] = [];
  private redoStack: UndoOperation[] = [];
  private subscribers: Set<UndoCallback> = new Set();
  private historySubscribers: Set<HistoryCallback> = new Set();

  private generateId(): string {
    return `undo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private notify(operation: UndoOperation | null) {
    this.subscribers.forEach(cb => cb(operation));
  }

  private notifyHistory() {
    this.historySubscribers.forEach(cb => cb([...this.history], [...this.redoStack]));
  }

  private addToHistory(operation: UndoOperation) {
    this.history.unshift(operation);
    if (this.history.length > MAX_HISTORY) this.history = this.history.slice(0, MAX_HISTORY);
    this.redoStack = [];
    this.notifyHistory();
  }

  subscribe(callback: UndoCallback): () => void {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  subscribeHistory(callback: HistoryCallback): () => void {
    this.historySubscribers.add(callback);
    callback([...this.history], [...this.redoStack]);
    return () => this.historySubscribers.delete(callback);
  }

  recordCreate(newPreset: FilterPreset): string {
    const id = this.generateId();
    const timeoutId = setTimeout(() => this.expire(id), UNDO_TIMEOUT);
    const operation: UndoOperation = {
      id, type: 'create', presetId: newPreset.id,
      previousState: null, newState: newPreset, timestamp: Date.now(), timeoutId
    };
    this.operations.set(id, operation);
    this.addToHistory(operation);
    this.notify(operation);
    return id;
  }

  recordRename(presetId: string, previousState: FilterPreset, newState: FilterPreset): string {
    const id = this.generateId();
    const timeoutId = setTimeout(() => this.expire(id), UNDO_TIMEOUT);
    const operation: UndoOperation = {
      id, type: 'rename', presetId, previousState, newState, timestamp: Date.now(), timeoutId
    };
    this.operations.set(id, operation);
    this.addToHistory(operation);
    this.notify(operation);
    return id;
  }

  recordDelete(deletedPreset: FilterPreset): string {
    const id = this.generateId();
    const timeoutId = setTimeout(() => this.expire(id), UNDO_TIMEOUT);
    const operation: UndoOperation = {
      id, type: 'delete', presetId: deletedPreset.id,
      previousState: deletedPreset, newState: null, timestamp: Date.now(), timeoutId
    };
    this.operations.set(id, operation);
    this.addToHistory(operation);
    this.notify(operation);
    return id;
  }

  private expire(id: string) {
    const op = this.operations.get(id);
    if (op) {
      op.expired = true;
      const idx = this.history.findIndex(h => h.id === id);
      if (idx >= 0) this.history[idx].expired = true;
    }
    this.operations.delete(id);
    this.notifyHistory();
  }

  getHistory(): UndoOperation[] { return [...this.history]; }
  getRedoStack(): UndoOperation[] { return [...this.redoStack]; }
  getUndoableOperations(): UndoOperation[] { return this.history.filter(op => !op.expired && !op.undone); }
  getRedoableOperations(): UndoOperation[] { return [...this.redoStack]; }

  getMostRecentUndoable(): UndoOperation | null {
    return this.history.find(op => !op.expired && !op.undone) || null;
  }

  getMostRecentRedoable(): UndoOperation | null {
    return this.redoStack.length > 0 ? this.redoStack[0] : null;
  }

  clearHistory() {
    this.history = [];
    this.redoStack = [];
    this.operations.clear();
    this.notifyHistory();
  }

  isUndoable(id: string): boolean {
    const op = this.history.find(h => h.id === id);
    return !!op && !op.undone && !op.expired;
  }

  isRedoable(id: string): boolean {
    return this.redoStack.some(op => op.id === id);
  }

  async undoAll(onProgress?: ProgressCallback): Promise<{ success: number; failed: number }> {
    const undoable = this.getUndoableOperations();
    let success = 0, failed = 0;
    for (let i = 0; i < undoable.length; i++) {
      onProgress?.(i + 1, undoable.length, undoable[i]);
      const result = await this.undo(undoable[i].id);
      result ? success++ : failed++;
      await new Promise(r => setTimeout(r, 150)); // Small delay for visual feedback
    }
    return { success, failed };
  }

  async redoAll(onProgress?: ProgressCallback): Promise<{ success: number; failed: number }> {
    const redoable = [...this.redoStack];
    let success = 0, failed = 0;
    for (let i = 0; i < redoable.length; i++) {
      onProgress?.(i + 1, redoable.length, redoable[i]);
      const result = await this.redo(redoable[i].id);
      result ? success++ : failed++;
      await new Promise(r => setTimeout(r, 150));
    }
    return { success, failed };
  }

  async undo(operationId: string): Promise<boolean> {
    const historyOp = this.history.find(h => h.id === operationId);
    if (!historyOp || historyOp.undone) return false;
    const activeOp = this.operations.get(operationId);
    if (activeOp?.timeoutId) clearTimeout(activeOp.timeoutId);
    this.operations.delete(operationId);
    try {
      const presets = getLocalPresets();
      switch (historyOp.type) {
        case 'create': await this.undoCreate(presets, historyOp); break;
        case 'rename': await this.undoRename(presets, historyOp); break;
        case 'delete': await this.undoDelete(presets, historyOp); break;
      }
      historyOp.undone = true;
      historyOp.redone = false;
      this.redoStack.unshift({ ...historyOp });
      if (this.redoStack.length > MAX_HISTORY) this.redoStack = this.redoStack.slice(0, MAX_HISTORY);
      this.notifyHistory();
      return true;
    } catch (e) { console.error('Undo failed:', e); return false; }
  }

  async redo(operationId: string): Promise<boolean> {
    const redoIdx = this.redoStack.findIndex(op => op.id === operationId);
    if (redoIdx === -1) return false;
    const redoOp = this.redoStack[redoIdx];
    try {
      const presets = getLocalPresets();
      switch (redoOp.type) {
        case 'create': await this.redoCreate(presets, redoOp); break;
        case 'rename': await this.redoRename(presets, redoOp); break;
        case 'delete': await this.redoDelete(presets, redoOp); break;
      }
      this.redoStack.splice(redoIdx, 1);
      const historyOp = this.history.find(h => h.id === operationId);
      if (historyOp) { historyOp.undone = false; historyOp.redone = true; }
      this.notifyHistory();
      return true;
    } catch (e) { console.error('Redo failed:', e); return false; }
  }

  private async undoCreate(presets: FilterPreset[], op: UndoOperation) {
    saveLocalPresets(presets.filter(p => p.id !== op.presetId));
    if (presetOfflineSyncManager.isNetworkOnline() && op.newState?.cloudId) {
      await supabase.from('filter_presets').update({ deleted_at: new Date().toISOString() }).eq('id', op.newState.cloudId);
    }
  }
  private async undoRename(presets: FilterPreset[], op: UndoOperation) {
    if (!op.previousState) return;
    const idx = presets.findIndex(p => p.id === op.presetId);
    if (idx >= 0) { presets[idx] = { ...presets[idx], name: op.previousState.name, updatedAt: new Date().toISOString() }; saveLocalPresets(presets); }
  }
  private async undoDelete(presets: FilterPreset[], op: UndoOperation) {
    if (!op.previousState) return;
    presets.push({ ...op.previousState, pendingSync: true });
    saveLocalPresets(presets);
  }
  private async redoCreate(presets: FilterPreset[], op: UndoOperation) {
    if (!op.newState) return;
    presets.push({ ...op.newState, pendingSync: true });
    saveLocalPresets(presets);
  }
  private async redoRename(presets: FilterPreset[], op: UndoOperation) {
    if (!op.newState) return;
    const idx = presets.findIndex(p => p.id === op.presetId);
    if (idx >= 0) { presets[idx] = { ...presets[idx], name: op.newState.name, updatedAt: new Date().toISOString() }; saveLocalPresets(presets); }
  }
  private async redoDelete(presets: FilterPreset[], op: UndoOperation) {
    saveLocalPresets(presets.filter(p => p.id !== op.presetId));
  }

  getOperation(id: string): UndoOperation | undefined { return this.operations.get(id); }
  getRemainingTime(id: string): number {
    const op = this.operations.get(id);
    if (!op) return 0;
    return Math.max(0, UNDO_TIMEOUT - (Date.now() - op.timestamp));
  }
}

export const presetUndoManager = new PresetUndoManager();
