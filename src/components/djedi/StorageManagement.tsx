import React, { useState, useEffect } from 'react';
import { HardDrive, Trash2, RefreshCw, Download, Music, FileText, BookOpen, CheckCircle, X, AlertTriangle } from 'lucide-react';
import { getStorageUsage, clearAllCache, formatBytes, StorageUsage, CachedRitualInfo } from '@/services/storageManagementService';
import { removeRitualFromCache } from '@/services/ritualDownloadService';

interface Props {
  onClose?: () => void;
}

const StorageManagement: React.FC<Props> = ({ onClose }) => {
  const [usage, setUsage] = useState<StorageUsage | null>(null);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);

  const loadUsage = async () => {
    setLoading(true);
    const data = await getStorageUsage();
    setUsage(data);
    setLoading(false);
  };

  useEffect(() => { loadUsage(); }, []);

  const handleClearAll = async () => {
    setClearing(true);
    await clearAllCache();
    await loadUsage();
    setClearing(false);
    setShowConfirm(false);
  };

  const handleDeleteRitual = async (id: string) => {
    setDeletingId(id);
    await removeRitualFromCache(id);
    await loadUsage();
    setDeletingId(null);
  };

  const getCategoryIcon = (name: string) => {
    if (name.includes('Audio')) return <Music size={14} />;
    if (name.includes('Script')) return <FileText size={14} />;
    if (name.includes('Journal')) return <BookOpen size={14} />;
    if (name.includes('Check')) return <CheckCircle size={14} />;
    return <HardDrive size={14} />;
  };

  if (loading) {
    return (
      <div className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl p-4">
        <div className="flex items-center gap-2 mb-4">
          <HardDrive className="text-[#D4AF37]" size={18} />
          <h3 className="text-white font-medium">Storage Management</h3>
        </div>
        <div className="flex items-center justify-center py-8">
          <RefreshCw className="animate-spin text-[#D4AF37]" size={24} />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0f1424] border border-[#D4AF37]/20 rounded-xl p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <HardDrive className="text-[#D4AF37]" size={18} />
          <h3 className="text-white font-medium">Storage Management</h3>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={loadUsage} className="p-1.5 text-gray-400 hover:text-white">
            <RefreshCw size={14} />
          </button>
          {onClose && (
            <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-white">
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Total Usage */}
      <div className="bg-gradient-to-r from-[#D4AF37]/20 to-purple-500/20 rounded-lg p-3 mb-4">
        <div className="flex items-center justify-between">
          <span className="text-gray-400 text-sm">Total Cached</span>
          <span className="text-white font-medium">{formatBytes(usage?.total || 0)}</span>
        </div>
        <div className="mt-2 h-2 bg-[#1a1f35] rounded-full overflow-hidden flex">
          {usage?.categories.map((cat, i) => (
            <div key={i} style={{ width: `${(cat.size / (usage.total || 1)) * 100}%`, backgroundColor: cat.color }} className="h-full" />
          ))}
        </div>
      </div>

      {/* Categories */}
      <div className="space-y-2 mb-4">
        {usage?.categories.map((cat, i) => (
          <div key={i} className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
              <span className="text-gray-300 flex items-center gap-1.5">{getCategoryIcon(cat.name)} {cat.name}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-gray-500">{cat.count} items</span>
              <span className="text-white">{formatBytes(cat.size)}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Cached Rituals List */}
      {usage && usage.rituals.length > 0 && (
        <div className="border-t border-[#D4AF37]/10 pt-4 mb-4">
          <h4 className="text-gray-400 text-xs uppercase mb-2">Cached Rituals</h4>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {usage.rituals.map((r) => (
              <div key={r.id} className="flex items-center justify-between bg-[#1a1f35] rounded-lg px-3 py-2">
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm truncate">{r.title}</p>
                  <p className="text-gray-500 text-xs">{formatBytes(r.size)}</p>
                </div>
                <button onClick={() => handleDeleteRitual(r.id)} disabled={deletingId === r.id} className="p-1.5 text-red-400 hover:bg-red-500/20 rounded-lg disabled:opacity-50">
                  {deletingId === r.id ? <RefreshCw size={14} className="animate-spin" /> : <Trash2 size={14} />}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clear All Button */}
      {showConfirm ? (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
          <div className="flex items-center gap-2 text-red-400 mb-2">
            <AlertTriangle size={16} />
            <span className="text-sm font-medium">Clear all cached data?</span>
          </div>
          <p className="text-gray-400 text-xs mb-3">This will remove all downloaded rituals and audio files.</p>
          <div className="flex gap-2">
            <button onClick={() => setShowConfirm(false)} className="flex-1 py-2 text-sm text-gray-400 bg-[#1a1f35] rounded-lg">Cancel</button>
            <button onClick={handleClearAll} disabled={clearing} className="flex-1 py-2 text-sm text-white bg-red-500 rounded-lg flex items-center justify-center gap-2">
              {clearing ? <RefreshCw size={14} className="animate-spin" /> : <Trash2 size={14} />}
              {clearing ? 'Clearing...' : 'Clear All'}
            </button>
          </div>
        </div>
      ) : (
        <button onClick={() => setShowConfirm(true)} disabled={!usage?.total} className="w-full py-2.5 text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg hover:bg-red-500/20 disabled:opacity-50 flex items-center justify-center gap-2">
          <Trash2 size={14} /> Clear All Cached Data
        </button>
      )}
    </div>
  );
};

export default StorageManagement;
