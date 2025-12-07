import React from 'react';
import { Calendar, Clock, Award, Play, Moon, Users } from 'lucide-react';
import { ProgramFormData, DayFormData } from '@/services/adminProgramService';
import { rituals } from './ritualsData';

interface Props {
  program: ProgramFormData;
  days: DayFormData[];
}

const difficultyColors = {
  beginner: 'bg-green-500/20 text-green-400 border-green-500/30',
  intermediate: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  advanced: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
};

const AdminProgramPreview: React.FC<Props> = ({ program, days }) => {
  const totalMinutes = days.reduce((acc, day) => {
    if (day.is_rest_day || !day.ritual_id) return acc;
    const ritual = rituals.find(r => r.id === day.ritual_id);
    return acc + (ritual?.durationSeconds || 0) / 60;
  }, 0);

  const restDays = days.filter(d => d.is_rest_day).length;
  const practiceDays = days.length - restDays;

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-400 mb-4">This is how your program will appear to users:</p>
      
      <div className="bg-[#0d1025] rounded-2xl overflow-hidden border border-gray-800">
        {program.image_url ? (
          <div className="h-40 overflow-hidden relative">
            <img src={program.image_url} alt={program.title} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0d1025] to-transparent" />
          </div>
        ) : (
          <div className="h-32 bg-gradient-to-br from-[#D4AF37]/20 to-purple-500/20 flex items-center justify-center">
            <Users size={40} className="text-[#D4AF37]/50" />
          </div>
        )}
        <div className="p-4 -mt-8 relative">
          <div className="flex items-start justify-between mb-2">
            <h3 className="text-xl font-medium text-white">{program.title || 'Untitled Program'}</h3>
            <span className={`px-2.5 py-1 rounded-full text-xs border ${difficultyColors[program.difficulty]}`}>
              {program.difficulty}
            </span>
          </div>
          <p className="text-gray-400 text-sm mb-4">{program.description || 'No description provided'}</p>
          
          <div className="flex flex-wrap items-center gap-3 text-sm text-gray-400 mb-4">
            <span className="flex items-center gap-1.5 bg-[#1a1f3d] px-3 py-1.5 rounded-lg">
              <Calendar size={14} className="text-[#D4AF37]" />{program.duration_days} days
            </span>
            <span className="flex items-center gap-1.5 bg-[#1a1f3d] px-3 py-1.5 rounded-lg">
              <Clock size={14} className="text-blue-400" />{Math.round(totalMinutes)} min
            </span>
            <span className="flex items-center gap-1.5 bg-[#1a1f3d] px-3 py-1.5 rounded-lg">
              <Award size={14} className="text-purple-400" />{program.category}
            </span>
          </div>

          {days.length > 0 && (
            <div className="flex gap-4 text-xs text-gray-500 mb-4 border-t border-gray-800 pt-4">
              <span>{practiceDays} practice days</span>
              <span>{restDays} rest days</span>
            </div>
          )}
        </div>
      </div>

      {days.length > 0 && (
        <div className="bg-[#0d1025] rounded-2xl border border-gray-800 p-4">
          <h4 className="text-sm font-medium text-white mb-3">Schedule ({days.length} days)</h4>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-2">
            {days.map((day, i) => {
              const ritual = day.ritual_id ? rituals.find(r => r.id === day.ritual_id) : null;
              return (
                <div key={i} className={`flex items-center gap-3 p-3 rounded-lg ${day.is_rest_day ? 'bg-purple-500/10 border border-purple-500/20' : 'bg-[#1a1f3d]'}`}>
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium ${day.is_rest_day ? 'bg-purple-500/20 text-purple-400' : 'bg-[#D4AF37]/20 text-[#D4AF37]'}`}>
                    {day.is_rest_day ? <Moon size={12} /> : day.day_number}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm truncate">{day.title || `Day ${day.day_number}`}</p>
                    <p className="text-gray-500 text-xs truncate">{day.is_rest_day ? 'Rest & Integration' : ritual?.title || 'No ritual assigned'}</p>
                  </div>
                  {!day.is_rest_day && ritual && (
                    <div className="flex items-center gap-2">
                      <span className="text-gray-500 text-xs">{ritual.duration}</span>
                      <Play size={12} className="text-[#D4AF37]" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProgramPreview;
