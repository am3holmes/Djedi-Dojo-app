import React, { useState, useEffect } from 'react';
import { X, Save, Loader2 } from 'lucide-react';
import { CustomTemplate, updateCustomTemplate } from '@/services/customTemplatesService';
import { MetricType } from '@/services/analyticsExportService';
import { fetchTemplateFolders, TemplateFolder } from '@/services/templateFoldersService';

const METRICS: { id: MetricType; label: string }[] = [
  { id: 'overview', label: 'Overview Stats' },
  { id: 'dailyUsers', label: 'Daily Active Users' },
  { id: 'rituals', label: 'Ritual Popularity' },
  { id: 'streaks', label: 'Streak Statistics' },
  { id: 'programs', label: 'Program Completion' },
];

const COLORS = [
  { id: 'slate', label: 'Slate', class: 'bg-slate-500' },
  { id: 'cyan', label: 'Cyan', class: 'bg-cyan-500' },
  { id: 'indigo', label: 'Indigo', class: 'bg-indigo-500' },
  { id: 'pink', label: 'Pink', class: 'bg-pink-500' },
  { id: 'teal', label: 'Teal', class: 'bg-teal-500' },
  { id: 'violet', label: 'Violet', class: 'bg-violet-500' },
];

interface Props {
  template: CustomTemplate;
  onClose: () => void;
  onSaved: (updated: CustomTemplate) => void;
}

const EditTemplateModal: React.FC<Props> = ({ template, onClose, onSaved }) => {
  const [name, setName] = useState(template.name);
  const [description, setDescription] = useState(template.description);
  const [metrics, setMetrics] = useState<MetricType[]>(template.metrics);
  const [frequency, setFrequency] = useState(template.frequency);
  const [format, setFormat] = useState(template.format);
  const [color, setColor] = useState(template.color);
  const [folderId, setFolderId] = useState<string | null>(template.folderId);
  const [folders, setFolders] = useState<TemplateFolder[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchTemplateFolders().then(setFolders);
  }, []);

  const toggleMetric = (m: MetricType) => {
    setMetrics(prev => prev.includes(m) ? prev.filter(x => x !== m) : [...prev, m]);
  };

  const handleSave = async () => {
    if (!name.trim()) { setError('Name is required'); return; }
    if (metrics.length === 0) { setError('Select at least one metric'); return; }
    
    setSaving(true);
    const result = await updateCustomTemplate({
      id: template.id, name: name.trim(), description: description.trim(),
      metrics, frequency, format, color, suggestedName: name.trim(), folderId,
    });

    if (result.success) {
      onSaved({ ...template, name, description, metrics, frequency, format, color, suggestedName: name, folderId });
    } else {
      setError(result.error || 'Failed to update');
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-[#1a1f35] rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <h3 className="text-white font-semibold">Edit Template</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={20} /></button>
        </div>
        
        <div className="p-4 space-y-4">
          {error && <p className="text-red-400 text-sm bg-red-500/10 p-2 rounded">{error}</p>}
          
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Template Name</label>
            <input value={name} onChange={e => setName(e.target.value)} className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white text-sm" />
          </div>

          <div>
            <label className="text-xs text-gray-400 mb-1 block">Description</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white text-sm resize-none" />
          </div>

          <div>
            <label className="text-xs text-gray-400 mb-1 block">Folder</label>
            <select value={folderId || ''} onChange={e => setFolderId(e.target.value || null)} className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white text-sm">
              <option value="">No folder (Uncategorized)</option>
              {folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs text-gray-400 mb-2 block">Metrics</label>
            <div className="flex flex-wrap gap-2">
              {METRICS.map(m => (
                <button key={m.id} onClick={() => toggleMetric(m.id)} className={`px-3 py-1.5 rounded-lg text-xs transition-all ${metrics.includes(m.id) ? 'bg-[#D4AF37] text-black' : 'bg-black/30 text-gray-400 hover:text-white'}`}>{m.label}</button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Frequency</label>
              <select value={frequency} onChange={e => setFrequency(e.target.value as any)} className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white text-sm">
                <option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Format</label>
              <select value={format} onChange={e => setFormat(e.target.value as any)} className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white text-sm">
                <option value="csv">CSV</option><option value="pdf">PDF</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-400 mb-2 block">Color</label>
            <div className="flex gap-2">
              {COLORS.map(c => <button key={c.id} onClick={() => setColor(c.id)} className={`w-8 h-8 rounded-full ${c.class} ${color === c.id ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1a1f35]' : ''}`} />)}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-white/10 flex gap-2">
          <button onClick={onClose} className="flex-1 py-2 rounded-lg bg-white/10 text-white text-sm hover:bg-white/20">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="flex-1 py-2 rounded-lg bg-[#D4AF37] text-black text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-50">
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditTemplateModal;
