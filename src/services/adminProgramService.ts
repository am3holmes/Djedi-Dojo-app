import { supabase } from '@/lib/supabase';
import { MeditationProgram, ProgramDay } from './programsService';

export interface ProgramFormData {
  title: string;
  description: string;
  duration_days: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  category: string;
  image_url?: string;
}

export interface DayFormData {
  day_number: number;
  title: string;
  description: string;
  ritual_id: string | null;
  is_rest_day: boolean;
}

export const checkIsAdmin = async (userId: string): Promise<boolean> => {
  const { data } = await supabase.from('profiles').select('is_admin').eq('id', userId).single();
  return data?.is_admin || false;
};

export const createProgram = async (data: ProgramFormData): Promise<MeditationProgram | null> => {
  const { data: program, error } = await supabase.from('meditation_programs').insert(data).select().single();
  if (error) { console.error('Error creating program:', error); return null; }
  return program;
};

export const updateProgram = async (id: string, data: Partial<ProgramFormData>): Promise<boolean> => {
  const { error } = await supabase.from('meditation_programs').update(data).eq('id', id);
  if (error) { console.error('Error updating program:', error); return false; }
  return true;
};

export const deleteProgram = async (id: string): Promise<boolean> => {
  await supabase.from('program_days').delete().eq('program_id', id);
  const { error } = await supabase.from('meditation_programs').delete().eq('id', id);
  if (error) { console.error('Error deleting program:', error); return false; }
  return true;
};

export const saveProgramDays = async (programId: string, days: DayFormData[]): Promise<boolean> => {
  await supabase.from('program_days').delete().eq('program_id', programId);
  const daysWithProgramId = days.map(d => ({ ...d, program_id: programId }));
  const { error } = await supabase.from('program_days').insert(daysWithProgramId);
  if (error) { console.error('Error saving days:', error); return false; }
  return true;
};

export const fetchProgramForEdit = async (id: string): Promise<{ program: MeditationProgram; days: ProgramDay[] } | null> => {
  const { data: program } = await supabase.from('meditation_programs').select('*').eq('id', id).single();
  if (!program) return null;
  const { data: days } = await supabase.from('program_days').select('*').eq('program_id', id).order('day_number');
  return { program, days: days || [] };
};
