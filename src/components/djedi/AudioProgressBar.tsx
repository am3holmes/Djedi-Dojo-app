import React from 'react';

interface AudioProgressBarProps {
  progress: number;
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
}

const AudioProgressBar: React.FC<AudioProgressBarProps> = ({
  progress,
  currentTime,
  duration,
  onSeek,
}) => {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    const newTime = percentage * duration;
    onSeek(newTime);
  };

  return (
    <div className="w-full">
      <div
        className="h-2 bg-gray-700 rounded-full cursor-pointer overflow-hidden"
        onClick={handleClick}
      >
        <div
          className="h-full bg-gradient-to-r from-[#D4AF37] to-[#F4CF67] rounded-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="flex justify-between mt-1 text-xs text-gray-400">
        <span>{formatTime(currentTime)}</span>
        <span>{formatTime(duration)}</span>
      </div>
    </div>
  );
};

export default AudioProgressBar;
