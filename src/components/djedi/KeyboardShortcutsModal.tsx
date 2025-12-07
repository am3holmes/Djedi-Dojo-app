import React from 'react';
import { X, Keyboard, Undo2, Redo2, ListX, ListRestart, HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Shortcut {
  keys: string[];
  description: string;
  icon: React.ReactNode;
  category: 'undo' | 'redo' | 'batch' | 'help';
}

const shortcuts: Shortcut[] = [
  { keys: ['Ctrl', 'Z'], description: 'Undo last action', icon: <Undo2 className="w-4 h-4 text-indigo-400" />, category: 'undo' },
  { keys: ['Ctrl', 'Shift', 'Z'], description: 'Redo last undone action', icon: <Redo2 className="w-4 h-4 text-amber-400" />, category: 'redo' },
  { keys: ['Ctrl', 'Shift', 'U'], description: 'Undo all actions', icon: <ListX className="w-4 h-4 text-indigo-400" />, category: 'batch' },
  { keys: ['Ctrl', 'Shift', 'R'], description: 'Redo all undone actions', icon: <ListRestart className="w-4 h-4 text-amber-400" />, category: 'batch' },
  { keys: ['?'], description: 'Show this help modal', icon: <HelpCircle className="w-4 h-4 text-gray-400" />, category: 'help' },
];

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const KeyboardShortcutsModal: React.FC<Props> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose}>
      <div className="w-full max-w-md bg-gray-800 border border-gray-700 rounded-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b border-gray-700 flex items-center justify-between bg-gradient-to-r from-indigo-900/50 to-purple-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/20 flex items-center justify-center">
              <Keyboard className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h2 className="font-semibold text-white">Keyboard Shortcuts</h2>
              <p className="text-xs text-gray-400">Undo/Redo System</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0 text-gray-400 hover:text-white">
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-4 space-y-4">
          {['undo', 'redo', 'batch', 'help'].map(cat => {
            const catShortcuts = shortcuts.filter(s => s.category === cat);
            if (catShortcuts.length === 0) return null;
            const title = cat === 'undo' ? 'Undo' : cat === 'redo' ? 'Redo' : cat === 'batch' ? 'Batch Operations' : 'Help';
            return (
              <div key={cat}>
                <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">{title}</h3>
                <div className="space-y-2">
                  {catShortcuts.map((s, i) => (
                    <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-gray-700/30 hover:bg-gray-700/50 transition-colors">
                      <div className="flex items-center gap-3">
                        {s.icon}
                        <span className="text-sm text-gray-200">{s.description}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {s.keys.map((key, ki) => (
                          <React.Fragment key={ki}>
                            <kbd className="px-2 py-1 text-xs font-mono bg-gray-900 border border-gray-600 rounded text-gray-300 shadow-sm">{key}</kbd>
                            {ki < s.keys.length - 1 && <span className="text-gray-500 text-xs">+</span>}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-3 border-t border-gray-700 bg-gray-800/50">
          <p className="text-xs text-gray-500 text-center">Press <kbd className="px-1.5 py-0.5 text-xs font-mono bg-gray-700 rounded">Esc</kbd> or click outside to close</p>
        </div>
      </div>
    </div>
  );
};

export default KeyboardShortcutsModal;
