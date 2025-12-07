import { supabase } from '@/lib/supabase';
import { MetricType } from './analyticsExportService';

export interface TestReportParams {
  name: string;
  format: 'csv' | 'pdf';
  metrics: MetricType[];
  testEmail: string;
}

export async function sendTestReport(params: TestReportParams): Promise<{ success: boolean; error?: string }> {
  try {
    const { data, error } = await supabase.functions.invoke('process-scheduled-reports', {
      body: {
        test: true,
        name: params.name || 'Test Report',
        format: params.format,
        metrics: params.metrics,
        testEmail: params.testEmail
      }
    });

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err: any) {
    // Edge function not available - return graceful error
    const errorMsg = err?.message || 'Report service unavailable';
    if (errorMsg.includes('<!DOCTYPE') || errorMsg.includes('not valid JSON')) {
      return { success: false, error: 'Report service is not configured. Please set up the edge function.' };
    }
    return { success: false, error: errorMsg };
  }
}
