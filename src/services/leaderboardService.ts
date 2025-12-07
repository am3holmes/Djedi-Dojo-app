import { supabase } from '@/lib/supabase';
import { LeaderboardEntry } from './communityService';

export const getWeeklyLeaderboard = async (limit = 20): Promise<LeaderboardEntry[]> => {
  const weekStart = getWeekStart();
  
  const { data: entries } = await supabase
    .from('weekly_leaderboard')
    .select('*')
    .eq('week_start', weekStart)
    .order('rituals_completed', { ascending: false })
    .limit(limit);

  if (!entries || entries.length === 0) return [];

  const userIds = entries.map(e => e.user_id);
  const { data: profiles } = await supabase.from('community_profiles').select('*').in('user_id', userIds).eq('is_public', true);
  const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));

  return entries
    .filter(e => profileMap.has(e.user_id))
    .map((e, idx) => ({
      user_id: e.user_id,
      display_name: profileMap.get(e.user_id)?.display_name || 'Anonymous',
      avatar_url: profileMap.get(e.user_id)?.avatar_url,
      rituals_completed: e.rituals_completed,
      streak_days: e.streak_days || 0,
      rank: idx + 1
    }));
};

export const getMonthlyLeaderboard = async (limit = 20): Promise<LeaderboardEntry[]> => {
  const monthStart = getMonthStart();
  
  const { data: entries } = await supabase
    .from('monthly_leaderboard')
    .select('*')
    .eq('month_start', monthStart)
    .order('rituals_completed', { ascending: false })
    .limit(limit);

  if (!entries || entries.length === 0) return [];

  const userIds = entries.map(e => e.user_id);
  const { data: profiles } = await supabase.from('community_profiles').select('*').in('user_id', userIds).eq('is_public', true);
  const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));

  return entries
    .filter(e => profileMap.has(e.user_id))
    .map((e, idx) => ({
      user_id: e.user_id,
      display_name: profileMap.get(e.user_id)?.display_name || 'Anonymous',
      avatar_url: profileMap.get(e.user_id)?.avatar_url,
      rituals_completed: e.rituals_completed,
      streak_days: e.streak_days || 0,
      rank: idx + 1
    }));
};

export const getAllTimeLeaderboard = async (limit = 20): Promise<LeaderboardEntry[]> => {
  const { data } = await supabase
    .from('community_profiles')
    .select('*')
    .eq('is_public', true)
    .order('total_rituals', { ascending: false })
    .limit(limit);

  return (data || []).map((p, idx) => ({
    user_id: p.user_id,
    display_name: p.display_name,
    avatar_url: p.avatar_url,
    rituals_completed: p.total_rituals,
    streak_days: p.best_weekly_streak,
    rank: idx + 1
  }));
};

export const updateUserLeaderboard = async (userId: string, totalRituals: number) => {
  const weekStart = getWeekStart();
  const monthStart = getMonthStart();

  // Get current week's ritual count
  const startOfWeek = new Date(weekStart);
  const { count: weeklyCount } = await supabase
    .from('ritual_completions')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', startOfWeek.toISOString());

  // Get current month's ritual count
  const startOfMonth = new Date(monthStart);
  const { count: monthlyCount } = await supabase
    .from('ritual_completions')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', startOfMonth.toISOString());

  await supabase.from('weekly_leaderboard').upsert({
    user_id: userId,
    week_start: weekStart,
    rituals_completed: weeklyCount || 0,
    updated_at: new Date().toISOString()
  }, { onConflict: 'user_id,week_start' });

  await supabase.from('monthly_leaderboard').upsert({
    user_id: userId,
    month_start: monthStart,
    rituals_completed: monthlyCount || 0,
    updated_at: new Date().toISOString()
  }, { onConflict: 'user_id,month_start' });
};

const getWeekStart = () => {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(now.setDate(diff)).toISOString().split('T')[0];
};

const getMonthStart = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
};
