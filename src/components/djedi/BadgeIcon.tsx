import React from 'react';
import { Flame, Zap, Star, Crown, Sparkles, Moon, Sun, Heart, Leaf, Mountain, Gem, Trophy, Award, Target, CircleDot } from 'lucide-react';
import { getTierColor } from '@/services/rewardsService2';
import { Badge } from '@/services/rewardsService';

interface BadgeIconProps {
  badge: Badge;
  size?: 'sm' | 'md' | 'lg';
  earned?: boolean;
}

const iconMap: Record<string, React.ComponentType<any>> = {
  Flame, Zap, Star, Crown, Sparkles, Moon, Sun, Heart, Leaf, Mountain, Gem, Trophy, Award, Target, Stars: Sparkles, Orbit: CircleDot
};

const sizeMap = { sm: 16, md: 20, lg: 28 };

const BadgeIcon: React.FC<BadgeIconProps> = ({ badge, size = 'md', earned = true }) => {
  const Icon = iconMap[badge.icon_name] || Award;
  const colors = getTierColor(badge.tier);
  const iconSize = sizeMap[size];
  const containerSize = iconSize * 2;
  
  return (
    <div 
      className={`relative flex items-center justify-center rounded-full ${earned ? '' : 'opacity-40 grayscale'}`}
      style={{
        width: containerSize,
        height: containerSize,
        background: earned ? `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})` : '#333',
        boxShadow: earned ? `0 0 ${iconSize/2}px ${colors.glow}` : 'none'
      }}
    >
      <Icon size={iconSize} className="text-white drop-shadow-lg" />
      {earned && (
        <div 
          className="absolute inset-0 rounded-full animate-pulse"
          style={{ 
            background: `radial-gradient(circle, ${colors.glow} 0%, transparent 70%)`,
            opacity: 0.5
          }}
        />
      )}
    </div>
  );
};

export default BadgeIcon;
