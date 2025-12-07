import { supabase } from '@/lib/supabase';
import { mixAudioWithMusic, MixOptions } from './audioMixingService';

// Ritual ID to filename mapping
export const ritualFilenames: Record<string, string> = {
  '1': 'morning-alignment.mp3',
  '2': 'breath-of-djedi.mp3',
  '3': 'return-to-center.mp3',
  '4': 'cutting-cords.mp3',
  '5': 'auric-shield.mp3',
  '6': 'shadow-work.mp3',
  '7': 'evening-release.mp3',
  '8': 'heart-coherence.mp3',
  '9': 'ancestral-call.mp3',
};

export interface GenerationResult {
  success: boolean;
  ritualId: string;
  publicUrl?: string;
  error?: string;
}

export interface GenerationOptions {
  addBackgroundMusic?: boolean;
  backgroundMusicUrl?: string;
  musicVolume?: number; // 0-1, default 0.25
  voiceVolume?: number; // 0-1, default 1.0
  onStatusChange?: (status: 'generating' | 'mixing' | 'uploading') => void;
}

// ElevenLabs voice ID (calm meditation voice)
const VOICE_ID = 'XBlSEWvN3NdjloLT0UCB'; // "Will" voice

// Generate audio directly from client (bypasses edge function Buffer issue)
export async function generateAudioDirect(
  ritualId: string,
  script: string,
  apiKey: string,
  options: GenerationOptions = {}
): Promise<GenerationResult> {
  try {
    options.onStatusChange?.('generating');
    
    // Call ElevenLabs TTS API directly from browser
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: script,
          model_id: 'eleven_multilingual_v2',
          voice_settings: {
            stability: 0.75,
            similarity_boost: 0.75,
            style: 0.1,
            use_speaker_boost: true,
          },
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`ElevenLabs API error: ${response.status} - ${errorText}`);
    }

    // Get audio as blob (works in browser!)
    let audioBlob = await response.blob();
    let contentType = 'audio/mpeg';
    let fileExtension = '.mp3';

    // Mix with background music if enabled
    if (options.addBackgroundMusic && options.backgroundMusicUrl) {
      options.onStatusChange?.('mixing');
      
      const mixOptions: Partial<MixOptions> = {
        voiceVolume: options.voiceVolume ?? 1.0,
        musicVolume: options.musicVolume ?? 0.25,
      };
      
      try {
        audioBlob = await mixAudioWithMusic(audioBlob, options.backgroundMusicUrl, mixOptions);
        contentType = 'audio/wav';
        fileExtension = '.wav';
      } catch (mixError) {
        console.warn('Mixing failed, uploading voice-only:', mixError);
        // Continue with voice-only if mixing fails
      }
    }

    options.onStatusChange?.('uploading');

    const baseFilename = ritualFilenames[ritualId].replace('.mp3', '');
    const finalFilename = baseFilename + fileExtension;

    // Upload to Supabase storage
    const { error: uploadError } = await supabase.storage
      .from('ritual-audio')
      .upload(finalFilename, audioBlob, {
        contentType,
        upsert: true,
      });

    if (uploadError) {
      throw new Error(`Upload failed: ${uploadError.message}`);
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('ritual-audio')
      .getPublicUrl(finalFilename);

    return {
      success: true,
      ritualId,
      publicUrl: urlData.publicUrl,
    };
  } catch (err) {
    return {
      success: false,
      ritualId,
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}

// Generate voice-only audio (no mixing)
export async function generateVoiceOnly(
  ritualId: string,
  script: string,
  apiKey: string
): Promise<GenerationResult> {
  return generateAudioDirect(ritualId, script, apiKey, { addBackgroundMusic: false });
}

// Generate audio with background music
export async function generateWithMusic(
  ritualId: string,
  script: string,
  apiKey: string,
  musicUrl: string,
  musicVolume: number = 0.25
): Promise<GenerationResult> {
  return generateAudioDirect(ritualId, script, apiKey, {
    addBackgroundMusic: true,
    backgroundMusicUrl: musicUrl,
    musicVolume,
    voiceVolume: 1.0,
  });
}
