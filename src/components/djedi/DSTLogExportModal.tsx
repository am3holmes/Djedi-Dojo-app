import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Download, FileText, Table, Loader2, Search, Calendar, X, Sun, Moon, Globe, Check, FileSearch, History, ChevronDown, ChevronUp, Star } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { getDSTAdjustmentLogs, getDSTAdjustmentLogsCount, getSchedulesWithDSTLogs, getTimezoneGroupsWithCounts, getTimezonesForGroups, ScheduleWithDSTLogs, TimezoneGroupWithCount, TIMEZONE_GROUPS } from '@/services/dstAdjustmentLogService';
import { exportDSTLogsToCSV, downloadCSV, generateDSTLogsPDF } from '@/services/dstLogExportService';
import { saveExportHistory, getExportHistory, deleteExportHistoryEntry, DSTExportHistoryEntry } from '@/services/dstExportHistoryService';
import { DSTExportHistoryList } from './DSTExportHistoryList';
import { DSTFilterPresetSelector } from './DSTFilterPresetSelector';
import { PresetShareModal } from './PresetShareModal';
import { PresetCategoryManager } from './PresetCategoryManager';
import { 
  getFilterPresets, 
  saveFilterPreset, 
  deleteFilterPreset, 
  setDefaultPreset, 
  updateFilterPreset, 
  getSharedPresets,
  copySharedPreset,
  DSTFilterPreset 
} from '@/services/dstFilterPresetsService';
import {
  getPresetCategories,
  getPresetsCountByCategory,
  assignPresetToCategory,
  PresetCategory
} from '@/services/presetCategoriesService';

interface Props { open: boolean; onClose: () => void; scheduleId?: string; }

export function DSTLogExportModal({ open, onClose, scheduleId: initialScheduleId }: Props) {
  const [format, setFormat] = useState<'csv' | 'pdf'>('csv');
  const [startDate, setStartDate] = useState(() => { const d = new Date(); d.setMonth(d.getMonth() - 6); return d.toISOString().split('T')[0]; });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [schedules, setSchedules] = useState<ScheduleWithDSTLogs[]>([]);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>(initialScheduleId || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [loadingSchedules, setLoadingSchedules] = useState(false);
  const [springForward, setSpringForward] = useState(true);
  const [fallBack, setFallBack] = useState(true);
  const [tzGroups, setTzGroups] = useState<TimezoneGroupWithCount[]>([]);
  const [selectedTzGroups, setSelectedTzGroups] = useState<string[]>([]);
  const [tzDropdownOpen, setTzDropdownOpen] = useState(false);
  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [loadingCount, setLoadingCount] = useState(false);
  const [exportHistory, setExportHistory] = useState<DSTExportHistoryEntry[]>([]);
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [filterPresets, setFilterPresets] = useState<DSTFilterPreset[]>([]);
  const [sharedPresets, setSharedPresets] = useState<DSTFilterPreset[]>([]);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);
  const [loadingPresets, setLoadingPresets] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [presetToShare, setPresetToShare] = useState<DSTFilterPreset | null>(null);
  const [categories, setCategories] = useState<PresetCategory[]>([]);
  const [presetCounts, setPresetCounts] = useState<Record<string, number>>({});
  const [categoryManagerOpen, setCategoryManagerOpen] = useState(false);
  const userId = 'demo-user';

  useEffect(() => {
    if (open) {
      setLoadingSchedules(true); 
      setLoadingHistory(true); 
      setLoadingPresets(true);
      Promise.all([
        getSchedulesWithDSTLogs(), 
        getTimezoneGroupsWithCounts(), 
        getExportHistory(userId), 
        getFilterPresets(userId),
        getSharedPresets(userId),
        getPresetCategories(userId),
        getPresetsCountByCategory(userId)
      ]).then(([s, tz, hist, presets, shared, cats, counts]) => {
        setSchedules(s); 
        setTzGroups(tz); 
        setExportHistory(hist); 
        setFilterPresets(presets);
        setSharedPresets(shared);
        setCategories(cats);
        setPresetCounts(counts);
        setLoadingSchedules(false); 
        setLoadingHistory(false); 
        setLoadingPresets(false);
        const defaultPreset = presets.find(p => p.is_default);
        if (defaultPreset) applyPreset(defaultPreset);
      });
    }
  }, [open]);

  const loadPresets = async () => { 
    setLoadingPresets(true); 
    const [p, shared, cats, counts] = await Promise.all([
      getFilterPresets(userId),
      getSharedPresets(userId),
      getPresetCategories(userId),
      getPresetsCountByCategory(userId)
    ]); 
    setFilterPresets(p); 
    setSharedPresets(shared);
    setCategories(cats);
    setPresetCounts(counts);
    setLoadingPresets(false); 
  };

  const loadCategories = async () => {
    const [cats, counts] = await Promise.all([
      getPresetCategories(userId),
      getPresetsCountByCategory(userId)
    ]);
    setCategories(cats);
    setPresetCounts(counts);
  };
  
  const loadHistory = async () => { 
    setLoadingHistory(true); 
    const hist = await getExportHistory(userId); 
    setExportHistory(hist); 
    setLoadingHistory(false); 
  };

  const applyPreset = (preset: DSTFilterPreset) => {
    setSelectedPresetId(preset.id);
    setFormat(preset.format);
    setSelectedScheduleId(preset.schedule_id || '');
    setSelectedTzGroups(preset.timezone_groups || []);
    setSpringForward(preset.adjustment_types.includes('spring_forward'));
    setFallBack(preset.adjustment_types.includes('fall_back'));
    if (preset.date_from) setStartDate(preset.date_from);
    if (preset.date_to) setEndDate(preset.date_to);
  };

  const handleSavePreset = async (name: string, categoryId?: string) => {
    const adjustmentTypes: string[] = [];
    if (springForward) adjustmentTypes.push('spring_forward');
    if (fallBack) adjustmentTypes.push('fall_back');
    await saveFilterPreset({ 
      user_id: userId, 
      name, 
      schedule_id: selectedScheduleId || undefined, 
      schedule_name: selectedSchedule?.schedule_name, 
      timezone_groups: selectedTzGroups, 
      adjustment_types: adjustmentTypes, 
      date_from: startDate, 
      date_to: endDate, 
      format,
      owner_name: 'Demo User',
      category_id: categoryId || null
    });
    loadPresets();
  };

  const handleDeletePreset = async (id: string) => { 
    await deleteFilterPreset(id); 
    if (selectedPresetId === id) setSelectedPresetId(null); 
    loadPresets(); 
  };
  
  const handleSetDefault = async (id: string) => { 
    await setDefaultPreset(userId, id); 
    loadPresets(); 
  };

  const handleUpdatePreset = async (id: string) => {
    const adjustmentTypes: string[] = [];
    if (springForward) adjustmentTypes.push('spring_forward');
    if (fallBack) adjustmentTypes.push('fall_back');
    await updateFilterPreset(id, {
      schedule_id: selectedScheduleId || undefined,
      schedule_name: selectedSchedule?.schedule_name,
      timezone_groups: selectedTzGroups,
      adjustment_types: adjustmentTypes,
      date_from: startDate,
      date_to: endDate,
      format
    });
    loadPresets();
  };

  const handleRenamePreset = async (id: string, newName: string) => {
    await updateFilterPreset(id, { name: newName });
    loadPresets();
  };

  const handleSharePreset = (preset: DSTFilterPreset) => {
    setPresetToShare(preset);
    setShareModalOpen(true);
  };

  const handleCopySharedPreset = async (preset: DSTFilterPreset) => {
    await copySharedPreset(preset, userId, 'Demo User');
    loadPresets();
  };

  const handleAssignCategory = async (presetId: string, categoryId: string | null) => {
    await assignPresetToCategory(presetId, categoryId);
    loadPresets();
  };

  const handleRerun = (entry: DSTExportHistoryEntry) => {
    setSelectedPresetId(null);
    setFormat(entry.format); 
    setSelectedScheduleId(entry.schedule_id || ''); 
    setSelectedTzGroups(entry.timezone_groups || []);
    setSpringForward(entry.adjustment_types.includes('spring_forward')); 
    setFallBack(entry.adjustment_types.includes('fall_back'));
    if (entry.date_from) setStartDate(entry.date_from); 
    if (entry.date_to) setEndDate(entry.date_to);
  };

  const handleDeleteHistory = async (id: string) => { 
    await deleteExportHistoryEntry(id); 
    loadHistory(); 
  };

  const updatePreviewCount = useCallback(async () => {
    const adjustmentTypes: ('spring_forward' | 'fall_back')[] = [];
    if (springForward) adjustmentTypes.push('spring_forward');
    if (fallBack) adjustmentTypes.push('fall_back');
    if (adjustmentTypes.length === 0) { setPreviewCount(0); return; }
    setLoadingCount(true);
    const timezones = selectedTzGroups.length > 0 ? getTimezonesForGroups(selectedTzGroups) : undefined;
    const count = await getDSTAdjustmentLogsCount({ 
      schedule_id: selectedScheduleId || undefined, 
      startDate: new Date(startDate), 
      endDate: new Date(endDate + 'T23:59:59'), 
      adjustmentTypes, 
      timezones 
    });
    setPreviewCount(count);
    setLoadingCount(false);
  }, [selectedScheduleId, startDate, endDate, springForward, fallBack, selectedTzGroups]);

  useEffect(() => { if (open) updatePreviewCount(); }, [open, updatePreviewCount]);

  const filteredSchedules = useMemo(() => 
    !searchQuery ? schedules : schedules.filter(s => 
      s.schedule_name.toLowerCase().includes(searchQuery.toLowerCase())
    ), [schedules, searchQuery]);
  
  const selectedSchedule = schedules.find(s => s.schedule_id === selectedScheduleId);
  const toggleTzGroup = (id: string) => setSelectedTzGroups(prev => 
    prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]
  );

  const handleExport = async () => {
    const adjustmentTypes: ('spring_forward' | 'fall_back')[] = [];
    if (springForward) adjustmentTypes.push('spring_forward');
    if (fallBack) adjustmentTypes.push('fall_back');
    if (adjustmentTypes.length === 0) { setError('Select at least one adjustment type.'); return; }
    setExporting(true); setError(null);
    try {
      const timezones = selectedTzGroups.length > 0 ? getTimezonesForGroups(selectedTzGroups) : undefined;
      const logs = await getDSTAdjustmentLogs({ 
        schedule_id: selectedScheduleId || undefined, 
        startDate: new Date(startDate), 
        endDate: new Date(endDate + 'T23:59:59'), 
        adjustmentTypes, 
        timezones 
      });
      if (logs.length === 0) { setError('No logs found.'); setExporting(false); return; }
      const dateRange = `${new Date(startDate).toLocaleDateString()} - ${new Date(endDate).toLocaleDateString()}`;
      const ts = new Date().toISOString().split('T')[0];
      const sn = selectedSchedule?.schedule_name?.replace(/\s+/g, '-').toLowerCase() || 'all';
      const filename = `dst-logs-${sn}-${ts}.${format}`;
      if (format === 'csv') downloadCSV(exportDSTLogsToCSV(logs, dateRange, selectedSchedule?.schedule_name, adjustmentTypes, selectedTzGroups), filename);
      else generateDSTLogsPDF(logs, dateRange, selectedSchedule?.schedule_name, adjustmentTypes, selectedTzGroups).save(filename);
      await saveExportHistory({ 
        user_id: userId, 
        format, 
        record_count: logs.length, 
        schedule_id: selectedScheduleId || undefined, 
        schedule_name: selectedSchedule?.schedule_name, 
        timezone_groups: selectedTzGroups, 
        adjustment_types: adjustmentTypes, 
        date_from: startDate, 
        date_to: endDate, 
        filename 
      });
      loadHistory();
      onClose();
    } catch { setError('Export failed.'); } finally { setExporting(false); }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Download className="w-5 h-5 text-amber-600" />
              Export DST Logs
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {/* Filter Presets */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500" />
                Filter Presets
              </Label>
              <DSTFilterPresetSelector 
                presets={filterPresets} 
                sharedPresets={sharedPresets}
                categories={categories}
                selectedPresetId={selectedPresetId} 
                onSelect={applyPreset} 
                onDelete={handleDeletePreset} 
                onSave={handleSavePreset} 
                onSetDefault={handleSetDefault} 
                onUpdate={handleUpdatePreset}
                onRename={handleRenamePreset}
                onShare={handleSharePreset}
                onCopyShared={handleCopySharedPreset}
                onAssignCategory={handleAssignCategory}
                onManageCategories={() => setCategoryManagerOpen(true)}
                loading={loadingPresets} 
              />
            </div>
            
            {/* Preview Count */}
            <div className={`p-3 rounded-lg border-2 flex items-center gap-3 ${previewCount === 0 ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200'}`}>
              <FileSearch className={`w-5 h-5 ${previewCount === 0 ? 'text-red-500' : 'text-emerald-600'}`} />
              <div className="flex-1">
                <p className="text-xs text-gray-500">Logs matching filters</p>
                {loadingCount ? (
                  <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                ) : (
                  <p className={`text-xl font-bold ${previewCount === 0 ? 'text-red-600' : 'text-emerald-700'}`}>
                    {previewCount?.toLocaleString() ?? '—'}
                  </p>
                )}
              </div>
            </div>
            
            {/* Schedule Filter */}
            <div className="space-y-2">
              <Label>Schedule Filter</Label>
              <div className="relative">
                <div 
                  className="flex items-center border rounded-lg cursor-pointer" 
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                >
                  <Search className="w-4 h-4 ml-3 text-gray-400" />
                  <Input 
                    placeholder="Search..." 
                    value={dropdownOpen ? searchQuery : (selectedSchedule?.schedule_name || 'All Schedules')} 
                    onChange={e => { setSearchQuery(e.target.value); setDropdownOpen(true); }} 
                    className="border-0 focus-visible:ring-0" 
                  />
                  {selectedScheduleId && (
                    <button onClick={e => { e.stopPropagation(); setSelectedScheduleId(''); }} className="p-2">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                {dropdownOpen && (
                  <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-900 border rounded-lg shadow-lg max-h-40 overflow-y-auto">
                    <div 
                      className="p-2 border-b hover:bg-amber-50 cursor-pointer" 
                      onClick={() => { setSelectedScheduleId(''); setDropdownOpen(false); }}
                    >
                      All Schedules
                    </div>
                    {filteredSchedules.map(s => (
                      <div 
                        key={s.schedule_id} 
                        className="p-2 hover:bg-amber-50 cursor-pointer" 
                        onClick={() => { setSelectedScheduleId(s.schedule_id); setDropdownOpen(false); }}
                      >
                        {s.schedule_name} <span className="text-xs text-gray-500">({s.log_count})</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Timezone Regions */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Globe className="w-4 h-4" />
                Timezone Regions
              </Label>
              <div className="relative">
                <div 
                  className="flex items-center border rounded-lg cursor-pointer p-2" 
                  onClick={() => setTzDropdownOpen(!tzDropdownOpen)}
                >
                  <span className="flex-1 text-sm">
                    {selectedTzGroups.length === 0 ? 'All Regions' : `${selectedTzGroups.length} region(s)`}
                  </span>
                </div>
                {tzDropdownOpen && (
                  <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-900 border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {tzGroups.map(g => (
                      <div 
                        key={g.id} 
                        className={`p-2 flex items-center gap-2 cursor-pointer hover:bg-teal-50 ${selectedTzGroups.includes(g.id) ? 'bg-teal-100' : ''}`} 
                        onClick={() => toggleTzGroup(g.id)}
                      >
                        <div className={`w-4 h-4 border rounded flex items-center justify-center ${selectedTzGroups.includes(g.id) ? 'bg-teal-500 border-teal-500' : ''}`}>
                          {selectedTzGroups.includes(g.id) && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <span className="flex-1">{g.name}</span>
                        <span className="text-xs text-gray-500">{g.log_count}</span>
                      </div>
                    ))}
                    <div className="p-2 border-t flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => setSelectedTzGroups(TIMEZONE_GROUPS.map(g => g.id))}>All</Button>
                      <Button size="sm" variant="outline" onClick={() => setSelectedTzGroups([])}>None</Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            {/* Adjustment Types */}
            <div className="space-y-2">
              <Label>Adjustment Types</Label>
              <div className="grid grid-cols-2 gap-2">
                <label className={`flex items-center gap-2 p-2 border rounded cursor-pointer ${springForward ? 'bg-amber-50 border-amber-300' : ''}`}>
                  <Checkbox checked={springForward} onCheckedChange={v => setSpringForward(!!v)} />
                  <Sun className="w-4 h-4 text-amber-500" />
                  <span className="text-sm">Spring Forward</span>
                </label>
                <label className={`flex items-center gap-2 p-2 border rounded cursor-pointer ${fallBack ? 'bg-indigo-50 border-indigo-300' : ''}`}>
                  <Checkbox checked={fallBack} onCheckedChange={v => setFallBack(!!v)} />
                  <Moon className="w-4 h-4 text-indigo-500" />
                  <span className="text-sm">Fall Back</span>
                </label>
              </div>
            </div>
            
            {/* Date Range */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Date Range
              </Label>
              <div className="grid grid-cols-2 gap-2">
                <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
                <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
              </div>
            </div>
            
            {/* Format */}
            <div className="space-y-2">
              <Label>Format</Label>
              <RadioGroup value={format} onValueChange={v => setFormat(v as 'csv'|'pdf')} className="flex gap-4">
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="csv" id="csv" />
                  <Label htmlFor="csv" className="flex items-center gap-1">
                    <Table className="w-4 h-4 text-green-600" />CSV
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="pdf" id="pdf" />
                  <Label htmlFor="pdf" className="flex items-center gap-1">
                    <FileText className="w-4 h-4 text-red-600" />PDF
                  </Label>
                </div>
              </RadioGroup>
            </div>
            
            {error && (
              <div className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</div>
            )}
            
            {/* Export History */}
            <div className="border-t pt-4">
              <button 
                className="flex items-center justify-between w-full text-left" 
                onClick={() => setHistoryExpanded(!historyExpanded)}
              >
                <Label className="flex items-center gap-2 cursor-pointer">
                  <History className="w-4 h-4" />
                  Export History
                </Label>
                {historyExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {historyExpanded && (
                <div className="mt-2">
                  <DSTExportHistoryList 
                    history={exportHistory} 
                    onRerun={handleRerun} 
                    onDelete={handleDeleteHistory} 
                    loading={loadingHistory} 
                  />
                </div>
              )}
            </div>
          </div>
          
          {/* Actions */}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button 
              onClick={handleExport} 
              disabled={exporting || (!springForward && !fallBack) || previewCount === 0} 
              className="bg-amber-600 hover:bg-amber-700"
            >
              {exporting ? (
                <Loader2 className="w-4 h-4 mr-1 animate-spin" />
              ) : (
                <Download className="w-4 h-4 mr-1" />
              )}
              {exporting ? 'Exporting...' : `Export ${previewCount ?? 0} Logs`}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Share Modal */}
      <PresetShareModal
        open={shareModalOpen}
        onClose={() => { setShareModalOpen(false); setPresetToShare(null); }}
        preset={presetToShare}
        onUpdate={loadPresets}
      />

      {/* Category Manager Modal */}
      <PresetCategoryManager
        open={categoryManagerOpen}
        onClose={() => setCategoryManagerOpen(false)}
        categories={categories}
        presetCounts={presetCounts}
        userId={userId}
        onUpdate={loadCategories}
      />
    </>
  );
}
