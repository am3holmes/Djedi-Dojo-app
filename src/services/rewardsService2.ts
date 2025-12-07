import { supabase } from '@/lib/supabase';
import { Badge, UnlockableRitual } from './rewardsService';

export async function fetchUnlockableRituals(): Promise<UnlockableRitual[]> {
  const { data } = await supabase.from('unlockable_rituals').select('*').eq('is_active', true);
  return data || [];
}

export async function fetchUserUnlockedRituals(userId: string): Promise<string[]> {
  const { data } = await supabase.from('user_unlocked_rituals').select('ritual_id').eq('user_id', userId);
  return data?.map(r => r.ritual_id) || [];
}

export async function unlockRitual(userId: string, ritualId: string, source: string): Promise<boolean> {
  const { error } = await supabase.from('user_unlocked_rituals').upsert({ user_id: userId, ritual_id: ritualId, unlock_source: source }, { onConflict: 'user_id,ritual_id' });
  return !error;
}

export async function checkAndUnlockRituals(userId: string, highestTier: string, currentStreak: number): Promise<string[]> {
  const rituals = await fetchUnlockableRituals();
  const unlocked = await fetchUserUnlockedRituals(userId);
  const newUnlocks: string[] = [];
  const tierOrder = ['bronze', 'silver', 'gold', 'platinum', 'diamond'];
  const userTierIndex = tierOrder.indexOf(highestTier);

  for (const ritual of rituals) {
    if (unlocked.includes(ritual.ritual_id)) continue;
    if (ritual.unlock_type === 'streak' && currentStreak >= parseInt(ritual.unlock_requirement)) {
      await unlockRitual(userId, ritual.ritual_id, `streak_${currentStreak}`);
      newUnlocks.push(ritual.ritual_name);
    }
    if (ritual.unlock_type === 'badge') {
      const reqTierIndex = tierOrder.indexOf(ritual.unlock_requirement);
      if (userTierIndex >= reqTierIndex) {
        await unlockRitual(userId, ritual.ritual_id, `badge_${ritual.unlock_requirement}`);
        newUnlocks.push(ritual.ritual_name);
      }
    }
  }
  return newUnlocks;
}

export function getNextBadge(badges: Badge[], earnedBadgeIds: string[], type: 'weekly_streak' | 'monthly_streak' | 'total_rituals'): Badge | null {
  const typeBadges = badges.filter(b => b.badge_type === type).sort((a, b) => a.requirement_count - b.requirement_count);
  return typeBadges.find(b => !earnedBadgeIds.includes(b.id)) || null;
}

export function calculateProgressToNextBadge(currentValue: number, nextBadge: Badge | null, prevBadge: Badge | null): number {
  if (!nextBadge) return 100;
  const start = prevBadge?.requirement_count || 0;
  const end = nextBadge.requirement_count;
  const progress = ((currentValue - start) / (end - start)) * 100;
  return Math.min(100, Math.max(0, progress));
}

export function getTierColor(tier: string): { primary: string; secondary: string; glow: string } {
  const colors: Record<string, { primary: string; secondary: string; glow: string }> = {
    bronze: { primary: '#CD7F32', secondary: '#8B4513', glow: 'rgba(205, 127, 50, 0.3)' },
    silver: { primary: '#C0C0C0', secondary: '#808080', glow: 'rgba(192, 192, 192, 0.3)' },
    gold: { primary: '#FFD700', secondary: '#DAA520', glow: 'rgba(255, 215, 0, 0.4)' },
    platinum: { primary: '#E5E4E2', secondary: '#A9A9A9', glow: 'rgba(229, 228, 226, 0.4)' },
    diamond: { primary: '#B9F2FF', secondary: '#00CED1', glow: 'rgba(185, 242, 255, 0.5)' }
  };
  return colors[tier] || colors.bronze;
}
