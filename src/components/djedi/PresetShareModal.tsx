import React, { useState, useEffect } from 'react';
import { Share2, Globe, Users, Link, Copy, Check, X, Loader2, Search, UserPlus, UserMinus } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { DSTFilterPreset, sharePreset, getTeamMembers, getOrCreateShareToken } from '@/services/dstFilterPresetsService';

interface Props {
  open: boolean;
  onClose: () => void;
  preset: DSTFilterPreset | null;
  onUpdate: () => void;
}

interface TeamMember {
  id: string;
  name: string;
  email: string;
}

export function PresetShareModal({ open, onClose, preset, onUpdate }: Props) {
  const [isPublic, setIsPublic] = useState(false);
  const [sharedWith, setSharedWith] = useState<string[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [shareLink, setShareLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [loadingLink, setLoadingLink] = useState(false);

  useEffect(() => {
    if (open && preset) {
      setIsPublic(preset.is_public || false);
      setSharedWith(preset.shared_with || []);
      setLoadingMembers(true);
      getTeamMembers().then(members => {
        setTeamMembers(members);
        setLoadingMembers(false);
      });
      
      // Generate share link if preset has sharing enabled
      if (preset.is_public || (preset.shared_with && preset.shared_with.length > 0)) {
        generateShareLink();
      } else {
        setShareLink('');
      }
    }
  }, [open, preset]);

  const generateShareLink = async () => {
    if (!preset) return;
    setLoadingLink(true);
    const token = await getOrCreateShareToken(preset.id);
    if (token) {
      const baseUrl = window.location.origin;
      setShareLink(`${baseUrl}/shared-preset/${token}`);
    }
    setLoadingLink(false);
  };

  const handleCopyLink = async () => {
    if (!shareLink) {
      await generateShareLink();
    }
    if (shareLink) {
      await navigator.clipboard.writeText(shareLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const toggleMember = (memberId: string) => {
    setSharedWith(prev => 
      prev.includes(memberId) 
        ? prev.filter(id => id !== memberId)
        : [...prev, memberId]
    );
  };

  const handleSave = async () => {
    if (!preset) return;
    setSaving(true);
    const result = await sharePreset(preset.id, {
      is_public: isPublic,
      shared_with: sharedWith
    });
    if (result.success && result.shareToken) {
      const baseUrl = window.location.origin;
      setShareLink(`${baseUrl}/shared-preset/${result.shareToken}`);
    }
    setSaving(false);
    onUpdate();
    onClose();
  };

  const filteredMembers = teamMembers.filter(member =>
    member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    member.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedMembers = teamMembers.filter(m => sharedWith.includes(m.id));

  if (!preset) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-blue-600" />
            Share Preset
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 py-4">
          {/* Preset Name */}
          <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <p className="text-sm text-gray-500">Sharing preset:</p>
            <p className="font-medium text-lg">{preset.name}</p>
          </div>

          {/* Public Toggle */}
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <Globe className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="font-medium">Make Public</p>
                <p className="text-sm text-gray-500">Anyone with the link can use this preset</p>
              </div>
            </div>
            <Switch 
              checked={isPublic} 
              onCheckedChange={checked => {
                setIsPublic(checked);
                if (checked && !shareLink) generateShareLink();
              }} 
            />
          </div>

          {/* Share Link */}
          {(isPublic || sharedWith.length > 0) && (
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Link className="w-4 h-4" />
                Shareable Link
              </Label>
              <div className="flex items-center gap-2">
                <div className="flex-1 p-2 bg-gray-100 dark:bg-gray-800 rounded-lg text-sm truncate">
                  {loadingLink ? (
                    <span className="flex items-center gap-2 text-gray-500">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating link...
                    </span>
                  ) : shareLink || 'Click copy to generate link'}
                </div>
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={handleCopyLink}
                  disabled={loadingLink}
                  className="shrink-0"
                >
                  {copied ? (
                    <><Check className="w-4 h-4 mr-1 text-green-600" /> Copied</>
                  ) : (
                    <><Copy className="w-4 h-4 mr-1" /> Copy</>
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* Share with Team Members */}
          <div className="space-y-3">
            <Label className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Share with Team Members
            </Label>

            {/* Selected Members */}
            {selectedMembers.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {selectedMembers.map(member => (
                  <div 
                    key={member.id}
                    className="flex items-center gap-1 px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-sm"
                  >
                    <span>{member.name}</span>
                    <button 
                      onClick={() => toggleMember(member.id)}
                      className="p-0.5 hover:bg-blue-200 dark:hover:bg-blue-800 rounded-full"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Search Members */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input 
                placeholder="Search team members..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* Members List */}
            <div className="max-h-40 overflow-y-auto border rounded-lg divide-y">
              {loadingMembers ? (
                <div className="p-4 flex justify-center">
                  <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                </div>
              ) : filteredMembers.length === 0 ? (
                <div className="p-4 text-center text-sm text-gray-500">
                  {searchQuery ? 'No members found' : 'No team members available'}
                </div>
              ) : (
                filteredMembers.map(member => {
                  const isSelected = sharedWith.includes(member.id);
                  return (
                    <div 
                      key={member.id}
                      className={`flex items-center justify-between p-3 cursor-pointer transition-colors ${
                        isSelected 
                          ? 'bg-blue-50 dark:bg-blue-900/20' 
                          : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                      onClick={() => toggleMember(member.id)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white text-sm font-medium">
                          {member.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{member.name}</p>
                          <p className="text-xs text-gray-500">{member.email}</p>
                        </div>
                      </div>
                      <div className={`p-1 rounded-full ${isSelected ? 'bg-blue-500 text-white' : 'bg-gray-200 dark:bg-gray-700'}`}>
                        {isSelected ? (
                          <UserMinus className="w-4 h-4" />
                        ) : (
                          <UserPlus className="w-4 h-4" />
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Summary */}
          <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
            <p className="text-sm text-amber-800 dark:text-amber-200">
              {isPublic ? (
                <>This preset will be <strong>publicly accessible</strong> to anyone with the link.</>
              ) : sharedWith.length > 0 ? (
                <>This preset will be shared with <strong>{sharedWith.length} team member{sharedWith.length > 1 ? 's' : ''}</strong>.</>
              ) : (
                <>This preset is <strong>private</strong>. Only you can access it.</>
              )}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-2 border-t">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={saving}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {saving ? (
              <><Loader2 className="w-4 h-4 mr-1 animate-spin" /> Saving...</>
            ) : (
              <><Share2 className="w-4 h-4 mr-1" /> Save Sharing Settings</>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
