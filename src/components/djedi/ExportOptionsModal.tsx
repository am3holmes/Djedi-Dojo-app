import React, { useState } from 'react';
import { X, Download, Mail, Send, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface ExportOptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDownload: () => void;
  onEmailSuccess?: (email: string) => void;
  csvContent: string;
  filename: string;
  recordCount: number;
}

const ExportOptionsModal: React.FC<ExportOptionsModalProps> = ({
  isOpen,
  onClose,
  onDownload,
  onEmailSuccess,
  csvContent,
  filename,
  recordCount,
}) => {
  const [exportType, setExportType] = useState<'download' | 'email'>('download');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleExport = async () => {
    setError('');
    if (exportType === 'download') {
      onDownload();
      onClose();
      return;
    }

    if (!email.trim()) {
      setError('Please enter an email address');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setSending(true);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('send-csv-email', {
        body: {
          email: email.trim(),
          subject: `Report Execution History - ${new Date().toLocaleDateString()}`,
          message: message.trim(),
          csvContent,
          filename,
        },
      });

      if (fnError || data?.error) {
        throw new Error(data?.error || fnError?.message || 'Failed to send email');
      }

      onEmailSuccess?.(email.trim());
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to send email');
    } finally {
      setSending(false);
    }
  };


  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-[#0f1424] border border-[#D4AF37]/30 rounded-xl w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b border-[#D4AF37]/20">
          <h3 className="text-lg font-semibold text-white">Export Options</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <p className="text-gray-400 text-sm">
            Export {recordCount} record{recordCount !== 1 ? 's' : ''} to CSV
          </p>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setExportType('download')}
              className={`p-4 rounded-lg border-2 transition-all ${
                exportType === 'download'
                  ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                  : 'border-gray-700 hover:border-gray-600'
              }`}
            >
              <Download className={`mx-auto mb-2 ${exportType === 'download' ? 'text-[#D4AF37]' : 'text-gray-400'}`} size={24} />
              <span className={`text-sm font-medium ${exportType === 'download' ? 'text-[#D4AF37]' : 'text-gray-300'}`}>
                Download
              </span>
            </button>
            <button
              onClick={() => setExportType('email')}
              className={`p-4 rounded-lg border-2 transition-all ${
                exportType === 'email'
                  ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                  : 'border-gray-700 hover:border-gray-600'
              }`}
            >
              <Mail className={`mx-auto mb-2 ${exportType === 'email' ? 'text-[#D4AF37]' : 'text-gray-400'}`} size={24} />
              <span className={`text-sm font-medium ${exportType === 'email' ? 'text-[#D4AF37]' : 'text-gray-300'}`}>
                Email
              </span>
            </button>
          </div>

          {exportType === 'email' && (
            <div className="space-y-3 pt-2">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Email Address *</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className="w-full bg-[#0a0e1a] border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Message (optional)</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Add a note to the email..."
                  rows={3}
                  className="w-full bg-[#0a0e1a] border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:border-[#D4AF37] focus:outline-none resize-none"
                />
              </div>
            </div>
          )}

          {error && <p className="text-red-400 text-sm">{error}</p>}
        </div>

        <div className="flex gap-3 p-4 border-t border-[#D4AF37]/20">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            disabled={sending}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-[#D4AF37] text-black font-medium rounded-lg hover:bg-[#c9a432] transition-colors disabled:opacity-50"
          >
            {sending ? <Loader2 size={18} className="animate-spin" /> : exportType === 'email' ? <Send size={18} /> : <Download size={18} />}
            {sending ? 'Sending...' : exportType === 'email' ? 'Send Email' : 'Download'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExportOptionsModal;
