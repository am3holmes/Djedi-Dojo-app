import { supabase } from '@/lib/supabase';

export interface GlobalLeaderboardEntry {
  user_id: string;
  display_name: string;
  avatar_url?: string;
  challenges_won: number;
  challenges_participated: number;
  participation_rate: number;
  average_ranking: number;
  total_completed: number;
  best_streak: number;
  rank: number;
  isFriend?: boolean;
}

export interface LeaderboardFilters {
  period: 'weekly' | 'monthly' | 'alltime';
  challengeType?: 'streak' | 'total' | 'daily' | 'all';
  friendsOnly?: boolean;
}

export interface UserLeaderboardStats {
  globalRank: number;
  friendsRank: number;
  totalWins: number;
  participationRate: number;
  averageRanking: number;
  totalChallenges: number;
}

const getDateRange = (period: 'weekly' | 'monthly' | 'alltime') => {
  const now = new Date();
  if (period === 'weekly') {
    const start = new Date(now);
    start.setDate(now.getDate() - now.getDay());
    start.setHours(0, 0, 0, 0);
    return start.toISOString();
  }
  if (period === 'monthly') {
    return new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  }
  return null;
};

export const getGlobalChallengeLeaderboard = async (
  filters: LeaderboardFilters,
  userId?: string,
  friendIds?: string[],
  limit = 50
): Promise<GlobalLeaderboardEntry[]> => {
  const dateFrom = getDateRange(filters.period);
  
  let query = supabase
    .from('challenge_participants')
    .select('user_id, challenge_id, total_completed, current_streak, completed_challenge, completed_at, group_challenges!inner(challenge_type, status, end_date)');

  if (dateFrom) {
    query = query.gte('completed_at', dateFrom);
  }
  
  if (filters.challengeType && filters.challengeType !== 'all') {
    query = query.eq('group_challenges.challenge_type', filters.challengeType);
  }

  const { data: participants } = await query;
  if (!participants?.length) return [];

  const stats = new Map<string, { wins: number; participated: number; totalRank: number; rankCount: number; totalCompleted: number; bestStreak: number }>();
  
  const challengeParticipants = new Map<string, typeof participants>();
  participants.forEach(p => {
    const arr = challengeParticipants.get(p.challenge_id) || [];
    arr.push(p);
    challengeParticipants.set(p.challenge_id, arr);
  });

  challengeParticipants.forEach((cps, challengeId) => {
    const sorted = [...cps].sort((a, b) => b.total_completed - a.total_completed);
    sorted.forEach((p, idx) => {
      const s = stats.get(p.user_id) || { wins: 0, participated: 0, totalRank: 0, rankCount: 0, totalCompleted: 0, bestStreak: 0 };
      s.participated++;
      s.totalRank += idx + 1;
      s.rankCount++;
      s.totalCompleted += p.total_completed;
      s.bestStreak = Math.max(s.bestStreak, p.current_streak);
      if (idx === 0 && p.completed_challenge) s.wins++;
      stats.set(p.user_id, s);
    });
  });

  let userIds = Array.from(stats.keys());
  if (filters.friendsOnly && friendIds?.length) {
    userIds = userIds.filter(id => friendIds.includes(id) || id === userId);
  }

  const { data: profiles } = await supabase.from('community_profiles').select('*').in('user_id', userIds);
  const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));

  const entries: GlobalLeaderboardEntry[] = userIds.map(uid => {
    const s = stats.get(uid)!;
    const profile = profileMap.get(uid);
    return {
      user_id: uid,
      display_name: profile?.display_name || 'Anonymous',
      avatar_url: profile?.avatar_url,
      challenges_won: s.wins,
      challenges_participated: s.participated,
      participation_rate: 100,
      average_ranking: s.rankCount > 0 ? s.totalRank / s.rankCount : 0,
      total_completed: s.totalCompleted,
      best_streak: s.bestStreak,
      rank: 0,
      isFriend: friendIds?.includes(uid)
    };
  });

  entries.sort((a, b) => b.challenges_won - a.challenges_won || a.average_ranking - b.average_ranking);
  entries.forEach((e, i) => e.rank = i + 1);

  return entries.slice(0, limit);
};

export const getUserLeaderboardStats = async (userId: string, friendIds: string[]): Promise<UserLeaderboardStats> => {
  const allTime = await getGlobalChallengeLeaderboard({ period: 'alltime' }, userId, friendIds, 1000);
  const userEntry = allTime.find(e => e.user_id === userId);
  const friendsOnly = allTime.filter(e => friendIds.includes(e.user_id) || e.user_id === userId);
  friendsOnly.sort((a, b) => b.challenges_won - a.challenges_won);
  const friendsRank = friendsOnly.findIndex(e => e.user_id === userId) + 1;

  return {
    globalRank: userEntry?.rank || 0,
    friendsRank: friendsRank || 0,
    totalWins: userEntry?.challenges_won || 0,
    participationRate: userEntry?.participation_rate || 0,
    averageRanking: userEntry?.average_ranking || 0,
    totalChallenges: userEntry?.challenges_participated || 0
  };
};
