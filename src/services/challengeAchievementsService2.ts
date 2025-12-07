import { supabase } from '@/lib/supabase';
import { CHALLENGE_ACHIEVEMENTS, ChallengeAchievement, UserAchievement, getAchievementById } from './challengeAchievementsService';
import { sendAchievementPushNotification, sendMultipleAchievementNotifications } from './achievementNotificationService';

export interface AchievementWithProgress {
  achievement: ChallengeAchievement;
  unlocked: boolean;
  unlockedAt: string | null;
  progress: number;
  progressPercent: number;
}

export interface ChallengeStats {
  totalWins: number;
  totalCompleted: number;
  bestStreak: number;
  perfectChallenges: number;
  hostedCount: number;
  top3Finishes: number;
  monthlyWins: number;
}

export const getUserAchievements = async (userId: string): Promise<UserAchievement[]> => {
  const { data } = await supabase.from('user_challenge_achievements').select('*').eq('user_id', userId);
  return data || [];
};

export const getUserAchievementProgress = async (userId: string): Promise<AchievementWithProgress[]> => {
  const [userAchievements, stats] = await Promise.all([getUserAchievements(userId), getUserChallengeStats(userId)]);
  const achievementMap = new Map(userAchievements.map(a => [a.achievement_id, a]));
  
  return CHALLENGE_ACHIEVEMENTS.map(achievement => {
    const userAch = achievementMap.get(achievement.id);
    const progress = getProgressForAchievement(achievement, stats, userAch?.progress_value || 0);
    const unlocked = userAch?.unlocked_at != null;
    return {
      achievement,
      unlocked,
      unlockedAt: userAch?.unlocked_at || null,
      progress,
      progressPercent: Math.min(100, Math.round((progress / achievement.requirement) * 100))
    };
  });
};

export const getUserChallengeStats = async (userId: string): Promise<ChallengeStats> => {
  const { data: participations } = await supabase.from('challenge_participants').select('*, group_challenges(*)').eq('user_id', userId).eq('completed_challenge', true);
  const { data: hosted } = await supabase.from('group_challenges').select('id').eq('creator_id', userId);

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  let wins = 0, top3 = 0, monthlyWins = 0, bestStreak = 0, perfectCount = 0;
  
  for (const p of participations || []) {
    if (p.current_streak > bestStreak) bestStreak = p.current_streak;
    const { data: allP } = await supabase.from('challenge_participants').select('user_id, total_completed').eq('challenge_id', p.challenge_id).order('total_completed', { ascending: false });
    const rank = (allP || []).findIndex(x => x.user_id === userId) + 1;
    if (rank === 1) { wins++; if (p.completed_at && p.completed_at >= monthStart) monthlyWins++; }
    if (rank <= 3) top3++;
    const challenge = p.group_challenges;
    if (challenge) {
      const days = Math.ceil((new Date(challenge.end_date).getTime() - new Date(challenge.start_date).getTime()) / 86400000);
      if (p.current_streak >= days) perfectCount++;
    }
  }

  return { totalWins: wins, totalCompleted: participations?.length || 0, bestStreak, perfectChallenges: perfectCount, hostedCount: hosted?.length || 0, top3Finishes: top3, monthlyWins };
};

const getProgressForAchievement = (ach: ChallengeAchievement, stats: ChallengeStats, saved: number): number => {
  switch (ach.requirementType) {
    case 'wins': return stats.totalWins;
    case 'completed': return stats.totalCompleted;
    case 'streak': return stats.bestStreak;
    case 'perfect': return stats.perfectChallenges;
    case 'hosted': return stats.hostedCount;
    case 'top3': return stats.top3Finishes;
    case 'monthly_wins': return stats.monthlyWins;
    default: return saved;
  }
};

export const unlockAchievement = async (userId: string, achievementId: string, progress: number = 0) => {
  const { data } = await supabase.from('user_challenge_achievements').upsert({ user_id: userId, achievement_id: achievementId, unlocked_at: new Date().toISOString(), progress_value: progress }, { onConflict: 'user_id,achievement_id' }).select().single();
  return data;
};

export const checkAndUnlockAchievements = async (userId: string, sendNotifications: boolean = true): Promise<string[]> => {
  const progress = await getUserAchievementProgress(userId);
  const newlyUnlocked: string[] = [];
  
  for (const p of progress) {
    if (!p.unlocked && p.progress >= p.achievement.requirement) {
      await unlockAchievement(userId, p.achievement.id, p.progress);
      newlyUnlocked.push(p.achievement.id);
    }
  }
  
  // Send push notifications for newly unlocked achievements
  if (sendNotifications && newlyUnlocked.length > 0) {
    // Send notifications asynchronously to not block the main flow
    sendMultipleAchievementNotifications(userId, newlyUnlocked).catch(err => {
      console.error('Failed to send achievement notifications:', err);
    });
  }
  
  return newlyUnlocked;
};

// New function to manually trigger achievement notification (for testing or re-sending)
export const resendAchievementNotification = async (userId: string, achievementId: string): Promise<boolean> => {
  const achievement = getAchievementById(achievementId);
  if (!achievement) return false;
  return sendAchievementPushNotification(userId, achievement);
};
