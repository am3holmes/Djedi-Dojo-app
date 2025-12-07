import { supabase } from '@/lib/supabase';

export interface DailyActiveUsers {
  date: string;
  count: number;
}

export interface RitualPopularity {
  ritual_id: string;
  ritual_name: string;
  count: number;
  total_minutes: number;
}

export interface StreakStats {
  avgStreak: number;
  maxStreak: number;
  usersWithStreak: number;
  streakDistribution: { range: string; count: number }[];
}

export interface OverviewStats {
  totalUsers: number;
  totalRituals: number;
  totalMinutes: number;
  avgSessionMinutes: number;
  activeToday: number;
  activeThisWeek: number;
}

export async function fetchDailyActiveUsers(days: number = 30): Promise<DailyActiveUsers[]> {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  const { data } = await supabase
    .from('check_ins')
    .select('created_at')
    .gte('created_at', startDate.toISOString());

  const countByDate: Record<string, Set<string>> = {};
  const { data: ritualData } = await supabase
    .from('ritual_completions')
    .select('user_id, completed_at')
    .gte('completed_at', startDate.toISOString());

  [...(data || []), ...(ritualData || [])].forEach((item: any) => {
    const date = (item.created_at || item.completed_at).split('T')[0];
    if (!countByDate[date]) countByDate[date] = new Set();
    countByDate[date].add(item.user_id);
  });

  const result: DailyActiveUsers[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    result.push({ date: dateStr, count: countByDate[dateStr]?.size || 0 });
  }
  return result;
}

export async function fetchRitualPopularity(): Promise<RitualPopularity[]> {
  const { data } = await supabase
    .from('ritual_completions')
    .select('ritual_id, ritual_name, duration_seconds');

  const byRitual: Record<string, { name: string; count: number; seconds: number }> = {};
  (data || []).forEach((r: any) => {
    if (!byRitual[r.ritual_id]) byRitual[r.ritual_id] = { name: r.ritual_name, count: 0, seconds: 0 };
    byRitual[r.ritual_id].count++;
    byRitual[r.ritual_id].seconds += r.duration_seconds || 0;
  });

  return Object.entries(byRitual)
    .map(([id, d]) => ({ ritual_id: id, ritual_name: d.name, count: d.count, total_minutes: Math.round(d.seconds / 60) }))
    .sort((a, b) => b.count - a.count);
}
