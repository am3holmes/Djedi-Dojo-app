import { ActivityType } from './activityFeedService';
import { supabase } from '@/lib/supabase';
import {
  FilterPreset, CloudFilterPreset, getLocalPresets, saveLocalPresets,
  generateLocalId, fetchCloudPresets, toLocalPreset, toCloudPreset, setSyncMeta
} from './filterPresetsSyncService';
import { presetOfflineSyncManager } from './presetOfflineSyncService';
import { presetUndoManager } from './presetUndoService';

export type { FilterPreset };

export const getFilterPresets = (): FilterPreset[] => getLocalPresets();

export const saveFilterPreset = (
  name: string, selectedTypes: ActivityType[], friendsOnly: boolean
): { preset: FilterPreset; undoId: string } => {
  const presets = getLocalPresets();
  const now = new Date().toISOString();
  const newPreset: FilterPreset = {
    id: generateLocalId(), name, selectedTypes, friendsOnly,
    createdAt: now, updatedAt: now, pendingSync: true
  };
  presets.push(newPreset);
  saveLocalPresets(presets);
  
  // Record for undo
  const undoId = presetUndoManager.recordCreate(newPreset);
  
  if (presetOfflineSyncManager.isNetworkOnline()) {
    syncPresetToCloud(newPreset);
  } else {
    presetOfflineSyncManager.queueChange(newPreset.id, 'create', newPreset);
  }
  return { preset: newPreset, undoId };
};

export const updateFilterPreset = (
  id: string, updates: Partial<Omit<FilterPreset, 'id' | 'createdAt'>>
): { preset: FilterPreset | null; undoId: string | null } => {
  const presets = getLocalPresets();
  const index = presets.findIndex(p => p.id === id);
  if (index === -1) return { preset: null, undoId: null };
  
  const previousState = { ...presets[index] };
  const updated = { ...presets[index], ...updates, updatedAt: new Date().toISOString(), pendingSync: true };
  presets[index] = updated;
  saveLocalPresets(presets);
  
  // Record for undo (only for name changes)
  let undoId: string | null = null;
  if (updates.name && updates.name !== previousState.name) {
    undoId = presetUndoManager.recordRename(id, previousState, updated);
  }
  
  if (presetOfflineSyncManager.isNetworkOnline()) {
    syncPresetToCloud(updated);
  } else {
    presetOfflineSyncManager.queueChange(id, 'update', updates);
  }
  return { preset: updated, undoId };
};

export const deleteFilterPreset = (id: string): { success: boolean; undoId: string | null } => {
  const presets = getLocalPresets();
  const preset = presets.find(p => p.id === id);
  if (!preset) return { success: false, undoId: null };
  
  const filtered = presets.filter(p => p.id !== id);
  saveLocalPresets(filtered);
  
  // Record for undo
  const undoId = presetUndoManager.recordDelete(preset);
  
  if (presetOfflineSyncManager.isNetworkOnline()) {
    if (preset?.cloudId) deletePresetFromCloud(preset.cloudId);
    else deletePresetFromCloudByLocalId(id);
  } else {
    presetOfflineSyncManager.queueChange(id, 'delete');
  }
  return { success: true, undoId };
};

export const getPresetById = (id: string): FilterPreset | null => {
  return getLocalPresets().find(p => p.id === id) || null;
};

const syncPresetToCloud = async (preset: FilterPreset): Promise<void> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    
    const cloudData = toCloudPreset(preset, user.id);
    const { data } = await supabase.from('filter_presets')
      .upsert(cloudData, { onConflict: 'user_id,local_id' }).select().single();
    
    if (data) {
      const presets = getLocalPresets();
      const idx = presets.findIndex(p => p.id === preset.id);
      if (idx >= 0) {
        presets[idx] = { ...presets[idx], cloudId: data.id, syncedAt: new Date().toISOString(), pendingSync: false };
        saveLocalPresets(presets);
      }
    }
  } catch (e) { 
    console.error('Cloud sync failed:', e);
    presetOfflineSyncManager.queueChange(preset.id, preset.cloudId ? 'update' : 'create', preset);
  }
};

const deletePresetFromCloud = async (cloudId: string): Promise<void> => {
  try {
    await supabase.from('filter_presets').update({ deleted_at: new Date().toISOString() }).eq('id', cloudId);
  } catch (e) { console.error('Cloud delete failed:', e); }
};

const deletePresetFromCloudByLocalId = async (localId: string): Promise<void> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from('filter_presets').update({ deleted_at: new Date().toISOString() })
      .eq('user_id', user.id).eq('local_id', localId);
  } catch (e) { console.error('Cloud delete failed:', e); }
};
