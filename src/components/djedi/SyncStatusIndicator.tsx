import React, { useState, useEffect } from 'react';
import { Cloud, CloudOff, RefreshCw, Check, AlertCircle, ChevronDown, ChevronUp, Loader2, X } from 'lucide-react';
import { syncQueueManager, SyncProgress, SyncError } from '@/services/syncQueueManager';
import { useAppContext } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';

interface SyncStatusIndicatorProps {
  compact?: boolean;
}

const SyncStatusIndicator: React.FC<SyncStatusIndicatorProps> = ({ compact = false }) => {
  const { isOnline } = useAppContext();
  const { user } = useAuth();
  const [progress, setProgress] = useState<SyncProgress>({ total: 0, completed: 0, failed: 0, inProgress: false, errors: [] });
  const [pendingCount, setPendingCount] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');
  const [notificationType, setNotificationType] = useState<'success' | 'error'>('success');

  useEffect(() => {
    const unsubscribe = syncQueueManager.subscribe(setProgress);
    loadPendingCount();
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!progress.inProgress && progress.total > 0) {
      if (progress.failed === 0 && progress.completed > 0) {
        showNotif(`${progress.completed} items synced successfully!`, 'success');
      } else if (progress.failed > 0) {
        showNotif(`Sync completed with ${progress.failed} errors`, 'error');
      }
      loadPendingCount();
    }
  }, [progress.inProgress]);

  const loadPendingCount = async () => {
    const count = await syncQueueManager.getPendingCount();
    setPendingCount(count);
  };

  const showNotif = (msg: string, type: 'success' | 'error') => {
    setNotificationMessage(msg);
    setNotificationType(type);
    setShowNotification(true);
    setTimeout(() => setShowNotification(false), 4000);
  };

  const handleManualSync = async () => {
    if (!user || progress.inProgress) return;
    await syncQueueManager.startSync(user.id);
  };

  const progressPercent = progress.total > 0 ? Math.round((progress.completed / progress.total) * 100) : 0;

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        {!isOnline ? (
          <div className="flex items-center gap-1 text-amber-400 text-xs"><CloudOff size={14} /> Offline</div>
        ) : progress.inProgress ? (
          <div className="flex items-center gap-1 text-blue-400 text-xs"><Loader2 size={14} className="animate-spin" /> Syncing...</div>
        ) : pendingCount > 0 ? (
          <button onClick={handleManualSync} className="flex items-center gap-1 text-amber-400 text-xs hover:text-amber-300">
            <RefreshCw size={14} /> {pendingCount} pending
          </button>
        ) : (
          <div className="flex items-center gap-1 text-emerald-400 text-xs"><Check size={14} /> Synced</div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl overflow-hidden">
      {showNotification && (
        <div className={`px-4 py-2 flex items-center justify-between ${notificationType === 'success' ? 'bg-emerald-500/20 border-b border-emerald-500/30' : 'bg-red-500/20 border-b border-red-500/30'}`}>
          <div className="flex items-center gap-2">
            {notificationType === 'success' ? <Check size={16} className="text-emerald-400" /> : <AlertCircle size={16} className="text-red-400" />}
            <span className={`text-sm ${notificationType === 'success' ? 'text-emerald-300' : 'text-red-300'}`}>{notificationMessage}</span>
          </div>
          <button onClick={() => setShowNotification(false)}><X size={14} className="text-gray-400" /></button>
        </div>
      )}
      
      <button onClick={() => setExpanded(!expanded)} className="w-full flex items-center justify-between p-4 hover:bg-[#1a1f35]">
        <div className="flex items-center gap-3">
          {!isOnline ? <CloudOff size={20} className="text-amber-400" /> : progress.inProgress ? <Loader2 size={20} className="text-blue-400 animate-spin" /> : pendingCount > 0 ? <Cloud size={20} className="text-amber-400" /> : <Cloud size={20} className="text-emerald-400" />}
          <div className="text-left">
            <p className="text-white text-sm font-medium">Sync Status</p>
            <p className="text-gray-500 text-xs">
              {!isOnline ? 'Offline - changes saved locally' : progress.inProgress ? `Syncing ${progress.completed}/${progress.total}...` : pendingCount > 0 ? `${pendingCount} items pending sync` : 'All data synced'}
            </p>
          </div>
        </div>
        {expanded ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3">
          {progress.inProgress && (
            <div className="space-y-2">
              <div className="h-2 bg-[#1a1f35] rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-blue-500 to-[#D4AF37] transition-all" style={{ width: `${progressPercent}%` }} />
              </div>
              <p className="text-xs text-gray-400 truncate">{progress.currentItem}</p>
            </div>
          )}

          {progress.errors.length > 0 && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
              <p className="text-red-400 text-xs font-medium mb-2">Sync Errors ({progress.errors.length})</p>
              <div className="space-y-1 max-h-24 overflow-y-auto">
                {progress.errors.slice(0, 3).map((err, i) => (
                  <p key={i} className="text-red-300/70 text-xs truncate">{err.type}: {err.message}</p>
                ))}
              </div>
            </div>
          )}

          {isOnline && pendingCount > 0 && !progress.inProgress && (
            <button onClick={handleManualSync} className="w-full bg-[#D4AF37] text-[#0a0e1a] py-2 rounded-lg text-sm font-medium hover:bg-[#c9a432] flex items-center justify-center gap-2">
              <RefreshCw size={16} /> Sync Now
            </button>
          )}

          {progress.lastSyncTime && (
            <p className="text-gray-500 text-xs text-center">Last sync: {new Date(progress.lastSyncTime).toLocaleString()}</p>
          )}
        </div>
      )}
    </div>
  );
};

export default SyncStatusIndicator;
