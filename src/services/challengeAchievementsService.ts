export interface ChallengeAchievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'wins' | 'participation' | 'streaks' | 'community' | 'special';
  tier: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  requirement: number;
  requirementType: 'wins' | 'completed' | 'streak' | 'monthly_wins' | 'perfect' | 'hosted' | 'top3';
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  unlocked_at: string | null;
  progress_value: number;
  metadata: Record<string, any>;
}

export const CHALLENGE_ACHIEVEMENTS: ChallengeAchievement[] = [
  // Wins
  { id: 'first_win', name: 'First Victory', description: 'Win your first challenge', icon: 'Trophy', category: 'wins', tier: 'bronze', requirement: 1, requirementType: 'wins' },
  { id: 'triple_threat', name: 'Triple Threat', description: 'Win 3 challenges', icon: 'Award', category: 'wins', tier: 'silver', requirement: 3, requirementType: 'wins' },
  { id: 'champion', name: 'Champion', description: 'Win 10 challenges', icon: 'Crown', category: 'wins', tier: 'gold', requirement: 10, requirementType: 'wins' },
  { id: 'legend', name: 'Living Legend', description: 'Win 25 challenges', icon: 'Star', category: 'wins', tier: 'platinum', requirement: 25, requirementType: 'wins' },
  { id: 'unstoppable', name: 'Unstoppable Force', description: 'Win 50 challenges', icon: 'Zap', category: 'wins', tier: 'diamond', requirement: 50, requirementType: 'wins' },
  
  // Participation
  { id: 'first_challenge', name: 'First Steps', description: 'Complete your first challenge', icon: 'Flag', category: 'participation', tier: 'bronze', requirement: 1, requirementType: 'completed' },
  { id: 'dedicated', name: 'Dedicated Practitioner', description: 'Complete 10 challenges', icon: 'Target', category: 'participation', tier: 'silver', requirement: 10, requirementType: 'completed' },
  { id: 'veteran', name: 'Challenge Veteran', description: 'Complete 25 challenges', icon: 'Shield', category: 'participation', tier: 'gold', requirement: 25, requirementType: 'completed' },
  { id: 'master', name: 'Challenge Master', description: 'Complete 50 challenges', icon: 'Gem', category: 'participation', tier: 'platinum', requirement: 50, requirementType: 'completed' },
  
  // Streaks
  { id: 'week_warrior', name: 'Week Warrior', description: 'Maintain a 7-day streak in a challenge', icon: 'Flame', category: 'streaks', tier: 'bronze', requirement: 7, requirementType: 'streak' },
  { id: 'fortnight_focus', name: 'Fortnight Focus', description: 'Maintain a 14-day streak', icon: 'Flame', category: 'streaks', tier: 'silver', requirement: 14, requirementType: 'streak' },
  { id: 'monthly_master', name: 'Monthly Master', description: 'Maintain a 30-day streak', icon: 'Flame', category: 'streaks', tier: 'gold', requirement: 30, requirementType: 'streak' },
  { id: 'perfect_streak', name: 'Perfect Streak', description: 'Complete a challenge with 100% attendance', icon: 'Sparkles', category: 'streaks', tier: 'platinum', requirement: 1, requirementType: 'perfect' },
  
  // Community
  { id: 'community_champion', name: 'Community Champion', description: 'Most wins in a calendar month', icon: 'Users', category: 'community', tier: 'diamond', requirement: 1, requirementType: 'monthly_wins' },
  { id: 'host_rookie', name: 'Challenge Host', description: 'Host your first challenge', icon: 'Megaphone', category: 'community', tier: 'bronze', requirement: 1, requirementType: 'hosted' },
  { id: 'host_veteran', name: 'Community Leader', description: 'Host 5 challenges', icon: 'Crown', category: 'community', tier: 'gold', requirement: 5, requirementType: 'hosted' },
  
  // Special
  { id: 'podium_regular', name: 'Podium Regular', description: 'Finish in top 3 five times', icon: 'Medal', category: 'special', tier: 'silver', requirement: 5, requirementType: 'top3' },
  { id: 'podium_master', name: 'Podium Master', description: 'Finish in top 3 twenty times', icon: 'Medal', category: 'special', tier: 'platinum', requirement: 20, requirementType: 'top3' },
];

export const getAchievementById = (id: string) => CHALLENGE_ACHIEVEMENTS.find(a => a.id === id);
