import React, { useState, useEffect, useRef } from 'react';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { useAppContext } from '@/contexts/AppContext';
import BottomNav from './djedi/BottomNav';
import HomeTab from './djedi/HomeTab';
import RitualsTab from './djedi/RitualsTab';
import ProgramsTab from './djedi/ProgramsTab';
import ProfileTab from './djedi/ProfileTab';
import CommunityTab from './djedi/CommunityTab';
import RitualPlayer from './djedi/RitualPlayer';
import AuthModal from './djedi/AuthModal';
import OfflineBanner from './djedi/OfflineBanner';
import NotificationBanner from './djedi/NotificationBanner';
import UndoHistoryPanel from './djedi/UndoHistoryPanel';
import { rituals } from './djedi/ritualsData';
import { checkAndTriggerReminders, getNotificationPermission } from '@/services/notificationService';
import { fetchReminders, getLocalReminders } from '@/services/remindersService';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';



const AppContent: React.FC = () => {
  const { user, loading } = useAuth();
  const { isOnline, pendingSyncCount } = useAppContext();
  const [activeTab, setActiveTab] = useState('home');
  const [showRitualPlayer, setShowRitualPlayer] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [selectedRitual, setSelectedRitual] = useState(rituals[0]);
  const reminderCheckRef = useRef<NodeJS.Timeout | null>(null);
  const lastCheckedMinute = useRef<string>('');
  const [showOfflineBanner, setShowOfflineBanner] = useState(!isOnline);

  // Handle deep linking from URL params (e.g., from achievement notifications)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab');
    if (tab && ['home', 'rituals', 'programs', 'community', 'profile'].includes(tab)) {
      if ((tab === 'profile' || tab === 'community') && !user) {
        setShowAuthModal(true);
      } else {
        setActiveTab(tab);
      }
    }
  }, [user]);

  // Listen for navigation messages from service worker (achievement deep links)
  useEffect(() => {
    const handleNavigateMessage = (event: MessageEvent) => {
      if (event.data?.type === 'NAVIGATE_TO') {
        const url = new URL(event.data.url, window.location.origin);
        const tab = url.searchParams.get('tab');
        if (tab && ['home', 'rituals', 'programs', 'community', 'profile'].includes(tab)) {
          if ((tab === 'profile' || tab === 'community') && !user) {
            setShowAuthModal(true);
          } else {
            setActiveTab(tab);
          }
        }
      }
    };
    
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleNavigateMessage);
    }
    return () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleNavigateMessage);
      }
    };
  }, [user]);

  useEffect(() => {
    if (!isOnline) setShowOfflineBanner(true);
    else { const timer = setTimeout(() => setShowOfflineBanner(false), 3500); return () => clearTimeout(timer); }
  }, [isOnline]);

  useEffect(() => {
    const handleNotificationClick = (event: CustomEvent) => {
      const { ritualId } = event.detail;
      if (ritualId) handlePlayRitual(ritualId);
    };
    window.addEventListener('ritual-notification-click', handleNotificationClick as EventListener);
    
    const checkReminders = async () => {
      const now = new Date();
      const currentMinute = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
      if (currentMinute === lastCheckedMinute.current) return;
      lastCheckedMinute.current = currentMinute;
      if (getNotificationPermission() !== 'granted') return;
      const reminders = user ? await fetchReminders(user.id) : getLocalReminders();
      await checkAndTriggerReminders(reminders, rituals, user?.id);
    };
    
    checkReminders();
    reminderCheckRef.current = setInterval(checkReminders, 30000);
    
    return () => {
      window.removeEventListener('ritual-notification-click', handleNotificationClick as EventListener);
      if (reminderCheckRef.current) clearInterval(reminderCheckRef.current);
    };
  }, [user]);

  const handleTabChange = (tab: string) => {
    if ((tab === 'profile' || tab === 'community') && !user) { setShowAuthModal(true); return; }
    setActiveTab(tab);
  };



  const handleStartDailyRitual = () => {
    const dailyRitual = rituals.find(r => r.category === 'Coherence') || rituals[0];
    setSelectedRitual(dailyRitual);
    setShowRitualPlayer(true);
  };

  const handlePlayRitual = (ritualId: string) => {
    const ritual = rituals.find(r => r.id === ritualId);
    if (ritual) { setSelectedRitual(ritual); setShowRitualPlayer(true); }
  };

  const handleGoalProgress = (message: string) => {
    const isBadge = message.toLowerCase().includes('badge');
    const isRitual = message.toLowerCase().includes('ritual unlocked');
    toast.success(message, {
      duration: isBadge || isRitual ? 6000 : 4000,
      style: { 
        background: isBadge ? 'linear-gradient(135deg, #1a1f35, #2d1f4d)' : '#1a1f35', 
        border: `1px solid ${isBadge ? 'rgba(147, 51, 234, 0.5)' : 'rgba(212, 175, 55, 0.3)'}`, 
        color: isBadge ? '#a78bfa' : '#D4AF37' 
      }
    });
  };



  const renderTab = () => {
    switch (activeTab) {
      case 'home': return <HomeTab onStartRitual={handleStartDailyRitual} onAuthClick={() => setShowAuthModal(true)} onPlayRitual={handlePlayRitual} />;
      case 'rituals': return <RitualsTab />;
      case 'programs': return <ProgramsTab />;
      case 'community': return user ? <CommunityTab /> : null;
      case 'profile': return user ? <ProfileTab /> : null;
      default: return <HomeTab onStartRitual={handleStartDailyRitual} onAuthClick={() => setShowAuthModal(true)} onPlayRitual={handlePlayRitual} />;
    }
  };


  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0e1a] flex items-center justify-center">
        <div className="w-12 h-12 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }




  const getBannerPadding = () => {
    if (!showOfflineBanner) return '';
    return !isOnline && pendingSyncCount > 0 ? 'pt-[110px]' : 'pt-[76px]';
  };



  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white font-sans">
      <OfflineBanner />
      <NotificationBanner />
      <Toaster position="top-center" />
      <main className={`max-w-md mx-auto transition-all duration-500 ${getBannerPadding()}`}>
        {renderTab()}
      </main>
      <BottomNav activeTab={activeTab} onTabChange={handleTabChange} />
      <RitualPlayer isOpen={showRitualPlayer} onClose={() => setShowRitualPlayer(false)} ritual={selectedRitual} onGoalProgress={handleGoalProgress} />
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
      <UndoHistoryPanel />
    </div>
  );

};

const AppLayout: React.FC = () => (
  <AuthProvider>
    <AppContent />
  </AuthProvider>
);

export default AppLayout;
