import React, { useState, useEffect, useRef } from 'react';
import { Trophy, ChevronDown, ChevronUp, Filter, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { CHALLENGE_ACHIEVEMENTS, ChallengeAchievement } from '@/services/challengeAchievementsService';
import { getUserAchievementProgress, getUserChallengeStats, ChallengeStats } from '@/services/challengeAchievementsService2';
import AchievementCard from './AchievementCard';

interface AchievementWithProgress {
  achievement: ChallengeAchievement;
  unlocked: boolean;
  unlockedAt: string | null;
  progress: number;
  progressPercent: number;
}

interface Props {
  autoExpand?: boolean;
  highlightAchievementId?: string;
}

const ChallengeAchievementsSection: React.FC<Props> = ({ autoExpand = false, highlightAchievementId }) => {
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(autoExpand);
  const [achievements, setAchievements] = useState<AchievementWithProgress[]>([]);
  const [stats, setStats] = useState<ChallengeStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<string>('all');
  const [showLocked, setShowLocked] = useState(true);
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoExpand) {
      setExpanded(true);
      setTimeout(() => sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    }
  }, [autoExpand]);

  useEffect(() => {
    if (user && expanded) loadData();
  }, [user, expanded]);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    const [achData, statsData] = await Promise.all([getUserAchievementProgress(user.id), getUserChallengeStats(user.id)]);
    setAchievements(achData);
    setStats(statsData);
    setLoading(false);
  };

  const unlockedCount = achievements.filter(a => a.unlocked).length;
  const totalCount = CHALLENGE_ACHIEVEMENTS.length;

  const categories = [
    { id: 'all', label: 'All' }, { id: 'wins', label: 'Wins' }, { id: 'participation', label: 'Participation' },
    { id: 'streaks', label: 'Streaks' }, { id: 'community', label: 'Community' }, { id: 'special', label: 'Special' }
  ];

  const filteredAchievements = achievements
    .filter(a => filter === 'all' || a.achievement.category === filter)
    .filter(a => showLocked || a.unlocked)
    .sort((a, b) => {
      if (a.unlocked && !b.unlocked) return -1;
      if (!a.unlocked && b.unlocked) return 1;
      return b.progressPercent - a.progressPercent;
    });

  return (
    <div ref={sectionRef} className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl overflow-hidden">
      <button onClick={() => setExpanded(!expanded)} className="w-full flex items-center justify-between p-4 hover:bg-[#1a1f35]">
        <div className="flex items-center gap-2">
          <Trophy className="text-amber-400" size={18} />
          <span className="text-white font-medium">Challenge Achievements</span>
          <span className="bg-amber-500/20 text-amber-400 text-xs px-2 py-0.5 rounded-full">{unlockedCount}/{totalCount}</span>
        </div>
        {expanded ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
      </button>

      {expanded && (
        <div className="p-4 pt-0 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-amber-400" /></div>
          ) : (
            <>
              {stats && (
                <div className="grid grid-cols-4 gap-2 mb-4">
                  <div className="bg-[#1a1f35] rounded-lg p-2 text-center"><p className="text-lg font-bold text-amber-400">{stats.totalWins}</p><p className="text-[10px] text-gray-500">Wins</p></div>
                  <div className="bg-[#1a1f35] rounded-lg p-2 text-center"><p className="text-lg font-bold text-blue-400">{stats.totalCompleted}</p><p className="text-[10px] text-gray-500">Completed</p></div>
                  <div className="bg-[#1a1f35] rounded-lg p-2 text-center"><p className="text-lg font-bold text-orange-400">{stats.bestStreak}</p><p className="text-[10px] text-gray-500">Best Streak</p></div>
                  <div className="bg-[#1a1f35] rounded-lg p-2 text-center"><p className="text-lg font-bold text-purple-400">{stats.top3Finishes}</p><p className="text-[10px] text-gray-500">Top 3</p></div>
                </div>
              )}
              <div className="flex items-center gap-2 flex-wrap">
                <Filter size={14} className="text-gray-500" />
                {categories.map(cat => (<button key={cat.id} onClick={() => setFilter(cat.id)} className={`px-2 py-1 text-xs rounded-full transition ${filter === cat.id ? 'bg-amber-500/20 text-amber-400' : 'bg-[#1a1f35] text-gray-400 hover:text-white'}`}>{cat.label}</button>))}
                <button onClick={() => setShowLocked(!showLocked)} className={`ml-auto px-2 py-1 text-xs rounded-full ${showLocked ? 'bg-gray-700 text-gray-300' : 'bg-[#1a1f35] text-gray-500'}`}>{showLocked ? 'Hide Locked' : 'Show Locked'}</button>
              </div>
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {filteredAchievements.map(ach => (<AchievementCard key={ach.achievement.id} achievement={ach} highlight={highlightAchievementId === ach.achievement.id} />))}
                {filteredAchievements.length === 0 && <p className="text-center text-gray-500 py-4">No achievements in this category</p>}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default ChallengeAchievementsSection;
