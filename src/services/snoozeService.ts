import { supabase } from '@/lib/supabase';
import { startSnoozeChain, addToSnoozeChain, completeSnoozeChain } from './smartSnoozeService';
import { analyzeSnoozePatterns, getSmartSnoozeSuggestion } from './smartSnoozeAnalyzer';

export interface SnoozeRecord {
  id: string;
  user_id: string;
  original_notification_id?: string;
  reminder_id?: string;
  original_scheduled_time: string;
  snoozed_until: string;
  snooze_duration_minutes: number;
  snooze_count: number;
  notification_title?: string;
  notification_body?: string;
  status: 'snoozed' | 'delivered' | 'cancelled';
  chain_id?: string;
  created_at: string;
  updated_at: string;
}

export interface SnoozePreferences {
  id: string;
  user_id: string;
  default_snooze_minutes: number;
  max_snoozes_per_notification: number;
  snooze_options: number[];
  use_smart_suggestions: boolean;
  created_at: string;
  updated_at: string;
}

export const SNOOZE_OPTIONS = [5, 10, 15] as const;
export type SnoozeDuration = typeof SNOOZE_OPTIONS[number];

// Re-export smart snooze functions
export { analyzeSnoozePatterns, getSmartSnoozeSuggestion };


export async function getSnoozePreferences(userId: string): Promise<SnoozePreferences | null> {
  const { data, error } = await supabase
    .from('user_snooze_preferences')
    .select('*')
    .eq('user_id', userId)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching snooze preferences:', error);
    return null;
  }
  return data;
}

export async function saveSnoozePreferences(
  userId: string,
  preferences: Partial<Omit<SnoozePreferences, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
): Promise<boolean> {
  const { error } = await supabase
    .from('user_snooze_preferences')
    .upsert({
      user_id: userId,
      ...preferences,
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' });
  
  if (error) {
    console.error('Error saving snooze preferences:', error);
    return false;
  }
  return true;
}

export async function snoozeNotification(
  userId: string,
  durationMinutes: number,
  notificationData: {
    originalNotificationId?: string;
    reminderId?: string;
    originalScheduledTime: string;
    title?: string;
    body?: string;
    existingSnoozeId?: string;
    chainId?: string;
    ritualId?: string;
  }
): Promise<SnoozeRecord | null> {
  const snoozedUntil = new Date(Date.now() + durationMinutes * 60 * 1000).toISOString();
  let chainId = notificationData.chainId;
  
  // Check if this is a re-snooze
  if (notificationData.existingSnoozeId) {
    const { data: existing } = await supabase
      .from('notification_snooze_history')
      .select('snooze_count, chain_id')
      .eq('id', notificationData.existingSnoozeId)
      .single();
    
    const newCount = (existing?.snooze_count || 0) + 1;
    chainId = existing?.chain_id;
    
    // Track pattern for smart learning
    if (chainId) {
      await addToSnoozeChain(chainId, durationMinutes);
    }
    
    const { data, error } = await supabase
      .from('notification_snooze_history')
      .update({
        snoozed_until: snoozedUntil,
        snooze_duration_minutes: durationMinutes,
        snooze_count: newCount,
        status: 'snoozed',
        updated_at: new Date().toISOString()
      })
      .eq('id', notificationData.existingSnoozeId)
      .select()
      .single();
    
    if (error) {
      console.error('Error updating snooze:', error);
      return null;
    }
    return data;
  }
  
  // Start new snooze chain for pattern tracking
  chainId = await startSnoozeChain(userId, notificationData.originalNotificationId || '', durationMinutes, notificationData.ritualId);
  
  // Create new snooze record
  const { data, error } = await supabase
    .from('notification_snooze_history')
    .insert({
      user_id: userId,
      original_notification_id: notificationData.originalNotificationId,
      reminder_id: notificationData.reminderId,
      original_scheduled_time: notificationData.originalScheduledTime,
      snoozed_until: snoozedUntil,
      snooze_duration_minutes: durationMinutes,
      notification_title: notificationData.title,
      notification_body: notificationData.body,
      chain_id: chainId
    })
    .select()
    .single();
  
  if (error) {
    console.error('Error creating snooze:', error);
    return null;
  }
  return data;
}


export async function getSnoozeHistory(
  userId: string,
  options?: { status?: string; limit?: number }
): Promise<SnoozeRecord[]> {
  let query = supabase
    .from('notification_snooze_history')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  
  if (options?.status) {
    query = query.eq('status', options.status);
  }
  if (options?.limit) {
    query = query.limit(options.limit);
  }
  
  const { data, error } = await query;
  if (error) {
    console.error('Error fetching snooze history:', error);
    return [];
  }
  return data || [];
}

export async function getPendingSnoozedNotifications(userId: string): Promise<SnoozeRecord[]> {
  const { data, error } = await supabase
    .from('notification_snooze_history')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'snoozed')
    .lte('snoozed_until', new Date().toISOString())
    .order('snoozed_until', { ascending: true });
  
  if (error) {
    console.error('Error fetching pending snoozed notifications:', error);
    return [];
  }
  return data || [];
}

export async function markSnoozeDelivered(snoozeId: string): Promise<boolean> {
  const { error } = await supabase
    .from('notification_snooze_history')
    .update({ status: 'delivered', updated_at: new Date().toISOString() })
    .eq('id', snoozeId);
  
  if (error) {
    console.error('Error marking snooze delivered:', error);
    return false;
  }
  return true;
}

export async function cancelSnooze(snoozeId: string): Promise<boolean> {
  const { error } = await supabase
    .from('notification_snooze_history')
    .update({ status: 'cancelled', updated_at: new Date().toISOString() })
    .eq('id', snoozeId);
  
  if (error) {
    console.error('Error cancelling snooze:', error);
    return false;
  }
  return true;
}

export async function clearSnoozeHistory(userId: string): Promise<boolean> {
  const { error } = await supabase
    .from('notification_snooze_history')
    .delete()
    .eq('user_id', userId)
    .neq('status', 'snoozed');
  
  if (error) {
    console.error('Error clearing snooze history:', error);
    return false;
  }
  return true;
}

export function formatSnoozeTime(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

// Mark snooze chain as completed when user opens or dismisses
export async function markSnoozeChainCompleted(
  snoozeId: string,
  action: 'opened' | 'dismissed'
): Promise<boolean> {
  const { data: snooze } = await supabase
    .from('notification_snooze_history')
    .select('chain_id, user_id')
    .eq('id', snoozeId)
    .single();
  
  if (snooze?.chain_id) {
    await completeSnoozeChain(snooze.chain_id, action);
    // Trigger pattern analysis after completing a chain
    if (snooze.user_id) {
      analyzeSnoozePatterns(snooze.user_id).catch(console.error);
    }
  }
  return true;
}

// Get smart snooze recommendation for a user
export async function getSmartSnoozeRecommendation(
  userId: string,
  context?: { ritualId?: string; currentSnoozeCount?: number }
): Promise<{ minutes: number; reason: string; confidence: string }> {
  const suggestion = await getSmartSnoozeSuggestion(userId, context);
  return {
    minutes: suggestion.recommendedMinutes,
    reason: suggestion.reason,
    confidence: suggestion.confidence
  };
}
