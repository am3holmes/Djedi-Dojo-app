import { supabase } from '@/lib/supabase';
import { CommunityProfile } from './communityService';

export interface FriendConnection {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: 'pending' | 'accepted' | 'declined' | 'blocked';
  created_at: string;
  profile?: CommunityProfile;
}

export interface EncouragementMessage {
  id: string;
  sender_id: string;
  recipient_id: string;
  message: string;
  message_type: 'encouragement' | 'congratulation' | 'milestone' | 'streak';
  is_read: boolean;
  created_at: string;
  sender_profile?: CommunityProfile;
}

export const sendFriendRequest = async (requesterId: string, addresseeId: string) => {
  const { data, error } = await supabase
    .from('friend_connections')
    .insert({ requester_id: requesterId, addressee_id: addresseeId, status: 'pending' })
    .select()
    .single();
  return { data, error };
};

export const respondToFriendRequest = async (connectionId: string, accept: boolean) => {
  const { data, error } = await supabase
    .from('friend_connections')
    .update({ status: accept ? 'accepted' : 'declined', updated_at: new Date().toISOString() })
    .eq('id', connectionId)
    .select()
    .single();
  return { data, error };
};

export const getFriends = async (userId: string): Promise<FriendConnection[]> => {
  const { data: connections } = await supabase
    .from('friend_connections')
    .select('*')
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
    .eq('status', 'accepted');

  if (!connections || connections.length === 0) return [];

  const friendIds = connections.map(c => c.requester_id === userId ? c.addressee_id : c.requester_id);
  const { data: profiles } = await supabase.from('community_profiles').select('*').in('user_id', friendIds);
  const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));

  return connections.map(c => ({
    ...c,
    profile: profileMap.get(c.requester_id === userId ? c.addressee_id : c.requester_id)
  }));
};

export const getPendingRequests = async (userId: string): Promise<FriendConnection[]> => {
  const { data: connections } = await supabase
    .from('friend_connections')
    .select('*')
    .eq('addressee_id', userId)
    .eq('status', 'pending');

  if (!connections || connections.length === 0) return [];

  const requesterIds = connections.map(c => c.requester_id);
  const { data: profiles } = await supabase.from('community_profiles').select('*').in('user_id', requesterIds);
  const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));

  return connections.map(c => ({ ...c, profile: profileMap.get(c.requester_id) }));
};

export const removeFriend = async (connectionId: string) => {
  return supabase.from('friend_connections').delete().eq('id', connectionId);
};

export const searchUsers = async (query: string, currentUserId: string) => {
  const { data } = await supabase
    .from('community_profiles')
    .select('*')
    .eq('is_public', true)
    .neq('user_id', currentUserId)
    .ilike('display_name', `%${query}%`)
    .limit(10);
  return data || [];
};
