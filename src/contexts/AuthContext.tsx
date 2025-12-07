import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { syncLocalFavoritesToCloud } from '@/services/favoritesService';
import { syncLocalRemindersToCloud } from '@/services/remindersService';
import { syncPresetsWithCloud } from '@/services/presetConflictResolver';
import { presetOfflineSyncManager } from '@/services/presetOfflineSyncService';

interface Profile {
  id: string;
  email: string;

  full_name: string | null;
  spiritual_name: string | null;
  avatar_url: string | null;
  current_streak: number;
  longest_streak: number;
  total_rituals_completed: number;
  total_ritual_minutes: number;
  total_check_ins: number;
  total_journal_entries: number;
  last_check_in_date: string | null;
  is_admin?: boolean;
}


interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName?: string) => Promise<any>;
  signIn: (email: string, password: string) => Promise<any>;
  signInWithGoogle: () => Promise<any>;
  signInWithApple: () => Promise<any>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
  refreshProfile: () => Promise<void>;
  resetPassword: (email: string) => Promise<any>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (userId: string) => {
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (data) {
      setProfile(data);
    } else if (error && error.code === 'PGRST116') {
      const { data: userData } = await supabase.auth.getUser();
      const newProfile = {
        id: userId,
        email: userData.user?.email || '',
        full_name: userData.user?.user_metadata?.full_name || null,
        current_streak: 0, longest_streak: 0,
        total_check_ins: 0, total_journal_entries: 0,
        total_rituals_completed: 0, total_ritual_minutes: 0,
      };
      await supabase.from('profiles').insert(newProfile);
      setProfile(newProfile as Profile);
    }
  };

  const syncLocalData = async (userId: string) => {
    // Store userId for auto-sync feature
    localStorage.setItem('djedi_user_id', userId);
    
    const localCheckIns = JSON.parse(localStorage.getItem('djedi-checkins') || '[]');
    const localJournals = JSON.parse(localStorage.getItem('djedi-journal') || '[]');
    
    for (const c of localCheckIns) {
      await supabase.from('check_ins').insert({
        user_id: userId, energy_level: c.energy, body_sensations: c.bodyAreas,
        emotion: c.emotion, iam_statement: c.iamStatement, created_at: c.date
      });
    }
    for (const j of localJournals) {
      await supabase.from('journal_entries').insert({
        user_id: userId, content: j.content, prompt: j.prompt, created_at: j.date
      });
    }
    if (localCheckIns.length || localJournals.length) {
      localStorage.removeItem('djedi-checkins');
      localStorage.removeItem('djedi-journal');
      await supabase.from('profiles').update({
        total_check_ins: localCheckIns.length,
        total_journal_entries: localJournals.length,
      }).eq('id', userId);
    }
    await syncLocalFavoritesToCloud(userId);
    await syncLocalRemindersToCloud(userId);
    
    // Sync any queued offline preset changes first
    const queuedChanges = presetOfflineSyncManager.getQueue();
    if (queuedChanges.length > 0) {
      console.log(`Processing ${queuedChanges.length} queued preset changes...`);
      await presetOfflineSyncManager.syncAll(userId);
    }
    
    // Sync filter presets with cloud
    try {
      const result = await syncPresetsWithCloud(userId);
      console.log(`Filter presets synced: ${result.syncedCount} synced, ${result.conflictsResolved} conflicts resolved`);
    } catch (e) {
      console.error('Failed to sync filter presets:', e);
    }
  };




  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
        syncLocalData(session.user.id);
      }
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
        if (_event === 'SIGNED_IN') syncLocalData(session.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const value: AuthContextType = {
    user, session, profile, loading,
    signUp: (email, password, fullName) => supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } }),
    signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
    signInWithGoogle: () => supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } }),
    signInWithApple: () => supabase.auth.signInWithOAuth({ provider: 'apple', options: { redirectTo: window.location.origin } }),
    signOut: async () => { await supabase.auth.signOut(); setProfile(null); },
    updateProfile: async (updates) => {
      if (!user) return;
      await supabase.from('profiles').update(updates).eq('id', user.id);
      await fetchProfile(user.id);
    },
    refreshProfile: async () => { if (user) await fetchProfile(user.id); },
    resetPassword: (email) => supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` }),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
