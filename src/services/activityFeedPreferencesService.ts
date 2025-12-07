import { supabase } from '@/lib/supabase';
import { ActivityType } from './activityFeedService';

export interface ActivityFeedPreferences {
  id?: string;
  user_id: string;
  selected_types: ActivityType[];
  friends_only: boolean;
  created_at?: string;
  updated_at?: string;
}

export const getActivityFeedPreferences = async (userId: string): Promise<ActivityFeedPreferences | null> => {
  const { data, error } = await supabase
    .from('activity_feed_preferences')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching preferences:', error);
    return null;
  }

  return data;
};

export const saveActivityFeedPreferences = async (
  userId: string,
  selectedTypes: ActivityType[],
  friendsOnly: boolean
): Promise<{ success: boolean; error?: string }> => {
  const { data: existing } = await supabase
    .from('activity_feed_preferences')
    .select('id')
    .eq('user_id', userId)
    .single();

  if (existing) {
    const { error } = await supabase
      .from('activity_feed_preferences')
      .update({
        selected_types: selectedTypes,
        friends_only: friendsOnly,
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId);

    if (error) {
      console.error('Error updating preferences:', error);
      return { success: false, error: error.message };
    }
  } else {
    const { error } = await supabase
      .from('activity_feed_preferences')
      .insert({
        user_id: userId,
        selected_types: selectedTypes,
        friends_only: friendsOnly
      });

    if (error) {
      console.error('Error inserting preferences:', error);
      return { success: false, error: error.message };
    }
  }

  return { success: true };
};

export const deleteActivityFeedPreferences = async (userId: string): Promise<boolean> => {
  const { error } = await supabase
    .from('activity_feed_preferences')
    .delete()
    .eq('user_id', userId);

  return !error;
};
