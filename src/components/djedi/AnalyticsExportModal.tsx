import React, { useState, useEffect } from 'react';
import { X, Download, Calendar, FileText, Check, FileSpreadsheet, File } from 'lucide-react';
import { MetricType, fetchExportData, generateCSV, downloadCSV } from '@/services/analyticsExportService';
import { generatePDF, downloadPDF } from '@/services/pdfExportService';
import { ScheduledReport, fetchScheduledReports } from '@/services/scheduledReportsService';
import ScheduleTab from './ScheduleTab';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const METRICS: { id: MetricType; label: string }[] = [
  { id: 'overview', label: 'Overview Statistics' },
  { id: 'dailyUsers', label: 'Daily Active Users' },
  { id: 'rituals', label: 'Ritual Popularity' },
  { id: 'streaks', label: 'Streak Statistics' },
  { id: 'programs', label: 'Program Completion' },
];

const AnalyticsExportModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const [tab, setTab] = useState<'export' | 'schedule'>('export');
  const [metrics, setMetrics] = useState<MetricType[]>(['overview', 'dailyUsers', 'rituals', 'streaks', 'programs']);
  const [dateRange, setDateRange] = useState(30);
  const [format, setFormat] = useState<'csv' | 'pdf'>('pdf');
  const [exporting, setExporting] = useState(false);
  const [schedules, setSchedules] = useState<ScheduledReport[]>([]);
  const [showNewSchedule, setShowNewSchedule] = useState(false);

  useEffect(() => {
    if (isOpen && tab === 'schedule') loadSchedules();
  }, [isOpen, tab]);

  const loadSchedules = async () => {
    const data = await fetchScheduledReports();
    setSchedules(data);
  };

  const toggleMetric = (id: MetricType) => {
    setMetrics(prev => prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]);
  };

  const handleExport = async () => {
    if (metrics.length === 0) return;
    setExporting(true);
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - dateRange);
    
    const data = await fetchExportData({ metrics, startDate, endDate, format });
    const rangeStr = `${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`;
    const filename = `analytics-report-${new Date().toISOString().split('T')[0]}`;
    
    if (format === 'csv') {
      const csv = generateCSV(data, rangeStr);
      downloadCSV(csv, `${filename}.csv`);
    } else {
      const doc = generatePDF(data, rangeStr);
      downloadPDF(doc, `${filename}.pdf`);
    }
    setExporting(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
      <div className="bg-[#0a0e1a] border border-[#D4AF37]/30 rounded-2xl w-full max-w-lg">
        <div className="flex items-center justify-between p-4 border-b border-[#D4AF37]/20">
          <div className="flex items-center gap-3">
            <FileText className="text-[#D4AF37]" size={22} />
            <h2 className="text-lg font-light text-white">Export Analytics</h2>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-white"><X size={20} /></button>
        </div>

        <div className="flex border-b border-[#D4AF37]/20">
          {(['export', 'schedule'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} className={`flex-1 py-3 text-sm font-medium ${tab === t ? 'text-[#D4AF37] border-b-2 border-[#D4AF37]' : 'text-gray-400'}`}>
              {t === 'export' ? 'Export Now' : 'Scheduled Reports'}
            </button>
          ))}
        </div>

        <div className="p-4 max-h-[60vh] overflow-y-auto">
          {tab === 'export' ? (
            <ExportTab metrics={metrics} toggleMetric={toggleMetric} dateRange={dateRange} setDateRange={setDateRange} format={format} setFormat={setFormat} exporting={exporting} handleExport={handleExport} />
          ) : (
            <ScheduleTab schedules={schedules} loadSchedules={loadSchedules} showNew={showNewSchedule} setShowNew={setShowNewSchedule} />
          )}
        </div>
      </div>
    </div>
  );
};

interface ExportTabProps {
  metrics: MetricType[];
  toggleMetric: (id: MetricType) => void;
  dateRange: number;
  setDateRange: (n: number) => void;
  format: 'csv' | 'pdf';
  setFormat: (f: 'csv' | 'pdf') => void;
  exporting: boolean;
  handleExport: () => void;
}

const ExportTab: React.FC<ExportTabProps> = ({ metrics, toggleMetric, dateRange, setDateRange, format, setFormat, exporting, handleExport }) => (
  <div className="space-y-5">
    <FormatSelector format={format} setFormat={setFormat} />
    <DateRangeSelector dateRange={dateRange} setDateRange={setDateRange} />
    <MetricsSelector metrics={metrics} toggleMetric={toggleMetric} />
    <button onClick={handleExport} disabled={exporting || metrics.length === 0} className="w-full py-3 bg-gradient-to-r from-[#D4AF37] to-[#B8962E] text-black font-medium rounded-xl flex items-center justify-center gap-2 disabled:opacity-50">
      {exporting ? <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : <Download size={18} />}
      {exporting ? 'Generating...' : `Download ${format.toUpperCase()}`}
    </button>
  </div>
);

const FormatSelector: React.FC<{ format: 'csv' | 'pdf'; setFormat: (f: 'csv' | 'pdf') => void }> = ({ format, setFormat }) => (
  <div>
    <label className="text-sm text-gray-400 mb-2 block">Export Format</label>
    <div className="flex gap-3">
      {[{ id: 'pdf', label: 'PDF Report', icon: File, desc: 'With charts & branding' }, { id: 'csv', label: 'CSV Data', icon: FileSpreadsheet, desc: 'Raw data for analysis' }].map(f => (
        <button key={f.id} onClick={() => setFormat(f.id as 'csv' | 'pdf')} className={`flex-1 p-3 rounded-lg border flex items-center gap-3 ${format === f.id ? 'border-[#D4AF37] bg-[#D4AF37]/10' : 'border-[#1a1f35] bg-[#0f1424] hover:border-[#D4AF37]/50'}`}>
          <f.icon size={20} className={format === f.id ? 'text-[#D4AF37]' : 'text-gray-500'} />
          <div className="text-left">
            <div className={`text-sm font-medium ${format === f.id ? 'text-white' : 'text-gray-400'}`}>{f.label}</div>
            <div className="text-xs text-gray-500">{f.desc}</div>
          </div>
        </button>
      ))}
    </div>
  </div>
);

const DateRangeSelector: React.FC<{ dateRange: number; setDateRange: (n: number) => void }> = ({ dateRange, setDateRange }) => (
  <div>
    <label className="text-sm text-gray-400 mb-2 block flex items-center gap-2"><Calendar size={14} /> Date Range</label>
    <div className="flex gap-2">
      {[7, 14, 30, 90].map(d => (
        <button key={d} onClick={() => setDateRange(d)} className={`flex-1 py-2 rounded-lg text-sm ${dateRange === d ? 'bg-[#D4AF37] text-black' : 'bg-[#1a1f35] text-gray-400 hover:text-white'}`}>{d} days</button>
      ))}
    </div>
  </div>
);

const MetricsSelector: React.FC<{ metrics: MetricType[]; toggleMetric: (id: MetricType) => void }> = ({ metrics, toggleMetric }) => (
  <div>
    <label className="text-sm text-gray-400 mb-2 block">Include Metrics</label>
    <div className="space-y-2">
      {METRICS.map(m => (
        <button key={m.id} onClick={() => toggleMetric(m.id)} className={`w-full flex items-center gap-3 p-3 rounded-lg border ${metrics.includes(m.id) ? 'border-[#D4AF37] bg-[#D4AF37]/10' : 'border-[#1a1f35] bg-[#0f1424]'}`}>
          <div className={`w-5 h-5 rounded border flex items-center justify-center ${metrics.includes(m.id) ? 'bg-[#D4AF37] border-[#D4AF37]' : 'border-gray-600'}`}>
            {metrics.includes(m.id) && <Check size={14} className="text-black" />}
          </div>
          <span className="text-gray-300 text-sm">{m.label}</span>
        </button>
      ))}
    </div>
  </div>
);

export default AnalyticsExportModal;
