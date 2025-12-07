import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { initDatabase } from '@/services/offlineStorage';
import { syncQueueManager, SyncProgress } from '@/services/syncQueueManager';
import { initializeNotifications } from '@/services/notificationService';

interface SnoozeEvent {
  title: string;
  body: string;
  originalTime: string;
  snoozeMinutes: number;
  ritualId?: string;
}

interface AppContextType {
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  isOnline: boolean;
  offlineReady: boolean;
  syncProgress: SyncProgress;
  pendingSyncCount: number;
  triggerSync: (userId: string) => Promise<void>;
  autoSyncEnabled: boolean;
  setAutoSyncEnabled: (enabled: boolean) => void;
  lastSnoozeEvent: SnoozeEvent | null;
}

const defaultSyncProgress: SyncProgress = {
  total: 0,
  completed: 0,
  failed: 0,
  inProgress: false,
  errors: [],
};

const defaultAppContext: AppContextType = {
  sidebarOpen: false,
  toggleSidebar: () => {},
  isOnline: true,
  offlineReady: false,
  syncProgress: defaultSyncProgress,
  pendingSyncCount: 0,
  triggerSync: async () => {},
  autoSyncEnabled: true,
  setAutoSyncEnabled: () => {},
  lastSnoozeEvent: null,
};

const AppContext = createContext<AppContextType>(defaultAppContext);

export const useAppContext = () => useContext(AppContext);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [offlineReady, setOfflineReady] = useState(false);
  const [syncProgress, setSyncProgress] = useState<SyncProgress>(defaultSyncProgress);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [lastSnoozeEvent, setLastSnoozeEvent] = useState<SnoozeEvent | null>(null);

  useEffect(() => {
    initDatabase()
      .then(() => {
        setOfflineReady(true);
        console.log('Offline storage initialized');
      })
      .catch((err) => {
        console.error('Failed to initialize offline storage:', err);
      });

    const unsubscribe = syncQueueManager.subscribe((progress) => {
      setSyncProgress(progress);
    });

    loadPendingCount();

    // Initialize notifications with user ID for snooze handling
    const storedUserId = localStorage.getItem('djedi_user_id');
    if (storedUserId) {
      setPendingUserId(storedUserId);
      initializeNotifications(storedUserId);
    } else {
      initializeNotifications();
    }

    // Listen for snooze events from service worker
    const handleSnoozeEvent = (event: CustomEvent<SnoozeEvent>) => {
      setLastSnoozeEvent(event.detail);
      // Clear after 5 seconds
      setTimeout(() => setLastSnoozeEvent(null), 5000);
    };

    window.addEventListener('notification-snoozed', handleSnoozeEvent as EventListener);

    return () => {
      unsubscribe();
      window.removeEventListener('notification-snoozed', handleSnoozeEvent as EventListener);
    };
  }, []);

  const loadPendingCount = async () => {
    const count = await syncQueueManager.getPendingCount();
    setPendingSyncCount(count);
  };

  const triggerSync = useCallback(async (userId: string) => {
    if (!isOnline || syncProgress.inProgress) return;
    await syncQueueManager.startSync(userId);
    await loadPendingCount();
  }, [isOnline, syncProgress.inProgress]);

  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true);
      console.log('Back online - checking for pending sync...');
      const count = await syncQueueManager.getPendingCount();
      setPendingSyncCount(count);
      
      if (autoSyncEnabled && count > 0 && pendingUserId) {
        console.log(`Auto-syncing ${count} pending items...`);
        setTimeout(() => {
          syncQueueManager.startSync(pendingUserId);
        }, 2000);
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      console.log('Gone offline - changes will be saved locally');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [autoSyncEnabled, pendingUserId]);

  useEffect(() => {
    const storedUserId = localStorage.getItem('djedi_user_id');
    if (storedUserId) {
      setPendingUserId(storedUserId);
    }
  }, []);

  const toggleSidebar = () => {
    setSidebarOpen(prev => !prev);
  };

  return (
    <AppContext.Provider
      value={{
        sidebarOpen,
        toggleSidebar,
        isOnline,
        offlineReady,
        syncProgress,
        pendingSyncCount,
        triggerSync,
        autoSyncEnabled,
        setAutoSyncEnabled,
        lastSnoozeEvent,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
