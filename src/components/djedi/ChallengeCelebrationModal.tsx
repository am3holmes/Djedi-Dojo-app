import React, { useState, useEffect } from 'react';
import { Trophy, Crown, Medal, Award, Star, Share2, X, Sparkles, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import Confetti from './Confetti';
import ChallengeBadgeIcon from './ChallengeBadgeIcon';
import { GroupChallenge, ChallengeParticipant } from '@/services/challengeService';
import { EarnedChallengeBadge } from '@/services/challengeBadgeService';
import { CHALLENGE_ACHIEVEMENTS, getAchievementById } from '@/services/challengeAchievementsService';
import { shareToTwitter, shareToFacebook, copyToClipboard } from '@/services/socialSharingService';
import { toast } from '@/components/ui/use-toast';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  challenge: GroupChallenge;
  participants: ChallengeParticipant[];
  userId: string;
  newBadges: EarnedChallengeBadge[];
  newAchievements?: string[];
}

const ChallengeCelebrationModal: React.FC<Props> = ({ isOpen, onClose, challenge, participants, userId, newBadges, newAchievements = [] }) => {
  const [showConfetti, setShowConfetti] = useState(false);
  const userRank = participants.findIndex(p => p.user_id === userId) + 1;
  const userParticipant = participants.find(p => p.user_id === userId);
  const isWinner = userRank === 1;

  useEffect(() => {
    if (isOpen) { setShowConfetti(true); setTimeout(() => setShowConfetti(false), 5000); }
  }, [isOpen]);

  if (!isOpen) return null;

  const shareText = isWinner
    ? `I won the "${challenge.title}" challenge! Completed ${userParticipant?.total_completed} rituals. #DjediDojo`
    : `I completed the "${challenge.title}" challenge! Finished #${userRank}. #DjediDojo`;

  const handleShare = (platform: string) => {
    const data = { title: 'Challenge Complete!', text: shareText, hashtags: ['DjediDojo', 'Challenge'] };
    if (platform === 'twitter') shareToTwitter(data);
    else if (platform === 'facebook') shareToFacebook(data);
    else { copyToClipboard(shareText); toast({ title: 'Copied!' }); }
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Crown className="w-5 h-5 text-yellow-400" />;
    if (rank === 2) return <Medal className="w-5 h-5 text-gray-300" />;
    if (rank === 3) return <Award className="w-5 h-5 text-amber-600" />;
    return <span className="text-sm text-gray-400">#{rank}</span>;
  };

  const unlockedAchievements = newAchievements.map(id => getAchievementById(id)).filter(Boolean);

  return (
    <>
      <Confetti isActive={showConfetti} particleCount={150} duration={5000} />
      <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
        <div className="bg-gradient-to-b from-[#1a1f35] to-[#0f1424] border border-[#D4AF37]/40 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto animate-scale-in">
          <div className="relative p-6 text-center border-b border-[#D4AF37]/20 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-yellow-500/10 via-orange-500/10 to-yellow-500/10 animate-shimmer" />
            <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white z-10"><X size={20} /></button>
            <div className="relative w-20 h-20 mx-auto mb-3">
              <div className="absolute inset-0 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full animate-pulse-glow" />
              <div className="relative w-full h-full bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
                {isWinner ? <Crown className="w-10 h-10 text-white" /> : <Trophy className="w-10 h-10 text-white" />}
              </div>
            </div>
            <h2 className="text-xl font-bold text-[#D4AF37] mb-1">{isWinner ? 'You Won!' : 'Challenge Complete!'}</h2>
            <p className="text-gray-400 text-sm">{challenge.title}</p>
          </div>

          <div className="p-4 space-y-3">
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-3 text-center">
              <div className="flex items-center justify-center gap-2">
                {getRankIcon(userRank)}
                <span className="text-2xl font-bold">#{userRank}</span>
              </div>
              <p className="text-xs text-purple-400">{userParticipant?.total_completed} rituals</p>
            </div>

            {newBadges.length > 0 && (
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-3">
                <p className="text-xs font-medium text-yellow-400 mb-2 flex items-center gap-1"><Sparkles className="w-3 h-3" />New Badges!</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {newBadges.map(b => b.badge && (
                    <div key={b.id} className="flex flex-col items-center">
                      <ChallengeBadgeIcon badge={b.badge} size="md" showTooltip={false} />
                      <p className="text-[10px] mt-1 text-center max-w-[60px] truncate">{b.badge.name}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {unlockedAchievements.length > 0 && (
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3">
                <p className="text-xs font-medium text-emerald-400 mb-2 flex items-center gap-1"><Target className="w-3 h-3" />Achievements Unlocked!</p>
                <div className="space-y-2">
                  {unlockedAchievements.map(ach => ach && (
                    <div key={ach.id} className="flex items-center gap-2 bg-emerald-500/10 rounded-lg p-2">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500/30 to-emerald-600/20 flex items-center justify-center">
                        <Star className="w-4 h-4 text-emerald-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">{ach.name}</p>
                        <p className="text-[10px] text-gray-400">{ach.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="text-xs font-medium mb-2 flex items-center gap-1"><Trophy className="w-3 h-3 text-yellow-400" />Rankings</p>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {participants.slice(0, 5).map((p, i) => (
                  <div key={p.id} className={`flex items-center gap-2 p-1.5 rounded-lg text-sm ${p.user_id === userId ? 'bg-purple-500/20 border border-purple-500/40' : 'bg-gray-800/30'}`}>
                    <div className="w-5">{getRankIcon(i + 1)}</div>
                    <Avatar className="w-6 h-6"><AvatarFallback className="bg-purple-600 text-[10px]">{p.display_name?.slice(0, 2)}</AvatarFallback></Avatar>
                    <span className="flex-1 truncate text-xs">{p.display_name}{p.user_id === userId && ' (You)'}</span>
                    <span className="text-[10px] text-gray-400">{p.total_completed}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-1">
              <p className="text-xs text-gray-400 mb-2 text-center">Share</p>
              <div className="flex gap-2">
                <Button size="sm" className="flex-1 bg-[#1DA1F2] hover:bg-[#1a8cd8] text-xs" onClick={() => handleShare('twitter')}>Twitter</Button>
                <Button size="sm" className="flex-1 bg-[#4267B2] hover:bg-[#365899] text-xs" onClick={() => handleShare('facebook')}>Facebook</Button>
                <Button size="sm" variant="outline" onClick={() => handleShare('copy')}><Share2 className="w-3 h-3" /></Button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        .animate-scale-in{animation:scaleIn .3s ease-out}
        .animate-pulse-glow{animation:pulseGlow 2s infinite}
        .animate-shimmer{animation:shimmer 3s infinite;background-size:200% 100%}
        @keyframes scaleIn{from{transform:scale(.8);opacity:0}to{transform:scale(1);opacity:1}}
        @keyframes pulseGlow{0%,100%{box-shadow:0 0 20px rgba(251,191,36,0.4)}50%{box-shadow:0 0 40px rgba(251,191,36,0.6)}}
        @keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
      `}</style>
    </>
  );
};

export default ChallengeCelebrationModal;
