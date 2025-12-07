import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Check, X, Search, MessageCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { getFriends, getPendingRequests, respondToFriendRequest, searchUsers, sendFriendRequest, FriendConnection } from '@/services/friendsService';
import { CommunityProfile } from '@/services/communityService';

interface Props {
  userId: string;
  onSendMessage?: (friendId: string, friendName: string) => void;
  onViewProfile?: (userId: string) => void;
}

const FriendsList: React.FC<Props> = ({ userId, onSendMessage, onViewProfile }) => {
  const [friends, setFriends] = useState<FriendConnection[]>([]);
  const [pending, setPending] = useState<FriendConnection[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CommunityProfile[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    loadFriends();
  }, [userId]);

  const loadFriends = async () => {
    const [f, p] = await Promise.all([getFriends(userId), getPendingRequests(userId)]);
    setFriends(f);
    setPending(p);
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    const results = await searchUsers(searchQuery, userId);
    setSearchResults(results);
    setSearching(false);
  };

  const handleSendRequest = async (addresseeId: string) => {
    await sendFriendRequest(userId, addresseeId);
    setSearchResults(prev => prev.filter(u => u.user_id !== addresseeId));
  };

  const handleRespond = async (connectionId: string, accept: boolean) => {
    await respondToFriendRequest(connectionId, accept);
    loadFriends();
  };

  return (
    <Card className="bg-gray-900/50 border-gray-800">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2">
          <Users className="w-5 h-5 text-blue-400" />
          Friends
          {pending.length > 0 && <Badge variant="destructive" className="ml-2">{pending.length}</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search */}
        <div className="flex gap-2">
          <Input
            placeholder="Find practitioners..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className="bg-gray-800/50 border-gray-700"
          />
          <Button onClick={handleSearch} size="icon" variant="outline" disabled={searching}>
            <Search className="w-4 h-4" />
          </Button>
        </div>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div className="space-y-2 p-3 bg-gray-800/30 rounded-lg">
            <p className="text-xs text-gray-400 mb-2">Search Results</p>
            {searchResults.map(user => (
              <div key={user.user_id} className="flex items-center gap-3">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={user.avatar_url} />
                  <AvatarFallback className="bg-blue-600 text-xs">{user.display_name.slice(0, 2)}</AvatarFallback>
                </Avatar>
                <span className="flex-1 text-sm">{user.display_name}</span>
                <Button size="sm" variant="outline" onClick={() => handleSendRequest(user.user_id)}>
                  <UserPlus className="w-4 h-4 mr-1" /> Add
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Pending Requests */}
        {pending.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs text-gray-400">Pending Requests</p>
            {pending.map(req => (
              <div key={req.id} className="flex items-center gap-3 p-2 bg-yellow-500/10 rounded-lg">
                <Avatar className="w-8 h-8">
                  <AvatarFallback className="bg-yellow-600 text-xs">{req.profile?.display_name?.slice(0, 2) || '??'}</AvatarFallback>
                </Avatar>
                <span className="flex-1 text-sm">{req.profile?.display_name || 'Unknown'}</span>
                <Button size="icon" variant="ghost" className="h-8 w-8 text-green-500" onClick={() => handleRespond(req.id, true)}>
                  <Check className="w-4 h-4" />
                </Button>
                <Button size="icon" variant="ghost" className="h-8 w-8 text-red-500" onClick={() => handleRespond(req.id, false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Friends List */}
        <div className="space-y-2">
          {friends.length === 0 ? (
            <p className="text-center text-gray-500 py-4 text-sm">No friends yet. Search to add some!</p>
          ) : (
            friends.map(friend => (
              <div key={friend.id} className="flex items-center gap-3 p-2 hover:bg-white/5 rounded-lg cursor-pointer" onClick={() => onViewProfile?.(friend.profile?.user_id || '')}>
                <Avatar className="w-10 h-10">
                  <AvatarImage src={friend.profile?.avatar_url} />
                  <AvatarFallback className="bg-purple-600">{friend.profile?.display_name?.slice(0, 2) || '??'}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="font-medium text-sm">{friend.profile?.display_name}</p>
                  <p className="text-xs text-gray-500">{friend.profile?.total_rituals || 0} rituals</p>
                </div>
                <Button size="icon" variant="ghost" onClick={(e) => { e.stopPropagation(); onSendMessage?.(friend.profile?.user_id || '', friend.profile?.display_name || ''); }}>
                  <MessageCircle className="w-4 h-4 text-blue-400" />
                </Button>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default FriendsList;
