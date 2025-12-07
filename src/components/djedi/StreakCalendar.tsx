import React from 'react';
import { Flame } from 'lucide-react';

interface StreakCalendarProps {
  currentStreak: number;
  longestStreak: number;
  checkInDates: string[];
}

const StreakCalendar: React.FC<StreakCalendarProps> = ({ currentStreak, longestStreak, checkInDates }) => {
  const today = new Date();
  const days = Array.from({ length: 28 }, (_, i) => {
    const date = new Date(today);
    date.setDate(date.getDate() - (27 - i));
    return date;
  });

  const isActive = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return checkInDates.some(d => d.startsWith(dateStr));
  };

  const isToday = (date: Date) => {
    return date.toDateString() === today.toDateString();
  };

  return (
    <div className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-[#D4AF37] font-medium flex items-center gap-2 text-sm">
          <Flame size={16} /> Practice Streak
        </h3>
        <div className="flex items-center gap-3 text-xs">
          <span className="text-orange-400">{currentStreak} day{currentStreak !== 1 ? 's' : ''}</span>
          <span className="text-gray-500">Best: {longestStreak}</span>
        </div>
      </div>
      
      <div className="grid grid-cols-7 gap-1.5">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <div key={i} className="text-center text-[10px] text-gray-600 mb-1">{d}</div>
        ))}
        {days.map((date, i) => (
          <div
            key={i}
            className={`aspect-square rounded-md flex items-center justify-center text-[10px] transition-all ${
              isActive(date)
                ? 'bg-gradient-to-br from-[#D4AF37] to-[#B8962E] text-[#0a0e1a] font-medium'
                : isToday(date)
                ? 'bg-[#1a1f35] border border-[#D4AF37]/50 text-[#D4AF37]'
                : 'bg-[#1a1f35]/50 text-gray-600'
            }`}
          >
            {date.getDate()}
          </div>
        ))}
      </div>
      
      <div className="mt-3 flex items-center justify-center gap-4 text-[10px] text-gray-500">
        <span className="flex items-center gap-1">
          <div className="w-3 h-3 rounded bg-gradient-to-br from-[#D4AF37] to-[#B8962E]" /> Practice day
        </span>
        <span className="flex items-center gap-1">
          <div className="w-3 h-3 rounded border border-[#D4AF37]/50" /> Today
        </span>
      </div>
    </div>
  );
};

export default StreakCalendar;