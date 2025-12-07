import React, { useState, useEffect } from 'react';
import { MessageCircle, X, Heart, Trophy, Star, Flame, Check, CheckCheck } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getReceivedMessages, getSentMessages, markAsRead, markAllAsRead } from '@/services/messagesService';
import { EncouragementMessage } from '@/services/friendsService';

interface Props {
  userId: string;
  onClose: () => void;
}

const MessagesInbox: React.FC<Props> = ({ userId, onClose }) => {
  const [received, setReceived] = useState<EncouragementMessage[]>([]);
  const [sent, setSent] = useState<EncouragementMessage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMessages();
  }, [userId]);

  const loadMessages = async () => {
    setLoading(true);
    const [r, s] = await Promise.all([getReceivedMessages(userId), getSentMessages(userId)]);
    setReceived(r);
    setSent(s);
    setLoading(false);
  };

  const handleMarkRead = async (messageId: string) => {
    await markAsRead(messageId);
    setReceived(prev => prev.map(m => m.id === messageId ? { ...m, is_read: true } : m));
  };

  const handleMarkAllRead = async () => {
    await markAllAsRead(userId);
    setReceived(prev => prev.map(m => ({ ...m, is_read: true })));
  };

  const typeIcons: Record<string, React.ReactNode> = {
    encouragement: <Heart className="w-4 h-4 text-pink-400" />,
    congratulation: <Trophy className="w-4 h-4 text-yellow-400" />,
    milestone: <Star className="w-4 h-4 text-purple-400" />,
    streak: <Flame className="w-4 h-4 text-orange-400" />
  };

  const formatDate = (date: string) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return d.toLocaleDateString();
  };

  const renderMessage = (msg: EncouragementMessage, isSent = false) => (
    <div
      key={msg.id}
      onClick={() => !isSent && !msg.is_read && handleMarkRead(msg.id)}
      className={`p-3 rounded-lg transition-colors cursor-pointer ${
        !isSent && !msg.is_read ? 'bg-purple-500/10 border border-purple-500/20' : 'bg-gray-800/30 hover:bg-gray-800/50'
      }`}
    >
      <div className="flex items-start gap-3">
        <Avatar className="w-10 h-10">
          <AvatarFallback className="bg-purple-600 text-sm">
            {(msg.sender_profile?.display_name || 'U').slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {typeIcons[msg.message_type]}
            <span className="font-medium text-sm">
              {isSent ? 'To: Practitioner' : msg.sender_profile?.display_name || 'Anonymous'}
            </span>
            <span className="text-xs text-gray-500 ml-auto">{formatDate(msg.created_at)}</span>
          </div>
          <p className="text-sm text-gray-300">{msg.message}</p>
        </div>
        {!isSent && (
          <div className="text-gray-500">
            {msg.is_read ? <CheckCheck className="w-4 h-4 text-blue-400" /> : <Check className="w-4 h-4" />}
          </div>
        )}
      </div>
    </div>
  );

  const unreadCount = received.filter(m => !m.is_read).length;

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="bg-gray-900 border-gray-800 max-w-md max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-pink-400" />
              Messages
            </span>
            {unreadCount > 0 && (
              <Button variant="ghost" size="sm" onClick={handleMarkAllRead} className="text-xs">
                Mark all read
              </Button>
            )}
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="received" className="w-full">
          <TabsList className="w-full bg-gray-800/50 mb-4">
            <TabsTrigger value="received" className="flex-1">
              Received {unreadCount > 0 && `(${unreadCount})`}
            </TabsTrigger>
            <TabsTrigger value="sent" className="flex-1">Sent</TabsTrigger>
          </TabsList>

          {loading ? (
            <div className="py-8 text-center text-gray-500">Loading...</div>
          ) : (
            <>
              <TabsContent value="received" className="space-y-2 max-h-[50vh] overflow-y-auto">
                {received.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No messages yet</p>
                ) : received.map(m => renderMessage(m))}
              </TabsContent>
              <TabsContent value="sent" className="space-y-2 max-h-[50vh] overflow-y-auto">
                {sent.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No sent messages</p>
                ) : sent.map(m => renderMessage(m, true))}
              </TabsContent>
            </>
          )}
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default MessagesInbox;
