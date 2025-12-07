import React, { useState, useEffect } from 'react';
import { X, Search, Shield, ShieldOff, User, Calendar, Trophy, Clock, GraduationCap, Flame, Loader2 } from 'lucide-react';
import { fetchAllUsers, toggleUserAdmin, UserWithStats } from '@/services/adminUserService';
import { useAuth } from '@/contexts/AuthContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const AdminUserManagement: React.FC<Props> = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const [users, setUsers] = useState<UserWithStats[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserWithStats[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'admins' | 'users'>('all');

  useEffect(() => {
    if (isOpen) loadUsers();
  }, [isOpen]);

  useEffect(() => {
    let result = users;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(u => 
        u.email?.toLowerCase().includes(q) ||
        u.full_name?.toLowerCase().includes(q) ||
        u.spiritual_name?.toLowerCase().includes(q)
      );
    }
    if (filter === 'admins') result = result.filter(u => u.is_admin);
    if (filter === 'users') result = result.filter(u => !u.is_admin);
    setFilteredUsers(result);
  }, [users, searchQuery, filter]);

  const loadUsers = async () => {
    setLoading(true);
    const data = await fetchAllUsers();
    setUsers(data);
    setLoading(false);
  };

  const handleToggleAdmin = async (userId: string, currentStatus: boolean) => {
    if (userId === user?.id) return;
    setUpdating(userId);
    const success = await toggleUserAdmin(userId, !currentStatus);
    if (success) {
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, is_admin: !currentStatus } : u));
    }
    setUpdating(null);
  };

  const formatDate = (date: string) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="bg-[#0f1424] border border-[#D4AF37]/30 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-[#D4AF37]/20">
          <h2 className="text-xl font-light text-[#D4AF37] flex items-center gap-2">
            <Shield size={20} /> User Management
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={24} /></button>
        </div>

        <div className="p-4 border-b border-[#D4AF37]/20">
          <div className="flex gap-3 flex-wrap">
            <div className="flex-1 min-w-[200px] relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by email or name..."
                className="w-full bg-[#1a1f35] border border-[#D4AF37]/30 rounded-xl pl-10 pr-4 py-2.5 text-white text-sm"
              />
            </div>
            <div className="flex gap-2">
              {(['all', 'admins', 'users'] as const).map(f => (
                <button key={f} onClick={() => setFilter(f)}
                  className={`px-4 py-2 rounded-xl text-sm capitalize ${filter === f ? 'bg-[#D4AF37] text-[#0a0e1a]' : 'bg-[#1a1f35] text-gray-400'}`}>
                  {f}
                </button>
              ))}
            </div>
          </div>
          <p className="text-gray-500 text-xs mt-2">{filteredUsers.length} users found</p>
        </div>

        <div className="overflow-y-auto max-h-[60vh] p-4 space-y-3">
          {loading ? (
            <div className="flex items-center justify-center py-12"><Loader2 className="animate-spin text-[#D4AF37]" size={32} /></div>
          ) : filteredUsers.length === 0 ? (
            <p className="text-center text-gray-500 py-12">No users found</p>
          ) : (
            filteredUsers.map(u => (
              <UserCard key={u.id} user={u} currentUserId={user?.id} updating={updating === u.id} onToggleAdmin={() => handleToggleAdmin(u.id, u.is_admin)} formatDate={formatDate} />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

interface UserCardProps {
  user: UserWithStats;
  currentUserId?: string;
  updating: boolean;
  onToggleAdmin: () => void;
  formatDate: (d: string) => string;
}

const UserCard: React.FC<UserCardProps> = ({ user, currentUserId, updating, onToggleAdmin, formatDate }) => (
  <div className={`bg-[#1a1f35] border rounded-xl p-4 ${user.is_admin ? 'border-purple-500/40' : 'border-[#D4AF37]/20'}`}>
    <div className="flex items-start gap-4">
      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#D4AF37]/40 to-[#D4AF37]/10 flex items-center justify-center flex-shrink-0">
        {user.avatar_url ? <img src={user.avatar_url} className="w-full h-full rounded-full object-cover" /> : <User size={20} className="text-[#D4AF37]" />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="text-white font-medium truncate">{user.spiritual_name || user.full_name || 'Unknown'}</h3>
          {user.is_admin && <span className="text-xs bg-purple-500/30 text-purple-300 px-2 py-0.5 rounded-full">Admin</span>}
        </div>
        <p className="text-gray-500 text-sm truncate">{user.email}</p>
        <div className="flex items-center gap-1 text-gray-500 text-xs mt-1"><Calendar size={12} /> Joined {formatDate(user.created_at)}</div>
      </div>
      <button onClick={onToggleAdmin} disabled={updating || user.id === currentUserId}
        className={`p-2 rounded-lg transition-colors ${user.is_admin ? 'bg-purple-500/20 text-purple-400 hover:bg-purple-500/30' : 'bg-[#0f1424] text-gray-400 hover:text-[#D4AF37]'} disabled:opacity-50`}>
        {updating ? <Loader2 size={18} className="animate-spin" /> : user.is_admin ? <ShieldOff size={18} /> : <Shield size={18} />}
      </button>
    </div>
    <div className="grid grid-cols-4 gap-2 mt-3 pt-3 border-t border-[#D4AF37]/10">
      <StatItem icon={Trophy} value={user.total_rituals_completed} label="Rituals" color="text-amber-400" />
      <StatItem icon={Clock} value={user.total_ritual_minutes} label="Minutes" color="text-blue-400" />
      <StatItem icon={Flame} value={user.current_streak} label="Streak" color="text-orange-400" />
      <StatItem icon={GraduationCap} value={user.programs_enrolled || 0} label="Programs" color="text-[#D4AF37]" />
    </div>
  </div>
);

const StatItem: React.FC<{ icon: any; value: number; label: string; color: string }> = ({ icon: Icon, value, label, color }) => (
  <div className="text-center"><Icon size={14} className={`mx-auto mb-1 ${color}`} /><div className="text-white text-sm font-medium">{value}</div><div className="text-gray-500 text-[10px]">{label}</div></div>
);

export default AdminUserManagement;
