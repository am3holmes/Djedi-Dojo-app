import React, { useState } from 'react';
import { X, Twitter, Facebook, Linkedin, MessageCircle, Copy, Share2, Check } from 'lucide-react';
import { shareToTwitter, shareToFacebook, shareToLinkedIn, shareToWhatsApp, copyToClipboard, generateShareText, canUseNativeShare, nativeShare, ShareStats } from '@/services/socialSharingService';
import ShareCard from './ShareCard';
import { toast } from '@/components/ui/use-toast';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'achievement' | 'streak' | 'ritual' | 'completion';
  stats?: ShareStats;
  ritualName?: string;
  userName?: string;
}

const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose, type, stats, ritualName, userName }) => {
  const [customMessage, setCustomMessage] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const defaultText = generateShareText(type, { ...stats, ritualName });
  const shareText = customMessage || defaultText;
  const shareData = { title: 'Djedi Dojo', text: shareText, hashtags: ['DjediDojo', 'Meditation'] };

  const handleCopy = async () => {
    const fullText = `${shareText}\n\n${window.location.origin}`;
    await copyToClipboard(fullText);
    setCopied(true);
    toast({ title: 'Copied!', description: 'Share text copied to clipboard' });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleNativeShare = async () => {
    const success = await nativeShare(shareData);
    if (success) onClose();
  };

  const platforms = [
    { name: 'Twitter', icon: Twitter, color: 'bg-[#1DA1F2]', action: () => shareToTwitter(shareData) },
    { name: 'Facebook', icon: Facebook, color: 'bg-[#4267B2]', action: () => shareToFacebook(shareData) },
    { name: 'LinkedIn', icon: Linkedin, color: 'bg-[#0077B5]', action: () => shareToLinkedIn(shareData) },
    { name: 'WhatsApp', icon: MessageCircle, color: 'bg-[#25D366]', action: () => shareToWhatsApp(shareData) },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-[#0f1424] border border-[#D4AF37]/30 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-[#D4AF37]/20">
          <h2 className="text-[#D4AF37] font-medium flex items-center gap-2"><Share2 size={18} /> Share Your Journey</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={20} /></button>
        </div>

        <div className="p-4">
          <div className="mb-4 transform scale-90 origin-top"><ShareCard type={type} stats={stats} ritualName={ritualName} userName={userName} /></div>

          <div className="mb-4">
            <label className="text-gray-400 text-sm mb-2 block">Customize Message</label>
            <textarea value={customMessage} onChange={(e) => setCustomMessage(e.target.value)} placeholder={defaultText} rows={3} className="w-full bg-[#1a1f35] border border-[#D4AF37]/20 rounded-xl p-3 text-white text-sm resize-none focus:outline-none focus:border-[#D4AF37]/50" />
          </div>

          <div className="grid grid-cols-4 gap-2 mb-4">
            {platforms.map((p) => (
              <button key={p.name} onClick={p.action} className={`${p.color} rounded-xl p-3 flex flex-col items-center gap-1 hover:opacity-90 transition-opacity`}>
                <p.icon size={20} className="text-white" />
                <span className="text-white text-[10px]">{p.name}</span>
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <button onClick={handleCopy} className="flex-1 bg-[#1a1f35] border border-[#D4AF37]/30 rounded-xl py-3 text-white text-sm flex items-center justify-center gap-2 hover:bg-[#252a45]">
              {copied ? <Check size={16} className="text-green-400" /> : <Copy size={16} />}
              {copied ? 'Copied!' : 'Copy Text'}
            </button>
            {canUseNativeShare() && (
              <button onClick={handleNativeShare} className="flex-1 bg-[#D4AF37] rounded-xl py-3 text-black text-sm font-medium flex items-center justify-center gap-2 hover:bg-[#b8962e]">
                <Share2 size={16} /> Share
              </button>
            )}
          </div>

          <p className="text-gray-500 text-xs text-center mt-3">For Instagram: Copy text and paste in your story or post</p>
        </div>
      </div>
    </div>
  );
};

export default ShareModal;
