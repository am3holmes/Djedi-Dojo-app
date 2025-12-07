export interface RitualStatus {
  id: string;
  title: string;
  status: 'idle' | 'generating' | 'mixing' | 'uploading' | 'complete' | 'error';
  error?: string;
  publicUrl?: string;
}

export interface MusicSettings {
  enabled: boolean;
  selectedTrackId: string | null;
  customTrackUrl: string;
  volume: number; // 0-1
  isUserTrack: boolean;
  userTrackUrl: string;
}


export const ritualInfo: { id: string; title: string }[] = [
  { id: '1', title: 'Morning Alignment' },
  { id: '2', title: 'Breath of the Djedi' },
  { id: '3', title: 'Return to Center' },
  { id: '4', title: 'Cutting Cords & Returning Energy' },
  { id: '5', title: 'Strengthening Your Auric Shield' },
  { id: '6', title: 'Meeting Your Shadow' },
  { id: '7', title: 'Evening Release Ritual' },
  { id: '8', title: 'Heart Coherence Meditation' },
  { id: '9', title: 'Ancestral Protection Call' },
];
