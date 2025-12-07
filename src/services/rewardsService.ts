import { supabase } from '@/lib/supabase';

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon_name: string;
  badge_type: 'weekly_streak' | 'monthly_streak' | 'total_rituals' | 'special';
  requirement_count: number;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  color_primary: string;
  color_secondary: string;
}

export interface EarnedBadge {
  id: string;
  user_id: string;
  badge_id: string;
  earned_at: string;
  streak_count: number;
  badge?: Badge;
}

export interface UnlockableRitual {
  id: string;
  ritual_id: string;
  ritual_name: string;
  ritual_description: string;
  unlock_type: string;
  unlock_requirement: string;
}

export async function fetchAllBadges(): Promise<Badge[]> {
  const { data } = await supabase.from('badges').select('*').eq('is_active', true).order('requirement_count');
  return data || [];
}

export async function getUserBadges(userId: string): Promise<EarnedBadge[]> {
  const { data } = await supabase.from('user_earned_badges').select('*, badge:badges(*)').eq('user_id', userId).order('earned_at', { ascending: false });
  return data || [];
}

export async function fetchUserBadges(userId: string): Promise<EarnedBadge[]> {
  return getUserBadges(userId);
}

export async function awardBadge(userId: string, badgeId: string, streakCount: number): Promise<EarnedBadge | null> {
  const { data } = await supabase.from('user_earned_badges').upsert({ user_id: userId, badge_id: badgeId, streak_count: streakCount }, { onConflict: 'user_id,badge_id' }).select('*, badge:badges(*)').single();
  return data;
}

export async function checkAndAwardBadges(userId: string, weeklyStreak: number, monthlyStreak: number, totalRituals: number): Promise<EarnedBadge[]> {
  const badges = await fetchAllBadges();
  const earned = await fetchUserBadges(userId);
  const earnedIds = new Set(earned.map(e => e.badge_id));
  const newBadges: EarnedBadge[] = [];

  for (const badge of badges) {
    if (earnedIds.has(badge.id)) continue;
    let qualifies = false;
    let streak = 0;
    if (badge.badge_type === 'weekly_streak' && weeklyStreak >= badge.requirement_count) { qualifies = true; streak = weeklyStreak; }
    if (badge.badge_type === 'monthly_streak' && monthlyStreak >= badge.requirement_count) { qualifies = true; streak = monthlyStreak; }
    if (badge.badge_type === 'total_rituals' && totalRituals >= badge.requirement_count) { qualifies = true; streak = totalRituals; }
    if (qualifies) {
      const awarded = await awardBadge(userId, badge.id, streak);
      if (awarded) newBadges.push(awarded);
    }
  }
  return newBadges;
}
