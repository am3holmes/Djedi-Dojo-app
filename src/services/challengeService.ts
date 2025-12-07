import { supabase } from '@/lib/supabase';

export interface GroupChallenge {
  id: string;
  creator_id: string;
  title: string;
  description?: string;
  challenge_type: 'streak' | 'total' | 'daily';
  target_value: number;
  start_date: string;
  end_date: string;
  status: 'pending' | 'active' | 'completed' | 'cancelled';
  ritual_category?: string;
  max_participants: number;
  is_public: boolean;
  created_at: string;
  participant_count?: number;
  creator_name?: string;
}

export interface ChallengeParticipant {
  id: string;
  challenge_id: string;
  user_id: string;
  joined_at: string;
  status: string;
  current_streak: number;
  total_completed: number;
  completed_challenge: boolean;
  completed_at?: string;
  celebrated?: boolean;
  display_name?: string;
  avatar_url?: string;
}


export const createChallenge = async (challenge: Partial<GroupChallenge>) => {
  const { data, error } = await supabase
    .from('group_challenges')
    .insert(challenge)
    .select()
    .single();
  
  if (data && !error) {
    await joinChallenge(data.id, challenge.creator_id!);
  }
  return { data, error };
};

export const joinChallenge = async (challengeId: string, userId: string) => {
  return supabase
    .from('challenge_participants')
    .insert({ challenge_id: challengeId, user_id: userId })
    .select()
    .single();
};

export const leaveChallenge = async (challengeId: string, userId: string) => {
  return supabase
    .from('challenge_participants')
    .delete()
    .eq('challenge_id', challengeId)
    .eq('user_id', userId);
};

export const getChallenge = async (challengeId: string): Promise<GroupChallenge | null> => {
  const { data } = await supabase
    .from('group_challenges')
    .select('*')
    .eq('id', challengeId)
    .single();
  return data;
};

export const getUserChallenges = async (userId: string): Promise<GroupChallenge[]> => {
  const { data: participations } = await supabase
    .from('challenge_participants')
    .select('challenge_id')
    .eq('user_id', userId)
    .eq('status', 'active');

  if (!participations?.length) return [];

  const ids = participations.map(p => p.challenge_id);
  const { data } = await supabase
    .from('group_challenges')
    .select('*')
    .in('id', ids)
    .in('status', ['pending', 'active']);

  return data || [];
};

export const getPublicChallenges = async (): Promise<GroupChallenge[]> => {
  const { data } = await supabase
    .from('group_challenges')
    .select('*')
    .eq('is_public', true)
    .eq('status', 'active')
    .gte('end_date', new Date().toISOString().split('T')[0])
    .order('start_date', { ascending: true })
    .limit(10);
  return data || [];

};

export const getUserParticipation = async (challengeId: string, userId: string): Promise<ChallengeParticipant | null> => {
  const { data } = await supabase
    .from('challenge_participants')
    .select('*')
    .eq('challenge_id', challengeId)
    .eq('user_id', userId)
    .single();
  return data;
};
