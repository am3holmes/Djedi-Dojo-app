import React, { useState } from 'react';
import { Heart, Send, Sparkles, Trophy, Flame, Star } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { sendEncouragement, ENCOURAGEMENT_TEMPLATES } from '@/services/messagesService';
import { useToast } from '@/hooks/use-toast';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  senderId: string;
  recipientId: string;
  recipientName: string;
}

const EncouragementModal: React.FC<Props> = ({ isOpen, onClose, senderId, recipientId, recipientName }) => {
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'encouragement' | 'congratulation' | 'milestone' | 'streak'>('encouragement');
  const [sending, setSending] = useState(false);
  const { toast } = useToast();

  const typeIcons = {
    encouragement: <Heart className="w-4 h-4" />,
    congratulation: <Trophy className="w-4 h-4" />,
    milestone: <Star className="w-4 h-4" />,
    streak: <Flame className="w-4 h-4" />
  };

  const typeColors = {
    encouragement: 'bg-pink-500/20 border-pink-500/30 text-pink-400',
    congratulation: 'bg-yellow-500/20 border-yellow-500/30 text-yellow-400',
    milestone: 'bg-purple-500/20 border-purple-500/30 text-purple-400',
    streak: 'bg-orange-500/20 border-orange-500/30 text-orange-400'
  };

  const handleSend = async () => {
    if (!message.trim()) return;
    setSending(true);
    const { error } = await sendEncouragement(senderId, recipientId, message, messageType);
    setSending(false);
    
    if (error) {
      toast({ title: 'Error', description: 'Failed to send message', variant: 'destructive' });
    } else {
      toast({ title: 'Sent!', description: `Your ${messageType} was sent to ${recipientName}` });
      setMessage('');
      onClose();
    }
  };

  const selectTemplate = (template: typeof ENCOURAGEMENT_TEMPLATES[0]) => {
    setMessage(template.message);
    setMessageType(template.type as any);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gray-900 border-gray-800 max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-400" />
            Send Encouragement to {recipientName}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Message Type Selector */}
          <div className="flex gap-2 flex-wrap">
            {(['encouragement', 'congratulation', 'milestone', 'streak'] as const).map(type => (
              <button
                key={type}
                onClick={() => setMessageType(type)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm capitalize transition-all ${
                  messageType === type ? typeColors[type] : 'border-gray-700 text-gray-400 hover:border-gray-600'
                }`}
              >
                {typeIcons[type]}
                {type}
              </button>
            ))}
          </div>

          {/* Quick Templates */}
          <div className="space-y-2">
            <p className="text-xs text-gray-400">Quick messages:</p>
            <div className="flex flex-wrap gap-2">
              {ENCOURAGEMENT_TEMPLATES.filter(t => t.type === messageType).map((t, i) => (
                <button
                  key={i}
                  onClick={() => selectTemplate(t)}
                  className="text-xs px-2 py-1 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
                >
                  {t.message}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Message */}
          <Textarea
            placeholder="Write your own message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="bg-gray-800/50 border-gray-700 min-h-[100px]"
            maxLength={280}
          />
          <p className="text-xs text-gray-500 text-right">{message.length}/280</p>

          {/* Send Button */}
          <Button
            onClick={handleSend}
            disabled={!message.trim() || sending}
            className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
          >
            <Send className="w-4 h-4 mr-2" />
            {sending ? 'Sending...' : 'Send Encouragement'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EncouragementModal;
