import React, { useEffect, useState } from 'react';
import { Sparkles, ArrowRight, ExternalLink, Trophy, Flame, Clock, User, Bell, Play, Share2, GraduationCap, ChevronRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAppContext } from '@/contexts/AppContext';
import { supabase } from '@/lib/supabase';
import { rituals } from './ritualsData';
import { fetchReminders, getLocalReminders, getUpcomingReminders, RitualReminder } from '@/services/remindersService';
import { fetchPrograms, fetchUserEnrollments, fetchDayCompletions, MeditationProgram, UserEnrollment } from '@/services/programsService';
import ShareModal from './ShareModal';
import SyncStatusIndicator from './SyncStatusIndicator';


interface HomeTabProps {
  onStartRitual: () => void;
  onAuthClick?: () => void;
  onPlayRitual?: (ritualId: string) => void;
  onNavigate?: (tab: string) => void;
}

const HERO_BG = 'https://d64gsuwffb70l.cloudfront.net/692a65f11c320a7c7a5b9a74_1764386390610_6009c3b8.webp';

const pillars = [
  { name: 'Presence', desc: 'Ground in the now', progress: 40 },
  { name: 'Power', desc: 'Strengthen your field', progress: 25 },
  { name: 'Purpose', desc: 'Align with your calling', progress: 60 },
];

const HomeTab: React.FC<HomeTabProps> = ({ onStartRitual, onAuthClick, onPlayRitual, onNavigate }) => {
  const { user, profile } = useAuth();
  const { isOnline, pendingSyncCount } = useAppContext();
  const [stats, setStats] = useState({ totalRituals: 0, totalMinutes: 0 });
  const [upcomingReminders, setUpcomingReminders] = useState<RitualReminder[]>([]);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [activePrograms, setActivePrograms] = useState<{ program: MeditationProgram; enrollment: UserEnrollment; completedDays: number }[]>([]);
  const ritualOfWeek = rituals.find(r => r.id === '2') || rituals[0];

  useEffect(() => {
    if (user) { fetchStats(); loadActivePrograms(); }
    loadReminders();
  }, [user]);

  const fetchStats = async () => {
    if (!user) return;
    const { data } = await supabase.from('ritual_completions').select('duration_seconds').eq('user_id', user.id);
    if (data) {
      const totalMinutes = Math.round(data.reduce((sum, r) => sum + (r.duration_seconds || 0), 0) / 60);
      setStats({ totalRituals: data.length, totalMinutes });
    }
  };

  const loadActivePrograms = async () => {
    if (!user) return;
    const [programs, enrollments] = await Promise.all([fetchPrograms(), fetchUserEnrollments(user.id)]);
    const active = enrollments.filter(e => !e.completed_at);
    const programsWithProgress = await Promise.all(active.slice(0, 2).map(async (enrollment) => {
      const program = programs.find(p => p.id === enrollment.program_id);
      const completions = await fetchDayCompletions(enrollment.id);
      return program ? { program, enrollment, completedDays: completions.length } : null;
    }));
    setActivePrograms(programsWithProgress.filter(Boolean) as any);
  };

  const loadReminders = async () => {
    const all = user ? await fetchReminders(user.id) : getLocalReminders();
    setUpcomingReminders(getUpcomingReminders(all).slice(0, 3));
  };

  const getRitualById = (id: string) => rituals.find(r => r.id === id);
  const formatTime = (time: string) => {
    const [h, m] = time.split(':').map(Number);
    return `${h % 12 || 12}:${m.toString().padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
  };

  return (
    <div className="min-h-screen pb-24">
      <div className="relative h-80 flex flex-col items-center justify-center text-center px-6" style={{ backgroundImage: `url(${HERO_BG})`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0a0e1a]/60 to-[#0a0e1a]" />
        <div className="relative z-10">
          <img src="https://d64gsuwffb70l.cloudfront.net/692a612f3c724edf1b06fed3_1764389379084_1acc3fa8.png" alt="Djedi Dojo" className="w-20 h-20 mx-auto mb-4 opacity-90" />
          <h1 className="text-2xl font-light text-white mb-2 tracking-wide">Welcome{profile?.spiritual_name ? `, ${profile.spiritual_name}` : user ? `, ${profile?.full_name || 'Love Warrior'}` : ', Love Warrior'}</h1>
          <p className="text-[#D4AF37] text-sm tracking-widest">RETURN TO YOUR CENTER</p>
        </div>
      </div>

      <div className="px-5 -mt-8 relative z-20 space-y-6">
        {!user && (
          <button onClick={onAuthClick} className="w-full bg-[#0f1424] border border-[#D4AF37]/30 rounded-xl p-4 flex items-center gap-4 hover:bg-[#1a1f35] transition-colors">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#D4AF37]/30 to-[#D4AF37]/10 flex items-center justify-center"><User size={24} className="text-[#D4AF37]" /></div>
            <div className="flex-1 text-left"><p className="text-white font-medium">Sign in to sync your journey</p><p className="text-gray-500 text-sm">Track progress across all devices</p></div>
            <ArrowRight size={20} className="text-[#D4AF37]" />
          </button>
        )}

        {user && stats.totalRituals > 0 && (
          <div className="space-y-3">
            <div className="flex gap-3">
              <div className="flex-1 bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl p-3 flex items-center gap-3"><Trophy className="text-[#D4AF37]" size={20} /><div><p className="text-white font-medium">{stats.totalRituals}</p><p className="text-gray-500 text-xs">Rituals</p></div></div>
              <div className="flex-1 bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl p-3 flex items-center gap-3"><Clock className="text-[#D4AF37]" size={20} /><div><p className="text-white font-medium">{stats.totalMinutes}m</p><p className="text-gray-500 text-xs">Practice</p></div></div>
              <div className="flex-1 bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl p-3 flex items-center gap-3"><Flame className="text-[#D4AF37]" size={20} /><div><p className="text-white font-medium">{profile?.current_streak || 0}</p><p className="text-gray-500 text-xs">Streak</p></div></div>
            </div>
            <button onClick={() => setShareModalOpen(true)} className="w-full bg-[#1a1f35] border border-[#D4AF37]/30 rounded-xl py-2.5 text-[#D4AF37] hover:bg-[#252b4d] flex items-center justify-center gap-2 text-sm transition-colors"><Share2 size={16} /> Share Your Journey</button>
          </div>
        )}

        {/* Compact sync status indicator for home */}
        {user && (pendingSyncCount > 0 || !isOnline) && (
          <div className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl p-3">
            <SyncStatusIndicator compact />
          </div>
        )}


        <button onClick={onStartRitual} className="w-full bg-gradient-to-r from-[#D4AF37] to-[#b8962e] text-black font-semibold py-4 rounded-2xl flex items-center justify-center gap-3 shadow-lg shadow-[#D4AF37]/20 hover:shadow-[#D4AF37]/40 transition-all"><Sparkles size={20} />Begin Today's Coherence Ritual</button>


        {activePrograms.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2"><GraduationCap className="text-[#D4AF37]" size={18} /><h2 className="text-white text-lg font-medium">Active Programs</h2></div>
            </div>
            <div className="space-y-3">
              {activePrograms.map(({ program, enrollment, completedDays }) => {
                const progress = Math.round((completedDays / program.duration_days) * 100);
                return (
                  <div key={program.id} className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-white font-medium text-sm">{program.title}</h3>
                      <span className="text-[#D4AF37] text-xs">{completedDays}/{program.duration_days} days</span>
                    </div>
                    <div className="h-2 bg-[#1a1f3d] rounded-full overflow-hidden mb-2"><div className="h-full bg-gradient-to-r from-[#D4AF37] to-amber-500" style={{ width: `${progress}%` }} /></div>
                    <p className="text-gray-500 text-xs">{progress}% complete</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {upcomingReminders.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3"><Bell className="text-[#D4AF37]" size={18} /><h2 className="text-white text-lg font-medium">Today's Reminders</h2></div>
            <div className="space-y-2">
              {upcomingReminders.map((reminder) => {
                const ritual = getRitualById(reminder.ritual_id);
                if (!ritual) return null;
                return (
                  <div key={reminder.id} className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl p-3 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#D4AF37]/20 flex items-center justify-center"><Clock size={18} className="text-[#D4AF37]" /></div>
                    <div className="flex-1 min-w-0"><p className="text-white text-sm font-medium truncate">{ritual.title}</p><p className="text-[#D4AF37] text-xs">{formatTime(reminder.reminder_time)}</p></div>
                    <button onClick={() => onPlayRitual?.(ritual.id)} className="p-2 bg-[#D4AF37]/20 rounded-full text-[#D4AF37] hover:bg-[#D4AF37]/30"><Play size={16} /></button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="bg-gradient-to-br from-[#1a1f3d] to-[#0d1025] rounded-2xl p-5 border border-[#D4AF37]/20">
          <p className="text-[#D4AF37]/70 text-xs uppercase tracking-widest mb-2">Ritual of the Week</p>
          <h3 className="text-white text-lg font-medium mb-1">{ritualOfWeek.title}</h3>
          <p className="text-gray-400 text-sm">{ritualOfWeek.description}</p>
        </div>

        <div>
          <h2 className="text-white text-lg font-medium mb-4">Your Path</h2>
          <div className="grid grid-cols-3 gap-3">
            {pillars.map(p => (
              <div key={p.name} className="bg-[#12162d] rounded-xl p-4 text-center border border-[#D4AF37]/10">
                <p className="text-[#D4AF37] font-medium text-sm mb-1">{p.name}</p>
                <p className="text-gray-500 text-xs mb-3">{p.desc}</p>
                <div className="h-1 bg-[#1a1f3d] rounded-full overflow-hidden"><div className="h-full bg-[#D4AF37]" style={{ width: `${p.progress}%` }} /></div>
              </div>
            ))}
          </div>
        </div>

        <a href="https://inwardbound.com" target="_blank" rel="noopener noreferrer" className="block bg-[#D4AF37]/10 border border-[#D4AF37]/30 rounded-2xl p-5 hover:bg-[#D4AF37]/15 transition-all">
          <div className="flex items-center justify-between"><div><p className="text-[#D4AF37] font-medium">Enter Inward Bound</p><p className="text-gray-400 text-sm">Deep dive into coherent leadership</p></div><ExternalLink className="text-[#D4AF37]" size={20} /></div>
        </a>
      </div>

      <ShareModal isOpen={shareModalOpen} onClose={() => setShareModalOpen(false)} type="achievement" stats={{ totalRituals: stats.totalRituals, totalMinutes: stats.totalMinutes, currentStreak: profile?.current_streak || 0, longestStreak: profile?.longest_streak || 0 }} userName={profile?.spiritual_name || profile?.full_name} />
    </div>
  );
};

export default HomeTab;
