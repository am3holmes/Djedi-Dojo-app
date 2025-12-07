import { supabase } from '@/lib/supabase';

export interface ScheduledHistoryReport {
  id: string;
  user_id: string;
  name: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  day_of_week: number | null;
  day_of_month: number | null;
  time_of_day: string;
  timezone: string;
  recipients: string[];
  filter_status: 'all' | 'success' | 'failed' | null;
  filter_report_name: string | null;
  filter_date_range: '7d' | '30d' | '90d' | 'all' | null;
  is_active: boolean;
  next_run_at: string | null;
  last_run_at: string | null;
  created_at: string;
}

export async function fetchScheduledHistoryReports(): Promise<ScheduledHistoryReport[]> {
  const { data, error } = await supabase
    .from('scheduled_execution_history_reports')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    console.error('Error fetching scheduled history reports:', error);
    return [];
  }
  return data || [];
}

export async function createScheduledHistoryReport(report: Omit<ScheduledHistoryReport, 'id' | 'user_id' | 'next_run_at' | 'last_run_at' | 'created_at'>): Promise<ScheduledHistoryReport | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const nextRun = calculateNextRunWithTimezone(report.frequency, report.day_of_week, report.day_of_month, report.time_of_day, report.timezone);
  const { data, error } = await supabase
    .from('scheduled_execution_history_reports')
    .insert({ ...report, user_id: user.id, next_run_at: nextRun.toISOString() })
    .select()
    .single();
  if (error) {
    console.error('Error creating scheduled history report:', error);
    return null;
  }
  return data;
}

export async function updateScheduledHistoryReport(id: string, updates: Partial<ScheduledHistoryReport>): Promise<boolean> {
  const updateData: any = { ...updates, updated_at: new Date().toISOString() };
  if (updates.frequency || updates.day_of_week !== undefined || updates.day_of_month !== undefined || updates.time_of_day || updates.timezone) {
    const current = await supabase.from('scheduled_execution_history_reports').select('*').eq('id', id).single();
    if (current.data) {
      const freq = updates.frequency || current.data.frequency;
      const dow = updates.day_of_week ?? current.data.day_of_week;
      const dom = updates.day_of_month ?? current.data.day_of_month;
      const tod = updates.time_of_day || current.data.time_of_day;
      const tz = updates.timezone || current.data.timezone || 'America/New_York';
      updateData.next_run_at = calculateNextRunWithTimezone(freq, dow, dom, tod, tz).toISOString();
    }
  }
  const { error } = await supabase.from('scheduled_execution_history_reports').update(updateData).eq('id', id);
  return !error;
}

export async function deleteScheduledHistoryReport(id: string): Promise<boolean> {
  const { error } = await supabase.from('scheduled_execution_history_reports').delete().eq('id', id);
  return !error;
}

export function calculateNextRunWithTimezone(frequency: string, dayOfWeek: number | null, dayOfMonth: number | null, timeOfDay: string, timezone: string): Date {
  const [hours, minutes] = timeOfDay.split(':').map(Number);
  const now = new Date();
  const targetLocal = getDateInTimezone(now, timezone);
  targetLocal.setHours(hours, minutes, 0, 0);
  if (targetLocal <= getDateInTimezone(now, timezone)) {
    targetLocal.setDate(targetLocal.getDate() + 1);
  }
  if (frequency === 'weekly' && dayOfWeek !== null) {
    while (targetLocal.getDay() !== dayOfWeek) targetLocal.setDate(targetLocal.getDate() + 1);
  } else if (frequency === 'monthly' && dayOfMonth !== null) {
    targetLocal.setDate(dayOfMonth);
    if (targetLocal <= getDateInTimezone(now, timezone)) targetLocal.setMonth(targetLocal.getMonth() + 1);
  }
  return convertLocalToUTC(targetLocal, timezone);
}

// DST-aware next run calculation that detects transitions
export function calculateNextRunWithDSTAwareness(
  frequency: string, 
  dayOfWeek: number | null, 
  dayOfMonth: number | null, 
  timeOfDay: string, 
  timezone: string,
  previousNextRun?: string | null
): { nextRun: Date; dstAdjustment: DSTAdjustmentInfo | null } {
  const nextRun = calculateNextRunWithTimezone(frequency, dayOfWeek, dayOfMonth, timeOfDay, timezone);
  
  if (!previousNextRun) {
    return { nextRun, dstAdjustment: null };
  }
  
  const prevDate = new Date(previousNextRun);
  const prevOffset = getTimezoneOffsetForDate(prevDate, timezone);
  const nextOffset = getTimezoneOffsetForDate(nextRun, timezone);
  
  if (prevOffset !== nextOffset) {
    const adjustmentMinutes = nextOffset - prevOffset;
    return {
      nextRun,
      dstAdjustment: {
        previousOffset: prevOffset,
        newOffset: nextOffset,
        adjustmentMinutes,
        transitionType: adjustmentMinutes > 0 ? 'to-standard' : 'to-dst'
      }
    };
  }
  
  return { nextRun, dstAdjustment: null };
}

export interface DSTAdjustmentInfo {
  previousOffset: number;
  newOffset: number;
  adjustmentMinutes: number;
  transitionType: 'to-dst' | 'to-standard';
}

function getTimezoneOffsetForDate(date: Date, timezone: string): number {
  const utcDate = new Date(date.toLocaleString('en-US', { timeZone: 'UTC' }));
  const tzDate = new Date(date.toLocaleString('en-US', { timeZone: timezone }));
  return (utcDate.getTime() - tzDate.getTime()) / 60000;
}

function getDateInTimezone(date: Date, timezone: string): Date {
  const str = date.toLocaleString('en-US', { timeZone: timezone });
  return new Date(str);
}

function convertLocalToUTC(localDate: Date, timezone: string): Date {
  const utcStr = localDate.toLocaleString('en-US', { timeZone: 'UTC' });
  const tzStr = localDate.toLocaleString('en-US', { timeZone: timezone });
  const diff = new Date(tzStr).getTime() - new Date(utcStr).getTime();
  return new Date(localDate.getTime() - diff);
}

export function formatNextRun(date: string | null, timezone?: string): string {
  if (!date) return 'Not scheduled';
  const d = new Date(date);
  const options: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' };
  if (timezone) options.timeZone = timezone;
  return d.toLocaleDateString('en-US', options);
}

export function getTimezoneAbbreviation(timezone: string): string {
  const date = new Date();
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: timezone, timeZoneName: 'short' }).formatToParts(date);
  return parts.find(p => p.type === 'timeZoneName')?.value || timezone;
}

// Check for upcoming DST transitions and return warning info
export function getDSTWarning(timezone: string): { warning: string; daysUntil: number } | null {
  const now = new Date();
  const currentOffset = getTimezoneOffsetForDate(now, timezone);
  
  for (let days = 1; days <= 14; days++) {
    const checkDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    const checkOffset = getTimezoneOffsetForDate(checkDate, timezone);
    
    if (checkOffset !== currentOffset) {
      const direction = checkOffset > currentOffset ? 'fall back' : 'spring forward';
      return {
        warning: `Clocks will ${direction} in ${days} day${days > 1 ? 's' : ''}`,
        daysUntil: days
      };
    }
  }
  return null;
}
