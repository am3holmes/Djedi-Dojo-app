import React from 'react';
import { CheckCircle, XCircle, Clock, Mail, FileText, Play, Calendar, AlertTriangle, User } from 'lucide-react';
import { ReportExecution, formatExecutionDate } from '@/services/reportExecutionHistoryService';

interface Props {
  executions: ReportExecution[];
  loading: boolean;
}

const ReportExecutionHistoryList: React.FC<Props> = ({ executions, loading }) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin w-6 h-6 border-2 border-[#D4AF37] border-t-transparent rounded-full" />
      </div>
    );
  }

  if (executions.length === 0) {
    return (
      <div className="text-center py-12">
        <FileText size={40} className="mx-auto text-gray-600 mb-3" />
        <p className="text-gray-400">No report executions found</p>
        <p className="text-gray-500 text-sm mt-1">Reports will appear here after they are sent</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {executions.map((exec) => (
        <ExecutionItem key={exec.id} execution={exec} />
      ))}
    </div>
  );
};

const ExecutionItem: React.FC<{ execution: ReportExecution }> = ({ execution }) => {
  const statusConfig = {
    success: { icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10', label: 'Success' },
    failed: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', label: 'Failed' },
    pending: { icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/10', label: 'Pending' },
  };

  const status = statusConfig[execution.status];
  const StatusIcon = status.icon;

  return (
    <div className="bg-[#0f1424] border border-[#D4AF37]/10 rounded-lg p-4 hover:border-[#D4AF37]/30 transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <h4 className="text-white font-medium truncate">{execution.report_name}</h4>
            <span className={`px-2 py-0.5 rounded text-xs ${status.bg} ${status.color}`}>
              {status.label}
            </span>
            <span className={`px-2 py-0.5 rounded text-xs ${
              execution.trigger_type === 'manual' 
                ? 'bg-blue-500/10 text-blue-400' 
                : 'bg-purple-500/10 text-purple-400'
            }`}>
              {execution.trigger_type === 'manual' ? (
                <span className="flex items-center gap-1"><Play size={10} /> Manual</span>
              ) : (
                <span className="flex items-center gap-1"><Clock size={10} /> Scheduled</span>
              )}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-400">
            <span className="flex items-center gap-1">
              <Calendar size={12} />
              {formatExecutionDate(execution.executed_at)}
            </span>
            <span className="flex items-center gap-1">
              <Mail size={12} />
              {execution.recipients.length} recipient{execution.recipients.length !== 1 ? 's' : ''}
            </span>
            <span className="flex items-center gap-1">
              <FileText size={12} />
              {execution.format.toUpperCase()}
            </span>
            {execution.duration_ms && (
              <span className="flex items-center gap-1">
                <Clock size={12} />
                {execution.duration_ms}ms
              </span>
            )}
          </div>

          {/* Recipients list */}
          <div className="mt-2 flex flex-wrap gap-1">
            {execution.recipients.slice(0, 3).map((email, i) => (
              <span key={i} className="px-2 py-0.5 bg-[#1a1f35] rounded text-xs text-gray-300 truncate max-w-[180px]">
                {email}
              </span>
            ))}
            {execution.recipients.length > 3 && (
              <span className="px-2 py-0.5 bg-[#1a1f35] rounded text-xs text-gray-500">
                +{execution.recipients.length - 3} more
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center">
          <StatusIcon size={24} className={status.color} />
        </div>
      </div>

      {execution.status === 'failed' && execution.error_message && (
        <div className="mt-3 p-2 bg-red-500/10 border border-red-500/20 rounded-lg">
          <div className="flex items-start gap-2">
            <AlertTriangle size={14} className="text-red-400 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-red-300">{execution.error_message}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportExecutionHistoryList;
