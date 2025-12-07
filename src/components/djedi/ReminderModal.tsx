import React, { useState, useEffect } from 'react';
import { X, Bell, Clock, Calendar, Trash2, BellRing, CheckCircle, Globe } from 'lucide-react';
import { rituals } from './ritualsData';
import { RitualReminder, createReminder, updateReminder, deleteReminder } from '@/services/remindersService';
import { useAuth } from '@/contexts/AuthContext';
import { isPushSupported, getNotificationPermission, subscribeToPush, hasActiveSubscription, scheduleLocalNotification } from '@/services/notificationService';
import { getTimezonePreferences, detectDeviceTimezone, getTimeInTimezone } from '@/services/timezoneService';

interface ReminderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  existingReminder?: RitualReminder | null;
  preselectedRitualId?: string;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const ReminderModal: React.FC<ReminderModalProps> = ({
  isOpen, onClose, onSave, existingReminder, preselectedRitualId
}) => {
  const { user } = useAuth();
  const [ritualId, setRitualId] = useState(preselectedRitualId || '1');
  const [time, setTime] = useState('08:00');
  const [selectedDays, setSelectedDays] = useState<number[]>([0,1,2,3,4,5,6]);
  const [saving, setSaving] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushSupported] = useState(isPushSupported());
  const [enablingPush, setEnablingPush] = useState(false);
  const [userTimezone, setUserTimezone] = useState('');
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    if (existingReminder) {
      setRitualId(existingReminder.ritual_id);
      setTime(existingReminder.reminder_time);
      setSelectedDays(existingReminder.days_of_week);
    } else if (preselectedRitualId) {
      setRitualId(preselectedRitualId);
    }
    checkPushStatus();
    loadTimezone();
  }, [existingReminder, preselectedRitualId, user]);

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
      setUserTimezone(prefs?.timezone || detectDeviceTimezone().timezone);
    } else {
      setUserTimezone(detectDeviceTimezone().timezone);
    }
  };

  const checkPushStatus = async () => {
    if (user) {
      const subscribed = await hasActiveSubscription(user.id);
      setPushEnabled(subscribed);
    } else {
      setPushEnabled(getNotificationPermission() === 'granted');
    }
  };

  const handleEnablePush = async () => {
    setEnablingPush(true);
    if (user) {
      const success = await subscribeToPush(user.id);
      setPushEnabled(success);
      if (success) loadTimezone();
    }
    setEnablingPush(false);
  };

  const toggleDay = (day: number) => {
    setSelectedDays(prev => prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day].sort());
  };

  const scheduleNextNotification = async (ritualId: string, time: string, days: number[]) => {
    const ritual = rituals.find(r => r.id === ritualId);
    if (!ritual) return;
    const now = new Date();
    const [hours, minutes] = time.split(':').map(Number);
    for (let i = 0; i < 7; i++) {
      const checkDate = new Date(now);
      checkDate.setDate(now.getDate() + i);
      checkDate.setHours(hours, minutes, 0, 0);
      if (days.includes(checkDate.getDay()) && checkDate > now) {
        await scheduleLocalNotification('Time for Your Ritual', `It's time for ${ritual.title}.`, checkDate, ritualId, `reminder-${ritualId}`);
        break;
      }
    }
  };

  const handleSave = async () => {
    if (selectedDays.length === 0) return;
    setSaving(true);
    if (existingReminder) {
      await updateReminder(existingReminder.id, { ritual_id: ritualId, reminder_time: time, days_of_week: selectedDays }, user?.id);
    } else {
      await createReminder({ ritual_id: ritualId, reminder_time: time, days_of_week: selectedDays, is_enabled: true }, user?.id);
    }
    if (pushEnabled || getNotificationPermission() === 'granted') {
      await scheduleNextNotification(ritualId, time, selectedDays);
    }
    setSaving(false);
    onSave();
    onClose();
  };

  const handleDelete = async () => {
    if (!existingReminder) return;
    await deleteReminder(existingReminder.id, user?.id);
    onSave();
    onClose();
  };

  if (!isOpen) return null;

  const selectedRitual = rituals.find(r => r.id === ritualId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
      <div className="bg-[#0f1424] border border-[#D4AF37]/30 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-[#D4AF37]/20">
          <div className="flex items-center gap-2">
            <Bell className="text-[#D4AF37]" size={20} />
            <h2 className="text-white font-medium">{existingReminder ? 'Edit' : 'Set'} Reminder</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white p-1"><X size={20} /></button>
        </div>

        <div className="p-4 space-y-5">
          {/* Timezone Info */}
          {userTimezone && (
            <div className="bg-[#1a1f35] rounded-lg p-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <Globe size={14} className="text-[#D4AF37]" />
                <span>{userTimezone.replace(/_/g, ' ')}</span>
              </div>
              <span className="text-[#D4AF37] text-xs font-medium">{currentTime}</span>
            </div>
          )}

          {pushSupported && !pushEnabled && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <BellRing className="text-amber-400 mt-0.5" size={16} />
                <div className="flex-1">
                  <p className="text-amber-400 text-sm font-medium">Enable Push Notifications</p>
                  <p className="text-gray-400 text-xs mt-1">Get notified even when the app is closed</p>
                  <button onClick={handleEnablePush} disabled={enablingPush} className="mt-2 px-3 py-1.5 bg-amber-500 text-black text-xs font-medium rounded-lg hover:bg-amber-400 disabled:opacity-50">
                    {enablingPush ? 'Enabling...' : 'Enable Notifications'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {pushEnabled && (
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 flex items-center gap-2">
              <CheckCircle className="text-green-400" size={16} />
              <p className="text-green-400 text-sm">Push notifications enabled</p>
            </div>
          )}

          <div>
            <label className="text-gray-400 text-sm mb-2 block">Select Ritual</label>
            <select value={ritualId} onChange={(e) => setRitualId(e.target.value)} className="w-full bg-[#1a1f35] border border-[#D4AF37]/20 rounded-lg p-3 text-white focus:border-[#D4AF37]/50 outline-none">
              {rituals.map(r => (<option key={r.id} value={r.id}>{r.title} ({r.duration})</option>))}
            </select>
          </div>

          <div>
            <label className="text-gray-400 text-sm mb-2 flex items-center gap-2"><Clock size={14} /> Reminder Time (your timezone)</label>
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="w-full bg-[#1a1f35] border border-[#D4AF37]/20 rounded-lg p-3 text-white focus:border-[#D4AF37]/50 outline-none" />
          </div>

          <div>
            <label className="text-gray-400 text-sm mb-2 flex items-center gap-2"><Calendar size={14} /> Repeat On</label>
            <div className="flex gap-2">
              {DAYS.map((day, i) => (
                <button key={day} onClick={() => toggleDay(i)} className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${selectedDays.includes(i) ? 'bg-[#D4AF37] text-black' : 'bg-[#1a1f35] text-gray-400 hover:text-white'}`}>{day}</button>
              ))}
            </div>
          </div>

          {selectedRitual && (
            <div className="bg-[#1a1f35]/50 rounded-lg p-3 border border-[#D4AF37]/10">
              <p className="text-gray-400 text-xs mb-1">You'll be reminded to:</p>
              <p className="text-white font-medium">{selectedRitual.title}</p>
              <p className="text-[#D4AF37] text-sm">at {time} in your timezone</p>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[#D4AF37]/20 flex gap-3">
          {existingReminder && (<button onClick={handleDelete} className="p-3 text-red-400 hover:bg-red-500/10 rounded-lg"><Trash2 size={20} /></button>)}
          <button onClick={onClose} className="flex-1 py-3 text-gray-400 hover:text-white transition-colors">Cancel</button>
          <button onClick={handleSave} disabled={saving || selectedDays.length === 0} className="flex-1 py-3 bg-[#D4AF37] text-black font-medium rounded-lg disabled:opacity-50">{saving ? 'Saving...' : 'Save Reminder'}</button>
        </div>
      </div>
    </div>
  );
};

export default ReminderModal;
