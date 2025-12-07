import { supabase } from '@/lib/supabase';
import { ChallengeParticipant, GroupChallenge } from './challengeService';

export interface ChallengeInvite {
  id: string;
  challenge_id: string;
  inviter_id: string;
  invitee_id: string;
  status: 'pending' | 'accepted' | 'declined';
  created_at: string;
  challenge?: GroupChallenge;
  inviter_name?: string;
}

export interface DailyProgress {
  id: string;
  challenge_id: string;
  user_id: string;
  progress_date: string;
  rituals_completed: number;
  goal_met: boolean;
}

export const getParticipants = async (challengeId: string): Promise<ChallengeParticipant[]> => {
  const { data: participants } = await supabase
    .from('challenge_participants')
    .select('*')
    .eq('challenge_id', challengeId)
    .order('total_completed', { ascending: false });

  if (!participants?.length) return [];

  const userIds = participants.map(p => p.user_id);
  const { data: profiles } = await supabase
    .from('community_profiles')
    .select('user_id, display_name, avatar_url')
    .in('user_id', userIds);

  const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));
  return participants.map(p => ({
    ...p,
    display_name: profileMap.get(p.user_id)?.display_name || 'Unknown',
    avatar_url: profileMap.get(p.user_id)?.avatar_url
  }));
};

export const sendChallengeInvite = async (challengeId: string, inviterId: string, inviteeId: string) => {
  return supabase
    .from('challenge_invites')
    .insert({ challenge_id: challengeId, inviter_id: inviterId, invitee_id: inviteeId })
    .select()
    .single();
};

export const getPendingInvites = async (userId: string): Promise<ChallengeInvite[]> => {
  const { data: invites } = await supabase
    .from('challenge_invites')
    .select('*')
    .eq('invitee_id', userId)
    .eq('status', 'pending');

  if (!invites?.length) return [];

  const challengeIds = invites.map(i => i.challenge_id);
  const { data: challenges } = await supabase
    .from('group_challenges')
    .select('*')
    .in('id', challengeIds);

  const challengeMap = new Map((challenges || []).map(c => [c.id, c]));
  return invites.map(i => ({ ...i, challenge: challengeMap.get(i.challenge_id) }));
};

export const respondToInvite = async (inviteId: string, accept: boolean, challengeId: string, userId: string) => {
  const { error } = await supabase
    .from('challenge_invites')
    .update({ status: accept ? 'accepted' : 'declined', responded_at: new Date().toISOString() })
    .eq('id', inviteId);

  if (!error && accept) {
    await supabase.from('challenge_participants').insert({ challenge_id: challengeId, user_id: userId });
  }
  return { error };
};

export const recordDailyProgress = async (challengeId: string, userId: string, ritualsCompleted: number, goalMet: boolean) => {
  const today = new Date().toISOString().split('T')[0];
  return supabase
    .from('challenge_daily_progress')
    .upsert({ challenge_id: challengeId, user_id: userId, progress_date: today, rituals_completed: ritualsCompleted, goal_met: goalMet })
    .select()
    .single();
};

export const getDailyProgress = async (challengeId: string): Promise<DailyProgress[]> => {
  const { data } = await supabase
    .from('challenge_daily_progress')
    .select('*')
    .eq('challenge_id', challengeId)
    .order('progress_date', { ascending: true });
  return data || [];
};

export const markCelebrated = async (challengeId: string, userId: string) => {
  return supabase
    .from('challenge_participants')
    .update({ celebrated: true })
    .eq('challenge_id', challengeId)
    .eq('user_id', userId);
};

export const getCompletedUncelebrated = async (userId: string): Promise<{ challenge: GroupChallenge; participant: ChallengeParticipant }[]> => {
  const { data } = await supabase
    .from('challenge_participants')
    .select('*, group_challenges(*)')
    .eq('user_id', userId)
    .eq('completed_challenge', true)
    .eq('celebrated', false);

  if (!data?.length) return [];
  return data.map(d => ({ challenge: d.group_challenges, participant: d }));
};

export const updateChallengeProgress = async (userId: string) => {
  const today = new Date().toISOString().split('T')[0];
  
  const { data: participations } = await supabase
    .from('challenge_participants')
    .select('*, group_challenges(*)')
    .eq('user_id', userId)
    .eq('status', 'active');

  if (!participations?.length) return { newlyCompleted: [] };
  const newlyCompleted: string[] = [];

  for (const participation of participations) {
    const challenge = participation.group_challenges;
    if (!challenge || challenge.status !== 'active') continue;
    if (today < challenge.start_date || today > challenge.end_date) continue;

    const { data: todayProgress } = await supabase
      .from('challenge_daily_progress')
      .select('*')
      .eq('challenge_id', challenge.id)
      .eq('user_id', userId)
      .eq('progress_date', today)
      .single();

    const newCount = (todayProgress?.rituals_completed || 0) + 1;
    
    await supabase.from('challenge_daily_progress').upsert({
      challenge_id: challenge.id, user_id: userId, progress_date: today,
      rituals_completed: newCount, goal_met: true
    });

    const newTotal = participation.total_completed + 1;
    const { data: allProgress } = await supabase
      .from('challenge_daily_progress')
      .select('progress_date')
      .eq('challenge_id', challenge.id)
      .eq('user_id', userId)
      .eq('goal_met', true)
      .order('progress_date', { ascending: false });

    let streak = 0;
    if (allProgress?.length) {
      const dates = allProgress.map(p => p.progress_date).sort().reverse();
      for (let i = 0; i < dates.length; i++) {
        const expected = new Date();
        expected.setDate(expected.getDate() - i);
        if (dates[i] === expected.toISOString().split('T')[0]) streak++;
        else break;
      }
    }

    const wasCompleted = participation.completed_challenge;
    const completed = challenge.challenge_type === 'streak' 
      ? streak >= challenge.target_value 
      : newTotal >= challenge.target_value;

    await supabase.from('challenge_participants').update({
      total_completed: newTotal, current_streak: streak,
      completed_challenge: completed,
      completed_at: completed && !wasCompleted ? new Date().toISOString() : participation.completed_at
    }).eq('id', participation.id);

    if (completed && !wasCompleted) {
      newlyCompleted.push(challenge.id);
    }
  }

  return { newlyCompleted };
};
