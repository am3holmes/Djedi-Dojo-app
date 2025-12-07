import React, { useState, useEffect } from 'react';
import { User, Flame, LogOut, Edit2, Check, Trophy, Clock, Settings, Sparkles, ChevronDown, ChevronUp, Heart, Bell, Share2, Shield, GraduationCap, Users, Crown, BarChart3, BellRing, Target, Award } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import StreakCalendar from './StreakCalendar';
import AccountSettings from './AccountSettings';
import NotificationSettings from './NotificationSettings';
import { AudioGeneratorPanel } from './AudioGeneratorPanel';
import AdminProgramBuilder from './AdminProgramBuilder';
import AdminUserManagement from './AdminUserManagement';
import AdminAnalyticsDashboard from './AdminAnalyticsDashboard';
import StorageManagement from './StorageManagement';
import SyncStatusIndicator from './SyncStatusIndicator';
import GoalProgressCard from './GoalProgressCard';
import GoalSettings from './GoalSettings';
import BadgesSection from './BadgesSection';
import ChallengeAchievementsSection from './ChallengeAchievementsSection';
import { fetchFavorites, getLocalFavorites } from '@/services/favoritesService';
import { fetchReminders, getLocalReminders, RitualReminder } from '@/services/remindersService';
import { rituals } from './ritualsData';
import ShareModal from './ShareModal';
import { checkIfAnyAdminExists, promoteToFirstAdmin } from '@/services/adminUserService';

const ProfileTab: React.FC = () => {
  const { user, profile, signOut, updateProfile, refreshProfile } = useAuth();
  const [editing, setEditing] = useState(false);
  const [spiritualName, setSpiritualName] = useState(profile?.spiritual_name || '');
  const [checkInDates, setCheckInDates] = useState<string[]>([]);
  const [ritualStats, setRitualStats] = useState({ total: 0, minutes: 0 });
  const [showSettings, setShowSettings] = useState(false);
  const [showNotificationSettings, setShowNotificationSettings] = useState(false);
  const [showAdminTools, setShowAdminTools] = useState(false);
  const [showGoalSettings, setShowGoalSettings] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [reminders, setReminders] = useState<RitualReminder[]>([]);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareType, setShareType] = useState<'achievement' | 'streak'>('achievement');
  const [programBuilderOpen, setProgramBuilderOpen] = useState(false);
  const [userManagementOpen, setUserManagementOpen] = useState(false);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [noAdminExists, setNoAdminExists] = useState(false);
  const [goalKey, setGoalKey] = useState(0);
  const [autoExpandAchievements, setAutoExpandAchievements] = useState(false);
  const [highlightAchievementId, setHighlightAchievementId] = useState<string | undefined>();

  useEffect(() => {
    if (user) { fetchCheckInDates(); fetchRitualStats(); setSpiritualName(profile?.spiritual_name || ''); loadFavorites(); loadReminders(); checkAdminStatus(); }
  }, [user, profile]);

  // Handle deep linking from achievement notifications
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('section') === 'achievements') {
      setAutoExpandAchievements(true);
      const achId = params.get('achievementId');
      if (achId) setHighlightAchievementId(achId);
    }

    // Listen for navigation messages from service worker
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'NAVIGATE_TO' && event.data.url?.includes('section=achievements')) {
        setAutoExpandAchievements(true);
        if (event.data.data?.achievementId) setHighlightAchievementId(event.data.data.achievementId);
      }
    };
    
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleMessage);
    }
    return () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleMessage);
      }
    };
  }, []);



  const loadFavorites = async () => setFavorites(user ? await fetchFavorites(user.id) : getLocalFavorites());
  const loadReminders = async () => setReminders(user ? await fetchReminders(user.id) : getLocalReminders());
  const fetchCheckInDates = async () => { if (!user) return; const { data } = await supabase.from('check_ins').select('created_at').eq('user_id', user.id); if (data) setCheckInDates(data.map(d => d.created_at)); };
  const fetchRitualStats = async () => { if (!user) return; const { data } = await supabase.from('ritual_completions').select('duration_seconds').eq('user_id', user.id); if (data) { const minutes = Math.round(data.reduce((sum, r) => sum + (r.duration_seconds || 0), 0) / 60); setRitualStats({ total: data.length, minutes }); } };
  const handleSaveName = async () => { await updateProfile({ spiritual_name: spiritualName }); setEditing(false); };
  const checkAdminStatus = async () => { const exists = await checkIfAnyAdminExists(); setNoAdminExists(!exists); };
  const handleBecomeAdmin = async () => { if (user && await promoteToFirstAdmin(user.id)) { await refreshProfile(); setNoAdminExists(false); } };

  const favoriteRituals = rituals.filter(r => favorites.includes(r.id));
  const formatTime = (t: string) => { const [h,m] = t.split(':').map(Number); return `${h%12||12}:${m.toString().padStart(2,'0')} ${h>=12?'PM':'AM'}`; };
  const stats = [
    { icon: Trophy, label: 'Rituals', value: ritualStats.total, color: 'text-amber-400', bg: 'from-amber-500/20 to-amber-600/10' },
    { icon: Clock, label: 'Minutes', value: ritualStats.minutes, color: 'text-blue-400', bg: 'from-blue-500/20 to-blue-600/10' },
    { icon: Heart, label: 'Favorites', value: favorites.length, color: 'text-rose-400', bg: 'from-rose-500/20 to-rose-600/10' },
    { icon: Bell, label: 'Reminders', value: reminders.length, color: 'text-[#D4AF37]', bg: 'from-[#D4AF37]/20 to-[#D4AF37]/10' },
  ];
  const memberSince = user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : '';
  const shareStats = { totalRituals: ritualStats.total, totalMinutes: ritualStats.minutes, currentStreak: profile?.current_streak || 0, longestStreak: profile?.longest_streak || 0 };
  const isAdmin = profile?.is_admin;

  return (
    <div className="pb-24 px-4 pt-6">
      <div className="flex justify-between items-center mb-2">
        {isAdmin && <div className="flex items-center gap-1 text-xs text-purple-400 bg-purple-500/20 px-2 py-1 rounded-full"><Shield size={12} /> Admin</div>}
        <div className="flex-1" />
        <button onClick={() => setShowNotificationSettings(true)} className="p-2 text-gray-400 hover:text-[#D4AF37]"><BellRing size={20} /></button>
        <button onClick={() => setShowSettings(true)} className="p-2 text-gray-400 hover:text-[#D4AF37]"><Settings size={20} /></button>
      </div>

      <div className="text-center mb-6">
        <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-[#D4AF37]/40 to-[#D4AF37]/10 border-2 border-[#D4AF37]/50 flex items-center justify-center mb-3 relative">
          {profile?.avatar_url ? <img src={profile.avatar_url} alt="" className="w-full h-full rounded-full object-cover" /> : <User size={36} className="text-[#D4AF37]" />}
          {(profile?.current_streak || 0) > 0 && <div className="absolute -bottom-1 -right-1 bg-gradient-to-r from-orange-500 to-red-500 rounded-full px-2 py-0.5 flex items-center gap-1"><Flame size={12} className="text-white" /><span className="text-white text-xs font-medium">{profile?.current_streak}</span></div>}
        </div>
        {editing ? (
          <div className="flex items-center justify-center gap-2"><input value={spiritualName} onChange={(e) => setSpiritualName(e.target.value)} placeholder="Your Spiritual Name" className="bg-[#1a1f35] border border-[#D4AF37]/30 rounded-lg px-3 py-2 text-white text-center text-sm w-48" /><button onClick={handleSaveName} className="p-2 bg-[#D4AF37] rounded-lg"><Check size={16} className="text-[#0a0e1a]" /></button></div>
        ) : (
          <div className="flex items-center justify-center gap-2"><h2 className="text-xl font-light text-white">{profile?.spiritual_name || profile?.full_name || 'Love Warrior'}</h2><button onClick={() => setEditing(true)} className="text-gray-500 hover:text-[#D4AF37]"><Edit2 size={14} /></button></div>
        )}
        <p className="text-gray-500 text-xs mt-1">{user?.email}</p>
        {memberSince && <p className="text-[#D4AF37]/60 text-xs mt-1">Member since {memberSince}</p>}
      </div>

      <div className="grid grid-cols-4 gap-2 mb-5">
        {stats.map((stat, i) => (<div key={i} className={`bg-gradient-to-br ${stat.bg} border border-[#D4AF37]/20 rounded-xl p-3 text-center`}><stat.icon className={`mx-auto mb-1 ${stat.color}`} size={18} /><div className="text-lg font-light text-white">{stat.value}</div><div className="text-[10px] text-gray-500">{stat.label}</div></div>))}
      </div>

      {/* Goal Progress Section */}
      <div className="mb-4">
        <GoalProgressCard key={goalKey} onOpenSettings={() => setShowGoalSettings(true)} />
      </div>

      {/* Badges & Rewards Section */}
      <div className="mb-4">
        <BadgesSection />
      </div>

      {/* Challenge Achievements Section */}
      <div className="mb-4">
        <ChallengeAchievementsSection autoExpand={autoExpandAchievements} highlightAchievementId={highlightAchievementId} />
      </div>




      <div className="mb-5"><StreakCalendar currentStreak={profile?.current_streak || 0} longestStreak={profile?.longest_streak || 0} checkInDates={checkInDates} /></div>

      <div className="mb-4"><SyncStatusIndicator /></div>
      <div className="mb-4"><StorageManagement /></div>

      <div className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl mb-4 overflow-hidden">
        <button onClick={() => setShowAdminTools(!showAdminTools)} className="w-full flex items-center justify-between p-4 text-left hover:bg-[#1a1f35]"><div className="flex items-center gap-2"><Sparkles size={16} className="text-[#D4AF37]" /><span className="text-[#D4AF37] font-medium text-sm">Admin Tools</span></div>{showAdminTools ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}</button>
        {showAdminTools && (
          <div className="p-4 pt-0 space-y-3">
            {noAdminExists && !isAdmin && <button onClick={handleBecomeAdmin} className="w-full flex items-center gap-3 p-3 bg-gradient-to-r from-purple-500/20 to-[#D4AF37]/20 border border-purple-500/40 rounded-xl"><Crown size={20} className="text-purple-400" /><div className="text-left"><p className="text-white text-sm font-medium">Become First Admin</p></div></button>}
            <button onClick={() => setProgramBuilderOpen(true)} className="w-full flex items-center gap-3 p-3 bg-[#1a1f35] rounded-xl hover:bg-[#252b4d]"><GraduationCap size={20} className="text-[#D4AF37]" /><div className="text-left"><p className="text-white text-sm font-medium">Program Builder</p></div></button>
            {isAdmin && <button onClick={() => setUserManagementOpen(true)} className="w-full flex items-center gap-3 p-3 bg-[#1a1f35] rounded-xl hover:bg-[#252b4d]"><Users size={20} className="text-purple-400" /><div className="text-left"><p className="text-white text-sm font-medium">User Management</p></div></button>}
            {isAdmin && <button onClick={() => setAnalyticsOpen(true)} className="w-full flex items-center gap-3 p-3 bg-[#1a1f35] rounded-xl hover:bg-[#252b4d]"><BarChart3 size={20} className="text-emerald-400" /><div className="text-left"><p className="text-white text-sm font-medium">Analytics Dashboard</p></div></button>}
            <AudioGeneratorPanel />
          </div>
        )}
      </div>

      <button onClick={signOut} className="w-full bg-[#1a1f35] border border-red-500/30 rounded-xl py-3 text-red-400 hover:bg-red-500/10 flex items-center justify-center gap-2 text-sm mt-4"><LogOut size={16} /> Sign Out</button>

      {showSettings && <AccountSettings onClose={() => setShowSettings(false)} />}
      {showNotificationSettings && <NotificationSettings onClose={() => setShowNotificationSettings(false)} />}
      {showGoalSettings && <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"><div className="bg-[#0f1424] rounded-2xl p-6 w-full max-w-md max-h-[80vh] overflow-y-auto"><GoalSettings onGoalUpdated={() => setGoalKey(k => k + 1)} /><button onClick={() => setShowGoalSettings(false)} className="w-full mt-4 py-3 bg-[#1a1f35] text-gray-400 rounded-xl">Close</button></div></div>}
      <ShareModal isOpen={shareModalOpen} onClose={() => setShareModalOpen(false)} type={shareType} stats={shareStats} userName={profile?.spiritual_name || profile?.full_name} />
      <AdminProgramBuilder isOpen={programBuilderOpen} onClose={() => setProgramBuilderOpen(false)} editProgramId={null} onSaved={() => {}} />
      <AdminUserManagement isOpen={userManagementOpen} onClose={() => setUserManagementOpen(false)} />
      <AdminAnalyticsDashboard isOpen={analyticsOpen} onClose={() => setAnalyticsOpen(false)} />
    </div>
  );
};

export default ProfileTab;
