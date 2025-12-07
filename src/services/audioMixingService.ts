// Audio Mixing Service - Uses Web Audio API to mix voice with background music

export interface MixOptions {
  voiceVolume: number; // 0-1, default 1.0
  musicVolume: number; // 0-1, default 0.25
  fadeInDuration: number; // seconds
  fadeOutDuration: number; // seconds
}

const defaultMixOptions: MixOptions = {
  voiceVolume: 1.0,
  musicVolume: 0.25,
  fadeInDuration: 3,
  fadeOutDuration: 5,
};

// Decode audio from blob to AudioBuffer
async function decodeAudioBlob(
  audioContext: AudioContext | OfflineAudioContext,
  blob: Blob
): Promise<AudioBuffer> {
  const arrayBuffer = await blob.arrayBuffer();
  return audioContext.decodeAudioData(arrayBuffer);
}

// Fetch audio from URL and decode
async function fetchAndDecodeAudio(
  audioContext: AudioContext | OfflineAudioContext,
  url: string
): Promise<AudioBuffer> {
  const response = await fetch(url, { mode: 'cors' });
  if (!response.ok) throw new Error(`Failed to fetch audio: ${response.status}`);
  const arrayBuffer = await response.arrayBuffer();
  return audioContext.decodeAudioData(arrayBuffer);
}

// Resample buffer to target sample rate if needed
function resampleBuffer(
  ctx: OfflineAudioContext,
  buffer: AudioBuffer,
  targetRate: number
): AudioBuffer {
  if (buffer.sampleRate === targetRate) return buffer;
  
  const ratio = buffer.sampleRate / targetRate;
  const newLength = Math.round(buffer.length / ratio);
  const newBuffer = ctx.createBuffer(buffer.numberOfChannels, newLength, targetRate);
  
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const srcData = buffer.getChannelData(ch);
    const dstData = newBuffer.getChannelData(ch);
    for (let i = 0; i < newLength; i++) {
      const srcIndex = i * ratio;
      const low = Math.floor(srcIndex);
      const high = Math.min(low + 1, srcData.length - 1);
      const frac = srcIndex - low;
      dstData[i] = srcData[low] * (1 - frac) + srcData[high] * frac;
    }
  }
  return newBuffer;
}

// Loop audio buffer to match target duration
function createLoopedBuffer(
  ctx: OfflineAudioContext,
  buffer: AudioBuffer,
  targetDuration: number
): AudioBuffer {
  const targetLength = Math.ceil(targetDuration * buffer.sampleRate);
  const loopedBuffer = ctx.createBuffer(
    Math.max(buffer.numberOfChannels, 2), // Ensure stereo
    targetLength,
    buffer.sampleRate
  );

  for (let ch = 0; ch < loopedBuffer.numberOfChannels; ch++) {
    const srcCh = Math.min(ch, buffer.numberOfChannels - 1);
    const srcData = buffer.getChannelData(srcCh);
    const dstData = loopedBuffer.getChannelData(ch);
    for (let i = 0; i < targetLength; i++) {
      dstData[i] = srcData[i % srcData.length];
    }
  }
  return loopedBuffer;
}

// Mix voice narration with background music
export async function mixAudioWithMusic(
  voiceBlob: Blob,
  musicUrl: string,
  options: Partial<MixOptions> = {}
): Promise<Blob> {
  const opts = { ...defaultMixOptions, ...options };
  
  // Create temporary context to decode audio
  const tempCtx = new AudioContext();
  
  let voiceBuffer: AudioBuffer;
  let rawMusicBuffer: AudioBuffer;
  
  try {
    [voiceBuffer, rawMusicBuffer] = await Promise.all([
      decodeAudioBlob(tempCtx, voiceBlob),
      fetchAndDecodeAudio(tempCtx, musicUrl),
    ]);
  } finally {
    await tempCtx.close();
  }

  const voiceDuration = voiceBuffer.duration;
  const sampleRate = voiceBuffer.sampleRate;
  const totalLength = Math.ceil(voiceDuration * sampleRate);

  // Create offline context for rendering (stereo output)
  const offlineCtx = new OfflineAudioContext(2, totalLength, sampleRate);

  // Resample music if different sample rate
  const resampledMusic = resampleBuffer(offlineCtx, rawMusicBuffer, sampleRate);
  
  // Loop music to match voice duration
  const musicBuffer = createLoopedBuffer(offlineCtx, resampledMusic, voiceDuration);

  // Create voice source and gain
  const voiceSource = offlineCtx.createBufferSource();
  voiceSource.buffer = voiceBuffer;
  const voiceGain = offlineCtx.createGain();
  voiceGain.gain.value = opts.voiceVolume;
  voiceSource.connect(voiceGain);
  voiceGain.connect(offlineCtx.destination);

  // Create music source with fade in/out
  const musicSource = offlineCtx.createBufferSource();
  musicSource.buffer = musicBuffer;
  const musicGain = offlineCtx.createGain();
  
  // Fade in
  musicGain.gain.setValueAtTime(0, 0);
  musicGain.gain.linearRampToValueAtTime(opts.musicVolume, opts.fadeInDuration);
  
  // Fade out
  const fadeOutStart = Math.max(0, voiceDuration - opts.fadeOutDuration);
  musicGain.gain.setValueAtTime(opts.musicVolume, fadeOutStart);
  musicGain.gain.linearRampToValueAtTime(0, voiceDuration);

  musicSource.connect(musicGain);
  musicGain.connect(offlineCtx.destination);

  // Start both sources
  voiceSource.start(0);
  musicSource.start(0);

  // Render mixed audio
  const renderedBuffer = await offlineCtx.startRendering();
  
  // Convert to WAV blob
  return audioBufferToWavBlob(renderedBuffer);
}

// Convert AudioBuffer to WAV Blob
function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numCh = buffer.numberOfChannels;
  const rate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numCh * bytesPerSample;
  const dataSize = length * blockAlign;
  
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);
  
  // RIFF header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);
  
  // Write samples
  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numCh; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample * 0x7FFF, true);
      offset += 2;
    }
  }
  
  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}
