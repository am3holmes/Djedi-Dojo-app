import React, { useState, useEffect } from 'react';
import { Undo2, X, Bookmark, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { UndoOperation, UndoOperationType, presetUndoManager } from '@/services/presetUndoService';

interface Props {
  operation: UndoOperation;
  onUndo: () => void;
  onDismiss: () => void;
}

const UNDO_TIMEOUT = 5000;

const getOperationIcon = (type: UndoOperationType) => {
  switch (type) {
    case 'create': return <Bookmark className="w-4 h-4 text-green-400" />;
    case 'rename': return <Pencil className="w-4 h-4 text-blue-400" />;
    case 'delete': return <Trash2 className="w-4 h-4 text-red-400" />;
  }
};

const getOperationMessage = (op: UndoOperation): string => {
  switch (op.type) {
    case 'create': return `Created "${op.newState?.name}"`;
    case 'rename': return `Renamed to "${op.newState?.name}"`;
    case 'delete': return `Deleted "${op.previousState?.name}"`;
  }
};

const UndoToast: React.FC<Props> = ({ operation, onUndo, onDismiss }) => {
  const [timeLeft, setTimeLeft] = useState(UNDO_TIMEOUT);
  const [isUndoing, setIsUndoing] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      const remaining = presetUndoManager.getRemainingTime(operation.id);
      setTimeLeft(remaining);
      if (remaining <= 0) {
        onDismiss();
      }
    }, 100);

    return () => clearInterval(interval);
  }, [operation.id, onDismiss]);

  const handleUndo = async () => {
    setIsUndoing(true);
    const success = await presetUndoManager.undo(operation.id);
    if (success) {
      onUndo();
    }
    onDismiss();
  };


  const progress = (timeLeft / UNDO_TIMEOUT) * 100;

  return (
    <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-4 fade-in duration-200">
      <div className="bg-gray-800 border border-gray-700 rounded-lg shadow-xl overflow-hidden min-w-[280px]">
        {/* Progress bar */}
        <div className="h-1 bg-gray-700">
          <div 
            className="h-full bg-indigo-500 transition-all duration-100 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
        
        <div className="p-3 flex items-center gap-3">
          {getOperationIcon(operation.type)}
          
          <div className="flex-1 min-w-0">
            <p className="text-sm text-gray-200 truncate">
              {getOperationMessage(operation)}
            </p>
            <p className="text-xs text-gray-500">
              {Math.ceil(timeLeft / 1000)}s to undo
            </p>
          </div>

          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              onClick={handleUndo}
              disabled={isUndoing}
              className="h-8 px-3 text-xs bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/30 hover:text-indigo-300"
            >
              <Undo2 className="w-3.5 h-3.5 mr-1" />
              Undo
            </Button>
            
            <button
              onClick={onDismiss}
              className="p-1.5 text-gray-500 hover:text-gray-300 hover:bg-gray-700 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UndoToast;
