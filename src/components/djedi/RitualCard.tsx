import React, { useState } from 'react';
import { Play, Pause, Clock, Wind, Shield, Moon, Heart, Bell, Share2, Download, Check, Loader2, WifiOff, Trash2 } from 'lucide-react';
import { Ritual } from './ritualsData';

interface RitualCardProps {
  ritual: Ritual;
  onPlay: () => void;
  isPlaying?: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  hasReminder?: boolean;
  onSetReminder?: () => void;
  onShare?: () => void;
  isOffline?: boolean;
  downloadProgress?: number;
  isDownloading?: boolean;
  onDownload?: () => void;
  onRemoveDownload?: () => void;
}

const getCategoryIcon = (category: string) => {
  switch (category) {
    case 'Coherence': return Wind;
    case 'Protection': return Shield;
    case 'Shadow & Integration': return Moon;
    default: return Wind;
  }
};

const getCategoryColor = (category: string) => {
  switch (category) {
    case 'Coherence': return 'text-blue-400 bg-blue-500/10 border-blue-500/30';
    case 'Protection': return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
    case 'Shadow & Integration': return 'text-purple-400 bg-purple-500/10 border-purple-500/30';
    default: return 'text-gray-400 bg-gray-500/10 border-gray-500/30';
  }
};

const RitualCard: React.FC<RitualCardProps> = ({ 
  ritual, onPlay, isPlaying = false, isFavorite = false, onToggleFavorite, 
  hasReminder = false, onSetReminder, onShare, isOffline = false,
  downloadProgress = 0, isDownloading = false, onDownload, onRemoveDownload
}) => {
  const CategoryIcon = getCategoryIcon(ritual.category);
  const categoryColor = getCategoryColor(ritual.category);
  const [showRemove, setShowRemove] = useState(false);

  const handleClick = (e: React.MouseEvent, handler?: () => void) => { 
    e.stopPropagation(); 
    handler?.(); 
  };

  const handleDownloadClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOffline) {
      setShowRemove(!showRemove);
    } else if (!isDownloading) {
      onDownload?.();
    }
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowRemove(false);
    onRemoveDownload?.();
  };

  return (
    <div className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl p-4 hover:border-[#D4AF37]/40 transition-all relative">
      {isOffline && (
        <div className="absolute top-2 left-2 flex items-center gap-1 bg-green-500/20 text-green-400 text-xs px-2 py-0.5 rounded-full">
          <WifiOff size={10} />
          <span>Offline</span>
        </div>
      )}
      
      <div className="flex items-start gap-4">
        <button onClick={onPlay} className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${isPlaying ? 'bg-[#D4AF37] text-black' : 'bg-[#D4AF37]/20 text-[#D4AF37] hover:bg-[#D4AF37]/30'}`}>
          {isPlaying ? <Pause size={20} /> : <Play size={20} className="ml-0.5" />}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-white font-medium text-base mb-1 truncate">{ritual.title}</h3>
            <div className="flex items-center gap-1 flex-shrink-0">
              {/* Download Button */}
              <div className="relative">
                <button 
                  onClick={handleDownloadClick}
                  className={`p-1.5 rounded-full transition-all ${
                    isOffline ? 'text-green-400' : 
                    isDownloading ? 'text-[#D4AF37]' : 
                    'text-gray-500 hover:text-gray-300'
                  }`}
                  aria-label={isOffline ? 'Available offline' : 'Download for offline'}
                  disabled={isDownloading}
                >
                  {isDownloading ? (
                    <div className="relative">
                      <Loader2 size={16} className="animate-spin" />
                      <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 text-[10px] text-[#D4AF37]">
                        {Math.round(downloadProgress)}%
                      </span>
                    </div>
                  ) : isOffline ? (
                    <Check size={16} />
                  ) : (
                    <Download size={16} />
                  )}
                </button>
                
                {showRemove && isOffline && (
                  <button
                    onClick={handleRemove}
                    className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-red-500/20 text-red-400 p-1.5 rounded-full hover:bg-red-500/30 transition-all z-10"
                    aria-label="Remove download"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
              
              <button onClick={(e) => handleClick(e, onShare)} className="p-1.5 rounded-full text-gray-500 hover:text-[#D4AF37] transition-all" aria-label="Share">
                <Share2 size={16} />
              </button>
              <button onClick={(e) => handleClick(e, onSetReminder)} className={`p-1.5 rounded-full transition-all ${hasReminder ? 'text-[#D4AF37]' : 'text-gray-500 hover:text-gray-300'}`} aria-label="Reminder">
                <Bell size={16} fill={hasReminder ? 'currentColor' : 'none'} />
              </button>
              <button onClick={(e) => handleClick(e, onToggleFavorite)} className={`p-1.5 rounded-full transition-all ${isFavorite ? 'text-rose-500' : 'text-gray-500 hover:text-gray-300'}`} aria-label="Favorite">
                <Heart size={16} fill={isFavorite ? 'currentColor' : 'none'} />
              </button>
            </div>
          </div>
          <p className="text-gray-400 text-sm mb-3 line-clamp-2">{ritual.description}</p>
          <div className="flex items-center gap-3 flex-wrap">
            <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs border ${categoryColor}`}><CategoryIcon size={12} />{ritual.category}</span>
            <span className="inline-flex items-center gap-1 text-gray-500 text-xs"><Clock size={12} />{ritual.duration}</span>
            {ritual.hasBreathwork && <span className="inline-flex items-center gap-1 text-[#D4AF37]/70 text-xs"><Wind size={12} />Breathwork</span>}
          </div>
        </div>
      </div>
      
      {isDownloading && (
        <div className="mt-3 h-1 bg-[#1a1f3d] rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-[#D4AF37] to-[#F5D76E] transition-all duration-300"
            style={{ width: `${downloadProgress}%` }}
          />
        </div>
      )}
    </div>
  );
};

export default RitualCard;
