import React, { useState, useEffect } from 'react';
import { Calendar, Plus, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import { ScheduledReport, fetchScheduledReports, createScheduledReport, updateScheduledReport, deleteScheduledReport, runScheduledReportNow } from '@/services/scheduledReportsService';
import { MetricType } from '@/services/analyticsExportService';
import { logReportExecution } from '@/services/reportExecutionHistoryService';
import { useToast } from '@/hooks/use-toast';
import ScheduledReportForm from './ScheduledReportForm';
import ScheduledReportsList from './ScheduledReportsList';

const ScheduledReportsManager: React.FC = () => {
  const [reports, setReports] = useState<ScheduledReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingReport, setEditingReport] = useState<ScheduledReport | null>(null);
  const [expanded, setExpanded] = useState(true);
  const { toast } = useToast();

  const loadReports = async () => {
    setLoading(true);
    const data = await fetchScheduledReports();
    setReports(data);
    setLoading(false);
  };

  useEffect(() => { loadReports(); }, []);

  const handleSave = async (data: { name: string; frequency: 'daily' | 'weekly' | 'monthly'; format: 'csv' | 'pdf'; metrics: MetricType[]; recipients: string[] }) => {
    if (editingReport) {
      const success = await updateScheduledReport(editingReport.id, data);
      toast({ title: success ? 'Report Updated' : 'Update Failed', description: success ? 'Scheduled report has been updated.' : 'Failed to update the report.', variant: success ? 'default' : 'destructive' });
    } else {
      const result = await createScheduledReport(data);
      toast({ title: result ? 'Report Created' : 'Creation Failed', description: result ? 'New scheduled report has been created.' : 'Failed to create the report.', variant: result ? 'default' : 'destructive' });
    }
    setShowForm(false);
    setEditingReport(null);
    loadReports();
  };

  const handleEdit = (report: ScheduledReport) => {
    setEditingReport(report);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this scheduled report?')) return;
    const success = await deleteScheduledReport(id);
    toast({ title: success ? 'Report Deleted' : 'Delete Failed', variant: success ? 'default' : 'destructive' });
    if (success) loadReports();
  };

  const handleToggleActive = async (id: string, isActive: boolean) => {
    const success = await updateScheduledReport(id, { is_active: isActive });
    if (success) {
      setReports(prev => prev.map(r => r.id === id ? { ...r, is_active: isActive } : r));
      toast({ title: isActive ? 'Report Activated' : 'Report Paused' });
    }
  };

  const handleRunNow = async (report: ScheduledReport) => {
    const startTime = Date.now();
    const result = await runScheduledReportNow(report);
    const duration = Date.now() - startTime;

    // Log the execution to history
    await logReportExecution({
      report_id: report.id,
      report_name: report.name,
      trigger_type: 'manual',
      recipients: report.recipients,
      metrics: report.metrics,
      format: report.format,
      status: result.success ? 'success' : 'failed',
      error_message: result.error,
      duration_ms: duration,
    });

    if (result.success) {
      toast({
        title: 'Report Sent Successfully',
        description: `"${report.name}" has been sent to ${report.recipients.length} recipient${report.recipients.length !== 1 ? 's' : ''}.`,
      });
      loadReports();
    } else {
      toast({
        title: 'Failed to Send Report',
        description: result.error || 'An unexpected error occurred.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl overflow-hidden">
      <button onClick={() => setExpanded(!expanded)} className="w-full flex items-center justify-between p-4 hover:bg-[#1a1f35]/50 transition-colors">
        <div className="flex items-center gap-2">
          <Calendar className="text-[#D4AF37]" size={18} />
          <h3 className="text-[#D4AF37] font-medium">Scheduled Reports</h3>
          <span className="px-2 py-0.5 bg-[#D4AF37]/20 rounded-full text-xs text-[#D4AF37]">{reports.length}</span>
        </div>
        {expanded ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
      </button>
      
      {expanded && (
        <div className="p-4 pt-0 space-y-4">
          {!showForm && (
            <button onClick={() => { setEditingReport(null); setShowForm(true); }} className="flex items-center gap-2 px-4 py-2 bg-[#D4AF37]/20 hover:bg-[#D4AF37]/30 text-[#D4AF37] rounded-lg text-sm transition-colors w-full justify-center">
              <Plus size={16} /> Create Scheduled Report
            </button>
          )}
          
          {showForm && (
            <div className="bg-[#0a0e1a] border border-[#D4AF37]/20 rounded-xl p-4">
              <h4 className="text-white font-medium mb-4">{editingReport ? 'Edit Report' : 'New Scheduled Report'}</h4>
              <ScheduledReportForm report={editingReport} onSave={handleSave} onCancel={() => { setShowForm(false); setEditingReport(null); }} />
            </div>
          )}
          
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="animate-spin text-[#D4AF37]" size={24} /></div>
          ) : (
            <ScheduledReportsList reports={reports} onEdit={handleEdit} onDelete={handleDelete} onToggleActive={handleToggleActive} onRunNow={handleRunNow} />
          )}
        </div>
      )}
    </div>
  );
};

export default ScheduledReportsManager;
