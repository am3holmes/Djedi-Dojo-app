import { supabase } from '@/lib/supabase';
import { StreakStats, OverviewStats } from './analyticsService';

export type { StreakStats };


export async function fetchStreakStats(): Promise<StreakStats> {
  const { data } = await supabase.from('profiles').select('current_streak, longest_streak');
  
  const users = data || [];
  const withStreak = users.filter((u: any) => u.current_streak > 0);
  const avgStreak = withStreak.length > 0 
    ? Math.round(withStreak.reduce((s: number, u: any) => s + u.current_streak, 0) / withStreak.length * 10) / 10 
    : 0;
  const maxStreak = Math.max(...users.map((u: any) => u.longest_streak || 0), 0);

  const distribution = [
    { range: '0 days', count: users.filter((u: any) => u.current_streak === 0).length },
    { range: '1-3 days', count: users.filter((u: any) => u.current_streak >= 1 && u.current_streak <= 3).length },
    { range: '4-7 days', count: users.filter((u: any) => u.current_streak >= 4 && u.current_streak <= 7).length },
    { range: '8-14 days', count: users.filter((u: any) => u.current_streak >= 8 && u.current_streak <= 14).length },
    { range: '15-30 days', count: users.filter((u: any) => u.current_streak >= 15 && u.current_streak <= 30).length },
    { range: '30+ days', count: users.filter((u: any) => u.current_streak > 30).length },
  ];

  return { avgStreak, maxStreak, usersWithStreak: withStreak.length, streakDistribution: distribution };
}

export interface ProgramStats {
  programId: string;
  title: string;
  enrolled: number;
  completed: number;
  completionRate: number;
}

export async function fetchProgramCompletionRates(): Promise<ProgramStats[]> {
  const { data: programs } = await supabase.from('programs').select('id, title');
  const { data: enrollments } = await supabase.from('user_program_enrollments').select('program_id, completed_at');

  return (programs || []).map((p: any) => {
    const programEnrollments = (enrollments || []).filter((e: any) => e.program_id === p.id);
    const completed = programEnrollments.filter((e: any) => e.completed_at).length;
    return {
      programId: p.id,
      title: p.title,
      enrolled: programEnrollments.length,
      completed,
      completionRate: programEnrollments.length > 0 ? Math.round((completed / programEnrollments.length) * 100) : 0,
    };
  }).sort((a, b) => b.enrolled - a.enrolled);
}

export async function fetchOverviewStats(): Promise<OverviewStats> {
  const today = new Date().toISOString().split('T')[0];
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [{ count: totalUsers }, { data: rituals }, { data: todayActivity }, { data: weekActivity }] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    supabase.from('ritual_completions').select('duration_seconds'),
    supabase.from('ritual_completions').select('user_id').gte('completed_at', today),
    supabase.from('ritual_completions').select('user_id').gte('completed_at', weekAgo),
  ]);

  const totalMinutes = Math.round((rituals || []).reduce((s, r: any) => s + (r.duration_seconds || 0), 0) / 60);
  const avgSession = rituals?.length ? Math.round(totalMinutes / rituals.length * 10) / 10 : 0;

  return {
    totalUsers: totalUsers || 0,
    totalRituals: rituals?.length || 0,
    totalMinutes,
    avgSessionMinutes: avgSession,
    activeToday: new Set((todayActivity || []).map((a: any) => a.user_id)).size,
    activeThisWeek: new Set((weekActivity || []).map((a: any) => a.user_id)).size,
  };
}
