import React, { useState, useEffect } from 'react';
import { Save, Eye, List, Settings, Trash2, ArrowLeft, AlertCircle, CheckCircle } from 'lucide-react';
import AdminProgramForm from './AdminProgramForm';
import AdminDayBuilder from './AdminDayBuilder';
import AdminProgramPreview from './AdminProgramPreview';
import { ProgramFormData, DayFormData, createProgram, updateProgram, saveProgramDays, deleteProgram, fetchProgramForEdit } from '@/services/adminProgramService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editProgramId?: string | null;
  onSaved: () => void;
}

const defaultForm: ProgramFormData = {
  title: '', description: '', duration_days: 7, difficulty: 'beginner', category: 'Coherence', image_url: ''
};

const AdminProgramBuilder: React.FC<Props> = ({ isOpen, onClose, editProgramId, onSaved }) => {
  const [activeTab, setActiveTab] = useState<'details' | 'schedule' | 'preview'>('details');
  const [formData, setFormData] = useState<ProgramFormData>(defaultForm);
  const [days, setDays] = useState<DayFormData[]>([]);
  const [saving, setSaving] = useState(false);
  const [programId, setProgramId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (editProgramId) {
        loadProgram(editProgramId);
      } else {
        setFormData(defaultForm);
        setDays([]);
        setProgramId(null);
        setActiveTab('details');
      }
      setMessage(null);
    }
  }, [isOpen, editProgramId]);

  const loadProgram = async (id: string) => {
    const data = await fetchProgramForEdit(id);
    if (data) {
      setFormData({ title: data.program.title, description: data.program.description, duration_days: data.program.duration_days,
        difficulty: data.program.difficulty, category: data.program.category, image_url: data.program.image_url });
      setDays(data.days.map(d => ({ day_number: d.day_number, title: d.title, description: d.description,
        ritual_id: d.ritual_id, is_rest_day: d.is_rest_day })));
      setProgramId(id);
    }
  };

  const handleSave = async () => {
    if (!formData.title.trim()) { setMessage({ type: 'error', text: 'Please enter a program title' }); return; }
    if (days.length === 0) { setMessage({ type: 'error', text: 'Please add at least one day to the schedule' }); return; }
    setSaving(true);
    try {
      let id = programId;
      if (id) {
        await updateProgram(id, formData);
      } else {
        const newProgram = await createProgram(formData);
        if (newProgram) id = newProgram.id;
      }
      if (id && days.length > 0) await saveProgramDays(id, days);
      setMessage({ type: 'success', text: programId ? 'Program updated!' : 'Program created!' });
      setTimeout(() => { onSaved(); onClose(); }, 1000);
    } catch (e) {
      setMessage({ type: 'error', text: 'Failed to save program' });
    }
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!programId || !confirm('Delete this program? This cannot be undone.')) return;
    await deleteProgram(programId);
    onSaved();
    onClose();
  };

  if (!isOpen) return null;

  const tabs = [
    { id: 'details', label: 'Details', icon: Settings },
    { id: 'schedule', label: 'Schedule', icon: List },
    { id: 'preview', label: 'Preview', icon: Eye },
  ];

  const validation = {
    hasTitle: !!formData.title.trim(),
    hasDays: days.length > 0,
    allDaysHaveContent: days.every(d => d.is_rest_day || d.ritual_id),
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0a0e1a] overflow-y-auto">
      <div className="sticky top-0 z-10 bg-[#0a0e1a] border-b border-gray-800 px-4 py-3">
        <div className="flex items-center justify-between">
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-white"><ArrowLeft size={20} /></button>
          <h1 className="text-lg font-medium text-white">{programId ? 'Edit Program' : 'Create Program'}</h1>
          <button onClick={handleSave} disabled={saving} className="flex items-center gap-1 px-4 py-2 bg-[#D4AF37] text-black rounded-lg font-medium hover:bg-[#c4a030] disabled:opacity-50">
            <Save size={16} />{saving ? 'Saving...' : 'Save'}
          </button>
        </div>
        <div className="flex gap-2 mt-3 overflow-x-auto">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id as any)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm transition-colors whitespace-nowrap ${activeTab === t.id ? 'bg-[#D4AF37] text-black' : 'bg-[#1a1f3d] text-gray-300 hover:bg-[#252b4d]'}`}>
              <t.icon size={14} />{t.label}
              {t.id === 'schedule' && days.length > 0 && <span className="ml-1 text-xs opacity-70">({days.length})</span>}
            </button>
          ))}
        </div>
      </div>

      {message && (
        <div className={`mx-4 mt-4 p-3 rounded-lg flex items-center gap-2 ${message.type === 'success' ? 'bg-green-500/20 text-green-400' : 'bg-rose-500/20 text-rose-400'}`}>
          {message.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          <span className="text-sm">{message.text}</span>
        </div>
      )}

      <div className="p-4 pb-24">
        {activeTab === 'details' && <AdminProgramForm formData={formData} onChange={setFormData} />}
        {activeTab === 'schedule' && <AdminDayBuilder days={days} onChange={setDays} maxDays={formData.duration_days} />}
        {activeTab === 'preview' && <AdminProgramPreview program={formData} days={days} />}

        {activeTab === 'preview' && (
          <div className="mt-4 p-4 bg-[#1a1f3d] rounded-xl border border-gray-700">
            <h4 className="text-sm font-medium text-white mb-3">Validation</h4>
            <div className="space-y-2 text-sm">
              <div className={`flex items-center gap-2 ${validation.hasTitle ? 'text-green-400' : 'text-gray-500'}`}>
                {validation.hasTitle ? <CheckCircle size={14} /> : <AlertCircle size={14} />} Program title
              </div>
              <div className={`flex items-center gap-2 ${validation.hasDays ? 'text-green-400' : 'text-gray-500'}`}>
                {validation.hasDays ? <CheckCircle size={14} /> : <AlertCircle size={14} />} Schedule has days
              </div>
              <div className={`flex items-center gap-2 ${validation.allDaysHaveContent ? 'text-green-400' : 'text-yellow-400'}`}>
                {validation.allDaysHaveContent ? <CheckCircle size={14} /> : <AlertCircle size={14} />} All days have rituals/rest
              </div>
            </div>
          </div>
        )}

        {programId && (
          <button onClick={handleDelete} className="w-full mt-6 flex items-center justify-center gap-2 py-3 text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors border border-rose-500/30">
            <Trash2 size={18} /> Delete Program
          </button>
        )}
      </div>
    </div>
  );
};

export default AdminProgramBuilder;
