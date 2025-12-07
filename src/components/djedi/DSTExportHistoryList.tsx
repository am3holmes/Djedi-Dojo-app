import React from 'react';
import { History, FileText, Table, RefreshCw, Trash2, Calendar, Globe, Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DSTExportHistoryEntry } from '@/services/dstExportHistoryService';
import { TIMEZONE_GROUPS } from '@/services/dstAdjustmentLogService';

interface Props {
  history: DSTExportHistoryEntry[];
  onRerun: (entry: DSTExportHistoryEntry) => void;
  onDelete: (id: string) => void;
  loading?: boolean;
}

export function DSTExportHistoryList({ history, onRerun, onDelete, loading }: Props) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-4">
        <RefreshCw className="w-4 h-4 animate-spin text-gray-400" />
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="text-center py-4 text-gray-500 text-sm">
        <History className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p>No export history yet</p>
      </div>
    );
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  const getTzGroupNames = (ids: string[]) => {
    if (!ids || ids.length === 0) return 'All Regions';
    return ids.map(id => TIMEZONE_GROUPS.find(g => g.id === id)?.name || id).slice(0, 2).join(', ') + (ids.length > 2 ? ` +${ids.length - 2}` : '');
  };

  return (
    <div className="space-y-2 max-h-48 overflow-y-auto">
      {history.map(entry => (
        <div key={entry.id} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-lg border text-xs">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              {entry.format === 'csv' ? (
                <Table className="w-3.5 h-3.5 text-green-600" />
              ) : (
                <FileText className="w-3.5 h-3.5 text-red-600" />
              )}
              <span className="font-medium">{entry.record_count} logs</span>
              <span className="text-gray-400">•</span>
              <span className="text-gray-500">{formatDate(entry.exported_at)}</span>
            </div>
            <div className="flex items-center gap-1">
              <Button size="sm" variant="ghost" className="h-6 px-2" onClick={() => onRerun(entry)} title="Re-run export">
                <RefreshCw className="w-3 h-3" />
              </Button>
              <Button size="sm" variant="ghost" className="h-6 px-2 text-red-500 hover:text-red-700" onClick={() => onDelete(entry.id)} title="Delete">
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1 text-[10px] text-gray-500">
            <span className="bg-white dark:bg-gray-700 px-1.5 py-0.5 rounded">{entry.schedule_name || 'All Schedules'}</span>
            <span className="bg-white dark:bg-gray-700 px-1.5 py-0.5 rounded flex items-center gap-0.5">
              <Globe className="w-2.5 h-2.5" />{getTzGroupNames(entry.timezone_groups)}
            </span>
            {entry.adjustment_types.includes('spring_forward') && (
              <span className="bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                <Sun className="w-2.5 h-2.5" />Spring
              </span>
            )}
            {entry.adjustment_types.includes('fall_back') && (
              <span className="bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                <Moon className="w-2.5 h-2.5" />Fall
              </span>
            )}
            {entry.date_from && entry.date_to && (
              <span className="bg-white dark:bg-gray-700 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                <Calendar className="w-2.5 h-2.5" />{entry.date_from} - {entry.date_to}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
