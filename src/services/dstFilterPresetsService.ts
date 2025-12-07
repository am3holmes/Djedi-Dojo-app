import { supabase } from '@/lib/supabase';

export interface DSTFilterPreset {
  id: string;
  user_id: string;
  name: string;
  schedule_id: string | null;
  schedule_name: string | null;
  timezone_groups: string[];
  adjustment_types: string[];
  date_range_type: 'custom' | 'last_30' | 'last_90' | 'last_180' | 'last_year';
  date_from: string | null;
  date_to: string | null;
  relative_days: number | null;
  format: 'csv' | 'pdf';
  is_default: boolean;
  is_public: boolean;
  shared_with: string[];
  share_token: string | null;
  owner_name: string;
  category_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface SavePresetParams {
  user_id: string;
  name: string;
  schedule_id?: string;
  schedule_name?: string;
  timezone_groups: string[];
  adjustment_types: string[];
  date_range_type?: string;
  date_from?: string;
  date_to?: string;
  relative_days?: number;
  format: 'csv' | 'pdf';
  is_default?: boolean;
  owner_name?: string;
  category_id?: string | null;
}


export interface SharePresetParams {
  is_public?: boolean;
  shared_with?: string[];
}

// Generate a unique share token
function generateShareToken(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 16; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

export async function saveFilterPreset(params: SavePresetParams): Promise<DSTFilterPreset | null> {
  if (params.is_default) {
    await supabase.from('dst_export_filter_presets').update({ is_default: false }).eq('user_id', params.user_id);
  }
  const { data, error } = await supabase.from('dst_export_filter_presets').insert({
    user_id: params.user_id,
    name: params.name,
    schedule_id: params.schedule_id || null,
    schedule_name: params.schedule_name || null,
    timezone_groups: params.timezone_groups,
    adjustment_types: params.adjustment_types,
    date_range_type: params.date_range_type || 'custom',
    date_from: params.date_from || null,
    date_to: params.date_to || null,
    relative_days: params.relative_days || null,
    format: params.format,
    is_default: params.is_default || false,
    is_public: false,
    shared_with: [],
    share_token: null,
    owner_name: params.owner_name || 'Anonymous'
  }).select().single();
  if (error) { console.error('Error saving preset:', error); return null; }
  return data;
}

export async function getFilterPresets(userId: string): Promise<DSTFilterPreset[]> {
  const { data, error } = await supabase.from('dst_export_filter_presets').select('*')
    .eq('user_id', userId).order('is_default', { ascending: false }).order('name');
  if (error) { console.error('Error fetching presets:', error); return []; }
  return data || [];
}

export async function getSharedPresets(userId: string): Promise<DSTFilterPreset[]> {
  // Get presets that are either public or shared with this user (but not owned by this user)
  const { data, error } = await supabase.from('dst_export_filter_presets').select('*')
    .neq('user_id', userId)
    .or(`is_public.eq.true,shared_with.cs.{${userId}}`)
    .order('name');
  if (error) { console.error('Error fetching shared presets:', error); return []; }
  return data || [];
}

export async function getPresetByShareToken(token: string): Promise<DSTFilterPreset | null> {
  const { data, error } = await supabase.from('dst_export_filter_presets').select('*')
    .eq('share_token', token).single();
  if (error) { console.error('Error fetching preset by token:', error); return null; }
  return data;
}

export async function deleteFilterPreset(id: string): Promise<boolean> {
  const { error } = await supabase.from('dst_export_filter_presets').delete().eq('id', id);
  return !error;
}

export async function updateFilterPreset(id: string, params: Partial<SavePresetParams>): Promise<boolean> {
  const { error } = await supabase.from('dst_export_filter_presets').update({ ...params, updated_at: new Date().toISOString() }).eq('id', id);
  return !error;
}

export async function setDefaultPreset(userId: string, presetId: string): Promise<boolean> {
  await supabase.from('dst_export_filter_presets').update({ is_default: false }).eq('user_id', userId);
  const { error } = await supabase.from('dst_export_filter_presets').update({ is_default: true }).eq('id', presetId);
  return !error;
}

// Share a preset with specific settings
export async function sharePreset(presetId: string, params: SharePresetParams): Promise<{ success: boolean; shareToken?: string }> {
  const updateData: any = {
    updated_at: new Date().toISOString()
  };
  
  if (params.is_public !== undefined) {
    updateData.is_public = params.is_public;
  }
  
  if (params.shared_with !== undefined) {
    updateData.shared_with = params.shared_with;
  }
  
  // Generate share token if making public or sharing with users and no token exists
  if (params.is_public || (params.shared_with && params.shared_with.length > 0)) {
    const { data: existing } = await supabase.from('dst_export_filter_presets').select('share_token').eq('id', presetId).single();
    if (!existing?.share_token) {
      updateData.share_token = generateShareToken();
    }
  }
  
  const { data, error } = await supabase.from('dst_export_filter_presets')
    .update(updateData)
    .eq('id', presetId)
    .select('share_token')
    .single();
  
  if (error) { console.error('Error sharing preset:', error); return { success: false }; }
  return { success: true, shareToken: data?.share_token };
}

// Remove sharing from a preset
export async function unsharePreset(presetId: string): Promise<boolean> {
  const { error } = await supabase.from('dst_export_filter_presets').update({
    is_public: false,
    shared_with: [],
    share_token: null,
    updated_at: new Date().toISOString()
  }).eq('id', presetId);
  return !error;
}

// Get the share token for a preset (generates one if it doesn't exist)
export async function getOrCreateShareToken(presetId: string): Promise<string | null> {
  const { data: existing } = await supabase.from('dst_export_filter_presets').select('share_token').eq('id', presetId).single();
  
  if (existing?.share_token) {
    return existing.share_token;
  }
  
  const newToken = generateShareToken();
  const { error } = await supabase.from('dst_export_filter_presets').update({
    share_token: newToken,
    updated_at: new Date().toISOString()
  }).eq('id', presetId);
  
  if (error) { console.error('Error creating share token:', error); return null; }
  return newToken;
}

// Copy a shared preset to user's own presets
export async function copySharedPreset(preset: DSTFilterPreset, userId: string, ownerName?: string): Promise<DSTFilterPreset | null> {
  const { data, error } = await supabase.from('dst_export_filter_presets').insert({
    user_id: userId,
    name: `${preset.name} (Copy)`,
    schedule_id: preset.schedule_id,
    schedule_name: preset.schedule_name,
    timezone_groups: preset.timezone_groups,
    adjustment_types: preset.adjustment_types,
    date_range_type: preset.date_range_type,
    date_from: preset.date_from,
    date_to: preset.date_to,
    relative_days: preset.relative_days,
    format: preset.format,
    is_default: false,
    is_public: false,
    shared_with: [],
    share_token: null,
    owner_name: ownerName || 'Anonymous'
  }).select().single();
  
  if (error) { console.error('Error copying preset:', error); return null; }
  return data;
}

// Get list of team members for sharing (mock implementation - in real app would query users table)
export async function getTeamMembers(): Promise<{ id: string; name: string; email: string }[]> {
  // This would typically query a users table
  // For demo purposes, returning mock data
  return [
    { id: 'user-1', name: 'Alice Johnson', email: 'alice@example.com' },
    { id: 'user-2', name: 'Bob Smith', email: 'bob@example.com' },
    { id: 'user-3', name: 'Carol Williams', email: 'carol@example.com' },
    { id: 'user-4', name: 'David Brown', email: 'david@example.com' },
    { id: 'user-5', name: 'Emma Davis', email: 'emma@example.com' },
  ];
}
