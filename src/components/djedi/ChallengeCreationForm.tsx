import React, { useState } from 'react';
import { X, Calendar, Target, Users, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { createChallenge } from '@/services/challengeService';

interface ChallengeCreationFormProps {
  userId: string;
  onClose: () => void;
  onCreated: () => void;
}

const ChallengeCreationForm: React.FC<ChallengeCreationFormProps> = ({ userId, onClose, onCreated }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [challengeType, setChallengeType] = useState<'streak' | 'total' | 'daily'>('streak');
  const [targetValue, setTargetValue] = useState(7);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [maxParticipants, setMaxParticipants] = useState(20);
  const [loading, setLoading] = useState(false);

  const presets = [
    { title: '7-Day Meditation Streak', type: 'streak' as const, target: 7, days: 7 },
    { title: '21-Day Transformation', type: 'streak' as const, target: 21, days: 21 },
    { title: '30 Rituals in 30 Days', type: 'total' as const, target: 30, days: 30 },
    { title: 'Weekly Warrior (14 rituals)', type: 'total' as const, target: 14, days: 7 },
  ];

  const applyPreset = (preset: typeof presets[0]) => {
    setTitle(preset.title);
    setChallengeType(preset.type);
    setTargetValue(preset.target);
    const end = new Date();
    end.setDate(end.getDate() + preset.days);
    setEndDate(end.toISOString().split('T')[0]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !endDate) return;
    setLoading(true);
    const { error } = await createChallenge({
      creator_id: userId, title, description, challenge_type: challengeType,
      target_value: targetValue, start_date: startDate, end_date: endDate,
      is_public: isPublic, max_participants: maxParticipants, status: 'active'
    });
    setLoading(false);
    if (!error) { onCreated(); onClose(); }
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="bg-gray-900 rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <h2 className="text-lg font-semibold flex items-center gap-2"><Sparkles className="w-5 h-5 text-purple-400" />Create Challenge</h2>
          <Button variant="ghost" size="icon" onClick={onClose}><X className="w-5 h-5" /></Button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <Label className="text-xs text-gray-400 mb-2 block">Quick Presets</Label>
            <div className="grid grid-cols-2 gap-2">
              {presets.map((p, i) => (
                <Button key={i} type="button" variant="outline" size="sm" className="text-xs h-auto py-2" onClick={() => applyPreset(p)}>{p.title}</Button>
              ))}
            </div>
          </div>
          <div>
            <Label>Challenge Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., 7-Day Morning Ritual" className="bg-gray-800 border-gray-700" required />
          </div>
          <div>
            <Label>Description (optional)</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe your challenge..." className="bg-gray-800 border-gray-700" rows={2} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Challenge Type</Label>
              <Select value={challengeType} onValueChange={(v: any) => setChallengeType(v)}>
                <SelectTrigger className="bg-gray-800 border-gray-700"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="streak">Streak (consecutive days)</SelectItem>
                  <SelectItem value="total">Total Rituals</SelectItem>
                  <SelectItem value="daily">Daily Goal</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Target</Label>
              <Input type="number" value={targetValue} onChange={(e) => setTargetValue(parseInt(e.target.value))} min={1} max={100} className="bg-gray-800 border-gray-700" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Start Date</Label><Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bg-gray-800 border-gray-700" /></div>
            <div><Label>End Date</Label><Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bg-gray-800 border-gray-700" required /></div>
          </div>
          <div className="flex items-center justify-between">
            <Label>Make Public</Label>
            <Switch checked={isPublic} onCheckedChange={setIsPublic} />
          </div>
          <Button type="submit" className="w-full bg-purple-600 hover:bg-purple-700" disabled={loading}>{loading ? 'Creating...' : 'Create Challenge'}</Button>
        </form>
      </div>
    </div>
  );
};

export default ChallengeCreationForm;
