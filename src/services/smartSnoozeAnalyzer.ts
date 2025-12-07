import { supabase } from '@/lib/supabase';
import { SnoozePattern, LearnedPreferences, SmartSuggestion } from './smartSnoozeService';

// Analyze user's snooze patterns and update learned preferences
export async function analyzeSnoozePatterns(userId: string): Promise<LearnedPreferences | null> {
  const { data: patterns } = await supabase
    .from('snooze_pattern_analytics')
    .select('*')
    .eq('user_id', userId)
    .neq('final_action', 'pending')
    .order('created_at', { ascending: false })
    .limit(100);
  
  if (!patterns || patterns.length < 3) return null;
  
  // Calculate statistics
  const allDurations = patterns.flatMap(p => p.snooze_durations || []);
  const totalSnoozes = patterns.reduce((sum, p) => sum + p.total_snooze_count, 0);
  const avgTotalMinutes = patterns.reduce((sum, p) => sum + p.total_snooze_minutes, 0) / patterns.length;
  const avgSnoozesPerNotif = totalSnoozes / patterns.length;
  
  // Find most common duration
  const durationCounts: Record<number, number> = {};
  allDurations.forEach(d => { durationCounts[d] = (durationCounts[d] || 0) + 1; });
  const mostCommon = Object.entries(durationCounts).sort((a, b) => b[1] - a[1])[0];
  
  // Calculate double snooze rate (users who snooze 2+ times)
  const doubleSnoozeCount = patterns.filter(p => p.total_snooze_count >= 2).length;
  const doubleSnoozeRate = doubleSnoozeCount / patterns.length;
  
  // Time of day preferences
  const timePrefs: Record<string, number[]> = {};
  patterns.forEach(p => {
    const hour = p.hour_of_day;
    const period = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
    if (!timePrefs[period]) timePrefs[period] = [];
    timePrefs[period].push(p.total_snooze_minutes);
  });
  const timeOfDayPrefs: Record<string, number> = {};
  Object.entries(timePrefs).forEach(([period, mins]) => {
    timeOfDayPrefs[period] = Math.round(mins.reduce((a, b) => a + b, 0) / mins.length);
  });
  
  // Calculate recommended default
  let recommended = 10;
  if (doubleSnoozeRate > 0.5 && mostCommon && parseInt(mostCommon[0]) === 5) {
    recommended = 10; // User often double-snoozes 5 min, suggest 10
  } else if (avgTotalMinutes > 15) {
    recommended = 15;
  } else if (avgTotalMinutes <= 7) {
    recommended = 5;
  } else {
    recommended = mostCommon ? parseInt(mostCommon[0]) : 10;
  }
  
  // Confidence based on sample size
  const confidence = Math.min(patterns.length / 20, 1);
  
  const learned: Partial<LearnedPreferences> = {
    user_id: userId,
    recommended_default_minutes: recommended,
    average_total_snooze_minutes: Math.round(avgTotalMinutes * 100) / 100,
    most_common_duration: mostCommon ? parseInt(mostCommon[0]) : 10,
    avg_snoozes_per_notification: Math.round(avgSnoozesPerNotif * 100) / 100,
    double_snooze_rate: Math.round(doubleSnoozeRate * 100) / 100,
    patterns_analyzed: patterns.length,
    confidence_score: Math.round(confidence * 100) / 100,
    time_of_day_preferences: timeOfDayPrefs,
    last_analyzed_at: new Date().toISOString()
  };
  
  const { data, error } = await supabase
    .from('learned_snooze_preferences')
    .upsert(learned, { onConflict: 'user_id' })
    .select()
    .single();
  
  if (error) console.error('Error saving learned preferences:', error);
  return data;
}

// Get smart suggestion for snooze duration
export async function getSmartSnoozeSuggestion(
  userId: string,
  context?: { ritualId?: string; timeOfDay?: string; currentSnoozeCount?: number }
): Promise<SmartSuggestion> {
  const { data: learned } = await supabase
    .from('learned_snooze_preferences')
    .select('*')
    .eq('user_id', userId)
    .single();
  
  const defaultSuggestion: SmartSuggestion = {
    recommendedMinutes: 10,
    reason: 'Default recommendation',
    confidence: 'low',
    alternatives: [5, 15]
  };
  
  if (!learned || learned.patterns_analyzed < 5) return defaultSuggestion;
  
  let recommended = learned.recommended_default_minutes;
  let reason = 'Based on your snooze history';
  
  // Adjust for time of day
  const hour = new Date().getHours();
  const period = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  const timePrefs = learned.time_of_day_preferences as Record<string, number>;
  if (timePrefs[period]) {
    const periodAvg = timePrefs[period];
    if (periodAvg > recommended + 3) {
      recommended = Math.min(15, recommended + 5);
      reason = `You typically need more time in the ${period}`;
    }
  }
  
  // Adjust if user is re-snoozing
  if (context?.currentSnoozeCount && context.currentSnoozeCount >= 1) {
    if (learned.double_snooze_rate > 0.5) {
      recommended = Math.min(15, recommended + 5);
      reason = 'Suggesting longer duration since you often snooze again';
    }
  }
  
  const confidence = learned.confidence_score >= 0.7 ? 'high' : 
                     learned.confidence_score >= 0.4 ? 'medium' : 'low';
  
  const alternatives = [5, 10, 15].filter(d => d !== recommended);
  
  return { recommendedMinutes: recommended, reason, confidence, alternatives };
}
