import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import { MetricType } from '@/services/analyticsExportService';
import { ScheduledReport } from '@/services/scheduledReportsService';

interface Props {
  report?: ScheduledReport | null;
  onSave: (data: { name: string; frequency: 'daily' | 'weekly' | 'monthly'; format: 'csv' | 'pdf'; metrics: MetricType[]; recipients: string[] }) => void;
  onCancel: () => void;
}

const METRICS: { id: MetricType; label: string }[] = [
  { id: 'overview', label: 'Overview Stats' },
  { id: 'dailyUsers', label: 'Daily Active Users' },
  { id: 'rituals', label: 'Ritual Popularity' },
  { id: 'streaks', label: 'Streak Statistics' },
  { id: 'programs', label: 'Program Completion' },
];

const ScheduledReportForm: React.FC<Props> = ({ report, onSave, onCancel }) => {
  const [name, setName] = useState(report?.name || '');
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly'>(report?.frequency || 'weekly');
  const [format, setFormat] = useState<'csv' | 'pdf'>(report?.format || 'csv');
  const [metrics, setMetrics] = useState<MetricType[]>(report?.metrics || ['overview', 'dailyUsers']);
  const [recipients, setRecipients] = useState<string[]>(report?.recipients || ['']);
  const [emailError, setEmailError] = useState('');

  const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validRecipients = recipients.filter(r => r.trim());
    if (!validRecipients.every(validateEmail)) {
      setEmailError('Please enter valid email addresses');
      return;
    }
    if (!metrics.length) return;
    onSave({ name, frequency, format, metrics, recipients: validRecipients });
  };

  const toggleMetric = (id: MetricType) => {
    setMetrics(prev => prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="text-sm text-gray-400 block mb-1">Report Name</label>
        <input value={name} onChange={e => setName(e.target.value)} required placeholder="Weekly Analytics Report" className="w-full px-3 py-2 bg-[#1a1f35] border border-[#D4AF37]/30 rounded-lg text-white text-sm focus:outline-none focus:ring-1 focus:ring-[#D4AF37]" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-sm text-gray-400 block mb-1">Frequency</label>
          <select value={frequency} onChange={e => setFrequency(e.target.value as any)} className="w-full px-3 py-2 bg-[#1a1f35] border border-[#D4AF37]/30 rounded-lg text-white text-sm">
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>
        <div>
          <label className="text-sm text-gray-400 block mb-1">Format</label>
          <select value={format} onChange={e => setFormat(e.target.value as any)} className="w-full px-3 py-2 bg-[#1a1f35] border border-[#D4AF37]/30 rounded-lg text-white text-sm">
            <option value="csv">CSV</option>
            <option value="pdf">PDF</option>
          </select>
        </div>
      </div>
      <div>
        <label className="text-sm text-gray-400 block mb-2">Metrics to Include</label>
        <div className="flex flex-wrap gap-2">
          {METRICS.map(m => (
            <button key={m.id} type="button" onClick={() => toggleMetric(m.id)} className={`px-3 py-1.5 rounded-lg text-xs transition-colors ${metrics.includes(m.id) ? 'bg-[#D4AF37] text-black' : 'bg-[#1a1f35] text-gray-400 hover:text-white'}`}>{m.label}</button>
          ))}
        </div>
      </div>
      <div>
        <label className="text-sm text-gray-400 block mb-2">Recipients</label>
        {recipients.map((r, i) => (
          <div key={i} className="flex gap-2 mb-2">
            <input value={r} onChange={e => { const n = [...recipients]; n[i] = e.target.value; setRecipients(n); setEmailError(''); }} placeholder="email@example.com" className="flex-1 px-3 py-2 bg-[#1a1f35] border border-[#D4AF37]/30 rounded-lg text-white text-sm" />
            {recipients.length > 1 && <button type="button" onClick={() => setRecipients(recipients.filter((_, j) => j !== i))} className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg"><Trash2 size={16} /></button>}
          </div>
        ))}
        {emailError && <p className="text-red-400 text-xs mb-2">{emailError}</p>}
        <button type="button" onClick={() => setRecipients([...recipients, ''])} className="flex items-center gap-1 text-[#D4AF37] text-sm hover:underline"><Plus size={14} /> Add recipient</button>
      </div>
      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onCancel} className="flex-1 px-4 py-2 bg-[#1a1f35] text-gray-400 rounded-lg hover:text-white">Cancel</button>
        <button type="submit" disabled={!name || !metrics.length} className="flex-1 px-4 py-2 bg-[#D4AF37] text-black rounded-lg font-medium disabled:opacity-50">{report ? 'Update' : 'Create'} Report</button>
      </div>
    </form>
  );
};

export default ScheduledReportForm;
