import { supabase } from '@/lib/supabase';
import { ActivityComment } from './activityFeedService';

export const likeActivity = async (activityId: string, userId: string) => {
  const { data, error } = await supabase
    .from('activity_likes')
    .insert({ activity_id: activityId, user_id: userId })
    .select()
    .single();
  return { data, error };
};

export const unlikeActivity = async (activityId: string, userId: string) => {
  return supabase
    .from('activity_likes')
    .delete()
    .eq('activity_id', activityId)
    .eq('user_id', userId);
};

export const toggleLike = async (activityId: string, userId: string, currentlyLiked: boolean) => {
  if (currentlyLiked) {
    return unlikeActivity(activityId, userId);
  } else {
    return likeActivity(activityId, userId);
  }
};

export const addComment = async (activityId: string, userId: string, content: string) => {
  const { data, error } = await supabase
    .from('activity_comments')
    .insert({ activity_id: activityId, user_id: userId, content })
    .select()
    .single();
  return { data, error };
};

export const getComments = async (activityId: string): Promise<ActivityComment[]> => {
  const { data: comments } = await supabase
    .from('activity_comments')
    .select('*')
    .eq('activity_id', activityId)
    .order('created_at', { ascending: true });

  if (!comments || comments.length === 0) return [];

  const userIds = [...new Set(comments.map(c => c.user_id))];
  const { data: profiles } = await supabase
    .from('community_profiles')
    .select('*')
    .in('user_id', userIds);

  const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));

  return comments.map(c => ({
    ...c,
    profile: profileMap.get(c.user_id)
  }));
};

export const deleteComment = async (commentId: string) => {
  return supabase.from('activity_comments').delete().eq('id', commentId);
};

export const subscribeToActivities = (
  userIds: string[],
  onNewActivity: (activity: any) => void
) => {
  const channel = supabase
    .channel('activity-feed')
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'community_activities',
        filter: `user_id=in.(${userIds.join(',')})`
      },
      (payload) => onNewActivity(payload.new)
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
};

export const getActivityTypeIcon = (type: string): string => {
  switch (type) {
    case 'ritual_completed': return '🧘';
    case 'challenge_won': return '🏆';
    case 'achievement_unlocked': return '🎖️';
    case 'challenge_joined': return '⚔️';
    case 'streak_milestone': return '🔥';
    default: return '✨';
  }
};

export const getActivityTypeColor = (type: string): string => {
  switch (type) {
    case 'ritual_completed': return 'from-purple-500 to-indigo-500';
    case 'challenge_won': return 'from-yellow-500 to-orange-500';
    case 'achievement_unlocked': return 'from-emerald-500 to-teal-500';
    case 'challenge_joined': return 'from-red-500 to-pink-500';
    case 'streak_milestone': return 'from-orange-500 to-red-500';
    default: return 'from-gray-500 to-gray-600';
  }
};
