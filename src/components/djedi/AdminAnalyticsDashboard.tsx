import React, { useState, useEffect } from 'react';
import { X, Users, Clock, Trophy, Flame, TrendingUp, Activity, BarChart3, PieChart, RefreshCw, Download, Mail, Loader2, AlertCircle } from 'lucide-react';
import { fetchDailyActiveUsers, fetchRitualPopularity, DailyActiveUsers, RitualPopularity } from '@/services/analyticsService';
import { fetchStreakStats, fetchProgramCompletionRates, fetchOverviewStats, StreakStats, ProgramStats } from '@/services/analyticsService2';
import { OverviewStats } from '@/services/analyticsService';
import LineChart from './charts/LineChart';
import BarChart from './charts/BarChart';
import AnalyticsExportModal from './AnalyticsExportModal';
import ScheduledReportsManager from './ScheduledReportsManager';
import ReportExecutionHistory from './ReportExecutionHistory';
import { sendTestReport } from '@/services/testReportService';
import { useToast } from '@/hooks/use-toast';


interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const AdminAnalyticsDashboard: React.FC<Props> = ({ isOpen, onClose }) => {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<OverviewStats | null>(null);
  const [dailyUsers, setDailyUsers] = useState<DailyActiveUsers[]>([]);
  const [ritualStats, setRitualStats] = useState<RitualPopularity[]>([]);
  const [streakStats, setStreakStats] = useState<StreakStats | null>(null);
  const [programStats, setProgramStats] = useState<ProgramStats[]>([]);
  const [timeRange, setTimeRange] = useState<7 | 14 | 30>(14);
  const [showExport, setShowExport] = useState(false);
  const [sendingTestReport, setSendingTestReport] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const { toast } = useToast();

  const loadData = async () => {
    setLoading(true);
    const [ov, du, rs, ss, ps] = await Promise.all([
      fetchOverviewStats(),
      fetchDailyActiveUsers(timeRange),
      fetchRitualPopularity(),
      fetchStreakStats(),
      fetchProgramCompletionRates(),
    ]);
    setOverview(ov);
    setDailyUsers(du);
    setRitualStats(rs);
    setStreakStats(ss);
    setProgramStats(ps);
    setLoading(false);
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setTestEmail(value);
    if (emailError && value) {
      setEmailError(validateEmail(value) ? '' : 'Please enter a valid email address');
    }
  };

  const handleSendTestReport = async () => {
    // Validate email before sending
    if (!testEmail.trim()) {
      setEmailError('Email address is required');
      toast({
        title: 'Email Required',
        description: 'Please enter an email address to send the test report.',
        variant: 'destructive',
      });
      return;
    }

    if (!validateEmail(testEmail)) {
      setEmailError('Please enter a valid email address');
      toast({
        title: 'Invalid Email',
        description: 'Please enter a valid email address.',
        variant: 'destructive',
      });
      return;
    }

    setEmailError('');
    setSendingTestReport(true);
    try {
      const result = await sendTestReport({
        name: 'Test Analytics Report',
        format: 'csv',
        metrics: ['dailyActiveUsers', 'ritualCompletions', 'streakStats', 'programProgress'],
        testEmail: testEmail.trim()
      });

      if (result.success) {
        toast({
          title: 'Test Report Sent',
          description: `A test report with CSV attachment has been sent to ${testEmail}.`,
        });
      } else {
        toast({
          title: 'Failed to Send Report',
          description: result.error || 'An error occurred while sending the test report.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to send test report.',
        variant: 'destructive',
      });
    } finally {
      setSendingTestReport(false);
    }
  };


  useEffect(() => { if (isOpen) loadData(); }, [isOpen, timeRange]);

  if (!isOpen) return null;

  const statCards = overview ? [
    { icon: Users, label: 'Total Users', value: overview.totalUsers, color: 'text-blue-400', bg: 'from-blue-500/20' },
    { icon: Trophy, label: 'Total Rituals', value: overview.totalRituals, color: 'text-amber-400', bg: 'from-amber-500/20' },
    { icon: Clock, label: 'Total Minutes', value: overview.totalMinutes.toLocaleString(), color: 'text-emerald-400', bg: 'from-emerald-500/20' },
    { icon: Activity, label: 'Avg Session', value: `${overview.avgSessionMinutes}m`, color: 'text-purple-400', bg: 'from-purple-500/20' },
    { icon: TrendingUp, label: 'Active Today', value: overview.activeToday, color: 'text-rose-400', bg: 'from-rose-500/20' },
    { icon: Flame, label: 'Active Week', value: overview.activeThisWeek, color: 'text-orange-400', bg: 'from-orange-500/20' },
  ] : [];

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-start justify-center overflow-y-auto py-4">
      <div className="bg-[#0a0e1a] border border-[#D4AF37]/30 rounded-2xl w-full max-w-4xl mx-4 my-4">
        <div className="flex flex-col gap-3 p-4 border-b border-[#D4AF37]/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BarChart3 className="text-[#D4AF37]" size={24} />
              <h2 className="text-xl font-light text-white">Analytics Dashboard</h2>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setShowExport(true)} className="flex items-center gap-2 px-3 py-1.5 bg-[#1a1f35] hover:bg-[#D4AF37]/20 text-[#D4AF37] rounded-lg text-sm transition-colors">
                <Download size={16} /> Export
              </button>
              <button onClick={loadData} className="p-2 text-gray-400 hover:text-[#D4AF37]"><RefreshCw size={18} className={loading ? 'animate-spin' : ''} /></button>
              <button onClick={onClose} className="p-2 text-gray-400 hover:text-white"><X size={20} /></button>
            </div>
          </div>
          
          {/* Test Report Email Section */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 bg-[#0f1424] rounded-lg p-3">
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Mail size={16} className="text-emerald-400" />
              <span>Test Report:</span>
            </div>
            <div className="flex flex-1 flex-col sm:flex-row items-start sm:items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 w-full sm:w-auto sm:min-w-[250px]">
                <input
                  type="email"
                  value={testEmail}
                  onChange={handleEmailChange}
                  placeholder="Enter email address"
                  className={`w-full px-3 py-1.5 bg-[#1a1f35] border rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 transition-colors ${
                    emailError 
                      ? 'border-red-500 focus:ring-red-500' 
                      : 'border-[#D4AF37]/30 focus:ring-[#D4AF37] focus:border-[#D4AF37]'
                  }`}
                />
                {emailError && (
                  <div className="absolute left-0 top-full mt-1 flex items-center gap-1 text-xs text-red-400">
                    <AlertCircle size={12} />
                    <span>{emailError}</span>
                  </div>
                )}
              </div>
              <button 
                onClick={handleSendTestReport} 
                disabled={sendingTestReport}
                className="flex items-center gap-2 px-4 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 rounded-lg text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {sendingTestReport ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />}
                {sendingTestReport ? 'Sending...' : 'Send Test'}
              </button>
            </div>
          </div>
        </div>

        <div className="p-4 space-y-6 max-h-[80vh] overflow-y-auto">

          {loading ? (
            <div className="flex items-center justify-center py-20"><div className="animate-spin w-8 h-8 border-2 border-[#D4AF37] border-t-transparent rounded-full" /></div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                {statCards.map((s, i) => (
                  <div key={i} className={`bg-gradient-to-br ${s.bg} to-transparent border border-[#D4AF37]/20 rounded-xl p-3`}>
                    <s.icon className={`${s.color} mb-2`} size={20} />
                    <div className="text-xl font-light text-white">{s.value}</div>
                    <div className="text-xs text-gray-500">{s.label}</div>
                  </div>
                ))}
              </div>

              <div className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[#D4AF37] font-medium flex items-center gap-2"><TrendingUp size={18} /> Daily Active Users</h3>
                  <div className="flex gap-1">
                    {[7, 14, 30].map(d => (
                      <button key={d} onClick={() => setTimeRange(d as 7|14|30)} className={`px-3 py-1 text-xs rounded-lg ${timeRange === d ? 'bg-[#D4AF37] text-black' : 'bg-[#1a1f35] text-gray-400'}`}>{d}d</button>
                    ))}
                  </div>
                </div>
                <LineChart data={dailyUsers.map(d => ({ label: d.date.slice(5), value: d.count }))} height={180} />
              </div>


              {/* Scheduled Reports Management Section */}
              <ScheduledReportsManager />

              {/* Report Execution History Section */}
              <ReportExecutionHistory />

              <AnalyticsCharts ritualStats={ritualStats} streakStats={streakStats} programStats={programStats} />

            </>

          )}
        </div>
      </div>
      <AnalyticsExportModal isOpen={showExport} onClose={() => setShowExport(false)} />
    </div>
  );
};

const AnalyticsCharts: React.FC<{ ritualStats: RitualPopularity[]; streakStats: StreakStats | null; programStats: ProgramStats[] }> = ({ ritualStats, streakStats, programStats }) => (
  <>
    <div className="grid md:grid-cols-2 gap-4">
      <div className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl p-4">
        <h3 className="text-[#D4AF37] font-medium mb-4 flex items-center gap-2"><Trophy size={18} /> Most Popular Rituals</h3>
        <BarChart data={ritualStats.slice(0, 6).map(r => ({ label: r.ritual_name, value: r.count }))} horizontal />
      </div>
      <div className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl p-4">
        <h3 className="text-[#D4AF37] font-medium mb-4 flex items-center gap-2"><Flame size={18} /> Streak Distribution</h3>
        {streakStats && (
          <>
            <div className="grid grid-cols-3 gap-2 mb-4">
              <div className="text-center"><div className="text-lg text-white">{streakStats.avgStreak}</div><div className="text-xs text-gray-500">Avg Streak</div></div>
              <div className="text-center"><div className="text-lg text-white">{streakStats.maxStreak}</div><div className="text-xs text-gray-500">Max Streak</div></div>
              <div className="text-center"><div className="text-lg text-white">{streakStats.usersWithStreak}</div><div className="text-xs text-gray-500">Active</div></div>
            </div>
            <BarChart data={streakStats.streakDistribution.map(d => ({ label: d.range, value: d.count, color: 'linear-gradient(180deg, #f97316, #ea580c)' }))} height={120} />
          </>
        )}
      </div>
    </div>
    <div className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl p-4">
      <h3 className="text-[#D4AF37] font-medium mb-4 flex items-center gap-2"><PieChart size={18} /> Program Completion Rates</h3>
      {programStats.length > 0 ? (
        <div className="space-y-3">
          {programStats.slice(0, 5).map(p => (
            <div key={p.programId} className="space-y-1">
              <div className="flex justify-between text-sm"><span className="text-gray-300 truncate">{p.title}</span><span className="text-[#D4AF37]">{p.completionRate}%</span></div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 bg-[#1a1f35] rounded-full overflow-hidden"><div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full" style={{ width: `${p.completionRate}%` }} /></div>
                <span className="text-xs text-gray-500 w-20">{p.completed}/{p.enrolled}</span>
              </div>
            </div>
          ))}
        </div>
      ) : <p className="text-gray-500 text-sm text-center py-4">No program data available</p>}
    </div>
  </>
);

export default AdminAnalyticsDashboard;
