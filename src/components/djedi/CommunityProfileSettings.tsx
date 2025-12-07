import React, { useState } from 'react';
import { Settings, Globe, Lock, Eye, EyeOff, Save } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { updateProfile, CommunityProfile } from '@/services/communityService';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface Props {
  profile: CommunityProfile | null;
  onClose: () => void;
  onUpdate: () => void;
}

const CommunityProfileSettings: React.FC<Props> = ({ profile, onClose, onUpdate }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [isPublic, setIsPublic] = useState(profile?.is_public ?? true);
  const [showBadges, setShowBadges] = useState(profile?.show_badges ?? true);
  const [showStats, setShowStats] = useState(profile?.show_stats ?? true);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!user || !displayName.trim()) return;
    setSaving(true);
    const { error } = await updateProfile(user.id, {
      display_name: displayName.trim(),
      bio: bio.trim() || undefined,
      is_public: isPublic,
      show_badges: showBadges,
      show_stats: showStats
    });
    setSaving(false);

    if (error) {
      toast({ title: 'Error', description: 'Failed to update profile', variant: 'destructive' });
    } else {
      toast({ title: 'Saved', description: 'Your community profile has been updated' });
      onUpdate();
      onClose();
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="bg-gray-900 border-gray-800 max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#D4AF37]" />
            Community Profile Settings
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {/* Display Name */}
          <div className="space-y-2">
            <Label>Display Name</Label>
            <Input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your public name"
              className="bg-gray-800/50 border-gray-700"
              maxLength={30}
            />
          </div>

          {/* Bio */}
          <div className="space-y-2">
            <Label>Bio (optional)</Label>
            <Textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell others about your practice..."
              className="bg-gray-800/50 border-gray-700 min-h-[80px]"
              maxLength={160}
            />
            <p className="text-xs text-gray-500 text-right">{bio.length}/160</p>
          </div>

          {/* Privacy Settings */}
          <div className="space-y-4 pt-2 border-t border-gray-800">
            <h4 className="text-sm font-medium text-gray-400">Privacy Settings</h4>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {isPublic ? <Globe className="w-4 h-4 text-green-400" /> : <Lock className="w-4 h-4 text-gray-400" />}
                <div>
                  <p className="text-sm font-medium">Public Profile</p>
                  <p className="text-xs text-gray-500">Appear on leaderboards</p>
                </div>
              </div>
              <Switch checked={isPublic} onCheckedChange={setIsPublic} />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {showBadges ? <Eye className="w-4 h-4 text-purple-400" /> : <EyeOff className="w-4 h-4 text-gray-400" />}
                <div>
                  <p className="text-sm font-medium">Show Badges</p>
                  <p className="text-xs text-gray-500">Display your earned badges</p>
                </div>
              </div>
              <Switch checked={showBadges} onCheckedChange={setShowBadges} />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {showStats ? <Eye className="w-4 h-4 text-blue-400" /> : <EyeOff className="w-4 h-4 text-gray-400" />}
                <div>
                  <p className="text-sm font-medium">Show Stats</p>
                  <p className="text-xs text-gray-500">Display ritual counts & streaks</p>
                </div>
              </div>
              <Switch checked={showStats} onCheckedChange={setShowStats} />
            </div>
          </div>

          {/* Save Button */}
          <Button onClick={handleSave} disabled={saving || !displayName.trim()} className="w-full bg-[#D4AF37] hover:bg-[#D4AF37]/80 text-black">
            <Save className="w-4 h-4 mr-2" />
            {saving ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CommunityProfileSettings;
