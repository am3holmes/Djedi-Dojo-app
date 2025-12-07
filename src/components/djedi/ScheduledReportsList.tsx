import React, { useState } from 'react';
import { Edit2, Trash2, Play, Pause, Calendar, Mail, FileText, Send, Loader2 } from 'lucide-react';
import { ScheduledReport, formatNextRun } from '@/services/scheduledReportsService';

interface Props {
  reports: ScheduledReport[];
  onEdit: (report: ScheduledReport) => void;
  onDelete: (id: string) => void;
  onToggleActive: (id: string, isActive: boolean) => void;
  onRunNow: (report: ScheduledReport) => Promise<void>;
}

const frequencyColors = {
  daily: 'bg-blue-500/20 text-blue-400',
  weekly: 'bg-emerald-500/20 text-emerald-400',
  monthly: 'bg-purple-500/20 text-purple-400',
};

const ScheduledReportsList: React.FC<Props> = ({ reports, onEdit, onDelete, onToggleActive, onRunNow }) => {
  const [runningReportId, setRunningReportId] = useState<string | null>(null);

  const handleRunNow = async (report: ScheduledReport) => {
    setRunningReportId(report.id);
    try {
      await onRunNow(report);
    } finally {
      setRunningReportId(null);
    }
  };

  if (!reports.length) {
    return (
      <div className="text-center py-8 text-gray-500">
        <Calendar size={32} className="mx-auto mb-2 opacity-50" />
        <p>No scheduled reports yet</p>
        <p className="text-sm">Create your first scheduled report above</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {reports.map(report => (
        <div key={report.id} className={`bg-[#0f1424] border rounded-xl p-4 transition-all ${report.is_active ? 'border-[#D4AF37]/30' : 'border-gray-700/30 opacity-60'}`}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <h4 className="text-white font-medium truncate">{report.name}</h4>
                <span className={`px-2 py-0.5 rounded text-xs ${frequencyColors[report.frequency]}`}>{report.frequency}</span>
                <span className="px-2 py-0.5 rounded text-xs bg-gray-500/20 text-gray-400 uppercase">{report.format}</span>
              </div>
              <div className="flex items-center gap-4 text-xs text-gray-500 flex-wrap">
                <span className="flex items-center gap-1"><Calendar size={12} />Next: {formatNextRun(report.next_run_at)}</span>
                <span className="flex items-center gap-1"><Mail size={12} />{report.recipients.length} recipient{report.recipients.length !== 1 ? 's' : ''}</span>
                <span className="flex items-center gap-1"><FileText size={12} />{report.metrics.length} metric{report.metrics.length !== 1 ? 's' : ''}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {report.recipients.slice(0, 2).map((r, i) => (
                  <span key={i} className="px-2 py-0.5 bg-[#1a1f35] rounded text-xs text-gray-400">{r}</span>
                ))}
                {report.recipients.length > 2 && (
                  <span className="px-2 py-0.5 bg-[#1a1f35] rounded text-xs text-gray-400">+{report.recipients.length - 2} more</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <button
                onClick={() => handleRunNow(report)}
                disabled={runningReportId === report.id}
                className="p-2 text-cyan-400 hover:bg-cyan-500/20 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title="Run Now"
              >
                {runningReportId === report.id ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              </button>
              <button onClick={() => onToggleActive(report.id, !report.is_active)} className={`p-2 rounded-lg transition-colors ${report.is_active ? 'text-emerald-400 hover:bg-emerald-500/20' : 'text-gray-500 hover:bg-gray-500/20'}`} title={report.is_active ? 'Pause' : 'Resume'}>
                {report.is_active ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button onClick={() => onEdit(report)} className="p-2 text-[#D4AF37] hover:bg-[#D4AF37]/20 rounded-lg"><Edit2 size={16} /></button>
              <button onClick={() => onDelete(report.id)} className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg"><Trash2 size={16} /></button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ScheduledReportsList;
