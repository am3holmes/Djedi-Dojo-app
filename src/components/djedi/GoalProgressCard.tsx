import React, { useState, useEffect } from 'react';
import { Target, Flame, Trophy, Calendar, CalendarDays, Sparkles, ChevronRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchUserGoals, fetchCurrentProgress, UserGoal, GoalProgress } from '@/services/goalsService';
import { fetchRecentAchievements, getMotivationalMessage, GoalAchievement } from '@/services/goalsService2';

interface GoalProgressCardProps {
  onOpenSettings?: () => void;
  compact?: boolean;
}

const GoalProgressCard: React.FC<GoalProgressCardProps> = ({ onOpenSettings, compact }) => {
  const { user } = useAuth();
  const [goals, setGoals] = useState<UserGoal[]>([]);
  const [progress, setProgress] = useState<GoalProgress[]>([]);
  const [achievements, setAchievements] = useState<GoalAchievement[]>([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    const [goalsData, progressData, achievementsData] = await Promise.all([
      fetchUserGoals(user.id),
      fetchCurrentProgress(user.id),
      fetchRecentAchievements(user.id, 3)
    ]);
    setGoals(goalsData);
    setProgress(progressData);
    setAchievements(achievementsData);
    setMessage(getMotivationalMessage('encouragement'));
  };

  const getProgressForGoal = (goalId: string) => progress.find(p => p.goal_id === goalId);

  const calculateStreak = () => {
    const achieved = progress.filter(p => p.goal_achieved);
    return achieved.length;
  };

  if (goals.length === 0) {
    return (
      <button onClick={onOpenSettings} className="w-full bg-[#0f1424] border border-dashed border-[#D4AF37]/30 rounded-xl p-4 text-left hover:bg-[#1a1f35] transition-colors">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#D4AF37]/20 flex items-center justify-center">
            <Target className="text-[#D4AF37]" size={20} />
          </div>
          <div className="flex-1">
            <p className="text-white font-medium text-sm">Set Your First Goal</p>
            <p className="text-gray-500 text-xs">Track weekly or monthly ritual targets</p>
          </div>
          <ChevronRight className="text-gray-500" size={18} />
        </div>
      </button>
    );
  }

  if (compact) {
    const weeklyGoal = goals.find(g => g.goal_type === 'weekly');
    const weeklyProgress = weeklyGoal ? getProgressForGoal(weeklyGoal.id) : null;
    const pct = weeklyProgress ? Math.round((weeklyProgress.completed_count / weeklyProgress.target_count) * 100) : 0;
    
    return (
      <div className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Target className="text-[#D4AF37]" size={16} />
            <span className="text-white text-sm">Weekly Goal</span>
          </div>
          <span className="text-[#D4AF37] text-sm font-medium">{weeklyProgress?.completed_count || 0}/{weeklyProgress?.target_count || 0}</span>
        </div>
        <div className="h-2 bg-[#1a1f3d] rounded-full overflow-hidden">
          <div className={`h-full transition-all ${pct >= 100 ? 'bg-green-500' : 'bg-gradient-to-r from-[#D4AF37] to-amber-500'}`} style={{ width: `${Math.min(pct, 100)}%` }} />
        </div>
      </div>
    );
  }

  const streak = calculateStreak();

  return (
    <div className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Target className="text-[#D4AF37]" size={18} />
          <h3 className="text-white font-medium">Goal Progress</h3>
        </div>
        {streak > 0 && (
          <div className="flex items-center gap-1 bg-orange-500/20 px-2 py-1 rounded-full">
            <Flame className="text-orange-400" size={14} />
            <span className="text-orange-400 text-xs font-medium">{streak} streak</span>
          </div>
        )}
      </div>

      <div className="space-y-3">
        {goals.map(goal => {
          const prog = getProgressForGoal(goal.id);
          const pct = prog ? Math.round((prog.completed_count / prog.target_count) * 100) : 0;
          const isWeekly = goal.goal_type === 'weekly';
          const achieved = prog?.goal_achieved;

          return (
            <div key={goal.id} className={`p-3 rounded-lg ${achieved ? 'bg-green-500/10 border border-green-500/30' : 'bg-[#1a1f35]'}`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  {isWeekly ? <Calendar className="text-blue-400" size={16} /> : <CalendarDays className="text-purple-400" size={16} />}
                  <span className="text-white text-sm">{isWeekly ? 'Weekly' : 'Monthly'}</span>
                  {achieved && <Trophy className="text-yellow-400" size={14} />}
                </div>
                <span className={`text-sm font-medium ${achieved ? 'text-green-400' : isWeekly ? 'text-blue-400' : 'text-purple-400'}`}>
                  {prog?.completed_count || 0}/{prog?.target_count || goal.target_count}
                </span>
              </div>
              <div className="h-2 bg-[#0f1424] rounded-full overflow-hidden">
                <div className={`h-full transition-all ${achieved ? 'bg-green-500' : isWeekly ? 'bg-blue-500' : 'bg-purple-500'}`} style={{ width: `${Math.min(pct, 100)}%` }} />
              </div>
              <p className="text-gray-500 text-xs mt-1">{pct}% complete</p>
            </div>
          );
        })}
      </div>

      {message && (
        <div className="mt-4 p-3 bg-[#D4AF37]/10 rounded-lg border border-[#D4AF37]/20">
          <div className="flex items-start gap-2">
            <Sparkles className="text-[#D4AF37] flex-shrink-0 mt-0.5" size={14} />
            <p className="text-[#D4AF37] text-xs">{message}</p>
          </div>
        </div>
      )}

      {achievements.length > 0 && (
        <div className="mt-4 pt-3 border-t border-[#D4AF37]/10">
          <p className="text-gray-500 text-xs mb-2">Recent Achievements</p>
          <div className="space-y-2">
            {achievements.slice(0, 2).map(a => (
              <div key={a.id} className="flex items-center gap-2 text-xs">
                <Trophy className="text-yellow-400" size={12} />
                <span className="text-gray-300 flex-1">{a.message}</span>
                {a.bonus_points > 0 && <span className="text-[#D4AF37]">+{a.bonus_points}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      <button onClick={onOpenSettings} className="w-full mt-4 text-[#D4AF37] text-sm hover:underline">
        Edit Goals
      </button>
    </div>
  );
};

export default GoalProgressCard;
