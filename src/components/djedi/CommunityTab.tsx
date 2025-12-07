import React, { useState, useEffect } from 'react';
import { Users, MessageCircle, Settings, Globe, Swords, Plus, Check, X, History, Trophy } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import CommunityLeaderboard from './CommunityLeaderboard';
import FriendsList from './FriendsList';
import EncouragementModal from './EncouragementModal';
import UserProfileViewer from './UserProfileViewer';
import MessagesInbox from './MessagesInbox';
import CommunityProfileSettings from './CommunityProfileSettings';
import ChallengeCard from './ChallengeCard';
import ChallengeCreationForm from './ChallengeCreationForm';
import ChallengeDetail from './ChallengeDetail';
import ChallengeCelebrationModal from './ChallengeCelebrationModal';
import ChallengeHistory from './ChallengeHistory';
import GlobalChallengeLeaderboard from './GlobalChallengeLeaderboard';
import ActivityFeed from './ActivityFeed';
import { getOrCreateProfile, CommunityProfile } from '@/services/communityService';
import { getUnreadCount } from '@/services/messagesService';
import { getUserChallenges, getPublicChallenges, GroupChallenge, joinChallenge, getUserParticipation, ChallengeParticipant } from '@/services/challengeService';
import { getPendingInvites, respondToInvite, getParticipants, ChallengeInvite, markCelebrated, getCompletedUncelebrated } from '@/services/challengeService2';
import { checkAndAwardChallengeBadges, EarnedChallengeBadge } from '@/services/challengeBadgeService';
import { checkAndUnlockAchievements } from '@/services/challengeAchievementsService2';



const CommunityTab: React.FC = () => {
  const { user, profile } = useAuth();
  const [communityProfile, setCommunityProfile] = useState<CommunityProfile | null>(null);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [showMessages, setShowMessages] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showCreateChallenge, setShowCreateChallenge] = useState(false);
  const [showChallengeHistory, setShowChallengeHistory] = useState(false);
  const [showGlobalLeaderboard, setShowGlobalLeaderboard] = useState(false);
  const [selectedChallenge, setSelectedChallenge] = useState<GroupChallenge | null>(null);
  const [myChallenges, setMyChallenges] = useState<GroupChallenge[]>([]);
  const [publicChallenges, setPublicChallenges] = useState<GroupChallenge[]>([]);
  const [challengeInvites, setChallengeInvites] = useState<ChallengeInvite[]>([]);
  const [participantCounts, setParticipantCounts] = useState<Record<string, number>>({});
  const [userProgress, setUserProgress] = useState<Record<string, ChallengeParticipant>>({});
  const [encourageModal, setEncourageModal] = useState<{ open: boolean; userId: string; name: string }>({ open: false, userId: '', name: '' });
  const [viewProfile, setViewProfile] = useState<{ open: boolean; userId: string }>({ open: false, userId: '' });
  const [celebrationData, setCelebrationData] = useState<{ challenge: GroupChallenge; participants: ChallengeParticipant[]; badges: EarnedChallengeBadge[] } | null>(null);


  useEffect(() => {
    if (user) {
      loadCommunityProfile();
      loadUnreadCount();
      loadChallenges();
      checkForCelebrations();
    }
  }, [user]);

  const loadCommunityProfile = async () => {
    if (!user) return;
    const p = await getOrCreateProfile(user.id, profile?.spiritual_name || profile?.full_name);
    setCommunityProfile(p);
  };

  const loadUnreadCount = async () => {
    if (!user) return;
    const count = await getUnreadCount(user.id);
    setUnreadMessages(count);
  };

  const checkForCelebrations = async () => {
    if (!user) return;
    const uncelebrated = await getCompletedUncelebrated(user.id);
    if (uncelebrated.length > 0) {
      const first = uncelebrated[0];
      triggerCelebration(first.challenge);
    }
  };

  const loadChallenges = async () => {
    if (!user) return;
    const [my, pub, invites] = await Promise.all([
      getUserChallenges(user.id),
      getPublicChallenges(),
      getPendingInvites(user.id)
    ]);
    setMyChallenges(my);
    setPublicChallenges(pub.filter(p => !my.some(m => m.id === p.id)));
    setChallengeInvites(invites);
    
    const counts: Record<string, number> = {};
    const progress: Record<string, ChallengeParticipant> = {};
    for (const c of [...my, ...pub]) {
      const participants = await getParticipants(c.id);
      counts[c.id] = participants.length;
      const userPart = await getUserParticipation(c.id, user.id);
      if (userPart) progress[c.id] = userPart;
    }
    setParticipantCounts(counts);
    setUserProgress(progress);
  };

  const triggerCelebration = async (challenge: GroupChallenge) => {
    if (!user) return;
    const participants = await getParticipants(challenge.id);
    const isWinner = participants[0]?.user_id === user.id;
    const isHost = challenge.creator_id === user.id;
    const challengeDays = Math.ceil((new Date(challenge.end_date).getTime() - new Date(challenge.start_date).getTime()) / 86400000);
    const badges = await checkAndAwardChallengeBadges(user.id, challenge.id, challengeDays, isWinner, isHost);
    setCelebrationData({ challenge, participants, badges });
  };

  const handleCloseCelebration = async () => {
    if (celebrationData && user) {
      await markCelebrated(celebrationData.challenge.id, user.id);
      setCelebrationData(null);
      loadChallenges();
    }
  };

  const handleRespondToInvite = async (invite: ChallengeInvite, accept: boolean) => {
    await respondToInvite(invite.id, accept, invite.challenge_id, user!.id);
    loadChallenges();
  };

  const handleJoinPublic = async (challengeId: string) => {
    await joinChallenge(challengeId, user!.id);
    loadChallenges();
  };

  if (!user) {
    return (
      <div className="pb-24 px-4 pt-6">
        <div className="text-center py-12">
          <Users className="w-16 h-16 mx-auto text-gray-600 mb-4" />
          <h2 className="text-xl font-medium mb-2">Join the Community</h2>
          <p className="text-gray-500 mb-4">Sign in to connect with other practitioners</p>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-24 px-4 pt-6 space-y-4">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-xl font-light flex items-center gap-2">
          <Globe className="w-5 h-5 text-[#D4AF37]" />Community
        </h1>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="relative" onClick={() => setShowMessages(true)}>
            <MessageCircle className="w-5 h-5" />
            {unreadMessages > 0 && <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center bg-pink-500">{unreadMessages}</Badge>}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setShowSettings(true)}><Settings className="w-5 h-5" /></Button>
        </div>
      </div>

      {communityProfile && (
        <Card className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border-purple-500/20">
          <CardContent className="py-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">{communityProfile.display_name}</p>
                <p className="text-xs text-gray-400">{communityProfile.is_public ? 'Public Profile' : 'Private Profile'}</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-purple-400">{communityProfile.total_rituals}</p>
                <p className="text-xs text-gray-500">Total Rituals</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Activity Feed - Real-time updates from friends */}
      <ActivityFeed 
        userId={user.id} 
        onSendMessage={(id, name) => setEncourageModal({ open: true, userId: id, name })} 
        onViewProfile={(id) => setViewProfile({ open: true, userId: id })} 
      />


      {challengeInvites.length > 0 && (
        <Card className="bg-yellow-500/10 border-yellow-500/30">
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Swords className="w-4 h-4" />Challenge Invites</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {challengeInvites.map(invite => (
              <div key={invite.id} className="flex items-center justify-between p-2 bg-gray-800/50 rounded-lg">
                <div>
                  <p className="font-medium text-sm">{invite.challenge?.title}</p>
                  <p className="text-xs text-gray-400">{invite.challenge?.target_value} {invite.challenge?.challenge_type === 'streak' ? 'day streak' : 'rituals'}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-green-500" onClick={() => handleRespondToInvite(invite, true)}><Check className="w-4 h-4" /></Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-red-500" onClick={() => handleRespondToInvite(invite, false)}><X className="w-4 h-4" /></Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card className="bg-gray-900/50 border-gray-800">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2"><Swords className="w-5 h-5 text-orange-400" />My Challenges</CardTitle>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => setShowChallengeHistory(true)}><History className="w-4 h-4 mr-1" />History</Button>
              <Button size="sm" onClick={() => setShowCreateChallenge(true)}><Plus className="w-4 h-4 mr-1" />Create</Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {myChallenges.length === 0 ? (
            <p className="text-center text-gray-500 py-4 text-sm">No active challenges. Create one or join a public challenge!</p>
          ) : (
            myChallenges.map(c => (
              <ChallengeCard 
                key={c.id} 
                challenge={c} 
                participantCount={participantCounts[c.id] || 0} 
                userProgress={userProgress[c.id]} 
                isJoined 
                onView={() => setSelectedChallenge(c)} 
                onCelebrate={() => triggerCelebration(c)}
              />
            ))
          )}
        </CardContent>
      </Card>


      {publicChallenges.length > 0 && (
        <Card className="bg-gray-900/50 border-gray-800">
          <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2"><Globe className="w-5 h-5 text-blue-400" />Public Challenges</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {publicChallenges.map(c => <ChallengeCard key={c.id} challenge={c} participantCount={participantCounts[c.id] || 0} onView={() => setSelectedChallenge(c)} onJoin={() => handleJoinPublic(c.id)} />)}
          </CardContent>
        </Card>
      )}

      {/* Global Challenge Leaderboard Card */}
      <Card className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border-yellow-500/20 cursor-pointer hover:border-yellow-500/40 transition-colors" onClick={() => setShowGlobalLeaderboard(true)}>
        <CardContent className="py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center">
                <Trophy className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-medium">Global Challenge Leaderboard</p>
                <p className="text-xs text-gray-400">See top performers across all challenges</p>
              </div>
            </div>
            <Button size="sm" variant="outline" className="border-yellow-500/50 text-yellow-500 hover:bg-yellow-500/10">
              View Rankings
            </Button>
          </div>
        </CardContent>
      </Card>

      <CommunityLeaderboard currentUserId={user.id} onViewProfile={(id) => setViewProfile({ open: true, userId: id })} />
      <FriendsList userId={user.id} onSendMessage={(id, name) => setEncourageModal({ open: true, userId: id, name })} onViewProfile={(id) => setViewProfile({ open: true, userId: id })} />

      <EncouragementModal isOpen={encourageModal.open} onClose={() => setEncourageModal({ open: false, userId: '', name: '' })} senderId={user.id} recipientId={encourageModal.userId} recipientName={encourageModal.name} />
      <UserProfileViewer isOpen={viewProfile.open} onClose={() => setViewProfile({ open: false, userId: '' })} userId={viewProfile.userId} onSendMessage={() => { setViewProfile({ open: false, userId: '' }); setEncourageModal({ open: true, userId: viewProfile.userId, name: 'Practitioner' }); }} />
      {showMessages && <MessagesInbox userId={user.id} onClose={() => { setShowMessages(false); loadUnreadCount(); }} />}
      {showSettings && <CommunityProfileSettings profile={communityProfile} onClose={() => setShowSettings(false)} onUpdate={loadCommunityProfile} />}
      {showCreateChallenge && <ChallengeCreationForm userId={user.id} onClose={() => setShowCreateChallenge(false)} onCreated={loadChallenges} />}
      {showChallengeHistory && <ChallengeHistory isOpen={showChallengeHistory} onClose={() => setShowChallengeHistory(false)} />}
      {showGlobalLeaderboard && <GlobalChallengeLeaderboard isOpen={showGlobalLeaderboard} onClose={() => setShowGlobalLeaderboard(false)} onViewProfile={(id) => { setShowGlobalLeaderboard(false); setViewProfile({ open: true, userId: id }); }} />}
      {selectedChallenge && <ChallengeDetail challenge={selectedChallenge} userId={user.id} onClose={() => setSelectedChallenge(null)} onUpdate={loadChallenges} />}
      {celebrationData && (
        <ChallengeCelebrationModal
          isOpen={true}
          onClose={handleCloseCelebration}
          challenge={celebrationData.challenge}
          participants={celebrationData.participants}
          userId={user.id}
          newBadges={celebrationData.badges}
        />
      )}
    </div>
  );
};

export default CommunityTab;
