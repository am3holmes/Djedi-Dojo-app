import React, { useState } from 'react';
import { Heart, MessageCircle, Send, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Activity, ActivityComment } from '@/services/activityFeedService';
import { toggleLike, getComments, addComment, getActivityTypeIcon, getActivityTypeColor } from '@/services/activityFeedService2';
import { formatDistanceToNow } from 'date-fns';

interface Props {
  activity: Activity;
  currentUserId: string;
  onSendMessage: (userId: string, name: string) => void;
  onViewProfile: (userId: string) => void;
  onRefresh: () => void;
}

const ActivityFeedItem: React.FC<Props> = ({ activity, currentUserId, onSendMessage, onViewProfile, onRefresh }) => {
  const [liked, setLiked] = useState(activity.user_liked);
  const [likesCount, setLikesCount] = useState(activity.likes_count);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<ActivityComment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loadingComments, setLoadingComments] = useState(false);

  const handleLike = async () => {
    const newLiked = !liked;
    setLiked(newLiked);
    setLikesCount(prev => newLiked ? prev + 1 : prev - 1);
    await toggleLike(activity.id, currentUserId, !newLiked);
  };

  const handleToggleComments = async () => {
    if (!showComments && comments.length === 0) {
      setLoadingComments(true);
      const data = await getComments(activity.id);
      setComments(data);
      setLoadingComments(false);
    }
    setShowComments(!showComments);
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    await addComment(activity.id, currentUserId, newComment.trim());
    setNewComment('');
    const data = await getComments(activity.id);
    setComments(data);
    onRefresh();
  };

  const icon = getActivityTypeIcon(activity.activity_type);
  const gradientClass = getActivityTypeColor(activity.activity_type);
  const timeAgo = formatDistanceToNow(new Date(activity.created_at), { addSuffix: true });

  return (
    <div className="bg-gray-900/50 border border-gray-800 rounded-xl p-4 space-y-3">
      <div className="flex items-start gap-3">
        <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${gradientClass} flex items-center justify-center text-lg shrink-0`}>
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={() => onViewProfile(activity.user_id)} className="font-medium text-white hover:text-purple-400 transition-colors">
              {activity.profile?.display_name || 'Practitioner'}
            </button>
            <span className="text-xs text-gray-500">{timeAgo}</span>
          </div>
          <p className="font-medium text-sm mt-1">{activity.title}</p>
          {activity.description && <p className="text-sm text-gray-400 mt-1">{activity.description}</p>}
        </div>
      </div>

      <div className="flex items-center gap-4 pt-2 border-t border-gray-800">
        <button onClick={handleLike} className={`flex items-center gap-1.5 text-sm transition-colors ${liked ? 'text-pink-500' : 'text-gray-400 hover:text-pink-400'}`}>
          <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
          <span>{likesCount}</span>
        </button>
        <button onClick={handleToggleComments} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-blue-400 transition-colors">
          <MessageCircle className="w-4 h-4" />
          <span>{activity.comments_count}</span>
          {showComments ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
        {activity.user_id !== currentUserId && (
          <button onClick={() => onSendMessage(activity.user_id, activity.profile?.display_name || 'Practitioner')} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-green-400 transition-colors ml-auto">
            <Send className="w-4 h-4" />
            <span>Congrats</span>
          </button>
        )}
      </div>

      {showComments && (
        <div className="space-y-3 pt-2">
          {loadingComments ? (
            <p className="text-sm text-gray-500 text-center py-2">Loading comments...</p>
          ) : comments.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-2">No comments yet</p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {comments.map(c => (
                <div key={c.id} className="flex gap-2 text-sm">
                  <button onClick={() => onViewProfile(c.user_id)} className="font-medium text-purple-400 hover:underline shrink-0">
                    {c.profile?.display_name || 'User'}:
                  </button>
                  <span className="text-gray-300">{c.content}</span>
                </div>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <Input value={newComment} onChange={e => setNewComment(e.target.value)} placeholder="Add a comment..." className="flex-1 h-8 text-sm bg-gray-800/50" onKeyDown={e => e.key === 'Enter' && handleAddComment()} />
            <Button size="sm" onClick={handleAddComment} disabled={!newComment.trim()} className="h-8"><Send className="w-3 h-3" /></Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ActivityFeedItem;
