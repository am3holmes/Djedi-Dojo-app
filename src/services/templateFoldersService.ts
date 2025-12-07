import { supabase } from '@/lib/supabase';

export interface TemplateFolder {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export const fetchTemplateFolders = async (): Promise<TemplateFolder[]> => {
  const { data, error } = await supabase
    .from('template_folders')
    .select('*')
    .order('name', { ascending: true });

  if (error) {
    console.error('Error fetching folders:', error);
    return [];
  }

  return (data || []).map(f => ({
    id: f.id,
    name: f.name,
    color: f.color || 'slate',
    createdAt: f.created_at,
  }));
};

export const createTemplateFolder = async (name: string, color = 'slate'): Promise<{ success: boolean; folder?: TemplateFolder; error?: string }> => {
  const { data, error } = await supabase
    .from('template_folders')
    .insert({ name, color })
    .select()
    .single();

  if (error) {
    console.error('Error creating folder:', error);
    return { success: false, error: error.message };
  }

  return {
    success: true,
    folder: { id: data.id, name: data.name, color: data.color, createdAt: data.created_at }
  };
};

export const updateTemplateFolder = async (id: string, name: string, color?: string): Promise<{ success: boolean }> => {
  const updates: Record<string, string> = { name };
  if (color) updates.color = color;

  const { error } = await supabase
    .from('template_folders')
    .update(updates)
    .eq('id', id);

  return { success: !error };
};

export const deleteTemplateFolder = async (id: string): Promise<{ success: boolean }> => {
  const { error } = await supabase
    .from('template_folders')
    .delete()
    .eq('id', id);

  return { success: !error };
};

export const moveTemplateToFolder = async (templateId: string, folderId: string | null): Promise<{ success: boolean }> => {
  const realId = templateId.replace('custom-', '');
  const { error } = await supabase
    .from('custom_report_templates')
    .update({ folder_id: folderId })
    .eq('id', realId);

  return { success: !error };
};
