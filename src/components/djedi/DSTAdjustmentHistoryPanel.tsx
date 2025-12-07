import React, { useState, useEffect } from 'react';
import { Clock, Sun, Moon, Calendar, ArrowRight, Filter, RefreshCw, Bell, BellOff, Download } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { getDSTAdjustmentLogs, DSTAdjustmentLog } from '@/services/dstAdjustmentLogService';
import { COMMON_TIMEZONES } from '@/services/timezoneService';
import { DSTLogExportModal } from './DSTLogExportModal';

interface Props {
  scheduleId?: string;
  maxHeight?: string;
}

export function DSTAdjustmentHistoryPanel({ scheduleId, maxHeight = '400px' }: Props) {
  const [logs, setLogs] = useState<DSTAdjustmentLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [timezoneFilter, setTimezoneFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [showExportModal, setShowExportModal] = useState(false);

  const loadLogs = async () => {
    setLoading(true);
    const filters: any = { limit: 100 };
    if (scheduleId) filters.schedule_id = scheduleId;
    if (timezoneFilter !== 'all') filters.timezone = timezoneFilter;
    
    const data = await getDSTAdjustmentLogs(filters);
    let filtered = data;
    if (typeFilter !== 'all') {
      filtered = data.filter(l => l.adjustment_type === typeFilter);
    }
    setLogs(filtered);
    setLoading(false);
  };

  useEffect(() => { loadLogs(); }, [scheduleId, timezoneFilter, typeFilter]);

  const formatDateTime = (iso: string, tz: string) => {
    try {
      return new Date(iso).toLocaleString('en-US', {
        timeZone: tz,
        month: 'short', day: 'numeric', year: 'numeric',
        hour: 'numeric', minute: '2-digit', hour12: true
      });
    } catch { return new Date(iso).toLocaleString(); }
  };

  const uniqueTimezones = [...new Set(logs.map(l => l.timezone))];

  return (
    <>
      <Card className="border-amber-200 dark:border-amber-800">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-600" />
              DST Adjustment History
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setShowExportModal(true)}
                className="text-amber-600 border-amber-300 hover:bg-amber-50"
              >
                <Download className="w-4 h-4 mr-1" />
                Export
              </Button>
              <Button variant="ghost" size="sm" onClick={loadLogs} disabled={loading}>
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>
          <div className="flex gap-2 mt-2">
            <Select value={timezoneFilter} onValueChange={setTimezoneFilter}>
              <SelectTrigger className="w-[180px] h-8 text-xs">
                <SelectValue placeholder="Filter by timezone" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Timezones</SelectItem>
                {uniqueTimezones.map(tz => (
                  <SelectItem key={tz} value={tz}>{tz}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[140px] h-8 text-xs">
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="spring_forward">Spring Forward</SelectItem>
                <SelectItem value="fall_back">Fall Back</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea style={{ maxHeight }}>
            {loading ? (
              <div className="text-center py-8 text-gray-500">Loading...</div>
            ) : logs.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Clock className="w-12 h-12 mx-auto mb-2 opacity-30" />
                <p>No DST adjustments recorded yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {logs.map(log => (
                  <DSTLogItem key={log.id} log={log} formatDateTime={formatDateTime} />
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
      
      <DSTLogExportModal 
        open={showExportModal} 
        onClose={() => setShowExportModal(false)}
        scheduleId={scheduleId}
      />
    </>
  );
}

interface DSTLogItemProps {
  log: DSTAdjustmentLog;
  formatDateTime: (iso: string, tz: string) => string;
}

function DSTLogItem({ log, formatDateTime }: DSTLogItemProps) {
  const isSpringForward = log.adjustment_type === 'spring_forward';
  
  return (
    <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          {isSpringForward ? (
            <Sun className="w-4 h-4 text-amber-500" />
          ) : (
            <Moon className="w-4 h-4 text-indigo-500" />
          )}
          <span className="font-medium text-sm">{log.schedule_name}</span>
        </div>
        <Badge variant={isSpringForward ? 'default' : 'secondary'} className="text-xs">
          {isSpringForward ? '+' : '-'}{Math.abs(log.time_shift_minutes)} min
        </Badge>
      </div>
      
      <div className="text-xs text-gray-500 mb-2">
        <Calendar className="w-3 h-3 inline mr-1" />
        {formatDateTime(log.transition_date, log.timezone)} ({log.timezone})
      </div>
      
      <div className="flex items-center gap-2 text-xs bg-white dark:bg-gray-900 p-2 rounded">
        <div className="flex-1">
          <div className="text-gray-400">Before</div>
          <div className="font-mono">{formatDateTime(log.previous_next_run, log.timezone)}</div>
        </div>
        <ArrowRight className="w-4 h-4 text-gray-400" />
        <div className="flex-1">
          <div className="text-gray-400">After</div>
          <div className="font-mono text-green-600 dark:text-green-400">
            {formatDateTime(log.adjusted_next_run, log.timezone)}
          </div>
        </div>
      </div>
      
      <div className="flex items-center justify-between mt-2 text-xs text-gray-400">
        <span>Logged: {formatDateTime(log.created_at, log.timezone)}</span>
        {log.notification_sent ? (
          <span className="flex items-center gap-1 text-green-600">
            <Bell className="w-3 h-3" /> Notified
          </span>
        ) : (
          <span className="flex items-center gap-1">
            <BellOff className="w-3 h-3" /> Pending
          </span>
        )}
      </div>
      
      {log.notes && (
        <div className="mt-2 text-xs text-gray-500 italic">{log.notes}</div>
      )}
    </div>
  );
}
