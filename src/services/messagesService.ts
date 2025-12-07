import { supabase } from '@/lib/supabase';
import { EncouragementMessage } from './friendsService';

export const ENCOURAGEMENT_TEMPLATES = [
  { type: 'encouragement', message: "Keep going! You're doing amazing!" },
  { type: 'encouragement', message: "Your dedication is inspiring!" },
  { type: 'encouragement', message: "Every ritual counts. Stay strong!" },
  { type: 'encouragement', message: "You've got this! One day at a time." },
  { type: 'congratulation', message: "Congratulations on your achievement!" },
  { type: 'congratulation', message: "Amazing work! So proud of you!" },
  { type: 'milestone', message: "What a milestone! Keep it up!" },
  { type: 'streak', message: "Your streak is incredible! Don't stop now!" },
];

export const sendEncouragement = async (
  senderId: string,
  recipientId: string,
  message: string,
  messageType: 'encouragement' | 'congratulation' | 'milestone' | 'streak' = 'encouragement'
) => {
  const { data, error } = await supabase
    .from('encouragement_messages')
    .insert({ sender_id: senderId, recipient_id: recipientId, message, message_type: messageType })
    .select()
    .single();
  return { data, error };
};

export const getReceivedMessages = async (userId: string): Promise<EncouragementMessage[]> => {
  const { data: messages } = await supabase
    .from('encouragement_messages')
    .select('*')
    .eq('recipient_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (!messages || messages.length === 0) return [];

  const senderIds = [...new Set(messages.map(m => m.sender_id))];
  const { data: profiles } = await supabase.from('community_profiles').select('*').in('user_id', senderIds);
  const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));

  return messages.map(m => ({ ...m, sender_profile: profileMap.get(m.sender_id) }));
};

export const getUnreadCount = async (userId: string): Promise<number> => {
  const { count } = await supabase
    .from('encouragement_messages')
    .select('*', { count: 'exact', head: true })
    .eq('recipient_id', userId)
    .eq('is_read', false);
  return count || 0;
};

export const markAsRead = async (messageId: string) => {
  return supabase.from('encouragement_messages').update({ is_read: true }).eq('id', messageId);
};

export const markAllAsRead = async (userId: string) => {
  return supabase.from('encouragement_messages').update({ is_read: true }).eq('recipient_id', userId).eq('is_read', false);
};

export const getSentMessages = async (userId: string): Promise<EncouragementMessage[]> => {
  const { data } = await supabase
    .from('encouragement_messages')
    .select('*')
    .eq('sender_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  return data || [];
};
