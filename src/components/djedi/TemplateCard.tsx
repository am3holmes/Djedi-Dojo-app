import React from 'react';
import { Calendar, BarChart3, Users, Zap, Target, Flame, Check, Star, Trash2, Loader2, Pencil, Copy, GripVertical } from 'lucide-react';
import { ReportTemplate } from '@/services/reportTemplates';
import { CustomTemplate } from '@/services/customTemplatesService';

const iconMap: Record<string, React.ReactNode> = {
  'calendar-week': <Calendar size={18} />,
  'chart-bar': <BarChart3 size={18} />,
  'users': <Users size={18} />,
  'zap': <Zap size={18} />,
  'target': <Target size={18} />,
  'flame': <Flame size={18} />,
  'custom': <Star size={18} />,
};

export const colorMap: Record<string, { bg: string; border: string; text: string; iconBg: string }> = {
  blue: { bg: 'bg-blue-500/10', border: 'border-blue-500/40', text: 'text-blue-400', iconBg: 'bg-blue-500/20' },
  purple: { bg: 'bg-purple-500/10', border: 'border-purple-500/40', text: 'text-purple-400', iconBg: 'bg-purple-500/20' },
  emerald: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/40', text: 'text-emerald-400', iconBg: 'bg-emerald-500/20' },
  amber: { bg: 'bg-amber-500/10', border: 'border-amber-500/40', text: 'text-amber-400', iconBg: 'bg-amber-500/20' },
  rose: { bg: 'bg-rose-500/10', border: 'border-rose-500/40', text: 'text-rose-400', iconBg: 'bg-rose-500/20' },
  orange: { bg: 'bg-orange-500/10', border: 'border-orange-500/40', text: 'text-orange-400', iconBg: 'bg-orange-500/20' },
  slate: { bg: 'bg-slate-500/10', border: 'border-slate-500/40', text: 'text-slate-400', iconBg: 'bg-slate-500/20' },
  cyan: { bg: 'bg-cyan-500/10', border: 'border-cyan-500/40', text: 'text-cyan-400', iconBg: 'bg-cyan-500/20' },
  indigo: { bg: 'bg-indigo-500/10', border: 'border-indigo-500/40', text: 'text-indigo-400', iconBg: 'bg-indigo-500/20' },
  pink: { bg: 'bg-pink-500/10', border: 'border-pink-500/40', text: 'text-pink-400', iconBg: 'bg-pink-500/20' },
  teal: { bg: 'bg-teal-500/10', border: 'border-teal-500/40', text: 'text-teal-400', iconBg: 'bg-teal-500/20' },
  violet: { bg: 'bg-violet-500/10', border: 'border-violet-500/40', text: 'text-violet-400', iconBg: 'bg-violet-500/20' },
};

interface Props {
  template: ReportTemplate;
  isSelected: boolean;
  isDuplicating: boolean;
  draggable?: boolean;
  onSelect: () => void;
  onDuplicate: (e: React.MouseEvent) => void;
  onEdit?: (e: React.MouseEvent) => void;
  onDelete?: (e: React.MouseEvent) => void;
  onDragStart?: (e: React.DragEvent) => void;
}

const TemplateCard: React.FC<Props> = ({ template, isSelected, isDuplicating, draggable, onSelect, onDuplicate, onEdit, onDelete, onDragStart }) => {
  const colors = colorMap[template.color] || colorMap.slate;
  const isCustom = template.isCustom;

  return (
    <button
      onClick={onSelect}
      draggable={draggable}
      onDragStart={onDragStart}
      className={`p-3 rounded-xl border text-left transition-all relative group ${isSelected ? `${colors.bg} ${colors.border}` : 'bg-[#1a1f35] border-transparent hover:border-[#D4AF37]/20'} ${draggable ? 'cursor-grab active:cursor-grabbing' : ''}`}
    >
      {draggable && <GripVertical size={12} className="absolute top-2 left-1 text-gray-600 opacity-0 group-hover:opacity-100" />}
      <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={onDuplicate} disabled={isDuplicating} className="p-1 rounded bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 disabled:opacity-50" title="Duplicate">
          {isDuplicating ? <Loader2 size={12} className="animate-spin" /> : <Copy size={12} />}
        </button>
        {isCustom && onEdit && <button onClick={onEdit} className="p-1 rounded bg-blue-500/20 text-blue-400 hover:bg-blue-500/30"><Pencil size={12} /></button>}
        {isCustom && onDelete && <button onClick={onDelete} className="p-1 rounded bg-red-500/20 text-red-400 hover:bg-red-500/30"><Trash2 size={12} /></button>}
      </div>
      <div className="flex items-start justify-between mb-2">
        <div className={`p-1.5 rounded-lg ${colors.iconBg} ${colors.text}`}>{isCustom ? iconMap['custom'] : iconMap[template.icon || 'custom']}</div>
        {isSelected && <Check size={14} className={colors.text} />}
      </div>
      <h5 className={`text-sm font-medium mb-1 ${isSelected ? colors.text : 'text-white'}`}>{template.name}</h5>
      <p className="text-[10px] text-gray-500 line-clamp-2">{template.description}</p>
      <div className="flex gap-1 mt-2">
        <span className="px-1.5 py-0.5 bg-black/30 rounded text-[9px] text-gray-400 capitalize">{template.frequency}</span>
        <span className="px-1.5 py-0.5 bg-black/30 rounded text-[9px] text-gray-400 uppercase">{template.format}</span>
      </div>
    </button>
  );
};

export default TemplateCard;
