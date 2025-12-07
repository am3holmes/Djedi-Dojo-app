import React from 'react';
import { Clock, X } from 'lucide-react';
import { useAppContext } from '@/contexts/AppContext';
import { formatSnoozeTime } from '@/services/snoozeService';

const NotificationBanner: React.FC = () => {
  const { lastSnoozeEvent } = useAppContext();

  if (!lastSnoozeEvent) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top-2 fade-in duration-300">
      <div className="bg-amber-500/90 backdrop-blur-sm text-black px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 max-w-sm">
        <div className="bg-black/20 p-2 rounded-full">
          <Clock size={18} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate">Reminder Snoozed</p>
          <p className="text-xs text-black/70">
            Will remind you in {formatSnoozeTime(lastSnoozeEvent.snoozeMinutes)}
          </p>
        </div>
      </div>
    </div>
  );
};

export default NotificationBanner;
