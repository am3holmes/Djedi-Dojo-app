import React, { useEffect, useState } from 'react';
import { Loader2, Plus, FolderPlus } from 'lucide-react';
import { ReportTemplate, reportTemplates } from '@/services/reportTemplates';
import { fetchCustomTemplates, deleteCustomTemplate, duplicateTemplate, CustomTemplate } from '@/services/customTemplatesService';
import { fetchTemplateFolders, createTemplateFolder, updateTemplateFolder, deleteTemplateFolder, moveTemplateToFolder, TemplateFolder } from '@/services/templateFoldersService';
import EditTemplateModal from './EditTemplateModal';
import TemplateCard from './TemplateCard';
import FolderSection from './FolderSection';

interface Props {
  selectedTemplate: string | null;
  onSelect: (template: ReportTemplate | null) => void;
  onClose: () => void;
}

const TemplateSelector: React.FC<Props> = ({ selectedTemplate, onSelect, onClose }) => {
  const [customTemplates, setCustomTemplates] = useState<CustomTemplate[]>([]);
  const [folders, setFolders] = useState<TemplateFolder[]>([]);
  const [loading, setLoading] = useState(true);
  const [duplicating, setDuplicating] = useState<string | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<CustomTemplate | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [dragOverFolder, setDragOverFolder] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewFolder, setShowNewFolder] = useState(false);

  useEffect(() => {
    Promise.all([fetchCustomTemplates(), fetchTemplateFolders()]).then(([t, f]) => {
      setCustomTemplates(t);
      setFolders(f);
      setExpandedFolders(new Set(f.map(fo => fo.id)));
      setLoading(false);
    });
  }, []);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    await deleteCustomTemplate(id);
    setCustomTemplates(prev => prev.filter(t => t.id !== id));
  };

  const handleDuplicate = async (e: React.MouseEvent, template: ReportTemplate) => {
    e.stopPropagation();
    setDuplicating(template.id);
    const result = await duplicateTemplate({ name: template.name, description: template.description, metrics: template.metrics, frequency: template.frequency, format: template.format, color: template.color });
    if (result.success && result.template) setCustomTemplates(prev => [result.template!, ...prev]);
    setDuplicating(null);
  };

  const handleDragStart = (e: React.DragEvent, templateId: string) => {
    e.dataTransfer.setData('templateId', templateId);
  };

  const handleDrop = async (e: React.DragEvent, folderId: string | null) => {
    e.preventDefault();
    const templateId = e.dataTransfer.getData('templateId');
    if (templateId && templateId.startsWith('custom-')) {
      await moveTemplateToFolder(templateId, folderId);
      setCustomTemplates(prev => prev.map(t => t.id === templateId ? { ...t, folderId } : t));
    }
    setDragOverFolder(null);
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    const result = await createTemplateFolder(newFolderName.trim());
    if (result.success && result.folder) {
      setFolders(prev => [...prev, result.folder!]);
      setExpandedFolders(prev => new Set([...prev, result.folder!.id]));
    }
    setNewFolderName('');
    setShowNewFolder(false);
  };

  const handleRenameFolder = async (id: string, name: string) => {
    await updateTemplateFolder(id, name);
    setFolders(prev => prev.map(f => f.id === id ? { ...f, name } : f));
  };

  const handleDeleteFolder = async (id: string) => {
    await deleteTemplateFolder(id);
    setFolders(prev => prev.filter(f => f.id !== id));
  };

  const uncategorizedTemplates = customTemplates.filter(t => !t.folderId);
  const getTemplatesInFolder = (folderId: string) => customTemplates.filter(t => t.folderId === folderId);

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="animate-spin text-[#D4AF37]" /></div>;

  return (
    <>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-white font-medium text-sm">Choose a Template</h4>
          <div className="flex gap-2">
            <button onClick={() => setShowNewFolder(true)} className="text-xs text-[#D4AF37] hover:text-[#D4AF37]/80 flex items-center gap-1"><FolderPlus size={14} />New Folder</button>
            <button onClick={onClose} className="text-xs text-gray-500 hover:text-gray-300">Skip</button>
          </div>
        </div>

        {showNewFolder && (
          <div className="flex gap-2 p-2 bg-[#1a1f35] rounded-lg">
            <input value={newFolderName} onChange={e => setNewFolderName(e.target.value)} placeholder="Folder name..." className="flex-1 bg-black/30 border border-gray-600 rounded px-2 py-1 text-sm text-white" autoFocus onKeyDown={e => e.key === 'Enter' && handleCreateFolder()} />
            <button onClick={handleCreateFolder} className="px-3 py-1 bg-[#D4AF37] text-black text-xs rounded font-medium">Create</button>
            <button onClick={() => setShowNewFolder(false)} className="px-2 py-1 text-gray-400 text-xs">Cancel</button>
          </div>
        )}

        {folders.map(folder => (
          <FolderSection key={folder.id} folder={folder} isExpanded={expandedFolders.has(folder.id)} isDragOver={dragOverFolder === folder.id} templateCount={getTemplatesInFolder(folder.id).length}
            onToggle={() => setExpandedFolders(prev => { const n = new Set(prev); n.has(folder.id) ? n.delete(folder.id) : n.add(folder.id); return n; })}
            onDragOver={e => { e.preventDefault(); setDragOverFolder(folder.id); }} onDragLeave={() => setDragOverFolder(null)} onDrop={e => handleDrop(e, folder.id)}
            onRename={name => handleRenameFolder(folder.id, name)} onDelete={() => handleDeleteFolder(folder.id)}>
            {getTemplatesInFolder(folder.id).map(t => (
              <TemplateCard key={t.id} template={t} isSelected={selectedTemplate === t.id} isDuplicating={duplicating === t.id} draggable onSelect={() => onSelect(t)} onDuplicate={e => handleDuplicate(e, t)} onEdit={e => { e.stopPropagation(); setEditingTemplate(t); }} onDelete={e => handleDelete(e, t.id)} onDragStart={e => handleDragStart(e, t.id)} />
            ))}
            {getTemplatesInFolder(folder.id).length === 0 && <p className="col-span-2 text-xs text-gray-500 text-center py-4">Drop templates here</p>}
          </FolderSection>
        ))}

        {uncategorizedTemplates.length > 0 && (
          <div className={`rounded-lg border p-2 transition-colors ${dragOverFolder === 'uncategorized' ? 'border-[#D4AF37] bg-[#D4AF37]/5' : 'border-transparent'}`} onDragOver={e => { e.preventDefault(); setDragOverFolder('uncategorized'); }} onDragLeave={() => setDragOverFolder(null)} onDrop={e => handleDrop(e, null)}>
            <p className="text-xs text-[#D4AF37] mb-2">Your Templates (Uncategorized)</p>
            <div className="grid grid-cols-2 gap-2">
              {uncategorizedTemplates.map(t => (
                <TemplateCard key={t.id} template={t} isSelected={selectedTemplate === t.id} isDuplicating={duplicating === t.id} draggable onSelect={() => onSelect(t)} onDuplicate={e => handleDuplicate(e, t)} onEdit={e => { e.stopPropagation(); setEditingTemplate(t); }} onDelete={e => handleDelete(e, t.id)} onDragStart={e => handleDragStart(e, t.id)} />
              ))}
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-gray-700/50">
          <p className="text-xs text-gray-500 mb-2">Pre-built Templates</p>
          <div className="grid grid-cols-2 gap-2">
            {reportTemplates.map(t => (
              <TemplateCard key={t.id} template={t} isSelected={selectedTemplate === t.id} isDuplicating={duplicating === t.id} onSelect={() => onSelect(t)} onDuplicate={e => handleDuplicate(e, t)} />
            ))}
          </div>
        </div>
      </div>
      {editingTemplate && <EditTemplateModal template={editingTemplate} onClose={() => setEditingTemplate(null)} onSaved={u => { setCustomTemplates(prev => prev.map(t => t.id === u.id ? u : t)); setEditingTemplate(null); }} />}
    </>
  );
};

export default TemplateSelector;
