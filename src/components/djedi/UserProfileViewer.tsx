import React, { useState, useEffect } from 'react';
import { User, Trophy, Flame, Award, Star, Swords, Target } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { getPublicProfile, CommunityProfile } from '@/services/communityService';
import { getUserBadges, EarnedBadge } from '@/services/rewardsService';
import { getChallengeBadges, EarnedChallengeBadge } from '@/services/challengeBadgeService';
import { getUserAchievementProgress } from '@/services/challengeAchievementsService2';
import { ChallengeAchievement } from '@/services/challengeAchievementsService';
import BadgeIcon from './BadgeIcon';
import ChallengeBadgeIcon from './ChallengeBadgeIcon';
import AchievementCard from './AchievementCard';

interface AchievementWithProgress {
  achievement: ChallengeAchievement;
  unlocked: boolean;
  unlockedAt: string | null;
  progress: number;
  progressPercent: number;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  onSendMessage?: () => void;
}

const UserProfileViewer: React.FC<Props> = ({ isOpen, onClose, userId, onSendMessage }) => {
  const [profile, setProfile] = useState<CommunityProfile | null>(null);
  const [badges, setBadges] = useState<EarnedBadge[]>([]);
  const [challengeBadges, setChallengeBadges] = useState<EarnedChallengeBadge[]>([]);
  const [achievements, setAchievements] = useState<AchievementWithProgress[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen && userId) loadProfile();
  }, [isOpen, userId]);

  const loadProfile = async () => {
    setLoading(true);
    const [p, b, cb, ach] = await Promise.all([
      getPublicProfile(userId),
      getUserBadges(userId),
      getChallengeBadges(userId),
      getUserAchievementProgress(userId)
    ]);
    setProfile(p);
    setBadges(b);
    setChallengeBadges(cb);
    setAchievements(ach);
    setLoading(false);
  };

  if (!isOpen) return null;
  const unlockedAchievements = achievements.filter(a => a.unlocked);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gray-900 border-gray-800 max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-purple-400" />
            Practitioner Profile
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="py-8 text-center text-gray-500">Loading profile...</div>
        ) : !profile ? (
          <div className="py-8 text-center text-gray-500">This profile is private</div>
        ) : (
          <div className="space-y-4">
            <div className="text-center">
              <Avatar className="w-20 h-20 mx-auto mb-3">
                <AvatarImage src={profile.avatar_url} />
                <AvatarFallback className="bg-gradient-to-br from-purple-600 to-pink-600 text-2xl">
                  {profile.display_name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <h3 className="text-xl font-medium">{profile.display_name}</h3>
              {profile.bio && <p className="text-sm text-gray-400 mt-1">{profile.bio}</p>}
            </div>

            {profile.show_stats && (
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-gray-800/50 rounded-xl p-3 text-center">
                  <Trophy className="w-5 h-5 mx-auto mb-1 text-amber-400" />
                  <p className="text-lg font-bold">{profile.total_rituals}</p>
                  <p className="text-xs text-gray-500">Rituals</p>
                </div>
                <div className="bg-gray-800/50 rounded-xl p-3 text-center">
                  <Flame className="w-5 h-5 mx-auto mb-1 text-orange-500" />
                  <p className="text-lg font-bold">{profile.current_weekly_streak}</p>
                  <p className="text-xs text-gray-500">Week Streak</p>
                </div>
                <div className="bg-gray-800/50 rounded-xl p-3 text-center">
                  <Star className="w-5 h-5 mx-auto mb-1 text-yellow-400" />
                  <p className="text-lg font-bold">{profile.best_weekly_streak}</p>
                  <p className="text-xs text-gray-500">Best Streak</p>
                </div>
              </div>
            )}

            {profile.show_badges && badges.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-gray-400 mb-2 flex items-center gap-2">
                  <Award className="w-4 h-4" /> Ritual Badges ({badges.length})
                </h4>
                <div className="flex flex-wrap gap-2">
                  {badges.slice(0, 8).map(badge => badge.badge && (
                    <BadgeIcon key={badge.id} badge={badge.badge} size="md" />
                  ))}
                  {badges.length > 8 && <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center text-xs text-gray-400">+{badges.length - 8}</div>}
                </div>
              </div>
            )}

            {profile.show_badges && challengeBadges.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-gray-400 mb-2 flex items-center gap-2">
                  <Swords className="w-4 h-4" /> Challenge Badges ({challengeBadges.length})
                </h4>
                <div className="flex flex-wrap gap-2">
                  {challengeBadges.map(cb => cb.badge && <ChallengeBadgeIcon key={cb.id} badge={cb.badge} size="md" />)}
                </div>
              </div>
            )}

            {profile.show_badges && unlockedAchievements.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-gray-400 mb-2 flex items-center gap-2">
                  <Target className="w-4 h-4" /> Achievements ({unlockedAchievements.length})
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {unlockedAchievements.slice(0, 6).map(ach => <AchievementCard key={ach.achievement.id} achievement={ach} compact />)}
                </div>
              </div>
            )}

            {onSendMessage && (
              <Button onClick={onSendMessage} className="w-full bg-gradient-to-r from-purple-600 to-pink-600">Send Encouragement</Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default UserProfileViewer;
