import React, { useRef, useEffect, useState, useCallback } from 'react';

interface WaveformVisualizerProps {
  audioElement: HTMLAudioElement | null;
  isPlaying: boolean;
  progress: number;
  barCount?: number;
  height?: number;
  className?: string;
}

export const WaveformVisualizer: React.FC<WaveformVisualizerProps> = ({
  audioElement,
  isPlaying,
  progress,
  barCount = 24,
  height = 36,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const [hasRealData, setHasRealData] = useState(false);
  const fallbackPhaseRef = useRef(0);

  const stopAnimation = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
  }, []);

  const drawFallback = useCallback((ctx: CanvasRenderingContext2D, width: number, h: number) => {
    ctx.clearRect(0, 0, width, h);
    const barWidth = width / barCount;
    const gap = 2;
    fallbackPhaseRef.current += 0.08;

    for (let i = 0; i < barCount; i++) {
      const wave = Math.sin(fallbackPhaseRef.current + i * 0.3) * 0.3 + 0.5;
      const pulse = Math.sin(fallbackPhaseRef.current * 2 + i * 0.15) * 0.2;
      const value = Math.max(0.15, Math.min(0.85, wave + pulse));
      const barHeight = value * h * 0.85;
      const x = i * barWidth;
      const y = (h - barHeight) / 2;

      const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
      gradient.addColorStop(0, '#22d3ee');
      gradient.addColorStop(0.5, '#a855f7');
      gradient.addColorStop(1, '#f59e0b');

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.roundRect(x + gap / 2, y, barWidth - gap, barHeight, 2);
      ctx.fill();
    }
  }, [barCount]);

  const drawRealData = useCallback((ctx: CanvasRenderingContext2D, width: number, h: number, dataArray: Uint8Array) => {
    ctx.clearRect(0, 0, width, h);
    const barWidth = width / barCount;
    const gap = 2;
    const bufferLength = dataArray.length;

    for (let i = 0; i < barCount; i++) {
      const dataIndex = Math.floor(i * bufferLength / barCount);
      const value = dataArray[dataIndex] / 255;
      const barHeight = Math.max(value * h * 0.9, 4);
      const x = i * barWidth;
      const y = (h - barHeight) / 2;

      const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
      gradient.addColorStop(0, '#22d3ee');
      gradient.addColorStop(0.5, '#a855f7');
      gradient.addColorStop(1, '#f59e0b');

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.roundRect(x + gap / 2, y, barWidth - gap, barHeight, 2);
      ctx.fill();
    }
  }, [barCount]);

  useEffect(() => {
    if (!isPlaying) {
      stopAnimation();
      setHasRealData(false);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const setupAndAnimate = async () => {
      let analyser: AnalyserNode | null = null;
      let dataArray: Uint8Array | null = null;

      if (audioElement) {
        try {
          if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
          }
          const actx = audioContextRef.current;
          if (actx.state === 'suspended') await actx.resume();

          if (!sourceRef.current) {
            sourceRef.current = actx.createMediaElementSource(audioElement);
            analyserRef.current = actx.createAnalyser();
            analyserRef.current.fftSize = 64;
            analyserRef.current.smoothingTimeConstant = 0.8;
            sourceRef.current.connect(analyserRef.current);
            analyserRef.current.connect(actx.destination);
          }
          analyser = analyserRef.current;
          if (analyser) {
            dataArray = new Uint8Array(analyser.frequencyBinCount);
            setHasRealData(true);
          }
        } catch (err) {
          console.warn('Waveform: Using fallback animation');
        }
      }

      const animate = () => {
        if (!isPlaying) return;
        animationRef.current = requestAnimationFrame(animate);
        
        if (analyser && dataArray) {
          analyser.getByteFrequencyData(dataArray);
          drawRealData(ctx, canvas.width, canvas.height, dataArray);
        } else {
          drawFallback(ctx, canvas.width, canvas.height);
        }
      };
      animate();
    };

    setupAndAnimate();
    return stopAnimation;
  }, [audioElement, isPlaying, stopAnimation, drawFallback, drawRealData]);

  const timeDisplay = `${Math.floor(progress / 10)}s / 10s`;

  return (
    <div className={`relative bg-gray-800/50 rounded-md p-1 ${className}`} style={{ height: height + 8 }}>
      <canvas ref={canvasRef} width={180} height={height} className="w-full" style={{ height }} />
      <div className="absolute bottom-1 left-1 right-1 flex items-center gap-2">
        <div className="flex-1 h-1 bg-gray-700/80 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-cyan-400 via-purple-500 to-amber-400 transition-all duration-150 ease-linear"
            style={{ width: `${progress}%` }} />
        </div>
        <span className="text-[9px] text-gray-400 font-mono min-w-[38px] text-right">{timeDisplay}</span>
      </div>
    </div>
  );
};
