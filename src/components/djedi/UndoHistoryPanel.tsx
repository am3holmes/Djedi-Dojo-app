import React, { useState, useEffect, useCallback } from 'react';
import { History, Undo2, Redo2, X, Bookmark, Pencil, Trash2, Clock, CheckCircle, XCircle, RotateCcw, ListX, ListRestart, HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { UndoOperation, presetUndoManager } from '@/services/presetUndoService';
import { toast } from 'sonner';
import UndoAllConfirmDialog from './UndoAllConfirmDialog';
import KeyboardShortcutsModal from './KeyboardShortcutsModal';

const getIcon = (type: string) => {
  switch (type) {
    case 'create': return <Bookmark className="w-4 h-4 text-green-400" />;
    case 'rename': return <Pencil className="w-4 h-4 text-blue-400" />;
    case 'delete': return <Trash2 className="w-4 h-4 text-red-400" />;
    default: return <Clock className="w-4 h-4 text-gray-400" />;
  }
};

const getMessage = (op: UndoOperation): string => {
  switch (op.type) {
    case 'create': return `Created "${op.newState?.name}"`;
    case 'rename': return `Renamed to "${op.newState?.name}"`;
    case 'delete': return `Deleted "${op.previousState?.name}"`;
    default: return 'Unknown operation';
  }
};

const formatTime = (timestamp: number): string => {
  const diff = Date.now() - timestamp;
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return new Date(timestamp).toLocaleDateString();
};

interface Props { onUndoComplete?: () => void; }

const UndoHistoryPanel: React.FC<Props> = ({ onUndoComplete }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [history, setHistory] = useState<UndoOperation[]>([]);
  const [redoStack, setRedoStack] = useState<UndoOperation[]>([]);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ type: 'undo' | 'redo'; isOpen: boolean }>({ type: 'undo', isOpen: false });
  const [isProcessingAll, setIsProcessingAll] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number; operation: UndoOperation | null }>({ current: 0, total: 0, operation: null });
  const [result, setResult] = useState<{ success: number; failed: number } | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);

  useEffect(() => {
    return presetUndoManager.subscribeHistory((h, r) => { setHistory(h); setRedoStack(r); });
  }, []);

  const handleUndo = useCallback(async (opId: string) => {
    setProcessingId(opId);
    const success = await presetUndoManager.undo(opId);
    setProcessingId(null);
    success ? toast.success('Action undone') : toast.error('Failed to undo');
    onUndoComplete?.();
  }, [onUndoComplete]);

  const handleRedo = useCallback(async (opId: string) => {
    setProcessingId(opId);
    const success = await presetUndoManager.redo(opId);
    setProcessingId(null);
    success ? toast.success('Action redone') : toast.error('Failed to redo');
    onUndoComplete?.();
  }, [onUndoComplete]);

  const handleUndoAll = async () => {
    setIsProcessingAll(true);
    setResult(null);
    const res = await presetUndoManager.undoAll((current, total, op) => setProgress({ current, total, operation: op }));
    setResult(res);
    setIsProcessingAll(false);
    onUndoComplete?.();
  };

  const handleRedoAll = async () => {
    setIsProcessingAll(true);
    setResult(null);
    const res = await presetUndoManager.redoAll((current, total, op) => setProgress({ current, total, operation: op }));
    setResult(res);
    setIsProcessingAll(false);
    onUndoComplete?.();
  };

  const openDialog = (type: 'undo' | 'redo') => {
    setResult(null);
    setProgress({ current: 0, total: 0, operation: null });
    setDialog({ type, isOpen: true });
  };

  const closeDialog = () => setDialog({ ...dialog, isOpen: false });

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // Show shortcuts modal with '?'
    if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      setShowShortcuts(true);
      return;
    }
    // Close modal with Escape
    if (e.key === 'Escape' && showShortcuts) {
      setShowShortcuts(false);
      return;
    }
    // Ctrl+Shift+U for Undo All
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'u') {
      e.preventDefault();
      const undoable = presetUndoManager.getUndoableOperations();
      if (undoable.length > 0) openDialog('undo');
      else toast.info('Nothing to undo');
      return;
    }
    // Ctrl+Shift+R for Redo All
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'r') {
      e.preventDefault();
      const redoable = presetUndoManager.getRedoableOperations();
      if (redoable.length > 0) openDialog('redo');
      else toast.info('Nothing to redo');
      return;
    }
    // Ctrl+Z / Ctrl+Shift+Z
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) {
        const recent = presetUndoManager.getMostRecentRedoable();
        recent ? handleRedo(recent.id) : toast.info('Nothing to redo');
      } else {
        const recent = presetUndoManager.getMostRecentUndoable();
        recent ? handleUndo(recent.id) : toast.info('Nothing to undo');
      }
    }
  }, [handleUndo, handleRedo, showShortcuts]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const undoableCount = history.filter(op => !op.expired && !op.undone).length;
  const redoableCount = redoStack.length;
  const totalCount = undoableCount + redoableCount;

  if (history.length === 0 && redoStack.length === 0) return null;

  return (
    <>
      <button onClick={() => setIsOpen(!isOpen)} className={`fixed bottom-24 right-4 z-40 w-12 h-12 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 ${isOpen ? 'bg-gray-700 rotate-180' : 'bg-indigo-600 hover:bg-indigo-500'}`}>
        {isOpen ? <X className="w-5 h-5 text-white" /> : <History className="w-5 h-5 text-white" />}
        {totalCount > 0 && !isOpen && <span className="absolute -top-1 -right-1 w-5 h-5 bg-amber-500 rounded-full text-xs font-bold flex items-center justify-center text-white">{totalCount}</span>}
      </button>

      {isOpen && (
        <div className="fixed bottom-40 right-4 z-40 w-80 max-h-[32rem] bg-gray-800 border border-gray-700 rounded-xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 fade-in duration-200">
          <div className="p-3 border-b border-gray-700 flex items-center justify-between bg-gray-800/80 backdrop-blur">
            <div className="flex items-center gap-2"><History className="w-4 h-4 text-indigo-400" /><span className="font-medium text-sm">Undo/Redo History</span></div>
            <Button size="sm" variant="ghost" onClick={() => setShowShortcuts(true)} className="h-6 w-6 p-0 text-gray-400 hover:text-white" title="Keyboard shortcuts (?)"><HelpCircle className="w-4 h-4" /></Button>
          </div>


          {/* Redo Stack */}
          {redoStack.length > 0 && (
            <div className="border-b border-amber-500/30 bg-amber-500/5">
              <div className="px-3 py-1.5 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-amber-400 font-medium"><Redo2 className="w-3 h-3" />Redo Stack ({redoStack.length})</div>
                <Button size="sm" variant="ghost" onClick={() => openDialog('redo')} className="h-6 px-2 text-xs text-amber-400 hover:bg-amber-500/20"><ListRestart className="w-3 h-3 mr-1" />Redo All</Button>
              </div>
              {redoStack.slice(0, 3).map((op) => (
                <div key={`redo-${op.id}`} className="p-3 border-b border-gray-700/50 flex items-center gap-3 hover:bg-amber-500/10">
                  <div className="flex-shrink-0">{getIcon(op.type)}</div>
                  <div className="flex-1 min-w-0"><p className="text-sm truncate text-amber-200">{getMessage(op)}</p><p className="text-xs text-gray-500 flex items-center gap-1"><RotateCcw className="w-3 h-3" />Ready to redo</p></div>
                  <Button size="sm" variant="ghost" onClick={() => handleRedo(op.id)} disabled={processingId === op.id} className="h-7 px-2 text-xs bg-amber-500/20 text-amber-400 hover:bg-amber-500/30">
                    {processingId === op.id ? <div className="w-3 h-3 border border-amber-400 border-t-transparent rounded-full animate-spin" /> : <Redo2 className="w-3 h-3" />}
                  </Button>
                </div>
              ))}
              {redoStack.length > 3 && <div className="px-3 py-1 text-xs text-gray-500">+{redoStack.length - 3} more...</div>}
            </div>
          )}

          {/* History */}
          <div className="overflow-y-auto max-h-48">
            <div className="px-3 py-1.5 flex items-center justify-between border-b border-gray-700/50">
              <div className="flex items-center gap-2 text-xs text-indigo-400 font-medium"><Undo2 className="w-3 h-3" />History ({history.length})</div>
              {undoableCount > 0 && <Button size="sm" variant="ghost" onClick={() => openDialog('undo')} className="h-6 px-2 text-xs text-indigo-400 hover:bg-indigo-500/20"><ListX className="w-3 h-3 mr-1" />Undo All</Button>}
            </div>
            {history.map((op) => (
              <div key={op.id} className={`p-3 border-b border-gray-700/50 flex items-center gap-3 ${op.undone ? 'opacity-50 bg-gray-900/30' : op.expired ? 'opacity-60' : 'hover:bg-gray-700/30'}`}>
                <div className="flex-shrink-0">{getIcon(op.type)}</div>
                <div className="flex-1 min-w-0"><p className={`text-sm truncate ${op.undone ? 'line-through text-gray-500' : 'text-gray-200'}`}>{getMessage(op)}</p><p className="text-xs text-gray-500 flex items-center gap-1"><Clock className="w-3 h-3" />{formatTime(op.timestamp)}{op.undone && <span className="ml-1 text-green-500">(Undone)</span>}{op.expired && !op.undone && <span className="ml-1 text-amber-500">(Expired)</span>}</p></div>
                {!op.undone && !op.expired && <Button size="sm" variant="ghost" onClick={() => handleUndo(op.id)} disabled={processingId === op.id} className="h-7 px-2 text-xs bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/30">{processingId === op.id ? <div className="w-3 h-3 border border-indigo-400 border-t-transparent rounded-full animate-spin" /> : <Undo2 className="w-3 h-3" />}</Button>}
                {op.undone && <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />}
                {op.expired && !op.undone && <XCircle className="w-4 h-4 text-gray-500 flex-shrink-0" />}
              </div>
            ))}
          </div>

          <div className="p-2 border-t border-gray-700 bg-gray-800/80"><Button size="sm" variant="ghost" onClick={() => presetUndoManager.clearHistory()} className="w-full text-xs text-gray-400 hover:text-gray-200">Clear All History</Button></div>
        </div>
      )}

      <UndoAllConfirmDialog
        isOpen={dialog.isOpen}
        type={dialog.type}
        operationCount={dialog.type === 'undo' ? undoableCount : redoableCount}
        isProcessing={isProcessingAll}
        progress={progress}
        result={result}
        onConfirm={dialog.type === 'undo' ? handleUndoAll : handleRedoAll}
        onCancel={closeDialog}
      />

      <KeyboardShortcutsModal isOpen={showShortcuts} onClose={() => setShowShortcuts(false)} />
    </>
  );
};


export default UndoHistoryPanel;
