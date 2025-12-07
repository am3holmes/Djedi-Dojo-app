import React, { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp, Calendar, CloudOff } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAppContext } from '@/contexts/AppContext';
import { getCheckIns } from '@/services/offlineStorage';

interface CheckInEntry {
  date?: string;
  created_at?: string;
  energy?: number;
  energy_level?: number;
  bodyAreas?: string[];
  body_sensations?: string[];
  emotion?: string;
  iamStatement?: string;
  iam_statement?: string;
  synced?: boolean | 0 | 1;
}

interface Props {
  userId?: string;
}

const CheckInHistory: React.FC<Props> = ({ userId }) => {
  const { isOnline, offlineReady } = useAppContext();
  const [entries, setEntries] = useState<CheckInEntry[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    const fetchEntries = async () => {
      let allEntries: CheckInEntry[] = [];
      if (userId && isOnline) {
        const { data } = await supabase.from('check_ins').select('*')
          .eq('user_id', userId).order('created_at', { ascending: false }).limit(10);
        if (data) allEntries = data.map(e => ({ ...e, synced: true }));
      }
      if (offlineReady) {
        const offlineEntries = await getCheckIns(userId);
        const unsyncedEntries = offlineEntries.filter(e => !e.synced).map(e => ({
          ...e, date: e.created_at, synced: false
        }));
        allEntries = [...unsyncedEntries, ...allEntries];
      }
      allEntries.sort((a, b) => new Date(b.created_at || b.date || '').getTime() - new Date(a.created_at || a.date || '').getTime());
      setEntries(allEntries.slice(0, 10));
    };
    fetchEntries();
  }, [userId, isOnline, offlineReady]);

  const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  if (entries.length === 0) return null;

  return (
    <div className="mt-8">
      <button onClick={() => setIsExpanded(!isExpanded)} className="flex items-center justify-between w-full text-gray-400 text-sm mb-4">
        <span className="flex items-center gap-2"><Calendar size={16} /> Past Check-Ins ({entries.length})</span>
        {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </button>
      {isExpanded && (
        <div className="space-y-3">
          {entries.map((entry, idx) => {
            const date = entry.created_at || entry.date || '';
            const energy = entry.energy_level ?? entry.energy ?? 0;
            const emotion = entry.emotion || '';
            const iam = entry.iam_statement || entry.iamStatement || '';
            const isUnsynced = entry.synced === false || entry.synced === 0;
            return (
              <div key={idx} className={`bg-[#12162d]/50 rounded-xl p-4 border-l-2 ${isUnsynced ? 'border-amber-500/50' : 'border-[#D4AF37]/30'}`}>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-gray-500 text-xs">{formatDate(date)}</p>
                  {isUnsynced && <span className="text-xs text-amber-400 flex items-center gap-1"><CloudOff size={12} /> Pending</span>}
                </div>
                <div className="flex items-center gap-4 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400 text-xs">Energy:</span>
                    <span className="text-[#D4AF37] text-sm font-medium">{energy}%</span>
                  </div>
                  {emotion && (
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400 text-xs">Feeling:</span>
                      <span className="text-white text-sm">{emotion}</span>
                    </div>
                  )}
                </div>
                {iam && <p className="text-[#D4AF37]/80 text-sm italic">"{iam}"</p>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CheckInHistory;
