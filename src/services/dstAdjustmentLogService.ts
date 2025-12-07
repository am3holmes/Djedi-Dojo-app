import { supabase } from '@/lib/supabase';

export interface DSTAdjustmentLog {
  id: string;
  schedule_id: string;
  schedule_name: string;
  timezone: string;
  adjustment_type: 'spring_forward' | 'fall_back';
  transition_date: string;
  previous_next_run: string;
  adjusted_next_run: string;
  time_shift_minutes: number;
  notification_sent: boolean;
  notification_sent_at: string | null;
  created_at: string;
  notes: string | null;
}

export interface CreateDSTLogParams {
  schedule_id: string;
  schedule_name: string;
  timezone: string;
  adjustment_type: 'spring_forward' | 'fall_back';
  transition_date: Date;
  previous_next_run: Date;
  adjusted_next_run: Date;
  time_shift_minutes: number;
  notes?: string;
}

export interface TimezoneGroup {
  id: string;
  name: string;
  icon: string;
  timezones: string[];
}

export interface ScheduleWithDSTLogs {
  schedule_id: string;
  schedule_name: string;
  log_count: number;
}

export interface TimezoneGroupWithCount extends TimezoneGroup {
  log_count: number;
}

export const TIMEZONE_GROUPS: TimezoneGroup[] = [
  { id: 'us', name: 'US Timezones', icon: 'us', timezones: ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Anchorage', 'America/Phoenix', 'America/Detroit', 'America/Indiana/Indianapolis', 'Pacific/Honolulu'] },
  { id: 'europe', name: 'European Timezones', icon: 'eu', timezones: ['Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Europe/Madrid', 'Europe/Rome', 'Europe/Amsterdam', 'Europe/Brussels', 'Europe/Vienna', 'Europe/Stockholm', 'Europe/Warsaw', 'Europe/Prague', 'Europe/Athens', 'Europe/Lisbon', 'Europe/Dublin', 'Europe/Zurich'] },
  { id: 'asia_pacific', name: 'Asia-Pacific', icon: 'apac', timezones: ['Asia/Tokyo', 'Asia/Shanghai', 'Asia/Hong_Kong', 'Asia/Singapore', 'Asia/Seoul', 'Asia/Taipei', 'Australia/Sydney', 'Australia/Melbourne', 'Australia/Perth', 'Australia/Brisbane', 'Pacific/Auckland', 'Asia/Manila', 'Asia/Bangkok', 'Asia/Jakarta'] },
  { id: 'middle_east_africa', name: 'Middle East & Africa', icon: 'mea', timezones: ['Asia/Dubai', 'Asia/Jerusalem', 'Asia/Riyadh', 'Africa/Cairo', 'Africa/Johannesburg', 'Africa/Lagos', 'Asia/Tehran', 'Asia/Kuwait', 'Africa/Nairobi', 'Africa/Casablanca'] },
  { id: 'south_america', name: 'South America', icon: 'sa', timezones: ['America/Sao_Paulo', 'America/Buenos_Aires', 'America/Lima', 'America/Bogota', 'America/Santiago', 'America/Caracas', 'America/Montevideo'] },
  { id: 'canada', name: 'Canada', icon: 'ca', timezones: ['America/Toronto', 'America/Vancouver', 'America/Edmonton', 'America/Winnipeg', 'America/Halifax', 'America/St_Johns', 'America/Regina'] }
];

export function getTimezonesForGroups(groupIds: string[]): string[] {
  if (groupIds.length === 0) return [];
  const tzs: string[] = [];
  groupIds.forEach(id => {
    const g = TIMEZONE_GROUPS.find(gr => gr.id === id);
    if (g) tzs.push(...g.timezones);
  });
  return [...new Set(tzs)];
}

export async function getTimezoneGroupsWithCounts(): Promise<TimezoneGroupWithCount[]> {
  const { data, error } = await supabase.from('dst_adjustment_logs').select('timezone');
  if (error) return TIMEZONE_GROUPS.map(g => ({ ...g, log_count: 0 }));
  
  const tzCounts = new Map<string, number>();
  (data || []).forEach(log => tzCounts.set(log.timezone, (tzCounts.get(log.timezone) || 0) + 1));
  
  return TIMEZONE_GROUPS.map(group => ({
    ...group,
    log_count: group.timezones.reduce((sum, tz) => sum + (tzCounts.get(tz) || 0), 0)
  }));
}

export async function createDSTAdjustmentLog(params: CreateDSTLogParams): Promise<DSTAdjustmentLog | null> {
  const { data, error } = await supabase.from('dst_adjustment_logs').insert({
    schedule_id: params.schedule_id, schedule_name: params.schedule_name, timezone: params.timezone,
    adjustment_type: params.adjustment_type, transition_date: params.transition_date.toISOString(),
    previous_next_run: params.previous_next_run.toISOString(), adjusted_next_run: params.adjusted_next_run.toISOString(),
    time_shift_minutes: params.time_shift_minutes, notes: params.notes || null
  }).select().single();
  if (error) { console.error('Error creating DST log:', error); return null; }
  return data;
}

export async function getDSTAdjustmentLogsCount(filters?: {
  schedule_id?: string; timezone?: string; timezones?: string[]; startDate?: Date; endDate?: Date;
  adjustmentTypes?: ('spring_forward' | 'fall_back')[];
}): Promise<number> {
  let query = supabase.from('dst_adjustment_logs').select('id', { count: 'exact', head: true });
  if (filters?.schedule_id) query = query.eq('schedule_id', filters.schedule_id);
  if (filters?.timezone) query = query.eq('timezone', filters.timezone);
  if (filters?.timezones?.length) query = query.in('timezone', filters.timezones);
  if (filters?.startDate) query = query.gte('created_at', filters.startDate.toISOString());
  if (filters?.endDate) query = query.lte('created_at', filters.endDate.toISOString());
  if (filters?.adjustmentTypes?.length) query = query.in('adjustment_type', filters.adjustmentTypes);
  const { count, error } = await query;
  if (error) { console.error('Error counting DST logs:', error); return 0; }
  return count || 0;
}

export async function getDSTAdjustmentLogs(filters?: {
  schedule_id?: string; timezone?: string; timezones?: string[]; startDate?: Date; endDate?: Date;
  limit?: number; adjustmentTypes?: ('spring_forward' | 'fall_back')[];
}): Promise<DSTAdjustmentLog[]> {
  let query = supabase.from('dst_adjustment_logs').select('*').order('created_at', { ascending: false });
  if (filters?.schedule_id) query = query.eq('schedule_id', filters.schedule_id);
  if (filters?.timezone) query = query.eq('timezone', filters.timezone);
  if (filters?.timezones?.length) query = query.in('timezone', filters.timezones);
  if (filters?.startDate) query = query.gte('created_at', filters.startDate.toISOString());
  if (filters?.endDate) query = query.lte('created_at', filters.endDate.toISOString());
  if (filters?.adjustmentTypes?.length) query = query.in('adjustment_type', filters.adjustmentTypes);
  if (filters?.limit) query = query.limit(filters.limit);
  const { data, error } = await query;
  if (error) { console.error('Error fetching DST logs:', error); return []; }
  return data || [];
}


export async function getSchedulesWithDSTLogs(): Promise<ScheduleWithDSTLogs[]> {
  const { data, error } = await supabase.from('dst_adjustment_logs').select('schedule_id, schedule_name');
  if (error) { console.error('Error fetching schedules:', error); return []; }
  const map = new Map<string, { name: string; count: number }>();
  (data || []).forEach(log => {
    const e = map.get(log.schedule_id);
    if (e) e.count++; else map.set(log.schedule_id, { name: log.schedule_name, count: 1 });
  });
  return Array.from(map.entries()).map(([id, info]) => ({ schedule_id: id, schedule_name: info.name, log_count: info.count })).sort((a, b) => a.schedule_name.localeCompare(b.schedule_name));
}

export async function markNotificationSent(logId: string): Promise<boolean> {
  const { error } = await supabase.from('dst_adjustment_logs').update({ notification_sent: true, notification_sent_at: new Date().toISOString() }).eq('id', logId);
  return !error;
}
