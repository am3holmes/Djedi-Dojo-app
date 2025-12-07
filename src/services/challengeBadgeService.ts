import { supabase } from '@/lib/supabase';

export interface ChallengeBadge {
  id: string;
  name: string;
  description: string;
  icon_name: string;
  badge_type: 'challenge_complete' | 'challenge_streak' | 'challenge_winner' | 'challenge_host';
  tier: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  requirement_count: number;
}

export interface EarnedChallengeBadge {
  id: string;
  user_id: string;
  badge_id: string;
  challenge_id: string;
  earned_at: string;
  badge?: ChallengeBadge;
}

export const CHALLENGE_BADGES: ChallengeBadge[] = [
  { id: 'cb1', name: 'First Challenge', description: 'Complete your first group challenge', icon_name: 'Trophy', badge_type: 'challenge_complete', tier: 'bronze', requirement_count: 1 },
  { id: 'cb2', name: 'Challenge Veteran', description: 'Complete 5 group challenges', icon_name: 'Award', badge_type: 'challenge_complete', tier: 'silver', requirement_count: 5 },
  { id: 'cb3', name: 'Challenge Master', description: 'Complete 10 group challenges', icon_name: 'Crown', badge_type: 'challenge_complete', tier: 'gold', requirement_count: 10 },
  { id: 'cb4', name: 'Challenge Legend', description: 'Complete 25 group challenges', icon_name: 'Star', badge_type: 'challenge_complete', tier: 'platinum', requirement_count: 25 },
  { id: 'cb5', name: 'Week Warrior', description: 'Complete a 7-day streak challenge', icon_name: 'Flame', badge_type: 'challenge_streak', tier: 'bronze', requirement_count: 7 },
  { id: 'cb6', name: 'Transformation Seeker', description: 'Complete a 21-day challenge', icon_name: 'Sparkles', badge_type: 'challenge_streak', tier: 'gold', requirement_count: 21 },
  { id: 'cb7', name: 'Monthly Master', description: 'Complete a 30-day challenge', icon_name: 'Moon', badge_type: 'challenge_streak', tier: 'platinum', requirement_count: 30 },
  { id: 'cb8', name: 'Challenge Champion', description: 'Finish 1st place in a challenge', icon_name: 'Medal', badge_type: 'challenge_winner', tier: 'gold', requirement_count: 1 },
  { id: 'cb9', name: 'Community Leader', description: 'Host 3 group challenges', icon_name: 'Users', badge_type: 'challenge_host', tier: 'silver', requirement_count: 3 },
];

export const getChallengeBadges = async (userId: string): Promise<EarnedChallengeBadge[]> => {
  const { data } = await supabase.from('user_challenge_badges').select('*').eq('user_id', userId);
  return (data || []).map(d => ({ ...d, badge: CHALLENGE_BADGES.find(b => b.id === d.badge_id) }));
};

export const awardChallengeBadge = async (userId: string, badgeId: string, challengeId: string): Promise<EarnedChallengeBadge | null> => {
  const { data: existing } = await supabase.from('user_challenge_badges').select('*').eq('user_id', userId).eq('badge_id', badgeId).single();
  if (existing) return null;
  const { data } = await supabase.from('user_challenge_badges').insert({ user_id: userId, badge_id: badgeId, challenge_id: challengeId }).select().single();
  return data ? { ...data, badge: CHALLENGE_BADGES.find(b => b.id === badgeId) } : null;
};

export const checkAndAwardChallengeBadges = async (userId: string, challengeId: string, challengeDays: number, isWinner: boolean, isHost: boolean): Promise<EarnedChallengeBadge[]> => {
  const earned = await getChallengeBadges(userId);
  const earnedIds = new Set(earned.map(e => e.badge_id));
  const completedCount = earned.filter(e => e.badge?.badge_type === 'challenge_complete').length + 1;
  const hostedCount = earned.filter(e => e.badge?.badge_type === 'challenge_host').length + (isHost ? 1 : 0);
  const newBadges: EarnedChallengeBadge[] = [];

  for (const badge of CHALLENGE_BADGES) {
    if (earnedIds.has(badge.id)) continue;
    let qualifies = false;
    if (badge.badge_type === 'challenge_complete' && completedCount >= badge.requirement_count) qualifies = true;
    if (badge.badge_type === 'challenge_streak' && challengeDays >= badge.requirement_count) qualifies = true;
    if (badge.badge_type === 'challenge_winner' && isWinner) qualifies = true;
    if (badge.badge_type === 'challenge_host' && hostedCount >= badge.requirement_count) qualifies = true;
    if (qualifies) {
      const awarded = await awardChallengeBadge(userId, badge.id, challengeId);
      if (awarded) newBadges.push(awarded);
    }
  }
  return newBadges;
};
