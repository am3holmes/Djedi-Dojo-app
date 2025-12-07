import { supabase } from '@/lib/supabase';

export interface CommunityProfile {
  id: string;
  user_id: string;
  display_name: string;
  avatar_url?: string;
  bio?: string;
  is_public: boolean;
  show_badges: boolean;
  show_stats: boolean;
  total_rituals: number;
  current_weekly_streak: number;
  current_monthly_streak: number;
  best_weekly_streak: number;
  best_monthly_streak: number;
}

export interface LeaderboardEntry {
  user_id: string;
  display_name: string;
  avatar_url?: string;
  rituals_completed: number;
  streak_days: number;
  rank: number;
}

export const getOrCreateProfile = async (userId: string, displayName?: string): Promise<CommunityProfile | null> => {
  const { data: existing } = await supabase
    .from('community_profiles')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (existing) return existing;

  const { data, error } = await supabase
    .from('community_profiles')
    .insert({ user_id: userId, display_name: displayName || `Practitioner ${userId.slice(0, 6)}` })
    .select()
    .single();

  return error ? null : data;
};

export const updateProfile = async (userId: string, updates: Partial<CommunityProfile>) => {
  const { data, error } = await supabase
    .from('community_profiles')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('user_id', userId)
    .select()
    .single();
  return { data, error };
};

export const getPublicProfile = async (userId: string): Promise<CommunityProfile | null> => {
  const { data } = await supabase
    .from('community_profiles')
    .select('*')
    .eq('user_id', userId)
    .eq('is_public', true)
    .single();
  return data;
};

export const updateProfileStats = async (userId: string, stats: {
  total_rituals?: number;
  current_weekly_streak?: number;
  current_monthly_streak?: number;
  best_weekly_streak?: number;
  best_monthly_streak?: number;
}) => {
  return supabase
    .from('community_profiles')
    .update({ ...stats, updated_at: new Date().toISOString() })
    .eq('user_id', userId);
};
