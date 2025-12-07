import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Activity as ActivityIcon, RefreshCw, Bell, Filter, ChevronDown, ChevronUp, Save, Check } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Activity, ActivityType, ActivityFilters, getFriendActivities } from '@/services/activityFeedService';
import { subscribeToActivities } from '@/services/activityFeedService2';
import { getActivityFeedPreferences, saveActivityFeedPreferences } from '@/services/activityFeedPreferencesService';
import { getFriends } from '@/services/friendsService';
import ActivityFeedItem from './ActivityFeedItem';
import ActivityFeedFilters from './ActivityFeedFilters';

interface Props {
  userId: string;
  onSendMessage: (userId: string, name: string) => void;
  onViewProfile: (userId: string) => void;
}

const ActivityFeed: React.FC<Props> = ({ userId, onSendMessage, onViewProfile }) => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [newActivityCount, setNewActivityCount] = useState(0);
  const [friendIds, setFriendIds] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedTypes, setSelectedTypes] = useState<ActivityType[]>([]);
  const [friendsOnly, setFriendsOnly] = useState(true);
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const saveTimeoutRef = useRef<NodeJS.Timeout>();

  // Load saved preferences on mount
  useEffect(() => {
    const loadPreferences = async () => {
      const prefs = await getActivityFeedPreferences(userId);
      if (prefs) {
        setSelectedTypes(prefs.selected_types || []);
        setFriendsOnly(prefs.friends_only ?? true);
      }
      setPrefsLoaded(true);
    };
    loadPreferences();
  }, [userId]);

  // Auto-save preferences when they change (debounced)
  useEffect(() => {
    if (!prefsLoaded) return;
    
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(async () => {
      setSaving(true);
      await saveActivityFeedPreferences(userId, selectedTypes, friendsOnly);
      setSaving(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }, 500);

    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [userId, selectedTypes, friendsOnly, prefsLoaded]);

  const loadActivities = useCallback(async () => {
    if (!prefsLoaded) return;
    setLoading(true);
    try {
      const friends = await getFriends(userId);
      const ids = friends.map(f => f.requester_id === userId ? f.addressee_id : f.requester_id);
      setFriendIds(ids);
      const filters: ActivityFilters = { types: selectedTypes.length > 0 ? selectedTypes : undefined, friendsOnly };
      const data = await getFriendActivities(userId, ids, 50, filters);
      setActivities(data);
      setNewActivityCount(0);
    } catch (error) {
      console.error('Error loading activities:', error);
    }
    setLoading(false);
  }, [userId, selectedTypes, friendsOnly, prefsLoaded]);

  useEffect(() => { loadActivities(); }, [loadActivities]);

  useEffect(() => {
    if (friendIds.length === 0 && friendsOnly) return;
    const allIds = friendsOnly ? [userId, ...friendIds] : [];
    const unsubscribe = subscribeToActivities(allIds, (newActivity) => {
      if (newActivity.user_id !== userId) setNewActivityCount(prev => prev + 1);
      else loadActivities();
    });
    return unsubscribe;
  }, [userId, friendIds, friendsOnly, loadActivities]);

  const activeFilterCount = selectedTypes.length + (friendsOnly ? 0 : 1);

  return (
    <Card className="bg-gray-900/50 border-gray-800">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <ActivityIcon className="w-5 h-5 text-blue-400" />
            Activity Feed
            {(saving || saved) && (
              <span className="flex items-center gap-1 text-xs font-normal text-gray-500">
                {saving ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3 text-green-400" />}
                {saving ? 'Saving...' : 'Saved'}
              </span>
            )}
          </CardTitle>
          <div className="flex items-center gap-2">
            {newActivityCount > 0 && (
              <Button size="sm" variant="outline" onClick={loadActivities} className="text-blue-400 border-blue-400/50">
                <Bell className="w-4 h-4 mr-1" />{newActivityCount} new
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={() => setShowFilters(!showFilters)}
              className={`gap-1 ${activeFilterCount > 0 ? 'border-blue-500 text-blue-400' : 'border-gray-700'}`}>
              <Filter className="w-4 h-4" />
              {activeFilterCount > 0 && <span className="text-xs bg-blue-500 text-white rounded-full w-4 h-4 flex items-center justify-center">{activeFilterCount}</span>}
              {showFilters ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </Button>
            <Button size="icon" variant="ghost" onClick={loadActivities} disabled={loading}>
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {showFilters && <ActivityFeedFilters selectedTypes={selectedTypes} onTypesChange={setSelectedTypes} friendsOnly={friendsOnly} onFriendsOnlyChange={setFriendsOnly} />}
        {loading && activities.length === 0 ? (
          <div className="text-center py-8"><RefreshCw className="w-6 h-6 animate-spin mx-auto text-gray-500 mb-2" /><p className="text-sm text-gray-500">Loading activity feed...</p></div>
        ) : activities.length === 0 ? (
          <div className="text-center py-8"><ActivityIcon className="w-12 h-12 mx-auto text-gray-600 mb-3" /><p className="text-gray-400 font-medium">No activity yet</p><p className="text-sm text-gray-500 mt-1">{selectedTypes.length > 0 ? 'Try adjusting your filters.' : 'Complete rituals or win challenges!'}</p></div>
        ) : (
          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
            {activities.map(activity => <ActivityFeedItem key={activity.id} activity={activity} currentUserId={userId} onSendMessage={onSendMessage} onViewProfile={onViewProfile} onRefresh={loadActivities} />)}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ActivityFeed;
