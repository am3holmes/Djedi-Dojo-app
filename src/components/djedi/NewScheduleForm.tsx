import React, { useState } from 'react';
import { Check, File, FileSpreadsheet, Send, Layout, Save, X } from 'lucide-react';
import { MetricType } from '@/services/analyticsExportService';
import { createScheduledReport } from '@/services/scheduledReportsService';
import { sendTestReport } from '@/services/testReportService';
import { ReportTemplate } from '@/services/reportTemplates';
import { createCustomTemplate } from '@/services/customTemplatesService';
import TemplateSelector from './TemplateSelector';

const METRICS: { id: MetricType; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'dailyUsers', label: 'Daily Users' },
  { id: 'rituals', label: 'Rituals' },
  { id: 'streaks', label: 'Streaks' },
  { id: 'programs', label: 'Programs' },
];

interface Props {
  onCancel: () => void;
  onSave: () => Promise<void>;
}

const NewScheduleForm: React.FC<Props> = ({ onCancel, onSave }) => {
  const [showTemplates, setShowTemplates] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [format, setFormat] = useState<'csv' | 'pdf'>('pdf');
  const [metrics, setMetrics] = useState<MetricType[]>(['overview', 'dailyUsers', 'rituals']);
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [testStatus, setTestStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateDesc, setTemplateDesc] = useState('');
  const [savingTemplate, setSavingTemplate] = useState(false);

  const toggleMetric = (id: MetricType) => setMetrics(prev => prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]);

  const handleTemplateSelect = (template: ReportTemplate | null) => {
    if (template) {
      setSelectedTemplate(template.id);
      setName(template.suggestedName);
      setFrequency(template.frequency);
      setFormat(template.format);
      setMetrics(template.metrics);
    }
    setShowTemplates(false);
  };

  const handleSave = async () => {
    if (!name || !email || metrics.length === 0) return;
    setSaving(true);
    await createScheduledReport({ name, frequency, format, metrics, recipients: email.split(',').map(e => e.trim()) });
    await onSave();
  };

  const handleSendTest = async () => {
    if (!email || metrics.length === 0) {
      setTestStatus({ type: 'error', msg: 'Enter email and select metrics' });
      return;
    }
    setSendingTest(true);
    setTestStatus(null);
    const result = await sendTestReport({ name: name || 'Test Report', format, metrics, testEmail: email.split(',')[0].trim() });
    setSendingTest(false);
    setTestStatus(result.success ? { type: 'success', msg: 'Test email sent!' } : { type: 'error', msg: result.error || 'Failed' });
    setTimeout(() => setTestStatus(null), 4000);
  };

  const handleSaveTemplate = async () => {
    if (!templateName || metrics.length === 0) return;
    setSavingTemplate(true);
    const result = await createCustomTemplate({
      name: templateName,
      description: templateDesc || `Custom template with ${metrics.length} metrics`,
      metrics,
      frequency,
      format,
      suggestedName: name || templateName,
    });
    setSavingTemplate(false);
    if (result.success) {
      setTestStatus({ type: 'success', msg: 'Template saved!' });
      setShowSaveTemplate(false);
      setTemplateName('');
      setTemplateDesc('');
    } else {
      setTestStatus({ type: 'error', msg: result.error || 'Failed to save' });
    }
    setTimeout(() => setTestStatus(null), 4000);
  };

  if (showTemplates) {
    return (
      <div className="p-4 bg-[#0f1424] border border-[#D4AF37]/30 rounded-xl">
        <TemplateSelector selectedTemplate={selectedTemplate} onSelect={handleTemplateSelect} onClose={() => setShowTemplates(false)} />
        <button onClick={onCancel} className="w-full mt-3 py-2 bg-[#1a1f35] text-gray-400 rounded-lg text-sm">Cancel</button>
      </div>
    );
  }

  return (
    <div className="p-4 bg-[#0f1424] border border-[#D4AF37]/30 rounded-xl space-y-3">
      <div className="flex items-center justify-between">
        <button onClick={() => setShowTemplates(true)} className="flex items-center gap-1 text-xs text-[#D4AF37] hover:underline">
          <Layout size={12} /> {selectedTemplate ? 'Change Template' : 'Use Template'}
        </button>
        <button onClick={() => setShowSaveTemplate(true)} className="flex items-center gap-1 text-xs text-emerald-400 hover:underline">
          <Save size={12} /> Save as Template
        </button>
      </div>
      
      {showSaveTemplate && (
        <div className="p-3 bg-[#1a1f35] rounded-lg border border-emerald-500/30 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-emerald-400 font-medium">Save Current Config as Template</span>
            <button onClick={() => setShowSaveTemplate(false)}><X size={14} className="text-gray-500" /></button>
          </div>
          <input value={templateName} onChange={e => setTemplateName(e.target.value)} placeholder="Template name" className="w-full px-2 py-1.5 bg-[#0f1424] border border-emerald-500/20 rounded text-white text-xs" />
          <input value={templateDesc} onChange={e => setTemplateDesc(e.target.value)} placeholder="Description (optional)" className="w-full px-2 py-1.5 bg-[#0f1424] border border-emerald-500/20 rounded text-white text-xs" />
          <button onClick={handleSaveTemplate} disabled={!templateName || savingTemplate} className="w-full py-1.5 bg-emerald-500 text-black rounded text-xs font-medium disabled:opacity-50">
            {savingTemplate ? 'Saving...' : 'Save Template'}
          </button>
        </div>
      )}
      
      <input value={name} onChange={e => setName(e.target.value)} placeholder="Report name" className="w-full px-3 py-2 bg-[#1a1f35] border border-[#D4AF37]/20 rounded-lg text-white text-sm" />
      
      <div className="flex gap-2">
        <button onClick={() => setFormat('pdf')} className={`flex-1 py-2 rounded-lg text-sm flex items-center justify-center gap-2 ${format === 'pdf' ? 'bg-[#D4AF37] text-black' : 'bg-[#1a1f35] text-gray-400'}`}>
          <File size={14} /> PDF
        </button>
        <button onClick={() => setFormat('csv')} className={`flex-1 py-2 rounded-lg text-sm flex items-center justify-center gap-2 ${format === 'csv' ? 'bg-[#D4AF37] text-black' : 'bg-[#1a1f35] text-gray-400'}`}>
          <FileSpreadsheet size={14} /> CSV
        </button>
      </div>

      <div className="flex gap-2">
        {(['daily', 'weekly', 'monthly'] as const).map(f => (
          <button key={f} onClick={() => setFrequency(f)} className={`flex-1 py-2 rounded-lg text-xs capitalize ${frequency === f ? 'bg-[#D4AF37] text-black' : 'bg-[#1a1f35] text-gray-400'}`}>{f}</button>
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {METRICS.map(m => (
          <button key={m.id} onClick={() => toggleMetric(m.id)} className={`px-2 py-1 rounded text-xs flex items-center gap-1 ${metrics.includes(m.id) ? 'bg-[#D4AF37] text-black' : 'bg-[#1a1f35] text-gray-400'}`}>
            {metrics.includes(m.id) && <Check size={10} />} {m.label}
          </button>
        ))}
      </div>

      <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email recipients (comma separated)" className="w-full px-3 py-2 bg-[#1a1f35] border border-[#D4AF37]/20 rounded-lg text-white text-sm" />
      
      {testStatus && (
        <div className={`text-xs px-3 py-2 rounded-lg ${testStatus.type === 'success' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
          {testStatus.msg}
        </div>
      )}

      <button onClick={handleSendTest} disabled={sendingTest || !email} className="w-full py-2 border border-[#D4AF37]/40 text-[#D4AF37] rounded-lg text-sm flex items-center justify-center gap-2 hover:bg-[#D4AF37]/10 disabled:opacity-50">
        {sendingTest ? <div className="w-4 h-4 border-2 border-[#D4AF37]/30 border-t-[#D4AF37] rounded-full animate-spin" /> : <Send size={14} />}
        {sendingTest ? 'Sending...' : 'Send Test Report'}
      </button>
      
      <div className="flex gap-2">
        <button onClick={onCancel} className="flex-1 py-2 bg-[#1a1f35] text-gray-400 rounded-lg text-sm">Cancel</button>
        <button onClick={handleSave} disabled={saving || !name || !email} className="flex-1 py-2 bg-[#D4AF37] text-black rounded-lg text-sm font-medium disabled:opacity-50">
          {saving ? 'Saving...' : 'Create'}
        </button>
      </div>
    </div>
  );
};

export default NewScheduleForm;
