import React, { useState, useEffect } from 'react';
import { History, Filter, Calendar, Trophy, X, Crown, Medal, Award, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { getCompletedChallenges, ChallengeHistoryItem, HistoryFilters } from '@/services/challengeHistoryService';
import ChallengeHistoryCard from './ChallengeHistoryCard';
import ChallengeCelebrationModal from './ChallengeCelebrationModal';
import { shareToTwitter, shareToFacebook, copyToClipboard } from '@/services/socialSharingService';
import { toast } from '@/components/ui/use-toast';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const ChallengeHistory: React.FC<Props> = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const [history, setHistory] = useState<ChallengeHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<HistoryFilters>({ challengeType: 'all' });
  const [showFilters, setShowFilters] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ChallengeHistoryItem | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [shareItem, setShareItem] = useState<ChallengeHistoryItem | null>(null);

  useEffect(() => {
    if (isOpen && user) loadHistory();
  }, [isOpen, user, filters]);

  const loadHistory = async () => {
    if (!user) return;
    setLoading(true);
    const data = await getCompletedChallenges(user.id, filters);
    setHistory(data);
    setLoading(false);
  };

  const handleShare = (item: ChallengeHistoryItem) => setShareItem(item);

  const doShare = (platform: string) => {
    if (!shareItem) return;
    const { challenge, userRank, participation } = shareItem;
    const text = userRank === 1
      ? `I won the "${challenge.title}" challenge! Completed ${participation.total_completed} rituals. #DjediDojo`
      : `I completed the "${challenge.title}" challenge! Ranked #${userRank} with ${participation.total_completed} rituals. #DjediDojo`;
    
    if (platform === 'twitter') shareToTwitter({ title: 'Challenge Complete!', text, hashtags: ['DjediDojo'] });
    else if (platform === 'facebook') shareToFacebook({ title: 'Challenge Complete!', text });
    else { copyToClipboard(text); toast({ title: 'Copied!' }); }
    setShareItem(null);
  };

  const handleViewDetails = (item: ChallengeHistoryItem) => {
    setSelectedItem(item);
    setShowCelebration(true);
  };

  if (!isOpen) return null;

  const stats = {
    total: history.length,
    wins: history.filter(h => h.userRank === 1).length,
    podiums: history.filter(h => h.userRank <= 3).length,
    totalRituals: history.reduce((sum, h) => sum + (h.participation.total_completed || 0), 0),
    totalBadges: history.reduce((sum, h) => sum + h.badges.length, 0)
  };


  return (
    <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
      <div className="bg-[#0f1424] border border-[#D4AF37]/30 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-[#D4AF37]/20">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-[#D4AF37]" />
            <h2 className="text-lg font-medium text-white">Challenge History</h2>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowFilters(!showFilters)}>
              <Filter className="w-4 h-4" />
            </Button>
            <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={20} /></button>
          </div>
        </div>

        {showFilters && (
          <div className="p-4 border-b border-gray-800 bg-[#1a1f35]/50 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Type</label>
                <Select value={filters.challengeType} onValueChange={(v: any) => setFilters({ ...filters, challengeType: v })}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="streak">Streak</SelectItem>
                    <SelectItem value="total">Total</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-1 block">From Date</label>
                <input type="date" value={filters.dateFrom || ''} onChange={e => setFilters({ ...filters, dateFrom: e.target.value || undefined })} className="w-full h-9 bg-[#1a1f35] border border-gray-700 rounded-md px-2 text-sm text-white" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-400 mb-1 block">To Date</label>
                <input type="date" value={filters.dateTo || ''} onChange={e => setFilters({ ...filters, dateTo: e.target.value || undefined })} className="w-full h-9 bg-[#1a1f35] border border-gray-700 rounded-md px-2 text-sm text-white" />
              </div>
              <div className="flex items-end">
                <Button variant="ghost" size="sm" className="w-full h-9 text-xs" onClick={() => setFilters({ challengeType: 'all' })}>
                  Clear Filters
                </Button>
              </div>
            </div>
          </div>
        )}


        <div className="grid grid-cols-3 gap-2 p-4 border-b border-gray-800">
          <div className="text-center p-2 bg-purple-500/10 rounded-lg">
            <Trophy className="w-5 h-5 mx-auto text-purple-400 mb-1" />
            <p className="text-lg font-bold text-white">{stats.total}</p>
            <p className="text-xs text-gray-400">Completed</p>
          </div>
          <div className="text-center p-2 bg-yellow-500/10 rounded-lg">
            <Crown className="w-5 h-5 mx-auto text-yellow-400 mb-1" />
            <p className="text-lg font-bold text-white">{stats.wins}</p>
            <p className="text-xs text-gray-400">Wins</p>
          </div>
          <div className="text-center p-2 bg-amber-500/10 rounded-lg">
            <Medal className="w-5 h-5 mx-auto text-amber-400 mb-1" />
            <p className="text-lg font-bold text-white">{stats.podiums}</p>
            <p className="text-xs text-gray-400">Top 3</p>
          </div>
        </div>

        <div className="p-4 overflow-y-auto max-h-[50vh] space-y-3">
          {loading ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-gray-400">Loading your challenge history...</p>
            </div>
          ) : history.length === 0 ? (
            <div className="text-center py-8">
              <Trophy className="w-16 h-16 mx-auto text-gray-600 mb-3" />
              <p className="text-gray-400 font-medium mb-1">No completed challenges yet</p>
              <p className="text-gray-500 text-sm">Complete your first challenge to see it here!</p>
            </div>
          ) : (
            history.map(item => (
              <ChallengeHistoryCard key={item.challenge.id} item={item} onShare={handleShare} onViewDetails={handleViewDetails} />
            ))
          )}
        </div>

      </div>

      {shareItem && (
        <div className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4">
          <div className="bg-[#1a1f35] rounded-xl p-6 w-full max-w-sm">
            <h3 className="text-lg font-medium text-white mb-4">Share Achievement</h3>
            <div className="space-y-2">
              <Button className="w-full bg-[#1DA1F2]" onClick={() => doShare('twitter')}>Share on Twitter</Button>
              <Button className="w-full bg-[#4267B2]" onClick={() => doShare('facebook')}>Share on Facebook</Button>
              <Button className="w-full" variant="outline" onClick={() => doShare('copy')}>Copy to Clipboard</Button>
              <Button className="w-full" variant="ghost" onClick={() => setShareItem(null)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}

      {showCelebration && selectedItem && user && (
        <ChallengeCelebrationModal
          isOpen={showCelebration}
          onClose={() => setShowCelebration(false)}
          challenge={selectedItem.challenge}
          participants={selectedItem.participants}
          userId={user.id}
          newBadges={selectedItem.badges}
        />
      )}
    </div>
  );
};

export default ChallengeHistory;
