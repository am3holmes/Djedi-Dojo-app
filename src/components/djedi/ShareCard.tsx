import React from 'react';
import { Flame, Trophy, Clock, Heart, Sparkles } from 'lucide-react';

interface ShareCardProps {
  type: 'achievement' | 'streak' | 'ritual' | 'completion';
  stats?: {
    totalRituals: number;
    totalMinutes: number;
    currentStreak: number;
    longestStreak: number;
  };
  ritualName?: string;
  userName?: string;
}

const ShareCard: React.FC<ShareCardProps> = ({ type, stats, ritualName, userName }) => {
  return (
    <div id="share-card" className="w-full max-w-sm mx-auto bg-gradient-to-br from-[#0a0e1a] via-[#12162d] to-[#1a1f3d] rounded-2xl p-6 border border-[#D4AF37]/30 shadow-xl">
      <div className="text-center mb-4">
        <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-gradient-to-br from-[#D4AF37]/40 to-[#D4AF37]/10 flex items-center justify-center border border-[#D4AF37]/50">
          <Sparkles size={28} className="text-[#D4AF37]" />
        </div>
        <h3 className="text-[#D4AF37] text-xl font-light tracking-wider">DJEDI DOJO</h3>
        {userName && <p className="text-gray-400 text-sm mt-1">{userName}</p>}
      </div>

      {type === 'achievement' && stats && (
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-[#0f1424]/80 rounded-xl p-3 text-center border border-[#D4AF37]/20">
            <Trophy className="mx-auto mb-1 text-amber-400" size={20} />
            <p className="text-white text-xl font-light">{stats.totalRituals}</p>
            <p className="text-gray-500 text-xs">Rituals</p>
          </div>
          <div className="bg-[#0f1424]/80 rounded-xl p-3 text-center border border-[#D4AF37]/20">
            <Clock className="mx-auto mb-1 text-blue-400" size={20} />
            <p className="text-white text-xl font-light">{stats.totalMinutes}m</p>
            <p className="text-gray-500 text-xs">Practice</p>
          </div>
          <div className="bg-[#0f1424]/80 rounded-xl p-3 text-center border border-[#D4AF37]/20">
            <Flame className="mx-auto mb-1 text-orange-400" size={20} />
            <p className="text-white text-xl font-light">{stats.currentStreak}</p>
            <p className="text-gray-500 text-xs">Day Streak</p>
          </div>
          <div className="bg-[#0f1424]/80 rounded-xl p-3 text-center border border-[#D4AF37]/20">
            <Heart className="mx-auto mb-1 text-rose-400" size={20} />
            <p className="text-white text-xl font-light">{stats.longestStreak}</p>
            <p className="text-gray-500 text-xs">Best Streak</p>
          </div>
        </div>
      )}

      {type === 'streak' && stats && (
        <div className="text-center mb-4">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Flame className="text-orange-500" size={32} />
            <span className="text-5xl font-light text-white">{stats.currentStreak}</span>
          </div>
          <p className="text-[#D4AF37] text-lg">Day Streak</p>
          <p className="text-gray-500 text-sm mt-1">Longest: {stats.longestStreak} days</p>
        </div>
      )}

      {(type === 'ritual' || type === 'completion') && ritualName && (
        <div className="text-center mb-4">
          <p className="text-gray-400 text-sm mb-2">{type === 'completion' ? 'Just Completed' : 'Favorite Ritual'}</p>
          <p className="text-white text-lg font-medium">{ritualName}</p>
        </div>
      )}

      <div className="text-center pt-3 border-t border-[#D4AF37]/20">
        <p className="text-[#D4AF37]/60 text-xs tracking-widest">RETURN TO YOUR CENTER</p>
      </div>
    </div>
  );
};

export default ShareCard;
