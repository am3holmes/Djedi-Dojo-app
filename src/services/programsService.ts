import { supabase } from '@/lib/supabase';

export interface MeditationProgram {
  id: string;
  title: string;
  description: string;
  duration_days: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  category: string;
  image_url?: string;
  created_at: string;
}

export interface ProgramDay {
  id: string;
  program_id: string;
  day_number: number;
  title: string;
  description: string;
  ritual_id: string | null;
  is_rest_day: boolean;
}

export interface UserEnrollment {
  id: string;
  user_id: string;
  program_id: string;
  enrolled_at: string;
  started_at: string | null;
  completed_at: string | null;
  current_day: number;
  is_active: boolean;
}

export interface DayCompletion {
  id: string;
  enrollment_id: string;
  day_number: number;
  completed_at: string;
}

const PROGRAM_IMAGES: Record<string, string> = {
  '11111111-1111-1111-1111-111111111111': 'https://d64gsuwffb70l.cloudfront.net/692a65f11c320a7c7a5b9a74_1764708224323_d1703c5e.webp',
  '22222222-2222-2222-2222-222222222222': 'https://d64gsuwffb70l.cloudfront.net/692a65f11c320a7c7a5b9a74_1764708226198_c227f1ca.webp',
  '33333333-3333-3333-3333-333333333333': 'https://d64gsuwffb70l.cloudfront.net/692a65f11c320a7c7a5b9a74_1764708228120_92161752.webp',
  '44444444-4444-4444-4444-444444444444': 'https://d64gsuwffb70l.cloudfront.net/692a65f11c320a7c7a5b9a74_1764708230081_99d85688.webp',
  '55555555-5555-5555-5555-555555555555': 'https://d64gsuwffb70l.cloudfront.net/692a65f11c320a7c7a5b9a74_1764708232048_68647b70.webp',
};

export const CERTIFICATE_IMAGE = 'https://d64gsuwffb70l.cloudfront.net/692a65f11c320a7c7a5b9a74_1764708220012_49757631.webp';

export const fetchPrograms = async (): Promise<MeditationProgram[]> => {
  const { data, error } = await supabase.from('meditation_programs').select('*').order('duration_days');
  if (error) { console.error('Error fetching programs:', error); return []; }
  return (data || []).map(p => ({ ...p, image_url: PROGRAM_IMAGES[p.id] || p.image_url }));
};

export const fetchProgramDays = async (programId: string): Promise<ProgramDay[]> => {
  const { data, error } = await supabase.from('program_days').select('*').eq('program_id', programId).order('day_number');
  if (error) { console.error('Error fetching program days:', error); return []; }
  return data || [];
};

export const fetchUserEnrollments = async (userId: string): Promise<UserEnrollment[]> => {
  const { data, error } = await supabase.from('user_program_enrollments').select('*').eq('user_id', userId);
  if (error) { console.error('Error fetching enrollments:', error); return []; }
  return data || [];
};

export const enrollInProgram = async (userId: string, programId: string): Promise<UserEnrollment | null> => {
  const { data, error } = await supabase.from('user_program_enrollments')
    .insert({ user_id: userId, program_id: programId, started_at: new Date().toISOString() })
    .select().single();
  if (error) { console.error('Error enrolling:', error); return null; }
  return data;
};

export const fetchDayCompletions = async (enrollmentId: string): Promise<DayCompletion[]> => {
  const { data, error } = await supabase.from('program_day_completions').select('*').eq('enrollment_id', enrollmentId);
  if (error) { console.error('Error fetching completions:', error); return []; }
  return data || [];
};

export const completeDay = async (enrollmentId: string, dayNumber: number, totalDays: number): Promise<boolean> => {
  const { error } = await supabase.from('program_day_completions').insert({ enrollment_id: enrollmentId, day_number: dayNumber });
  if (error) { console.error('Error completing day:', error); return false; }
  const updates: any = { current_day: Math.min(dayNumber + 1, totalDays) };
  if (dayNumber >= totalDays) updates.completed_at = new Date().toISOString();
  await supabase.from('user_program_enrollments').update(updates).eq('id', enrollmentId);
  return true;
};

export const unenrollFromProgram = async (enrollmentId: string): Promise<boolean> => {
  const { error } = await supabase.from('user_program_enrollments').delete().eq('id', enrollmentId);
  if (error) { console.error('Error unenrolling:', error); return false; }
  return true;
};
