import { supabase } from '@/lib/supabase';

export interface UserGoal {
  id: string;
  user_id: string;
  goal_type: 'weekly' | 'monthly';
  target_count: number;
  ritual_category?: string;
  is_active: boolean;
  created_at: string;
}

export interface GoalProgress {
  id: string;
  user_id: string;
  goal_id: string;
  period_start: string;
  period_end: string;
  completed_count: number;
  target_count: number;
  goal_achieved: boolean;
  streak_bonus: number;
}

export interface GoalAchievement {
  id: string;
  user_id: string;
  goal_id: string;
  achievement_type: string;
  achievement_date: string;
  streak_count: number;
  bonus_points: number;
  message: string;
}

export async function fetchUserGoals(userId: string): Promise<UserGoal[]> {
  const { data } = await supabase.from('user_goals').select('*').eq('user_id', userId).eq('is_active', true);
  return data || [];
}

export async function createGoal(userId: string, goalType: 'weekly' | 'monthly', targetCount: number): Promise<UserGoal | null> {
  const { data, error } = await supabase.from('user_goals').upsert({
    user_id: userId, goal_type: goalType, target_count: targetCount, is_active: true, updated_at: new Date().toISOString()
  }, { onConflict: 'user_id,goal_type' }).select().single();
  if (!error && data) await initializeGoalProgress(userId, data.id, goalType, targetCount);
  return data;
}

export async function updateGoal(goalId: string, targetCount: number): Promise<void> {
  await supabase.from('user_goals').update({ target_count: targetCount, updated_at: new Date().toISOString() }).eq('id', goalId);
}

export async function deleteGoal(goalId: string): Promise<void> {
  await supabase.from('user_goals').update({ is_active: false }).eq('id', goalId);
}

function getPeriodDates(goalType: 'weekly' | 'monthly'): { start: Date; end: Date } {
  const now = new Date();
  if (goalType === 'weekly') {
    const day = now.getDay();
    const start = new Date(now); start.setDate(now.getDate() - day); start.setHours(0, 0, 0, 0);
    const end = new Date(start); end.setDate(start.getDate() + 6); end.setHours(23, 59, 59, 999);
    return { start, end };
  } else {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    return { start, end };
  }
}

export async function initializeGoalProgress(userId: string, goalId: string, goalType: 'weekly' | 'monthly', targetCount: number): Promise<void> {
  const { start, end } = getPeriodDates(goalType);
  const { data: existing } = await supabase.from('goal_progress').select('id').eq('goal_id', goalId).eq('period_start', start.toISOString().split('T')[0]).single();
  if (!existing) {
    await supabase.from('goal_progress').insert({
      user_id: userId, goal_id: goalId, period_start: start.toISOString().split('T')[0],
      period_end: end.toISOString().split('T')[0], target_count: targetCount, completed_count: 0
    });
  }
}

export async function fetchCurrentProgress(userId: string): Promise<GoalProgress[]> {
  const weekDates = getPeriodDates('weekly');
  const monthDates = getPeriodDates('monthly');
  const { data } = await supabase.from('goal_progress').select('*').eq('user_id', userId)
    .or(`period_start.eq.${weekDates.start.toISOString().split('T')[0]},period_start.eq.${monthDates.start.toISOString().split('T')[0]}`);
  return data || [];
}
