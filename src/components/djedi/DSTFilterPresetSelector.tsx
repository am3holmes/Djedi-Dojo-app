import React, { useState, useMemo } from 'react';
import { 
  Star, 
  ChevronDown, 
  Trash2, 
  Check, 
  Plus, 
  Loader2, 
  RefreshCw, 
  Pencil, 
  X, 
  Share2, 
  Globe, 
  Users, 
  Copy,
  Folder,
  FolderOpen,
  Settings,
  ChevronRight,
  Filter
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DSTFilterPreset } from '@/services/dstFilterPresetsService';
import { PresetCategory } from '@/services/presetCategoriesService';
import { getCategoryIcon } from './PresetCategoryManager';

interface Props {
  presets: DSTFilterPreset[];
  sharedPresets: DSTFilterPreset[];
  categories: PresetCategory[];
  selectedPresetId: string | null;
  onSelect: (preset: DSTFilterPreset) => void;
  onDelete: (id: string) => void;
  onSave: (name: string, categoryId?: string) => void;
  onSetDefault: (id: string) => void;
  onUpdate: (id: string) => void;
  onRename: (id: string, newName: string) => void;
  onShare: (preset: DSTFilterPreset) => void;
  onCopyShared: (preset: DSTFilterPreset) => void;
  onAssignCategory: (presetId: string, categoryId: string | null) => void;
  onManageCategories: () => void;
  loading?: boolean;
}

export function DSTFilterPresetSelector({ 
  presets, 
  sharedPresets,
  categories,
  selectedPresetId, 
  onSelect, 
  onDelete, 
  onSave, 
  onSetDefault, 
  onUpdate,
  onRename,
  onShare,
  onCopyShared,
  onAssignCategory,
  onManageCategories,
  loading 
}: Props) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showSaveInput, setShowSaveInput] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [newPresetCategory, setNewPresetCategory] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [renamingPresetId, setRenamingPresetId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['uncategorized']));
  const [assigningPresetId, setAssigningPresetId] = useState<string | null>(null);

  const handleSave = async () => {
    if (!newPresetName.trim()) return;
    setSaving(true);
    await onSave(newPresetName.trim(), newPresetCategory || undefined);
    setNewPresetName('');
    setNewPresetCategory(null);
    setShowSaveInput(false);
    setSaving(false);
  };

  const handleUpdate = async () => {
    if (!selectedPresetId) return;
    setUpdating(true);
    await onUpdate(selectedPresetId);
    setUpdating(false);
  };

  const handleStartRename = (preset: DSTFilterPreset, e: React.MouseEvent) => {
    e.stopPropagation();
    setRenamingPresetId(preset.id);
    setRenameValue(preset.name);
  };

  const handleCancelRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setRenamingPresetId(null);
    setRenameValue('');
  };

  const handleConfirmRename = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!renamingPresetId || !renameValue.trim()) return;
    setRenaming(true);
    await onRename(renamingPresetId, renameValue.trim());
    setRenamingPresetId(null);
    setRenameValue('');
    setRenaming(false);
  };

  const handleAssignCategory = async (presetId: string, categoryId: string | null) => {
    await onAssignCategory(presetId, categoryId);
    setAssigningPresetId(null);
  };

  const toggleCategoryExpanded = (categoryId: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  };

  const selectedPreset = [...presets, ...sharedPresets].find(p => p.id === selectedPresetId);
  const isSelectedShared = sharedPresets.some(p => p.id === selectedPresetId);

  // Group presets by category
  const groupedPresets = useMemo(() => {
    const groups: Record<string, DSTFilterPreset[]> = {
      uncategorized: []
    };
    
    categories.forEach(cat => {
      groups[cat.id] = [];
    });
    
    presets.forEach(preset => {
      if (preset.category_id && groups[preset.category_id]) {
        groups[preset.category_id].push(preset);
      } else {
        groups.uncategorized.push(preset);
      }
    });
    
    return groups;
  }, [presets, categories]);

  // Filter presets by selected category
  const filteredPresets = useMemo(() => {
    if (!selectedCategoryFilter) return presets;
    if (selectedCategoryFilter === 'uncategorized') {
      return presets.filter(p => !p.category_id);
    }
    return presets.filter(p => p.category_id === selectedCategoryFilter);
  }, [presets, selectedCategoryFilter]);

  const getSharingIcon = (preset: DSTFilterPreset) => {
    if (preset.is_public) return <Globe className="w-3 h-3 text-blue-500" title="Public" />;
    if (preset.shared_with && preset.shared_with.length > 0) return <Users className="w-3 h-3 text-green-500" title={`Shared with ${preset.shared_with.length} user(s)`} />;
    return null;
  };

  const getCategoryForPreset = (preset: DSTFilterPreset) => {
    if (!preset.category_id) return null;
    return categories.find(c => c.id === preset.category_id);
  };

  const renderPresetItem = (preset: DSTFilterPreset, isShared: boolean = false) => {
    const category = getCategoryForPreset(preset);
    const CategoryIcon = category ? getCategoryIcon(category.icon) : null;

    return (
      <div 
        key={preset.id} 
        className={`p-2 flex items-center gap-2 hover:bg-amber-50 dark:hover:bg-amber-900/20 ${selectedPresetId === preset.id ? 'bg-amber-100 dark:bg-amber-900/30' : ''}`}
      >
        {renamingPresetId === preset.id ? (
          <div className="flex-1 flex items-center gap-1" onClick={e => e.stopPropagation()}>
            <Input
              value={renameValue}
              onChange={e => setRenameValue(e.target.value)}
              className="h-7 text-sm flex-1"
              autoFocus
              onKeyDown={e => {
                e.stopPropagation();
                if (e.key === 'Enter') handleConfirmRename(e as any);
                if (e.key === 'Escape') handleCancelRename(e as any);
              }}
            />
            <button 
              onClick={handleConfirmRename} 
              disabled={renaming || !renameValue.trim()}
              className="p-1 hover:bg-green-100 rounded text-green-600 disabled:opacity-50"
            >
              {renaming ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
            </button>
            <button 
              onClick={handleCancelRename} 
              className="p-1 hover:bg-gray-100 rounded text-gray-500"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ) : assigningPresetId === preset.id ? (
          <div className="flex-1 flex flex-col gap-1" onClick={e => e.stopPropagation()}>
            <p className="text-xs text-gray-500 mb-1">Assign to category:</p>
            <div className="flex flex-wrap gap-1">
              <button
                onClick={() => handleAssignCategory(preset.id, null)}
                className={`text-xs px-2 py-1 rounded border ${!preset.category_id ? 'bg-gray-200 border-gray-400' : 'hover:bg-gray-100'}`}
              >
                None
              </button>
              {categories.map(cat => {
                const CatIcon = getCategoryIcon(cat.icon);
                return (
                  <button
                    key={cat.id}
                    onClick={() => handleAssignCategory(preset.id, cat.id)}
                    className={`text-xs px-2 py-1 rounded border flex items-center gap-1 ${preset.category_id === cat.id ? 'border-2' : 'hover:bg-gray-100'}`}
                    style={{ 
                      borderColor: preset.category_id === cat.id ? cat.color : undefined,
                      backgroundColor: preset.category_id === cat.id ? cat.color + '20' : undefined
                    }}
                  >
                    <CatIcon className="w-3 h-3" style={{ color: cat.color }} />
                    {cat.name}
                  </button>
                );
              })}
            </div>
            <button 
              onClick={() => setAssigningPresetId(null)} 
              className="text-xs text-gray-500 hover:text-gray-700 mt-1"
            >
              Cancel
            </button>
          </div>
        ) : (
          <>
            <button 
              className="flex-1 flex items-center gap-2 text-left" 
              onClick={() => { onSelect(preset); setDropdownOpen(false); }}
            >
              {preset.is_default && <Star className="w-3 h-3 text-amber-500 fill-amber-500" />}
              <span className="text-sm font-medium">{preset.name}</span>
              {getSharingIcon(preset)}
              {category && CategoryIcon && (
                <span 
                  className="text-xs px-1.5 py-0.5 rounded flex items-center gap-1"
                  style={{ backgroundColor: category.color + '20', color: category.color }}
                >
                  <CategoryIcon className="w-2.5 h-2.5" />
                  {category.name}
                </span>
              )}
              <span className="text-xs text-gray-500">{preset.format.toUpperCase()}</span>
            </button>
            {!isShared && (
              <>
                <button 
                  onClick={e => { e.stopPropagation(); setAssigningPresetId(preset.id); }} 
                  title="Assign to category" 
                  className="p-1 hover:bg-purple-100 rounded text-purple-500"
                >
                  <Folder className="w-3 h-3" />
                </button>
                <button 
                  onClick={e => { e.stopPropagation(); onShare(preset); }} 
                  title="Share preset" 
                  className="p-1 hover:bg-blue-100 rounded text-blue-500"
                >
                  <Share2 className="w-3 h-3" />
                </button>
                <button 
                  onClick={e => handleStartRename(preset, e)} 
                  title="Rename preset" 
                  className="p-1 hover:bg-blue-100 rounded text-blue-500"
                >
                  <Pencil className="w-3 h-3" />
                </button>
                <button 
                  onClick={e => { e.stopPropagation(); onSetDefault(preset.id); }} 
                  title="Set as default" 
                  className="p-1 hover:bg-amber-200 rounded"
                >
                  <Star className={`w-3 h-3 ${preset.is_default ? 'text-amber-500 fill-amber-500' : 'text-gray-400'}`} />
                </button>
                <button 
                  onClick={e => { e.stopPropagation(); onDelete(preset.id); }} 
                  className="p-1 hover:bg-red-100 rounded text-red-500"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </>
            )}
            {isShared && (
              <button 
                onClick={e => { e.stopPropagation(); onCopyShared(preset); }} 
                title="Copy to my presets" 
                className="p-1 hover:bg-purple-100 rounded text-purple-600"
              >
                <Copy className="w-3 h-3" />
              </button>
            )}
          </>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <div
            className="flex items-center justify-between border rounded-lg p-2 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
            onClick={() => setDropdownOpen(!dropdownOpen)}
          >
            <div className="flex items-center gap-2">
              <Star className={`w-4 h-4 ${selectedPreset ? 'text-amber-500 fill-amber-500' : 'text-gray-400'}`} />
              <span className="text-sm">{selectedPreset?.name || 'Select a preset...'}</span>
              {selectedPreset && getSharingIcon(selectedPreset)}
              {isSelectedShared && (
                <span className="text-xs px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded">Shared</span>
              )}
            </div>
            <ChevronDown className={`w-4 h-4 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
          </div>
          
          {dropdownOpen && (
            <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-900 border rounded-lg shadow-lg max-h-96 overflow-y-auto">
              {loading ? (
                <div className="p-4 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-gray-400" /></div>
              ) : (
                <>
                  {/* Category Filter Bar */}
                  {categories.length > 0 && (
                    <div className="p-2 bg-gray-50 dark:bg-gray-800 border-b flex items-center gap-2 overflow-x-auto">
                      <Filter className="w-3 h-3 text-gray-400 shrink-0" />
                      <button
                        onClick={() => setSelectedCategoryFilter(null)}
                        className={`text-xs px-2 py-1 rounded whitespace-nowrap ${
                          !selectedCategoryFilter 
                            ? 'bg-amber-500 text-white' 
                            : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        All
                      </button>
                      <button
                        onClick={() => setSelectedCategoryFilter('uncategorized')}
                        className={`text-xs px-2 py-1 rounded whitespace-nowrap ${
                          selectedCategoryFilter === 'uncategorized' 
                            ? 'bg-gray-600 text-white' 
                            : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        Uncategorized
                      </button>
                      {categories.map(cat => {
                        const CatIcon = getCategoryIcon(cat.icon);
                        return (
                          <button
                            key={cat.id}
                            onClick={() => setSelectedCategoryFilter(cat.id)}
                            className={`text-xs px-2 py-1 rounded whitespace-nowrap flex items-center gap-1 ${
                              selectedCategoryFilter === cat.id 
                                ? 'text-white' 
                                : 'hover:opacity-80'
                            }`}
                            style={{ 
                              backgroundColor: selectedCategoryFilter === cat.id ? cat.color : cat.color + '30',
                              color: selectedCategoryFilter === cat.id ? 'white' : cat.color
                            }}
                          >
                            <CatIcon className="w-3 h-3" />
                            {cat.name}
                          </button>
                        );
                      })}
                      <button
                        onClick={(e) => { e.stopPropagation(); onManageCategories(); }}
                        className="text-xs px-2 py-1 rounded bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 flex items-center gap-1 ml-auto shrink-0"
                        title="Manage categories"
                      >
                        <Settings className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  {/* My Presets Section */}
                  <div className="p-2 bg-gray-50 dark:bg-gray-800 border-b flex items-center justify-between">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                      <Star className="w-3 h-3" /> My Presets
                    </p>
                    {categories.length === 0 && (
                      <button
                        onClick={(e) => { e.stopPropagation(); onManageCategories(); }}
                        className="text-xs text-amber-600 hover:text-amber-700 flex items-center gap-1"
                      >
                        <FolderOpen className="w-3 h-3" />
                        Add Categories
                      </button>
                    )}
                  </div>
                  
                  {/* Filtered view or grouped view */}
                  {selectedCategoryFilter ? (
                    // Filtered flat list
                    filteredPresets.length === 0 ? (
                      <div className="p-3 text-sm text-gray-500 text-center">
                        No presets in this category
                      </div>
                    ) : (
                      filteredPresets.map(preset => renderPresetItem(preset))
                    )
                  ) : (
                    // Grouped by category view
                    <>
                      {/* Categorized presets */}
                      {categories.map(category => {
                        const categoryPresets = groupedPresets[category.id] || [];
                        if (categoryPresets.length === 0) return null;
                        
                        const CatIcon = getCategoryIcon(category.icon);
                        const isExpanded = expandedCategories.has(category.id);
                        
                        return (
                          <div key={category.id}>
                            <button
                              onClick={() => toggleCategoryExpanded(category.id)}
                              className="w-full p-2 flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-800 border-b"
                            >
                              <ChevronRight className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                              <div 
                                className="w-5 h-5 rounded flex items-center justify-center"
                                style={{ backgroundColor: category.color + '20' }}
                              >
                                <CatIcon className="w-3 h-3" style={{ color: category.color }} />
                              </div>
                              <span className="text-sm font-medium flex-1 text-left">{category.name}</span>
                              <span className="text-xs text-gray-500">{categoryPresets.length}</span>
                            </button>
                            {isExpanded && (
                              <div className="pl-4 border-l-2 ml-4" style={{ borderColor: category.color + '40' }}>
                                {categoryPresets.map(preset => renderPresetItem(preset))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                      
                      {/* Uncategorized presets */}
                      {groupedPresets.uncategorized.length > 0 && (
                        <div>
                          <button
                            onClick={() => toggleCategoryExpanded('uncategorized')}
                            className="w-full p-2 flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-800 border-b"
                          >
                            <ChevronRight className={`w-3 h-3 transition-transform ${expandedCategories.has('uncategorized') ? 'rotate-90' : ''}`} />
                            <div className="w-5 h-5 rounded flex items-center justify-center bg-gray-100">
                              <Folder className="w-3 h-3 text-gray-500" />
                            </div>
                            <span className="text-sm font-medium flex-1 text-left text-gray-600">Uncategorized</span>
                            <span className="text-xs text-gray-500">{groupedPresets.uncategorized.length}</span>
                          </button>
                          {expandedCategories.has('uncategorized') && (
                            <div className="pl-4 border-l-2 ml-4 border-gray-200">
                              {groupedPresets.uncategorized.map(preset => renderPresetItem(preset))}
                            </div>
                          )}
                        </div>
                      )}
                      
                      {presets.length === 0 && (
                        <div className="p-3 text-sm text-gray-500 text-center">No saved presets yet</div>
                      )}
                    </>
                  )}

                  {/* Shared with Me Section */}
                  {sharedPresets.length > 0 && (
                    <>
                      <div className="p-2 bg-purple-50 dark:bg-purple-900/20 border-y mt-1">
                        <p className="text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider flex items-center gap-1">
                          <Users className="w-3 h-3" /> Shared with Me
                        </p>
                      </div>
                      
                      {sharedPresets.map(preset => (
                        <div 
                          key={preset.id} 
                          className={`p-2 flex items-center gap-2 hover:bg-purple-50 dark:hover:bg-purple-900/20 ${selectedPresetId === preset.id ? 'bg-purple-100 dark:bg-purple-900/30' : ''}`}
                        >
                          <button 
                            className="flex-1 flex items-center gap-2 text-left" 
                            onClick={() => { onSelect(preset); setDropdownOpen(false); }}
                          >
                            {preset.is_public ? (
                              <Globe className="w-3 h-3 text-blue-500" />
                            ) : (
                              <Users className="w-3 h-3 text-purple-500" />
                            )}
                            <span className="text-sm font-medium">{preset.name}</span>
                            <span className="text-xs text-gray-500">{preset.format.toUpperCase()}</span>
                          </button>
                          <span className="text-xs text-gray-400">by {preset.owner_name}</span>
                          <button 
                            onClick={e => { e.stopPropagation(); onCopyShared(preset); }} 
                            title="Copy to my presets" 
                            className="p-1 hover:bg-purple-100 rounded text-purple-600"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </>
                  )}
                </>
              )}
            </div>
          )}
        </div>
        
        {/* Update button - shown when a preset is selected (only for own presets) */}
        {selectedPreset && !isSelectedShared && (
          <Button 
            size="sm" 
            variant="outline" 
            onClick={handleUpdate} 
            disabled={updating}
            className="shrink-0 border-blue-300 text-blue-600 hover:bg-blue-50 hover:text-blue-700"
            title="Update preset with current filters"
          >
            {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            <span className="ml-1 hidden sm:inline">Update</span>
          </Button>
        )}
        
        {/* Save new preset button */}
        <Button 
          size="sm" 
          variant="outline" 
          onClick={() => setShowSaveInput(!showSaveInput)} 
          className="shrink-0"
          title="Save as new preset"
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>
      
      {/* Save new preset input */}
      {showSaveInput && (
        <div className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 space-y-2">
          <Input 
            placeholder="Preset name..." 
            value={newPresetName} 
            onChange={e => setNewPresetName(e.target.value)} 
            className="h-8 text-sm" 
            onKeyDown={e => e.key === 'Enter' && handleSave()} 
          />
          
          {categories.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-gray-500">Category:</span>
              <button
                onClick={() => setNewPresetCategory(null)}
                className={`text-xs px-2 py-1 rounded ${
                  !newPresetCategory 
                    ? 'bg-gray-300 dark:bg-gray-600' 
                    : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200'
                }`}
              >
                None
              </button>
              {categories.map(cat => {
                const CatIcon = getCategoryIcon(cat.icon);
                return (
                  <button
                    key={cat.id}
                    onClick={() => setNewPresetCategory(cat.id)}
                    className={`text-xs px-2 py-1 rounded flex items-center gap-1 ${
                      newPresetCategory === cat.id ? 'ring-2 ring-offset-1' : 'hover:opacity-80'
                    }`}
                    style={{ 
                      backgroundColor: cat.color + '30',
                      color: cat.color,
                      ringColor: cat.color
                    }}
                  >
                    <CatIcon className="w-3 h-3" />
                    {cat.name}
                  </button>
                );
              })}
            </div>
          )}
          
          <div className="flex items-center gap-2">
            <Button 
              size="sm" 
              onClick={handleSave} 
              disabled={!newPresetName.trim() || saving} 
              className="bg-amber-600 hover:bg-amber-700 h-8"
            >
              {saving ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Check className="w-3 h-3 mr-1" />}
              Save
            </Button>
            <Button 
              size="sm" 
              variant="ghost" 
              onClick={() => { setShowSaveInput(false); setNewPresetName(''); setNewPresetCategory(null); }}
              className="h-8"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
      
      {/* Info text when preset is selected */}
      {selectedPreset && (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {isSelectedShared ? (
            <>
              Shared preset: <span className="font-medium text-purple-600">{selectedPreset.name}</span>
              <span className="mx-1">•</span>
              <span>by {selectedPreset.owner_name}</span>
            </>
          ) : (
            <>
              Preset loaded: <span className="font-medium">{selectedPreset.name}</span>
              {selectedPreset.is_default && <span className="ml-1 text-amber-600">(default)</span>}
              {selectedPreset.is_public && <span className="ml-1 text-blue-600">(public)</span>}
              {!selectedPreset.is_public && selectedPreset.shared_with?.length > 0 && (
                <span className="ml-1 text-green-600">(shared with {selectedPreset.shared_with.length})</span>
              )}
              {(() => {
                const cat = getCategoryForPreset(selectedPreset);
                if (cat) {
                  return (
                    <span className="ml-1" style={{ color: cat.color }}>
                      ({cat.name})
                    </span>
                  );
                }
                return null;
              })()}
              <span className="mx-1">•</span>
              Click <span className="font-medium text-blue-600">Update</span> to save current filters
            </>
          )}
        </p>
      )}
    </div>
  );
}
