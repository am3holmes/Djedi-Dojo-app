import React, { useState } from 'react';
import { Plus, Trash2, Clock, Filter, Globe } from 'lucide-react';
import { ScheduledHistoryReport } from '@/services/scheduledExecutionHistoryService';
import { COMMON_TIMEZONES, detectDeviceTimezone, getTimeInTimezone } from '@/services/timezoneService';
import { DSTInfoPanel } from './DSTIndicator';

interface Props {
  report?: ScheduledHistoryReport | null;
  onSave: (data: Omit<ScheduledHistoryReport, 'id' | 'user_id' | 'next_run_at' | 'last_run_at' | 'created_at'>) => void;
  onCancel: () => void;
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const ScheduledHistoryReportForm: React.FC<Props> = ({ report, onSave, onCancel }) => {
  const detectedTz = detectDeviceTimezone().timezone;
  const [name, setName] = useState(report?.name || '');
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly'>(report?.frequency || 'weekly');
  const [dayOfWeek, setDayOfWeek] = useState<number>(report?.day_of_week ?? 1);
  const [dayOfMonth, setDayOfMonth] = useState<number>(report?.day_of_month ?? 1);
  const [timeOfDay, setTimeOfDay] = useState(report?.time_of_day || '09:00');
  const [timezone, setTimezone] = useState(report?.timezone || detectedTz || 'America/New_York');
  const [recipients, setRecipients] = useState<string[]>(report?.recipients || ['']);
  const [filterStatus, setFilterStatus] = useState<'all' | 'success' | 'failed'>(report?.filter_status || 'all');
  const [filterReportName, setFilterReportName] = useState(report?.filter_report_name || '');
  const [filterDateRange, setFilterDateRange] = useState<'7d' | '30d' | '90d' | 'all'>(report?.filter_date_range || '30d');

  const currentTimeInTz = getTimeInTimezone(timezone);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validRecipients = recipients.filter(r => r.trim());
    if (!name || validRecipients.length === 0) return;
    onSave({
      name, frequency, day_of_week: frequency === 'weekly' ? dayOfWeek : null,
      day_of_month: frequency === 'monthly' ? dayOfMonth : null, time_of_day: timeOfDay,
      timezone, recipients: validRecipients, filter_status: filterStatus, 
      filter_report_name: filterReportName || null, filter_date_range: filterDateRange, is_active: true
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="text-sm text-gray-400 block mb-1">Report Name</label>
        <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Weekly Execution Summary"
          className="w-full bg-[#0a0e1a] border border-gray-700 rounded-lg px-3 py-2 text-white" required />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-sm text-gray-400 block mb-1">Frequency</label>
          <select value={frequency} onChange={e => setFrequency(e.target.value as any)}
            className="w-full bg-[#0a0e1a] border border-gray-700 rounded-lg px-3 py-2 text-white">
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>
        <div>
          <label className="text-sm text-gray-400 block mb-1 flex items-center gap-1"><Clock size={14} />Time</label>
          <input type="time" value={timeOfDay} onChange={e => setTimeOfDay(e.target.value)}
            className="w-full bg-[#0a0e1a] border border-gray-700 rounded-lg px-3 py-2 text-white" />
        </div>
      </div>
      <div>
        <label className="text-sm text-gray-400 block mb-1 flex items-center gap-1"><Globe size={14} />Timezone</label>
        <select value={timezone} onChange={e => setTimezone(e.target.value)}
          className="w-full bg-[#0a0e1a] border border-gray-700 rounded-lg px-3 py-2 text-white">
          {COMMON_TIMEZONES.map(tz => (<option key={tz.value} value={tz.value}>{tz.label}</option>))}
        </select>
        <p className="text-xs text-gray-500 mt-1">Current time: {currentTimeInTz}</p>
        <DSTInfoPanel timezone={timezone} />
      </div>
      {frequency === 'weekly' && (
        <div>
          <label className="text-sm text-gray-400 block mb-1">Day of Week</label>
          <select value={dayOfWeek} onChange={e => setDayOfWeek(Number(e.target.value))}
            className="w-full bg-[#0a0e1a] border border-gray-700 rounded-lg px-3 py-2 text-white">
            {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
          </select>
        </div>
      )}
      {frequency === 'monthly' && (
        <div>
          <label className="text-sm text-gray-400 block mb-1">Day of Month</label>
          <select value={dayOfMonth} onChange={e => setDayOfMonth(Number(e.target.value))}
            className="w-full bg-[#0a0e1a] border border-gray-700 rounded-lg px-3 py-2 text-white">
            {Array.from({ length: 28 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
          </select>
        </div>
      )}
      <RecipientsSection recipients={recipients} setRecipients={setRecipients} />
      <FilterSection filterStatus={filterStatus} setFilterStatus={setFilterStatus}
        filterDateRange={filterDateRange} setFilterDateRange={setFilterDateRange}
        filterReportName={filterReportName} setFilterReportName={setFilterReportName} />
      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onCancel} className="flex-1 px-4 py-2 border border-gray-600 text-gray-400 rounded-lg hover:bg-gray-800">Cancel</button>
        <button type="submit" className="flex-1 px-4 py-2 bg-[#D4AF37] text-black rounded-lg font-medium hover:bg-[#c9a432]">Save Schedule</button>
      </div>
    </form>
  );
};

const RecipientsSection: React.FC<{ recipients: string[]; setRecipients: (r: string[]) => void }> = ({ recipients, setRecipients }) => (
  <div>
    <label className="text-sm text-gray-400 block mb-1">Recipients</label>
    {recipients.map((r, i) => (
      <div key={i} className="flex gap-2 mb-2">
        <input type="email" value={r} onChange={e => { const n = [...recipients]; n[i] = e.target.value; setRecipients(n); }}
          placeholder="admin@example.com" className="flex-1 bg-[#0a0e1a] border border-gray-700 rounded-lg px-3 py-2 text-white" />
        {recipients.length > 1 && (
          <button type="button" onClick={() => setRecipients(recipients.filter((_, j) => j !== i))}
            className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg"><Trash2 size={16} /></button>
        )}
      </div>
    ))}
    <button type="button" onClick={() => setRecipients([...recipients, ''])}
      className="text-sm text-[#D4AF37] flex items-center gap-1 hover:underline"><Plus size={14} />Add Recipient</button>
  </div>
);

const FilterSection: React.FC<{
  filterStatus: string; setFilterStatus: (v: any) => void;
  filterDateRange: string; setFilterDateRange: (v: any) => void;
  filterReportName: string; setFilterReportName: (v: string) => void;
}> = ({ filterStatus, setFilterStatus, filterDateRange, setFilterDateRange, filterReportName, setFilterReportName }) => (
  <div className="border-t border-gray-700 pt-4">
    <h4 className="text-white font-medium mb-3 flex items-center gap-2"><Filter size={16} className="text-[#D4AF37]" />Filter Settings</h4>
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="text-sm text-gray-400 block mb-1">Status</label>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="w-full bg-[#0a0e1a] border border-gray-700 rounded-lg px-3 py-2 text-white">
          <option value="all">All</option><option value="success">Success Only</option><option value="failed">Failed Only</option>
        </select>
      </div>
      <div>
        <label className="text-sm text-gray-400 block mb-1">Date Range</label>
        <select value={filterDateRange} onChange={e => setFilterDateRange(e.target.value)}
          className="w-full bg-[#0a0e1a] border border-gray-700 rounded-lg px-3 py-2 text-white">
          <option value="7d">Last 7 Days</option><option value="30d">Last 30 Days</option>
          <option value="90d">Last 90 Days</option><option value="all">All Time</option>
        </select>
      </div>
    </div>
    <div className="mt-3">
      <label className="text-sm text-gray-400 block mb-1">Report Name Filter (optional)</label>
      <input type="text" value={filterReportName} onChange={e => setFilterReportName(e.target.value)}
        placeholder="Filter by report name..." className="w-full bg-[#0a0e1a] border border-gray-700 rounded-lg px-3 py-2 text-white" />
    </div>
  </div>
);

export default ScheduledHistoryReportForm;
