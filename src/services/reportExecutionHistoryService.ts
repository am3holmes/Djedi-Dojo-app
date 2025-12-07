import { supabase } from '@/lib/supabase';
import { MetricType } from './analyticsExportService';

export interface ReportExecution {
  id: string;
  report_id: string | null;
  report_name: string;
  trigger_type: 'scheduled' | 'manual';
  recipients: string[];
  metrics: MetricType[];
  format: 'csv' | 'pdf';
  status: 'success' | 'failed' | 'pending';
  error_message: string | null;
  executed_at: string;
  executed_by: string | null;
  duration_ms: number | null;
}

export interface ExecutionHistoryFilters {
  startDate?: string;
  endDate?: string;
  reportName?: string;
  status?: 'success' | 'failed' | 'all';
}

export async function fetchReportExecutionHistory(
  filters: ExecutionHistoryFilters = {}
): Promise<ReportExecution[]> {
  let query = supabase
    .from('report_execution_history')
    .select('*')
    .order('executed_at', { ascending: false });

  if (filters.startDate) {
    query = query.gte('executed_at', filters.startDate);
  }
  if (filters.endDate) {
    query = query.lte('executed_at', new Date(filters.endDate + 'T23:59:59').toISOString());
  }
  if (filters.reportName) {
    query = query.ilike('report_name', `%${filters.reportName}%`);
  }
  if (filters.status && filters.status !== 'all') {
    query = query.eq('status', filters.status);
  }

  const { data, error } = await query.limit(100);

  if (error) {
    console.error('Error fetching report execution history:', error);
    return [];
  }
  return data || [];
}

export async function logReportExecution(execution: {
  report_id?: string;
  report_name: string;
  trigger_type: 'scheduled' | 'manual';
  recipients: string[];
  metrics: MetricType[];
  format: 'csv' | 'pdf';
  status: 'success' | 'failed' | 'pending';
  error_message?: string;
  duration_ms?: number;
}): Promise<ReportExecution | null> {
  const { data: { user } } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from('report_execution_history')
    .insert({
      ...execution,
      executed_by: user?.id || null,
    })
    .select()
    .single();

  if (error) {
    console.error('Error logging report execution:', error);
    return null;
  }
  return data;
}
export function formatExecutionDate(date: string): string {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function exportExecutionHistoryToCSV(executions: ReportExecution[]): string {
  const headers = [
    'Timestamp',
    'Report Name',
    'Trigger Type',
    'Recipients',
    'Format',
    'Status',
    'Error Message',
    'Duration (ms)'
  ];

  const escapeCSV = (value: string | null | undefined): string => {
    if (value === null || value === undefined) return '';
    const str = String(value);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = executions.map(exec => [
    escapeCSV(new Date(exec.executed_at).toISOString()),
    escapeCSV(exec.report_name),
    escapeCSV(exec.trigger_type),
    escapeCSV(exec.recipients.join('; ')),
    escapeCSV(exec.format.toUpperCase()),
    escapeCSV(exec.status),
    escapeCSV(exec.error_message),
    exec.duration_ms !== null ? String(exec.duration_ms) : ''
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.join(','))
  ].join('\n');

  return csvContent;
}

export function downloadCSV(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
