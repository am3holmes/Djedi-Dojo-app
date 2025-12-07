import { supabase } from '@/lib/supabase';
import { getAchievementById, ChallengeAchievement, CHALLENGE_ACHIEVEMENTS } from './challengeAchievementsService';
import { showLocalNotification, getNotificationPermission } from './notificationService';

export interface AchievementNotificationPayload {
  userId: string;
  achievementId: string;
  achievementName: string;
  achievementDescription: string;
  achievementTier: string;
  achievementIcon: string;
}

const TIER_EMOJIS: Record<string, string> = {
  bronze: '🥉',
  silver: '🥈',
  gold: '🥇',
  platinum: '💎',
  diamond: '✨'
};

const CELEBRATION_MESSAGES: Record<string, string> = {
  bronze: 'Great start!',
  silver: 'Keep it up!',
  gold: 'Amazing achievement!',
  platinum: 'Incredible dedication!',
  diamond: 'You are legendary!'
};

export const sendAchievementPushNotification = async (
  userId: string,
  achievement: ChallengeAchievement
): Promise<boolean> => {
  const tierEmoji = TIER_EMOJIS[achievement.tier] || '🏆';
  const celebration = CELEBRATION_MESSAGES[achievement.tier] || 'Congratulations!';
  
  const title = `${tierEmoji} Achievement Unlocked!`;
  const body = `${achievement.name} - ${achievement.description}. ${celebration}`;
  const deepLink = `/?tab=profile&section=achievements&achievementId=${achievement.id}`;

  try {
    const { data, error } = await supabase.functions.invoke('send-push-notification', {
      body: {
        userId,
        title,
        body,
        tag: `achievement-${achievement.id}`,
        url: deepLink,
        data: {
          type: 'achievement_unlocked',
          achievementId: achievement.id,
          achievementTier: achievement.tier,
          achievementName: achievement.name
        }
      }
    });

    if (!error && data?.success) {
      console.log('Achievement push notification sent:', achievement.name);
      return true;
    }
  } catch (e: any) {
    // Edge function not available - fall back to local notification
    console.log('Server push unavailable, using local notification');
  }


  if (getNotificationPermission() === 'granted') {
    return showLocalNotification(title, body, undefined, { tag: `achievement-${achievement.id}` });
  }

  return false;
};

export const sendMultipleAchievementNotifications = async (
  userId: string,
  achievementIds: string[]
): Promise<void> => {
  for (const achievementId of achievementIds) {
    const achievement = getAchievementById(achievementId);
    if (achievement) {
      await sendAchievementPushNotification(userId, achievement);
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
};

export const sendTestAchievementNotification = async (userId: string): Promise<boolean> => {
  // Use a random achievement for testing
  const testAchievement = CHALLENGE_ACHIEVEMENTS[Math.floor(Math.random() * CHALLENGE_ACHIEVEMENTS.length)];
  return sendAchievementPushNotification(userId, testAchievement);
};

export const logAchievementNotification = async (
  userId: string,
  achievementId: string,
  delivered: boolean
): Promise<void> => {
  try {
    await supabase.from('achievement_notification_logs').insert({
      user_id: userId,
      achievement_id: achievementId,
      delivered,
      sent_at: new Date().toISOString()
    });
  } catch (e) {
    console.log('Could not log achievement notification');
  }
};
