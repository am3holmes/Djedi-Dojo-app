import React, { useState, useEffect } from 'react';
import { Clock, Trash2, History, Settings, AlarmClock, Brain, TrendingUp, Sparkles } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  getSnoozePreferences, saveSnoozePreferences, getSnoozeHistory, clearSnoozeHistory,
  cancelSnooze, formatSnoozeTime, SnoozeRecord, SnoozePreferences, SNOOZE_OPTIONS,
  analyzeSnoozePatterns, getSmartSnoozeRecommendation
} from '@/services/snoozeService';
import { getLearnedPreferences, LearnedPreferences } from '@/services/smartSnoozeService';

export const SnoozeSettings: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [preferences, setPreferences] = useState<Partial<SnoozePreferences>>({
    default_snooze_minutes: 10, max_snoozes_per_notification: 3, snooze_options: [5, 10, 15], use_smart_suggestions: true
  });
  const [history, setHistory] = useState<SnoozeRecord[]>([]);
  const [learned, setLearned] = useState<LearnedPreferences | null>(null);
  const [smartRec, setSmartRec] = useState<{ minutes: number; reason: string; confidence: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    if (user?.id) loadData();
    else setLoading(false);
  }, [user?.id]);

  const loadData = async () => {
    if (!user?.id) return;
    setLoading(true);
    const [prefs, hist, learnedPrefs, rec] = await Promise.all([
      getSnoozePreferences(user.id), getSnoozeHistory(user.id, { limit: 20 }),
      getLearnedPreferences(user.id), getSmartSnoozeRecommendation(user.id)
    ]);
    if (prefs) setPreferences(prefs);
    setHistory(hist);
    setLearned(learnedPrefs);
    setSmartRec(rec);
    setLoading(false);
  };

  const handleSave = async () => {
    if (!user?.id) return;
    const success = await saveSnoozePreferences(user.id, preferences);
    toast({ title: success ? 'Settings saved' : 'Error', description: success ? 'Snooze preferences updated' : 'Failed to save' });
  };

  const handleAnalyze = async () => {
    if (!user?.id) return;
    setAnalyzing(true);
    const result = await analyzeSnoozePatterns(user.id);
    if (result) {
      setLearned(result);
      const rec = await getSmartSnoozeRecommendation(user.id);
      setSmartRec(rec);
      toast({ title: 'Analysis complete', description: 'Your snooze patterns have been analyzed' });
    } else {
      toast({ title: 'Not enough data', description: 'Need more snooze history to analyze patterns' });
    }
    setAnalyzing(false);
  };

  const handleClearHistory = async () => {
    if (!user?.id) return;
    if (await clearSnoozeHistory(user.id)) {
      setHistory(history.filter(h => h.status === 'snoozed'));
      toast({ title: 'History cleared' });
    }
  };

  const handleCancelSnooze = async (id: string) => {
    if (await cancelSnooze(id)) {
      setHistory(history.map(h => h.id === id ? { ...h, status: 'cancelled' as const } : h));
    }
  };

  if (!user) return (
    <div className="bg-[#1a1f35] rounded-xl p-4 text-center">
      <AlarmClock size={32} className="mx-auto text-amber-400 mb-2" />
      <p className="text-gray-400 text-sm">Sign in to configure snooze settings</p>
    </div>
  );

  if (loading) return <div className="animate-pulse h-48 bg-[#1a1f35] rounded-xl" />;

  return (
    <div className="space-y-4">
      {/* Smart Insights */}
      {learned && learned.patterns_analyzed >= 5 && (
        <div className="bg-gradient-to-r from-purple-500/20 to-blue-500/20 border border-purple-500/30 rounded-xl p-4">
          <div className="flex items-center gap-2 text-purple-300 font-medium mb-3">
            <Brain size={18} /><span>Smart Snooze Insights</span>
            <span className={`ml-auto text-xs px-2 py-0.5 rounded ${learned.confidence_score >= 0.7 ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
              {learned.confidence_score >= 0.7 ? 'High' : 'Medium'} confidence
            </span>
          </div>
          {smartRec && (
            <div className="bg-[#1a1f35]/50 rounded-lg p-3 mb-3">
              <div className="flex items-center gap-2 text-amber-400 text-sm mb-1">
                <Sparkles size={14} /><span>Recommended: {smartRec.minutes} min</span>
              </div>
              <p className="text-gray-400 text-xs">{smartRec.reason}</p>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-[#1a1f35]/50 rounded-lg p-2">
              <p className="text-gray-400 text-xs">Avg total snooze</p>
              <p className="text-white font-medium">{learned.average_total_snooze_minutes?.toFixed(0)} min</p>
            </div>
            <div className="bg-[#1a1f35]/50 rounded-lg p-2">
              <p className="text-gray-400 text-xs">Double snooze rate</p>
              <p className="text-white font-medium">{((learned.double_snooze_rate || 0) * 100).toFixed(0)}%</p>
            </div>
          </div>
        </div>
      )}

      {/* Preferences */}
      <div className="bg-[#1a1f35] rounded-xl p-4 space-y-4">
        <div className="flex items-center gap-2 text-[#D4AF37] font-medium">
          <Settings size={16} /><span>Snooze Preferences</span>
        </div>
        <div className="flex items-center justify-between p-3 bg-[#252b45] rounded-lg">
          <div className="flex items-center gap-2">
            <Brain size={16} className="text-purple-400" />
            <span className="text-sm text-white">Use Smart Suggestions</span>
          </div>
          <button onClick={() => setPreferences(p => ({ ...p, use_smart_suggestions: !p.use_smart_suggestions }))}
            className={`w-12 h-6 rounded-full transition-colors ${preferences.use_smart_suggestions ? 'bg-purple-500' : 'bg-gray-600'}`}>
            <div className={`w-5 h-5 bg-white rounded-full transition-transform ${preferences.use_smart_suggestions ? 'translate-x-6' : 'translate-x-0.5'}`} />
          </button>
        </div>
        <div>
          <label className="text-sm text-gray-400 block mb-2">Default Duration</label>
          <div className="flex gap-2">
            {SNOOZE_OPTIONS.map(opt => (
              <button key={opt} onClick={() => setPreferences(p => ({ ...p, default_snooze_minutes: opt }))}
                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${preferences.default_snooze_minutes === opt ? 'bg-amber-500 text-black' : 'bg-[#252b45] text-gray-300 hover:bg-[#2a3050]'}`}>
                {formatSnoozeTime(opt)}
              </button>
            ))}
          </div>
        </div>
        <button onClick={handleSave} className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-medium">Save Preferences</button>
        <button onClick={handleAnalyze} disabled={analyzing} className="w-full py-2 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 rounded-lg text-sm flex items-center justify-center gap-2">
          <TrendingUp size={14} />{analyzing ? 'Analyzing...' : 'Analyze My Patterns'}
        </button>
      </div>

      {/* History */}
      <div className="bg-[#1a1f35] rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-blue-400 font-medium"><History size={16} /><span>History</span></div>
          <button onClick={() => setShowHistory(!showHistory)} className="text-xs text-gray-400 hover:text-white">{showHistory ? 'Hide' : 'Show'}</button>
        </div>
        {showHistory && (
          <div className="space-y-2">
            {history.length === 0 ? <p className="text-sm text-gray-500 text-center py-4">No history yet</p> : (
              <>
                {history.slice(0, 6).map(item => (
                  <div key={item.id} className="flex items-center justify-between p-2 bg-[#252b45] rounded-lg">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate text-white">{item.notification_title || 'Reminder'}</p>
                      <div className="flex items-center gap-2 text-xs text-gray-400">
                        <Clock size={12} /><span>{formatSnoozeTime(item.snooze_duration_minutes)} x{item.snooze_count}</span>
                        <span className={`px-1.5 py-0.5 rounded ${item.status === 'snoozed' ? 'bg-amber-500/20 text-amber-400' : item.status === 'delivered' ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}`}>{item.status}</span>
                      </div>
                    </div>
                    {item.status === 'snoozed' && <button onClick={() => handleCancelSnooze(item.id)} className="p-1.5 hover:bg-red-500/20 rounded"><Trash2 size={14} className="text-red-400" /></button>}
                  </div>
                ))}
                {history.some(h => h.status !== 'snoozed') && <button onClick={handleClearHistory} className="w-full py-2 text-sm text-gray-400 hover:text-white border border-gray-700 rounded-lg">Clear History</button>}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SnoozeSettings;
