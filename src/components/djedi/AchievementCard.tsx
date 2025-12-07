import React, { useEffect, useRef } from 'react';
import { Trophy, Award, Crown, Star, Zap, Flag, Target, Shield, Gem, Flame, Sparkles, Users, Megaphone, Medal, Lock } from 'lucide-react';
import { ChallengeAchievement } from '@/services/challengeAchievementsService';

interface AchievementWithProgress {
  achievement: ChallengeAchievement;
  unlocked: boolean;
  unlockedAt: string | null;
  progress: number;
  progressPercent: number;
}

interface Props {
  achievement: AchievementWithProgress;
  compact?: boolean;
  highlight?: boolean;
}

const iconMap: Record<string, React.ElementType> = {
  Trophy, Award, Crown, Star, Zap, Flag, Target, Shield, Gem, Flame, Sparkles, Users, Megaphone, Medal
};

const tierColors: Record<string, { bg: string; border: string; text: string; glow: string }> = {
  bronze: { bg: 'from-amber-900/40 to-amber-700/20', border: 'border-amber-600/50', text: 'text-amber-400', glow: 'shadow-amber-500/20' },
  silver: { bg: 'from-gray-500/40 to-gray-400/20', border: 'border-gray-400/50', text: 'text-gray-300', glow: 'shadow-gray-400/20' },
  gold: { bg: 'from-yellow-600/40 to-yellow-500/20', border: 'border-yellow-500/50', text: 'text-yellow-400', glow: 'shadow-yellow-500/30' },
  platinum: { bg: 'from-cyan-600/40 to-cyan-400/20', border: 'border-cyan-400/50', text: 'text-cyan-300', glow: 'shadow-cyan-400/30' },
  diamond: { bg: 'from-purple-600/40 to-pink-500/20', border: 'border-purple-400/50', text: 'text-purple-300', glow: 'shadow-purple-500/30' }
};

const AchievementCard: React.FC<Props> = ({ achievement, compact, highlight }) => {
  const { achievement: ach, unlocked, unlockedAt, progress, progressPercent } = achievement;
  const Icon = iconMap[ach.icon] || Trophy;
  const colors = tierColors[ach.tier];
  const cardRef = useRef<HTMLDivElement>(null);
  
  const formatDate = (date: string) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  useEffect(() => {
    if (highlight && cardRef.current) {
      cardRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlight]);

  const highlightClass = highlight ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-[#0f1424] animate-pulse' : '';

  if (compact) {
    return (
      <div ref={cardRef} className={`relative p-3 rounded-xl border ${unlocked ? `bg-gradient-to-br ${colors.bg} ${colors.border} shadow-lg ${colors.glow}` : 'bg-gray-800/30 border-gray-700/30'} transition-all hover:scale-105 ${highlightClass}`}>
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${unlocked ? `bg-gradient-to-br ${colors.bg}` : 'bg-gray-700/50'}`}>
            {unlocked ? <Icon size={20} className={colors.text} /> : <Lock size={16} className="text-gray-500" />}
          </div>
          <div className="flex-1 min-w-0">
            <p className={`text-sm font-medium truncate ${unlocked ? 'text-white' : 'text-gray-400'}`}>{ach.name}</p>
            {unlocked ? (
              <p className="text-xs text-gray-500">{formatDate(unlockedAt!)}</p>
            ) : (
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                  <div className={`h-full bg-gradient-to-r ${colors.bg} transition-all`} style={{ width: `${progressPercent}%` }} />
                </div>
                <span className="text-xs text-gray-500">{progress}/{ach.requirement}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={cardRef} className={`relative p-4 rounded-xl border ${unlocked ? `bg-gradient-to-br ${colors.bg} ${colors.border} shadow-lg ${colors.glow}` : 'bg-gray-800/30 border-gray-700/30'} transition-all hover:scale-[1.02] ${highlightClass}`}>
      {unlocked && <div className="absolute top-2 right-2"><Sparkles size={14} className={colors.text} /></div>}
      <div className="flex items-start gap-4">
        <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${unlocked ? `bg-gradient-to-br ${colors.bg}` : 'bg-gray-700/50'}`}>
          {unlocked ? <Icon size={28} className={colors.text} /> : <Lock size={24} className="text-gray-500" />}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <h4 className={`font-medium ${unlocked ? 'text-white' : 'text-gray-400'}`}>{ach.name}</h4>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full uppercase ${unlocked ? `${colors.bg} ${colors.text}` : 'bg-gray-700 text-gray-500'}`}>{ach.tier}</span>
          </div>
          <p className="text-xs text-gray-500 mb-2">{ach.description}</p>
          {unlocked ? (
            <p className="text-xs text-emerald-400">Unlocked {formatDate(unlockedAt!)}</p>
          ) : (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500">Progress</span>
                <span className={colors.text}>{progress} / {ach.requirement}</span>
              </div>
              <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                <div className={`h-full bg-gradient-to-r from-gray-500 to-gray-400 transition-all`} style={{ width: `${progressPercent}%` }} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AchievementCard;
