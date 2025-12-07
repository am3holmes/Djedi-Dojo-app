import React, { useState, useEffect } from 'react';
import { GraduationCap, Trophy, Plus, Settings } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import ProgramCard from './ProgramCard';
import ProgramDetail from './ProgramDetail';
import ProgramCertificate from './ProgramCertificate';
import AdminProgramBuilder from './AdminProgramBuilder';
import RitualPlayer from './RitualPlayer';
import { MeditationProgram, UserEnrollment, DayCompletion, fetchPrograms, fetchUserEnrollments, fetchDayCompletions, enrollInProgram } from '@/services/programsService';
import { rituals } from './ritualsData';

const ProgramsTab: React.FC = () => {
  const { user, profile } = useAuth();
  const [programs, setPrograms] = useState<MeditationProgram[]>([]);
  const [enrollments, setEnrollments] = useState<UserEnrollment[]>([]);
  const [completionsMap, setCompletionsMap] = useState<Record<string, DayCompletion[]>>({});
  const [selectedProgram, setSelectedProgram] = useState<MeditationProgram | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'enrolled' | 'completed'>('all');
  const [certProgram, setCertProgram] = useState<MeditationProgram | null>(null);
  const [certDate, setCertDate] = useState<string>('');
  const [playerOpen, setPlayerOpen] = useState(false);
  const [selectedRitual, setSelectedRitual] = useState(rituals[0]);
  const [adminOpen, setAdminOpen] = useState(false);
  const [editProgramId, setEditProgramId] = useState<string | null>(null);

  useEffect(() => { loadData(); }, [user]);

  const loadData = async () => {
    const progs = await fetchPrograms();
    setPrograms(progs);
    if (user) {
      const enrs = await fetchUserEnrollments(user.id);
      setEnrollments(enrs);
      const compsMap: Record<string, DayCompletion[]> = {};
      for (const e of enrs) { compsMap[e.program_id] = await fetchDayCompletions(e.id); }
      setCompletionsMap(compsMap);
    }
  };

  const getEnrollment = (programId: string) => enrollments.find(e => e.program_id === programId);
  const getCompletedDays = (programId: string) => completionsMap[programId]?.length || 0;

  const handleEnroll = async (program: MeditationProgram) => {
    if (!user) return;
    await enrollInProgram(user.id, program.id);
    await loadData();
  };

  const handleProgramClick = (program: MeditationProgram) => {
    setSelectedProgram(program);
    setDetailOpen(true);
  };

  const handlePlayRitual = (ritualId: string) => {
    const ritual = rituals.find(r => r.id === ritualId);
    if (ritual) { setSelectedRitual(ritual); setPlayerOpen(true); }
  };

  const handleProgramComplete = () => {
    if (selectedProgram) {
      const enrollment = getEnrollment(selectedProgram.id);
      setCertProgram(selectedProgram);
      setCertDate(enrollment?.completed_at || new Date().toISOString());
    }
    loadData();
  };

  const handleEditProgram = (programId: string) => {
    setEditProgramId(programId);
    setAdminOpen(true);
  };

  const handleCreateProgram = () => {
    setEditProgramId(null);
    setAdminOpen(true);
  };

  const filteredPrograms = programs.filter(p => {
    const enrollment = getEnrollment(p.id);
    if (filter === 'enrolled') return enrollment && !enrollment.completed_at;
    if (filter === 'completed') return enrollment?.completed_at;
    return true;
  });

  const enrolledCount = enrollments.filter(e => !e.completed_at).length;
  const completedCount = enrollments.filter(e => e.completed_at).length;
  const isAdmin = profile?.is_admin;

  return (
    <div className="min-h-screen pb-28 pt-6 px-5">
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-light text-white">Programs</h1>
        <div className="flex items-center gap-2">
          {completedCount > 0 && (
            <div className="flex items-center gap-1.5 text-[#D4AF37]">
              <Trophy size={16} /><span className="text-sm">{completedCount}</span>
            </div>
          )}
          {isAdmin && (
            <button onClick={handleCreateProgram} className="p-2 bg-[#D4AF37] text-black rounded-lg hover:bg-[#c4a030]">
              <Plus size={18} />
            </button>
          )}
        </div>
      </div>
      <p className="text-gray-400 text-sm mb-6">Structured journeys for transformation</p>

      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {[{ key: 'all', label: 'All' }, { key: 'enrolled', label: `Active (${enrolledCount})` }, { key: 'completed', label: `Done (${completedCount})` }].map(f => (
          <button key={f.key} onClick={() => setFilter(f.key as any)} className={`px-4 py-2 rounded-full text-sm whitespace-nowrap transition-all ${filter === f.key ? 'bg-[#D4AF37] text-black font-medium' : 'bg-[#1a1f3d] text-gray-300 hover:bg-[#252b4d]'}`}>
            {f.label}
          </button>
        ))}
      </div>

      {filteredPrograms.length === 0 ? (
        <div className="text-center py-12">
          <GraduationCap size={48} className="mx-auto text-gray-600 mb-4" />
          <p className="text-gray-400">{filter === 'enrolled' ? 'No programs in progress' : filter === 'completed' ? 'No completed programs yet' : 'No programs available'}</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredPrograms.map(program => (
            <div key={program.id} className="relative">
              <ProgramCard program={program} enrollment={getEnrollment(program.id)} completedDays={getCompletedDays(program.id)} onClick={() => handleProgramClick(program)} />
              {isAdmin && (
                <button onClick={(e) => { e.stopPropagation(); handleEditProgram(program.id); }}
                  className="absolute top-3 right-3 p-2 bg-black/50 rounded-lg text-gray-400 hover:text-white">
                  <Settings size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {selectedProgram && (
        <ProgramDetail isOpen={detailOpen} onClose={() => setDetailOpen(false)} program={selectedProgram} enrollment={getEnrollment(selectedProgram.id)} onEnroll={() => handleEnroll(selectedProgram).then(loadData)} onPlayRitual={handlePlayRitual} onComplete={handleProgramComplete} />
      )}
      {certProgram && <ProgramCertificate isOpen={!!certProgram} onClose={() => setCertProgram(null)} program={certProgram} userName={profile?.spiritual_name || profile?.full_name || 'Djedi Practitioner'} completedAt={certDate} />}
      <RitualPlayer isOpen={playerOpen} onClose={() => setPlayerOpen(false)} ritual={selectedRitual} />
      <AdminProgramBuilder isOpen={adminOpen} onClose={() => setAdminOpen(false)} editProgramId={editProgramId} onSaved={loadData} />
    </div>
  );
};

export default ProgramsTab;
