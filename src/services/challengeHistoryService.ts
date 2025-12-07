import { supabase } from '@/lib/supabase';
import { GroupChallenge, ChallengeParticipant } from './challengeService';
import { EarnedChallengeBadge, CHALLENGE_BADGES } from './challengeBadgeService';

export interface ChallengeHistoryItem {
  challenge: GroupChallenge;
  participation: ChallengeParticipant;
  participants: ChallengeParticipant[];
  userRank: number;
  badges: EarnedChallengeBadge[];
}

export interface HistoryFilters {
  challengeType?: 'streak' | 'total' | 'daily' | 'all';
  dateFrom?: string;
  dateTo?: string;
}

export const getCompletedChallenges = async (
  userId: string,
  filters?: HistoryFilters
): Promise<ChallengeHistoryItem[]> => {
  let query = supabase
    .from('challenge_participants')
    .select('*, group_challenges(*)')
    .eq('user_id', userId)
    .eq('completed_challenge', true)
    .order('completed_at', { ascending: false });

  const { data: participations } = await query;
  if (!participations?.length) return [];

  const challengeIds = participations.map(p => p.challenge_id);
  
  // Get all participants for ranking
  const { data: allParticipants } = await supabase
    .from('challenge_participants')
    .select('*')
    .in('challenge_id', challengeIds);

  // Get user's challenge badges
  const { data: userBadges } = await supabase
    .from('user_challenge_badges')
    .select('*')
    .eq('user_id', userId)
    .in('challenge_id', challengeIds);

  // Get profiles for participants
  const userIds = [...new Set((allParticipants || []).map(p => p.user_id))];
  const { data: profiles } = await supabase
    .from('community_profiles')
    .select('user_id, display_name, avatar_url')
    .in('user_id', userIds);

  const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));

  const results: ChallengeHistoryItem[] = [];

  for (const participation of participations) {
    const challenge = participation.group_challenges as GroupChallenge;
    if (!challenge) continue;

    // Apply filters
    if (filters?.challengeType && filters.challengeType !== 'all' && challenge.challenge_type !== filters.challengeType) continue;
    if (filters?.dateFrom && participation.completed_at < filters.dateFrom) continue;
    if (filters?.dateTo && participation.completed_at > filters.dateTo) continue;

    const challengeParticipants = (allParticipants || [])
      .filter(p => p.challenge_id === challenge.id)
      .sort((a, b) => b.total_completed - a.total_completed)
      .map(p => ({
        ...p,
        display_name: profileMap.get(p.user_id)?.display_name || 'Unknown',
        avatar_url: profileMap.get(p.user_id)?.avatar_url
      }));

    const userRank = challengeParticipants.findIndex(p => p.user_id === userId) + 1;
    const badges = (userBadges || [])
      .filter(b => b.challenge_id === challenge.id)
      .map(b => ({ ...b, badge: CHALLENGE_BADGES.find(cb => cb.id === b.badge_id) }));

    results.push({
      challenge,
      participation: { ...participation, display_name: profileMap.get(userId)?.display_name },
      participants: challengeParticipants,
      userRank,
      badges
    });
  }

  return results;
};
