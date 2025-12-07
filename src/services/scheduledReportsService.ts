import { supabase } from '@/lib/supabase';
import { MetricType } from './analyticsExportService';

export interface ScheduledReport {
  id: string;
  user_id: string;
  name: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  format: 'csv' | 'pdf';
  metrics: MetricType[];
  recipients: string[];
  next_run_at: string | null;
  last_run_at: string | null;
  is_active: boolean;
  created_at: string;
}

export async function fetchScheduledReports(): Promise<ScheduledReport[]> {
  const { data, error } = await supabase
    .from('scheduled_reports')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching scheduled reports:', error);
    return [];
  }
  return (data || []).map(d => ({ ...d, format: d.format || 'pdf' }));
}

export async function createScheduledReport(report: {
  name: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  format: 'csv' | 'pdf';
  metrics: MetricType[];
  recipients: string[];
}): Promise<ScheduledReport | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const nextRun = calculateNextRun(report.frequency);

  const { data, error } = await supabase
    .from('scheduled_reports')
    .insert({
      user_id: user.id,
      name: report.name,
      frequency: report.frequency,
      format: report.format,
      metrics: report.metrics,
      recipients: report.recipients,
      next_run_at: nextRun.toISOString(),
      is_active: true,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating scheduled report:', error);
    return null;
  }
  return data;
}

export async function updateScheduledReport(id: string, updates: Partial<{
  name: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  format: 'csv' | 'pdf';
  metrics: MetricType[];
  recipients: string[];
  is_active: boolean;
}>): Promise<boolean> {
  const updateData: any = { ...updates, updated_at: new Date().toISOString() };
  
  if (updates.frequency) {
    updateData.next_run_at = calculateNextRun(updates.frequency).toISOString();
  }

  const { error } = await supabase
    .from('scheduled_reports')
    .update(updateData)
    .eq('id', id);

  return !error;
}

export async function deleteScheduledReport(id: string): Promise<boolean> {
  const { error } = await supabase
    .from('scheduled_reports')
    .delete()
    .eq('id', id);

  return !error;
}

function calculateNextRun(frequency: 'daily' | 'weekly' | 'monthly'): Date {
  const now = new Date();
  const next = new Date(now);
  next.setHours(9, 0, 0, 0);

  if (next <= now) next.setDate(next.getDate() + 1);

  if (frequency === 'weekly') {
    const daysUntilMonday = (8 - next.getDay()) % 7 || 7;
    next.setDate(next.getDate() + daysUntilMonday);
  } else if (frequency === 'monthly') {
    next.setDate(1);
    next.setMonth(next.getMonth() + 1);
  }

  return next;
}


export function formatNextRun(date: string | null): string {
  if (!date) return 'Not scheduled';
  const d = new Date(date);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export async function runScheduledReportNow(report: ScheduledReport): Promise<{ success: boolean; error?: string }> {
  try {
    const { data, error } = await supabase.functions.invoke('process-scheduled-reports', {
      body: {
        runNow: true,
        reportId: report.id,
        name: report.name,
        format: report.format,
        metrics: report.metrics,
        recipients: report.recipients
      }
    });

    if (error) {
      return { success: false, error: error.message };
    }

    // Update last_run_at in the database
    await supabase
      .from('scheduled_reports')
      .update({ last_run_at: new Date().toISOString() })
      .eq('id', report.id);

    return { success: true };
  } catch (err: any) {
    const errorMsg = err?.message || 'Report service unavailable';
    if (errorMsg.includes('<!DOCTYPE') || errorMsg.includes('not valid JSON')) {
      return { success: false, error: 'Report service is not configured. Please set up the edge function.' };
    }
    return { success: false, error: errorMsg };
  }
}
