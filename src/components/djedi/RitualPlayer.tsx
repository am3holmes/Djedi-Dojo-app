import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, Play, Pause, RotateCcw, Volume2, VolumeX, Check, SkipForward, Mic, Share2 } from 'lucide-react';
import { Ritual } from './ritualsData';
import AudioProgressBar from './AudioProgressBar';
import { useAuth } from '@/contexts/AuthContext';
import { useAppContext } from '@/contexts/AppContext';
import { supabase } from '@/lib/supabase';
import { meditationScripts } from './meditationScripts';
import { meditationScripts2 } from './meditationScripts2';
import { meditationScripts3 } from './meditationScripts3';
import ShareModal from './ShareModal';
import { getCachedAudio } from '@/services/offlineStorage/audioStorage';
import { updateProgressOnRitualComplete } from '@/services/goalsService2';
import { createActivity } from '@/services/activityFeedService';

interface RitualPlayerProps {
  isOpen: boolean;
  onClose: () => void;
  ritual: Ritual | null;
  onGoalProgress?: (message: string) => void;
}

const allScripts = [...meditationScripts, ...meditationScripts2, ...meditationScripts3];

const RitualPlayer: React.FC<RitualPlayerProps> = ({ isOpen, onClose, ritual, onGoalProgress }) => {
  const { user, refreshProfile, profile } = useAuth();
  const { isOnline } = useAppContext();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [phase, setPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [completed, setCompleted] = useState(false);
  const [currentPrompt, setCurrentPrompt] = useState('');
  const [useTTS, setUseTTS] = useState(false);
  const [spokenSegments, setSpokenSegments] = useState<Set<number>>(new Set());
  const [showShareModal, setShowShareModal] = useState(false);
  const [goalMessage, setGoalMessage] = useState('');

  const breathPattern = ritual?.breathPattern || { inhale: 4, hold: 4, exhale: 4 };
  const cycleLength = breathPattern.inhale + breathPattern.hold + breathPattern.exhale;
  const script = ritual ? allScripts.find(s => s.id === ritual.id) : null;

  const speak = useCallback((text: string) => {
    if (!synthRef.current || isMuted) return;
    synthRef.current.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.85; utterance.pitch = 0.9;
    const voices = synthRef.current.getVoices();
    const calmVoice = voices.find(v => v.name.includes('Samantha') || v.name.includes('Google UK English Female'));
    if (calmVoice) utterance.voice = calmVoice;
    synthRef.current.speak(utterance);
  }, [isMuted]);

  useEffect(() => { synthRef.current = window.speechSynthesis; return () => synthRef.current?.cancel(); }, []);

  useEffect(() => {
    if (!isOpen || !ritual) return;
    setCurrentTime(0); setIsPlaying(false); setCompleted(false); setAudioError(false);
    setDuration(ritual.durationSeconds); setSpokenSegments(new Set());
    setCurrentPrompt(script?.intro || ''); setGoalMessage('');
    const loadAudio = async () => {
      const cachedUrl = await getCachedAudio(ritual.id);
      const audioUrl = cachedUrl || ritual.audioUrl;
      if (audioUrl) {
        const audio = new Audio(audioUrl); audioRef.current = audio;
        audio.addEventListener('loadedmetadata', () => setDuration(audio.duration || ritual.durationSeconds));
        audio.addEventListener('timeupdate', () => setCurrentTime(audio.currentTime));
        audio.addEventListener('ended', handleComplete);
        audio.addEventListener('error', () => { setAudioError(true); setUseTTS(true); });
      } else { setAudioError(true); setUseTTS(true); }
    };
    loadAudio();
    return () => { if (audioRef.current) { audioRef.current.pause(); audioRef.current.src = ''; } synthRef.current?.cancel(); };
  }, [isOpen, ritual, script]);

  useEffect(() => {
    if (!script || !isPlaying || !useTTS) return;
    const segmentDuration = duration / (script.segments.length + 2);
    const segmentIndex = Math.floor(currentTime / segmentDuration) - 1;
    if (segmentIndex >= 0 && segmentIndex < script.segments.length && !spokenSegments.has(segmentIndex)) {
      setCurrentPrompt(script.segments[segmentIndex]); setSpokenSegments(prev => new Set([...prev, segmentIndex])); speak(script.segments[segmentIndex]);
    } else if (currentTime < segmentDuration && !spokenSegments.has(-1)) { setSpokenSegments(prev => new Set([...prev, -1])); speak(script.intro); }
  }, [currentTime, script, duration, isPlaying, useTTS, speak, spokenSegments]);

  useEffect(() => {
    if (!isPlaying || !audioError) return;
    timerRef.current = window.setInterval(() => { setCurrentTime(t => { if (t >= duration - 1) { handleComplete(); return duration; } return t + 1; }); }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isPlaying, audioError, duration]);

  useEffect(() => {
    if (!ritual?.hasBreathwork) return;
    const cyclePos = Math.floor(currentTime) % cycleLength;
    if (cyclePos < breathPattern.inhale) setPhase('inhale');
    else if (cyclePos < breathPattern.inhale + breathPattern.hold) setPhase('hold');
    else setPhase('exhale');
  }, [currentTime, ritual, breathPattern, cycleLength]);

  const handleComplete = async () => {
    setIsPlaying(false); setCompleted(true);
    if (timerRef.current) clearInterval(timerRef.current);
    synthRef.current?.cancel(); if (script) speak(script.closing);
    setCurrentPrompt(script?.closing || 'Practice complete');
    if (user && ritual && currentTime > 30) {
      await supabase.from('ritual_completions').insert({ user_id: user.id, ritual_id: ritual.id, ritual_name: ritual.title, duration_seconds: Math.floor(currentTime) });
      
      // Create activity for the feed
      const minutes = Math.floor(currentTime / 60);
      await createActivity(
        user.id,
        'ritual_completed',
        `Completed "${ritual.title}"`,
        `${minutes} minute ${ritual.category.toLowerCase()} practice`,
        { ritualId: ritual.id, ritualName: ritual.title, duration: currentTime, category: ritual.category }
      );
      
      const result = await updateProgressOnRitualComplete(user.id);
      if (result.message) { setGoalMessage(result.message); onGoalProgress?.(result.message); }
      if (result.newBadges && result.newBadges.length > 0) {
        const badgeNames = result.newBadges.map(b => (b.badge as any)?.name || 'Badge').join(', ');
        onGoalProgress?.(`New badge earned: ${badgeNames}!`);
      }
      if (result.unlockedRituals && result.unlockedRituals.length > 0) {
        onGoalProgress?.(`Special ritual unlocked: ${result.unlockedRituals[0]}!`);
      }
      refreshProfile();
    }
  };




  const togglePlay = () => {
    if (!audioError && audioRef.current) { isPlaying ? audioRef.current.pause() : audioRef.current.play().catch(() => { setAudioError(true); setUseTTS(true); }); }
    if (!isPlaying && useTTS && script && spokenSegments.size === 0) speak(script.intro);
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (percent: number) => { const time = (percent / 100) * duration; setCurrentTime(time); if (audioRef.current && !audioError) audioRef.current.currentTime = time; };
  const skipForward = () => { const newTime = Math.min(currentTime + 15, duration); setCurrentTime(newTime); if (audioRef.current && !audioError) audioRef.current.currentTime = newTime; };
  const reset = () => { setCurrentTime(0); setIsPlaying(false); setCompleted(false); setSpokenSegments(new Set()); if (audioRef.current) audioRef.current.currentTime = 0; if (timerRef.current) clearInterval(timerRef.current); synthRef.current?.cancel(); setCurrentPrompt(script?.intro || ''); };
  const toggleMute = () => { setIsMuted(!isMuted); if (audioRef.current) audioRef.current.muted = !isMuted; if (!isMuted) synthRef.current?.cancel(); };

  if (!isOpen || !ritual) return null;
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="fixed inset-0 bg-[#0a0e1a]/98 z-50 flex flex-col items-center justify-center px-6">
      <button onClick={onClose} className="absolute top-6 right-6 text-gray-400 hover:text-white"><X size={28} /></button>
      <p className="text-[#D4AF37]/70 text-xs uppercase tracking-widest mb-2">{ritual.category}</p>
      <h2 className="text-white text-xl font-light mb-4 text-center">{ritual.title}</h2>
      {useTTS && currentPrompt && <div className="max-w-sm mb-4 px-4 py-3 bg-[#1a1f3d]/50 rounded-lg border border-[#D4AF37]/20"><p className="text-gray-300 text-sm text-center italic leading-relaxed">{currentPrompt}</p></div>}
      {completed ? (
        <div className="flex flex-col items-center">
          <div className="w-40 h-40 rounded-full border-2 border-green-500/50 bg-green-500/10 flex flex-col items-center justify-center mb-6 animate-pulse"><Check size={40} className="text-green-400 mb-2" /><span className="text-green-400">Complete</span></div>
          {goalMessage && <div className="mb-4 px-4 py-2 bg-[#D4AF37]/20 rounded-lg border border-[#D4AF37]/30"><p className="text-[#D4AF37] text-sm text-center">{goalMessage}</p></div>}
          <button onClick={() => setShowShareModal(true)} className="flex items-center gap-2 px-6 py-2 bg-[#1a1f3d] border border-[#D4AF37]/30 rounded-xl text-[#D4AF37] hover:bg-[#252b4d] transition-colors mb-4"><Share2 size={16} /> Share Achievement</button>
        </div>
      ) : ritual.hasBreathwork ? (
        <div className={`w-40 h-40 rounded-full border-2 flex items-center justify-center mb-6 transition-all duration-1000 ${phase === 'inhale' ? 'scale-110 border-[#D4AF37] bg-[#D4AF37]/10' : phase === 'hold' ? 'scale-110 border-[#D4AF37]/60 bg-[#D4AF37]/5' : 'scale-90 border-[#D4AF37]/30'}`}><span className="text-[#D4AF37] text-lg font-light">{phase === 'hold' ? 'Hold' : phase === 'inhale' ? 'Breathe In' : 'Breathe Out'}</span></div>
      ) : (<div className="w-40 h-40 rounded-full border-2 border-[#D4AF37]/30 bg-[#D4AF37]/5 flex items-center justify-center mb-6"><div className={`w-14 h-14 rounded-full bg-[#D4AF37]/20 ${isPlaying ? 'animate-pulse' : ''}`} /></div>)}
      <div className="w-full max-w-xs mb-5"><AudioProgressBar progress={progress} currentTime={currentTime} duration={duration} onSeek={handleSeek} /></div>
      <div className="flex gap-3 items-center">
        <button onClick={toggleMute} className="w-10 h-10 rounded-full bg-[#1a1f3d] flex items-center justify-center text-gray-300 hover:bg-[#252b4d]">{isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
        <button onClick={reset} className="w-10 h-10 rounded-full bg-[#1a1f3d] flex items-center justify-center text-gray-300 hover:bg-[#252b4d]"><RotateCcw size={18} /></button>
        <button onClick={togglePlay} className="w-14 h-14 rounded-full bg-[#D4AF37] flex items-center justify-center text-black hover:bg-[#c9a432]">{isPlaying ? <Pause size={26} /> : <Play size={26} className="ml-1" />}</button>
        <button onClick={skipForward} className="w-10 h-10 rounded-full bg-[#1a1f3d] flex items-center justify-center text-gray-300 hover:bg-[#252b4d]"><SkipForward size={18} /></button>
        <button onClick={handleComplete} className="w-10 h-10 rounded-full bg-[#1a1f3d] flex items-center justify-center text-gray-300 hover:bg-[#252b4d]"><Check size={18} /></button>
      </div>
      {useTTS && <div className="flex items-center gap-2 mt-4 text-amber-500/70 text-xs"><Mic size={14} />Voice guidance active</div>}
      {ritual.hasBreathwork && <p className="text-gray-500 text-sm mt-4 text-center">{breathPattern.inhale}s in • {breathPattern.hold > 0 ? `${breathPattern.hold}s hold • ` : ''}{breathPattern.exhale}s out</p>}
      <ShareModal isOpen={showShareModal} onClose={() => setShowShareModal(false)} type="completion" ritualName={ritual.title} userName={profile?.spiritual_name || profile?.full_name} />
    </div>
  );
};

export default RitualPlayer;
