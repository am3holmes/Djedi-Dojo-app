import React, { useState, useEffect } from 'react';
import { Trophy, Crown, Medal, Award, Users, Target, TrendingUp, Filter, X, Flame, Star } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { getFriends } from '@/services/friendsService';
import { getGlobalChallengeLeaderboard, getUserLeaderboardStats, GlobalLeaderboardEntry, UserLeaderboardStats } from '@/services/globalChallengeLeaderboardService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onViewProfile?: (userId: string) => void;
}

const GlobalChallengeLeaderboard: React.FC<Props> = ({ isOpen, onClose, onViewProfile }) => {
  const { user } = useAuth();
  const [period, setPeriod] = useState<'weekly' | 'monthly' | 'alltime'>('weekly');
  const [challengeType, setChallengeType] = useState<string>('all');
  const [friendsOnly, setFriendsOnly] = useState(false);
  const [entries, setEntries] = useState<GlobalLeaderboardEntry[]>([]);
  const [userStats, setUserStats] = useState<UserLeaderboardStats | null>(null);
  const [friendIds, setFriendIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen && user) loadFriends();
  }, [isOpen, user]);

  useEffect(() => {
    if (isOpen && user) loadLeaderboard();
  }, [isOpen, period, challengeType, friendsOnly, friendIds]);

  const loadFriends = async () => {
    if (!user) return;
    const friends = await getFriends(user.id);
    const ids = friends.map(f => f.requester_id === user.id ? f.addressee_id : f.requester_id);
    setFriendIds(ids);
  };

  const loadLeaderboard = async () => {
    if (!user) return;
    setLoading(true);
    const [data, stats] = await Promise.all([
      getGlobalChallengeLeaderboard({ period, challengeType: challengeType as any, friendsOnly }, user.id, friendIds),
      getUserLeaderboardStats(user.id, friendIds)
    ]);
    setEntries(data);
    setUserStats(stats);
    setLoading(false);
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Crown className="w-5 h-5 text-yellow-400" />;
    if (rank === 2) return <Medal className="w-5 h-5 text-gray-300" />;
    if (rank === 3) return <Medal className="w-5 h-5 text-amber-600" />;
    return <span className="w-5 text-center text-gray-500 font-bold">{rank}</span>;
  };

  const getRankBg = (rank: number) => {
    if (rank === 1) return 'bg-gradient-to-r from-yellow-500/20 to-amber-500/20 border-yellow-500/30';
    if (rank === 2) return 'bg-gradient-to-r from-gray-400/20 to-gray-500/20 border-gray-400/30';
    if (rank === 3) return 'bg-gradient-to-r from-amber-600/20 to-orange-600/20 border-amber-600/30';
    return 'bg-gray-800/50 border-gray-700/50';
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto bg-gray-900 border-gray-800">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-500" />
            Global Challenge Leaderboard
          </DialogTitle>
        </DialogHeader>

        {userStats && (
          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-lg p-3 text-center border border-purple-500/30">
              <Target className="w-4 h-4 mx-auto text-purple-400 mb-1" />
              <p className="text-lg font-bold">{userStats.totalWins}</p>
              <p className="text-xs text-gray-400">Wins</p>
            </div>
            <div className="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-lg p-3 text-center border border-blue-500/30">
              <TrendingUp className="w-4 h-4 mx-auto text-blue-400 mb-1" />
              <p className="text-lg font-bold">#{userStats.globalRank || '-'}</p>
              <p className="text-xs text-gray-400">Global Rank</p>
            </div>
            <div className="bg-gradient-to-br from-green-500/20 to-emerald-500/20 rounded-lg p-3 text-center border border-green-500/30">
              <Star className="w-4 h-4 mx-auto text-green-400 mb-1" />
              <p className="text-lg font-bold">{userStats.averageRanking.toFixed(1)}</p>
              <p className="text-xs text-gray-400">Avg Rank</p>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 mb-4">
          <Select value={challengeType} onValueChange={setChallengeType}>
            <SelectTrigger className="flex-1 bg-gray-800 border-gray-700">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Challenge Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="streak">Streak</SelectItem>
              <SelectItem value="total">Total</SelectItem>
              <SelectItem value="daily">Daily</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2 bg-gray-800 px-3 py-2 rounded-md border border-gray-700">
            <Users className="w-4 h-4 text-gray-400" />
            <Switch checked={friendsOnly} onCheckedChange={setFriendsOnly} />
          </div>
        </div>

        <Tabs value={period} onValueChange={(v) => setPeriod(v as any)}>
          <TabsList className="w-full bg-gray-800/50 mb-4">
            <TabsTrigger value="weekly" className="flex-1">Weekly</TabsTrigger>
            <TabsTrigger value="monthly" className="flex-1">Monthly</TabsTrigger>
            <TabsTrigger value="alltime" className="flex-1">All Time</TabsTrigger>
          </TabsList>

          {loading ? (
            <div className="py-12 text-center">
              <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-gray-500">Loading leaderboard...</p>
            </div>
          ) : entries.length === 0 ? (
            <div className="py-12 text-center">
              <Trophy className="w-12 h-12 mx-auto text-gray-600 mb-3" />
              <p className="text-gray-500">No challenge data yet</p>
              <p className="text-xs text-gray-600 mt-1">Complete challenges to appear here!</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {entries.map((entry) => (
                <LeaderboardRow key={entry.user_id} entry={entry} isCurrentUser={entry.user_id === user?.id} getRankIcon={getRankIcon} getRankBg={getRankBg} onViewProfile={onViewProfile} />
              ))}
            </div>
          )}
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

const LeaderboardRow: React.FC<{ entry: GlobalLeaderboardEntry; isCurrentUser: boolean; getRankIcon: (r: number) => React.ReactNode; getRankBg: (r: number) => string; onViewProfile?: (id: string) => void }> = ({ entry, isCurrentUser, getRankIcon, getRankBg, onViewProfile }) => (
  <div onClick={() => onViewProfile?.(entry.user_id)} className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all border ${isCurrentUser ? 'ring-2 ring-purple-500' : ''} ${getRankBg(entry.rank)} hover:scale-[1.02]`}>
    <div className="w-8 flex justify-center">{getRankIcon(entry.rank)}</div>
    <Avatar className="w-10 h-10 border-2 border-gray-700">
      <AvatarImage src={entry.avatar_url} />
      <AvatarFallback className="bg-purple-600">{entry.display_name.slice(0, 2).toUpperCase()}</AvatarFallback>
    </Avatar>
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2">
        <p className="font-medium truncate">{entry.display_name}</p>
        {entry.isFriend && <Badge variant="outline" className="text-xs px-1 py-0 border-blue-500 text-blue-400">Friend</Badge>}
      </div>
      <div className="flex items-center gap-3 text-xs text-gray-400">
        <span className="flex items-center gap-1"><Trophy className="w-3 h-3 text-yellow-500" />{entry.challenges_won} wins</span>
        <span className="flex items-center gap-1"><Flame className="w-3 h-3 text-orange-500" />{entry.best_streak} streak</span>
      </div>
    </div>
    <div className="text-right">
      <p className="font-bold text-purple-400">{entry.challenges_participated}</p>
      <p className="text-xs text-gray-500">challenges</p>
    </div>
  </div>
);

export default GlobalChallengeLeaderboard;
