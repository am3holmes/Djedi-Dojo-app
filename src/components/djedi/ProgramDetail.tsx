import React, { useState, useEffect } from 'react';
import { X, Calendar, Clock, Award, Play, Lock, CheckCircle, Moon, ChevronRight, LogOut } from 'lucide-react';
import { MeditationProgram, ProgramDay, UserEnrollment, DayCompletion, fetchProgramDays, fetchDayCompletions, enrollInProgram, completeDay, unenrollFromProgram } from '@/services/programsService';
import { rituals } from './ritualsData';
import { useAuth } from '@/contexts/AuthContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  program: MeditationProgram;
  enrollment?: UserEnrollment;
  onEnroll: () => void;
  onPlayRitual: (ritualId: string) => void;
  onComplete: () => void;
}

const ProgramDetail: React.FC<Props> = ({ isOpen, onClose, program, enrollment, onEnroll, onPlayRitual, onComplete }) => {
  const { user } = useAuth();
  const [days, setDays] = useState<ProgramDay[]>([]);
  const [completions, setCompletions] = useState<DayCompletion[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && program) {
      loadProgramData();
    }
  }, [isOpen, program, enrollment]);

  const loadProgramData = async () => {
    const programDays = await fetchProgramDays(program.id);
    setDays(programDays);
    if (enrollment) {
      const comps = await fetchDayCompletions(enrollment.id);
      setCompletions(comps);
    }
  };

  const completedDayNumbers = new Set(completions.map(c => c.day_number));
  const startDate = enrollment?.started_at ? new Date(enrollment.started_at) : null;

  const isDayUnlocked = (dayNum: number) => {
    if (!enrollment || !startDate) return false;
    const daysSinceStart = Math.floor((Date.now() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    return dayNum <= daysSinceStart + 1;
  };

  const handleCompleteDay = async (day: ProgramDay) => {
    if (!enrollment || !user) return;
    setLoading(true);
    const success = await completeDay(enrollment.id, day.day_number, program.duration_days);
    if (success) {
      await loadProgramData();
      if (day.day_number >= program.duration_days) onComplete();
    }
    setLoading(false);
  };

  const handleUnenroll = async () => {
    if (!enrollment || !confirm('Are you sure you want to leave this program? Your progress will be lost.')) return;
    await unenrollFromProgram(enrollment.id);
    onEnroll();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#0a0e1a] overflow-y-auto">
      <div className="relative min-h-screen">
        <div className="relative h-48 overflow-hidden">
          {program.image_url && <img src={program.image_url} alt={program.title} className="w-full h-full object-cover" />}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0e1a] via-[#0a0e1a]/50 to-transparent" />
          <button onClick={onClose} className="absolute top-4 left-4 p-2 bg-black/50 rounded-full text-white"><X size={20} /></button>
        </div>
        <div className="px-5 pb-8 -mt-12 relative">
          <h1 className="text-2xl font-light text-white mb-2">{program.title}</h1>
          <p className="text-gray-400 text-sm mb-4">{program.description}</p>
          <div className="flex items-center gap-4 mb-6 text-sm">
            <span className="flex items-center gap-1 text-[#D4AF37]"><Calendar size={14} />{program.duration_days} days</span>
            <span className="capitalize text-gray-400">{program.difficulty}</span>
          </div>
          {!enrollment ? (
            <button onClick={onEnroll} disabled={!user} className="w-full bg-[#D4AF37] text-black py-3 rounded-xl font-medium hover:bg-[#c4a030] transition-colors disabled:opacity-50 disabled:cursor-not-allowed mb-6">
              {user ? 'Start Program' : 'Sign in to Enroll'}
            </button>
          ) : (
            <div className="flex gap-2 mb-6">
              <div className="flex-1 bg-[#1a1f3d] rounded-xl p-3 text-center">
                <p className="text-[#D4AF37] text-lg font-medium">{completions.length}/{program.duration_days}</p>
                <p className="text-gray-500 text-xs">Days Complete</p>
              </div>
              <button onClick={handleUnenroll} className="px-4 bg-rose-500/20 text-rose-400 rounded-xl hover:bg-rose-500/30 transition-colors">
                <LogOut size={18} />
              </button>
            </div>
          )}
          <h2 className="text-white font-medium mb-4">Program Schedule</h2>
          <div className="space-y-3">
            {days.map((day) => {
              const isCompleted = completedDayNumbers.has(day.day_number);
              const unlocked = isDayUnlocked(day.day_number);
              const ritual = day.ritual_id ? rituals.find(r => r.id === day.ritual_id) : null;
              return (
                <div key={day.id} className={`p-4 rounded-xl border transition-all ${isCompleted ? 'bg-green-500/10 border-green-500/30' : unlocked ? 'bg-[#1a1f3d] border-[#D4AF37]/20' : 'bg-[#0d1025] border-gray-800 opacity-60'}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm ${isCompleted ? 'bg-green-500 text-white' : unlocked ? 'bg-[#D4AF37]/20 text-[#D4AF37]' : 'bg-gray-800 text-gray-500'}`}>
                        {isCompleted ? <CheckCircle size={16} /> : day.is_rest_day ? <Moon size={14} /> : day.day_number}
                      </div>
                      <div>
                        <p className="text-white text-sm font-medium">{day.title || `Day ${day.day_number}`}</p>
                        <p className="text-gray-500 text-xs">{day.is_rest_day ? 'Rest & Integration' : ritual?.title || 'Practice'}</p>
                      </div>
                    </div>
                    {!isCompleted && unlocked && !day.is_rest_day && ritual && (
                      <button onClick={() => { onPlayRitual(ritual.id); handleCompleteDay(day); }} className="p-2 bg-[#D4AF37] rounded-full text-black"><Play size={14} /></button>
                    )}
                    {!isCompleted && unlocked && day.is_rest_day && (
                      <button onClick={() => handleCompleteDay(day)} className="px-3 py-1 bg-[#D4AF37]/20 text-[#D4AF37] rounded-full text-xs">Mark Complete</button>
                    )}
                    {!unlocked && <Lock size={14} className="text-gray-600" />}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProgramDetail;
