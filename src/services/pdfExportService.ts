import jsPDF from 'jspdf';
import { ExportData } from './analyticsExportService';

export function generatePDF(data: ExportData, dateRange: string): jsPDF {
  const doc = new jsPDF();
  let y = 20;
  
  // Header with branding
  doc.setFillColor(10, 14, 26);
  doc.rect(0, 0, 210, 40, 'F');
  doc.setTextColor(212, 175, 55);
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('Djedi Analytics Report', 20, 25);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(150, 150, 150);
  doc.text(`Date Range: ${dateRange}`, 20, 33);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 120, 33);
  
  y = 55;
  doc.setTextColor(0, 0, 0);

  if (data.overview) {
    y = addSection(doc, 'Overview Statistics', y);
    const stats = [
      ['Total Users', String(data.overview.totalUsers)],
      ['Total Rituals', String(data.overview.totalRituals)],
      ['Total Minutes', String(data.overview.totalMinutes)],
      ['Avg Session', `${data.overview.avgSessionMinutes} min`],
      ['Active Today', String(data.overview.activeToday)],
      ['Active This Week', String(data.overview.activeThisWeek)]
    ];
    stats.forEach(([label, val]) => {
      doc.setFontSize(10);
      doc.text(`${label}: ${val}`, 25, y);
      y += 7;
    });
    y += 10;
  }

  if (data.dailyUsers?.length) {
    y = checkPage(doc, y);
    y = addSection(doc, 'Daily Active Users', y);
    y = drawBarChart(doc, data.dailyUsers.slice(-14), y);
  }

  if (data.rituals?.length) {
    y = checkPage(doc, y);
    y = addSection(doc, 'Popular Rituals', y);
    data.rituals.slice(0, 8).forEach(r => {
      doc.setFontSize(10);
      doc.text(`${r.name}: ${r.count} completions (${r.minutes} min)`, 25, y);
      y += 7;
    });
    y += 10;
  }

  if (data.streaks) {
    y = checkPage(doc, y);
    y = addSection(doc, 'Streak Statistics', y);
    doc.setFontSize(10);
    doc.text(`Average Streak: ${data.streaks.avgStreak} days`, 25, y); y += 7;
    doc.text(`Max Streak: ${data.streaks.maxStreak} days`, 25, y); y += 10;
  }

  if (data.programs?.length) {
    y = checkPage(doc, y);
    y = addSection(doc, 'Program Completion', y);
    data.programs.slice(0, 6).forEach(p => {
      doc.setFontSize(10);
      doc.text(`${p.title}: ${p.rate}% (${p.completed}/${p.enrolled})`, 25, y);
      y += 7;
    });
  }

  addFooter(doc);
  return doc;
}

function addSection(doc: jsPDF, title: string, y: number): number {
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(212, 175, 55);
  doc.text(title, 20, y);
  doc.setDrawColor(212, 175, 55);
  doc.line(20, y + 2, 190, y + 2);
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'normal');
  return y + 12;
}

function checkPage(doc: jsPDF, y: number): number {
  if (y > 250) { doc.addPage(); return 20; }
  return y;
}

function drawBarChart(doc: jsPDF, data: { date: string; count: number }[], y: number): number {
  const max = Math.max(...data.map(d => d.count), 1);
  const barW = 10, barH = 40;
  data.forEach((d, i) => {
    const h = (d.count / max) * barH;
    doc.setFillColor(212, 175, 55);
    doc.rect(25 + i * 12, y + barH - h, barW, h, 'F');
  });
  return y + barH + 15;
}

function addFooter(doc: jsPDF) {
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(`Page ${i} of ${pages}`, 105, 290, { align: 'center' });
  }
}

export function downloadPDF(doc: jsPDF, filename: string) {
  doc.save(filename);
}
