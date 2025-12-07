import { supabase } from '@/lib/supabase';

export interface UserWithStats {
  id: string;
  email: string;
  full_name: string | null;
  spiritual_name: string | null;
  avatar_url: string | null;
  is_admin: boolean;
  current_streak: number;
  longest_streak: number;
  total_rituals_completed: number;
  total_ritual_minutes: number;
  total_check_ins: number;
  total_journal_entries: number;
  created_at: string;
  programs_enrolled?: number;
  programs_completed?: number;
}

export async function fetchAllUsers(): Promise<UserWithStats[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching users:', error);
    return [];
  }

  const usersWithStats = await Promise.all(
    (data || []).map(async (user) => {
      const { data: enrollments } = await supabase
        .from('user_program_enrollments')
        .select('id, completed_at')
        .eq('user_id', user.id);

      return {
        ...user,
        programs_enrolled: enrollments?.length || 0,
        programs_completed: enrollments?.filter(e => e.completed_at).length || 0,
      };
    })
  );

  return usersWithStats;
}

export async function toggleUserAdmin(userId: string, isAdmin: boolean): Promise<boolean> {
  const { error } = await supabase
    .from('profiles')
    .update({ is_admin: isAdmin })
    .eq('id', userId);

  if (error) {
    console.error('Error updating admin status:', error);
    return false;
  }
  return true;
}

export async function checkIfAnyAdminExists(): Promise<boolean> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id')
    .eq('is_admin', true)
    .limit(1);

  if (error) {
    console.error('Error checking for admins:', error);
    return true;
  }

  return (data?.length || 0) > 0;
}

export async function promoteToFirstAdmin(userId: string): Promise<boolean> {
  const adminExists = await checkIfAnyAdminExists();
  if (adminExists) {
    console.error('An admin already exists');
    return false;
  }

  const { error } = await supabase
    .from('profiles')
    .update({ is_admin: true })
    .eq('id', userId);

  if (error) {
    console.error('Error promoting to admin:', error);
    return false;
  }
  return true;
}
