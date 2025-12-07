import React, { useState, useRef } from 'react';
import { Upload, Music, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { uploadUserTrack, validateAudioFile } from '@/services/userTracksService';

interface UserTrackUploaderProps {
  onUploadComplete: () => void;
}

export const UserTrackUploader: React.FC<UserTrackUploaderProps> = ({ onUploadComplete }) => {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (file: File) => {
    setError(null);
    setSuccess(false);

    const validation = validateAudioFile(file);
    if (!validation.valid) {
      setError(validation.error || 'Invalid file');
      return;
    }

    setIsUploading(true);
    setProgress(0);
    setStatusText('Starting...');

    const result = await uploadUserTrack(file, (prog, status) => {
      setProgress(prog);
      if (status) setStatusText(status);
    });

    if (result.success) {
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onUploadComplete();
      }, 1500);
    } else {
      setError(result.error || 'Upload failed');
    }

    setIsUploading(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !isUploading && fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-lg p-3 text-center cursor-pointer transition-all ${
          dragOver ? 'border-purple-400 bg-purple-500/10' :
          isUploading ? 'border-gray-600 bg-gray-800/50 cursor-wait' :
          'border-gray-600 hover:border-gray-500 hover:bg-gray-800/30'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".mp3,.wav,audio/mpeg,audio/wav"
          onChange={handleInputChange}
          className="hidden"
          disabled={isUploading}
        />

        {isUploading ? (
          <div className="space-y-2">
            <Loader2 className="h-5 w-5 mx-auto text-purple-400 animate-spin" />
            <p className="text-xs text-gray-400">{statusText}</p>
            <Progress value={progress} className="h-1" />
          </div>
        ) : success ? (
          <div className="py-1">
            <CheckCircle className="h-5 w-5 mx-auto text-green-400" />
            <p className="text-xs text-green-400 mt-1">Upload complete!</p>
          </div>
        ) : (
          <div className="py-1">
            <Upload className="h-5 w-5 mx-auto text-gray-400" />
            <p className="text-xs text-gray-400 mt-1">
              Drop audio file or <span className="text-purple-400">browse</span>
            </p>
            <p className="text-[10px] text-gray-500">MP3 or WAV, max 50MB</p>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-1.5 text-xs text-red-400 bg-red-500/10 px-2 py-1.5 rounded">
          <AlertCircle className="h-3 w-3 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};
