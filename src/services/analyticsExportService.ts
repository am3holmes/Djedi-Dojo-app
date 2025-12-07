import { fetchDailyActiveUsers, fetchRitualPopularity, OverviewStats } from './analyticsService';
import { fetchStreakStats, fetchProgramCompletionRates, fetchOverviewStats } from './analyticsService2';

export type MetricType = 'overview' | 'dailyUsers' | 'rituals' | 'streaks' | 'programs';

export interface ExportOptions {
  metrics: MetricType[];
  startDate: Date;
  endDate: Date;
  format: 'csv' | 'pdf';
}

export interface ExportData {
  overview?: OverviewStats;
  dailyUsers?: { date: string; count: number }[];
  rituals?: { name: string; count: number; minutes: number }[];
  streaks?: { avgStreak: number; maxStreak: number; distribution: { range: string; count: number }[] };
  programs?: { title: string; enrolled: number; completed: number; rate: number }[];
}

export async function fetchExportData(options: ExportOptions): Promise<ExportData> {
  const data: ExportData = {};
  const days = Math.ceil((options.endDate.getTime() - options.startDate.getTime()) / (1000 * 60 * 60 * 24));

  const promises: Promise<void>[] = [];

  if (options.metrics.includes('overview')) {
    promises.push(fetchOverviewStats().then(d => { data.overview = d; }));
  }
  if (options.metrics.includes('dailyUsers')) {
    promises.push(fetchDailyActiveUsers(days).then(d => { data.dailyUsers = d; }));
  }
  if (options.metrics.includes('rituals')) {
    promises.push(fetchRitualPopularity().then(d => {
      data.rituals = d.map(r => ({ name: r.ritual_name, count: r.count, minutes: r.total_minutes }));
    }));
  }
  if (options.metrics.includes('streaks')) {
    promises.push(fetchStreakStats().then(d => {
      data.streaks = { avgStreak: d.avgStreak, maxStreak: d.maxStreak, distribution: d.streakDistribution };
    }));
  }
  if (options.metrics.includes('programs')) {
    promises.push(fetchProgramCompletionRates().then(d => {
      data.programs = d.map(p => ({ title: p.title, enrolled: p.enrolled, completed: p.completed, rate: p.completionRate }));
    }));
  }

  await Promise.all(promises);
  return data;
}

export function generateCSV(data: ExportData, dateRange: string): string {
  let csv = `Analytics Report\nDate Range: ${dateRange}\nGenerated: ${new Date().toLocaleString()}\n\n`;

  if (data.overview) {
    csv += 'OVERVIEW STATISTICS\n';
    csv += `Total Users,${data.overview.totalUsers}\nTotal Rituals,${data.overview.totalRituals}\n`;
    csv += `Total Minutes,${data.overview.totalMinutes}\nAvg Session (min),${data.overview.avgSessionMinutes}\n`;
    csv += `Active Today,${data.overview.activeToday}\nActive This Week,${data.overview.activeThisWeek}\n\n`;
  }

  if (data.dailyUsers?.length) {
    csv += 'DAILY ACTIVE USERS\nDate,Count\n';
    data.dailyUsers.forEach(d => { csv += `${d.date},${d.count}\n`; });
    csv += '\n';
  }

  if (data.rituals?.length) {
    csv += 'RITUAL POPULARITY\nRitual,Completions,Total Minutes\n';
    data.rituals.forEach(r => { csv += `"${r.name}",${r.count},${r.minutes}\n`; });
    csv += '\n';
  }

  if (data.streaks) {
    csv += `STREAK STATISTICS\nAverage Streak,${data.streaks.avgStreak}\nMax Streak,${data.streaks.maxStreak}\n\n`;
    csv += 'Streak Distribution\nRange,Users\n';
    data.streaks.distribution.forEach(d => { csv += `${d.range},${d.count}\n`; });
    csv += '\n';
  }

  if (data.programs?.length) {
    csv += 'PROGRAM COMPLETION RATES\nProgram,Enrolled,Completed,Rate (%)\n';
    data.programs.forEach(p => { csv += `"${p.title}",${p.enrolled},${p.completed},${p.rate}\n`; });
  }

  return csv;
}

export function downloadCSV(csv: string, filename: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
