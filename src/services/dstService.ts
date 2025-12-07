// DST Detection and Notification Service

export interface DSTInfo {
  isDSTActive: boolean;
  currentOffset: number;
  standardOffset: number;
  dstOffset: number;
  nextTransition: Date | null;
  transitionType: 'to-dst' | 'to-standard' | null;
  observesDST: boolean;
}

export interface DSTAdjustment {
  scheduleId: string;
  scheduleName: string;
  timezone: string;
  previousNextRun: string;
  adjustedNextRun: string;
  transitionType: 'to-dst' | 'to-standard';
  adjustmentMinutes: number;
  notifiedAt: string;
}

// Check if DST is currently active for a timezone
export function isDSTActive(timezone: string): boolean {
  const now = new Date();
  const jan = new Date(now.getFullYear(), 0, 1);
  const jul = new Date(now.getFullYear(), 6, 1);
  
  const janOffset = getTimezoneOffset(jan, timezone);
  const julOffset = getTimezoneOffset(jul, timezone);
  const nowOffset = getTimezoneOffset(now, timezone);
  
  // DST is active if current offset matches the smaller offset (more positive = further west)
  const standardOffset = Math.max(janOffset, julOffset);
  return nowOffset < standardOffset;
}

// Get timezone offset in minutes for a specific date
export function getTimezoneOffset(date: Date, timezone: string): number {
  const utcDate = new Date(date.toLocaleString('en-US', { timeZone: 'UTC' }));
  const tzDate = new Date(date.toLocaleString('en-US', { timeZone: timezone }));
  return (utcDate.getTime() - tzDate.getTime()) / 60000;
}

// Check if a timezone observes DST
export function observesDST(timezone: string): boolean {
  const jan = new Date(new Date().getFullYear(), 0, 1);
  const jul = new Date(new Date().getFullYear(), 6, 1);
  return getTimezoneOffset(jan, timezone) !== getTimezoneOffset(jul, timezone);
}

// Get comprehensive DST info for a timezone
export function getDSTInfo(timezone: string): DSTInfo {
  const now = new Date();
  const jan = new Date(now.getFullYear(), 0, 1);
  const jul = new Date(now.getFullYear(), 6, 1);
  
  const janOffset = getTimezoneOffset(jan, timezone);
  const julOffset = getTimezoneOffset(jul, timezone);
  const nowOffset = getTimezoneOffset(now, timezone);
  
  const hasDST = janOffset !== julOffset;
  const standardOffset = Math.max(janOffset, julOffset);
  const dstOffset = Math.min(janOffset, julOffset);
  const isDST = hasDST && nowOffset < standardOffset;
  
  const nextTransition = hasDST ? findNextDSTTransition(timezone) : null;
  const transitionType = nextTransition ? (isDST ? 'to-standard' : 'to-dst') : null;
  
  return {
    isDSTActive: isDST,
    currentOffset: nowOffset,
    standardOffset,
    dstOffset,
    nextTransition,
    transitionType,
    observesDST: hasDST
  };
}

// Find the next DST transition date
export function findNextDSTTransition(timezone: string): Date | null {
  if (!observesDST(timezone)) return null;
  
  const now = new Date();
  const currentOffset = getTimezoneOffset(now, timezone);
  
  // Search forward in 1-day increments, then refine
  for (let days = 1; days <= 365; days++) {
    const checkDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    const checkOffset = getTimezoneOffset(checkDate, timezone);
    
    if (checkOffset !== currentOffset) {
      // Found transition day, now refine to hour
      const prevDay = new Date(checkDate.getTime() - 24 * 60 * 60 * 1000);
      for (let hour = 0; hour < 24; hour++) {
        const hourDate = new Date(prevDay.getFullYear(), prevDay.getMonth(), prevDay.getDate(), hour);
        const nextHour = new Date(hourDate.getTime() + 60 * 60 * 1000);
        if (getTimezoneOffset(hourDate, timezone) !== getTimezoneOffset(nextHour, timezone)) {
          return nextHour;
        }
      }
      return checkDate;
    }
  }
  return null;
}

// Format DST transition info for display
export function formatDSTTransition(dstInfo: DSTInfo): string {
  if (!dstInfo.observesDST) return 'No DST';
  if (!dstInfo.nextTransition) return dstInfo.isDSTActive ? 'DST Active' : 'Standard Time';
  
  const days = Math.ceil((dstInfo.nextTransition.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
  const action = dstInfo.transitionType === 'to-dst' ? 'starts' : 'ends';
  return `DST ${action} in ${days} days`;
}
