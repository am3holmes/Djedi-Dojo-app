import { supabase } from '@/lib/supabase';
import { ActivityType } from './activityFeedService';

export interface CloudFilterPreset {
  id: string;
  user_id: string;
  local_id: string;
  name: string;
  selected_types: ActivityType[];
  friends_only: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface FilterPreset {
  id: string;
  name: string;
  selectedTypes: ActivityType[];
  friendsOnly: boolean;
  createdAt: string;
  updatedAt?: string;
  syncedAt?: string;
  cloudId?: string;
  pendingSync?: boolean;
}

const STORAGE_KEY = 'activity_feed_presets';
const SYNC_META_KEY = 'activity_feed_presets_sync_meta';

export const generateLocalId = (): string => {
  return `preset_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export const getLocalPresets = (): FilterPreset[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch { return []; }
};

export const saveLocalPresets = (presets: FilterPreset[]): void => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
};

export const getSyncMeta = (): { lastSyncAt: string | null } => {
  try {
    const stored = localStorage.getItem(SYNC_META_KEY);
    return stored ? JSON.parse(stored) : { lastSyncAt: null };
  } catch { return { lastSyncAt: null }; }
};

export const setSyncMeta = (meta: { lastSyncAt: string }): void => {
  localStorage.setItem(SYNC_META_KEY, JSON.stringify(meta));
};

export const fetchCloudPresets = async (userId: string): Promise<CloudFilterPreset[]> => {
  const { data, error } = await supabase
    .from('filter_presets')
    .select('*')
    .eq('user_id', userId)
    .is('deleted_at', null);
  if (error) throw error;
  return data || [];
};

export const toLocalPreset = (cloud: CloudFilterPreset): FilterPreset => ({
  id: cloud.local_id,
  name: cloud.name,
  selectedTypes: cloud.selected_types,
  friendsOnly: cloud.friends_only,
  createdAt: cloud.created_at,
  updatedAt: cloud.updated_at,
  cloudId: cloud.id,
  syncedAt: new Date().toISOString(),
  pendingSync: false
});

export const toCloudPreset = (local: FilterPreset, userId: string): Partial<CloudFilterPreset> => ({
  user_id: userId,
  local_id: local.id,
  name: local.name,
  selected_types: local.selectedTypes,
  friends_only: local.friendsOnly,
  updated_at: local.updatedAt || new Date().toISOString()
});
