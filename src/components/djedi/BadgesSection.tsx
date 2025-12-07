import React, { useState, useEffect } from 'react';
import { Award, ChevronDown, ChevronUp, Sparkles, Gift, Swords, Trophy } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchAllBadges, fetchUserBadges, Badge, EarnedBadge } from '@/services/rewardsService';
import { getNextBadge, fetchUserUnlockedRituals, fetchUnlockableRituals } from '@/services/rewardsService2';
import { getUserStreakCounts } from '@/services/goalsService2';
import { getChallengeBadges, EarnedChallengeBadge, CHALLENGE_BADGES } from '@/services/challengeBadgeService';
import BadgeDisplay from './BadgeDisplay';
import BadgeProgressCard from './BadgeProgressCard';
import ChallengeBadgeIcon from './ChallengeBadgeIcon';
import { supabase } from '@/lib/supabase';


const BadgesSection: React.FC = () => {
  const { user } = useAuth();
  const [badges, setBadges] = useState<Badge[]>([]);
  const [earned, setEarned] = useState<EarnedBadge[]>([]);
  const [challengeBadges, setChallengeBadges] = useState<EarnedChallengeBadge[]>([]);
  const [totalRituals, setTotalRituals] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [unlockedRituals, setUnlockedRituals] = useState<string[]>([]);
  const [allUnlockable, setAllUnlockable] = useState<any[]>([]);
  const [weeklyStreak, setWeeklyStreak] = useState(0);
  const [monthlyStreak, setMonthlyStreak] = useState(0);

  useEffect(() => { if (user) loadData(); }, [user]);

  const loadData = async () => {
    if (!user) return;
    const [allBadges, earnedBadges, unlocked, unlockable, streaks, cBadges] = await Promise.all([
      fetchAllBadges(), 
      fetchUserBadges(user.id),
      fetchUserUnlockedRituals(user.id),
      fetchUnlockableRituals(),
      getUserStreakCounts(user.id),
      getChallengeBadges(user.id)
    ]);
    setBadges(allBadges);
    setEarned(earnedBadges);
    setUnlockedRituals(unlocked);
    setAllUnlockable(unlockable);
    setWeeklyStreak(streaks.weeklyStreak);
    setMonthlyStreak(streaks.monthlyStreak);
    setChallengeBadges(cBadges);
    const { count } = await supabase.from('ritual_completions').select('*', { count: 'exact', head: true }).eq('user_id', user.id);
    setTotalRituals(count || 0);
  };

  const earnedIds = earned.map(e => e.badge_id);
  const nextWeekly = getNextBadge(badges, earnedIds, 'weekly_streak');
  const nextTotal = getNextBadge(badges, earnedIds, 'total_rituals');
  const prevWeekly = badges.filter(b => b.badge_type === 'weekly_streak' && earnedIds.includes(b.id)).sort((a, b) => b.requirement_count - a.requirement_count)[0];
  const prevTotal = badges.filter(b => b.badge_type === 'total_rituals' && earnedIds.includes(b.id)).sort((a, b) => b.requirement_count - a.requirement_count)[0];

  const getTierColor = (tier: string) => {
    const colors: Record<string, string> = { bronze: 'from-amber-700 to-amber-500', silver: 'from-gray-400 to-gray-300', gold: 'from-yellow-500 to-yellow-300', platinum: 'from-cyan-400 to-cyan-200', diamond: 'from-purple-400 to-pink-400' };
    return colors[tier] || colors.bronze;
  };

  return (
    <div className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl overflow-hidden">
      <button onClick={() => setExpanded(!expanded)} className="w-full flex items-center justify-between p-4 hover:bg-[#1a1f35]">
        <div className="flex items-center gap-2">
          <Award className="text-[#D4AF37]" size={18} />
          <span className="text-white font-medium">Badges & Rewards</span>
          {(earned.length + challengeBadges.length) > 0 && <span className="bg-[#D4AF37]/20 text-[#D4AF37] text-xs px-2 py-0.5 rounded-full">{earned.length + challengeBadges.length}</span>}
        </div>
        {expanded ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
      </button>

      {expanded && (
        <div className="p-4 pt-0 space-y-4">
          <BadgeDisplay allBadges={badges} earnedBadges={earned} showAll={showAll} />
          <button onClick={() => setShowAll(!showAll)} className="text-xs text-[#D4AF37] hover:underline">{showAll ? 'Show earned only' : 'Show all badges'}</button>
          
          {challengeBadges.length > 0 && (
            <div className="pt-3 border-t border-[#D4AF37]/10">
              <div className="flex items-center gap-2 mb-3">
                <Swords className="text-orange-400" size={14} />
                <p className="text-xs text-gray-500 uppercase tracking-wider">Challenge Badges ({challengeBadges.length})</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {challengeBadges.map(cb => cb.badge && (
                  <ChallengeBadgeIcon key={cb.id} badge={cb.badge} size="md" />
                ))}
              </div>
            </div>
          )}

          
          <div className="pt-3 border-t border-[#D4AF37]/10 space-y-3">
            <p className="text-xs text-gray-500 uppercase tracking-wider">Progress to Next Badge</p>
            <BadgeProgressCard nextBadge={nextWeekly} prevBadge={prevWeekly} currentValue={weeklyStreak} type="weekly_streak" onViewAll={() => setShowAll(true)} />
            <BadgeProgressCard nextBadge={nextTotal} prevBadge={prevTotal} currentValue={totalRituals} type="total_rituals" onViewAll={() => setShowAll(true)} />
          </div>

          {unlockedRituals.length > 0 && (
            <div className="pt-3 border-t border-[#D4AF37]/10">
              <div className="flex items-center gap-2 mb-2">
                <Gift className="text-purple-400" size={14} />
                <p className="text-xs text-gray-500 uppercase tracking-wider">Unlocked Special Rituals</p>
              </div>
              <div className="space-y-2">
                {allUnlockable.filter(r => unlockedRituals.includes(r.ritual_id)).map(ritual => (
                  <div key={ritual.id} className="flex items-center gap-2 p-2 bg-purple-500/10 border border-purple-500/20 rounded-lg">
                    <Sparkles className="text-purple-400" size={14} />
                    <span className="text-purple-300 text-sm">{ritual.ritual_name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BadgesSection;
