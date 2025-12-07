import React from 'react';
import { Trophy, Crown, Medal, Award, Calendar, Users, Share2, Flame } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ChallengeHistoryItem } from '@/services/challengeHistoryService';
import ChallengeBadgeIcon from './ChallengeBadgeIcon';

interface Props {
  item: ChallengeHistoryItem;
  onShare: (item: ChallengeHistoryItem) => void;
  onViewDetails: (item: ChallengeHistoryItem) => void;
}

const ChallengeHistoryCard: React.FC<Props> = ({ item, onShare, onViewDetails }) => {
  const { challenge, participation, participants, userRank, badges } = item;
  const isWinner = userRank === 1;
  const completedDate = participation.completed_at 
    ? new Date(participation.completed_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : 'Unknown';

  const getRankIcon = () => {
    if (userRank === 1) return <Crown className="w-5 h-5 text-yellow-400" />;
    if (userRank === 2) return <Medal className="w-5 h-5 text-gray-300" />;
    if (userRank === 3) return <Award className="w-5 h-5 text-amber-600" />;
    return <span className="text-sm font-bold text-gray-400">#{userRank}</span>;
  };

  const getRankBg = () => {
    if (userRank === 1) return 'from-yellow-500/20 to-orange-500/10 border-yellow-500/40';
    if (userRank === 2) return 'from-gray-400/20 to-gray-500/10 border-gray-400/40';
    if (userRank === 3) return 'from-amber-600/20 to-amber-700/10 border-amber-600/40';
    return 'from-purple-500/10 to-purple-600/5 border-purple-500/30';
  };

  const typeLabels: Record<string, string> = { streak: 'Streak', total: 'Total', daily: 'Daily' };

  return (
    <div className={`bg-gradient-to-br ${getRankBg()} border rounded-xl p-4`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            {isWinner && <Crown className="w-4 h-4 text-yellow-400" />}
            <h3 className="font-medium text-white truncate">{challenge.title}</h3>
          </div>
          <div className="flex items-center gap-3 text-xs text-gray-400">
            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{completedDate}</span>
            <span className="flex items-center gap-1"><Users className="w-3 h-3" />{participants.length}</span>
            <span className="bg-purple-500/30 px-2 py-0.5 rounded text-purple-300">{typeLabels[challenge.challenge_type]}</span>
          </div>
        </div>
        <div className="flex items-center justify-center w-10 h-10 bg-black/30 rounded-full">
          {getRankIcon()}
        </div>
      </div>

      <div className="flex items-center gap-4 mb-3 text-sm">
        <div className="flex items-center gap-1 text-orange-400">
          <Flame className="w-4 h-4" />
          <span>{participation.current_streak} streak</span>
        </div>
        <div className="flex items-center gap-1 text-emerald-400">
          <Trophy className="w-4 h-4" />
          <span>{participation.total_completed} completed</span>
        </div>
      </div>

      {badges.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {badges.map(b => b.badge && (
            <ChallengeBadgeIcon key={b.id} badge={b.badge} size="sm" />
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 mb-3">
        <div className="flex -space-x-2">
          {participants.slice(0, 4).map((p) => (
            <Avatar key={p.id} className="w-6 h-6 border-2 border-[#0f1424]">
              <AvatarFallback className="bg-purple-600 text-[10px]">{p.display_name?.slice(0, 2)}</AvatarFallback>
            </Avatar>
          ))}
        </div>
        {participants.length > 4 && <span className="text-xs text-gray-500">+{participants.length - 4}</span>}
      </div>

      <div className="flex gap-2">
        <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => onViewDetails(item)}>View Details</Button>
        <Button size="sm" className="bg-[#D4AF37] hover:bg-[#B8962E] text-black text-xs" onClick={() => onShare(item)}>
          <Share2 className="w-3 h-3 mr-1" />Share
        </Button>
      </div>
    </div>
  );
};

export default ChallengeHistoryCard;
