import React, { useState, useEffect } from 'react';
import { X, Trophy, Users, Target, Calendar, Flame, UserPlus, Crown, Medal, Award, PartyPopper, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { GroupChallenge, joinChallenge, leaveChallenge, ChallengeParticipant } from '@/services/challengeService';
import { getParticipants, sendChallengeInvite, markCelebrated } from '@/services/challengeService2';
import { getFriends } from '@/services/friendsService';
import { checkAndAwardChallengeBadges, EarnedChallengeBadge } from '@/services/challengeBadgeService';
import { checkAndUnlockAchievements } from '@/services/challengeAchievementsService2';
import { createActivity } from '@/services/activityFeedService';
import ChallengeCelebrationModal from './ChallengeCelebrationModal';


interface Props {
  challenge: GroupChallenge;
  userId: string;
  onClose: () => void;
  onUpdate: () => void;
}

const ChallengeDetail: React.FC<Props> = ({ challenge, userId, onClose, onUpdate }) => {
  const [participants, setParticipants] = useState<ChallengeParticipant[]>([]);
  const [friends, setFriends] = useState<any[]>([]);
  const [showInvite, setShowInvite] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showCelebration, setShowCelebration] = useState(false);
  const [newBadges, setNewBadges] = useState<EarnedChallengeBadge[]>([]);
  const [newAchievements, setNewAchievements] = useState<string[]>([]);

  const userParticipant = participants.find(p => p.user_id === userId);
  const isJoined = !!userParticipant;
  const isCreator = challenge.creator_id === userId;
  const progressPercent = userParticipant ? (userParticipant.total_completed / challenge.target_value) * 100 : 0;
  const canCelebrate = userParticipant?.completed_challenge && !userParticipant?.celebrated;

  useEffect(() => { loadData(); }, [challenge.id]);

  const loadData = async () => {
    setLoading(true);
    const [p, f] = await Promise.all([getParticipants(challenge.id), getFriends(userId)]);
    setParticipants(p);
    setFriends(f.filter(fr => !p.some(part => part.user_id === (fr.requester_id === userId ? fr.addressee_id : fr.requester_id))));
    setLoading(false);
  };

  const handleJoin = async () => {
    await joinChallenge(challenge.id, userId);
    // Create activity for joining challenge
    await createActivity(
      userId,
      'challenge_joined',
      `Joined "${challenge.title}" challenge`,
      `Competing with ${participants.length + 1} participants`,
      { challengeId: challenge.id, challengeName: challenge.title }
    );
    loadData(); onUpdate();
  };


  const handleLeave = async () => {
    if (isCreator) return;
    await leaveChallenge(challenge.id, userId);
    loadData(); onUpdate();
  };

  const handleInvite = async (friendId: string) => {
    await sendChallengeInvite(challenge.id, userId, friendId);
    setFriends(prev => prev.filter(f => (f.requester_id === userId ? f.addressee_id : f.requester_id) !== friendId));
  };

  const handleCelebrate = async () => {
    const isWinner = participants[0]?.user_id === userId;
    const isHost = challenge.creator_id === userId;
    const days = Math.ceil((new Date(challenge.end_date).getTime() - new Date(challenge.start_date).getTime()) / 86400000);
    const [badges, achievements] = await Promise.all([
      checkAndAwardChallengeBadges(userId, challenge.id, days, isWinner, isHost),
      checkAndUnlockAchievements(userId)
    ]);
    setNewBadges(badges);
    setNewAchievements(achievements);
    
    // Create activity for challenge win/completion
    const userRank = participants.findIndex(p => p.user_id === userId) + 1;
    if (isWinner) {
      await createActivity(
        userId,
        'challenge_won',
        `Won "${challenge.title}" challenge!`,
        `Finished 1st place out of ${participants.length} participants`,
        { challengeId: challenge.id, challengeName: challenge.title, rank: 1, participants: participants.length }
      );
    }
    
    // Create activity for achievements unlocked
    if (achievements.length > 0) {
      for (const achId of achievements) {
        await createActivity(
          userId,
          'achievement_unlocked',
          `Unlocked new achievement!`,
          `Earned a challenge achievement`,
          { achievementId: achId }
        );
      }
    }
    
    setShowCelebration(true);
  };

  const handleCloseCelebration = async () => {
    await markCelebrated(challenge.id, userId);
    setShowCelebration(false);
    loadData(); onUpdate();
  };



  const getRankIcon = (index: number) => {
    if (index === 0) return <Crown className="w-4 h-4 text-yellow-400" />;
    if (index === 1) return <Medal className="w-4 h-4 text-gray-400" />;
    if (index === 2) return <Award className="w-4 h-4 text-amber-600" />;
    return <span className="text-xs text-gray-500">#{index + 1}</span>;
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
        <div className="bg-gray-900 rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
          <div className="sticky top-0 bg-gray-900 border-b border-gray-800 p-4 flex items-center justify-between">
            <h2 className="font-semibold flex items-center gap-2"><Trophy className="w-5 h-5 text-yellow-400" />{challenge.title}</h2>
            <Button variant="ghost" size="icon" onClick={onClose}><X className="w-5 h-5" /></Button>
          </div>

          <div className="p-4 space-y-4">
            {challenge.description && <p className="text-sm text-gray-400">{challenge.description}</p>}

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-gray-800/50 rounded-lg p-3">
                <Target className="w-5 h-5 mx-auto text-purple-400 mb-1" />
                <p className="text-lg font-bold">{challenge.target_value}</p>
                <p className="text-xs text-gray-500">{challenge.challenge_type === 'streak' ? 'Days' : 'Rituals'}</p>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-3">
                <Users className="w-5 h-5 mx-auto text-blue-400 mb-1" />
                <p className="text-lg font-bold">{participants.length}</p>
                <p className="text-xs text-gray-500">Participants</p>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-3">
                <Calendar className="w-5 h-5 mx-auto text-green-400 mb-1" />
                <p className="text-lg font-bold">{Math.max(0, Math.ceil((new Date(challenge.end_date).getTime() - Date.now()) / 86400000))}</p>
                <p className="text-xs text-gray-500">Days Left</p>
              </div>
            </div>

            {isJoined && userParticipant && (
              <div className={`rounded-lg p-4 ${canCelebrate ? 'bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-500/40' : 'bg-purple-500/10 border border-purple-500/30'}`}>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium">Your Progress</span>
                  {userParticipant.completed_challenge && <Badge className="bg-yellow-500/20 text-yellow-400"><PartyPopper className="w-3 h-3 mr-1" />Completed!</Badge>}
                </div>
                <Progress value={Math.min(progressPercent, 100)} className="h-3 mb-2" />
                <div className="flex justify-between text-xs text-gray-400">
                  <span>{userParticipant.total_completed} / {challenge.target_value}</span>
                  {challenge.challenge_type === 'streak' && <span className="flex items-center gap-1"><Flame className="w-3 h-3 text-orange-400" />{userParticipant.current_streak} day streak</span>}
                </div>
                {canCelebrate && (
                  <Button className="w-full mt-3 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600" onClick={handleCelebrate}>
                    <PartyPopper className="w-4 h-4 mr-2" />Celebrate Your Achievement!
                  </Button>
                )}
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium flex items-center gap-2"><Users className="w-4 h-4" />Leaderboard</h3>
                {isJoined && <Button size="sm" variant="outline" onClick={() => setShowInvite(!showInvite)}><UserPlus className="w-4 h-4 mr-1" />Invite</Button>}
              </div>
              
              {showInvite && friends.length > 0 && (
                <div className="mb-3 p-3 bg-gray-800/50 rounded-lg space-y-2">
                  <p className="text-xs text-gray-400">Invite Friends</p>
                  {friends.slice(0, 5).map(f => {
                    const friendId = f.requester_id === userId ? f.addressee_id : f.requester_id;
                    return (
                      <div key={f.id} className="flex items-center justify-between">
                        <span className="text-sm">{f.profile?.display_name}</span>
                        <Button size="sm" variant="ghost" onClick={() => handleInvite(friendId)}>Invite</Button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="space-y-2">
                {participants.map((p, i) => (
                  <div key={p.id} className={`flex items-center gap-3 p-2 rounded-lg ${p.user_id === userId ? 'bg-purple-500/10 border border-purple-500/30' : 'bg-gray-800/30'}`}>
                    <div className="w-6 flex justify-center">{getRankIcon(i)}</div>
                    <Avatar className="w-8 h-8"><AvatarFallback className="bg-purple-600 text-xs">{p.display_name?.slice(0, 2)}</AvatarFallback></Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{p.display_name}{p.user_id === userId && ' (You)'}</p>
                      <p className="text-xs text-gray-500">{p.total_completed} completed</p>
                    </div>
                    {p.completed_challenge && <Trophy className="w-4 h-4 text-yellow-400" />}
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2">
              {!isJoined ? (
                <Button className="w-full bg-purple-600 hover:bg-purple-700" onClick={handleJoin}>Join Challenge</Button>
              ) : !isCreator && (
                <Button variant="outline" className="w-full text-red-400 border-red-400/30" onClick={handleLeave}>Leave Challenge</Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {showCelebration && (
        <ChallengeCelebrationModal
          isOpen={showCelebration}
          onClose={handleCloseCelebration}
          challenge={challenge}
          participants={participants}
          userId={userId}
          newBadges={newBadges}
          newAchievements={newAchievements}
        />
      )}

    </>
  );
};

export default ChallengeDetail;
