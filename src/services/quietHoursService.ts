import { supabase } from '@/lib/supabase';

export interface QuietHoursSettings {
  id?: string;
  user_id: string;
  is_enabled: boolean;
  start_time: string; // HH:MM format
  end_time: string; // HH:MM format
  timezone: string;
  days_of_week: number[]; // 0=Sunday, 6=Saturday
}

export const getQuietHours = async (userId: string): Promise<QuietHoursSettings | null> => {
  const { data, error } = await supabase
    .from('quiet_hours')
    .select('*')
    .eq('user_id', userId)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching quiet hours:', error);
  }
  return data;
};

export const saveQuietHours = async (settings: QuietHoursSettings): Promise<boolean> => {
  const { error } = await supabase
    .from('quiet_hours')
    .upsert({
      user_id: settings.user_id,
      is_enabled: settings.is_enabled,
      start_time: settings.start_time,
      end_time: settings.end_time,
      timezone: settings.timezone,
      days_of_week: settings.days_of_week,
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' });
  
  if (error) {
    console.error('Error saving quiet hours:', error);
    return false;
  }
  return true;
};

export const deleteQuietHours = async (userId: string): Promise<boolean> => {
  const { error } = await supabase
    .from('quiet_hours')
    .delete()
    .eq('user_id', userId);
  
  if (error) {
    console.error('Error deleting quiet hours:', error);
    return false;
  }
  return true;
};

// Get current time in a specific timezone
const getTimeInTimezone = (timezone: string): { time: string; day: number } => {
  const now = new Date();
  const options: Intl.DateTimeFormatOptions = {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    weekday: 'short'
  };
  
  const formatter = new Intl.DateTimeFormat('en-US', options);
  const parts = formatter.formatToParts(now);
  
  const hour = parts.find(p => p.type === 'hour')?.value || '00';
  const minute = parts.find(p => p.type === 'minute')?.value || '00';
  const weekday = parts.find(p => p.type === 'weekday')?.value || 'Sun';
  
  const dayMap: Record<string, number> = {
    'Sun': 0, 'Mon': 1, 'Tue': 2, 'Wed': 3, 'Thu': 4, 'Fri': 5, 'Sat': 6
  };
  
  return { time: `${hour}:${minute}`, day: dayMap[weekday] || 0 };
};

export const isInQuietHours = (settings: QuietHoursSettings | null): boolean => {
  if (!settings || !settings.is_enabled) return false;
  
  // Get current time in user's timezone
  const { time: currentTime, day: currentDay } = getTimeInTimezone(settings.timezone);
  
  // Check if today is in the quiet hours days
  if (!settings.days_of_week.includes(currentDay)) return false;
  
  const start = settings.start_time;
  const end = settings.end_time;
  
  // Handle overnight quiet hours (e.g., 22:00 to 07:00)
  if (start > end) {
    return currentTime >= start || currentTime < end;
  }
  
  // Same day quiet hours (e.g., 12:00 to 14:00)
  return currentTime >= start && currentTime < end;
};

// Check quiet hours with explicit timezone conversion for server-side use
export const isInQuietHoursUTC = (
  settings: QuietHoursSettings | null, 
  utcNow: Date
): boolean => {
  if (!settings || !settings.is_enabled) return false;
  
  // Convert UTC time to user's timezone
  const { time: currentTime, day: currentDay } = getTimeInTimezone(settings.timezone);
  
  if (!settings.days_of_week.includes(currentDay)) return false;
  
  const start = settings.start_time;
  const end = settings.end_time;
  
  if (start > end) {
    return currentTime >= start || currentTime < end;
  }
  
  return currentTime >= start && currentTime < end;
};

export const getDefaultQuietHours = (userId: string): QuietHoursSettings => ({
  user_id: userId,
  is_enabled: false,
  start_time: '22:00',
  end_time: '07:00',
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  days_of_week: [0, 1, 2, 3, 4, 5, 6]
});
