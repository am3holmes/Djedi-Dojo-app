import React, { useState, useEffect } from 'react';
import { Bell, BellRing, BellOff, Loader2, Check, AlertTriangle, Send, Smartphone, Moon, Globe, Clock, Trophy } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { isPushSupported, getNotificationPermission, subscribeToPush, unsubscribeFromPush, hasActiveSubscription, sendTestNotification } from '@/services/notificationService';
import { sendTestAchievementNotification } from '@/services/achievementNotificationService';
import { getTimezonePreferences, syncDeviceTimezone, getTimeInTimezone } from '@/services/timezoneService';
import QuietHoursSettings from './QuietHoursSettings';
import SnoozeSettings from './SnoozeSettings';

interface NotificationSettingsProps { onClose: () => void; }

const NotificationSettings: React.FC<NotificationSettingsProps> = ({ onClose }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState('');
  const [pushSupported] = useState(isPushSupported());
  const [permission, setPermission] = useState(getNotificationPermission());
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [activeTab, setActiveTab] = useState<'push' | 'quiet' | 'snooze'>('push');
  const [userTimezone, setUserTimezone] = useState('');
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => { checkSubscription(); loadTimezone(); }, [user]);
  useEffect(() => {
    if (userTimezone) {
      setCurrentTime(getTimeInTimezone(userTimezone));
      const interval = setInterval(() => setCurrentTime(getTimeInTimezone(userTimezone)), 60000);
      return () => clearInterval(interval);
    }
  }, [userTimezone]);

  const loadTimezone = async () => {
    if (user) {
      const prefs = await getTimezonePreferences(user.id);
      if (prefs) setUserTimezone(prefs.timezone);
      else { const synced = await syncDeviceTimezone(user.id); setUserTimezone(synced.timezone); }
    }
  };

  const checkSubscription = async () => {
    if (user) setIsSubscribed(await hasActiveSubscription(user.id));
    setPermission(getNotificationPermission());
  };

  const handleEnablePush = async () => {
    if (!user) return;
    setLoading('enable'); setMessage({ type: '', text: '' });
    const success = await subscribeToPush(user.id);
    if (success) { setIsSubscribed(true); setPermission('granted'); setMessage({ type: 'success', text: 'Push notifications enabled!' }); loadTimezone(); }
    else setMessage({ type: 'error', text: 'Failed to enable. Check browser settings.' });
    setLoading('');
  };

  const handleDisablePush = async () => {
    if (!user) return;
    setLoading('disable');
    if (await unsubscribeFromPush(user.id)) { setIsSubscribed(false); setMessage({ type: 'success', text: 'Push notifications disabled.' }); }
    setLoading('');
  };

  const handleTest = async () => {
    if (!user) return;
    setLoading('test');
    setMessage({ type: (await sendTestNotification(user.id)) ? 'success' : 'error', text: 'Test sent!' });
    setLoading('');
  };

  const handleTestAchievement = async () => {
    if (!user) return;
    setLoading('achievement');
    const success = await sendTestAchievementNotification(user.id);
    setMessage({ type: success ? 'success' : 'error', text: success ? 'Achievement notification sent!' : 'Failed to send.' });
    setLoading('');
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#0f1424] border border-[#D4AF37]/30 rounded-2xl w-full max-w-md p-5 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg text-[#D4AF37] flex items-center gap-2"><Bell size={20} /> Notifications</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-xl">&times;</button>
        </div>

        {user && userTimezone && (
          <div className="bg-[#1a1f35] rounded-lg p-3 mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm"><Globe size={14} className="text-[#D4AF37]" /><span className="text-gray-400">{userTimezone}</span></div>
            <span className="text-[#D4AF37] text-sm font-medium">{currentTime}</span>
          </div>
        )}

        <div className="flex gap-2 mb-4">
          <button onClick={() => setActiveTab('push')} className={`flex-1 py-2 px-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1 ${activeTab === 'push' ? 'bg-[#D4AF37] text-black' : 'bg-[#1a1f35] text-gray-400'}`}><BellRing size={14} /> Push</button>
          <button onClick={() => setActiveTab('quiet')} className={`flex-1 py-2 px-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1 ${activeTab === 'quiet' ? 'bg-indigo-500 text-white' : 'bg-[#1a1f35] text-gray-400'}`}><Moon size={14} /> Quiet</button>
          <button onClick={() => setActiveTab('snooze')} className={`flex-1 py-2 px-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1 ${activeTab === 'snooze' ? 'bg-amber-500 text-black' : 'bg-[#1a1f35] text-gray-400'}`}><Clock size={14} /> Snooze</button>
        </div>

        {message.text && (
          <div className={`p-3 rounded-lg mb-4 text-sm flex items-start gap-2 ${message.type === 'error' ? 'bg-red-500/20 text-red-300' : 'bg-green-500/20 text-green-300'}`}>
            {message.type === 'success' ? <Check size={16} /> : <AlertTriangle size={16} />}{message.text}
          </div>
        )}

        {activeTab === 'push' ? (
          !pushSupported ? (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4"><div className="flex items-center gap-2 text-amber-400 mb-2"><BellOff size={18} /><span className="font-medium">Not Supported</span></div><p className="text-gray-400 text-sm">Push notifications not supported.</p></div>
          ) : !user ? (
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4"><div className="flex items-center gap-2 text-blue-400 mb-2"><Smartphone size={18} /><span className="font-medium">Sign In Required</span></div><p className="text-gray-400 text-sm">Sign in to enable push notifications.</p></div>
          ) : (
            <div className="space-y-3">
              <div className={`rounded-xl p-4 border ${isSubscribed ? 'bg-green-500/10 border-green-500/30' : 'bg-[#1a1f35] border-[#D4AF37]/20'}`}>
                <div className="flex items-center gap-3">
                  {isSubscribed ? <BellRing size={24} className="text-green-400" /> : <BellOff size={24} className="text-gray-400" />}
                  <div><div className={`font-medium ${isSubscribed ? 'text-green-400' : 'text-white'}`}>{isSubscribed ? 'Enabled' : 'Disabled'}</div><div className="text-gray-500 text-sm">{isSubscribed ? 'Reminders in your timezone' : 'Enable for reminders'}</div></div>
                </div>
              </div>
              {isSubscribed ? (
                <>
                  <button onClick={handleDisablePush} disabled={!!loading} className="w-full py-2.5 bg-red-500/20 border border-red-500/30 text-red-400 rounded-xl text-sm font-medium flex items-center justify-center gap-2">{loading === 'disable' ? <Loader2 size={16} className="animate-spin" /> : <BellOff size={16} />} Disable</button>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={handleTest} disabled={!!loading} className="py-2.5 bg-[#1a1f35] border border-[#D4AF37]/20 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2">{loading === 'test' ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Test</button>
                    <button onClick={handleTestAchievement} disabled={!!loading} className="py-2.5 bg-amber-500/20 border border-amber-500/30 text-amber-400 rounded-xl text-sm font-medium flex items-center justify-center gap-2">{loading === 'achievement' ? <Loader2 size={16} className="animate-spin" /> : <Trophy size={16} />} Achievement</button>
                  </div>
                </>
              ) : (
                <button onClick={handleEnablePush} disabled={!!loading} className="w-full py-3 bg-[#D4AF37] text-black rounded-xl font-medium flex items-center justify-center gap-2">{loading === 'enable' ? <Loader2 size={18} className="animate-spin" /> : <BellRing size={18} />} Enable Push</button>
              )}
            </div>
          )
        ) : activeTab === 'quiet' ? <QuietHoursSettings onSaved={() => setMessage({ type: 'success', text: 'Settings saved!' })} /> : <SnoozeSettings />}
      </div>
    </div>
  );
};

export default NotificationSettings;
