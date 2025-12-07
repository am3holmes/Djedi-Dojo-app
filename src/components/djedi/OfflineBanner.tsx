import React, { useState, useEffect, useRef } from 'react';
import { WifiOff, RefreshCw, Database, Wifi, Check } from 'lucide-react';
import { useAppContext } from '@/contexts/AppContext';

type BannerState = 'offline' | 'retrying' | 'success' | 'hidden';

const OfflineBanner: React.FC = () => {
  const { isOnline, pendingSyncCount } = useAppContext();
  const [bannerState, setBannerState] = useState<BannerState>(isOnline ? 'hidden' : 'offline');
  const [retryMessage, setRetryMessage] = useState<string>('');
  const wasOfflineRef = useRef(!isOnline);
  const hideTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);

    if (!isOnline) {
      wasOfflineRef.current = true;
      setBannerState('offline');
      setRetryMessage('');
    } else if (wasOfflineRef.current) {
      // Show success state briefly when coming back online
      setBannerState('success');
      setRetryMessage('Connection restored!');
      hideTimeoutRef.current = setTimeout(() => {
        setBannerState('hidden');
        wasOfflineRef.current = false;
      }, 3000);
    }

    return () => {
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
    };
  }, [isOnline]);

  const handleRetryConnection = async () => {
    if (bannerState === 'retrying') return;
    setBannerState('retrying');
    setRetryMessage('Checking connection...');

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      await fetch('https://www.google.com/favicon.ico', {
        mode: 'no-cors',
        cache: 'no-store',
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (navigator.onLine) {
        window.dispatchEvent(new Event('online'));
        setRetryMessage('Connected!');
      } else {
        setRetryMessage('Still offline');
        setTimeout(() => {
          setBannerState('offline');
          setRetryMessage('');
        }, 2000);
      }
    } catch {
      setRetryMessage('No connection');
      setTimeout(() => {
        setBannerState('offline');
        setRetryMessage('');
      }, 2000);
    }
  };

  if (bannerState === 'hidden') return null;

  const isSuccess = bannerState === 'success';
  const isRetrying = bannerState === 'retrying';

  return (
    <div
      className={`fixed top-0 left-0 right-0 z-[100] transform transition-all duration-500 ease-out ${
        bannerState !== 'hidden' ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
      }`}
    >
      <div className={`border-b shadow-lg transition-colors duration-300 ${
        isSuccess 
          ? 'bg-gradient-to-r from-emerald-900 via-green-900 to-emerald-900 border-emerald-700/50 shadow-emerald-900/20'
          : 'bg-gradient-to-r from-amber-900 via-orange-900 to-amber-900 border-amber-700/50 shadow-amber-900/20'
      }`}>
        <div className="max-w-md mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                  isSuccess ? 'bg-emerald-800/50' : 'bg-amber-800/50'
                }`}>
                  {isSuccess ? (
                    <Wifi className="w-5 h-5 text-emerald-300" />
                  ) : (
                    <WifiOff className="w-5 h-5 text-amber-300" />
                  )}
                </div>
                <span className={`absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full ${
                  isSuccess ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
                }`}>
                  {isSuccess && <Check className="w-3 h-3 text-emerald-900" />}
                </span>
              </div>
              <div>
                <p className={`text-sm font-semibold ${isSuccess ? 'text-emerald-100' : 'text-amber-100'}`}>
                  {isSuccess ? 'Back Online' : 'Offline Mode'}
                </p>
                <p className={`text-xs ${isSuccess ? 'text-emerald-300/80' : 'text-amber-300/80'}`}>
                  {retryMessage || (isSuccess ? 'Syncing your changes...' : 'Changes saved locally')}
                </p>
              </div>
            </div>

            {!isSuccess && (
              <button
                onClick={handleRetryConnection}
                disabled={isRetrying}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isRetrying
                    ? 'bg-amber-800/50 text-amber-400 cursor-wait'
                    : 'bg-amber-700/50 hover:bg-amber-600/50 text-amber-100 active:scale-95'
                }`}
              >
                <RefreshCw className={`w-4 h-4 ${isRetrying ? 'animate-spin' : ''}`} />
                <span>Retry</span>
              </button>
            )}
          </div>

          {!isSuccess && pendingSyncCount > 0 && (
            <div className="mt-3 pt-3 border-t border-amber-700/30">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-amber-200">
                  <Database className="w-3.5 h-3.5" />
                  <span>{pendingSyncCount} pending change{pendingSyncCount !== 1 ? 's' : ''}</span>
                </div>
                <span className="text-amber-400/70">Will sync when online</span>
              </div>
              <div className="mt-2 h-1 bg-amber-950 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-amber-500 to-orange-400 rounded-full animate-pulse w-full" />
              </div>
            </div>
          )}
        </div>
      </div>
      <div className={`h-1 bg-gradient-to-r from-transparent to-transparent ${
        isSuccess ? 'via-emerald-500/30' : 'via-amber-500/30'
      }`} />
    </div>
  );
};

export default OfflineBanner;
