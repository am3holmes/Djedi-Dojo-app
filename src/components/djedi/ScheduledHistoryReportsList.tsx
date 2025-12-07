import React, { useState } from 'react';
import { Edit2, Trash2, Play, Pause, Calendar, Mail, Clock, Filter, Loader2, Globe } from 'lucide-react';
import { ScheduledHistoryReport, formatNextRun, getTimezoneAbbreviation } from '@/services/scheduledExecutionHistoryService';
import DSTIndicator from './DSTIndicator';

interface Props {
  reports: ScheduledHistoryReport[];
  onEdit: (report: ScheduledHistoryReport) => void;
  onDelete: (id: string) => void;
  onToggleActive: (id: string, isActive: boolean) => void;
  onRunNow: (report: ScheduledHistoryReport) => Promise<void>;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const ScheduledHistoryReportsList: React.FC<Props> = ({ reports, onEdit, onDelete, onToggleActive, onRunNow }) => {
  const [runningId, setRunningId] = useState<string | null>(null);

  const handleRunNow = async (report: ScheduledHistoryReport) => {
    setRunningId(report.id);
    try { await onRunNow(report); } finally { setRunningId(null); }
  };

  if (reports.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <Calendar size={32} className="mx-auto mb-2 opacity-50" />
        <p>No scheduled reports yet</p>
        <p className="text-sm">Create one to automate execution history delivery</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {reports.map(report => {
        const tz = report.timezone || 'America/New_York';
        const tzAbbr = getTimezoneAbbreviation(tz);
        return (
          <div key={report.id} className={`p-4 rounded-xl border ${report.is_active ? 'border-[#D4AF37]/30 bg-[#0f1424]' : 'border-gray-700/30 bg-[#0a0e1a] opacity-60'}`}>
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-white font-medium">{report.name}</h4>
                  <DSTIndicator timezone={tz} />
                </div>
                <div className="flex items-center gap-3 mt-1 text-sm text-gray-400 flex-wrap">
                  <span className="flex items-center gap-1">
                    <Clock size={12} />
                    {report.frequency === 'daily' && 'Daily'}
                    {report.frequency === 'weekly' && `${DAYS[report.day_of_week || 0]}s`}
                    {report.frequency === 'monthly' && `${report.day_of_month}${getOrdinal(report.day_of_month || 1)} of month`}
                    {' at '}{report.time_of_day?.slice(0, 5)}
                  </span>
                  <span className="flex items-center gap-1 text-[#D4AF37]/80">
                    <Globe size={12} />{tzAbbr}
                  </span>
                  <span className="flex items-center gap-1">
                    <Mail size={12} />{report.recipients.length} recipient{report.recipients.length !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => handleRunNow(report)} disabled={runningId === report.id}
                  className="p-1.5 text-emerald-400 hover:bg-emerald-500/10 rounded-lg disabled:opacity-50" title="Run Now">
                  {runningId === report.id ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
                </button>
                <button onClick={() => onToggleActive(report.id, !report.is_active)}
                  className={`p-1.5 rounded-lg ${report.is_active ? 'text-[#D4AF37] hover:bg-[#D4AF37]/10' : 'text-gray-500 hover:bg-gray-700/30'}`} title={report.is_active ? 'Pause' : 'Resume'}>
                  {report.is_active ? <Pause size={16} /> : <Play size={16} />}
                </button>
                <button onClick={() => onEdit(report)} className="p-1.5 text-blue-400 hover:bg-blue-500/10 rounded-lg" title="Edit"><Edit2 size={16} /></button>
                <button onClick={() => onDelete(report.id)} className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg" title="Delete"><Trash2 size={16} /></button>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1 text-gray-500">
                <Filter size={10} />
                <span>Status: {report.filter_status || 'all'}</span>
                <span>• Range: {report.filter_date_range || 'all'}</span>
                {report.filter_report_name && <span>• Name: {report.filter_report_name}</span>}
              </div>
            </div>
            <div className="mt-2 pt-2 border-t border-gray-700/50 flex justify-between text-xs text-gray-500">
              <span>Next: {formatNextRun(report.next_run_at, tz)} ({tzAbbr})</span>
              {report.last_run_at && <span>Last: {formatNextRun(report.last_run_at, tz)}</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
};

function getOrdinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}

export default ScheduledHistoryReportsList;
