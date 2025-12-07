import { supabase } from '@/lib/supabase';
import { GoalProgress, GoalAchievement, fetchUserGoals } from './goalsService';
import { checkAndAwardBadges, EarnedBadge } from './rewardsService';
import { checkAndUnlockRituals } from './rewardsService2';
import { updateProfileStats } from './communityService';
import { updateUserLeaderboard } from './leaderboardService';
import { updateChallengeProgress } from './challengeService2';
import { createActivity } from './activityFeedService';

const ACHIEVEMENT_MESSAGES = {
  goal_achieved: [
    "You did it! Your dedication is inspiring.",

    "Goal crushed! You're building unstoppable momentum.",
    "Amazing work! Consistency is your superpower.",
    "Victory! Every ritual brings you closer to mastery.",
  ],
  streak_bonus: [
    "Streak bonus! Your consistency is paying off.",
    "On fire! Keep that streak alive.",
    "Unstoppable! Your streak is growing stronger.",
  ],
  halfway: [
    "Halfway there! You've got this.",
    "Great progress! The finish line is in sight.",
    "Keep going! You're building powerful habits.",
  ],
  missed: [
    "Every master was once a beginner. Start fresh today.",
    "Progress isn't linear. Your next ritual awaits.",
    "New period, new opportunity. You've got this!",
  ],
  encouragement: [
    "One ritual at a time. You're doing great!",
    "Small steps lead to big transformations.",
    "Your practice matters. Keep showing up.",
  ],
  badge_earned: [
    "New badge unlocked! Your dedication shines bright.",
    "Badge earned! You're becoming a true master.",
    "Achievement unlocked! Keep up the amazing work.",
  ],
  ritual_unlocked: [
    "Special ritual unlocked! A new journey awaits.",
    "You've earned access to an exclusive practice!",
    "New ritual available! Your progress has been rewarded.",
  ]
};

export function getMotivationalMessage(type: keyof typeof ACHIEVEMENT_MESSAGES): string {
  const messages = ACHIEVEMENT_MESSAGES[type];
  return messages[Math.floor(Math.random() * messages.length)];
}

export interface RitualCompleteResult {
  achievement?: GoalAchievement;
  message?: string;
  newBadges?: EarnedBadge[];
  unlockedRituals?: string[];
}

export async function updateProgressOnRitualComplete(userId: string): Promise<RitualCompleteResult> {
  const goals = await fetchUserGoals(userId);
  let result: RitualCompleteResult = {};
  let weeklyStreak = 0;
  let monthlyStreak = 0;

  for (const goal of goals) {
    const { start } = getPeriodDates(goal.goal_type);
    const periodStart = start.toISOString().split('T')[0];
    
    const { data: progress } = await supabase.from('goal_progress').select('*')
      .eq('goal_id', goal.id).eq('period_start', periodStart).single();
    
    if (progress) {
      const newCount = progress.completed_count + 1;
      const achieved = newCount >= progress.target_count;
      
      await supabase.from('goal_progress').update({
        completed_count: newCount, goal_achieved: achieved, updated_at: new Date().toISOString()
      }).eq('id', progress.id);

      if (achieved && !progress.goal_achieved) {
        const streak = await calculateGoalStreak(userId, goal.id);
        if (goal.goal_type === 'weekly') weeklyStreak = streak;
        else monthlyStreak = streak;
        const bonus = streak * 10;
        const message = getMotivationalMessage('goal_achieved');
        
        const { data: achievement } = await supabase.from('goal_achievements').insert({
          user_id: userId, goal_id: goal.id, achievement_type: 'goal_completed',
          achievement_date: new Date().toISOString().split('T')[0],
          streak_count: streak, bonus_points: bonus, message
        }).select().single();
        
        result = { achievement, message };
        
        // Create streak milestone activity for significant streaks
        const milestones = [3, 5, 7, 10, 14, 21, 30, 50, 100];
        if (milestones.includes(streak)) {
          await createActivity(
            userId,
            'streak_milestone',
            `${streak} ${goal.goal_type} streak!`,
            `Achieved ${streak} consecutive ${goal.goal_type === 'weekly' ? 'weeks' : 'months'} of practice`,
            { streak, goalType: goal.goal_type }
          );
        }
      } else if (newCount === Math.ceil(progress.target_count / 2)) {
        result.message = getMotivationalMessage('halfway');
      }
    }
  }


  // Get total rituals count
  const { count: totalRituals } = await supabase.from('ritual_completions').select('*', { count: 'exact', head: true }).eq('user_id', userId);
  
  // Update community profile stats
  await updateProfileStats(userId, {
    total_rituals: totalRituals || 0,
    current_weekly_streak: weeklyStreak,
    current_monthly_streak: monthlyStreak,
    best_weekly_streak: weeklyStreak,
    best_monthly_streak: monthlyStreak
  });

  // Update leaderboard entries
  await updateUserLeaderboard(userId, totalRituals || 0);

  // Check for new badges and unlockable rituals
  const newBadges = await checkAndAwardBadges(userId, weeklyStreak, monthlyStreak, totalRituals || 0);
  if (newBadges.length > 0) {
    result.newBadges = newBadges;
    result.message = result.message || getMotivationalMessage('badge_earned');
  }

  const highestTier = getHighestEarnedTier(newBadges);
  const maxStreak = Math.max(weeklyStreak, monthlyStreak);
  const unlockedRituals = await checkAndUnlockRituals(userId, highestTier, maxStreak);

  if (unlockedRituals.length > 0) {
    result.unlockedRituals = unlockedRituals;
  }

  // Update challenge progress
  await updateChallengeProgress(userId);

  return result;
}


function getHighestEarnedTier(badges: EarnedBadge[]): string {
  const tierOrder = ['bronze', 'silver', 'gold', 'platinum', 'diamond'];
  let highest = 'bronze';
  for (const badge of badges) {
    const tier = (badge.badge as any)?.tier || 'bronze';
    if (tierOrder.indexOf(tier) > tierOrder.indexOf(highest)) highest = tier;
  }
  return highest;
}



function getPeriodDates(goalType: 'weekly' | 'monthly'): { start: Date; end: Date } {
  const now = new Date();
  if (goalType === 'weekly') {
    const day = now.getDay();
    const start = new Date(now); start.setDate(now.getDate() - day); start.setHours(0, 0, 0, 0);
    const end = new Date(start); end.setDate(start.getDate() + 6);
    return { start, end };
  }
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { start, end };
}

export async function calculateGoalStreak(userId: string, goalId: string): Promise<number> {
  const { data } = await supabase.from('goal_progress').select('*').eq('goal_id', goalId)
    .eq('goal_achieved', true).order('period_end', { ascending: false }).limit(10);
  if (!data || data.length === 0) return 1;
  let streak = 1;
  for (let i = 1; i < data.length; i++) {
    const prev = new Date(data[i - 1].period_start);
    const curr = new Date(data[i].period_end);
    const diff = (prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24);
    if (diff <= 7) streak++; else break;
  }
  return streak;
}

export async function fetchRecentAchievements(userId: string, limit = 5): Promise<GoalAchievement[]> {
  const { data } = await supabase.from('goal_achievements').select('*').eq('user_id', userId)
    .order('created_at', { ascending: false }).limit(limit);
  return data || [];
}

// Get user's current streak counts for badges display
export async function getUserStreakCounts(userId: string): Promise<{ weeklyStreak: number; monthlyStreak: number }> {
  const goals = await fetchUserGoals(userId);
  let weeklyStreak = 0;
  let monthlyStreak = 0;
  
  for (const goal of goals) {
    const streak = await calculateGoalStreak(userId, goal.id);
    if (goal.goal_type === 'weekly') weeklyStreak = Math.max(weeklyStreak, streak);
    else monthlyStreak = Math.max(monthlyStreak, streak);
  }
  
  return { weeklyStreak, monthlyStreak };
}
