import { MetricType } from '@/services/analyticsExportService';

export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  icon?: string;
  metrics: MetricType[];
  frequency: 'daily' | 'weekly' | 'monthly';
  format: 'csv' | 'pdf';
  color: string;
  suggestedName: string;
  isCustom?: boolean;
}

export const reportTemplates: ReportTemplate[] = [
  {
    id: 'weekly-summary',
    name: 'Weekly Summary',
    description: 'Essential metrics overview delivered every week. Perfect for staying informed without information overload.',
    icon: 'calendar-week',
    metrics: ['overview', 'dailyUsers', 'rituals'],
    frequency: 'weekly',
    format: 'pdf',
    color: 'blue',
    suggestedName: 'Weekly Performance Summary',
  },
  {
    id: 'monthly-deep-dive',
    name: 'Monthly Deep Dive',
    description: 'Comprehensive analysis of all metrics with detailed insights. Ideal for monthly reviews and planning.',
    icon: 'chart-bar',
    metrics: ['overview', 'dailyUsers', 'rituals', 'streaks', 'programs'],
    frequency: 'monthly',
    format: 'pdf',
    color: 'purple',
    suggestedName: 'Monthly Analytics Deep Dive',
  },
  {
    id: 'user-engagement',
    name: 'User Engagement',
    description: 'Focus on user activity, streaks, and program participation. Great for tracking community health.',
    icon: 'users',
    metrics: ['dailyUsers', 'streaks', 'programs'],
    frequency: 'weekly',
    format: 'pdf',
    color: 'emerald',
    suggestedName: 'User Engagement Report',
  },
  {
    id: 'daily-snapshot',
    name: 'Daily Snapshot',
    description: 'Quick daily overview of key metrics. Best for teams needing real-time awareness.',
    icon: 'zap',
    metrics: ['overview', 'dailyUsers'],
    frequency: 'daily',
    format: 'csv',
    color: 'amber',
    suggestedName: 'Daily Metrics Snapshot',
  },
  {
    id: 'program-performance',
    name: 'Program Performance',
    description: 'Track program completion rates and ritual engagement. Perfect for content strategy planning.',
    icon: 'target',
    metrics: ['programs', 'rituals'],
    frequency: 'monthly',
    format: 'pdf',
    color: 'rose',
    suggestedName: 'Program Performance Report',
  },
  {
    id: 'streak-tracker',
    name: 'Streak Tracker',
    description: 'Monitor user consistency and streak achievements. Helps identify engagement patterns.',
    icon: 'flame',
    metrics: ['streaks', 'dailyUsers'],
    frequency: 'weekly',
    format: 'csv',
    color: 'orange',
    suggestedName: 'Weekly Streak Analysis',
  },
];

export const getTemplateById = (id: string): ReportTemplate | undefined => {
  return reportTemplates.find(t => t.id === id);
};
