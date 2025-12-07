import React, { useState, useEffect } from 'react';
import { Moon, Clock, Loader2, Check, Calendar, Globe, RefreshCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { 
  QuietHoursSettings as QuietHoursType, 
  getQuietHours, 
  saveQuietHours, 
  getDefaultQuietHours 
} from '@/services/quietHoursService';
import {
  detectDeviceTimezone,
  getTimezonePreferences,
  saveTimezonePreferences,
  getTimeInTimezone,
  COMMON_TIMEZONES
} from '@/services/timezoneService';

interface QuietHoursSettingsProps {
  onSaved?: () => void;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const QuietHoursSettings: React.FC<QuietHoursSettingsProps> = ({ onSaved }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<QuietHoursType | null>(null);
  const [currentTime, setCurrentTime] = useState('');
  const [autoDetect, setAutoDetect] = useState(true);

  useEffect(() => {
    if (user) loadSettings();
  }, [user]);

  useEffect(() => {
    if (settings?.timezone) {
      setCurrentTime(getTimeInTimezone(settings.timezone));
      const interval = setInterval(() => {
        setCurrentTime(getTimeInTimezone(settings.timezone));
      }, 60000);
      return () => clearInterval(interval);
    }
  }, [settings?.timezone]);

  const loadSettings = async () => {
    if (!user) return;
    setLoading(true);
    const [quietData, tzData] = await Promise.all([
      getQuietHours(user.id),
      getTimezonePreferences(user.id)
    ]);
    const detected = detectDeviceTimezone();
    const tz = tzData?.timezone || detected.timezone;
    setAutoDetect(tzData?.auto_detect ?? true);
    setSettings(quietData || { ...getDefaultQuietHours(user.id), timezone: tz });
    setLoading(false);
  };

  const handleSyncTimezone = async () => {
    if (!settings || !user) return;
    const detected = detectDeviceTimezone();
    setSettings({ ...settings, timezone: detected.timezone });
    await saveTimezonePreferences({
      user_id: user.id,
      timezone: detected.timezone,
      auto_detect: true,
      utc_offset_minutes: detected.offsetMinutes
    });
  };

  const handleTimezoneChange = async (tz: string) => {
    if (!settings || !user) return;
    setSettings({ ...settings, timezone: tz });
    setAutoDetect(false);
    await saveTimezonePreferences({
      user_id: user.id,
      timezone: tz,
      auto_detect: false,
      utc_offset_minutes: 0
    });
  };

  const handleSave = async () => {
    if (!settings || !user) return;
    setSaving(true);
    await saveQuietHours({ ...settings, user_id: user.id });
    setSaving(false);
    onSaved?.();
  };

  const toggleDay = (day: number) => {
    if (!settings) return;
    const days = settings.days_of_week.includes(day)
      ? settings.days_of_week.filter(d => d !== day)
      : [...settings.days_of_week, day].sort();
    setSettings({ ...settings, days_of_week: days });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-6">
        <Loader2 className="animate-spin text-[#D4AF37]" size={24} />
      </div>
    );
  }

  if (!settings) return null;

  return (
    <div className="space-y-4">
      {/* Timezone Section */}
      <div className="bg-[#1a1f35] rounded-xl border border-[#D4AF37]/20 p-3">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-gray-400 text-xs">
            <Globe size={14} />
            <span>Your Timezone</span>
          </div>
          <button onClick={handleSyncTimezone} className="text-[#D4AF37] text-xs flex items-center gap-1 hover:underline">
            <RefreshCw size={12} /> Auto-detect
          </button>
        </div>
        <select
          value={settings.timezone}
          onChange={(e) => handleTimezoneChange(e.target.value)}
          className="w-full bg-[#0f1424] border border-[#D4AF37]/20 rounded-lg px-3 py-2 text-white text-sm"
        >
          {COMMON_TIMEZONES.map(tz => (
            <option key={tz.value} value={tz.value}>{tz.label}</option>
          ))}
        </select>
        <div className="mt-2 text-xs text-gray-500">
          Current time: <span className="text-[#D4AF37]">{currentTime}</span>
        </div>
      </div>

      {/* Enable Toggle */}
      <div className="flex items-center justify-between p-3 bg-[#1a1f35] rounded-xl border border-[#D4AF37]/20">
        <div className="flex items-center gap-3">
          <Moon size={20} className="text-indigo-400" />
          <div>
            <div className="text-white font-medium text-sm">Quiet Hours</div>
            <div className="text-gray-500 text-xs">Pause notifications during set times</div>
          </div>
        </div>
        <button
          onClick={() => setSettings({ ...settings, is_enabled: !settings.is_enabled })}
          className={`w-12 h-6 rounded-full transition-colors relative ${settings.is_enabled ? 'bg-indigo-500' : 'bg-gray-600'}`}
        >
          <div className={`absolute w-5 h-5 bg-white rounded-full top-0.5 transition-transform ${settings.is_enabled ? 'translate-x-6' : 'translate-x-0.5'}`} />
        </button>
      </div>

      {settings.is_enabled && (
        <>
          <div className="bg-[#1a1f35] rounded-xl border border-[#D4AF37]/20 p-3">
            <div className="flex items-center gap-2 mb-3 text-gray-400 text-xs">
              <Clock size={14} /><span>Time Range</span>
            </div>
            <div className="flex items-center gap-2">
              <input type="time" value={settings.start_time} onChange={(e) => setSettings({ ...settings, start_time: e.target.value })} className="flex-1 bg-[#0f1424] border border-[#D4AF37]/20 rounded-lg px-3 py-2 text-white text-sm" />
              <span className="text-gray-500 text-sm">to</span>
              <input type="time" value={settings.end_time} onChange={(e) => setSettings({ ...settings, end_time: e.target.value })} className="flex-1 bg-[#0f1424] border border-[#D4AF37]/20 rounded-lg px-3 py-2 text-white text-sm" />
            </div>
          </div>

          <div className="bg-[#1a1f35] rounded-xl border border-[#D4AF37]/20 p-3">
            <div className="flex items-center gap-2 mb-3 text-gray-400 text-xs">
              <Calendar size={14} /><span>Active Days</span>
            </div>
            <div className="flex gap-1">
              {DAYS.map((day, i) => (
                <button key={day} onClick={() => toggleDay(i)} className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors ${settings.days_of_week.includes(i) ? 'bg-indigo-500 text-white' : 'bg-[#0f1424] text-gray-500 hover:text-gray-300'}`}>{day}</button>
              ))}
            </div>
          </div>

          <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-3 text-xs text-indigo-300">
            Notifications silenced {settings.start_time} - {settings.end_time} in your timezone
          </div>
        </>
      )}

      <button onClick={handleSave} disabled={saving} className="w-full py-3 bg-[#D4AF37] text-black rounded-xl font-medium hover:bg-[#c9a432] transition-colors flex items-center justify-center gap-2">
        {saving ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
        Save Settings
      </button>
    </div>
  );
};

export default QuietHoursSettings;
