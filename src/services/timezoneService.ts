import { supabase } from '@/lib/supabase';

export interface TimezonePreferences {
  id?: string;
  user_id: string;
  timezone: string;
  auto_detect: boolean;
  utc_offset_minutes: number;
  last_detected_at?: string;
}

// Common timezone list for dropdown
export const COMMON_TIMEZONES = [
  { value: 'Pacific/Honolulu', label: 'Hawaii (HST)' },
  { value: 'America/Anchorage', label: 'Alaska (AKST)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PST)' },
  { value: 'America/Denver', label: 'Mountain Time (MST)' },
  { value: 'America/Chicago', label: 'Central Time (CST)' },
  { value: 'America/New_York', label: 'Eastern Time (EST)' },
  { value: 'America/Sao_Paulo', label: 'Brasilia (BRT)' },
  { value: 'Europe/London', label: 'London (GMT)' },
  { value: 'Europe/Paris', label: 'Paris (CET)' },
  { value: 'Europe/Berlin', label: 'Berlin (CET)' },
  { value: 'Asia/Dubai', label: 'Dubai (GST)' },
  { value: 'Asia/Kolkata', label: 'India (IST)' },
  { value: 'Asia/Singapore', label: 'Singapore (SGT)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEST)' },
  { value: 'Pacific/Auckland', label: 'Auckland (NZST)' },
];

export const detectDeviceTimezone = (): { timezone: string; offsetMinutes: number } => {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const offsetMinutes = -new Date().getTimezoneOffset();
  return { timezone, offsetMinutes };
};

export const getTimezonePreferences = async (userId: string): Promise<TimezonePreferences | null> => {
  const { data, error } = await supabase
    .from('user_timezone_preferences')
    .select('*')
    .eq('user_id', userId)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching timezone:', error);
  }
  return data;
};

export const saveTimezonePreferences = async (prefs: TimezonePreferences): Promise<boolean> => {
  const { error } = await supabase
    .from('user_timezone_preferences')
    .upsert({
      user_id: prefs.user_id,
      timezone: prefs.timezone,
      auto_detect: prefs.auto_detect,
      utc_offset_minutes: prefs.utc_offset_minutes,
      last_detected_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' });
  
  if (error) {
    console.error('Error saving timezone:', error);
    return false;
  }
  return true;
};

export const syncDeviceTimezone = async (userId: string): Promise<TimezonePreferences> => {
  const detected = detectDeviceTimezone();
  const prefs: TimezonePreferences = {
    user_id: userId,
    timezone: detected.timezone,
    auto_detect: true,
    utc_offset_minutes: detected.offsetMinutes
  };
  await saveTimezonePreferences(prefs);
  return prefs;
};

export const convertToUserTimezone = (utcDate: Date, timezone: string): Date => {
  const str = utcDate.toLocaleString('en-US', { timeZone: timezone });
  return new Date(str);
};

export const convertToUTC = (localDate: Date, timezone: string): Date => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
  });
  const parts = formatter.formatToParts(localDate);
  const get = (type: string) => parts.find(p => p.type === type)?.value || '0';
  const localStr = `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}:${get('second')}`;
  const offset = new Date(localStr).getTime() - localDate.getTime();
  return new Date(localDate.getTime() + offset);
};

export const getTimeInTimezone = (timezone: string): string => {
  return new Date().toLocaleTimeString('en-US', { 
    timeZone: timezone, hour: '2-digit', minute: '2-digit', hour12: true 
  });
};

export const getDefaultTimezonePreferences = (userId: string): TimezonePreferences => {
  const detected = detectDeviceTimezone();
  return {
    user_id: userId,
    timezone: detected.timezone,
    auto_detect: true,
    utc_offset_minutes: detected.offsetMinutes
  };
};

// Extended timezone list with more global options
export const EXTENDED_TIMEZONES = [
  { value: 'Pacific/Midway', label: 'Midway Island (SST)', offset: -11 },
  { value: 'Pacific/Honolulu', label: 'Hawaii (HST)', offset: -10 },
  { value: 'America/Anchorage', label: 'Alaska (AKST)', offset: -9 },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PST)', offset: -8 },
  { value: 'America/Phoenix', label: 'Arizona (MST)', offset: -7 },
  { value: 'America/Denver', label: 'Mountain Time (MST)', offset: -7 },
  { value: 'America/Chicago', label: 'Central Time (CST)', offset: -6 },
  { value: 'America/New_York', label: 'Eastern Time (EST)', offset: -5 },
  { value: 'America/Halifax', label: 'Atlantic Time (AST)', offset: -4 },
  { value: 'America/Sao_Paulo', label: 'Brasilia (BRT)', offset: -3 },
  { value: 'Atlantic/South_Georgia', label: 'Mid-Atlantic (GST)', offset: -2 },
  { value: 'Atlantic/Azores', label: 'Azores (AZOT)', offset: -1 },
  { value: 'Europe/London', label: 'London (GMT)', offset: 0 },
  { value: 'Europe/Paris', label: 'Paris (CET)', offset: 1 },
  { value: 'Europe/Berlin', label: 'Berlin (CET)', offset: 1 },
  { value: 'Europe/Helsinki', label: 'Helsinki (EET)', offset: 2 },
  { value: 'Europe/Moscow', label: 'Moscow (MSK)', offset: 3 },
  { value: 'Asia/Dubai', label: 'Dubai (GST)', offset: 4 },
  { value: 'Asia/Karachi', label: 'Karachi (PKT)', offset: 5 },
  { value: 'Asia/Kolkata', label: 'India (IST)', offset: 5.5 },
  { value: 'Asia/Dhaka', label: 'Dhaka (BST)', offset: 6 },
  { value: 'Asia/Bangkok', label: 'Bangkok (ICT)', offset: 7 },
  { value: 'Asia/Singapore', label: 'Singapore (SGT)', offset: 8 },
  { value: 'Asia/Hong_Kong', label: 'Hong Kong (HKT)', offset: 8 },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)', offset: 9 },
  { value: 'Australia/Sydney', label: 'Sydney (AEST)', offset: 10 },
  { value: 'Pacific/Auckland', label: 'Auckland (NZST)', offset: 12 },
];

export const getTimezoneLabel = (timezone: string): string => {
  const found = [...COMMON_TIMEZONES, ...EXTENDED_TIMEZONES].find(tz => tz.value === timezone);
  return found?.label || timezone;
};

export const formatDateInTimezone = (date: Date, timezone: string, format: 'short' | 'long' = 'short'): string => {
  const options: Intl.DateTimeFormatOptions = format === 'short' 
    ? { timeZone: timezone, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }
    : { timeZone: timezone, weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' };
  return date.toLocaleString('en-US', options);
};

// Get DST-aware timezone abbreviation (shows PDT vs PST, etc.)
export const getDSTAwareAbbreviation = (timezone: string): string => {
  const date = new Date();
  const parts = new Intl.DateTimeFormat('en-US', { 
    timeZone: timezone, 
    timeZoneName: 'short' 
  }).formatToParts(date);
  return parts.find(p => p.type === 'timeZoneName')?.value || timezone;
};

// Check if current abbreviation indicates DST
export const isCurrentlyDST = (timezone: string): boolean => {
  const abbr = getDSTAwareAbbreviation(timezone);
  // Common DST indicators: PDT, EDT, CDT, MDT, etc. (D = Daylight)
  return abbr.includes('DT') || abbr.includes('ST') === false && abbr.length === 3;
};
