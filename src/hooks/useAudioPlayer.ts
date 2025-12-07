import { useState, useRef, useEffect, useCallback } from 'react';

interface UseAudioPlayerReturn {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  progress: number;
  isLoading: boolean;
  error: string | null;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seek: (time: number) => void;
  seekByPercent: (percent: number) => void;
  reset: () => void;
}

export const useAudioPlayer = (audioUrl?: string): UseAudioPlayerReturn => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!audioUrl) return;
    
    const audio = new Audio();
    audioRef.current = audio;
    
    audio.addEventListener('loadstart', () => setIsLoading(true));
    audio.addEventListener('canplay', () => setIsLoading(false));
    audio.addEventListener('loadedmetadata', () => setDuration(audio.duration));
    audio.addEventListener('timeupdate', () => setCurrentTime(audio.currentTime));
    audio.addEventListener('ended', () => { setIsPlaying(false); setCurrentTime(0); });
    audio.addEventListener('error', () => {
      setError('Audio not available. Using timer mode.');
      setIsLoading(false);
    });
    
    audio.src = audioUrl;
    audio.preload = 'metadata';
    
    return () => {
      audio.pause();
      audio.src = '';
    };
  }, [audioUrl]);

  const play = useCallback(() => {
    if (audioRef.current && !error) {
      audioRef.current.play().catch(() => setError('Playback failed'));
    }
    setIsPlaying(true);
  }, [error]);

  const pause = useCallback(() => {
    audioRef.current?.pause();
    setIsPlaying(false);
  }, []);

  const toggle = useCallback(() => {
    isPlaying ? pause() : play();
  }, [isPlaying, play, pause]);

  const seek = useCallback((time: number) => {
    if (audioRef.current) audioRef.current.currentTime = time;
    setCurrentTime(time);
  }, []);

  const seekByPercent = useCallback((percent: number) => {
    const time = (percent / 100) * duration;
    seek(time);
  }, [duration, seek]);

  const reset = useCallback(() => {
    pause();
    seek(0);
  }, [pause, seek]);

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return { isPlaying, currentTime, duration, progress, isLoading, error, play, pause, toggle, seek, seekByPercent, reset };
};
