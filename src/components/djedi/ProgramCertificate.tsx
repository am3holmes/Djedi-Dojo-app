import React, { useRef } from 'react';
import { X, Download, Share2, Award } from 'lucide-react';
import { MeditationProgram, CERTIFICATE_IMAGE } from '@/services/programsService';

interface ProgramCertificateProps {
  isOpen: boolean;
  onClose: () => void;
  program: MeditationProgram;
  userName: string;
  completedAt: string;
}

const ProgramCertificate: React.FC<ProgramCertificateProps> = ({ isOpen, onClose, program, userName, completedAt }) => {
  const certRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const formattedDate = new Date(completedAt).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric'
  });

  const handleShare = async () => {
    const text = `I just completed the "${program.title}" program on Djedi Dojo! ${program.duration_days} days of dedicated practice.`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Meditation Achievement', text, url: window.location.origin });
      } catch (e) { console.log('Share cancelled'); }
    } else {
      navigator.clipboard.writeText(text);
      alert('Achievement copied to clipboard!');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-lg animate-in fade-in zoom-in duration-300">
        <button onClick={onClose} className="absolute -top-12 right-0 text-white/70 hover:text-white p-2">
          <X size={24} />
        </button>
        <div ref={certRef} className="relative overflow-hidden rounded-2xl">
          <img src={CERTIFICATE_IMAGE} alt="Certificate Background" className="w-full h-auto" />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8">
            <Award className="text-[#D4AF37] mb-2" size={48} />
            <p className="text-[#D4AF37]/80 text-xs uppercase tracking-[0.3em] mb-2">Certificate of Completion</p>
            <h2 className="text-white text-2xl font-light mb-4">{program.title}</h2>
            <div className="w-24 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mb-4" />
            <p className="text-gray-300 text-sm mb-1">Awarded to</p>
            <p className="text-[#D4AF37] text-xl font-medium mb-4">{userName || 'Djedi Practitioner'}</p>
            <p className="text-gray-400 text-xs mb-2">For completing {program.duration_days} days of dedicated practice</p>
            <p className="text-gray-500 text-xs">{formattedDate}</p>
          </div>
        </div>
        <div className="flex gap-3 mt-4">
          <button onClick={handleShare} className="flex-1 flex items-center justify-center gap-2 bg-[#D4AF37] text-black py-3 rounded-xl font-medium hover:bg-[#c4a030] transition-colors">
            <Share2 size={18} /> Share Achievement
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProgramCertificate;
