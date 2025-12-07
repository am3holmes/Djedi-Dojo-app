import React, { useState } from 'react';
import { Mail, Clock, Trash2, Plus, Power } from 'lucide-react';
import { ScheduledReport, updateScheduledReport, deleteScheduledReport, formatNextRun } from '@/services/scheduledReportsService';
import NewScheduleForm from './NewScheduleForm';

interface Props {
  schedules: ScheduledReport[];
  loadSchedules: () => Promise<void>;
  showNew: boolean;
  setShowNew: (v: boolean) => void;
}

const ScheduleTab: React.FC<Props> = ({ schedules, loadSchedules, showNew, setShowNew }) => {
  const [deleting, setDeleting] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    setDeleting(id);
    await deleteScheduledReport(id);
    await loadSchedules();
    setDeleting(null);
  };

  const handleToggle = async (report: ScheduledReport) => {
    await updateScheduledReport(report.id, { is_active: !report.is_active });
    await loadSchedules();
  };

  return (
    <div className="space-y-4">
      {showNew ? (
        <NewScheduleForm onCancel={() => setShowNew(false)} onSave={async () => { setShowNew(false); await loadSchedules(); }} />
      ) : (
        <button onClick={() => setShowNew(true)} className="w-full py-3 border border-dashed border-[#D4AF37]/40 rounded-xl text-[#D4AF37] flex items-center justify-center gap-2 hover:bg-[#D4AF37]/10">
          <Plus size={18} /> New Scheduled Report
        </button>
      )}

      {schedules.length === 0 && !showNew ? (
        <div className="text-center py-8 text-gray-500">
          <Mail size={32} className="mx-auto mb-2 opacity-50" />
          <p className="text-sm">No scheduled reports yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {schedules.map(s => (
            <ScheduleCard key={s.id} schedule={s} onToggle={handleToggle} onDelete={handleDelete} deleting={deleting} />
          ))}
        </div>
      )}
    </div>
  );
};

const ScheduleCard: React.FC<{ schedule: ScheduledReport; onToggle: (s: ScheduledReport) => void; onDelete: (id: string) => void; deleting: string | null }> = ({ schedule: s, onToggle, onDelete, deleting }) => (
  <div className={`p-4 rounded-xl border ${s.is_active ? 'border-[#D4AF37]/30 bg-[#0f1424]' : 'border-gray-700/30 bg-[#0a0e1a] opacity-60'}`}>
    <div className="flex items-start justify-between mb-2">
      <div>
        <div className="flex items-center gap-2">
          <h4 className="text-white font-medium">{s.name}</h4>
          <span className={`px-1.5 py-0.5 text-[10px] rounded ${s.format === 'pdf' ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
            {s.format?.toUpperCase() || 'PDF'}
          </span>
        </div>
        <p className="text-xs text-gray-500 flex items-center gap-1 mt-1"><Clock size={12} /> {s.frequency} • Next: {formatNextRun(s.next_run_at)}</p>
      </div>
      <div className="flex gap-1">
        <button onClick={() => onToggle(s)} className={`p-2 rounded-lg ${s.is_active ? 'text-emerald-400 hover:bg-emerald-500/20' : 'text-gray-500 hover:bg-gray-500/20'}`}>
          <Power size={16} />
        </button>
        <button onClick={() => onDelete(s.id)} disabled={deleting === s.id} className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg">
          {deleting === s.id ? <div className="w-4 h-4 border-2 border-red-400/30 border-t-red-400 rounded-full animate-spin" /> : <Trash2 size={16} />}
        </button>
      </div>
    </div>
    <div className="flex flex-wrap gap-1 mt-2">
      {s.metrics.map(m => <span key={m} className="px-2 py-0.5 bg-[#1a1f35] text-gray-400 text-xs rounded">{m}</span>)}
    </div>
    <p className="text-xs text-gray-500 mt-2"><Mail size={10} className="inline mr-1" />{s.recipients.join(', ')}</p>
  </div>
);

export default ScheduleTab;
