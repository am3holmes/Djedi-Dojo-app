import React from 'react';
import { Calendar, Users, Target, Trophy, Clock, Flame, PartyPopper } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { GroupChallenge } from '@/services/challengeService';

interface ChallengeCardProps {
  challenge: GroupChallenge;
  participantCount?: number;
  userProgress?: { current_streak: number; total_completed: number; completed_challenge: boolean; celebrated?: boolean };
  onView: () => void;
  onJoin?: () => void;
  onCelebrate?: () => void;
  isJoined?: boolean;
}


const ChallengeCard: React.FC<ChallengeCardProps> = ({
  challenge, participantCount = 0, userProgress, onView, onJoin, onCelebrate, isJoined
}) => {
  const startDate = new Date(challenge.start_date);
  const endDate = new Date(challenge.end_date);
  const today = new Date();
  const daysRemaining = Math.max(0, Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
  const progressPercent = userProgress ? (userProgress.total_completed / challenge.target_value) * 100 : 0;
  const isPending = today < startDate;
  const justCompleted = userProgress?.completed_challenge && !userProgress?.celebrated;

  const typeLabels: Record<string, string> = { streak: 'Streak Challenge', total: 'Total Rituals', daily: 'Daily Goal' };
  const typeColors: Record<string, string> = { streak: 'bg-orange-500/20 text-orange-400', total: 'bg-blue-500/20 text-blue-400', daily: 'bg-green-500/20 text-green-400' };

  return (
    <Card className={`bg-gradient-to-br from-gray-800/50 to-gray-900/50 border-gray-700 hover:border-purple-500/50 transition-all cursor-pointer ${justCompleted ? 'ring-2 ring-yellow-400/50 animate-pulse' : ''}`} onClick={onView}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <Badge className={typeColors[challenge.challenge_type]}>{typeLabels[challenge.challenge_type]}</Badge>
              {userProgress?.completed_challenge && <Badge className="bg-yellow-500/20 text-yellow-400"><Trophy className="w-3 h-3 mr-1" />Completed</Badge>}
            </div>
            <h3 className="font-semibold text-white">{challenge.title}</h3>
            {challenge.description && <p className="text-xs text-gray-400 mt-1 line-clamp-2">{challenge.description}</p>}
          </div>
          {justCompleted && (
            <Button size="sm" className="bg-gradient-to-r from-yellow-500 to-orange-500 animate-bounce" onClick={(e) => { e.stopPropagation(); onCelebrate?.(); }}>
              <PartyPopper className="w-4 h-4 mr-1" />Celebrate!
            </Button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs mb-3">
          <div className="flex items-center gap-1 text-gray-400">
            <Target className="w-3 h-3" />
            <span>{challenge.target_value} {challenge.challenge_type === 'streak' ? 'days' : 'rituals'}</span>
          </div>
          <div className="flex items-center gap-1 text-gray-400">
            <Users className="w-3 h-3" />
            <span>{participantCount} joined</span>
          </div>
          <div className="flex items-center gap-1 text-gray-400">
            <Clock className="w-3 h-3" />
            <span>{isPending ? `Starts in ${daysRemaining}d` : `${daysRemaining}d left`}</span>
          </div>
        </div>

        {isJoined && userProgress && (
          <div className="mb-3">
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-400">Your Progress</span>
              <span className="text-purple-400">{userProgress.total_completed}/{challenge.target_value}</span>
            </div>
            <Progress value={Math.min(progressPercent, 100)} className="h-2" />
            {challenge.challenge_type === 'streak' && (
              <div className="flex items-center gap-1 mt-1 text-xs text-orange-400">
                <Flame className="w-3 h-3" />
                <span>{userProgress.current_streak} day streak</span>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <Calendar className="w-3 h-3" />
            <span>{startDate.toLocaleDateString()} - {endDate.toLocaleDateString()}</span>
          </div>
          {!isJoined && onJoin && (
            <Button size="sm" onClick={(e) => { e.stopPropagation(); onJoin(); }} className="bg-purple-600 hover:bg-purple-700">Join</Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default ChallengeCard;
