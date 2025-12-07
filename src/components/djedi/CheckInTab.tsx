import React, { useState } from 'react';
import { Check, Loader2, CloudOff } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAppContext } from '@/contexts/AppContext';
import { supabase } from '@/lib/supabase';
import { saveCheckIn } from '@/services/offlineStorage';
import CheckInHistory from './CheckInHistory';

const emotions = ['Peaceful', 'Anxious', 'Powerful', 'Tender', 'Scattered', 'Grounded', 'Heavy', 'Light'];
const bodyAreas = ['Head', 'Throat', 'Heart', 'Stomach', 'Hands', 'Feet', 'Full Body'];

const CheckInTab: React.FC = () => {
  const { user, profile, updateProfile } = useAuth();
  const { isOnline, offlineReady } = useAppContext();
  const [energy, setEnergy] = useState(50);
  const [selectedBody, setSelectedBody] = useState<string[]>([]);
  const [selectedEmotion, setSelectedEmotion] = useState<string>('');
  const [iamStatement, setIamStatement] = useState('');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [key, setKey] = useState(0);

  const toggleBody = (area: string) => {
    setSelectedBody(prev => prev.includes(area) ? prev.filter(a => a !== area) : [...prev, area]);
  };

  const handleSave = async () => {
    setLoading(true);
    
    if (user && isOnline) {
      const { error } = await supabase.from('check_ins').insert({
        user_id: user.id, energy_level: energy, body_sensations: selectedBody,
        emotion: selectedEmotion, iam_statement: iamStatement
      });
      if (!error) {
        const today = new Date().toISOString().split('T')[0];
        const lastDate = profile?.last_check_in_date;
        let newStreak = 1;
        if (lastDate) {
          const last = new Date(lastDate);
          const diff = Math.floor((new Date().getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
          if (diff === 1) newStreak = (profile?.current_streak || 0) + 1;
          else if (diff === 0) newStreak = profile?.current_streak || 1;
        }
        const longest = Math.max(newStreak, profile?.longest_streak || 0);
        await updateProfile({
          current_streak: newStreak, longest_streak: longest,
          last_check_in_date: today, total_check_ins: (profile?.total_check_ins || 0) + 1
        });
      }
    } else if (offlineReady) {
      await saveCheckIn(energy, selectedBody, selectedEmotion, iamStatement, user?.id);
    }
    
    setSaved(true);
    setKey(k => k + 1);
    setLoading(false);
    setTimeout(() => { setSaved(false); setEnergy(50); setSelectedBody([]); setSelectedEmotion(''); setIamStatement(''); }, 2000);
  };

  return (
    <div className="min-h-screen pb-28 pt-6 px-5">
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-light text-white">Daily Check-In</h1>
        {!isOnline && <CloudOff className="w-5 h-5 text-amber-400" />}
      </div>
      <p className="text-gray-400 text-sm mb-8">Tune into your inner landscape</p>

      <div className="mb-8">
        <label className="text-[#D4AF37] text-sm uppercase tracking-widest mb-4 block">How is your energy today?</label>
        <div className="flex justify-between text-xs text-gray-500 mb-2"><span>Depleted</span><span>Radiant</span></div>
        <input type="range" min="0" max="100" value={energy} onChange={(e) => setEnergy(Number(e.target.value))}
          className="w-full h-2 bg-[#1a1f3d] rounded-full appearance-none cursor-pointer" />
        <div className="text-center text-[#D4AF37] mt-2 text-lg font-light">{energy}%</div>
      </div>

      <div className="mb-8">
        <label className="text-[#D4AF37] text-sm uppercase tracking-widest mb-4 block">Where do you feel sensation?</label>
        <div className="flex flex-wrap gap-2">
          {bodyAreas.map((area) => (
            <button key={area} onClick={() => toggleBody(area)}
              className={`px-4 py-2 rounded-full text-sm transition-all ${selectedBody.includes(area) ? 'bg-[#D4AF37] text-black' : 'bg-[#1a1f3d] text-gray-300 hover:bg-[#252b4d]'}`}>{area}</button>
          ))}
        </div>
      </div>

      <div className="mb-8">
        <label className="text-[#D4AF37] text-sm uppercase tracking-widest mb-4 block">What emotion is present?</label>
        <div className="grid grid-cols-4 gap-2">
          {emotions.map((em) => (
            <button key={em} onClick={() => setSelectedEmotion(em)}
              className={`py-3 rounded-xl text-xs transition-all ${selectedEmotion === em ? 'bg-[#D4AF37] text-black font-medium' : 'bg-[#1a1f3d] text-gray-300 hover:bg-[#252b4d]'}`}>{em}</button>
          ))}
        </div>
      </div>

      <div className="mb-8">
        <label className="text-[#D4AF37] text-sm uppercase tracking-widest mb-4 block">Your I AM statement for today</label>
        <input type="text" value={iamStatement} onChange={(e) => setIamStatement(e.target.value)} placeholder="I AM..."
          className="w-full bg-[#12162d] border border-[#D4AF37]/20 rounded-xl px-4 py-4 text-white placeholder-gray-500 focus:outline-none focus:border-[#D4AF37]/50" />
      </div>

      <button onClick={handleSave} disabled={loading}
        className={`w-full py-4 rounded-2xl font-medium transition-all flex items-center justify-center gap-2 ${saved ? 'bg-green-600 text-white' : 'bg-[#D4AF37] text-black hover:bg-[#c9a432]'}`}>
        {loading ? <Loader2 className="animate-spin" size={20} /> : saved ? <><Check size={20} /> Saved</> : isOnline ? 'Save Check-In' : 'Save Offline'}
      </button>

      <CheckInHistory key={key} userId={user?.id} />
    </div>
  );
};

export default CheckInTab;
