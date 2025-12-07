import jsPDF from 'jspdf';
import { DSTAdjustmentLog, TIMEZONE_GROUPS } from './dstAdjustmentLogService';

export interface DSTExportOptions {
  format: 'csv' | 'pdf';
  startDate: Date;
  endDate: Date;
  scheduleId?: string;
  scheduleName?: string;
  adjustmentTypes?: ('spring_forward' | 'fall_back')[];
  timezoneGroups?: string[];
  filename?: string;
}

function getAdjustmentTypeLabel(types?: ('spring_forward' | 'fall_back')[]): string {
  if (!types || types.length === 0 || types.length === 2) return 'All Types';
  if (types.includes('spring_forward')) return 'Spring Forward Only';
  return 'Fall Back Only';
}

function getTimezoneGroupsLabel(groupIds?: string[]): string {
  if (!groupIds || groupIds.length === 0) return 'All Regions';
  if (groupIds.length === TIMEZONE_GROUPS.length) return 'All Regions';
  return groupIds.map(id => {
    const group = TIMEZONE_GROUPS.find(g => g.id === id);
    return group?.name || id;
  }).join(', ');
}

export function exportDSTLogsToCSV(
  logs: DSTAdjustmentLog[], 
  dateRange?: string, 
  scheduleName?: string,
  adjustmentTypes?: ('spring_forward' | 'fall_back')[],
  timezoneGroups?: string[]
): string {
  const headers = [
    'Schedule ID', 'Schedule Name', 'Timezone', 'Adjustment Type', 'Transition Date',
    'Previous Next Run', 'Adjusted Next Run', 'Time Shift (min)',
    'Notification Sent', 'Notification Sent At', 'Created At', 'Notes'
  ];
  
  const rows = logs.map(log => [
    log.schedule_id, log.schedule_name, log.timezone,
    log.adjustment_type === 'spring_forward' ? 'Spring Forward' : 'Fall Back',
    new Date(log.transition_date).toISOString(),
    new Date(log.previous_next_run).toISOString(),
    new Date(log.adjusted_next_run).toISOString(),
    String(log.time_shift_minutes),
    log.notification_sent ? 'Yes' : 'No',
    log.notification_sent_at || '',
    new Date(log.created_at).toISOString(),
    log.notes || ''
  ]);
  
  const metadata = [
    ['DST Adjustment Audit Log'],
    [`Generated: ${new Date().toISOString()}`],
    dateRange ? [`Date Range: ${dateRange}`] : [],
    scheduleName ? [`Schedule: ${scheduleName}`] : [`Schedule: All Schedules`],
    [`Adjustment Types: ${getAdjustmentTypeLabel(adjustmentTypes)}`],
    [`Timezone Regions: ${getTimezoneGroupsLabel(timezoneGroups)}`],
    [`Total Records: ${logs.length}`],
    [`Spring Forward: ${logs.filter(l => l.adjustment_type === 'spring_forward').length}`],
    [`Fall Back: ${logs.filter(l => l.adjustment_type === 'fall_back').length}`],
    []
  ].filter(row => row.length > 0);
  
  return [...metadata, headers, ...rows]
    .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
}




export function downloadCSV(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function generateDSTLogsPDF(
  logs: DSTAdjustmentLog[], 
  dateRange: string, 
  scheduleName?: string,
  adjustmentTypes?: ('spring_forward' | 'fall_back')[],
  timezoneGroups?: string[]
): jsPDF {
  const doc = new jsPDF();
  let y = 20;
  
  doc.setFillColor(10, 14, 26);
  doc.rect(0, 0, 210, 62, 'F');
  doc.setTextColor(212, 175, 55);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('DST Adjustment Audit Log', 20, 22);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(150, 150, 150);
  doc.text(`Date Range: ${dateRange}`, 20, 32);
  doc.text(`Schedule: ${scheduleName || 'All Schedules'}`, 20, 39);
  doc.text(`Adjustment Types: ${getAdjustmentTypeLabel(adjustmentTypes)}`, 20, 46);
  doc.text(`Timezone Regions: ${getTimezoneGroupsLabel(timezoneGroups)}`, 20, 53);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 20, 60);
  doc.text(`Total Records: ${logs.length}`, 120, 32);
  
  y = 75;
  doc.setTextColor(0, 0, 0);
  
  const springCount = logs.filter(l => l.adjustment_type === 'spring_forward').length;
  const fallCount = logs.filter(l => l.adjustment_type === 'fall_back').length;
  
  doc.setFillColor(245, 245, 245);
  doc.rect(15, y - 5, 180, 25, 'F');
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Summary', 20, y + 2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Spring Forward: ${springCount}`, 20, y + 12);
  doc.text(`Fall Back: ${fallCount}`, 80, y + 12);
  doc.text(`Schedules: ${[...new Set(logs.map(l => l.schedule_id))].length}`, 140, y + 12);
  
  y += 35;
  
  logs.forEach((log, i) => {
    if (y > 255) { doc.addPage(); y = 20; }
    y = addLogEntry(doc, log, y, i + 1);
  });
  
  addFooter(doc);
  return doc;
}




function addLogEntry(doc: jsPDF, log: DSTAdjustmentLog, y: number, idx: number): number {
  const isSpring = log.adjustment_type === 'spring_forward';
  if (isSpring) {
    doc.setFillColor(255, 251, 235);
  } else {
    doc.setFillColor(238, 242, 255);
  }
  doc.rect(15, y - 4, 180, 28, 'F');
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text(`${idx}. ${log.schedule_name}`, 20, y);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 100, 100);
  const shift = isSpring ? `+${log.time_shift_minutes}` : `-${Math.abs(log.time_shift_minutes)}`;
  doc.text(`${log.timezone} | ${isSpring ? 'Spring Forward' : 'Fall Back'} (${shift} min)`, 20, y + 6);
  doc.text(`Before: ${new Date(log.previous_next_run).toLocaleString()}`, 20, y + 13);
  doc.text(`After: ${new Date(log.adjusted_next_run).toLocaleString()}`, 20, y + 20);
  
  return y + 34;
}

function addFooter(doc: jsPDF) {
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(`DST Audit Log - Page ${i}/${pages} - Confidential`, 105, 290, { align: 'center' });
  }
}
