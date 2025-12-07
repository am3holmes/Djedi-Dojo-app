import React from 'react';
import { GripVertical, Moon, Trash2, Plus, ChevronUp, ChevronDown, Wand2 } from 'lucide-react';
import { DayFormData } from '@/services/adminProgramService';
import { rituals } from './ritualsData';

interface Props {
  days: DayFormData[];
  onChange: (days: DayFormData[]) => void;
  maxDays: number;
}

const AdminDayBuilder: React.FC<Props> = ({ days, onChange, maxDays }) => {
  const updateDay = (index: number, updates: Partial<DayFormData>) => {
    const newDays = [...days];
    newDays[index] = { ...newDays[index], ...updates };
    onChange(newDays);
  };

  const addDay = () => {
    if (days.length >= maxDays) return;
    onChange([...days, { day_number: days.length + 1, title: '', description: '', ritual_id: null, is_rest_day: false }]);
  };

  const addAllDays = () => {
    const newDays: DayFormData[] = [];
    for (let i = 1; i <= maxDays; i++) {
      newDays.push({ day_number: i, title: `Day ${i}`, description: '', ritual_id: null, is_rest_day: false });
    }
    onChange(newDays);
  };

  const removeDay = (index: number) => {
    const newDays = days.filter((_, i) => i !== index).map((d, i) => ({ ...d, day_number: i + 1 }));
    onChange(newDays);
  };

  const moveDay = (from: number, to: number) => {
    if (to < 0 || to >= days.length) return;
    const newDays = [...days];
    const [moved] = newDays.splice(from, 1);
    newDays.splice(to, 0, moved);
    onChange(newDays.map((d, i) => ({ ...d, day_number: i + 1 })));
  };

  const toggleRestDay = (index: number) => {
    updateDay(index, { is_rest_day: !days[index].is_rest_day, ritual_id: null });
  };

  const autoAssignRituals = () => {
    const newDays = days.map((day, i) => {
      if (day.is_rest_day || day.ritual_id) return day;
      const ritual = rituals[i % rituals.length];
      return { ...day, ritual_id: ritual.id };
    });
    onChange(newDays);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
        <span className="text-sm text-gray-400">{days.length} of {maxDays} days</span>
        <div className="flex gap-2">
          {days.length === 0 && (
            <button onClick={addAllDays} className="flex items-center gap-1 text-sm text-purple-400 hover:text-purple-300">
              <Wand2 size={14} /> Generate All
            </button>
          )}
          {days.length > 0 && days.some(d => !d.is_rest_day && !d.ritual_id) && (
            <button onClick={autoAssignRituals} className="flex items-center gap-1 text-sm text-purple-400 hover:text-purple-300">
              <Wand2 size={14} /> Auto-assign
            </button>
          )}
          <button onClick={addDay} disabled={days.length >= maxDays}
            className="flex items-center gap-1 text-sm text-[#D4AF37] hover:text-[#c4a030] disabled:opacity-50 disabled:cursor-not-allowed">
            <Plus size={16} /> Add Day
          </button>
        </div>
      </div>
      {days.map((day, index) => (
        <div key={index} className="bg-[#1a1f3d] rounded-xl p-3 border border-gray-700">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex flex-col">
              <button onClick={() => moveDay(index, index - 1)} disabled={index === 0} className="text-gray-500 hover:text-white disabled:opacity-30 p-0.5"><ChevronUp size={12} /></button>
              <button onClick={() => moveDay(index, index + 1)} disabled={index === days.length - 1} className="text-gray-500 hover:text-white disabled:opacity-30 p-0.5"><ChevronDown size={12} /></button>
            </div>
            <div className="w-7 h-7 rounded-full bg-[#D4AF37]/20 flex items-center justify-center text-[#D4AF37] text-xs font-medium shrink-0">
              {day.day_number}
            </div>
            <input type="text" value={day.title} onChange={(e) => updateDay(index, { title: e.target.value })}
              placeholder={`Day ${day.day_number}`}
              className="flex-1 min-w-0 bg-transparent border-b border-gray-600 text-white text-sm py-1 focus:border-[#D4AF37] focus:outline-none" />
            <button onClick={() => toggleRestDay(index)}
              className={`p-1.5 rounded-lg transition-colors ${day.is_rest_day ? 'bg-purple-500/20 text-purple-400' : 'bg-gray-800 text-gray-500 hover:text-white'}`}>
              <Moon size={14} />
            </button>
            <button onClick={() => removeDay(index)} className="p-1.5 text-gray-500 hover:text-rose-400">
              <Trash2 size={14} />
            </button>
          </div>
          {!day.is_rest_day ? (
            <select value={day.ritual_id || ''} onChange={(e) => updateDay(index, { ritual_id: e.target.value || null })}
              className="w-full bg-[#0d1025] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:border-[#D4AF37] focus:outline-none">
              <option value="">Select a ritual...</option>
              {rituals.map(r => <option key={r.id} value={r.id}>{r.title} ({r.duration})</option>)}
            </select>
          ) : (
            <p className="text-purple-400 text-xs pl-9">Rest & Integration Day</p>
          )}
        </div>
      ))}
      {days.length === 0 && (
        <div className="text-center py-8 text-gray-500 bg-[#1a1f3d]/50 rounded-xl border border-dashed border-gray-700">
          <p className="mb-2">No days added yet</p>
          <p className="text-xs">Click "Generate All" to create {maxDays} days, or add them one by one</p>
        </div>
      )}
    </div>
  );
};

export default AdminDayBuilder;
