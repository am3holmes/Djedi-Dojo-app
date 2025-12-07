import React, { useState, useRef, useEffect } from 'react';
import { Play, Square, Music, ChevronDown, Trash2, Pencil, User, Check, X, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ambientTracks, getTrackById, getAllMoods, getTracksByMood,
  MOOD_LABELS, MOOD_COLORS, type TrackMood, type AmbientTrack,
} from '@/services/ambientTracks';
import { getUserTracks, deleteUserTrack, renameUserTrack, UserTrack, formatFileSize, formatDuration } from '@/services/userTracksService';
import { UserTrackUploader } from './UserTrackUploader';
import { WaveformVisualizer } from './WaveformVisualizer';

interface TrackSelectorProps {
  selectedTrackId: string | null;
  onSelectTrack: (trackId: string | null, isUserTrack?: boolean, url?: string) => void;
}

export const TrackSelector: React.FC<TrackSelectorProps> = ({ selectedTrackId, onSelectTrack }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [previewProgress, setPreviewProgress] = useState(0);
  const [userTracks, setUserTracks] = useState<UserTrack[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const progressInterval = useRef<NodeJS.Timeout | null>(null);

  const loadUserTracks = () => setUserTracks(getUserTracks());
  useEffect(() => { loadUserTracks(); return () => stopPreview(); }, []);

  const selectedTrack = selectedTrackId ? getTrackById(selectedTrackId) : null;
  const selectedUserTrack = selectedTrackId ? userTracks.find(t => `user-${t.id}` === selectedTrackId) : null;

  const stopPreview = () => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    if (progressInterval.current) { clearInterval(progressInterval.current); }
    setPreviewingId(null);
    setPreviewProgress(0);
    setAudioElement(null);
  };

  const playPreview = (url: string, id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (previewingId === id) { stopPreview(); return; }
    stopPreview();
    const audio = new Audio(url);
    audio.crossOrigin = 'anonymous';
    audioRef.current = audio;
    setAudioElement(audio);
    setPreviewingId(id);
    const startTime = Date.now();
    progressInterval.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      setPreviewProgress(Math.min((elapsed / 10000) * 100, 100));
      if (elapsed >= 10000) stopPreview();
    }, 100);
    audio.play().catch(() => stopPreview());
    setTimeout(() => { if (audioRef.current === audio) stopPreview(); }, 10000);
  };

  const handleDelete = async (track: UserTrack, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`Delete "${track.name}"?`)) {
      await deleteUserTrack(track);
      loadUserTracks();
      if (selectedTrackId === `user-${track.id}`) onSelectTrack(null);
    }
  };

  const handleRename = (track: UserTrack, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(track.id);
    setEditName(track.name);
  };

  const saveRename = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (editName.trim()) { renameUserTrack(id, editName.trim()); loadUserTracks(); }
    setEditingId(null);
  };

  const displayName = selectedUserTrack?.name || selectedTrack?.name || null;
  const isUserTrackPreviewing = previewingId?.startsWith('user-');

  return (
    <div className="relative">
      <button onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-3 py-2 bg-gray-900 border border-gray-600 rounded-md text-sm text-left hover:border-gray-500">
        <span className="flex items-center gap-2 truncate">
          <Music className="h-3.5 w-3.5 text-purple-400" />
          {displayName ? <span className="truncate">{displayName}</span> : <span className="text-gray-400">Select track...</span>}
        </span>
        <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full bg-gray-900 border border-gray-700 rounded-lg shadow-xl max-h-96 overflow-y-auto">
          <div onClick={() => { onSelectTrack(null); setIsOpen(false); }} className="px-3 py-2 text-xs text-gray-400 hover:bg-gray-800 cursor-pointer border-b border-gray-800">
            No background music
          </div>

          {userTracks.length > 0 && (
            <div>
              <div className="px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider bg-cyan-500/20 text-cyan-300 border-b border-gray-800 flex items-center gap-1">
                <User className="h-3 w-3" /> My Uploads
              </div>
              {userTracks.map((track) => (
                <UserTrackOption key={track.id} track={track} isSelected={selectedTrackId === `user-${track.id}`}
                  isPreviewing={previewingId === `user-${track.id}`} previewProgress={previewProgress}
                  audioElement={previewingId === `user-${track.id}` ? audioElement : null}
                  isEditing={editingId === track.id} editName={editName}
                  onSelect={() => { onSelectTrack(`user-${track.id}`, true, track.url); setIsOpen(false); }}
                  onPreview={(e) => playPreview(track.url, `user-${track.id}`, e)}
                  onDelete={(e) => handleDelete(track, e)} onRename={(e) => handleRename(track, e)}
                  onEditChange={setEditName} onSaveRename={(e) => saveRename(track.id, e)}
                  onCancelRename={(e) => { e.stopPropagation(); setEditingId(null); }} />
              ))}
            </div>
          )}

          <div className="p-2 border-b border-gray-800">
            <UserTrackUploader onUploadComplete={loadUserTracks} />
          </div>

          {getAllMoods().map((mood) => (
            <div key={mood}>
              <div className={`px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider ${MOOD_COLORS[mood]} border-b border-gray-800`}>
                {MOOD_LABELS[mood]}
              </div>
              {getTracksByMood(mood).map((track) => (
                <LibraryTrackOption key={track.id} track={track} isSelected={selectedTrackId === track.id}
                  isPreviewing={previewingId === track.id} previewProgress={previewProgress}
                  onSelect={() => { onSelectTrack(track.id); setIsOpen(false); }}
                  onPreview={(e) => playPreview(track.url, track.id, e)} />
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const LibraryTrackOption: React.FC<any> = ({ track, isSelected, isPreviewing, previewProgress, onSelect, onPreview }) => (
  <div onClick={onSelect} className={`flex items-center gap-2 px-3 py-2 cursor-pointer ${isSelected ? 'bg-purple-500/20' : 'hover:bg-gray-800'}`}>
    <Button size="sm" variant="ghost" onClick={onPreview} className={`h-6 w-6 p-0 ${isPreviewing ? 'text-amber-400' : 'text-gray-400'}`}>
      {isPreviewing ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
    </Button>
    <div className="flex-1 min-w-0">
      <div className="text-xs font-medium truncate">{track.name}</div>
      <div className="text-[10px] text-gray-500 truncate">{track.description}</div>
      {isPreviewing && <div className="mt-1 h-0.5 bg-gray-700 rounded-full"><div className="h-full bg-amber-400 transition-all" style={{ width: `${previewProgress}%` }} /></div>}
    </div>
    <span className="text-[10px] text-gray-500">{track.duration.split(':').slice(0, 2).join(':')}</span>
  </div>
);

const UserTrackOption: React.FC<any> = ({ track, isSelected, isPreviewing, previewProgress, audioElement, isEditing, editName, onSelect, onPreview, onDelete, onRename, onEditChange, onSaveRename, onCancelRename }) => (
  <div onClick={onSelect} className={`flex flex-col gap-1 px-3 py-2 cursor-pointer ${isSelected ? 'bg-cyan-500/20' : 'hover:bg-gray-800'}`}>
    <div className="flex items-center gap-2">
      <Button size="sm" variant="ghost" onClick={onPreview} className={`h-6 w-6 p-0 ${isPreviewing ? 'text-amber-400' : 'text-gray-400'}`}>
        {isPreviewing ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
      </Button>
      <div className="flex-1 min-w-0">
        {isEditing ? (
          <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
            <Input value={editName} onChange={e => onEditChange(e.target.value)} className="h-5 text-xs bg-gray-800 border-gray-600 px-1" autoFocus />
            <Button size="sm" variant="ghost" onClick={onSaveRename} className="h-5 w-5 p-0 text-green-400"><Check className="h-3 w-3" /></Button>
            <Button size="sm" variant="ghost" onClick={onCancelRename} className="h-5 w-5 p-0 text-gray-400"><X className="h-3 w-3" /></Button>
          </div>
        ) : (
          <>
            <div className="text-xs font-medium truncate">{track.name}</div>
            <div className="text-[10px] text-gray-500 flex items-center gap-2">
              <span>{formatFileSize(track.size)}</span>
              <span className="flex items-center gap-0.5"><Clock className="h-2.5 w-2.5" />{formatDuration(track.duration)}</span>
            </div>
          </>
        )}
      </div>
      {!isEditing && (
        <div className="flex items-center gap-0.5">
          <Button size="sm" variant="ghost" onClick={onRename} className="h-5 w-5 p-0 text-gray-500 hover:text-gray-300"><Pencil className="h-2.5 w-2.5" /></Button>
          <Button size="sm" variant="ghost" onClick={onDelete} className="h-5 w-5 p-0 text-gray-500 hover:text-red-400"><Trash2 className="h-2.5 w-2.5" /></Button>
        </div>
      )}
    </div>
    {isPreviewing && (
      <WaveformVisualizer audioElement={audioElement} isPlaying={isPreviewing} progress={previewProgress} height={32} className="mt-1 rounded overflow-hidden" />
    )}
  </div>
);
