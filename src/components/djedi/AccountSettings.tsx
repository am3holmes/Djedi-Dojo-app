import React, { useState, useEffect } from 'react';
import { Settings, Key, Trash2, Download, Upload, Shield, Loader2, Check, AlertTriangle, RefreshCw, Cloud, CloudOff, ToggleLeft, ToggleRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAppContext } from '@/contexts/AppContext';
import { supabase } from '@/lib/supabase';
import { syncQueueManager } from '@/services/syncQueueManager';

interface AccountSettingsProps {
  onClose: () => void;
}

const AccountSettings: React.FC<AccountSettingsProps> = ({ onClose }) => {
  const { user, signOut } = useAuth();
  const { isOnline, autoSyncEnabled, setAutoSyncEnabled, pendingSyncCount, triggerSync } = useAppContext();
  const [loading, setLoading] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showDelete, setShowDelete] = useState(false);

  const handleBackgroundSync = async () => {
    if (!user || !isOnline) return;
    setLoading('bgSync');
    try {
      await triggerSync(user.id);
      setMessage({ type: 'success', text: 'Background sync completed!' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Sync failed' });
    }
    setLoading('');
  };

  const handleResetPassword = async () => {
    if (!user?.email) return;
    setLoading('password');
    const { error } = await supabase.auth.resetPasswordForEmail(user.email);
    setMessage(error ? { type: 'error', text: error.message } : { type: 'success', text: 'Password reset email sent!' });
    setLoading('');
  };

  const handleExportData = async () => {
    if (!user) return;
    setLoading('export');
    const [checkIns, journals, rituals] = await Promise.all([
      supabase.from('check_ins').select('*').eq('user_id', user.id),
      supabase.from('journal_entries').select('*').eq('user_id', user.id),
      supabase.from('ritual_completions').select('*').eq('user_id', user.id),
    ]);
    const data = { checkIns: checkIns.data, journals: journals.data, rituals: rituals.data, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'djedi-journey-export.json'; a.click();
    setLoading('');
    setMessage({ type: 'success', text: 'Data exported successfully!' });
  };

  const handleSyncLocal = async () => {
    if (!user) return;
    setLoading('sync');
    const localCheckIns = JSON.parse(localStorage.getItem('djedi-checkins') || '[]');
    const localJournals = JSON.parse(localStorage.getItem('djedi-journal') || '[]');
    let synced = 0;
    for (const c of localCheckIns) {
      await supabase.from('check_ins').insert({ user_id: user.id, energy_level: c.energy, body_sensations: c.bodyAreas, emotion: c.emotion, iam_statement: c.iamStatement, created_at: c.date });
      synced++;
    }
    for (const j of localJournals) {
      await supabase.from('journal_entries').insert({ user_id: user.id, content: j.content, prompt: j.prompt, created_at: j.date });
      synced++;
    }
    if (synced > 0) { localStorage.removeItem('djedi-checkins'); localStorage.removeItem('djedi-journal'); }
    setLoading('');
    setMessage({ type: 'success', text: synced > 0 ? `Synced ${synced} entries to cloud!` : 'No local data to sync' });
  };

  const handleDeleteAccount = async () => {
    setLoading('delete');
    await signOut();
    setLoading('');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#0f1424] border border-[#D4AF37]/30 rounded-2xl w-full max-w-md p-5 max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg text-[#D4AF37] flex items-center gap-2"><Settings size={20} /> Account Settings</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-xl">&times;</button>
        </div>

        {message.text && (
          <div className={`p-3 rounded-lg mb-4 text-sm ${message.type === 'error' ? 'bg-red-500/20 text-red-300' : 'bg-green-500/20 text-green-300'}`}>
            {message.text}
          </div>
        )}

        <div className="space-y-3">
          {/* Auto-sync toggle */}
          <div className="flex items-center gap-3 bg-[#1a1f35] border border-[#D4AF37]/20 rounded-xl p-4">
            {isOnline ? <Cloud size={18} className="text-emerald-400" /> : <CloudOff size={18} className="text-amber-400" />}
            <div className="flex-1">
              <div className="text-white text-sm">Auto-Sync</div>
              <div className="text-gray-500 text-xs">{isOnline ? 'Automatically sync when online' : 'Currently offline'}</div>
            </div>
            <button onClick={() => setAutoSyncEnabled(!autoSyncEnabled)} className="text-[#D4AF37]">
              {autoSyncEnabled ? <ToggleRight size={28} /> : <ToggleLeft size={28} className="text-gray-500" />}
            </button>
          </div>

          {/* Background sync button */}
          {pendingSyncCount > 0 && isOnline && (
            <button onClick={handleBackgroundSync} disabled={!!loading} className="w-full flex items-center gap-3 bg-gradient-to-r from-blue-500/20 to-[#D4AF37]/20 border border-blue-500/30 rounded-xl p-4 text-left hover:from-blue-500/30 hover:to-[#D4AF37]/30 transition-colors">
              <RefreshCw size={18} className={`text-blue-400 ${loading === 'bgSync' ? 'animate-spin' : ''}`} />
              <div className="flex-1">
                <div className="text-white text-sm">Sync Pending Data</div>
                <div className="text-gray-500 text-xs">{pendingSyncCount} items waiting to sync</div>
              </div>
              {loading === 'bgSync' && <Loader2 size={16} className="animate-spin text-blue-400" />}
            </button>
          )}

          <button onClick={handleResetPassword} disabled={!!loading} className="w-full flex items-center gap-3 bg-[#1a1f35] border border-[#D4AF37]/20 rounded-xl p-4 text-left hover:bg-[#252b45] transition-colors">
            <Key size={18} className="text-[#D4AF37]" />
            <div className="flex-1"><div className="text-white text-sm">Change Password</div><div className="text-gray-500 text-xs">Send password reset email</div></div>
            {loading === 'password' && <Loader2 size={16} className="animate-spin text-[#D4AF37]" />}
          </button>

          <button onClick={handleSyncLocal} disabled={!!loading} className="w-full flex items-center gap-3 bg-[#1a1f35] border border-[#D4AF37]/20 rounded-xl p-4 text-left hover:bg-[#252b45] transition-colors">
            <Upload size={18} className="text-blue-400" />
            <div className="flex-1"><div className="text-white text-sm">Sync Local Data</div><div className="text-gray-500 text-xs">Upload offline entries to cloud</div></div>
            {loading === 'sync' && <Loader2 size={16} className="animate-spin text-blue-400" />}
          </button>

          <button onClick={handleExportData} disabled={!!loading} className="w-full flex items-center gap-3 bg-[#1a1f35] border border-[#D4AF37]/20 rounded-xl p-4 text-left hover:bg-[#252b45] transition-colors">
            <Download size={18} className="text-green-400" />
            <div className="flex-1"><div className="text-white text-sm">Export Journey Data</div><div className="text-gray-500 text-xs">Download all your data as JSON</div></div>
            {loading === 'export' && <Loader2 size={16} className="animate-spin text-green-400" />}
          </button>

          {!showDelete ? (
            <button onClick={() => setShowDelete(true)} className="w-full flex items-center gap-3 bg-[#1a1f35] border border-red-500/20 rounded-xl p-4 text-left hover:bg-red-500/10 transition-colors">
              <Trash2 size={18} className="text-red-400" />
              <div className="flex-1"><div className="text-red-400 text-sm">Delete Account</div><div className="text-gray-500 text-xs">Permanently remove your account</div></div>
            </button>
          ) : (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
              <div className="flex items-center gap-2 text-red-400 mb-2"><AlertTriangle size={16} /> Are you sure?</div>
              <p className="text-gray-400 text-xs mb-3">This will sign you out. Contact support to fully delete your data.</p>
              <div className="flex gap-2">
                <button onClick={() => setShowDelete(false)} className="flex-1 py-2 bg-[#1a1f35] rounded-lg text-gray-300 text-sm">Cancel</button>
                <button onClick={handleDeleteAccount} disabled={loading === 'delete'} className="flex-1 py-2 bg-red-500 rounded-lg text-white text-sm flex items-center justify-center gap-1">
                  {loading === 'delete' ? <Loader2 size={14} className="animate-spin" /> : 'Confirm'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AccountSettings;