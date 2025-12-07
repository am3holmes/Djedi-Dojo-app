import React, { useState, useEffect } from 'react';
import { ChevronDown, Bookmark, Pencil, Trash2, Check, X, Cloud, CloudOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FilterPreset, deleteFilterPreset, updateFilterPreset } from '@/services/filterPresetsService';
import { presetOfflineSyncManager, PresetSyncStatus } from '@/services/presetOfflineSyncService';
import { UndoOperation } from '@/services/presetUndoService';
import UndoToast from './UndoToast';

interface Props {
  presets: FilterPreset[];
  activePresetId: string | null;
  onSelectPreset: (preset: FilterPreset) => void;
  onPresetsChange: () => void;
}

const PresetDropdown: React.FC<Props> = ({ presets, activePresetId, onSelectPreset, onPresetsChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [syncStatus, setSyncStatus] = useState<PresetSyncStatus>({ pendingCount: 0, isSyncing: false, lastSyncAt: null, errors: [] });
  const [undoOperation, setUndoOperation] = useState<UndoOperation | null>(null);

  useEffect(() => {
    return presetOfflineSyncManager.subscribe(setSyncStatus);
  }, []);

  const activePreset = presets.find(p => p.id === activePresetId);
  const pendingPresets = presets.filter(p => p.pendingSync);

  const handleRename = (id: string, currentName: string) => {
    setEditingId(id);
    setEditName(currentName);
  };

  const confirmRename = (id: string) => {
    if (editName.trim()) {
      const preset = presets.find(p => p.id === id);
      const { undoId } = updateFilterPreset(id, { name: editName.trim() });
      onPresetsChange();
      
      if (undoId && preset) {
        setUndoOperation({
          id: undoId, type: 'rename', presetId: id,
          previousState: preset, newState: { ...preset, name: editName.trim() },
          timestamp: Date.now(), timeoutId: setTimeout(() => {}, 0)
        });
      }
    }
    setEditingId(null);
    setEditName('');
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const preset = presets.find(p => p.id === id);
    const { undoId } = deleteFilterPreset(id);
    onPresetsChange();
    
    if (undoId && preset) {
      setUndoOperation({
        id: undoId, type: 'delete', presetId: id,
        previousState: preset, newState: null,
        timestamp: Date.now(), timeoutId: setTimeout(() => {}, 0)
      });
    }
  };

  const handleUndoComplete = () => {
    onPresetsChange();
    setUndoOperation(null);
  };

  if (presets.length === 0) return null;

  return (
    <>
      <div className="relative">
        <Button size="sm" variant="outline" onClick={() => setIsOpen(!isOpen)}
          className="text-xs h-7 gap-1.5 border-indigo-500/50 text-indigo-400 hover:bg-indigo-500/10">
          <Bookmark className="w-3.5 h-3.5" />
          {activePreset ? activePreset.name : 'Presets'}
          {(syncStatus.pendingCount > 0 || pendingPresets.length > 0) && (
            <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" title="Pending sync" />
          )}
          <ChevronDown className={`w-3 h-3 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </Button>

        {isOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
            <div className="absolute top-full right-0 mt-1 w-64 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-50 overflow-hidden">
              <div className="px-3 py-2 border-b border-gray-700 flex items-center justify-between">
                <span className="text-xs font-medium text-gray-400">Saved Presets</span>
                <div className="flex items-center gap-2">
                  {syncStatus.isSyncing && <Loader2 className="w-3 h-3 text-blue-400 animate-spin" />}
                  {syncStatus.pendingCount > 0 && !syncStatus.isSyncing && (
                    <span className="text-[10px] text-amber-400">{syncStatus.pendingCount} pending</span>
                  )}
                  <span className="text-[10px] text-gray-500">{presets.length}</span>
                </div>
              </div>
              <div className="p-1.5 max-h-64 overflow-y-auto">
                {presets.map(preset => (
                  <div key={preset.id} className={`group flex items-center gap-1 p-2 rounded-md cursor-pointer
                    ${activePresetId === preset.id ? 'bg-indigo-500/20' : 'hover:bg-gray-700/50'}`}>
                    {editingId === preset.id ? (
                      <div className="flex items-center gap-1 flex-1">
                        <Input value={editName} onChange={e => setEditName(e.target.value)}
                          className="h-6 text-xs bg-gray-900 border-gray-600" autoFocus
                          onKeyDown={e => e.key === 'Enter' && confirmRename(preset.id)} />
                        <button onClick={() => confirmRename(preset.id)} className="p-1 text-green-400 hover:bg-green-500/20 rounded">
                          <Check className="w-3 h-3" />
                        </button>
                        <button onClick={() => setEditingId(null)} className="p-1 text-gray-400 hover:bg-gray-600 rounded">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex-1 flex items-center gap-2" onClick={() => { onSelectPreset(preset); setIsOpen(false); }}>
                          <span className="text-sm text-gray-200 truncate">{preset.name}</span>
                          {preset.pendingSync ? (
                            <CloudOff className="w-3 h-3 text-amber-400" title="Pending sync" />
                          ) : preset.cloudId ? (
                            <Cloud className="w-3 h-3 text-blue-400/60" title="Synced" />
                          ) : null}
                        </div>
                        <div className="hidden group-hover:flex items-center gap-0.5">
                          <button onClick={(e) => { e.stopPropagation(); handleRename(preset.id, preset.name); }}
                            className="p-1 text-gray-400 hover:text-blue-400 hover:bg-blue-500/20 rounded">
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button onClick={(e) => handleDelete(preset.id, e)}
                            className="p-1 text-gray-400 hover:text-red-400 hover:bg-red-500/20 rounded">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {undoOperation && (
        <UndoToast
          operation={undoOperation}
          onUndo={handleUndoComplete}
          onDismiss={() => setUndoOperation(null)}
        />
      )}
    </>
  );
};

export default PresetDropdown;
