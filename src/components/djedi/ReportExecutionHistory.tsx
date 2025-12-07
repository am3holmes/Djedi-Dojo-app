import React, { useState, useEffect } from 'react';
import { History, ChevronDown, ChevronUp, RefreshCw, Download } from 'lucide-react';
import { 
  fetchReportExecutionHistory, 
  ReportExecution, 
  ExecutionHistoryFilters,
  exportExecutionHistoryToCSV,
  downloadCSV
} from '@/services/reportExecutionHistoryService';
import ReportExecutionHistoryFilters from './ReportExecutionHistoryFilters';
import ReportExecutionHistoryList from './ReportExecutionHistoryList';
import ExportOptionsModal from './ExportOptionsModal';
import ScheduledHistoryManager from './ScheduledHistoryManager';
import { useToast } from '@/hooks/use-toast';

const ReportExecutionHistory: React.FC = () => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [executions, setExecutions] = useState<ReportExecution[]>([]);
  const [loading, setLoading] = useState(true);
  const [showExportModal, setShowExportModal] = useState(false);
  const [csvData, setCsvData] = useState({ content: '', filename: '' });
  const [filters, setFilters] = useState<ExecutionHistoryFilters>({});
  const { toast } = useToast();

  const loadHistory = async () => {
    setLoading(true);
    const data = await fetchReportExecutionHistory(filters);
    setExecutions(data);
    setLoading(false);
  };

  useEffect(() => { loadHistory(); }, [filters]);

  const handleClearFilters = () => setFilters({});

  const handleExportClick = () => {
    if (executions.length === 0) {
      toast({ title: 'No Data to Export', description: 'There are no execution records matching the current filters.', variant: 'destructive' });
      return;
    }
    const csvContent = exportExecutionHistoryToCSV(executions);
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `report-execution-history-${timestamp}.csv`;
    setCsvData({ content: csvContent, filename });
    setShowExportModal(true);
  };

  const handleDownload = () => {
    downloadCSV(csvData.content, csvData.filename);
    toast({ title: 'Export Successful', description: `Downloaded ${executions.length} record${executions.length !== 1 ? 's' : ''} to ${csvData.filename}` });
  };

  const handleEmailSuccess = (email: string) => {
    toast({ title: 'Email Sent Successfully', description: `Report sent to ${email} with ${executions.length} record${executions.length !== 1 ? 's' : ''}` });
  };

  const successCount = executions.filter(e => e.status === 'success').length;
  const failedCount = executions.filter(e => e.status === 'failed').length;

  return (
    <>
      <div className="bg-[#0a0e1a] border border-[#D4AF37]/20 rounded-xl overflow-hidden">
        <button onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center justify-between p-4 hover:bg-[#0f1424] transition-colors">
          <div className="flex items-center gap-3">
            <History className="text-[#D4AF37]" size={20} />
            <span className="text-white font-medium">Report Execution History</span>
            <div className="flex items-center gap-2">
              {successCount > 0 && <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 rounded text-xs">{successCount} sent</span>}
              {failedCount > 0 && <span className="px-2 py-0.5 bg-red-500/20 text-red-400 rounded text-xs">{failedCount} failed</span>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={(e) => { e.stopPropagation(); handleExportClick(); }} disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#D4AF37]/10 text-[#D4AF37] rounded-lg text-sm font-medium hover:bg-[#D4AF37]/20 transition-colors disabled:opacity-50" title="Export Options">
              <Download size={14} />Export
            </button>
            <button onClick={(e) => { e.stopPropagation(); loadHistory(); }}
              className="p-1.5 text-gray-400 hover:text-[#D4AF37] transition-colors" title="Refresh">
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            </button>
            {isExpanded ? <ChevronUp size={20} className="text-gray-400" /> : <ChevronDown size={20} className="text-gray-400" />}
          </div>
        </button>
        {isExpanded && (
          <div className="p-4 pt-0 space-y-4">
            <ReportExecutionHistoryFilters filters={filters} onFiltersChange={setFilters} onClearFilters={handleClearFilters} />
            <ReportExecutionHistoryList executions={executions} loading={loading} />
            <ScheduledHistoryManager />
          </div>
        )}
      </div>
      <ExportOptionsModal isOpen={showExportModal} onClose={() => setShowExportModal(false)} onDownload={handleDownload}
        onEmailSuccess={handleEmailSuccess} csvContent={csvData.content} filename={csvData.filename} recordCount={executions.length} />
    </>
  );
};

export default ReportExecutionHistory;
