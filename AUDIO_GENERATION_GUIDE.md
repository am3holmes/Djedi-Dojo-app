# Djedi Dojo Audio Generation Guide

## Overview
Generate professional guided meditation audio with optional ambient background music.

## In-App Audio Generator

### Features
- Direct ElevenLabs API integration from browser
- **Curated ambient track library** with 11 royalty-free tracks
- **User track uploads** - upload your own MP3/WAV files (max 50MB)
- **10-second track preview** before selection
- **Background music mixing** with adjustable volume
- Automatic upload to Supabase storage
- Progress tracking for all 9 rituals

### How to Use:
1. Sign in to the app
2. Go to Profile tab → Admin Tools
3. Enter your ElevenLabs API key
4. (Optional) Enable background music:
   - Toggle "Background Music" on
   - **Library Mode**: Select from curated tracks or your uploads
   - **Custom URL Mode**: Enter your own track URL
   - Click play button to preview any track (10 seconds)
   - Adjust volume slider (recommended: 20-30%)
5. Click "Generate All" or generate individual rituals

## User Track Uploads

### Uploading Your Own Tracks
1. Enable "Background Music" in the generator
2. Open the track selector dropdown
3. Find the "My Uploads" section with upload area
4. Drag & drop or click to browse for files
5. Wait for upload to complete (includes audio analysis)

### File Requirements
- **Formats**: MP3 or WAV only
- **Max Size**: 50MB per file
- **Storage**: Supabase `user-ambient-tracks` bucket

### Automatic Duration Detection
- Uses Web Audio API to decode and analyze uploaded files
- Duration displayed in mm:ss format alongside file size
- Helps choose appropriate length tracks for meditations
- Falls back gracefully if detection fails
### Waveform Visualization
- Real-time frequency visualization during track preview
- Uses Web Audio API AnalyserNode for frequency data
- Animated bars with gradient coloring (cyan → purple → amber)
- Progress bar shows current position in 10-second preview
- Only displays for user-uploaded tracks during playback

### Managing Uploaded Tracks
- **Preview**: Click play button for 10-second sample with waveform
- **Rename**: Click pencil icon to edit track name
- **Delete**: Click trash icon to remove track
- **Info displayed**: File size + duration (e.g., "4.2 MB • 3:45")
- Tracks persist in browser localStorage for quick access


## Ambient Track Library

### Mood Categories
| Mood | Description | Tracks |
|------|-------------|--------|
| **Calm** | Peaceful, gentle sounds | Soft Piano, Meditation Focus |
| **Nature** | Environmental soundscapes | Rainforest, Ocean Waves, Gentle Rain |
| **Mystical** | Sacred, ceremonial sounds | Sacred Fire, Thunder Ceremony |
| **Cosmic** | Ethereal, space-like | Deep Brain Waves, Cosmic Void |
| **Healing** | Restorative frequencies | Night Healing, Winter Stillness |

### Track Sources
All library tracks from Archive.org (Creative Commons / Public Domain)

## Background Music Mixing

### How It Works
1. Generate voice narration via ElevenLabs
2. Fetch background music from selected track/upload/URL
3. Mix both tracks with configurable volumes
4. Apply fade-in/fade-out to music
5. Export as WAV file for upload

### Technical Details
- Voice: 100% volume (configurable)
- Music: 25% volume default (configurable 0-50%)
- Fade in: 3 seconds | Fade out: 5 seconds
- Output: WAV format

## ElevenLabs Settings

### Recommended Voice
- **Will** (Calming): `XBlSEWvN3NdjloLT0UCB`

### Voice Settings
```json
{
  "stability": 0.75,
  "similarity_boost": 0.75,
  "style": 0.1,
  "use_speaker_boost": true
}
```

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Browser (Client)                      │
├─────────────────────────────────────────────────────────┤
│  1. Select track from library/uploads (or enter URL)     │
│  2. Call ElevenLabs TTS API → Get voice audio blob      │
│  3. Fetch background music → Get music blob             │
│  4. Web Audio API: Decode, mix, apply gains             │
│  5. Export mixed audio as WAV blob                      │
│  6. Upload to Supabase Storage                          │
└─────────────────────────────────────────────────────────┘
```

## Storage Buckets
- `ritual-audio`: Generated meditation audio files
- `user-ambient-tracks`: User-uploaded background music
