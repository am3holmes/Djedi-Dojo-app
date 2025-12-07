import React from 'react';
import { Sun, Moon, AlertTriangle } from 'lucide-react';
import { getDSTInfo, formatDSTTransition, DSTInfo } from '@/services/dstService';

interface Props {
  timezone: string;
  showDetails?: boolean;
  className?: string;
}

const DSTIndicator: React.FC<Props> = ({ timezone, showDetails = false, className = '' }) => {
  const dstInfo = getDSTInfo(timezone);
  
  if (!dstInfo.observesDST) {
    return (
      <span className={`inline-flex items-center gap-1 text-xs text-gray-500 ${className}`}>
        <Moon size={12} className="opacity-50" />
        No DST
      </span>
    );
  }

  const daysUntilTransition = dstInfo.nextTransition 
    ? Math.ceil((dstInfo.nextTransition.getTime() - Date.now()) / (24 * 60 * 60 * 1000))
    : null;
  
  const isTransitionSoon = daysUntilTransition !== null && daysUntilTransition <= 14;
  
  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      {dstInfo.isDSTActive ? (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-amber-500/20 text-amber-400 rounded text-xs">
          <Sun size={10} />
          DST
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-blue-500/20 text-blue-400 rounded text-xs">
          <Moon size={10} />
          STD
        </span>
      )}
      
      {isTransitionSoon && (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-orange-500/20 text-orange-400 rounded text-xs animate-pulse">
          <AlertTriangle size={10} />
          {dstInfo.transitionType === 'to-dst' ? '+1h' : '-1h'} in {daysUntilTransition}d
        </span>
      )}
      
      {showDetails && dstInfo.nextTransition && (
        <span className="text-xs text-gray-500 ml-1">
          {formatDSTTransition(dstInfo)}
        </span>
      )}
    </div>
  );
};

export const DSTInfoPanel: React.FC<{ timezone: string }> = ({ timezone }) => {
  const dstInfo = getDSTInfo(timezone);
  
  if (!dstInfo.observesDST) {
    return (
      <div className="text-xs text-gray-500 mt-1 flex items-center gap-1">
        <Moon size={12} />
        This timezone does not observe Daylight Saving Time
      </div>
    );
  }
  
  const nextDate = dstInfo.nextTransition?.toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
  });
  
  return (
    <div className="mt-2 p-2 bg-[#0a0e1a] border border-gray-700/50 rounded-lg text-xs">
      <div className="flex items-center gap-2 mb-1">
        {dstInfo.isDSTActive ? (
          <span className="flex items-center gap-1 text-amber-400">
            <Sun size={12} /> Daylight Saving Time is active
          </span>
        ) : (
          <span className="flex items-center gap-1 text-blue-400">
            <Moon size={12} /> Standard Time is active
          </span>
        )}
      </div>
      {dstInfo.nextTransition && (
        <div className="text-gray-400">
          Clocks will {dstInfo.transitionType === 'to-dst' ? 'spring forward (+1h)' : 'fall back (-1h)'} on {nextDate}
        </div>
      )}
    </div>
  );
};

export default DSTIndicator;
