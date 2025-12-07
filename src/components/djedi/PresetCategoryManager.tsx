import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  FolderPlus, 
  Pencil, 
  Trash2, 
  X, 
  Check, 
  Loader2, 
  Folder,
  Calendar,
  Clock,
  BarChart3,
  FileText,
  Star,
  Flag,
  Tag,
  Briefcase,
  Archive,
  Bookmark,
  Heart,
  GripVertical,
  Undo2,
  Redo2,
  History,
  Keyboard,
  RotateCcw,
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ListRestart,
  CheckSquare,
  Square,
  Minus,
  Move,
  AlertCircle,
  FileX,
  Type
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  PresetCategory, 
  CATEGORY_COLORS, 
  CATEGORY_ICONS,
  createPresetCategory,
  updatePresetCategory,
  deletePresetCategory,
  reorderCategories
} from '@/services/presetCategoriesService';
import { BatchRenameModal, RenameOperation } from './BatchRenameModal';

interface Props {
  open: boolean;
  onClose: () => void;
  categories: PresetCategory[];
  presetCounts: Record<string, number>;
  userId: string;
  onUpdate: () => void;
}




// Icon mapping
const iconComponents: Record<string, React.ComponentType<{ className?: string }>> = {
  folder: Folder,
  calendar: Calendar,
  clock: Clock,
  chart: BarChart3,
  file: FileText,
  star: Star,
  flag: Flag,
  tag: Tag,
  briefcase: Briefcase,
  archive: Archive,
  bookmark: Bookmark,
  heart: Heart,
};

export function getCategoryIcon(iconId: string): React.ComponentType<{ className?: string }> {
  return iconComponents[iconId] || Folder;
}

interface DragState {
  isDragging: boolean;
  draggedId: string | null;
  draggedIndex: number | null;
  dropTargetIndex: number | null;
  dropPosition: 'above' | 'below' | null;
}

// Single move details
interface SingleMoveDetails {
  movedCategory: PresetCategory;
  fromIndex: number;
  toIndex: number;
}

// Batch move details for multiple categories
interface BatchMoveDetails {
  movedCategories: PresetCategory[];
  fromIndices: number[];
  toIndices: number[];
  insertPosition: number;
}

// Enhanced history entry with individual or batch move details
interface MoveDetails {
  type: 'single' | 'batch';
  single?: SingleMoveDetails;
  batch?: BatchMoveDetails;
}

interface HistoryEntry {
  id: string;
  order: PresetCategory[];
  timestamp: number;
  moveDetails: MoveDetails;
}

const MAX_UNDO_HISTORY = 10;
const MAX_REDO_HISTORY = 10;
const UNDO_TIMEOUT_MS = 10000;

// Detect OS for keyboard shortcut display
const isMac = typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform);
const modifierKey = isMac ? '⌘' : 'Ctrl';

// Generate unique ID for history entries
const generateHistoryId = () => `history_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

// Format relative time
const formatRelativeTime = (timestamp: number): string => {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.floor(minutes / 60)}h ago`;
};

// Mini Move Preview Component - Shows a single or batch category movement
interface MiniMovePreviewProps {
  moveDetails: MoveDetails;
  compact?: boolean;
}

const MiniMovePreview: React.FC<MiniMovePreviewProps> = ({ moveDetails, compact = false }) => {
  if (moveDetails.type === 'single' && moveDetails.single) {
    const { movedCategory, fromIndex, toIndex } = moveDetails.single;
    const IconComponent = getCategoryIcon(movedCategory.icon);
    const direction = toIndex > fromIndex ? 'down' : 'up';
    const positions = Math.abs(toIndex - fromIndex);
    
    return (
      <div className={`flex items-center gap-2 ${compact ? 'py-0.5' : 'py-1'}`}>
        {/* Category badge */}
        <div 
          className={`flex items-center gap-1.5 px-2 ${compact ? 'py-0.5' : 'py-1'} rounded-md border`}
          style={{ 
            backgroundColor: movedCategory.color + '15',
            borderColor: movedCategory.color + '40'
          }}
        >
          <div
            className={`${compact ? 'w-4 h-4' : 'w-5 h-5'} rounded flex items-center justify-center`}
            style={{ backgroundColor: movedCategory.color + '30' }}
          >
            <IconComponent 
              className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} 
              style={{ color: movedCategory.color }} 
            />
          </div>
          <span 
            className={`${compact ? 'text-[10px]' : 'text-xs'} font-medium truncate max-w-[80px]`}
            style={{ color: movedCategory.color }}
          >
            {movedCategory.name}
          </span>
        </div>
        
        {/* Movement indicator */}
        <div className="flex items-center gap-1">
          <span className={`${compact ? 'text-[10px]' : 'text-xs'} text-gray-400 font-mono`}>
            #{fromIndex + 1}
          </span>
          <ArrowRight className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-gray-400`} />
          <span className={`${compact ? 'text-[10px]' : 'text-xs'} text-gray-400 font-mono`}>
            #{toIndex + 1}
          </span>
        </div>
        
        {/* Direction badge */}
        <div className={`flex items-center gap-0.5 px-1.5 ${compact ? 'py-0' : 'py-0.5'} rounded ${
          direction === 'up' 
            ? 'bg-green-100 dark:bg-green-900/30' 
            : 'bg-red-100 dark:bg-red-900/30'
        }`}>
          <span className={`${compact ? 'text-[9px]' : 'text-[10px]'} font-medium ${
            direction === 'up' 
              ? 'text-green-600 dark:text-green-400' 
              : 'text-red-600 dark:text-red-400'
          }`}>
            {direction === 'up' ? '↑' : '↓'}{positions}
          </span>
        </div>
      </div>
    );
  }
  
  // Batch move preview
  if (moveDetails.type === 'batch' && moveDetails.batch) {
    const { movedCategories, insertPosition } = moveDetails.batch;
    
    return (
      <div className={`flex flex-col gap-1 ${compact ? 'py-0.5' : 'py-1'}`}>
        {/* Batch header */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 px-2 py-0.5 bg-purple-100 dark:bg-purple-900/30 rounded-md border border-purple-200 dark:border-purple-800">
            <Move className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-purple-600 dark:text-purple-400`} />
            <span className={`${compact ? 'text-[10px]' : 'text-xs'} font-medium text-purple-700 dark:text-purple-300`}>
              {movedCategories.length} items
            </span>
          </div>
          <ArrowRight className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-gray-400`} />
          <span className={`${compact ? 'text-[10px]' : 'text-xs'} text-gray-500 font-mono`}>
            position #{insertPosition + 1}
          </span>
        </div>
        
        {/* Category badges - show up to 3, then +N more */}
        <div className="flex flex-wrap items-center gap-1">
          {movedCategories.slice(0, 3).map((category, idx) => {
            const IconComponent = getCategoryIcon(category.icon);
            return (
              <div 
                key={category.id}
                className={`flex items-center gap-1 px-1.5 ${compact ? 'py-0' : 'py-0.5'} rounded border`}
                style={{ 
                  backgroundColor: category.color + '15',
                  borderColor: category.color + '40'
                }}
              >
                <div
                  className="w-3.5 h-3.5 rounded flex items-center justify-center"
                  style={{ backgroundColor: category.color + '30' }}
                >
                  <IconComponent 
                    className="w-2 h-2" 
                    style={{ color: category.color }} 
                  />
                </div>
                <span 
                  className="text-[9px] font-medium truncate max-w-[50px]"
                  style={{ color: category.color }}
                >
                  {category.name}
                </span>
              </div>
            );
          })}
          {movedCategories.length > 3 && (
            <span className="text-[10px] text-gray-500">
              +{movedCategories.length - 3} more
            </span>
          )}
        </div>
      </div>
    );
  }
  
  return null;
};

export function PresetCategoryManager({ open, onClose, categories, presetCounts, userId, onUpdate }: Props) {
  const { toast, dismiss } = useToast();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<PresetCategory | null>(null);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(CATEGORY_COLORS[0].value);
  const [newIcon, setNewIcon] = useState('folder');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [redoing, setRedoing] = useState(false);
  const [reverting, setReverting] = useState(false);
  const [showRevertConfirmation, setShowRevertConfirmation] = useState(false);
  const [historyPanelOpen, setHistoryPanelOpen] = useState(false);
  const [selectiveUndoIndex, setSelectiveUndoIndex] = useState<number | null>(null);
  
  // Multi-select state
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState(false);
  
  // Batch delete state
  const [showBatchDeleteConfirmation, setShowBatchDeleteConfirmation] = useState(false);
  const [batchDeleting, setBatchDeleting] = useState(false);
  
  // Batch rename state
  const [showBatchRenameModal, setShowBatchRenameModal] = useState(false);
  const [batchRenaming, setBatchRenaming] = useState(false);

  // Local categories state for optimistic updates during drag
  const [localCategories, setLocalCategories] = useState<PresetCategory[]>(categories);
  
  // Original order when modal was opened - for "Revert All Changes"
  const [originalOrder, setOriginalOrder] = useState<PresetCategory[]>([]);
  
  // Undo history stack
  const [undoHistory, setUndoHistory] = useState<HistoryEntry[]>([]);
  
  // Redo history stack
  const [redoHistory, setRedoHistory] = useState<HistoryEntry[]>([]);
  
  // Reference to track current toast ID for dismissal
  const toastIdRef = useRef<string | null>(null);

  
  // Refs to store the history for callbacks
  const undoHistoryRef = useRef<HistoryEntry[]>([]);
  const redoHistoryRef = useRef<HistoryEntry[]>([]);
  const localCategoriesRef = useRef<PresetCategory[]>([]);
  const originalOrderRef = useRef<PresetCategory[]>([]);
  const selectedCategoriesRef = useRef<Set<string>>(new Set());
  
  // Refs for keyboard shortcut handling
  const isProcessingRef = useRef(false);
  
  // Keep refs in sync with state
  useEffect(() => {
    undoHistoryRef.current = undoHistory;
  }, [undoHistory]);
  
  useEffect(() => {
    redoHistoryRef.current = redoHistory;
  }, [redoHistory]);
  
  useEffect(() => {
    localCategoriesRef.current = localCategories;
  }, [localCategories]);
  
  useEffect(() => {
    originalOrderRef.current = originalOrder;
  }, [originalOrder]);
  
  useEffect(() => {
    selectedCategoriesRef.current = selectedCategories;
  }, [selectedCategories]);
  
  // Drag and drop state
  const [dragState, setDragState] = useState<DragState>({
    isDragging: false,
    draggedId: null,
    draggedIndex: null,
    dropTargetIndex: null,
    dropPosition: null
  });
  
  const dragNodeRef = useRef<HTMLDivElement | null>(null);
  const ghostRef = useRef<HTMLDivElement | null>(null);

  // Sync local categories with props
  useEffect(() => {
    setLocalCategories(categories);
  }, [categories]);

  // Store original order when modal opens
  useEffect(() => {
    if (open && categories.length > 0) {
      setOriginalOrder([...categories]);
      originalOrderRef.current = [...categories];
    }
  }, [open, categories]);

  const clearAllHistory = useCallback(() => {
    if (toastIdRef.current) {
      dismiss(toastIdRef.current);
      toastIdRef.current = null;
    }
    setUndoHistory([]);
    setRedoHistory([]);
    undoHistoryRef.current = [];
    redoHistoryRef.current = [];
  }, [dismiss]);

  const clearRedoHistory = useCallback(() => {
    setRedoHistory([]);
    redoHistoryRef.current = [];
  }, []);

  const resetForm = useCallback(() => {
    setNewName('');
    setNewColor(CATEGORY_COLORS[0].value);
    setNewIcon('folder');
  }, []);

  const resetDragState = useCallback(() => {
    setDragState({
      isDragging: false,
      draggedId: null,
      draggedIndex: null,
      dropTargetIndex: null,
      dropPosition: null
    });
    if (ghostRef.current) {
      document.body.removeChild(ghostRef.current);
      ghostRef.current = null;
    }
  }, []);
  
  // Clear selection
  const clearSelection = useCallback(() => {
    setSelectedCategories(new Set());
    selectedCategoriesRef.current = new Set();
  }, []);

  useEffect(() => {
    if (!open) {
      setShowCreateForm(false);
      setEditingCategory(null);
      resetForm();
      resetDragState();
      clearAllHistory();
      setOriginalOrder([]);
      originalOrderRef.current = [];
      setShowRevertConfirmation(false);
      setHistoryPanelOpen(false);
      setSelectiveUndoIndex(null);
      clearSelection();
      setSelectionMode(false);
    }
  }, [open, resetForm, resetDragState, clearAllHistory, clearSelection]);

  // Clean up ghost element on unmount
  useEffect(() => {
    return () => {
      if (ghostRef.current) {
        document.body.removeChild(ghostRef.current);
        ghostRef.current = null;
      }
    };
  }, []);

  // Check if current order differs from original order
  const hasChangesFromOriginal = useCallback(() => {
    if (originalOrder.length === 0 || localCategories.length !== originalOrder.length) {
      return false;
    }
    return localCategories.some((cat, index) => cat.id !== originalOrder[index].id);
  }, [localCategories, originalOrder]);

  // Count how many position changes from original
  const countChangesFromOriginal = useCallback(() => {
    if (originalOrder.length === 0 || localCategories.length !== originalOrder.length) {
      return 0;
    }
    return localCategories.filter((cat, index) => cat.id !== originalOrder[index].id).length;
  }, [localCategories, originalOrder]);

  // Selection handlers
  const toggleCategorySelection = useCallback((categoryId: string) => {
    setSelectedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(categoryId)) {
        newSet.delete(categoryId);
      } else {
        newSet.add(categoryId);
      }
      return newSet;
    });
  }, []);
  
  const selectAll = useCallback(() => {
    const allIds = new Set(localCategories.map(c => c.id));
    setSelectedCategories(allIds);
  }, [localCategories]);
  
  const deselectAll = useCallback(() => {
    setSelectedCategories(new Set());
  }, []);
  
  // Check selection state
  const allSelected = localCategories.length > 0 && selectedCategories.size === localCategories.length;
  const someSelected = selectedCategories.size > 0 && selectedCategories.size < localCategories.length;
  const noneSelected = selectedCategories.size === 0;

  // Revert all changes to original order
  const performRevertAll = useCallback(async () => {
    if (originalOrder.length === 0 || isProcessingRef.current) return;
    
    isProcessingRef.current = true;
    setReverting(true);
    setShowRevertConfirmation(false);
    
    if (toastIdRef.current) {
      dismiss(toastIdRef.current);
      toastIdRef.current = null;
    }
    
    setLocalCategories(originalOrder);
    localCategoriesRef.current = originalOrder;
    
    const categoryIds = originalOrder.map(c => c.id);
    const success = await reorderCategories(categoryIds);
    
    setReverting(false);
    isProcessingRef.current = false;
    
    if (success) {
      clearAllHistory();
      toast({
        title: "All changes reverted",
        description: "Category order has been restored to the original state.",
        duration: 3000,
      });
      onUpdate();
    } else {
      setLocalCategories(localCategoriesRef.current);
      toast({
        title: "Revert failed",
        description: "Could not restore the original order. Please try again.",
        variant: "destructive",
        duration: 3000,
      });
    }
  }, [originalOrder, onUpdate, toast, dismiss, clearAllHistory]);

  // Perform undo - can be called with a specific index for selective undo
  const performUndo = useCallback(async (targetIndex?: number) => {
    const history = undoHistoryRef.current;
    if (history.length === 0 || isProcessingRef.current) return;
    
    isProcessingRef.current = true;
    
    const currentOrder = localCategoriesRef.current;
    
    // If targetIndex is provided, undo to that specific point (selective undo)
    // This means undoing all operations from the end up to and including targetIndex
    const undoToIndex = targetIndex !== undefined ? targetIndex : history.length - 1;
    const targetEntry = history[undoToIndex];
    const entriesToUndo = history.slice(undoToIndex);
    const newUndoHistory = history.slice(0, undoToIndex);
    
    if (toastIdRef.current) {
      dismiss(toastIdRef.current);
      toastIdRef.current = null;
    }
    
    setUndoing(true);
    setSelectiveUndoIndex(null);
    
    // Push all undone entries to redo stack (in reverse order for proper redo)
    const redoEntries: HistoryEntry[] = entriesToUndo.map((entry, idx) => {
      const moveDetails: MoveDetails = entry.moveDetails.type === 'single' && entry.moveDetails.single
        ? {
            type: 'single',
            single: {
              movedCategory: entry.moveDetails.single.movedCategory,
              fromIndex: entry.moveDetails.single.toIndex,
              toIndex: entry.moveDetails.single.fromIndex,
            }
          }
        : {
            type: 'batch',
            batch: entry.moveDetails.batch ? {
              movedCategories: entry.moveDetails.batch.movedCategories,
              fromIndices: entry.moveDetails.batch.toIndices,
              toIndices: entry.moveDetails.batch.fromIndices,
              insertPosition: entry.moveDetails.batch.insertPosition
            } : undefined
          };
      
      return {
        id: generateHistoryId(),
        order: idx === 0 ? currentOrder : history[undoToIndex + idx].order,
        timestamp: Date.now(),
        moveDetails
      };
    }).reverse();
    
    const newRedoHistory = [...redoHistoryRef.current, ...redoEntries].slice(-MAX_REDO_HISTORY);
    setRedoHistory(newRedoHistory);
    redoHistoryRef.current = newRedoHistory;
    
    setLocalCategories(targetEntry.order);
    localCategoriesRef.current = targetEntry.order;
    
    setUndoHistory(newUndoHistory);
    undoHistoryRef.current = newUndoHistory;
    
    const categoryIds = targetEntry.order.map(c => c.id);
    const success = await reorderCategories(categoryIds);
    
    setUndoing(false);
    isProcessingRef.current = false;
    
    if (success) {
      const undoneCount = entriesToUndo.length;
      const lastEntry = entriesToUndo[entriesToUndo.length - 1];
      const description = undoneCount > 1 
        ? `Reverted ${undoneCount} operations.`
        : lastEntry.moveDetails.type === 'batch' && lastEntry.moveDetails.batch
          ? `${lastEntry.moveDetails.batch.movedCategories.length} categories restored`
          : lastEntry.moveDetails.single
            ? `"${lastEntry.moveDetails.single.movedCategory.name}" restored to position #${lastEntry.moveDetails.single.fromIndex + 1}`
            : 'Changes undone';
      
      toast({
        title: undoneCount > 1 ? `${undoneCount} changes undone` : "Change undone",
        description,
        duration: 3000,
      });
      onUpdate();
    } else {
      setLocalCategories(currentOrder);
      localCategoriesRef.current = currentOrder;
      setUndoHistory(history);
      undoHistoryRef.current = history;
      setRedoHistory(redoHistoryRef.current.slice(0, -entriesToUndo.length));
      redoHistoryRef.current = redoHistoryRef.current.slice(0, -entriesToUndo.length);
      toast({
        title: "Undo failed",
        description: "Could not restore the previous order. Please try again.",
        variant: "destructive",
        duration: 3000,
      });
    }
  }, [onUpdate, toast, dismiss]);

  // Redo handler
  const performRedo = useCallback(async () => {
    const history = redoHistoryRef.current;
    if (history.length === 0 || isProcessingRef.current) return;
    
    isProcessingRef.current = true;
    
    const currentOrder = localCategoriesRef.current;
    const lastEntry = history[history.length - 1];
    const newRedoHistory = history.slice(0, -1);
    
    if (toastIdRef.current) {
      dismiss(toastIdRef.current);
      toastIdRef.current = null;
    }
    
    setRedoing(true);
    
    const moveDetails: MoveDetails = lastEntry.moveDetails.type === 'single' && lastEntry.moveDetails.single
      ? {
          type: 'single',
          single: {
            movedCategory: lastEntry.moveDetails.single.movedCategory,
            fromIndex: lastEntry.moveDetails.single.toIndex,
            toIndex: lastEntry.moveDetails.single.fromIndex,
          }
        }
      : {
          type: 'batch',
          batch: lastEntry.moveDetails.batch ? {
            movedCategories: lastEntry.moveDetails.batch.movedCategories,
            fromIndices: lastEntry.moveDetails.batch.toIndices,
            toIndices: lastEntry.moveDetails.batch.fromIndices,
            insertPosition: lastEntry.moveDetails.batch.insertPosition
          } : undefined
        };
    
    const undoEntry: HistoryEntry = {
      id: generateHistoryId(),
      order: currentOrder,
      timestamp: Date.now(),
      moveDetails
    };
    const newUndoHistory = [...undoHistoryRef.current, undoEntry].slice(-MAX_UNDO_HISTORY);
    setUndoHistory(newUndoHistory);
    undoHistoryRef.current = newUndoHistory;
    
    setLocalCategories(lastEntry.order);
    localCategoriesRef.current = lastEntry.order;
    
    setRedoHistory(newRedoHistory);
    redoHistoryRef.current = newRedoHistory;
    
    const categoryIds = lastEntry.order.map(c => c.id);
    const success = await reorderCategories(categoryIds);
    
    setRedoing(false);
    isProcessingRef.current = false;
    
    if (success) {
      const description = lastEntry.moveDetails.type === 'batch' && lastEntry.moveDetails.batch
        ? `${lastEntry.moveDetails.batch.movedCategories.length} categories moved`
        : lastEntry.moveDetails.single
          ? `"${lastEntry.moveDetails.single.movedCategory.name}" moved to position #${lastEntry.moveDetails.single.toIndex + 1}`
          : 'Redo applied';
      
      toast({
        title: "Redo applied",
        description,
        duration: 3000,
      });
      onUpdate();
    } else {
      setLocalCategories(currentOrder);
      localCategoriesRef.current = currentOrder;
      setRedoHistory(history);
      redoHistoryRef.current = history;
      setUndoHistory(undoHistoryRef.current.slice(0, -1));
      undoHistoryRef.current = undoHistoryRef.current.slice(0, -1);
      toast({
        title: "Redo failed",
        description: "Could not apply the redo. Please try again.",
        variant: "destructive",
        duration: 3000,
      });
    }
  }, [onUpdate, toast, dismiss]);

  // Keyboard shortcuts handler
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }

      const isMacCmd = isMac && e.metaKey;
      const isCtrl = !isMac && e.ctrlKey;
      const isModifier = isMacCmd || isCtrl;

      if (!isModifier) return;

      // Select all with Ctrl/Cmd + A
      if (e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        e.stopPropagation();
        if (allSelected) {
          deselectAll();
        } else {
          selectAll();
        }
        return;
      }

      if ((e.key === 'z' || e.key === 'Z') && e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        if (redoHistoryRef.current.length > 0 && !isProcessingRef.current) {
          performRedo();
        }
        return;
      }

      if (e.key === 'y' || e.key === 'Y') {
        e.preventDefault();
        e.stopPropagation();
        if (redoHistoryRef.current.length > 0 && !isProcessingRef.current) {
          performRedo();
        }
        return;
      }

      if ((e.key === 'z' || e.key === 'Z') && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        if (undoHistoryRef.current.length > 0 && !isProcessingRef.current) {
          performUndo();
        }
        return;
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open, performUndo, performRedo, selectAll, deselectAll, allSelected]);

  const handleUndo = useCallback(() => {
    performUndo();
  }, [performUndo]);

  const handleRedo = useCallback(() => {
    performRedo();
  }, [performRedo]);

  const handleSelectiveUndo = useCallback((index: number) => {
    performUndo(index);
  }, [performUndo]);

  const pushToUndoHistory = useCallback((previousOrder: PresetCategory[], moveDetails: MoveDetails) => {
    if (toastIdRef.current) {
      dismiss(toastIdRef.current);
    }
    
    clearRedoHistory();
    
    const newEntry: HistoryEntry = {
      id: generateHistoryId(),
      order: previousOrder,
      timestamp: Date.now(),
      moveDetails
    };
    
    setUndoHistory(prev => {
      const newHistory = [...prev, newEntry].slice(-MAX_UNDO_HISTORY);
      undoHistoryRef.current = newHistory;
      return newHistory;
    });
    
    // Show toast with mini-preview of the move
    const title = moveDetails.type === 'batch' && moveDetails.batch
      ? `${moveDetails.batch.movedCategories.length} categories moved`
      : "Category moved";
    
    const { id } = toast({
      title,
      description: (
        <div className="mt-1">
          <MiniMovePreview moveDetails={moveDetails} compact />
        </div>
      ),
      duration: UNDO_TIMEOUT_MS,
      action: (
        <Button
          size="sm"
          variant="outline"
          onClick={() => performUndo()}
          className="bg-amber-600 hover:bg-amber-700 text-white border-0 h-7 px-2"
        >
          <Undo2 className="w-3 h-3 mr-1" />
          Undo
        </Button>
      ),
    });
    
    toastIdRef.current = id;
  }, [toast, dismiss, performUndo, clearRedoHistory]);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setSaving(true);
    await createPresetCategory({
      user_id: userId,
      name: newName.trim(),
      color: newColor,
      icon: newIcon
    });
    setSaving(false);
    setShowCreateForm(false);
    resetForm();
    onUpdate();
  };

  const handleEdit = async () => {
    if (!editingCategory || !newName.trim()) return;
    setSaving(true);
    await updatePresetCategory(editingCategory.id, {
      name: newName.trim(),
      color: newColor,
      icon: newIcon
    });
    setSaving(false);
    setEditingCategory(null);
    resetForm();
    onUpdate();
  };

  const handleDelete = async (categoryId: string) => {
    setDeleting(categoryId);
    await deletePresetCategory(categoryId);
    setDeleting(null);
    // Remove from selection if selected
    if (selectedCategories.has(categoryId)) {
      setSelectedCategories(prev => {
        const newSet = new Set(prev);
        newSet.delete(categoryId);
        return newSet;
      });
    }
    onUpdate();
    onUpdate();
  };

  // Batch delete handler
  const handleBatchDelete = async () => {
    if (selectedCategories.size === 0 || batchDeleting) return;
    
    setBatchDeleting(true);
    setShowBatchDeleteConfirmation(false);
    
    const categoriesToDelete = localCategories.filter(c => selectedCategories.has(c.id));
    const totalPresets = categoriesToDelete.reduce((sum, cat) => sum + (presetCounts[cat.id] || 0), 0);
    
    // Delete categories one by one
    let successCount = 0;
    let failCount = 0;
    
    for (const category of categoriesToDelete) {
      try {
        await deletePresetCategory(category.id);
        successCount++;
      } catch (error) {
        failCount++;
        console.error(`Failed to delete category ${category.name}:`, error);
      }
    }
    
    setBatchDeleting(false);
    clearSelection();
    
    if (failCount === 0) {
      toast({
        title: `${successCount} categories deleted`,
        description: totalPresets > 0 
          ? `${totalPresets} preset${totalPresets !== 1 ? 's' : ''} have been unassigned from ${totalPresets !== 1 ? 'these' : 'this'} categor${successCount !== 1 ? 'ies' : 'y'}.`
          : `${successCount} categor${successCount !== 1 ? 'ies' : 'y'} successfully deleted.`,
        duration: 4000,
      });
    } else if (successCount > 0) {
      toast({
        title: `Partial deletion`,
        description: `${successCount} categories deleted, ${failCount} failed.`,
        variant: "destructive",
        duration: 4000,
      });
    } else {
      toast({
        title: "Delete failed",
        description: "Could not delete the selected categories. Please try again.",
        variant: "destructive",
        duration: 4000,
      });
    }
    
    onUpdate();
    onUpdate();
  };

  // Batch rename handler - stores original names for undo
  const handleBatchRename = async (operations: RenameOperation[]): Promise<boolean> => {
    if (operations.length === 0 || batchRenaming) return false;
    
    setBatchRenaming(true);
    
    // Store original names for potential undo
    const originalNames: Record<string, string> = {};
    operations.forEach(op => {
      originalNames[op.categoryId] = op.originalName;
    });
    
    let successCount = 0;
    let failCount = 0;
    
    // Rename categories one by one
    for (const operation of operations) {
      try {
        await updatePresetCategory(operation.categoryId, {
          name: operation.newName
        });
        successCount++;
      } catch (error) {
        failCount++;
        console.error(`Failed to rename category ${operation.originalName}:`, error);
      }
    }
    
    setBatchRenaming(false);
    
    if (failCount === 0) {
      toast({
        title: `${successCount} categories renamed`,
        description: `Successfully renamed ${successCount} categor${successCount !== 1 ? 'ies' : 'y'}.`,
        duration: 4000,
        action: (
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              // Undo the rename operation
              setBatchRenaming(true);
              for (const operation of operations) {
                try {
                  await updatePresetCategory(operation.categoryId, {
                    name: operation.originalName
                  });
                } catch (error) {
                  console.error(`Failed to undo rename for ${operation.newName}:`, error);
                }
              }
              setBatchRenaming(false);
              onUpdate();
              toast({
                title: "Rename undone",
                description: `Restored original names for ${operations.length} categor${operations.length !== 1 ? 'ies' : 'y'}.`,
                duration: 3000,
              });
            }}
            className="bg-purple-600 hover:bg-purple-700 text-white border-0 h-7 px-2"
          >
            <Undo2 className="w-3 h-3 mr-1" />
            Undo
          </Button>
        ),
      });
      clearSelection();
      onUpdate();
      return true;
    } else if (successCount > 0) {
      toast({
        title: `Partial rename`,
        description: `${successCount} categories renamed, ${failCount} failed.`,
        variant: "destructive",
        duration: 4000,
      });
      onUpdate();
      return false;
    } else {
      toast({
        title: "Rename failed",
        description: "Could not rename the selected categories. Please try again.",
        variant: "destructive",
        duration: 4000,
      });
      return false;
    }
  };

  // Get selected categories data for batch delete confirmation
  const getSelectedCategoriesData = useCallback(() => {
    return localCategories.filter(c => selectedCategories.has(c.id)).map(cat => ({
      ...cat,
      presetCount: presetCounts[cat.id] || 0
    }));
  }, [localCategories, selectedCategories, presetCounts]);

  // Get selected categories for batch rename
  const getSelectedCategoriesForRename = useCallback(() => {
    return localCategories.filter(c => selectedCategories.has(c.id));
  }, [localCategories, selectedCategories]);


  const startEdit = (category: PresetCategory) => {
    setEditingCategory(category);
    setNewName(category.name);
    setNewColor(category.color);
    setNewIcon(category.icon);
    setShowCreateForm(false);
  };

  const cancelEdit = () => {
    setEditingCategory(null);
    resetForm();
  };


  const createGhostElement = (element: HTMLElement, category: PresetCategory, selectedCount: number) => {
    const ghost = element.cloneNode(true) as HTMLDivElement;
    ghost.style.position = 'fixed';
    ghost.style.pointerEvents = 'none';
    ghost.style.zIndex = '9999';
    ghost.style.width = `${element.offsetWidth}px`;
    ghost.style.opacity = '0.9';
    ghost.style.transform = 'rotate(2deg) scale(1.02)';
    ghost.style.boxShadow = '0 10px 40px rgba(0,0,0,0.3)';
    ghost.style.borderRadius = '8px';
    ghost.style.backgroundColor = '#fff';
    ghost.style.border = selectedCount > 1 ? '2px solid #9333EA' : '2px solid #F59E0B';
    
    // Add badge for multiple items
    if (selectedCount > 1) {
      const badge = document.createElement('div');
      badge.style.position = 'absolute';
      badge.style.top = '-8px';
      badge.style.right = '-8px';
      badge.style.backgroundColor = '#9333EA';
      badge.style.color = 'white';
      badge.style.borderRadius = '9999px';
      badge.style.padding = '2px 8px';
      badge.style.fontSize = '12px';
      badge.style.fontWeight = 'bold';
      badge.textContent = `${selectedCount}`;
      ghost.appendChild(badge);
    }
    
    document.body.appendChild(ghost);
    return ghost;
  };

  // Drag handlers
  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, category: PresetCategory, index: number) => {
    if (editingCategory) return;
    
    const target = e.currentTarget;
    dragNodeRef.current = target;
    
    // If dragging a selected item, drag all selected items
    // If dragging an unselected item, only drag that item (and optionally add to selection)
    const isSelected = selectedCategories.has(category.id);
    const dragCount = isSelected ? selectedCategories.size : 1;
    
    // If not selected and we have other selections, add this to selection
    if (!isSelected && selectedCategories.size > 0) {
      // Clear selection and only drag this item
      clearSelection();
    }
    
    const ghost = createGhostElement(target, category, dragCount);
    ghostRef.current = ghost;
    
    const emptyImg = new Image();
    emptyImg.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    e.dataTransfer.setDragImage(emptyImg, 0, 0);
    
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', category.id);
    
    setDragState({
      isDragging: true,
      draggedId: category.id,
      draggedIndex: index,
      dropTargetIndex: null,
      dropPosition: null
    });
    
    setTimeout(() => {
      target.classList.add('opacity-30');
      // Also dim other selected items
      if (isSelected) {
        selectedCategories.forEach(id => {
          if (id !== category.id) {
            const el = document.querySelector(`[data-category-id="${id}"]`);
            if (el) el.classList.add('opacity-30');
          }
        });
      }
    }, 0);
  };

  const handleDrag = (e: React.DragEvent<HTMLDivElement>) => {
    if (ghostRef.current && e.clientX !== 0 && e.clientY !== 0) {
      ghostRef.current.style.left = `${e.clientX - 20}px`;
      ghostRef.current.style.top = `${e.clientY - 20}px`;
    }
  };

  const handleDragEnd = (e: React.DragEvent<HTMLDivElement>) => {
    if (dragNodeRef.current) {
      dragNodeRef.current.classList.remove('opacity-30');
    }
    // Remove opacity from all selected items
    selectedCategories.forEach(id => {
      const el = document.querySelector(`[data-category-id="${id}"]`);
      if (el) el.classList.remove('opacity-30');
    });
    resetDragState();
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    
    if (dragState.draggedIndex === null || dragState.draggedIndex === index) {
      setDragState(prev => ({ ...prev, dropTargetIndex: null, dropPosition: null }));
      return;
    }
    
    const rect = e.currentTarget.getBoundingClientRect();
    const midY = rect.top + rect.height / 2;
    const position = e.clientY < midY ? 'above' : 'below';
    
    setDragState(prev => ({
      ...prev,
      dropTargetIndex: index,
      dropPosition: position
    }));
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    const relatedTarget = e.relatedTarget as HTMLElement;
    if (!relatedTarget || !e.currentTarget.parentElement?.contains(relatedTarget)) {
      setDragState(prev => ({ ...prev, dropTargetIndex: null, dropPosition: null }));
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>, targetIndex: number) => {
    e.preventDefault();
    
    const { draggedIndex, dropPosition, draggedId } = dragState;
    
    if (draggedIndex === null || draggedIndex === targetIndex) {
      resetDragState();
      return;
    }
    
    const previousOrder = [...localCategories];
    const draggedItem = localCategories[draggedIndex];
    const isSelected = draggedId ? selectedCategories.has(draggedId) : false;
    const itemsToMove = isSelected && selectedCategories.size > 1
      ? localCategories.filter(c => selectedCategories.has(c.id))
      : [draggedItem];
    
    // Get indices of items to move
    const indicesToMove = itemsToMove.map(item => localCategories.findIndex(c => c.id === item.id));
    
    // Create new array without the items being moved
    let newCategories = localCategories.filter(c => !itemsToMove.some(m => m.id === c.id));
    
    // Calculate insert position
    let insertIndex = targetIndex;
    
    // Adjust for removed items before target
    const removedBeforeTarget = indicesToMove.filter(i => i < targetIndex).length;
    insertIndex -= removedBeforeTarget;
    
    // Adjust for drop position
    if (dropPosition === 'below') {
      insertIndex += 1;
    }
    
    // Ensure insertIndex is within bounds
    insertIndex = Math.max(0, Math.min(insertIndex, newCategories.length));
    
    // Insert items at new position
    newCategories.splice(insertIndex, 0, ...itemsToMove);
    
    // Calculate new indices for moved items
    const newIndices = itemsToMove.map((_, idx) => insertIndex + idx);
    
    // Create move details
    const moveDetails: MoveDetails = itemsToMove.length > 1
      ? {
          type: 'batch',
          batch: {
            movedCategories: itemsToMove,
            fromIndices: indicesToMove,
            toIndices: newIndices,
            insertPosition: insertIndex
          }
        }
      : {
          type: 'single',
          single: {
            movedCategory: draggedItem,
            fromIndex: draggedIndex,
            toIndex: insertIndex
          }
        };
    
    setLocalCategories(newCategories);
    localCategoriesRef.current = newCategories;
    resetDragState();
    
    setReordering(true);
    const categoryIds = newCategories.map(c => c.id);
    const success = await reorderCategories(categoryIds);
    setReordering(false);
    
    if (success) {
      pushToUndoHistory(previousOrder, moveDetails);
      // Clear selection after successful batch move
      if (itemsToMove.length > 1) {
        clearSelection();
      }
      onUpdate();
    } else {
      setLocalCategories(categories);
      localCategoriesRef.current = categories;
      toast({
        title: "Reorder failed",
        description: "Could not save the new order. Please try again.",
        variant: "destructive",
        duration: 3000,
      });
    }
  };

  const CategoryForm = ({ isEdit }: { isEdit: boolean }) => (
    <div className="space-y-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border">
      <div className="space-y-2">
        <Label>Category Name</Label>
        <Input
          placeholder="e.g., Weekly Reports, Quarterly Audits..."
          value={newName}
          onChange={e => setNewName(e.target.value)}
          autoFocus
        />
      </div>

      <div className="space-y-2">
        <Label>Color</Label>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_COLORS.map(color => (
            <button
              key={color.id}
              onClick={() => setNewColor(color.value)}
              className={`w-7 h-7 rounded-full border-2 transition-all ${
                newColor === color.value 
                  ? 'border-gray-900 dark:border-white scale-110' 
                  : 'border-transparent hover:scale-105'
              }`}
              style={{ backgroundColor: color.value }}
              title={color.name}
            />
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Icon</Label>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_ICONS.map(icon => {
            const IconComponent = iconComponents[icon.id];
            return (
              <button
                key={icon.id}
                onClick={() => setNewIcon(icon.id)}
                className={`p-2 rounded-lg border-2 transition-all ${
                  newIcon === icon.id 
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/30' 
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                }`}
                title={icon.name}
              >
                <IconComponent className="w-4 h-4" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-2 pt-2">
        <Button
          onClick={isEdit ? handleEdit : handleCreate}
          disabled={!newName.trim() || saving}
          className="bg-amber-600 hover:bg-amber-700"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 mr-1 animate-spin" />
          ) : (
            <Check className="w-4 h-4 mr-1" />
          )}
          {isEdit ? 'Save Changes' : 'Create Category'}
        </Button>
        <Button
          variant="outline"
          onClick={isEdit ? cancelEdit : () => { setShowCreateForm(false); resetForm(); }}
        >
          Cancel
        </Button>
      </div>
    </div>
  );

  // Drop indicator component
  const DropIndicator = ({ position }: { position: 'above' | 'below' }) => (
    <div 
      className={`absolute left-0 right-0 h-1 bg-amber-500 rounded-full z-10 transition-opacity ${
        position === 'above' ? '-top-1' : '-bottom-1'
      }`}
    >
      <div className={`absolute w-3 h-3 bg-amber-500 rounded-full -left-1 -top-1`} />
      <div className={`absolute w-3 h-3 bg-amber-500 rounded-full -right-1 -top-1`} />
    </div>
  );

  // Keyboard shortcuts hint component
  const KeyboardShortcutsHint = () => {
    const hasHistory = undoHistory.length > 0 || redoHistory.length > 0;
    if (!hasHistory) return null;
    
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="inline-flex items-center gap-1.5 px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded-md cursor-help">
              <Keyboard className="w-3.5 h-3.5 text-gray-500" />
              <span className="text-xs text-gray-600 dark:text-gray-400">Shortcuts</span>
            </div>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="p-3 max-w-xs">
            <div className="space-y-2">
              <p className="text-xs font-medium text-gray-900 dark:text-gray-100 mb-2">
                Keyboard Shortcuts
              </p>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs text-gray-600 dark:text-gray-400">Undo</span>
                  <div className="flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-gray-200 dark:bg-gray-700 rounded border border-gray-300 dark:border-gray-600">
                      {modifierKey}
                    </kbd>
                    <span className="text-[10px] text-gray-400">+</span>
                    <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-gray-200 dark:bg-gray-700 rounded border border-gray-300 dark:border-gray-600">
                      Z
                    </kbd>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs text-gray-600 dark:text-gray-400">Redo</span>
                  <div className="flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-gray-200 dark:bg-gray-700 rounded border border-gray-300 dark:border-gray-600">
                      {modifierKey}
                    </kbd>
                    <span className="text-[10px] text-gray-400">+</span>
                    <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-gray-200 dark:bg-gray-700 rounded border border-gray-300 dark:border-gray-600">
                      Shift
                    </kbd>
                    <span className="text-[10px] text-gray-400">+</span>
                    <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-gray-200 dark:bg-gray-700 rounded border border-gray-300 dark:border-gray-600">
                      Z
                    </kbd>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs text-gray-600 dark:text-gray-400">Select All</span>
                  <div className="flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-gray-200 dark:bg-gray-700 rounded border border-gray-300 dark:border-gray-600">
                      {modifierKey}
                    </kbd>
                    <span className="text-[10px] text-gray-400">+</span>
                    <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-gray-200 dark:bg-gray-700 rounded border border-gray-300 dark:border-gray-600">
                      A
                    </kbd>
                  </div>
                </div>
              </div>
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  };

  // Selective History Panel Component
  const SelectiveHistoryPanel = () => {
    const undoCount = undoHistory.length;
    const redoCount = redoHistory.length;
    
    if (undoCount === 0 && redoCount === 0) return null;
    
    return (
      <Collapsible open={historyPanelOpen} onOpenChange={setHistoryPanelOpen}>
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 border border-amber-200 dark:border-amber-800 rounded-lg overflow-hidden">
          {/* Header */}
          <CollapsibleTrigger asChild>
            <button className="w-full flex items-center justify-between gap-2 p-3 hover:bg-amber-100/50 dark:hover:bg-amber-900/30 transition-colors">
              <div className="flex items-center gap-2">
                <div className="relative">
                  <History className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  {(undoCount + redoCount) > 0 && (
                    <div className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-amber-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                      {undoCount + redoCount}
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-start">
                  <span className="text-sm font-medium text-amber-800 dark:text-amber-200">
                    Change History
                  </span>
                  <span className="text-xs text-amber-600 dark:text-amber-400">
                    {undoCount} undo{undoCount !== 1 ? 's' : ''} • {redoCount} redo{redoCount !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <KeyboardShortcutsHint />
                {historyPanelOpen ? (
                  <ChevronUp className="w-4 h-4 text-amber-600" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-amber-600" />
                )}
              </div>
            </button>
          </CollapsibleTrigger>
          
          <CollapsibleContent>
            <div className="border-t border-amber-200 dark:border-amber-800">
              {/* Quick action buttons */}
              <div className="flex items-center gap-2 p-3 border-b border-amber-200/50 dark:border-amber-800/50">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        size="sm"
                        onClick={handleUndo}
                        disabled={undoing || redoing || undoCount === 0}
                        className="flex-1 bg-amber-600 hover:bg-amber-700 text-white disabled:opacity-50"
                      >
                        {undoing ? (
                          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                        ) : (
                          <Undo2 className="w-3 h-3 mr-1" />
                        )}
                        Undo Last
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="text-xs">
                      <span>{modifierKey}+Z</span>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        size="sm"
                        onClick={handleRedo}
                        disabled={undoing || redoing || redoCount === 0}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
                      >
                        {redoing ? (
                          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                        ) : (
                          <Redo2 className="w-3 h-3 mr-1" />
                        )}
                        Redo
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="text-xs">
                      <span>{modifierKey}+Shift+Z</span>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                
                <Button
                  size="sm"
                  variant="outline"
                  onClick={clearAllHistory}
                  className="border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300"
                  title="Clear all history"
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>
              
              {/* History list with selective undo */}
              <div className="max-h-64 overflow-y-auto">
                {undoHistory.length > 0 && (
                  <div className="p-2">
                    <div className="flex items-center gap-1.5 px-2 py-1 mb-1">
                      <Undo2 className="w-3 h-3 text-amber-600" />
                      <span className="text-[10px] font-medium text-amber-700 dark:text-amber-300 uppercase tracking-wide">
                        Undo History (click to undo to this point)
                      </span>
                    </div>
                    <div className="space-y-1">
                      {[...undoHistory].reverse().map((entry, reversedIndex) => {
                        const actualIndex = undoHistory.length - 1 - reversedIndex;
                        const isHovered = selectiveUndoIndex === actualIndex;
                        const willBeUndone = selectiveUndoIndex !== null && actualIndex >= selectiveUndoIndex;
                        
                        return (
                          <button
                            key={entry.id}
                            onClick={() => handleSelectiveUndo(actualIndex)}
                            onMouseEnter={() => setSelectiveUndoIndex(actualIndex)}
                            onMouseLeave={() => setSelectiveUndoIndex(null)}
                            disabled={undoing || redoing}
                            className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md border transition-all text-left ${
                              willBeUndone
                                ? 'bg-amber-100 dark:bg-amber-900/40 border-amber-300 dark:border-amber-700'
                                : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-amber-300'
                            } ${undoing || redoing ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                          >
                            <div className="flex-1 min-w-0">
                              <MiniMovePreview moveDetails={entry.moveDetails} compact />
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <span className="text-[10px] text-gray-400">
                                {formatRelativeTime(entry.timestamp)}
                              </span>
                              {willBeUndone && (
                                <div className="flex items-center gap-1 px-1.5 py-0.5 bg-amber-200 dark:bg-amber-800 rounded">
                                  <Undo2 className="w-2.5 h-2.5 text-amber-700 dark:text-amber-300" />
                                  <span className="text-[9px] font-medium text-amber-700 dark:text-amber-300">
                                    {undoHistory.length - actualIndex}
                                  </span>
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                
                {redoHistory.length > 0 && (
                  <div className="p-2 border-t border-amber-200/50 dark:border-amber-800/50">
                    <div className="flex items-center gap-1.5 px-2 py-1 mb-1">
                      <Redo2 className="w-3 h-3 text-blue-600" />
                      <span className="text-[10px] font-medium text-blue-700 dark:text-blue-300 uppercase tracking-wide">
                        Redo History
                      </span>
                    </div>
                    <div className="space-y-1">
                      {[...redoHistory].reverse().map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center gap-2 px-2 py-1.5 rounded-md border bg-blue-50/50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800"
                        >
                          <div className="flex-1 min-w-0">
                            <MiniMovePreview moveDetails={entry.moveDetails} compact />
                          </div>
                          <span className="text-[10px] text-gray-400 flex-shrink-0">
                            {formatRelativeTime(entry.timestamp)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </CollapsibleContent>
        </div>
      </Collapsible>
    );
  };

  // Selection toolbar component
  const SelectionToolbar = () => {
    if (localCategories.length < 2) return null;
    
    return (
      <div className="flex items-center justify-between gap-2 p-2 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3">
          {/* Select All checkbox */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (allSelected) {
                  deselectAll();
                } else {
                  selectAll();
                }
              }}
              className="flex items-center gap-2 px-2 py-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              {allSelected ? (
                <CheckSquare className="w-4 h-4 text-purple-600" />
              ) : someSelected ? (
                <div className="relative">
                  <Square className="w-4 h-4 text-gray-400" />
                  <Minus className="w-3 h-3 text-purple-600 absolute top-0.5 left-0.5" />
                </div>
              ) : (
                <Square className="w-4 h-4 text-gray-400" />
              )}
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                {allSelected ? 'Deselect All' : 'Select All'}
              </span>
            </button>
          </div>
          
          {/* Selection count */}
          {selectedCategories.size > 0 && (
            <div className="flex items-center gap-1.5 px-2 py-1 bg-purple-100 dark:bg-purple-900/30 rounded-md">
              <span className="text-xs font-medium text-purple-700 dark:text-purple-300">
                {selectedCategories.size} selected
              </span>
            </div>
          )}
        </div>
        
        {/* Actions for selected items */}
        {selectedCategories.size > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            {/* Batch Rename Button */}
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowBatchRenameModal(true)}
              disabled={batchRenaming || dragState.isDragging}
              className="h-7 px-2 text-xs border-purple-300 text-purple-700 hover:bg-purple-50 hover:border-purple-400"
            >
              {batchRenaming ? (
                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
              ) : (
                <Type className="w-3 h-3 mr-1" />
              )}
              Batch Rename
            </Button>
            {/* Delete Selected Button */}
            <Button
              size="sm"
              variant="destructive"
              onClick={() => setShowBatchDeleteConfirmation(true)}
              disabled={batchDeleting || dragState.isDragging}
              className="h-7 px-2 text-xs bg-red-600 hover:bg-red-700"
            >
              {batchDeleting ? (
                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
              ) : (
                <Trash2 className="w-3 h-3 mr-1" />
              )}
              Delete
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={clearSelection}
              className="h-7 px-2 text-xs text-gray-600 hover:text-gray-900"
            >
              <X className="w-3 h-3 mr-1" />
              Clear
            </Button>
          </div>
        )}

      </div>
    );
  };

  // Batch Delete Confirmation Dialog Component
  const BatchDeleteConfirmDialog = () => {
    const selectedData = getSelectedCategoriesData();
    const totalPresets = selectedData.reduce((sum, cat) => sum + cat.presetCount, 0);
    const categoriesWithPresets = selectedData.filter(cat => cat.presetCount > 0);
    
    return (
      <AlertDialog open={showBatchDeleteConfirmation} onOpenChange={setShowBatchDeleteConfirmation}>
        <AlertDialogContent className="sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              Delete {selectedData.length} Categories?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-4">
                <p className="text-gray-600 dark:text-gray-400">
                  You are about to delete the following categories. This action cannot be undone.
                </p>
                
                {/* Categories to be deleted */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 pb-1.5 border-b border-red-200 dark:border-red-800">
                    <Trash2 className="w-3.5 h-3.5 text-red-500" />
                    <span className="text-xs font-medium text-red-700 dark:text-red-300">
                      Categories to Delete
                    </span>
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                    {selectedData.map((category) => {
                      const IconComponent = getCategoryIcon(category.icon);
                      return (
                        <div
                          key={category.id}
                          className="flex items-center gap-2 px-2 py-1.5 rounded-md border bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800"
                        >
                          <div
                            className="w-6 h-6 rounded flex items-center justify-center flex-shrink-0"
                            style={{ backgroundColor: category.color + '25' }}
                          >
                            <IconComponent 
                              className="w-3.5 h-3.5" 
                              style={{ color: category.color }} 
                            />
                          </div>
                          <span className="text-sm font-medium text-gray-800 dark:text-gray-200 flex-1 truncate">
                            {category.name}
                          </span>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            {category.presetCount > 0 ? (
                              <span className="text-xs px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded">
                                {category.presetCount} preset{category.presetCount !== 1 ? 's' : ''}
                              </span>
                            ) : (
                              <span className="text-xs text-gray-400">No presets</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                
                {/* Warning about presets */}
                {totalPresets > 0 && (
                  <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                          {totalPresets} preset{totalPresets !== 1 ? 's' : ''} will be unassigned
                        </p>
                        <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                          {categoriesWithPresets.length === 1 
                            ? `The category "${categoriesWithPresets[0].name}" contains ${categoriesWithPresets[0].presetCount} preset${categoriesWithPresets[0].presetCount !== 1 ? 's' : ''}.`
                            : `${categoriesWithPresets.length} categories contain presets that will be unassigned.`
                          }
                          {' '}The presets themselves will not be deleted, but they will no longer be organized in these categories.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Summary */}
                <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <FileX className="w-4 h-4 text-red-600" />
                    <span className="text-sm font-medium text-red-800 dark:text-red-200">
                      Deletion Summary
                    </span>
                  </div>
                  <ul className="text-sm text-red-700 dark:text-red-300 space-y-1">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-red-500 rounded-full" />
                      <span>{selectedData.length} categor{selectedData.length !== 1 ? 'ies' : 'y'} will be permanently deleted</span>
                    </li>
                    {totalPresets > 0 && (
                      <li className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
                        <span>{totalPresets} preset{totalPresets !== 1 ? 's' : ''} will be unassigned (not deleted)</span>
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={batchDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBatchDelete}
              disabled={batchDeleting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {batchDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete {selectedData.length} Categories
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  };



  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Folder className="w-5 h-5 text-amber-600" />
            Manage Categories
            {(reordering || undoing || redoing) && (
              <Loader2 className="w-4 h-4 animate-spin text-amber-600 ml-2" />
            )}
            {(undoHistory.length > 0 || redoHistory.length > 0) && !reordering && !undoing && !redoing && (
              <div className="ml-auto flex items-center gap-1">
                {undoHistory.length > 0 && (
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="flex items-center gap-0.5 px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 rounded-full cursor-help">
                          <Undo2 className="w-3 h-3 text-amber-600" />
                          <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
                            {undoHistory.length}
                          </span>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="text-xs">
                        <span>{modifierKey}+Z to undo</span>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )}
                {redoHistory.length > 0 && (
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="flex items-center gap-0.5 px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 rounded-full cursor-help">
                          <Redo2 className="w-3 h-3 text-blue-600" />
                          <span className="text-xs font-medium text-blue-700 dark:text-blue-300">
                            {redoHistory.length}
                          </span>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="text-xs">
                        <span>{modifierKey}+Shift+Z to redo</span>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )}
              </div>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Create new category button */}
          {!showCreateForm && !editingCategory && (
            <Button
              variant="outline"
              onClick={() => setShowCreateForm(true)}
              className="w-full border-dashed border-2 hover:border-amber-400 hover:bg-amber-50"
            >
              <FolderPlus className="w-4 h-4 mr-2" />
              Create New Category
            </Button>
          )}

          {/* Create form */}
          {showCreateForm && <CategoryForm isEdit={false} />}

          {/* Edit form */}
          {editingCategory && <CategoryForm isEdit={true} />}

          {/* Selection Toolbar */}
          {!showCreateForm && !editingCategory && <SelectionToolbar />}

          {/* Selective History Panel */}
          <SelectiveHistoryPanel />

          {/* Drag instructions */}
          {localCategories.length > 1 && !showCreateForm && !editingCategory && (
            <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 dark:bg-gray-800 px-3 py-2 rounded-lg">
              <GripVertical className="w-3.5 h-3.5" />
              <span>
                {selectedCategories.size > 1 
                  ? `Drag to move ${selectedCategories.size} selected categories together`
                  : 'Drag categories to reorder • Select multiple to move as a group'
                }
              </span>
            </div>
          )}

          {/* Categories list */}
          <div className="space-y-2">
            {localCategories.length === 0 && !showCreateForm ? (
              <div className="text-center py-8 text-gray-500">
                <Folder className="w-12 h-12 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No categories yet</p>
                <p className="text-xs">Create categories to organize your presets</p>
              </div>
            ) : (
              localCategories.map((category, index) => {
                const IconComponent = getCategoryIcon(category.icon);
                const count = presetCounts[category.id] || 0;
                const isEditing = editingCategory?.id === category.id;
                const isDragged = dragState.draggedId === category.id;
                const isDropTarget = dragState.dropTargetIndex === index;
                const showDropAbove = isDropTarget && dragState.dropPosition === 'above';
                const showDropBelow = isDropTarget && dragState.dropPosition === 'below';
                const isSelected = selectedCategories.has(category.id);
                const isPartOfDrag = dragState.isDragging && isSelected && dragState.draggedId !== category.id && selectedCategories.has(dragState.draggedId || '');

                return (
                  <div
                    key={category.id}
                    data-category-id={category.id}
                    draggable={!isEditing && !editingCategory}
                    onDragStart={(e) => handleDragStart(e, category, index)}
                    onDrag={handleDrag}
                    onDragEnd={handleDragEnd}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, index)}
                    className={`relative flex items-center gap-3 p-3 rounded-lg border transition-all ${
                      isEditing 
                        ? 'border-amber-300 bg-amber-50 dark:bg-amber-900/20' 
                        : isDragged || isPartOfDrag
                        ? 'opacity-30 border-amber-300 bg-amber-50'
                        : isDropTarget
                        ? 'border-amber-400 bg-amber-50/50'
                        : isSelected
                        ? 'border-purple-400 bg-purple-50 dark:bg-purple-900/20'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                    } ${!isEditing && !editingCategory ? 'cursor-grab active:cursor-grabbing' : ''}`}
                  >
                    {showDropAbove && <DropIndicator position="above" />}
                    {showDropBelow && <DropIndicator position="below" />}
                    
                    {/* Checkbox for selection */}
                    <div 
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleCategorySelection(category.id);
                      }}
                      className="flex items-center justify-center cursor-pointer"
                    >
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleCategorySelection(category.id)}
                        className={`${isSelected ? 'border-purple-600 bg-purple-600 text-white' : 'border-gray-300'}`}
                      />
                    </div>
                    
                    <div className={`transition-colors ${
                      isDragged ? 'text-amber-400' : isSelected ? 'text-purple-400' : 'text-gray-400 hover:text-gray-600'
                    }`}>
                      <GripVertical className="w-4 h-4" />
                    </div>
                    
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: category.color + '20' }}
                    >
                      <IconComponent 
                        className="w-4 h-4" 
                        style={{ color: category.color }} 
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{category.name}</p>
                      <p className="text-xs text-gray-500">
                        {count} preset{count !== 1 ? 's' : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          startEdit(category);
                        }}
                        disabled={isEditing || dragState.isDragging}
                        className="p-1.5 rounded hover:bg-blue-100 text-blue-600 disabled:opacity-50 transition-colors"
                        title="Edit category"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(category.id);
                        }}
                        disabled={deleting === category.id || dragState.isDragging}
                        className="p-1.5 rounded hover:bg-red-100 text-red-600 disabled:opacity-50 transition-colors"
                        title="Delete category"
                      >
                        {deleting === category.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Info text */}
          {localCategories.length > 0 && (
            <p className="text-xs text-gray-500 text-center">
              Deleting a category will unassign all presets from it (presets won't be deleted)
            </p>
          )}
        </div>

        {/* Footer with Revert All and Done buttons */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t">
          {hasChangesFromOriginal() && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowRevertConfirmation(true)}
                    disabled={reverting || undoing || redoing || reordering}
                    className="border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20"
                  >
                    {reverting ? (
                      <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    ) : (
                      <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                    )}
                    Revert All
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs">
                  <span>Restore original order from when modal was opened</span>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          
          <div className="flex-1" />
          
          <Button variant="outline" onClick={onClose}>
            Done
          </Button>
        </div>
      </DialogContent>

      {/* Revert All Confirmation Dialog */}
      <AlertDialog open={showRevertConfirmation} onOpenChange={setShowRevertConfirmation}>
        <AlertDialogContent className="sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Revert All Changes?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-4">
                <p>
                  This will undo all category reorder operations and restore the original order from when this modal was opened.
                </p>
                
                {/* Visual Preview - Side by Side Comparison */}
                <div className="grid grid-cols-2 gap-3">
                  {/* Original Order */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 pb-1.5 border-b border-green-200 dark:border-green-800">
                      <div className="w-2 h-2 bg-green-500 rounded-full" />
                      <span className="text-xs font-medium text-green-700 dark:text-green-300">
                        Original Order
                      </span>
                    </div>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {originalOrder.map((category, index) => {
                        const IconComponent = getCategoryIcon(category.icon);
                        const currentIndex = localCategories.findIndex(c => c.id === category.id);
                        const hasMoved = currentIndex !== index;
                        
                        return (
                          <div
                            key={category.id}
                            className={`flex items-center gap-2 px-2 py-1.5 rounded-md border transition-all ${
                              hasMoved
                                ? 'bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700'
                                : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
                            }`}
                          >
                            <span className="text-[10px] font-mono text-gray-400 w-4">
                              {index + 1}.
                            </span>
                            <div
                              className="w-5 h-5 rounded flex items-center justify-center flex-shrink-0"
                              style={{ backgroundColor: category.color + '25' }}
                            >
                              <IconComponent 
                                className="w-3 h-3" 
                                style={{ color: category.color }} 
                              />
                            </div>
                            <span className={`text-xs truncate flex-1 ${
                              hasMoved 
                                ? 'font-medium text-green-700 dark:text-green-300' 
                                : 'text-gray-600 dark:text-gray-400'
                            }`}>
                              {category.name}
                            </span>
                            {hasMoved && (
                              <div className="w-1.5 h-1.5 bg-green-500 rounded-full flex-shrink-0" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  
                  {/* Current Order */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 pb-1.5 border-b border-amber-200 dark:border-amber-800">
                      <div className="w-2 h-2 bg-amber-500 rounded-full" />
                      <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
                        Current Order
                      </span>
                    </div>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {localCategories.map((category, index) => {
                        const IconComponent = getCategoryIcon(category.icon);
                        const originalIndex = originalOrder.findIndex(c => c.id === category.id);
                        const hasMoved = originalIndex !== index;
                        const movedDirection = originalIndex < index ? 'down' : originalIndex > index ? 'up' : null;
                        
                        return (
                          <div
                            key={category.id}
                            className={`flex items-center gap-2 px-2 py-1.5 rounded-md border transition-all ${
                              hasMoved
                                ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-300 dark:border-amber-700'
                                : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
                            }`}
                          >
                            <span className="text-[10px] font-mono text-gray-400 w-4">
                              {index + 1}.
                            </span>
                            <div
                              className="w-5 h-5 rounded flex items-center justify-center flex-shrink-0"
                              style={{ backgroundColor: category.color + '25' }}
                            >
                              <IconComponent 
                                className="w-3 h-3" 
                                style={{ color: category.color }} 
                              />
                            </div>
                            <span className={`text-xs truncate flex-1 ${
                              hasMoved 
                                ? 'font-medium text-amber-700 dark:text-amber-300' 
                                : 'text-gray-600 dark:text-gray-400'
                            }`}>
                              {category.name}
                            </span>
                            {hasMoved && movedDirection && (
                              <div className="flex items-center gap-0.5 flex-shrink-0">
                                <span className={`text-[9px] font-medium ${
                                  movedDirection === 'up' 
                                    ? 'text-green-600 dark:text-green-400' 
                                    : 'text-red-600 dark:text-red-400'
                                }`}>
                                  {movedDirection === 'up' ? '↑' : '↓'}
                                  {Math.abs(originalIndex - index)}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
                
                {/* Legend */}
                <div className="flex items-center justify-center gap-4 pt-1">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 bg-green-500 rounded-full" />
                    <span className="text-[10px] text-gray-500">Will be restored</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 bg-amber-500 rounded-full" />
                    <span className="text-[10px] text-gray-500">Currently moved</span>
                  </div>
                </div>
                
                {/* Summary of changes */}
                <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <History className="w-4 h-4 text-amber-600" />
                    <span className="text-sm font-medium text-amber-800 dark:text-amber-200">
                      Changes Summary
                    </span>
                  </div>
                  <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-1">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
                      <span>{countChangesFromOriginal()} category position{countChangesFromOriginal() !== 1 ? 's' : ''} changed</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
                      <span>{undoHistory.length + redoHistory.length} operation{(undoHistory.length + redoHistory.length) !== 1 ? 's' : ''} in history will be cleared</span>
                    </li>
                  </ul>
                </div>
                
                <p className="text-sm text-gray-500">
                  This action cannot be undone.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={performRevertAll}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Revert All Changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
