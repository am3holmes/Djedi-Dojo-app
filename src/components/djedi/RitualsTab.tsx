import React, { useState, useEffect } from 'react';
import { ExternalLink, Trophy, Heart, Bell, WifiOff, Download } from 'lucide-react';
import RitualCard from './RitualCard';
import RitualPlayer from './RitualPlayer';
import ReminderModal from './ReminderModal';
import ShareModal from './ShareModal';
import { rituals, categories, Ritual } from './ritualsData';
import { useAuth } from '@/contexts/AuthContext';
import { useAppContext } from '@/contexts/AppContext';

import { supabase } from '@/lib/supabase';
import { fetchFavorites, getLocalFavorites, toggleFavorite, syncLocalFavoritesToCloud } from '@/services/favoritesService';
import { fetchReminders, getLocalReminders, RitualReminder } from '@/services/remindersService';
import { downloadRitualForOffline, getCachedRitualIds, removeRitualFromCache, DownloadProgress } from '@/services/ritualDownloadService';

interface CompletionStats { total: number; byRitual: Record<string, number>; }

const RitualsTab: React.FC = () => {
  const { user, profile } = useAuth();
  const { isOnline } = useAppContext();

  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [selectedRitual, setSelectedRitual] = useState<Ritual | null>(null);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [completionStats, setCompletionStats] = useState<CompletionStats>({ total: 0, byRitual: {} });
  const [favorites, setFavorites] = useState<string[]>([]);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [showOfflineOnly, setShowOfflineOnly] = useState(false);
  const [reminders, setReminders] = useState<RitualReminder[]>([]);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState<RitualReminder | null>(null);
  const [selectedRitualForReminder, setSelectedRitualForReminder] = useState<string | undefined>();
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareRitualName, setShareRitualName] = useState('');
  const [cachedRitualIds, setCachedRitualIds] = useState<string[]>([]);
  const [downloadProgress, setDownloadProgress] = useState<Record<string, DownloadProgress>>({});

  useEffect(() => {
    loadFavorites(); loadReminders(); loadCachedRituals();
    if (user) { fetchCompletionStats(); syncLocalFavoritesToCloud(user.id).then(loadFavorites); }
  }, [user]);

  const loadFavorites = async () => setFavorites(user ? await fetchFavorites(user.id) : getLocalFavorites());
  const loadReminders = async () => setReminders(user ? await fetchReminders(user.id) : getLocalReminders());
  const loadCachedRituals = async () => setCachedRitualIds(await getCachedRitualIds());

  const fetchCompletionStats = async () => {
    if (!user) return;
    const { data } = await supabase.from('ritual_completions').select('ritual_id').eq('user_id', user.id);
    if (data) {
      const byRitual: Record<string, number> = {};
      data.forEach(c => { byRitual[c.ritual_id] = (byRitual[c.ritual_id] || 0) + 1; });
      setCompletionStats({ total: data.length, byRitual });
    }
  };

  const handleToggleFavorite = async (ritualId: string) => {
    const isFav = favorites.includes(ritualId);
    if (await toggleFavorite(user?.id || null, ritualId, isFav)) {
      setFavorites(prev => isFav ? prev.filter(id => id !== ritualId) : [...prev, ritualId]);
    }
  };

  const handleSetReminder = (ritualId: string) => {
    setEditingReminder(reminders.find(r => r.ritual_id === ritualId) || null);
    setSelectedRitualForReminder(ritualId);
    setReminderModalOpen(true);
  };

  const handleShare = (ritualName: string) => { setShareRitualName(ritualName); setShareModalOpen(true); };

  const handleDownload = async (ritual: Ritual) => {
    if (!isOnline) return;
    await downloadRitualForOffline(ritual, (progress) => {
      setDownloadProgress(prev => ({ ...prev, [ritual.id]: progress }));
      if (progress.status === 'complete') {
        setTimeout(() => loadCachedRituals(), 500);
      }
    });
  };

  const handleRemoveDownload = async (ritualId: string) => {
    await removeRitualFromCache(ritualId);
    setCachedRitualIds(prev => prev.filter(id => id !== ritualId));
  };

  const handleDownloadAll = async () => {
    if (!isOnline) return;
    for (const ritual of rituals) {
      if (!cachedRitualIds.includes(ritual.id)) {
        await handleDownload(ritual);
      }
    }
  };

  let filtered = activeCategory === 'All' ? rituals : rituals.filter(r => r.category === activeCategory);
  if (showFavoritesOnly) filtered = filtered.filter(r => favorites.includes(r.id));
  if (showOfflineOnly) filtered = filtered.filter(r => cachedRitualIds.includes(r.id));

  const handlePlay = (ritual: Ritual) => { setSelectedRitual(ritual); setPlayerOpen(true); };
  const handleClosePlayer = () => { setPlayerOpen(false); setSelectedRitual(null); if (user) fetchCompletionStats(); };
  const reminderRitualIds = new Set(reminders.map(r => r.ritual_id));

  return (
    <div className="min-h-screen pb-28 pt-6 px-5">
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-light text-white">Ritual Library</h1>
        <div className="flex items-center gap-3">
          {reminders.length > 0 && <div className="flex items-center gap-1.5 text-[#D4AF37]"><Bell size={14} fill="currentColor" /><span className="text-sm">{reminders.length}</span></div>}
          {cachedRitualIds.length > 0 && (
            <button onClick={() => setShowOfflineOnly(!showOfflineOnly)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-all ${showOfflineOnly ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-[#1a1f3d] text-gray-400 hover:text-gray-300'}`}>
              <WifiOff size={14} /><span>{cachedRitualIds.length}</span>
            </button>
          )}
          {favorites.length > 0 && (
            <button onClick={() => setShowFavoritesOnly(!showFavoritesOnly)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-all ${showFavoritesOnly ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-[#1a1f3d] text-gray-400 hover:text-gray-300'}`}>
              <Heart size={14} fill={showFavoritesOnly ? 'currentColor' : 'none'} /><span>{favorites.length}</span>
            </button>
          )}
          {user && completionStats.total > 0 && <div className="flex items-center gap-1.5 text-[#D4AF37]"><Trophy size={16} /><span className="text-sm">{completionStats.total}</span></div>}
        </div>
      </div>
      <p className="text-gray-400 text-sm mb-4">Sacred practices for your journey</p>

      {isOnline && cachedRitualIds.length < rituals.length && (
        <button onClick={handleDownloadAll} className="mb-4 flex items-center gap-2 px-4 py-2 bg-[#D4AF37]/10 border border-[#D4AF37]/30 rounded-lg text-[#D4AF37] text-sm hover:bg-[#D4AF37]/20 transition-all">
          <Download size={16} />
          <span>Download All for Offline ({rituals.length - cachedRitualIds.length} remaining)</span>
        </button>
      )}

      <div className="flex gap-2 overflow-x-auto pb-4 mb-4 scrollbar-hide">
        {['All', ...categories.slice(1)].map((cat) => (
          <button key={cat} onClick={() => setActiveCategory(cat)} className={`px-4 py-2 rounded-full text-sm whitespace-nowrap transition-all ${activeCategory === cat ? 'bg-[#D4AF37] text-black font-medium' : 'bg-[#1a1f3d] text-gray-300 hover:bg-[#252b4d]'}`}>{cat}</button>
        ))}
      </div>

      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="text-center py-12"><Heart size={48} className="mx-auto text-gray-600 mb-4" /><p className="text-gray-400">{showOfflineOnly ? 'No offline rituals' : 'No favorites yet'}</p></div>
        ) : filtered.map((ritual) => (
          <div key={ritual.id} className="relative">
            <RitualCard 
              ritual={ritual} 
              onPlay={() => handlePlay(ritual)} 
              isPlaying={selectedRitual?.id === ritual.id && playerOpen} 
              isFavorite={favorites.includes(ritual.id)} 
              onToggleFavorite={() => handleToggleFavorite(ritual.id)} 
              hasReminder={reminderRitualIds.has(ritual.id)} 
              onSetReminder={() => handleSetReminder(ritual.id)} 
              onShare={() => handleShare(ritual.title)}
              isOffline={cachedRitualIds.includes(ritual.id)}
              isDownloading={downloadProgress[ritual.id]?.status === 'downloading'}
              downloadProgress={downloadProgress[ritual.id]?.progress || 0}
              onDownload={() => handleDownload(ritual)}
              onRemoveDownload={() => handleRemoveDownload(ritual.id)}
            />
            {completionStats.byRitual[ritual.id] && <div className="absolute top-2 right-20 bg-green-500/20 text-green-400 text-xs px-2 py-0.5 rounded-full">{completionStats.byRitual[ritual.id]}x</div>}
          </div>
        ))}
      </div>

      <a href="https://inwardbound.com" target="_blank" rel="noopener noreferrer" className="mt-8 flex items-center justify-center gap-2 text-[#D4AF37] text-sm hover:underline">Go to Inward Bound Course <ExternalLink size={14} /></a>

      <RitualPlayer isOpen={playerOpen} onClose={handleClosePlayer} ritual={selectedRitual} />
      <ReminderModal isOpen={reminderModalOpen} onClose={() => { setReminderModalOpen(false); setEditingReminder(null); }} onSave={loadReminders} existingReminder={editingReminder} preselectedRitualId={selectedRitualForReminder} />
      <ShareModal isOpen={shareModalOpen} onClose={() => setShareModalOpen(false)} type="ritual" ritualName={shareRitualName} userName={profile?.spiritual_name || profile?.full_name} />
    </div>
  );
};

export default RitualsTab;
