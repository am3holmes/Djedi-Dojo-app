import React from 'react';
import { Award, Lock } from 'lucide-react';
import BadgeIcon from './BadgeIcon';
import { Badge, EarnedBadge } from '@/services/rewardsService';
import { getTierColor } from '@/services/rewardsService2';

interface BadgeDisplayProps {
  allBadges: Badge[];
  earnedBadges: EarnedBadge[];
  showAll?: boolean;
}

const BadgeDisplay: React.FC<BadgeDisplayProps> = ({ allBadges, earnedBadges, showAll = false }) => {
  const earnedIds = new Set(earnedBadges.map(e => e.badge_id));
  const displayBadges = showAll ? allBadges : allBadges.filter(b => earnedIds.has(b.id));
  
  if (displayBadges.length === 0 && !showAll) {
    return (
      <div className="text-center py-6 text-gray-500">
        <Award size={32} className="mx-auto mb-2 opacity-50" />
        <p className="text-sm">No badges earned yet</p>
        <p className="text-xs mt-1">Complete goals to earn badges!</p>
      </div>
    );
  }

  const groupedBadges = {
    weekly_streak: displayBadges.filter(b => b.badge_type === 'weekly_streak'),
    monthly_streak: displayBadges.filter(b => b.badge_type === 'monthly_streak'),
    total_rituals: displayBadges.filter(b => b.badge_type === 'total_rituals'),
  };

  const sections = [
    { key: 'weekly_streak', title: 'Weekly Streak', badges: groupedBadges.weekly_streak },
    { key: 'monthly_streak', title: 'Monthly Streak', badges: groupedBadges.monthly_streak },
    { key: 'total_rituals', title: 'Total Rituals', badges: groupedBadges.total_rituals },
  ];

  return (
    <div className="space-y-4">
      {sections.map(section => section.badges.length > 0 && (
        <div key={section.key}>
          <h4 className="text-xs text-gray-500 uppercase tracking-wider mb-2">{section.title}</h4>
          <div className="flex flex-wrap gap-3">
            {section.badges.map(badge => {
              const isEarned = earnedIds.has(badge.id);
              const colors = getTierColor(badge.tier);
              return (
                <div key={badge.id} className="relative group">
                  <BadgeIcon badge={badge} size="md" earned={isEarned} />
                  {!isEarned && <Lock size={12} className="absolute -bottom-1 -right-1 text-gray-500" />}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-[#1a1f35] border border-[#D4AF37]/30 rounded text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <p className="font-medium" style={{ color: colors.primary }}>{badge.name}</p>
                    <p className="text-gray-400 text-[10px]">{badge.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};

export default BadgeDisplay;
