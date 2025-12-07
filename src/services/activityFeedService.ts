import { supabase } from '@/lib/supabase';
import { CommunityProfile } from './communityService';

export interface Activity {
  id: string;
  user_id: string;
  activity_type: 'ritual_completed' | 'challenge_won' | 'achievement_unlocked' | 'challenge_joined' | 'streak_milestone';
  title: string;
  description?: string;
  metadata: Record<string, any>;
  created_at: string;
  profile?: CommunityProfile;
  likes_count: number;
  comments_count: number;
  user_liked: boolean;
}

export interface ActivityComment {
  id: string;
  activity_id: string;
  user_id: string;
  content: string;
  created_at: string;
  profile?: CommunityProfile;
}

export const createActivity = async (
  userId: string,
  type: Activity['activity_type'],
  title: string,
  description?: string,
  metadata: Record<string, any> = {}
) => {
  const { data, error } = await supabase
    .from('community_activities')
    .insert({ user_id: userId, activity_type: type, title, description, metadata })
    .select()
    .single();
  return { data, error };
};

export type ActivityType = Activity['activity_type'];

export interface ActivityFilters {
  types?: ActivityType[];
  friendsOnly?: boolean;
}

export const getFriendActivities = async (
  userId: string, 
  friendIds: string[], 
  limit = 50,
  filters?: ActivityFilters
): Promise<Activity[]> => {
  const friendsOnly = filters?.friendsOnly !== false;
  const allUserIds = friendsOnly ? [userId, ...friendIds] : null;
  
  let query = supabase
    .from('community_activities')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (allUserIds) {
    query = query.in('user_id', allUserIds);
  }

  if (filters?.types && filters.types.length > 0) {
    query = query.in('activity_type', filters.types);
  }

  const { data: activities } = await query;

  if (!activities || activities.length === 0) return [];

  const activityIds = activities.map(a => a.id);
  const userIds = [...new Set(activities.map(a => a.user_id))];

  const [profilesRes, likesRes, commentsRes, userLikesRes] = await Promise.all([
    supabase.from('community_profiles').select('*').in('user_id', userIds),
    supabase.from('activity_likes').select('activity_id').in('activity_id', activityIds),
    supabase.from('activity_comments').select('activity_id').in('activity_id', activityIds),
    supabase.from('activity_likes').select('activity_id').in('activity_id', activityIds).eq('user_id', userId)
  ]);

  const profileMap = new Map((profilesRes.data || []).map(p => [p.user_id, p]));
  const likeCounts = (likesRes.data || []).reduce((acc, l) => { acc[l.activity_id] = (acc[l.activity_id] || 0) + 1; return acc; }, {} as Record<string, number>);
  const commentCounts = (commentsRes.data || []).reduce((acc, c) => { acc[c.activity_id] = (acc[c.activity_id] || 0) + 1; return acc; }, {} as Record<string, number>);
  const userLikedSet = new Set((userLikesRes.data || []).map(l => l.activity_id));

  return activities.map(a => ({
    ...a,
    profile: profileMap.get(a.user_id),
    likes_count: likeCounts[a.id] || 0,
    comments_count: commentCounts[a.id] || 0,
    user_liked: userLikedSet.has(a.id)
  }));
};


export const deleteActivity = async (activityId: string) => {
  return supabase.from('community_activities').delete().eq('id', activityId);
};
