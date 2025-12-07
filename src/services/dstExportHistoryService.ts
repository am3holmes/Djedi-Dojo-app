import { supabase } from '@/lib/supabase';

export interface DSTExportHistoryEntry {
  id: string;
  user_id: string;
  exported_at: string;
  format: 'csv' | 'pdf';
  record_count: number;
  schedule_id: string | null;
  schedule_name: string | null;
  timezone_groups: string[];
  adjustment_types: string[];
  date_from: string | null;
  date_to: string | null;
  filename: string | null;
  created_at: string;
}

export interface SaveExportHistoryParams {
  user_id: string;
  format: 'csv' | 'pdf';
  record_count: number;
  schedule_id?: string;
  schedule_name?: string;
  timezone_groups: string[];
  adjustment_types: string[];
  date_from: string;
  date_to: string;
  filename: string;
}

export async function saveExportHistory(params: SaveExportHistoryParams): Promise<DSTExportHistoryEntry | null> {
  const { data, error } = await supabase
    .from('dst_export_history')
    .insert({
      user_id: params.user_id,
      format: params.format,
      record_count: params.record_count,
      schedule_id: params.schedule_id || null,
      schedule_name: params.schedule_name || null,
      timezone_groups: params.timezone_groups,
      adjustment_types: params.adjustment_types,
      date_from: params.date_from,
      date_to: params.date_to,
      filename: params.filename
    })
    .select()
    .single();

  if (error) {
    console.error('Error saving export history:', error);
    return null;
  }
  return data;
}

export async function getExportHistory(userId: string, limit = 10): Promise<DSTExportHistoryEntry[]> {
  const { data, error } = await supabase
    .from('dst_export_history')
    .select('*')
    .eq('user_id', userId)
    .order('exported_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Error fetching export history:', error);
    return [];
  }
  return data || [];
}

export async function deleteExportHistoryEntry(id: string): Promise<boolean> {
  const { error } = await supabase
    .from('dst_export_history')
    .delete()
    .eq('id', id);
  return !error;
}
