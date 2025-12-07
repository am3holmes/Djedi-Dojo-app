export interface Ritual {
  id: string;
  title: string;
  description: string;
  duration: string;
  durationSeconds: number;
  category: 'Coherence' | 'Protection' | 'Shadow & Integration';
  audioUrl?: string;
  hasBreathwork: boolean;
  breathPattern?: { inhale: number; hold: number; exhale: number };
}

// Base URL for Supabase storage - audio files should be uploaded here
const AUDIO_BASE = 'https://apidpctttbnygrksdvcf.supabase.co/storage/v1/object/public/ritual-audio';

export const rituals: Ritual[] = [
  {
    id: '1',
    title: 'Morning Alignment',
    description: 'Start your day grounded in presence and intention.',
    duration: '7 min',
    durationSeconds: 420,
    category: 'Coherence',
    audioUrl: `${AUDIO_BASE}/morning-alignment.mp3`,
    hasBreathwork: true,
    breathPattern: { inhale: 4, hold: 4, exhale: 4 },
  },
  {
    id: '2',
    title: 'Breath of the Djedi',
    description: 'A short breathwork practice to activate your inner power.',
    duration: '5 min',
    durationSeconds: 300,
    category: 'Coherence',
    audioUrl: `${AUDIO_BASE}/breath-of-djedi.mp3`,
    hasBreathwork: true,
    breathPattern: { inhale: 4, hold: 7, exhale: 8 },
  },
  {
    id: '3',
    title: 'Return to Center',
    description: 'Quick reset when you feel scattered or overwhelmed.',
    duration: '3 min',
    durationSeconds: 180,
    category: 'Coherence',
    audioUrl: `${AUDIO_BASE}/return-to-center.mp3`,
    hasBreathwork: true,
    breathPattern: { inhale: 3, hold: 3, exhale: 6 },
  },
  {
    id: '4',
    title: 'Cutting Cords & Returning Energy',
    description: 'Release energetic attachments that drain your vitality.',
    duration: '10 min',
    durationSeconds: 600,
    category: 'Protection',
    audioUrl: `${AUDIO_BASE}/cutting-cords.mp3`,
    hasBreathwork: false,
  },
  {
    id: '5',
    title: 'Strengthening Your Auric Shield',
    description: 'Build and fortify your energetic boundaries.',
    duration: '8 min',
    durationSeconds: 480,
    category: 'Protection',
    audioUrl: `${AUDIO_BASE}/auric-shield.mp3`,
    hasBreathwork: true,
    breathPattern: { inhale: 5, hold: 5, exhale: 5 },
  },
  {
    id: '6',
    title: 'Meeting Your Shadow',
    description: 'A gentle practice for integrating hidden aspects of self.',
    duration: '12 min',
    durationSeconds: 720,
    category: 'Shadow & Integration',
    audioUrl: `${AUDIO_BASE}/shadow-work.mp3`,
    hasBreathwork: false,
  },
  {
    id: '7',
    title: 'Evening Release Ritual',
    description: 'Let go of the day and prepare for restorative rest.',
    duration: '8 min',
    durationSeconds: 480,
    category: 'Shadow & Integration',
    audioUrl: `${AUDIO_BASE}/evening-release.mp3`,
    hasBreathwork: true,
    breathPattern: { inhale: 4, hold: 4, exhale: 8 },
  },
  {
    id: '8',
    title: 'Heart Coherence Meditation',
    description: 'Align your heart rhythm with universal love frequency.',
    duration: '6 min',
    durationSeconds: 360,
    category: 'Coherence',
    audioUrl: `${AUDIO_BASE}/heart-coherence.mp3`,
    hasBreathwork: true,
    breathPattern: { inhale: 5, hold: 0, exhale: 5 },
  },
  {
    id: '9',
    title: 'Ancestral Protection Call',
    description: 'Invoke the wisdom and protection of your lineage.',
    duration: '9 min',
    durationSeconds: 540,
    category: 'Protection',
    audioUrl: `${AUDIO_BASE}/ancestral-call.mp3`,
    hasBreathwork: false,
  },
];

export const categories = ['All', 'Coherence', 'Protection', 'Shadow & Integration'] as const;
