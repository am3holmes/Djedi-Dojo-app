import { supabase } from '@/lib/supabase';

export interface SnoozePattern {
  id: string;
  user_id: string;
  notification_chain_id: string;
  chain_started_at: string;
  chain_ended_at?: string;
  total_snooze_count: number;
  snooze_durations: number[];
  total_snooze_minutes: number;
  final_action: 'opened' | 'dismissed' | 'expired' | 'pending';
  ritual_id?: string;
  day_of_week: number;
  hour_of_day: number;
}

export interface LearnedPreferences {
  id: string;
  user_id: string;
  recommended_default_minutes: number;
  average_total_snooze_minutes: number;
  most_common_duration: number;
  avg_snoozes_per_notification: number;
  double_snooze_rate: number;
  patterns_analyzed: number;
  confidence_score: number;
  time_of_day_preferences: Record<string, number>;
  ritual_specific_preferences: Record<string, number>;
  last_analyzed_at?: string;
}

export interface SmartSuggestion {
  recommendedMinutes: number;
  reason: string;
  confidence: 'low' | 'medium' | 'high';
  alternatives: number[];
}

// Start tracking a new snooze chain
export async function startSnoozeChain(
  userId: string,
  notificationId: string,
  durationMinutes: number,
  ritualId?: string
): Promise<string | null> {
  const now = new Date();
  const chainId = crypto.randomUUID();
  
  const { error } = await supabase.from('snooze_pattern_analytics').insert({
    user_id: userId,
    notification_chain_id: chainId,
    chain_started_at: now.toISOString(),
    total_snooze_count: 1,
    snooze_durations: [durationMinutes],
    total_snooze_minutes: durationMinutes,
    final_action: 'pending',
    ritual_id: ritualId,
    day_of_week: now.getDay(),
    hour_of_day: now.getHours()
  });
  
  if (error) {
    console.error('Error starting snooze chain:', error);
    return null;
  }
  return chainId;
}

// Add to existing snooze chain
export async function addToSnoozeChain(
  chainId: string,
  durationMinutes: number
): Promise<boolean> {
  const { data: existing } = await supabase
    .from('snooze_pattern_analytics')
    .select('snooze_durations, total_snooze_count, total_snooze_minutes')
    .eq('notification_chain_id', chainId)
    .single();
  
  if (!existing) return false;
  
  const newDurations = [...(existing.snooze_durations || []), durationMinutes];
  
  const { error } = await supabase
    .from('snooze_pattern_analytics')
    .update({
      snooze_durations: newDurations,
      total_snooze_count: existing.total_snooze_count + 1,
      total_snooze_minutes: existing.total_snooze_minutes + durationMinutes,
      updated_at: new Date().toISOString()
    })
    .eq('notification_chain_id', chainId);
  
  return !error;
}

// Complete a snooze chain with final action
export async function completeSnoozeChain(
  chainId: string,
  finalAction: 'opened' | 'dismissed' | 'expired'
): Promise<boolean> {
  const { error } = await supabase
    .from('snooze_pattern_analytics')
    .update({
      chain_ended_at: new Date().toISOString(),
      final_action: finalAction,
      updated_at: new Date().toISOString()
    })
    .eq('notification_chain_id', chainId);
  
  return !error;
}

export async function getLearnedPreferences(userId: string): Promise<LearnedPreferences | null> {
  const { data, error } = await supabase
    .from('learned_snooze_preferences')
    .select('*')
    .eq('user_id', userId)
    .single();
  
  if (error && error.code !== 'PGRST116') return null;
  return data;
}
