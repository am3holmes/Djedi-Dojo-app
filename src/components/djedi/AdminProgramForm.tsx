import React from 'react';
import { Image, Info } from 'lucide-react';
import { ProgramFormData } from '@/services/adminProgramService';

interface Props {
  formData: ProgramFormData;
  onChange: (data: ProgramFormData) => void;
}

const categories = ['Coherence', 'Protection', 'Shadow Work', 'Breathwork', 'Morning', 'Evening', 'Healing', 'Manifestation'];
const difficulties: ('beginner' | 'intermediate' | 'advanced')[] = ['beginner', 'intermediate', 'advanced'];

const AdminProgramForm: React.FC<Props> = ({ formData, onChange }) => {
  const update = (field: keyof ProgramFormData, value: any) => {
    onChange({ ...formData, [field]: value });
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#1a1f3d]/50 rounded-xl p-4 border border-[#D4AF37]/20">
        <div className="flex items-start gap-2 text-sm">
          <Info size={16} className="text-[#D4AF37] mt-0.5 shrink-0" />
          <p className="text-gray-400">Create a structured meditation program. Set the details here, then add the daily schedule in the Schedule tab.</p>
        </div>
      </div>

      <div>
        <label className="block text-sm text-gray-400 mb-1.5">Program Title *</label>
        <input type="text" value={formData.title} onChange={(e) => update('title', e.target.value)}
          className="w-full bg-[#1a1f3d] border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-[#D4AF37] focus:outline-none transition-colors"
          placeholder="e.g., 7-Day Coherence Foundation" />
      </div>

      <div>
        <label className="block text-sm text-gray-400 mb-1.5">Description</label>
        <textarea value={formData.description} onChange={(e) => update('description', e.target.value)} rows={3}
          className="w-full bg-[#1a1f3d] border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-[#D4AF37] focus:outline-none resize-none transition-colors"
          placeholder="Describe what practitioners will learn and experience..." />
        <p className="text-xs text-gray-500 mt-1">{formData.description.length}/500 characters</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-gray-400 mb-1.5">Duration (days) *</label>
          <input type="number" min={1} max={90} value={formData.duration_days}
            onChange={(e) => update('duration_days', Math.min(90, Math.max(1, parseInt(e.target.value) || 1)))}
            className="w-full bg-[#1a1f3d] border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-[#D4AF37] focus:outline-none transition-colors" />
          <p className="text-xs text-gray-500 mt-1">1-90 days</p>
        </div>
        <div>
          <label className="block text-sm text-gray-400 mb-1.5">Difficulty *</label>
          <select value={formData.difficulty} onChange={(e) => update('difficulty', e.target.value as any)}
            className="w-full bg-[#1a1f3d] border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-[#D4AF37] focus:outline-none transition-colors">
            {difficulties.map(d => <option key={d} value={d} className="capitalize">{d.charAt(0).toUpperCase() + d.slice(1)}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm text-gray-400 mb-1.5">Category</label>
        <div className="grid grid-cols-4 gap-2">
          {categories.map(c => (
            <button key={c} type="button" onClick={() => update('category', c)}
              className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors ${formData.category === c ? 'bg-[#D4AF37] text-black' : 'bg-[#1a1f3d] text-gray-300 hover:bg-[#252b4d] border border-gray-700'}`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm text-gray-400 mb-1.5">Cover Image URL</label>
        <div className="flex gap-2">
          <input type="url" value={formData.image_url || ''} onChange={(e) => update('image_url', e.target.value)}
            className="flex-1 bg-[#1a1f3d] border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-[#D4AF37] focus:outline-none transition-colors"
            placeholder="https://example.com/image.jpg" />
        </div>
        {formData.image_url && (
          <div className="mt-3 rounded-xl overflow-hidden border border-gray-700 h-32">
            <img src={formData.image_url} alt="Preview" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminProgramForm;
