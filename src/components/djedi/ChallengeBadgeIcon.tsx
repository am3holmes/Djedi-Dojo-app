import React from 'react';
import { Trophy, Crown, Medal, Award, Star, Flame, Sparkles, Moon, Users } from 'lucide-react';
import { ChallengeBadge } from '@/services/challengeBadgeService';

interface Props {
  badge: ChallengeBadge;
  size?: 'sm' | 'md' | 'lg';
  showTooltip?: boolean;
}

const ChallengeBadgeIcon: React.FC<Props> = ({ badge, size = 'md', showTooltip = true }) => {
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-14 h-14'
  };

  const iconSizes = { sm: 16, md: 20, lg: 28 };

  const tierColors: Record<string, string> = {
    bronze: 'from-amber-700 to-amber-500 shadow-amber-500/30',
    silver: 'from-gray-400 to-gray-300 shadow-gray-400/30',
    gold: 'from-yellow-500 to-yellow-300 shadow-yellow-500/30',
    platinum: 'from-cyan-400 to-cyan-200 shadow-cyan-400/30',
    diamond: 'from-purple-400 to-pink-400 shadow-purple-400/30'
  };

  const getIcon = () => {
    const s = iconSizes[size];
    const iconMap: Record<string, React.ReactNode> = {
      Trophy: <Trophy size={s} className="text-white drop-shadow" />,
      Crown: <Crown size={s} className="text-white drop-shadow" />,
      Medal: <Medal size={s} className="text-white drop-shadow" />,
      Award: <Award size={s} className="text-white drop-shadow" />,
      Star: <Star size={s} className="text-white drop-shadow" />,
      Flame: <Flame size={s} className="text-white drop-shadow" />,
      Sparkles: <Sparkles size={s} className="text-white drop-shadow" />,
      Moon: <Moon size={s} className="text-white drop-shadow" />,
      Users: <Users size={s} className="text-white drop-shadow" />
    };
    return iconMap[badge.icon_name] || <Trophy size={s} className="text-white drop-shadow" />;
  };

  return (
    <div className="group relative">
      <div className={`${sizeClasses[size]} rounded-full bg-gradient-to-br ${tierColors[badge.tier]} flex items-center justify-center shadow-lg animate-pulse-subtle`}>
        {getIcon()}
      </div>
      {showTooltip && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-none shadow-xl">
          <p className="font-semibold text-white">{badge.name}</p>
          <p className="text-gray-400 text-[10px] mt-0.5">{badge.description}</p>
          <p className="text-[10px] mt-1 capitalize" style={{ color: badge.tier === 'gold' ? '#FFD700' : badge.tier === 'platinum' ? '#00CED1' : badge.tier === 'diamond' ? '#DA70D6' : badge.tier === 'silver' ? '#C0C0C0' : '#CD7F32' }}>
            {badge.tier} Tier
          </p>
        </div>
      )}
      <style>{`.animate-pulse-subtle{animation:pulse-subtle 3s infinite}@keyframes pulse-subtle{0%,100%{box-shadow:0 0 0 0 rgba(212,175,55,0.4)}50%{box-shadow:0 0 0 4px rgba(212,175,55,0)}}`}</style>
    </div>
  );
};

export default ChallengeBadgeIcon;
