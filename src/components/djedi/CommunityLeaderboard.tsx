import React, { useState, useEffect } from 'react';
import { Trophy, Flame, Medal, Crown, Star } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getWeeklyLeaderboard, getMonthlyLeaderboard, getAllTimeLeaderboard } from '@/services/leaderboardService';
import { LeaderboardEntry } from '@/services/communityService';

interface Props {
  currentUserId?: string;
  onViewProfile?: (userId: string) => void;
}

const CommunityLeaderboard: React.FC<Props> = ({ currentUserId, onViewProfile }) => {
  const [weekly, setWeekly] = useState<LeaderboardEntry[]>([]);
  const [monthly, setMonthly] = useState<LeaderboardEntry[]>([]);
  const [allTime, setAllTime] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLeaderboards();
  }, []);

  const loadLeaderboards = async () => {
    setLoading(true);
    const [w, m, a] = await Promise.all([
      getWeeklyLeaderboard(),
      getMonthlyLeaderboard(),
      getAllTimeLeaderboard()
    ]);
    setWeekly(w);
    setMonthly(m);
    setAllTime(a);
    setLoading(false);
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Crown className="w-5 h-5 text-yellow-500" />;
    if (rank === 2) return <Medal className="w-5 h-5 text-gray-400" />;
    if (rank === 3) return <Medal className="w-5 h-5 text-amber-600" />;
    return <span className="w-5 text-center text-gray-500 font-medium">{rank}</span>;
  };

  const renderEntry = (entry: LeaderboardEntry, idx: number) => (
    <div
      key={entry.user_id}
      onClick={() => onViewProfile?.(entry.user_id)}
      className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
        entry.user_id === currentUserId ? 'bg-purple-500/20 border border-purple-500/30' : 'hover:bg-white/5'
      }`}
    >
      <div className="w-8 flex justify-center">{getRankIcon(entry.rank || idx + 1)}</div>
      <Avatar className="w-10 h-10">
        <AvatarImage src={entry.avatar_url} />
        <AvatarFallback className="bg-purple-600">{entry.display_name.slice(0, 2).toUpperCase()}</AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <p className="font-medium truncate">{entry.display_name}</p>
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <Flame className="w-3 h-3 text-orange-500" />
          <span>{entry.streak_days} day streak</span>
        </div>
      </div>
      <div className="text-right">
        <p className="font-bold text-purple-400">{entry.rituals_completed}</p>
        <p className="text-xs text-gray-500">rituals</p>
      </div>
    </div>
  );

  const renderList = (entries: LeaderboardEntry[]) => (
    <div className="space-y-2">
      {entries.length === 0 ? (
        <p className="text-center text-gray-500 py-8">No practitioners yet. Be the first!</p>
      ) : (
        entries.map((e, i) => renderEntry(e, i))
      )}
    </div>
  );

  return (
    <Card className="bg-gray-900/50 border-gray-800">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-yellow-500" />
          Leaderboard
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="weekly">
          <TabsList className="w-full bg-gray-800/50 mb-4">
            <TabsTrigger value="weekly" className="flex-1">Weekly</TabsTrigger>
            <TabsTrigger value="monthly" className="flex-1">Monthly</TabsTrigger>
            <TabsTrigger value="alltime" className="flex-1">All Time</TabsTrigger>
          </TabsList>
          {loading ? (
            <div className="py-8 text-center text-gray-500">Loading...</div>
          ) : (
            <>
              <TabsContent value="weekly">{renderList(weekly)}</TabsContent>
              <TabsContent value="monthly">{renderList(monthly)}</TabsContent>
              <TabsContent value="alltime">{renderList(allTime)}</TabsContent>
            </>
          )}
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default CommunityLeaderboard;
