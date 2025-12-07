// Curated royalty-free ambient meditation background tracks from Archive.org
// All tracks are Creative Commons / Public Domain licensed

export type TrackMood = 'calm' | 'mystical' | 'nature' | 'cosmic' | 'healing';

export interface AmbientTrack {
  id: string;
  name: string;
  description: string;
  url: string;
  duration: string;
  durationSeconds: number;
  mood: TrackMood;
  source: string;
}

export const MOOD_LABELS: Record<TrackMood, string> = {
  calm: 'Calm & Peaceful',
  mystical: 'Mystical & Sacred',
  nature: 'Nature Sounds',
  cosmic: 'Cosmic & Ethereal',
  healing: 'Healing & Restorative',
};

export const MOOD_COLORS: Record<TrackMood, string> = {
  calm: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  mystical: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  nature: 'bg-green-500/20 text-green-300 border-green-500/30',
  cosmic: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
  healing: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
};

// Archive.org base URL pattern: https://archive.org/download/[collection]/[filename].mp3
const ARCHIVE_BASE = 'https://archive.org/download';

export const ambientTracks: AmbientTrack[] = [
  // CALM tracks
  {
    id: 'soft-piano',
    name: 'Soft Piano',
    description: 'Gentle piano melodies for deep relaxation',
    url: `${ARCHIVE_BASE}/meditation-music-for-focus/Soft%20Piano%20Music.mp3`,
    duration: '2:00:31',
    durationSeconds: 7231,
    mood: 'calm',
    source: 'Archive.org',
  },
  {
    id: 'meditation-focus',
    name: 'Meditation Focus',
    description: 'Ambient soundscape for concentration',
    url: `${ARCHIVE_BASE}/meditation-music-for-focus/Meditation%20Music%20for%20Focus.mp3`,
    duration: '5:26:53',
    durationSeconds: 19613,
    mood: 'calm',
    source: 'Archive.org',
  },
  // NATURE tracks
  {
    id: 'rainforest',
    name: 'Rainforest Ambience',
    description: 'Bubbling river, birds, insects from South America',
    url: `${ARCHIVE_BASE}/relaxingsounds/Rainforest%205h%20Bubbling%20River%20Falls(gentle)%2CBirds%2CInsects%2CAnimals-Daytime%2CSouth%20America.mp3`,
    duration: '5:00:38',
    durationSeconds: 18038,
    mood: 'nature',
    source: 'Archive.org',
  },
  {
    id: 'ocean-waves',
    name: 'Ocean Waves',
    description: 'Gentle beach waves at sunset',
    url: `${ARCHIVE_BASE}/relaxingsounds/Waves%201%2010h%20Beach-Sunset%20into%20Night.mp3`,
    duration: '10:00:30',
    durationSeconds: 36030,
    mood: 'nature',
    source: 'Archive.org',
  },
  {
    id: 'gentle-rain',
    name: 'Gentle Rain',
    description: 'Light rain with soft distant thunder',
    url: `${ARCHIVE_BASE}/relaxingsounds/Rain%204%20(Med.-Light)%2010h%20LowGentleThunder-Overcast%20Day.mp3`,
    duration: '10:00:43',
    durationSeconds: 36043,
    mood: 'nature',
    source: 'Archive.org',
  },
  // MYSTICAL tracks
  {
    id: 'crackling-fire',
    name: 'Sacred Fire',
    description: 'Crackling campfire with night sounds',
    url: `${ARCHIVE_BASE}/relaxingsounds/FIRE%201%2010h%20CracklingCampfire%2CCrickets%2CRainOrRiver-Night.mp3`,
    duration: '10:00:00',
    durationSeconds: 36000,
    mood: 'mystical',
    source: 'Archive.org',
  },
  {
    id: 'thunder-storm',
    name: 'Thunder Ceremony',
    description: 'Powerful thunder with rain and wind',
    url: `${ARCHIVE_BASE}/relaxingsounds/Thunder%202%205h%20LowRumbling%2CWindHowls%2CRain.mp3`,
    duration: '5:14:13',
    durationSeconds: 18853,
    mood: 'mystical',
    source: 'Archive.org',
  },
  // COSMIC tracks
  {
    id: 'deep-brain',
    name: 'Deep Brain Waves',
    description: 'Binaural beats for altered states',
    url: `${ARCHIVE_BASE}/meditation-music-for-focus/Deep%20Brain%20Stimulation%20Music.mp3`,
    duration: '1:00:04',
    durationSeconds: 3604,
    mood: 'cosmic',
    source: 'Archive.org',
  },
  {
    id: 'arctic-wind',
    name: 'Cosmic Void',
    description: 'Arctic wind creating vast space',
    url: `${ARCHIVE_BASE}/relaxingsounds/Wind%202%2010h%20Blizzard-Arctic%20Night.mp3`,
    duration: '10:00:01',
    durationSeconds: 36001,
    mood: 'cosmic',
    source: 'Archive.org',
  },
  // HEALING tracks
  {
    id: 'night-crickets',
    name: 'Night Healing',
    description: 'Crickets and frogs with gentle owls',
    url: `${ARCHIVE_BASE}/relaxingsounds/Crickets%20%26%20Frogs%206h%20Owls%2CLite%20Rain%20Drips-Night.mp3`,
    duration: '6:01:53',
    durationSeconds: 21713,
    mood: 'healing',
    source: 'Archive.org',
  },
  {
    id: 'snowfall',
    name: 'Winter Stillness',
    description: 'Gentle snowfall in a quiet forest',
    url: `${ARCHIVE_BASE}/relaxingsounds/Snowfall%20%26%20Wind(Lite)%2010h%20Dusk%20into%20Night-Forest.mp3`,
    duration: '10:00:00',
    durationSeconds: 36000,
    mood: 'healing',
    source: 'Archive.org',
  },
];

export function getTrackById(id: string): AmbientTrack | undefined {
  return ambientTracks.find((t) => t.id === id);
}

export function getTracksByMood(mood: TrackMood): AmbientTrack[] {
  return ambientTracks.filter((t) => t.mood === mood);
}

export function getAllMoods(): TrackMood[] {
  return ['calm', 'mystical', 'nature', 'cosmic', 'healing'];
}

export function isTrackAvailable(track: AmbientTrack): boolean {
  return track.url.length > 0;
}
