import React, { useState, useEffect } from 'react';
import { Calendar, Plus, Loader2, ChevronDown, ChevronUp, Clock, History } from 'lucide-react';
import { 
  ScheduledHistoryReport, 
  fetchScheduledHistoryReports, 
  createScheduledHistoryReport, 
  updateScheduledHistoryReport, 
  deleteScheduledHistoryReport 
} from '@/services/scheduledExecutionHistoryService';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/hooks/use-toast';
import ScheduledHistoryReportForm from './ScheduledHistoryReportForm';
import ScheduledHistoryReportsList from './ScheduledHistoryReportsList';
import { DSTAdjustmentHistoryPanel } from './DSTAdjustmentHistoryPanel';

const ScheduledHistoryManager: React.FC = () => {
  const [reports, setReports] = useState<ScheduledHistoryReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingReport, setEditingReport] = useState<ScheduledHistoryReport | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [showDSTHistory, setShowDSTHistory] = useState(false);
  const { toast } = useToast();

  const loadReports = async () => {
    setLoading(true);
    const data = await fetchScheduledHistoryReports();
    setReports(data);
    setLoading(false);
  };

  useEffect(() => { loadReports(); }, []);

  const handleSave = async (data: Omit<ScheduledHistoryReport, 'id' | 'user_id' | 'next_run_at' | 'last_run_at' | 'created_at'>) => {
    if (editingReport) {
      const success = await updateScheduledHistoryReport(editingReport.id, data);
      toast({ title: success ? 'Schedule Updated' : 'Update Failed', variant: success ? 'default' : 'destructive' });
    } else {
      const result = await createScheduledHistoryReport(data);
      toast({ title: result ? 'Schedule Created' : 'Creation Failed', variant: result ? 'default' : 'destructive' });
    }
    setShowForm(false);
    setEditingReport(null);
    loadReports();
  };

  const handleEdit = (report: ScheduledHistoryReport) => {
    setEditingReport(report);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this scheduled report?')) return;
    const success = await deleteScheduledHistoryReport(id);
    toast({ title: success ? 'Schedule Deleted' : 'Delete Failed', variant: success ? 'default' : 'destructive' });
    if (success) loadReports();
  };

  const handleToggleActive = async (id: string, isActive: boolean) => {
    const success = await updateScheduledHistoryReport(id, { is_active: isActive });
    if (success) setReports(prev => prev.map(r => r.id === id ? { ...r, is_active: isActive } : r));
  };

  const handleRunNow = async (report: ScheduledHistoryReport) => {
    try {
      const { data, error } = await supabase.functions.invoke('send-csv-email', {
        body: { scheduled: true, scheduleId: report.id }
      });
      if (error) throw error;
      toast({ title: 'Report Sent', description: `Sent to ${report.recipients.length} recipient(s)` });
      loadReports();
    } catch (err: any) {
      toast({ title: 'Send Failed', description: err.message, variant: 'destructive' });
    }
  };

  return (
    <div className="mt-4 bg-[#0a0e1a] border border-[#D4AF37]/20 rounded-xl overflow-hidden">
      <button onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-4 hover:bg-[#0f1424] transition-colors">
        <div className="flex items-center gap-3">
          <Calendar className="text-[#D4AF37]" size={20} />
          <span className="text-white font-medium">Scheduled History Reports</span>
          {reports.length > 0 && (
            <span className="px-2 py-0.5 bg-[#D4AF37]/20 text-[#D4AF37] rounded text-xs">
              {reports.filter(r => r.is_active).length} active
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={(e) => { e.stopPropagation(); setShowForm(true); setEditingReport(null); setExpanded(true); }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#D4AF37]/10 text-[#D4AF37] rounded-lg text-sm font-medium hover:bg-[#D4AF37]/20 transition-colors">
            <Plus size={14} />New Schedule
          </button>
          {expanded ? <ChevronUp size={20} className="text-gray-400" /> : <ChevronDown size={20} className="text-gray-400" />}
        </div>
      </button>
      {expanded && (
        <div className="p-4 pt-0 space-y-4">
          {showForm && (
            <div className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl p-4">
              <h4 className="text-white font-medium mb-4">{editingReport ? 'Edit Schedule' : 'New Scheduled Report'}</h4>
              <ScheduledHistoryReportForm report={editingReport} onSave={handleSave} onCancel={() => { setShowForm(false); setEditingReport(null); }} />
            </div>
          )}
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="animate-spin text-[#D4AF37]" size={24} /></div>
          ) : (
            <ScheduledHistoryReportsList reports={reports} onEdit={handleEdit} onDelete={handleDelete} onToggleActive={handleToggleActive} onRunNow={handleRunNow} />
          )}
          
          {/* DST Adjustment History Toggle */}
          <div className="border-t border-[#D4AF37]/10 pt-4">
            <button
              onClick={() => setShowDSTHistory(!showDSTHistory)}
              className="flex items-center gap-2 text-sm text-amber-400 hover:text-amber-300 transition-colors"
            >
              <History size={16} />
              <span>{showDSTHistory ? 'Hide' : 'View'} DST Adjustment History</span>
              {showDSTHistory ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            
            {showDSTHistory && (
              <div className="mt-4">
                <DSTAdjustmentHistoryPanel maxHeight="350px" />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ScheduledHistoryManager;
