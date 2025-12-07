import React, { useState, useEffect } from 'react';
import { Users, Globe, Sparkles, Trophy, Award, Flame, Target, Save, RotateCcw, Plus, Cloud, CloudOff, RefreshCw, WifiOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { ActivityType } from '@/services/activityFeedService';
import { FilterPreset, getFilterPresets, saveFilterPreset } from '@/services/filterPresetsService';
import { forceCloudSync } from '@/services/presetConflictResolver';
import { presetOfflineSyncManager, PresetSyncStatus } from '@/services/presetOfflineSyncService';
import { UndoOperation } from '@/services/presetUndoService';
import { useAuth } from '@/contexts/AuthContext';
import { useAppContext } from '@/contexts/AppContext';
import PresetDropdown from './PresetDropdown';
import UndoToast from './UndoToast';

interface Props {
  selectedTypes: ActivityType[];
  onTypesChange: (types: ActivityType[]) => void;
  friendsOnly: boolean;
  onFriendsOnlyChange: (value: boolean) => void;
}

const activityTypeConfig: { type: ActivityType; label: string; icon: React.ReactNode; color: string }[] = [
  { type: 'ritual_completed', label: 'Rituals', icon: <Sparkles className="w-3.5 h-3.5" />, color: 'purple' },
  { type: 'challenge_won', label: 'Challenges', icon: <Trophy className="w-3.5 h-3.5" />, color: 'yellow' },
  { type: 'achievement_unlocked', label: 'Achievements', icon: <Award className="w-3.5 h-3.5" />, color: 'blue' },
  { type: 'streak_milestone', label: 'Streaks', icon: <Flame className="w-3.5 h-3.5" />, color: 'orange' },
  { type: 'challenge_joined', label: 'Joined', icon: <Target className="w-3.5 h-3.5" />, color: 'green' },
];

const ActivityFeedFilters: React.FC<Props> = ({ selectedTypes, onTypesChange, friendsOnly, onFriendsOnlyChange }) => {
  const { user } = useAuth();
  const { isOnline } = useAppContext();
  const [presets, setPresets] = useState<FilterPreset[]>([]);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<PresetSyncStatus>({ pendingCount: 0, isSyncing: false, lastSyncAt: null, errors: [] });
  const [undoOperation, setUndoOperation] = useState<UndoOperation | null>(null);

  useEffect(() => { 
    setPresets(getFilterPresets()); 
    return presetOfflineSyncManager.subscribe(setSyncStatus);
  }, []);

  useEffect(() => {
    if (isOnline && syncStatus.pendingCount > 0 && user && !syncStatus.isSyncing) {
      handleCloudSync();
    }
  }, [isOnline]);

  const loadPresets = () => setPresets(getFilterPresets());

  const handleCloudSync = async () => {
    if (!user) return;
    setIsSyncing(true);
    try {
      const synced = await forceCloudSync();
      setPresets(synced);
    } catch (e) { console.error('Sync failed:', e); }
    setIsSyncing(false);
  };

  const toggleType = (type: ActivityType) => {
    setActivePresetId(null);
    onTypesChange(selectedTypes.includes(type) ? selectedTypes.filter(t => t !== type) : [...selectedTypes, type]);
  };

  const handleSelectPreset = (preset: FilterPreset) => {
    setActivePresetId(preset.id);
    onTypesChange(preset.selectedTypes);
    onFriendsOnlyChange(preset.friendsOnly);
  };

  const handleSavePreset = () => {
    if (newPresetName.trim()) {
      const { preset, undoId } = saveFilterPreset(newPresetName.trim(), selectedTypes, friendsOnly);
      setActivePresetId(preset.id);
      loadPresets();
      
      setUndoOperation({
        id: undoId, type: 'create', presetId: preset.id,
        previousState: null, newState: preset,
        timestamp: Date.now(), timeoutId: setTimeout(() => {}, 0)
      });
      
      setNewPresetName('');
      setShowSaveForm(false);
    }
  };

  const handleUndoComplete = () => {
    loadPresets();
    setActivePresetId(null);
    setUndoOperation(null);
  };

  const handleResetFilters = () => {
    setActivePresetId(null);
    onTypesChange([]);
    onFriendsOnlyChange(false);
  };

  const allSelected = selectedTypes.length === 0;
  const isDefaultState = allSelected && !friendsOnly;
  const pendingCount = syncStatus.pendingCount + presets.filter(p => p.pendingSync).length;

  const getButtonClasses = (type: ActivityType, color: string) => {
    const isSelected = selectedTypes.includes(type);
    const colorMap: Record<string, string> = {
      purple: isSelected ? 'bg-purple-500/20 border-purple-500 text-purple-400' : 'border-gray-700 text-gray-400 hover:border-purple-500/50',
      yellow: isSelected ? 'bg-yellow-500/20 border-yellow-500 text-yellow-400' : 'border-gray-700 text-gray-400 hover:border-yellow-500/50',
      blue: isSelected ? 'bg-blue-500/20 border-blue-500 text-blue-400' : 'border-gray-700 text-gray-400 hover:border-blue-500/50',
      orange: isSelected ? 'bg-orange-500/20 border-orange-500 text-orange-400' : 'border-gray-700 text-gray-400 hover:border-orange-500/50',
      green: isSelected ? 'bg-green-500/20 border-green-500 text-green-400' : 'border-gray-700 text-gray-400 hover:border-green-500/50',
    };
    return colorMap[color] || colorMap.blue;
  };

  return (
    <div className="space-y-3 mb-4">
      {(!isOnline || pendingCount > 0) && (
        <div className={`flex items-center justify-between p-2 rounded-lg text-xs ${!isOnline ? 'bg-amber-500/10 border border-amber-500/30' : 'bg-blue-500/10 border border-blue-500/30'}`}>
          <div className="flex items-center gap-2">
            {!isOnline ? <WifiOff className="w-3.5 h-3.5 text-amber-400" /> : <Cloud className="w-3.5 h-3.5 text-blue-400" />}
            <span className={!isOnline ? 'text-amber-300' : 'text-blue-300'}>
              {!isOnline ? 'Offline - changes saved locally' : `${pendingCount} preset${pendingCount !== 1 ? 's' : ''} pending sync`}
            </span>
          </div>
          {isOnline && pendingCount > 0 && user && (
            <Button size="sm" variant="ghost" onClick={handleCloudSync} disabled={isSyncing} className="h-6 px-2 text-xs text-blue-400 hover:text-blue-300">
              {isSyncing ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
              <span className="ml-1">Sync</span>
            </Button>
          )}
        </div>
      )}

      <div className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg">
        <div className="flex items-center gap-2">
          {friendsOnly ? <Users className="w-4 h-4 text-blue-400" /> : <Globe className="w-4 h-4 text-green-400" />}
          <Label htmlFor="friends-toggle" className="text-sm font-medium cursor-pointer">
            {friendsOnly ? 'Friends Only' : 'All Community'}
          </Label>
        </div>
        <Switch id="friends-toggle" checked={!friendsOnly} onCheckedChange={(checked) => { setActivePresetId(null); onFriendsOnlyChange(!checked); }} />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Filter by type</p>
          <div className="flex items-center gap-1">
            {user && (
              <Button size="sm" variant="ghost" onClick={handleCloudSync} disabled={isSyncing || !isOnline}
                className="text-xs h-7 px-2 text-gray-400 hover:text-white" title={!isOnline ? 'Offline' : 'Sync presets'}>
                {isSyncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : isOnline ? <Cloud className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5 text-amber-400" />}
              </Button>
            )}
            {!user && <CloudOff className="w-3.5 h-3.5 text-gray-600" title="Sign in to sync" />}
            <PresetDropdown presets={presets} activePresetId={activePresetId} onSelectPreset={handleSelectPreset} onPresetsChange={loadPresets} />
            <Button size="sm" variant="ghost" onClick={() => setShowSaveForm(!showSaveForm)} className="text-xs h-7 px-2 text-gray-400 hover:text-white">
              <Plus className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {showSaveForm && (
          <div className="flex gap-2 p-2 bg-gray-800/70 rounded-lg">
            <Input value={newPresetName} onChange={e => setNewPresetName(e.target.value)} placeholder="Preset name..."
              className="h-8 text-xs bg-gray-900 border-gray-600" onKeyDown={e => e.key === 'Enter' && handleSavePreset()} />
            <Button size="sm" onClick={handleSavePreset} disabled={!newPresetName.trim()} className="h-8 text-xs bg-indigo-600 hover:bg-indigo-700">
              <Save className="w-3.5 h-3.5 mr-1" /> Save
            </Button>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => { setActivePresetId(null); onTypesChange([]); }}
            className={`text-xs h-8 ${allSelected ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-700 text-gray-400'}`}>All</Button>
          {activityTypeConfig.map(({ type, label, icon, color }) => (
            <Button key={type} size="sm" variant="outline" onClick={() => toggleType(type)}
              className={`text-xs h-8 gap-1.5 ${getButtonClasses(type, color)}`}>{icon}{label}</Button>
          ))}
        </div>
      </div>

      {!isDefaultState && (
        <Button size="sm" variant="ghost" onClick={handleResetFilters}
          className="w-full text-xs h-8 text-gray-400 hover:text-white hover:bg-gray-700/50 gap-1.5 border border-dashed border-gray-700">
          <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
        </Button>
      )}

      {undoOperation && (
        <UndoToast operation={undoOperation} onUndo={handleUndoComplete} onDismiss={() => setUndoOperation(null)} />
      )}
    </div>
  );
};

export default ActivityFeedFilters;
