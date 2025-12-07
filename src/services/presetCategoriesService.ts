import { supabase } from '@/lib/supabase';

export interface PresetCategory {
  id: string;
  user_id: string;
  name: string;
  color: string;
  icon: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface CreateCategoryParams {
  user_id: string;
  name: string;
  color?: string;
  icon?: string;
}

export interface UpdateCategoryParams {
  name?: string;
  color?: string;
  icon?: string;
  sort_order?: number;
}

// Available category colors
export const CATEGORY_COLORS = [
  { id: 'gray', value: '#6B7280', name: 'Gray' },
  { id: 'red', value: '#EF4444', name: 'Red' },
  { id: 'orange', value: '#F97316', name: 'Orange' },
  { id: 'amber', value: '#F59E0B', name: 'Amber' },
  { id: 'yellow', value: '#EAB308', name: 'Yellow' },
  { id: 'lime', value: '#84CC16', name: 'Lime' },
  { id: 'green', value: '#22C55E', name: 'Green' },
  { id: 'emerald', value: '#10B981', name: 'Emerald' },
  { id: 'teal', value: '#14B8A6', name: 'Teal' },
  { id: 'cyan', value: '#06B6D4', name: 'Cyan' },
  { id: 'sky', value: '#0EA5E9', name: 'Sky' },
  { id: 'blue', value: '#3B82F6', name: 'Blue' },
  { id: 'indigo', value: '#6366F1', name: 'Indigo' },
  { id: 'violet', value: '#8B5CF6', name: 'Violet' },
  { id: 'purple', value: '#A855F7', name: 'Purple' },
  { id: 'fuchsia', value: '#D946EF', name: 'Fuchsia' },
  { id: 'pink', value: '#EC4899', name: 'Pink' },
  { id: 'rose', value: '#F43F5E', name: 'Rose' },
];

// Available category icons
export const CATEGORY_ICONS = [
  { id: 'folder', name: 'Folder' },
  { id: 'calendar', name: 'Calendar' },
  { id: 'clock', name: 'Clock' },
  { id: 'chart', name: 'Chart' },
  { id: 'file', name: 'File' },
  { id: 'star', name: 'Star' },
  { id: 'flag', name: 'Flag' },
  { id: 'tag', name: 'Tag' },
  { id: 'briefcase', name: 'Briefcase' },
  { id: 'archive', name: 'Archive' },
  { id: 'bookmark', name: 'Bookmark' },
  { id: 'heart', name: 'Heart' },
];

// Get all categories for a user
export async function getPresetCategories(userId: string): Promise<PresetCategory[]> {
  const { data, error } = await supabase
    .from('dst_preset_categories')
    .select('*')
    .eq('user_id', userId)
    .order('sort_order')
    .order('name');
  
  if (error) {
    console.error('Error fetching preset categories:', error);
    return [];
  }
  
  return data || [];
}

// Create a new category
export async function createPresetCategory(params: CreateCategoryParams): Promise<PresetCategory | null> {
  // Get the highest sort_order
  const { data: existing } = await supabase
    .from('dst_preset_categories')
    .select('sort_order')
    .eq('user_id', params.user_id)
    .order('sort_order', { ascending: false })
    .limit(1);
  
  const nextSortOrder = existing && existing.length > 0 ? existing[0].sort_order + 1 : 0;
  
  const { data, error } = await supabase
    .from('dst_preset_categories')
    .insert({
      user_id: params.user_id,
      name: params.name,
      color: params.color || '#6B7280',
      icon: params.icon || 'folder',
      sort_order: nextSortOrder
    })
    .select()
    .single();
  
  if (error) {
    console.error('Error creating preset category:', error);
    return null;
  }
  
  return data;
}

// Update a category
export async function updatePresetCategory(categoryId: string, params: UpdateCategoryParams): Promise<boolean> {
  const { error } = await supabase
    .from('dst_preset_categories')
    .update({
      ...params,
      updated_at: new Date().toISOString()
    })
    .eq('id', categoryId);
  
  if (error) {
    console.error('Error updating preset category:', error);
    return false;
  }
  
  return true;
}

// Delete a category
export async function deletePresetCategory(categoryId: string): Promise<boolean> {
  // First, unassign all presets from this category
  await supabase
    .from('dst_export_filter_presets')
    .update({ category_id: null })
    .eq('category_id', categoryId);
  
  const { error } = await supabase
    .from('dst_preset_categories')
    .delete()
    .eq('id', categoryId);
  
  if (error) {
    console.error('Error deleting preset category:', error);
    return false;
  }
  
  return true;
}

// Assign a preset to a category
export async function assignPresetToCategory(presetId: string, categoryId: string | null): Promise<boolean> {
  const { error } = await supabase
    .from('dst_export_filter_presets')
    .update({ 
      category_id: categoryId,
      updated_at: new Date().toISOString()
    })
    .eq('id', presetId);
  
  if (error) {
    console.error('Error assigning preset to category:', error);
    return false;
  }
  
  return true;
}

// Reorder categories - batch update for better performance
export async function reorderCategories(categoryIds: string[]): Promise<boolean> {
  try {
    // Use Promise.all for parallel updates
    const updates = categoryIds.map((id, index) => 
      supabase
        .from('dst_preset_categories')
        .update({ 
          sort_order: index,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
    );
    
    const results = await Promise.all(updates);
    const hasError = results.some(result => result.error);
    
    if (hasError) {
      console.error('Error reordering some categories');
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Error reordering categories:', error);
    return false;
  }
}


// Get presets count by category
export async function getPresetsCountByCategory(userId: string): Promise<Record<string, number>> {
  const { data, error } = await supabase
    .from('dst_export_filter_presets')
    .select('category_id')
    .eq('user_id', userId);
  
  if (error) {
    console.error('Error fetching presets count:', error);
    return {};
  }
  
  const counts: Record<string, number> = { uncategorized: 0 };
  
  (data || []).forEach(preset => {
    if (preset.category_id) {
      counts[preset.category_id] = (counts[preset.category_id] || 0) + 1;
    } else {
      counts.uncategorized++;
    }
  });
  
  return counts;
}
