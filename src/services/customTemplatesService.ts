import { supabase } from '@/lib/supabase';
import { MetricType } from '@/services/analyticsExportService';

export interface CustomTemplate {
  id: string;
  name: string;
  description: string;
  metrics: MetricType[];
  frequency: 'daily' | 'weekly' | 'monthly';
  format: 'csv' | 'pdf';
  color: string;
  suggestedName: string;
  createdAt: string;
  folderId: string | null;
  isCustom: true;
}

export interface CreateTemplateInput {
  name: string;
  description: string;
  metrics: MetricType[];
  frequency: 'daily' | 'weekly' | 'monthly';
  format: 'csv' | 'pdf';
  color?: string;
  suggestedName?: string;
  folderId?: string | null;
}

export interface UpdateTemplateInput extends CreateTemplateInput {
  id: string;
}

const COLORS = ['slate', 'cyan', 'indigo', 'pink', 'teal', 'violet'];

export const fetchCustomTemplates = async (): Promise<CustomTemplate[]> => {
  const { data, error } = await supabase
    .from('custom_report_templates')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching custom templates:', error);
    return [];
  }

  return (data || []).map(t => ({
    id: `custom-${t.id}`,
    name: t.name,
    description: t.description || '',
    metrics: t.metrics as MetricType[],
    frequency: t.frequency,
    format: t.format,
    color: t.color || 'slate',
    suggestedName: t.suggested_name || t.name,
    createdAt: t.created_at,
    folderId: t.folder_id || null,
    isCustom: true as const,
  }));
};


export const createCustomTemplate = async (input: CreateTemplateInput): Promise<{ success: boolean; error?: string; template?: CustomTemplate }> => {
  const color = input.color || COLORS[Math.floor(Math.random() * COLORS.length)];
  
  const { data, error } = await supabase
    .from('custom_report_templates')
    .insert({
      name: input.name,
      description: input.description,
      metrics: input.metrics,
      frequency: input.frequency,
      format: input.format,
      color,
      suggested_name: input.suggestedName || input.name,
      folder_id: input.folderId || null,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating custom template:', error);
    return { success: false, error: error.message };
  }

  const template: CustomTemplate = {
    id: `custom-${data.id}`,
    name: data.name,
    description: data.description || '',
    metrics: data.metrics as MetricType[],
    frequency: data.frequency,
    format: data.format,
    color: data.color || 'slate',
    suggestedName: data.suggested_name || data.name,
    createdAt: data.created_at,
    folderId: data.folder_id || null,
    isCustom: true,
  };

  return { success: true, template };
};


export const updateCustomTemplate = async (input: UpdateTemplateInput): Promise<{ success: boolean; error?: string }> => {
  const realId = input.id.replace('custom-', '');
  
  const { error } = await supabase
    .from('custom_report_templates')
    .update({
      name: input.name,
      description: input.description,
      metrics: input.metrics,
      frequency: input.frequency,
      format: input.format,
      color: input.color,
      suggested_name: input.suggestedName || input.name,
      folder_id: input.folderId,
    })
    .eq('id', realId);

  if (error) {
    console.error('Error updating custom template:', error);
    return { success: false, error: error.message };
  }

  return { success: true };
};


export const deleteCustomTemplate = async (id: string): Promise<{ success: boolean }> => {
  const realId = id.replace('custom-', '');
  const { error } = await supabase
    .from('custom_report_templates')
    .delete()
    .eq('id', realId);

  return { success: !error };
};

export interface DuplicateTemplateInput {
  name: string;
  description: string;
  metrics: MetricType[];
  frequency: 'daily' | 'weekly' | 'monthly';
  format: 'csv' | 'pdf';
  color?: string;
}

export const duplicateTemplate = async (input: DuplicateTemplateInput): Promise<{ success: boolean; error?: string; template?: CustomTemplate }> => {
  const copyName = input.name.endsWith('(Copy)') ? input.name : `${input.name} (Copy)`;
  return createCustomTemplate({
    name: copyName,
    description: input.description,
    metrics: input.metrics,
    frequency: input.frequency,
    format: input.format,
    color: input.color,
    suggestedName: copyName,
  });
};
