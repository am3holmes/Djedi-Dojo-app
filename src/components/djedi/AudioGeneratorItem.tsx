import React from 'react';
import { Loader2, Check, AlertCircle, Music, Play, Disc } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RitualStatus } from './AudioGeneratorTypes';

interface AudioGeneratorItemProps {
  ritual: RitualStatus;
  onGenerate: (id: string) => void;
  disabled: boolean;
}

export const AudioGeneratorItem: React.FC<AudioGeneratorItemProps> = ({
  ritual,
  onGenerate,
  disabled,
}) => {
  const getStatusIcon = () => {
    switch (ritual.status) {
      case 'generating':
        return <Loader2 className="h-4 w-4 animate-spin text-amber-500" />;
      case 'mixing':
        return <Disc className="h-4 w-4 animate-spin text-purple-500" />;
      case 'uploading':
        return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />;
      case 'complete':
        return <Check className="h-4 w-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Music className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusText = () => {
    switch (ritual.status) {
      case 'generating':
        return 'Generating voice...';
      case 'mixing':
        return 'Mixing audio...';
      case 'uploading':
        return 'Uploading...';
      case 'complete':
        return 'Done';
      case 'error':
        return ritual.error?.slice(0, 30) || 'Error';
      default:
        return 'Ready';
    }
  };

  const isProcessing = ['generating', 'mixing', 'uploading'].includes(ritual.status);

  return (
    <div className="flex items-center justify-between p-2 bg-gray-800/50 rounded-lg border border-gray-700">
      <div className="flex items-center gap-2 flex-1 min-w-0">
        {getStatusIcon()}
        <div className="min-w-0">
          <p className="font-medium text-white text-xs truncate">{ritual.title}</p>
          <p className="text-[10px] text-gray-400 truncate">{getStatusText()}</p>
        </div>
      </div>
      <div className="flex items-center gap-1 ml-2">
        {ritual.publicUrl && (
          <a
            href={ritual.publicUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 text-amber-500 hover:text-amber-400"
          >
            <Play className="h-3 w-3" />
          </a>
        )}
        <Button
          size="sm"
          variant="outline"
          onClick={() => onGenerate(ritual.id)}
          disabled={disabled || isProcessing}
          className="border-amber-500/50 text-amber-500 hover:bg-amber-500/10 h-6 text-[10px] px-2"
        >
          {isProcessing ? '...' : 'Gen'}
        </Button>
      </div>
    </div>
  );
};
