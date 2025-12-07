import React from 'react';
import { Calendar, Clock, Award, Lock, CheckCircle, Play } from 'lucide-react';
import { MeditationProgram, UserEnrollment } from '@/services/programsService';

interface ProgramCardProps {
  program: MeditationProgram;
  enrollment?: UserEnrollment;
  completedDays?: number;
  onClick: () => void;
}

const difficultyColors = {
  beginner: 'bg-green-500/20 text-green-400 border-green-500/30',
  intermediate: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  advanced: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
};

const ProgramCard: React.FC<ProgramCardProps> = ({ program, enrollment, completedDays = 0, onClick }) => {
  const progress = enrollment ? Math.round((completedDays / program.duration_days) * 100) : 0;
  const isCompleted = enrollment?.completed_at !== null && enrollment?.completed_at !== undefined;
  const isEnrolled = !!enrollment;

  return (
    <div onClick={onClick} className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1a1f3d] to-[#0d1025] border border-[#D4AF37]/20 cursor-pointer group hover:border-[#D4AF37]/40 transition-all duration-300">
      <div className="relative h-32 overflow-hidden">
        {program.image_url ? (
          <img src={program.image_url} alt={program.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#D4AF37]/20 to-purple-900/30" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0d1025] via-transparent to-transparent" />
        {isCompleted && (
          <div className="absolute top-3 right-3 bg-[#D4AF37] text-black px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
            <Award size={12} /> Completed
          </div>
        )}
        {isEnrolled && !isCompleted && (
          <div className="absolute top-3 right-3 bg-blue-500/90 text-white px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1">
            <Play size={12} /> In Progress
          </div>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <span className={`text-[10px] px-2 py-0.5 rounded-full border ${difficultyColors[program.difficulty]}`}>
            {program.difficulty}
          </span>
          <span className="text-[10px] text-gray-500">{program.category}</span>
        </div>
        <h3 className="text-white font-medium mb-1 group-hover:text-[#D4AF37] transition-colors">{program.title}</h3>
        <p className="text-gray-400 text-xs line-clamp-2 mb-3">{program.description}</p>
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-1"><Calendar size={12} /><span>{program.duration_days} days</span></div>
          {isEnrolled && !isCompleted && (
            <div className="flex items-center gap-1 text-[#D4AF37]">
              <CheckCircle size={12} /><span>{completedDays}/{program.duration_days}</span>
            </div>
          )}
        </div>
        {isEnrolled && !isCompleted && (
          <div className="mt-3">
            <div className="h-1.5 bg-[#1a1f3d] rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-[#D4AF37] to-amber-500 transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-[10px] text-gray-500 mt-1 text-right">{progress}% complete</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProgramCard;
