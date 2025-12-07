import React, { useState, useEffect } from 'react';
import { Target, Calendar, CalendarDays, Check, Loader2, Trash2, Bell, BellOff } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchUserGoals, createGoal, deleteGoal, UserGoal } from '@/services/goalsService';
import { getGoalReminderSettings, saveGoalReminderSettings, GoalReminderSettings } from '@/services/goalReminderService';

interface GoalSettingsProps {
  onGoalUpdated?: () => void;
}

const GoalSettings: React.FC<GoalSettingsProps> = ({ onGoalUpdated }) => {
  const { user } = useAuth();
  const [goals, setGoals] = useState<UserGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [weeklyTarget, setWeeklyTarget] = useState(5);
  const [monthlyTarget, setMonthlyTarget] = useState(20);
  const [reminderSettings, setReminderSettings] = useState<GoalReminderSettings | null>(null);
  const [weeklyReminders, setWeeklyReminders] = useState(true);
  const [monthlyReminders, setMonthlyReminders] = useState(true);

  useEffect(() => {
    if (user) loadGoals();
  }, [user]);

  const loadGoals = async () => {
    if (!user) return;
    setLoading(true);
    const [data, settings] = await Promise.all([
      fetchUserGoals(user.id),
      getGoalReminderSettings(user.id)
    ]);
    setGoals(data);
    if (settings) {
      setReminderSettings(settings);
      setWeeklyReminders(settings.weekly_reminders_enabled);
      setMonthlyReminders(settings.monthly_reminders_enabled);
    }
    const weekly = data.find(g => g.goal_type === 'weekly');
    const monthly = data.find(g => g.goal_type === 'monthly');
    if (weekly) setWeeklyTarget(weekly.target_count);
    if (monthly) setMonthlyTarget(monthly.target_count);
    setLoading(false);
  };

  const handleSaveGoal = async (type: 'weekly' | 'monthly') => {
    if (!user) return;
    setSaving(type);
    const target = type === 'weekly' ? weeklyTarget : monthlyTarget;
    await createGoal(user.id, type, target);
    await loadGoals();
    onGoalUpdated?.();
    setSaving(null);
  };

  const handleDeleteGoal = async (goalId: string) => {
    await deleteGoal(goalId);
    await loadGoals();
    onGoalUpdated?.();
  };

  const handleToggleReminders = async (type: 'weekly' | 'monthly', enabled: boolean) => {
    if (!user) return;
    if (type === 'weekly') setWeeklyReminders(enabled);
    else setMonthlyReminders(enabled);
    await saveGoalReminderSettings(user.id, {
      weekly_reminders_enabled: type === 'weekly' ? enabled : weeklyReminders,
      monthly_reminders_enabled: type === 'monthly' ? enabled : monthlyReminders
    });
  };

  const weeklyGoal = goals.find(g => g.goal_type === 'weekly');
  const monthlyGoal = goals.find(g => g.goal_type === 'monthly');

  if (loading) {
    return <div className="flex items-center justify-center py-8"><Loader2 className="w-6 h-6 text-[#D4AF37] animate-spin" /></div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Target className="text-[#D4AF37]" size={20} />
        <h3 className="text-white font-medium">Set Your Goals</h3>
      </div>

      {/* Weekly Goal */}
      <div className="bg-[#1a1f35] rounded-xl p-4 border border-[#D4AF37]/20">
        <div className="flex items-center gap-2 mb-3">
          <Calendar className="text-blue-400" size={18} />
          <span className="text-white text-sm font-medium">Weekly Goal</span>
          {weeklyGoal && <Check className="text-green-400 ml-auto" size={16} />}
        </div>
        <div className="flex items-center gap-3">
          <input type="range" min="1" max="14" value={weeklyTarget} onChange={(e) => setWeeklyTarget(Number(e.target.value))}
            className="flex-1 h-2 bg-[#0f1424] rounded-full appearance-none cursor-pointer" />
          <span className="text-[#D4AF37] font-medium w-8 text-center">{weeklyTarget}</span>
        </div>
        <p className="text-gray-500 text-xs mt-2">Complete {weeklyTarget} rituals per week</p>
        {weeklyGoal && (
          <button onClick={() => handleToggleReminders('weekly', !weeklyReminders)}
            className={`mt-2 flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg ${weeklyReminders ? 'bg-blue-500/20 text-blue-400' : 'bg-gray-700 text-gray-400'}`}>
            {weeklyReminders ? <Bell size={12} /> : <BellOff size={12} />}
            Mid-week reminder {weeklyReminders ? 'on' : 'off'}
          </button>
        )}
        <div className="flex gap-2 mt-3">
          <button onClick={() => handleSaveGoal('weekly')} disabled={saving === 'weekly'}
            className="flex-1 bg-[#D4AF37] text-black py-2 rounded-lg text-sm font-medium hover:bg-[#c9a432] disabled:opacity-50 flex items-center justify-center gap-2">
            {saving === 'weekly' ? <Loader2 className="animate-spin" size={14} /> : <Check size={14} />}
            {weeklyGoal ? 'Update' : 'Set Goal'}
          </button>
          {weeklyGoal && (
            <button onClick={() => handleDeleteGoal(weeklyGoal.id)} className="p-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30">
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Monthly Goal */}
      <div className="bg-[#1a1f35] rounded-xl p-4 border border-purple-500/20">
        <div className="flex items-center gap-2 mb-3">
          <CalendarDays className="text-purple-400" size={18} />
          <span className="text-white text-sm font-medium">Monthly Goal</span>
          {monthlyGoal && <Check className="text-green-400 ml-auto" size={16} />}
        </div>
        <div className="flex items-center gap-3">
          <input type="range" min="5" max="60" step="5" value={monthlyTarget} onChange={(e) => setMonthlyTarget(Number(e.target.value))}
            className="flex-1 h-2 bg-[#0f1424] rounded-full appearance-none cursor-pointer" />
          <span className="text-purple-400 font-medium w-8 text-center">{monthlyTarget}</span>
        </div>
        <p className="text-gray-500 text-xs mt-2">Complete {monthlyTarget} rituals per month</p>
        {monthlyGoal && (
          <button onClick={() => handleToggleReminders('monthly', !monthlyReminders)}
            className={`mt-2 flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg ${monthlyReminders ? 'bg-purple-500/20 text-purple-400' : 'bg-gray-700 text-gray-400'}`}>
            {monthlyReminders ? <Bell size={12} /> : <BellOff size={12} />}
            Mid-month reminder {monthlyReminders ? 'on' : 'off'}
          </button>
        )}
        <div className="flex gap-2 mt-3">
          <button onClick={() => handleSaveGoal('monthly')} disabled={saving === 'monthly'}
            className="flex-1 bg-purple-500 text-white py-2 rounded-lg text-sm font-medium hover:bg-purple-600 disabled:opacity-50 flex items-center justify-center gap-2">
            {saving === 'monthly' ? <Loader2 className="animate-spin" size={14} /> : <Check size={14} />}
            {monthlyGoal ? 'Update' : 'Set Goal'}
          </button>
          {monthlyGoal && (
            <button onClick={() => handleDeleteGoal(monthlyGoal.id)} className="p-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30">
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      <p className="text-gray-500 text-xs text-center">
        Reminders sent mid-week (Wed) and mid-month (15th) if you're behind
      </p>
    </div>
  );
};

export default GoalSettings;
