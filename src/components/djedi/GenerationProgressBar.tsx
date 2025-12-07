import React from 'react';
import { RitualStatus } from './AudioGeneratorTypes';

interface GenerationProgressBarProps {
  rituals: RitualStatus[];
}

export const GenerationProgressBar: React.FC<GenerationProgressBarProps> = ({ rituals }) => {
  const getStageCount = (stage: RitualStatus['status']) => 
    rituals.filter(r => r.status === stage).length;

  const completed = getStageCount('complete');
  const generating = getStageCount('generating');
  const mixing = getStageCount('mixing');
  const uploading = getStageCount('uploading');
  const errors = getStageCount('error');
  const total = rituals.length;

  const completedPct = (completed / total) * 100;
  const processingPct = ((generating + mixing + uploading) / total) * 100;
  const errorPct = (errors / total) * 100;

  return (
    <div className="space-y-2">
      <div className="h-2 bg-gray-800 rounded-full overflow-hidden flex">
        <div 
          className="bg-green-500 transition-all duration-500"
          style={{ width: `${completedPct}%` }}
        />
        <div 
          className="bg-amber-500 transition-all duration-500 animate-pulse"
          style={{ width: `${processingPct}%` }}
        />
        <div 
          className="bg-red-500 transition-all duration-500"
          style={{ width: `${errorPct}%` }}
        />
      </div>
      <div className="flex justify-between text-[10px] text-gray-400">
        <span>{completed} complete</span>
        {generating > 0 && <span className="text-amber-500">{generating} generating</span>}
        {mixing > 0 && <span className="text-purple-500">{mixing} mixing</span>}
        {uploading > 0 && <span className="text-blue-500">{uploading} uploading</span>}
        {errors > 0 && <span className="text-red-500">{errors} errors</span>}
      </div>
    </div>
  );
};
