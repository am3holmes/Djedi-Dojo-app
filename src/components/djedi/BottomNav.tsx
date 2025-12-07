import React from 'react';
import { Home, Flame, Circle, User, GraduationCap, Cloud, CloudOff, RefreshCw, Users } from 'lucide-react';
import { useAppContext } from '@/contexts/AppContext';

interface BottomNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onTabChange }) => {
  const { isOnline, pendingSyncCount, syncProgress } = useAppContext();
  
  const tabs = [
    { id: 'home', label: 'Dojo', icon: Home },
    { id: 'rituals', label: 'Rituals', icon: Flame },
    { id: 'programs', label: 'Programs', icon: GraduationCap },
    { id: 'community', label: 'Community', icon: Users },
    { id: 'profile', label: 'Profile', icon: User },
  ];


  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-[#0a0e1a]/95 backdrop-blur-lg border-t border-[#D4AF37]/20 px-2 py-2 z-50">
      {/* Sync status bar */}
      {(syncProgress.inProgress || pendingSyncCount > 0 || !isOnline) && (
        <div className="absolute -top-6 left-0 right-0 flex justify-center">
          <div className={`px-3 py-1 rounded-t-lg text-xs flex items-center gap-1.5 ${
            !isOnline ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30 border-b-0' :
            syncProgress.inProgress ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30 border-b-0' :
            'bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/30 border-b-0'
          }`}>
            {!isOnline ? (
              <><CloudOff size={12} /> Offline</>
            ) : syncProgress.inProgress ? (
              <><RefreshCw size={12} className="animate-spin" /> Syncing {syncProgress.completed}/{syncProgress.total}</>
            ) : (
              <><Cloud size={12} /> {pendingSyncCount} pending</>
            )}
          </div>
        </div>
      )}
      
      <div className="flex justify-around items-center max-w-md mx-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const showBadge = tab.id === 'profile' && pendingSyncCount > 0 && !syncProgress.inProgress;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center gap-1 px-2 py-2 rounded-xl transition-all duration-300 relative ${
                isActive 
                  ? 'text-[#D4AF37]' 
                  : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              <div className={`p-1.5 rounded-full transition-all duration-300 ${
                isActive ? 'bg-[#D4AF37]/10' : ''
              }`}>
                <Icon size={18} strokeWidth={isActive ? 2 : 1.5} />
              </div>
              <span className="text-[9px] font-medium tracking-wide">{tab.label}</span>
              {showBadge && (
                <span className="absolute top-0 right-0 w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
