import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Folder, FolderOpen, Pencil, Trash2, X, Check } from 'lucide-react';
import { TemplateFolder } from '@/services/templateFoldersService';
import { colorMap } from './TemplateCard';

interface Props {
  folder: TemplateFolder;
  isExpanded: boolean;
  isDragOver: boolean;
  children: React.ReactNode;
  templateCount: number;
  onToggle: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  onRename: (name: string) => void;
  onDelete: () => void;
}

const FolderSection: React.FC<Props> = ({ folder, isExpanded, isDragOver, children, templateCount, onToggle, onDragOver, onDragLeave, onDrop, onRename, onDelete }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(folder.name);
  const colors = colorMap[folder.color] || colorMap.slate;

  const handleSave = () => {
    if (editName.trim()) {
      onRename(editName.trim());
      setIsEditing(false);
    }
  };

  return (
    <div className={`rounded-lg border transition-colors group ${isDragOver ? 'border-[#D4AF37] bg-[#D4AF37]/5' : 'border-gray-700/50'}`} onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
      <div className="flex items-center gap-2 p-2 cursor-pointer hover:bg-white/5 rounded-t-lg" onClick={onToggle}>
        {isExpanded ? <ChevronDown size={14} className="text-gray-500" /> : <ChevronRight size={14} className="text-gray-500" />}
        <div className={`p-1 rounded ${colors.iconBg}`}>
          {isExpanded ? <FolderOpen size={14} className={colors.text} /> : <Folder size={14} className={colors.text} />}
        </div>
        {isEditing ? (
          <div className="flex items-center gap-1 flex-1" onClick={e => e.stopPropagation()}>
            <input value={editName} onChange={e => setEditName(e.target.value)} className="flex-1 bg-black/30 border border-gray-600 rounded px-2 py-0.5 text-sm text-white" autoFocus onKeyDown={e => e.key === 'Enter' && handleSave()} />
            <button onClick={handleSave} className="p-1 text-emerald-400 hover:bg-emerald-500/20 rounded"><Check size={12} /></button>
            <button onClick={() => setIsEditing(false)} className="p-1 text-gray-400 hover:bg-gray-500/20 rounded"><X size={12} /></button>
          </div>
        ) : (
          <>
            <span className="text-sm text-white flex-1">{folder.name}</span>
            <span className="text-xs text-gray-500 mr-1">{templateCount}</span>
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
              <button onClick={() => { setEditName(folder.name); setIsEditing(true); }} className="p-1 text-gray-400 hover:text-blue-400 hover:bg-blue-500/20 rounded"><Pencil size={12} /></button>
              <button onClick={onDelete} className="p-1 text-gray-400 hover:text-red-400 hover:bg-red-500/20 rounded"><Trash2 size={12} /></button>
            </div>
          </>
        )}
      </div>
      {isExpanded && <div className="p-2 pt-0"><div className="grid grid-cols-2 gap-2">{children}</div></div>}
    </div>
  );
};

export default FolderSection;
