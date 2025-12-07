import { supabase } from '@/lib/supabase';

export interface GoalReminderSettings {
  id: string;
  user_id: string;
  weekly_reminders_enabled: boolean;
  monthly_reminders_enabled: boolean;
  reminder_threshold: number;
}

export interface GoalReminderHistory {
  id: string;
  user_id: string;
  goal_id: string;
  reminder_type: 'mid_week' | 'mid_month';
  period_start: string;
  current_progress: number;
  target_count: number;
  rituals_needed: number;
  sent_at: string;
}

export async function getGoalReminderSettings(userId: string): Promise<GoalReminderSettings | null> {
  const { data } = await supabase.from('goal_reminder_settings').select('*').eq('user_id', userId).single();
  return data;
}

export async function saveGoalReminderSettings(
  userId: string,
  settings: Partial<GoalReminderSettings>
): Promise<GoalReminderSettings | null> {
  const { data } = await supabase.from('goal_reminder_settings').upsert({
    user_id: userId,
    ...settings,
    updated_at: new Date().toISOString()
  }, { onConflict: 'user_id' }).select().single();
  return data;
}

export async function checkIfReminderSent(
  userId: string,
  goalId: string,
  reminderType: 'mid_week' | 'mid_month',
  periodStart: string
): Promise<boolean> {
  const { data } = await supabase.from('goal_reminder_history')
    .select('id').eq('user_id', userId).eq('goal_id', goalId)
    .eq('reminder_type', reminderType).eq('period_start', periodStart).single();
  return !!data;
}

export async function recordReminderSent(
  userId: string, goalId: string, reminderType: 'mid_week' | 'mid_month',
  periodStart: string, currentProgress: number, targetCount: number, ritualsNeeded: number
): Promise<void> {
  await supabase.from('goal_reminder_history').insert({
    user_id: userId, goal_id: goalId, reminder_type: reminderType,
    period_start: periodStart, current_progress: currentProgress,
    target_count: targetCount, rituals_needed: ritualsNeeded
  });
}

export async function getRecentReminders(userId: string, limit = 5): Promise<GoalReminderHistory[]> {
  const { data } = await supabase.from('goal_reminder_history').select('*')
    .eq('user_id', userId).order('sent_at', { ascending: false }).limit(limit);
  return data || [];
}
