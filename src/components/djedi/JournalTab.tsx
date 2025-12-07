import React, { useState, useEffect } from 'react';
import { Save, ChevronDown, ChevronUp, Loader2, CloudOff } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAppContext } from '@/contexts/AppContext';
import { supabase } from '@/lib/supabase';
import { saveJournalEntry, getJournalEntries, OfflineJournalEntry } from '@/services/offlineStorage';

interface JournalEntry {
  id: string;
  date?: string;
  created_at?: string;
  content: string;
  prompt?: string;
  synced?: boolean | 0 | 1; // Support both boolean and number formats
}


const prompts = [
  "What wants your attention today?",
  "What truth are you avoiding?",
  "What is one thing your body is asking for?",
  "What would love do in this moment?",
  "What are you ready to release?",
];

const JournalTab: React.FC = () => {
  const { user, profile, updateProfile } = useAuth();
  const { isOnline, offlineReady } = useAppContext();
  const [content, setContent] = useState('');
  const [currentPrompt, setCurrentPrompt] = useState(prompts[0]);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [showEntries, setShowEntries] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchEntries();
  }, [user, isOnline, offlineReady]);

  const fetchEntries = async () => {
    if (user && isOnline) {
      const { data } = await supabase.from('journal_entries').select('*')
        .eq('user_id', user.id).order('created_at', { ascending: false });
      if (data) setEntries(data.map(e => ({ ...e, synced: true })));
    }
    // Also get offline entries
    if (offlineReady) {
      const offlineEntries = await getJournalEntries(user?.id);
      const unsyncedEntries = offlineEntries.filter(e => !e.synced);
      setEntries(prev => {
        const combined = [...unsyncedEntries.map(e => ({ ...e, date: e.created_at })), ...prev.filter(p => p.synced)];
        return combined.sort((a, b) => new Date(b.created_at || b.date || '').getTime() - new Date(a.created_at || a.date || '').getTime());
      });
    }
  };

  const cyclePrompt = () => {
    const idx = prompts.indexOf(currentPrompt);
    setCurrentPrompt(prompts[(idx + 1) % prompts.length]);
  };

  const handleSave = async () => {
    if (!content.trim()) return;
    setLoading(true);
    
    if (user && isOnline) {
      const { error } = await supabase.from('journal_entries').insert({
        user_id: user.id, content, prompt: currentPrompt
      });
      if (!error) {
        await updateProfile({ total_journal_entries: (profile?.total_journal_entries || 0) + 1 });
      }
    } else if (offlineReady) {
      await saveJournalEntry(content, currentPrompt, user?.id);
    }
    
    await fetchEntries();
    setContent('');
    setSaved(true);
    setLoading(false);
    setTimeout(() => setSaved(false), 2000);
  };

  const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="min-h-screen pb-28 pt-6 px-5">
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-light text-white">Sacred Journal</h1>
        {!isOnline && <CloudOff className="w-5 h-5 text-amber-400" />}
      </div>
      <p className="text-gray-400 text-sm mb-6">A space for your inner voice</p>

      <button onClick={cyclePrompt} className="w-full text-left bg-[#1a1f3d]/50 border border-[#D4AF37]/20 rounded-xl p-4 mb-4">
        <p className="text-[#D4AF37]/70 text-xs uppercase tracking-widest mb-1">Today's Prompt</p>
        <p className="text-white text-sm italic">"{currentPrompt}"</p>
        <p className="text-gray-500 text-xs mt-2">Tap to change prompt</p>
      </button>

      <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Begin writing..."
        className="w-full h-48 bg-[#12162d] border border-[#D4AF37]/20 rounded-xl p-4 text-white placeholder-gray-500 focus:outline-none focus:border-[#D4AF37]/50 resize-none mb-4" />

      <button onClick={handleSave} disabled={!content.trim() || loading}
        className={`w-full py-4 rounded-2xl font-medium transition-all flex items-center justify-center gap-2 mb-6 ${saved ? 'bg-green-600 text-white' : content.trim() ? 'bg-[#D4AF37] text-black hover:bg-[#c9a432]' : 'bg-[#1a1f3d] text-gray-500 cursor-not-allowed'}`}>
        {loading ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
        {saved ? 'Entry Saved' : isOnline ? 'Save Entry' : 'Save Offline'}
      </button>

      <button onClick={() => setShowEntries(!showEntries)} className="flex items-center justify-between w-full text-gray-400 text-sm mb-4">
        <span>Past Entries ({entries.length})</span>
        {showEntries ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </button>

      {showEntries && (
        <div className="space-y-3">
          {entries.map((entry) => {
            const isUnsynced = entry.synced === false || entry.synced === 0;
            return (
              <div key={entry.id} className={`bg-[#12162d]/50 rounded-xl p-4 border-l-2 ${isUnsynced ? 'border-amber-500/50' : 'border-[#D4AF37]/30'}`}>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-gray-500 text-xs">{formatDate(entry.created_at || entry.date || '')}</p>
                  {isUnsynced && <span className="text-xs text-amber-400 flex items-center gap-1"><CloudOff size={12} /> Pending sync</span>}
                </div>
                {entry.prompt && <p className="text-[#D4AF37]/60 text-xs italic mb-2">"{entry.prompt}"</p>}
                <p className="text-gray-300 text-sm whitespace-pre-wrap">{entry.content}</p>
              </div>
            );
          })}
          {entries.length === 0 && <p className="text-gray-500 text-sm text-center py-4">No entries yet</p>}
        </div>
      )}

    </div>
  );
};

export default JournalTab;
