import { supabase } from '@/lib/supabase';

export interface UserTrack {
  id: string;
  name: string;
  fileName: string;
  url: string;
  size: number;
  duration?: number;
  uploadedAt: string;
  mimeType: string;
}

const BUCKET_NAME = 'user-ambient-tracks';
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
const ALLOWED_TYPES = ['audio/mpeg', 'audio/wav', 'audio/mp3', 'audio/x-wav'];
const ALLOWED_EXTENSIONS = ['.mp3', '.wav'];

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateAudioFile(file: File): ValidationResult {
  const ext = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return { valid: false, error: 'Only MP3 and WAV files are allowed' };
  }
  if (!ALLOWED_TYPES.includes(file.type) && file.type !== '') {
    return { valid: false, error: 'Invalid audio file type' };
  }
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: `File too large. Max size is 50MB (${(file.size / 1024 / 1024).toFixed(1)}MB)` };
  }
  return { valid: true };
}

export async function detectAudioDuration(file: File): Promise<number | undefined> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
    const duration = audioBuffer.duration;
    await audioContext.close();
    return duration;
  } catch (err) {
    console.warn('Could not detect audio duration:', err);
    return undefined;
  }
}

export async function uploadUserTrack(
  file: File,
  onProgress?: (progress: number, status?: string) => void
): Promise<{ success: boolean; track?: UserTrack; error?: string }> {
  const validation = validateAudioFile(file);
  if (!validation.valid) {
    return { success: false, error: validation.error };
  }

  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const ext = file.name.slice(file.name.lastIndexOf('.'));
  const storagePath = `tracks/${id}${ext}`;

  try {
    onProgress?.(5, 'Analyzing audio...');
    const duration = await detectAudioDuration(file);
    
    onProgress?.(20, 'Uploading...');
    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(storagePath, file, { cacheControl: '3600', upsert: false });

    if (uploadError) throw uploadError;
    onProgress?.(90, 'Finalizing...');

    const { data: urlData } = supabase.storage.from(BUCKET_NAME).getPublicUrl(storagePath);
    onProgress?.(100, 'Complete!');

    const track: UserTrack = {
      id, name: file.name.replace(/\.[^/.]+$/, ''), fileName: file.name,
      url: urlData.publicUrl, size: file.size, duration,
      uploadedAt: new Date().toISOString(), mimeType: file.type,
    };

    saveTrackToLocal(track);
    return { success: true, track };
  } catch (err: any) {
    return { success: false, error: err.message || 'Upload failed' };
  }
}

export async function deleteUserTrack(track: UserTrack): Promise<{ success: boolean; error?: string }> {
  try {
    const path = `tracks/${track.id}${track.fileName.slice(track.fileName.lastIndexOf('.'))}`;
    const { error } = await supabase.storage.from(BUCKET_NAME).remove([path]);
    if (error) throw error;
    removeTrackFromLocal(track.id);
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

const STORAGE_KEY = 'djedi-user-ambient-tracks';

export function getUserTracks(): UserTrack[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
}

function saveTrackToLocal(track: UserTrack) {
  const tracks = getUserTracks();
  tracks.push(track);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tracks));
}

function removeTrackFromLocal(id: string) {
  const tracks = getUserTracks().filter((t) => t.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tracks));
}

export function renameUserTrack(id: string, newName: string) {
  const tracks = getUserTracks().map((t) => (t.id === id ? { ...t, name: newName } : t));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tracks));
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDuration(seconds: number | undefined): string {
  if (seconds === undefined) return '--:--';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
