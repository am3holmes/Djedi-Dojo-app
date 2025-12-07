import React from 'react';
import { AlertTriangle, Undo2, Redo2, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { UndoOperation } from '@/services/presetUndoService';

interface Props {
  isOpen: boolean;
  type: 'undo' | 'redo';
  operationCount: number;
  isProcessing: boolean;
  progress: { current: number; total: number; operation: UndoOperation | null };
  result: { success: number; failed: number } | null;
  onConfirm: () => void;
  onCancel: () => void;
}

const getMessage = (op: UndoOperation | null): string => {
  if (!op) return '';
  switch (op.type) {
    case 'create': return `Created "${op.newState?.name}"`;
    case 'rename': return `Renamed to "${op.newState?.name}"`;
    case 'delete': return `Deleted "${op.previousState?.name}"`;
    default: return 'Unknown operation';
  }
};

const UndoAllConfirmDialog: React.FC<Props> = ({
  isOpen, type, operationCount, isProcessing, progress, result, onConfirm, onCancel
}) => {
  if (!isOpen) return null;

  const isUndo = type === 'undo';
  const Icon = isUndo ? Undo2 : Redo2;
  const progressPercent = progress.total > 0 ? (progress.current / progress.total) * 100 : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-gray-800 border border-gray-700 rounded-xl shadow-2xl w-full max-w-md mx-4 overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className={`p-4 border-b border-gray-700 flex items-center gap-3 ${isUndo ? 'bg-indigo-500/10' : 'bg-amber-500/10'}`}>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isUndo ? 'bg-indigo-500/20' : 'bg-amber-500/20'}`}>
            {isProcessing ? (
              <Loader2 className={`w-5 h-5 animate-spin ${isUndo ? 'text-indigo-400' : 'text-amber-400'}`} />
            ) : result ? (
              result.failed === 0 ? <CheckCircle2 className="w-5 h-5 text-green-400" /> : <AlertTriangle className="w-5 h-5 text-amber-400" />
            ) : (
              <Icon className={`w-5 h-5 ${isUndo ? 'text-indigo-400' : 'text-amber-400'}`} />
            )}
          </div>
          <div>
            <h3 className="font-semibold text-white">
              {result ? `${isUndo ? 'Undo' : 'Redo'} Complete` : isProcessing ? `${isUndo ? 'Undoing' : 'Redoing'}...` : `${isUndo ? 'Undo' : 'Redo'} All Operations`}
            </h3>
            <p className="text-sm text-gray-400">
              {result ? `${result.success} succeeded, ${result.failed} failed` : `${operationCount} operation${operationCount !== 1 ? 's' : ''}`}
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="p-4">
          {isProcessing ? (
            <div className="space-y-3">
              <Progress value={progressPercent} className="h-2" />
              <div className="flex justify-between text-xs text-gray-400">
                <span>Processing {progress.current} of {progress.total}</span>
                <span>{Math.round(progressPercent)}%</span>
              </div>
              {progress.operation && (
                <div className="p-3 bg-gray-900/50 rounded-lg border border-gray-700">
                  <p className="text-sm text-gray-300 truncate">{getMessage(progress.operation)}</p>
                </div>
              )}
            </div>
          ) : result ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <CheckCircle2 className="w-4 h-4 text-green-400" />
                <span className="text-gray-300">{result.success} operation{result.success !== 1 ? 's' : ''} {isUndo ? 'undone' : 'redone'}</span>
              </div>
              {result.failed > 0 && (
                <div className="flex items-center gap-2 text-sm">
                  <XCircle className="w-4 h-4 text-red-400" />
                  <span className="text-gray-300">{result.failed} operation{result.failed !== 1 ? 's' : ''} failed</span>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-start gap-3 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-amber-200">
                This will {isUndo ? 'undo' : 'redo'} all {operationCount} operation{operationCount !== 1 ? 's' : ''} in sequence. This action can be {isUndo ? 'redone' : 'undone'} later.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-700 flex justify-end gap-2">
          {result ? (
            <Button onClick={onCancel} className={isUndo ? 'bg-indigo-600 hover:bg-indigo-500' : 'bg-amber-600 hover:bg-amber-500'}>
              Done
            </Button>
          ) : (
            <>
              <Button variant="ghost" onClick={onCancel} disabled={isProcessing}>Cancel</Button>
              <Button onClick={onConfirm} disabled={isProcessing} className={isUndo ? 'bg-indigo-600 hover:bg-indigo-500' : 'bg-amber-600 hover:bg-amber-500'}>
                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Icon className="w-4 h-4 mr-2" />}
                {isUndo ? 'Undo All' : 'Redo All'}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default UndoAllConfirmDialog;
