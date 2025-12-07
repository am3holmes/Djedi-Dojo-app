import { supabase } from '@/lib/supabase';

export interface RitualReminder {
  id: string;
  user_id?: string;
  ritual_id: string;
  reminder_time: string; // HH:MM format in user's timezone
  days_of_week: number[]; // 0=Sunday, 1=Monday, etc.
  is_enabled: boolean;
  created_at?: string;
  updated_at?: string;
}

const LOCAL_KEY = 'djedi-reminders';

export const getLocalReminders = (): RitualReminder[] => {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
  } catch { return []; }
};

const saveLocalReminders = (reminders: RitualReminder[]) => {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(reminders));
};

export const fetchReminders = async (userId?: string): Promise<RitualReminder[]> => {
  if (!userId) return getLocalReminders();
  
  const { data, error } = await supabase
    .from('ritual_reminders')
    .select('*')
    .eq('user_id', userId)
    .order('reminder_time', { ascending: true });
  
  if (error) {
    console.error('Error fetching reminders:', error);
    return [];
  }
  return data || [];
};

export const createReminder = async (
  reminder: Omit<RitualReminder, 'id' | 'created_at' | 'updated_at'>,
  userId?: string
): Promise<RitualReminder | null> => {
  if (!userId) {
    const local = getLocalReminders();
    const newReminder: RitualReminder = {
      ...reminder,
      id: `local-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    saveLocalReminders([...local, newReminder]);
    return newReminder;
  }

  const { data, error } = await supabase
    .from('ritual_reminders')
    .insert({ ...reminder, user_id: userId })
    .select()
    .single();

  if (error) {
    console.error('Error creating reminder:', error);
    return null;
  }
  return data;
};

export const updateReminder = async (
  id: string,
  updates: Partial<RitualReminder>,
  userId?: string
): Promise<boolean> => {
  if (!userId || id.startsWith('local-')) {
    const local = getLocalReminders();
    const idx = local.findIndex(r => r.id === id);
    if (idx !== -1) {
      local[idx] = { ...local[idx], ...updates, updated_at: new Date().toISOString() };
      saveLocalReminders(local);
      return true;
    }
    return false;
  }

  const { error } = await supabase
    .from('ritual_reminders')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', userId);

  return !error;
};

export const deleteReminder = async (id: string, userId?: string): Promise<boolean> => {
  if (!userId || id.startsWith('local-')) {
    const local = getLocalReminders();
    saveLocalReminders(local.filter(r => r.id !== id));
    return true;
  }

  const { error } = await supabase
    .from('ritual_reminders')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  return !error;
};

export const syncLocalRemindersToCloud = async (userId: string) => {
  const local = getLocalReminders();
  if (local.length === 0) return;

  for (const r of local) {
    await supabase.from('ritual_reminders').insert({
      user_id: userId,
      ritual_id: r.ritual_id,
      reminder_time: r.reminder_time,
      days_of_week: r.days_of_week,
      is_enabled: r.is_enabled,
    });
  }
  localStorage.removeItem(LOCAL_KEY);
};

// Get current time in a specific timezone
const getTimeInTimezone = (timezone: string): { time: string; day: number } => {
  const now = new Date();
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      weekday: 'short'
    });
    const parts = formatter.formatToParts(now);
    const hour = parts.find(p => p.type === 'hour')?.value || '00';
    const minute = parts.find(p => p.type === 'minute')?.value || '00';
    const weekday = parts.find(p => p.type === 'weekday')?.value || 'Sun';
    const dayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { time: `${hour}:${minute}`, day: dayMap[weekday] || 0 };
  } catch {
    return { time: now.toTimeString().slice(0, 5), day: now.getDay() };
  }
};

// Get upcoming reminders for today (timezone-aware)
export const getUpcomingReminders = (
  reminders: RitualReminder[],
  timezone?: string
): RitualReminder[] => {
  const tz = timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { time: currentTime, day: today } = getTimeInTimezone(tz);

  return reminders
    .filter(r => r.is_enabled && r.days_of_week.includes(today) && r.reminder_time >= currentTime)
    .sort((a, b) => a.reminder_time.localeCompare(b.reminder_time));
};

// Get next reminder occurrence (timezone-aware)
export const getNextReminderTime = (
  reminder: RitualReminder,
  timezone?: string
): Date | null => {
  const tz = timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { time: currentTime, day: today } = getTimeInTimezone(tz);
  const [hours, minutes] = reminder.reminder_time.split(':').map(Number);
  
  for (let i = 0; i < 7; i++) {
    const checkDay = (today + i) % 7;
    if (reminder.days_of_week.includes(checkDay)) {
      if (i === 0 && reminder.reminder_time <= currentTime) continue;
      const nextDate = new Date();
      nextDate.setDate(nextDate.getDate() + i);
      nextDate.setHours(hours, minutes, 0, 0);
      return nextDate;
    }
  }
  return null;
};
