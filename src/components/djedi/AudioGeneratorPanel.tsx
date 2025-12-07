import React, { useState } from 'react';
import { Sparkles, Key, AlertTriangle, Music2, Volume2, Link } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { AudioGeneratorItem } from './AudioGeneratorItem';
import { GenerationProgressBar } from './GenerationProgressBar';
import { TrackSelector } from './TrackSelector';
import { RitualStatus, MusicSettings, ritualInfo } from './AudioGeneratorTypes';
import { getTrackById } from '@/services/ambientTracks';
import { generateAudioDirect } from '@/services/audioGenerationService';
import { meditationScripts } from './meditationScripts';
import { meditationScripts2 } from './meditationScripts2';
import { meditationScripts3 } from './meditationScripts3';

const allScripts = [...meditationScripts, ...meditationScripts2, ...meditationScripts3];
const getFullScript = (id: string): string => {
  const script = allScripts.find((s) => s.id === id);
  if (!script) return '';
  return `${script.intro}\n\n${script.segments.join('\n\n')}\n\n${script.closing}`;
};

export const AudioGeneratorPanel: React.FC = () => {
  const [apiKey, setApiKey] = useState('');
  const [rituals, setRituals] = useState<RitualStatus[]>(ritualInfo.map((r) => ({ ...r, status: 'idle' })));
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  const [useCustomUrl, setUseCustomUrl] = useState(false);
  const [musicSettings, setMusicSettings] = useState<MusicSettings>({
    enabled: false, selectedTrackId: null, customTrackUrl: '', volume: 0.25,
    isUserTrack: false, userTrackUrl: '',
  });

  const updateRitualStatus = (id: string, updates: Partial<RitualStatus>) => {
    setRituals((prev) => prev.map((r) => (r.id === id ? { ...r, ...updates } : r)));
  };

  const getActiveTrackUrl = (): string => {
    if (useCustomUrl) return musicSettings.customTrackUrl;
    if (musicSettings.isUserTrack && musicSettings.userTrackUrl) return musicSettings.userTrackUrl;
    if (musicSettings.selectedTrackId) {
      const track = getTrackById(musicSettings.selectedTrackId);
      return track?.url || '';
    }
    return '';
  };

  const generateSingleRitual = async (ritualId: string) => {
    if (!apiKey) return;
    const script = getFullScript(ritualId);
    if (!script) { updateRitualStatus(ritualId, { status: 'error', error: 'Script not found' }); return; }

    const trackUrl = getActiveTrackUrl();
    const result = await generateAudioDirect(ritualId, script, apiKey, {
      addBackgroundMusic: musicSettings.enabled && !!trackUrl,
      backgroundMusicUrl: trackUrl,
      musicVolume: musicSettings.volume,
      voiceVolume: 1.0,
      onStatusChange: (status) => updateRitualStatus(ritualId, { status, error: undefined }),
    });

    if (result.success) updateRitualStatus(ritualId, { status: 'complete', publicUrl: result.publicUrl });
    else updateRitualStatus(ritualId, { status: 'error', error: result.error });
  };

  const generateAllRituals = async () => {
    if (!apiKey) return;
    setIsGeneratingAll(true);
    for (const ritual of rituals) {
      if (ritual.status !== 'complete') {
        await generateSingleRitual(ritual.id);
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
    setIsGeneratingAll(false);
  };

  const handleTrackSelect = (trackId: string | null, isUserTrack?: boolean, url?: string) => {
    setMusicSettings((s) => ({
      ...s, selectedTrackId: trackId, isUserTrack: isUserTrack || false, userTrackUrl: url || '',
    }));
  };

  const trackUrl = getActiveTrackUrl();
  const hasMusic = musicSettings.enabled && !!trackUrl;

  return (
    <Card className="bg-gray-900 border-gray-800">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-white text-base">
          <Sparkles className="h-4 w-4 text-amber-500" />Audio Generator
        </CardTitle>
        <CardDescription className="text-xs">Generate meditation audio with optional background music</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1">
          <label className="text-xs text-gray-400 flex items-center gap-1"><Key className="h-3 w-3" /> ElevenLabs API Key</label>
          <Input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="Enter API key" className="bg-gray-800 border-gray-700 h-8 text-sm" />
        </div>

        <div className="p-3 bg-gray-800/50 rounded-lg border border-gray-700 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs text-gray-300 flex items-center gap-1"><Music2 className="h-3 w-3 text-purple-400" /> Background Music</label>
            <Switch checked={musicSettings.enabled} onCheckedChange={(checked) => setMusicSettings((s) => ({ ...s, enabled: checked }))} />
          </div>

          {musicSettings.enabled && (
            <>
              <div className="flex items-center gap-2 text-[10px]">
                <button onClick={() => setUseCustomUrl(false)} className={`px-2 py-1 rounded ${!useCustomUrl ? 'bg-purple-500/30 text-purple-300' : 'text-gray-400 hover:text-gray-300'}`}>Library</button>
                <button onClick={() => setUseCustomUrl(true)} className={`px-2 py-1 rounded flex items-center gap-1 ${useCustomUrl ? 'bg-purple-500/30 text-purple-300' : 'text-gray-400 hover:text-gray-300'}`}><Link className="h-3 w-3" /> Custom URL</button>
              </div>

              {!useCustomUrl ? (
                <TrackSelector selectedTrackId={musicSettings.selectedTrackId} onSelectTrack={handleTrackSelect} />
              ) : (
                <Input value={musicSettings.customTrackUrl} onChange={(e) => setMusicSettings((s) => ({ ...s, customTrackUrl: e.target.value }))} placeholder="Enter ambient track URL (MP3/WAV)" className="bg-gray-900 border-gray-600 h-7 text-xs" />
              )}

              <div className="flex items-center gap-2">
                <Volume2 className="h-3 w-3 text-gray-400" />
                <Slider value={[musicSettings.volume * 100]} onValueChange={([v]) => setMusicSettings((s) => ({ ...s, volume: v / 100 }))} max={50} step={5} className="flex-1" />
                <span className="text-xs text-gray-400 w-8">{Math.round(musicSettings.volume * 100)}%</span>
              </div>

              {!trackUrl && <p className="text-[10px] text-amber-400">Select a track or enter URL to enable mixing</p>}
            </>
          )}
        </div>

        {!apiKey && (
          <Alert className="bg-amber-500/10 border-amber-500/50 py-2">
            <AlertTriangle className="h-3 w-3 text-amber-500" />
            <AlertDescription className="text-amber-200 text-xs">Enter your API key to generate audio</AlertDescription>
          </Alert>
        )}

        <GenerationProgressBar rituals={rituals} />

        <Button size="sm" onClick={generateAllRituals} disabled={!apiKey || isGeneratingAll} className="w-full bg-amber-500 hover:bg-amber-600 text-black h-8 text-xs">
          {isGeneratingAll ? 'Generating...' : hasMusic ? 'Generate All (with Music)' : 'Generate All'}
        </Button>

        <div className="space-y-2 max-h-48 overflow-y-auto">
          {rituals.map((ritual) => (
            <AudioGeneratorItem key={ritual.id} ritual={ritual} onGenerate={generateSingleRitual} disabled={!apiKey || isGeneratingAll} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
