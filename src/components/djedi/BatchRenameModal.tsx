import React, { useState, useEffect, useMemo } from 'react';
import {
  Pencil,
  Type,
  Replace,
  Eye,
  ArrowRight,
  AlertCircle,
  Loader2,
  Check,
  X,
  Folder
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { PresetCategory } from '@/services/presetCategoriesService';
import { getCategoryIcon } from './PresetCategoryManager';

export interface RenameOperation {
  categoryId: string;
  originalName: string;
  newName: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  selectedCategories: PresetCategory[];
  onApply: (operations: RenameOperation[]) => Promise<boolean>;
  applying: boolean;
}

type RenameMode = 'prefix' | 'suffix' | 'find-replace';

export function BatchRenameModal({ open, onClose, selectedCategories, onApply, applying }: Props) {
  const [mode, setMode] = useState<RenameMode>('prefix');
  const [prefix, setPrefix] = useState('');
  const [suffix, setSuffix] = useState('');
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [replaceAll, setReplaceAll] = useState(true);

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      setMode('prefix');
      setPrefix('');
      setSuffix('');
      setFindText('');
      setReplaceText('');
      setCaseSensitive(false);
      setReplaceAll(true);
    }
  }, [open]);

  // Calculate preview of renamed categories
  const renamePreview = useMemo((): RenameOperation[] => {
    return selectedCategories.map(category => {
      let newName = category.name;

      switch (mode) {
        case 'prefix':
          if (prefix.trim()) {
            newName = prefix + category.name;
          }
          break;
        case 'suffix':
          if (suffix.trim()) {
            newName = category.name + suffix;
          }
          break;
        case 'find-replace':
          if (findText) {
            if (caseSensitive) {
              if (replaceAll) {
                newName = category.name.split(findText).join(replaceText);
              } else {
                newName = category.name.replace(findText, replaceText);
              }
            } else {
              const regex = new RegExp(escapeRegExp(findText), replaceAll ? 'gi' : 'i');
              newName = category.name.replace(regex, replaceText);
            }
          }
          break;
      }

      return {
        categoryId: category.id,
        originalName: category.name,
        newName: newName.trim()
      };
    });
  }, [selectedCategories, mode, prefix, suffix, findText, replaceText, caseSensitive, replaceAll]);

  // Count how many names will actually change
  const changedCount = useMemo(() => {
    return renamePreview.filter(op => op.originalName !== op.newName).length;
  }, [renamePreview]);

  // Check for validation errors
  const validationErrors = useMemo(() => {
    const errors: string[] = [];
    
    // Check for empty names
    const emptyNames = renamePreview.filter(op => !op.newName.trim());
    if (emptyNames.length > 0) {
      errors.push(`${emptyNames.length} category name(s) would be empty`);
    }

    // Check for duplicate names
    const newNames = renamePreview.map(op => op.newName.toLowerCase().trim());
    const duplicates = newNames.filter((name, index) => 
      name && newNames.indexOf(name) !== index
    );
    if (duplicates.length > 0) {
      errors.push(`${duplicates.length} duplicate name(s) would be created`);
    }

    // Check for very long names
    const longNames = renamePreview.filter(op => op.newName.length > 50);
    if (longNames.length > 0) {
      errors.push(`${longNames.length} name(s) exceed 50 characters`);
    }

    return errors;
  }, [renamePreview]);

  const canApply = changedCount > 0 && validationErrors.length === 0;

  const handleApply = async () => {
    if (!canApply) return;
    
    const operationsToApply = renamePreview.filter(op => op.originalName !== op.newName);
    const success = await onApply(operationsToApply);
    
    if (success) {
      onClose();
    }
  };

  // Escape special regex characters
  function escapeRegExp(string: string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="w-5 h-5 text-purple-600" />
            Batch Rename Categories
            <span className="ml-auto text-sm font-normal text-gray-500">
              {selectedCategories.length} selected
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 py-4">
          {/* Mode Selection Tabs */}
          <Tabs value={mode} onValueChange={(v) => setMode(v as RenameMode)}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="prefix" className="flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Add</span> Prefix
              </TabsTrigger>
              <TabsTrigger value="suffix" className="flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 rotate-180" />
                <span className="hidden sm:inline">Add</span> Suffix
              </TabsTrigger>
              <TabsTrigger value="find-replace" className="flex items-center gap-1.5">
                <Replace className="w-3.5 h-3.5" />
                Find/Replace
              </TabsTrigger>
            </TabsList>

            {/* Prefix Mode */}
            <TabsContent value="prefix" className="space-y-3 mt-4">
              <div className="space-y-2">
                <Label htmlFor="prefix-input">Prefix to add</Label>
                <Input
                  id="prefix-input"
                  placeholder="e.g., [Archive] or 2024_"
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value)}
                  autoFocus
                />
                <p className="text-xs text-gray-500">
                  This text will be added to the beginning of each category name.
                </p>
              </div>
            </TabsContent>

            {/* Suffix Mode */}
            <TabsContent value="suffix" className="space-y-3 mt-4">
              <div className="space-y-2">
                <Label htmlFor="suffix-input">Suffix to add</Label>
                <Input
                  id="suffix-input"
                  placeholder="e.g., _archived or (old)"
                  value={suffix}
                  onChange={(e) => setSuffix(e.target.value)}
                  autoFocus
                />
                <p className="text-xs text-gray-500">
                  This text will be added to the end of each category name.
                </p>
              </div>
            </TabsContent>

            {/* Find & Replace Mode */}
            <TabsContent value="find-replace" className="space-y-3 mt-4">
              <div className="space-y-2">
                <Label htmlFor="find-input">Find</Label>
                <Input
                  id="find-input"
                  placeholder="Text to find..."
                  value={findText}
                  onChange={(e) => setFindText(e.target.value)}
                  autoFocus
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="replace-input">Replace with</Label>
                <Input
                  id="replace-input"
                  placeholder="Replacement text (leave empty to delete)"
                  value={replaceText}
                  onChange={(e) => setReplaceText(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-between gap-4 pt-2">
                <div className="flex items-center gap-2">
                  <Switch
                    id="case-sensitive"
                    checked={caseSensitive}
                    onCheckedChange={setCaseSensitive}
                  />
                  <Label htmlFor="case-sensitive" className="text-sm cursor-pointer">
                    Case sensitive
                  </Label>
                </div>
                
                <div className="flex items-center gap-2">
                  <Switch
                    id="replace-all"
                    checked={replaceAll}
                    onCheckedChange={setReplaceAll}
                  />
                  <Label htmlFor="replace-all" className="text-sm cursor-pointer">
                    Replace all occurrences
                  </Label>
                </div>
              </div>
            </TabsContent>
          </Tabs>

          {/* Validation Errors */}
          {validationErrors.length > 0 && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-red-800 dark:text-red-200">
                    Cannot apply changes
                  </p>
                  <ul className="text-xs text-red-700 dark:text-red-300 mt-1 space-y-0.5">
                    {validationErrors.map((error, idx) => (
                      <li key={idx} className="flex items-center gap-1.5">
                        <span className="w-1 h-1 bg-red-500 rounded-full" />
                        {error}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Preview Section */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-gray-500" />
              <Label className="text-sm font-medium">Preview Changes</Label>
              <span className="text-xs text-gray-500 ml-auto">
                {changedCount} of {selectedCategories.length} will change
              </span>
            </div>
            
            <ScrollArea className="h-48 border rounded-lg">
              <div className="p-2 space-y-1.5">
                {renamePreview.map((operation) => {
                  const category = selectedCategories.find(c => c.id === operation.categoryId);
                  if (!category) return null;
                  
                  const IconComponent = getCategoryIcon(category.icon);
                  const hasChanged = operation.originalName !== operation.newName;
                  const isInvalid = !operation.newName.trim() || operation.newName.length > 50;
                  
                  return (
                    <div
                      key={operation.categoryId}
                      className={`flex items-center gap-2 px-2 py-2 rounded-md border transition-all ${
                        isInvalid
                          ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                          : hasChanged
                          ? 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800'
                          : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
                      }`}
                    >
                      {/* Category Icon */}
                      <div
                        className="w-6 h-6 rounded flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: category.color + '25' }}
                      >
                        <IconComponent 
                          className="w-3.5 h-3.5" 
                          style={{ color: category.color }} 
                        />
                      </div>
                      
                      {/* Names */}
                      <div className="flex-1 min-w-0 flex items-center gap-2">
                        {/* Original Name */}
                        <span className={`text-sm truncate ${
                          hasChanged 
                            ? 'text-gray-500 line-through' 
                            : 'text-gray-700 dark:text-gray-300'
                        }`}>
                          {operation.originalName}
                        </span>
                        
                        {hasChanged && (
                          <>
                            <ArrowRight className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                            <span className={`text-sm font-medium truncate ${
                              isInvalid
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-purple-700 dark:text-purple-300'
                            }`}>
                              {operation.newName || '(empty)'}
                            </span>
                          </>
                        )}
                      </div>
                      
                      {/* Status Icon */}
                      <div className="flex-shrink-0">
                        {isInvalid ? (
                          <X className="w-4 h-4 text-red-500" />
                        ) : hasChanged ? (
                          <Check className="w-4 h-4 text-purple-600" />
                        ) : (
                          <span className="text-xs text-gray-400">No change</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </div>

          {/* Summary */}
          {changedCount > 0 && validationErrors.length === 0 && (
            <div className="p-3 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-purple-600" />
                <span className="text-sm text-purple-800 dark:text-purple-200">
                  Ready to rename <strong>{changedCount}</strong> categor{changedCount !== 1 ? 'ies' : 'y'}
                </span>
              </div>
              <p className="text-xs text-purple-700 dark:text-purple-300 mt-1">
                This will be recorded as a single undo operation.
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose} disabled={applying}>
            Cancel
          </Button>
          <Button
            onClick={handleApply}
            disabled={!canApply || applying}
            className="bg-purple-600 hover:bg-purple-700 text-white"
          >
            {applying ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Renaming...
              </>
            ) : (
              <>
                <Pencil className="w-4 h-4 mr-2" />
                Rename {changedCount} Categor{changedCount !== 1 ? 'ies' : 'y'}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
