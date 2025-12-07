import { supabase } from '@/lib/supabase';

const LOCAL_STORAGE_KEY = 'djedi-favorites';

export interface UserFavorite {
  id: string;
  user_id: string;
  ritual_id: string;
  created_at: string;
}

// Get favorites from local storage (for non-authenticated users)
export const getLocalFavorites = (): string[] => {
  const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
};

// Save favorites to local storage
export const setLocalFavorites = (ritualIds: string[]): void => {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(ritualIds));
};

// Fetch user favorites from Supabase
export const fetchFavorites = async (userId: string): Promise<string[]> => {
  const { data, error } = await supabase
    .from('user_favorites')
    .select('ritual_id')
    .eq('user_id', userId);

  if (error) {
    console.error('Error fetching favorites:', error);
    return [];
  }

  return data?.map(f => f.ritual_id) || [];
};

// Add a ritual to favorites
export const addFavorite = async (userId: string | null, ritualId: string): Promise<boolean> => {
  if (!userId) {
    const local = getLocalFavorites();
    if (!local.includes(ritualId)) {
      setLocalFavorites([...local, ritualId]);
    }
    return true;
  }

  const { error } = await supabase
    .from('user_favorites')
    .insert({ user_id: userId, ritual_id: ritualId });

  if (error && error.code !== '23505') { // Ignore duplicate key error
    console.error('Error adding favorite:', error);
    return false;
  }
  return true;
};

// Remove a ritual from favorites
export const removeFavorite = async (userId: string | null, ritualId: string): Promise<boolean> => {
  if (!userId) {
    const local = getLocalFavorites();
    setLocalFavorites(local.filter(id => id !== ritualId));
    return true;
  }

  const { error } = await supabase
    .from('user_favorites')
    .delete()
    .eq('user_id', userId)
    .eq('ritual_id', ritualId);

  if (error) {
    console.error('Error removing favorite:', error);
    return false;
  }
  return true;
};

// Sync local favorites to Supabase when user logs in
export const syncLocalFavoritesToCloud = async (userId: string): Promise<void> => {
  const localFavorites = getLocalFavorites();
  if (localFavorites.length === 0) return;

  for (const ritualId of localFavorites) {
    await supabase
      .from('user_favorites')
      .upsert({ user_id: userId, ritual_id: ritualId }, { onConflict: 'user_id,ritual_id' });
  }

  // Clear local storage after sync
  localStorage.removeItem(LOCAL_STORAGE_KEY);
};

// Toggle favorite status
export const toggleFavorite = async (
  userId: string | null,
  ritualId: string,
  isFavorite: boolean
): Promise<boolean> => {
  if (isFavorite) {
    return removeFavorite(userId, ritualId);
  } else {
    return addFavorite(userId, ritualId);
  }
};
