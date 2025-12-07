import React from 'react';
import { ChevronRight, Sparkles } from 'lucide-react';
import BadgeIcon from './BadgeIcon';
import { Badge } from '@/services/rewardsService';
import { getTierColor, calculateProgressToNextBadge } from '@/services/rewardsService2';

interface BadgeProgressCardProps {
  nextBadge: Badge | null;
  prevBadge: Badge | null;
  currentValue: number;
  type: 'weekly_streak' | 'monthly_streak' | 'total_rituals';
  onViewAll: () => void;
}

const typeLabels = {
  weekly_streak: 'Weekly Streak',
  monthly_streak: 'Monthly Streak',
  total_rituals: 'Total Rituals'
};

const BadgeProgressCard: React.FC<BadgeProgressCardProps> = ({ nextBadge, prevBadge, currentValue, type, onViewAll }) => {
  const progress = calculateProgressToNextBadge(currentValue, nextBadge, prevBadge);
  const colors = nextBadge ? getTierColor(nextBadge.tier) : getTierColor('gold');

  if (!nextBadge) {
    return (
      <div className="bg-gradient-to-r from-[#D4AF37]/20 to-purple-500/20 border border-[#D4AF37]/30 rounded-xl p-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#D4AF37] to-purple-500 flex items-center justify-center">
            <Sparkles size={24} className="text-white" />
          </div>
          <div className="flex-1">
            <p className="text-[#D4AF37] font-medium text-sm">All {typeLabels[type]} Badges Earned!</p>
            <p className="text-gray-400 text-xs">You've mastered this category</p>
          </div>
        </div>
      </div>
    );
  }

  const remaining = nextBadge.requirement_count - currentValue;

  return (
    <button onClick={onViewAll} className="w-full bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl p-4 text-left hover:border-[#D4AF37]/40 transition-colors">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-gray-500 uppercase tracking-wider">{typeLabels[type]}</span>
        <ChevronRight size={14} className="text-gray-500" />
      </div>
      <div className="flex items-center gap-3">
        <BadgeIcon badge={nextBadge} size="md" earned={false} />
        <div className="flex-1">
          <p className="text-white text-sm font-medium">{nextBadge.name}</p>
          <p className="text-gray-400 text-xs">{remaining} more to unlock</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-light" style={{ color: colors.primary }}>{Math.round(progress)}%</p>
        </div>
      </div>
      <div className="mt-3 h-2 bg-[#1a1f35] rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${progress}%`, background: `linear-gradient(90deg, ${colors.secondary}, ${colors.primary})` }} />
      </div>
      <div className="flex justify-between mt-1 text-[10px] text-gray-500">
        <span>{currentValue}</span>
        <span>{nextBadge.requirement_count}</span>
      </div>
    </button>
  );
};

export default BadgeProgressCard;
