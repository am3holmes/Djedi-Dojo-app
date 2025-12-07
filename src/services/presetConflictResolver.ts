import { supabase } from '@/lib/supabase';
import {
  FilterPreset, CloudFilterPreset, getLocalPresets, saveLocalPresets,
  fetchCloudPresets, toLocalPreset, toCloudPreset, setSyncMeta
} from './filterPresetsSyncService';
import { presetOfflineSyncManager } from './presetOfflineSyncService';

interface ConflictResult {
  resolved: FilterPreset[];
  conflicts: { local: FilterPreset; cloud: CloudFilterPreset; resolution: 'local' | 'cloud' }[];
}

export const resolveConflicts = (
  localPresets: FilterPreset[],
  cloudPresets: CloudFilterPreset[]
): ConflictResult => {
  const resolved: FilterPreset[] = [];
  const conflicts: { local: FilterPreset; cloud: CloudFilterPreset; resolution: 'local' | 'cloud' }[] = [];
  const cloudMap = new Map(cloudPresets.map(c => [c.local_id, c]));
  const processedCloudIds = new Set<string>();

  for (const local of localPresets) {
    const cloud = cloudMap.get(local.id);
    if (!cloud) {
      resolved.push({ ...local, pendingSync: true });
    } else {
      processedCloudIds.add(cloud.local_id);
      const localTime = new Date(local.updatedAt || local.createdAt).getTime();
      const cloudTime = new Date(cloud.updated_at).getTime();
      
      // If local has pending changes from offline, prefer local
      if (local.pendingSync) {
        conflicts.push({ local, cloud, resolution: 'local' });
        resolved.push({ ...local, cloudId: cloud.id });
      } else if (Math.abs(localTime - cloudTime) < 1000) {
        resolved.push(toLocalPreset(cloud));
      } else if (cloudTime > localTime) {
        resolved.push(toLocalPreset(cloud));
      } else {
        conflicts.push({ local, cloud, resolution: 'local' });
        resolved.push({ ...local, cloudId: cloud.id });
      }
    }
  }

  for (const cloud of cloudPresets) {
    if (!processedCloudIds.has(cloud.local_id)) {
      resolved.push(toLocalPreset(cloud));
    }
  }

  return { resolved, conflicts };
};

export const syncPresetsWithCloud = async (userId: string): Promise<{
  presets: FilterPreset[];
  syncedCount: number;
  conflictsResolved: number;
}> => {
  // First process any queued offline changes
  const queue = presetOfflineSyncManager.getQueue();
  if (queue.length > 0) {
    await presetOfflineSyncManager.syncAll(userId);
  }

  const localPresets = getLocalPresets();
  const cloudPresets = await fetchCloudPresets(userId);
  
  const { resolved, conflicts } = resolveConflicts(localPresets, cloudPresets);
  
  // Upload local-only presets to cloud
  const localOnly = resolved.filter(p => !p.cloudId);
  for (const preset of localOnly) {
    const cloudData = toCloudPreset(preset, userId);
    const { data } = await supabase.from('filter_presets')
      .upsert(cloudData, { onConflict: 'user_id,local_id' }).select().single();
    if (data) {
      preset.cloudId = data.id;
      preset.syncedAt = new Date().toISOString();
      preset.pendingSync = false;
    }
  }

  // Update cloud with locally-newer presets
  for (const { local, cloud } of conflicts) {
    const cloudData = toCloudPreset(local, userId);
    await supabase.from('filter_presets').update(cloudData).eq('id', cloud.id);
    const idx = resolved.findIndex(p => p.id === local.id);
    if (idx >= 0) {
      resolved[idx].syncedAt = new Date().toISOString();
      resolved[idx].pendingSync = false;
    }
  }

  // Mark all resolved presets as synced
  const finalPresets = resolved.map(p => ({ ...p, pendingSync: false }));
  saveLocalPresets(finalPresets);
  setSyncMeta({ lastSyncAt: new Date().toISOString() });

  return {
    presets: finalPresets,
    syncedCount: localOnly.length + conflicts.length,
    conflictsResolved: conflicts.length
  };
};

export const forceCloudSync = async (): Promise<FilterPreset[]> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return getLocalPresets();
  
  const result = await syncPresetsWithCloud(user.id);
  return result.presets;
};
