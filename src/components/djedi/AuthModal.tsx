import React, { useState } from 'react';
import { X, Mail, Lock, User, Loader2, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { signIn, signUp, signInWithGoogle, signInWithApple, resetPassword } = useAuth();

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      if (mode === 'forgot') {
        const { error } = await resetPassword(email);
        if (error) throw error;
        setSuccess('Password reset email sent! Check your inbox.');
      } else if (mode === 'signup') {
        const { error } = await signUp(email, password, fullName);
        if (error) throw error;
        setSuccess('Account created! Check your email to verify.');
      } else {
        const { error } = await signIn(email, password);
        if (error) throw error;
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    }
    setLoading(false);
  };

  const handleSocialLogin = async (provider: 'google' | 'apple') => {
    try {
      if (provider === 'google') await signInWithGoogle();
      else await signInWithApple();
    } catch (err: any) {
      setError(err.message || 'Social login failed');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#0f1424] border border-[#D4AF37]/30 rounded-2xl w-full max-w-md p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white"><X size={24} /></button>
        
        <div className="text-center mb-6">
          {mode === 'forgot' && (
            <button onClick={() => setMode('signin')} className="absolute top-4 left-4 text-gray-400 hover:text-white"><ArrowLeft size={20} /></button>
          )}
          <h2 className="text-2xl font-light text-[#D4AF37] mb-2">
            {mode === 'signin' ? 'Welcome Back' : mode === 'signup' ? 'Join the Dojo' : 'Reset Password'}
          </h2>
          <p className="text-gray-400 text-sm">
            {mode === 'signin' ? 'Return to your sacred practice' : mode === 'signup' ? 'Begin your journey of coherence' : 'Enter your email to reset'}
          </p>
        </div>

        {error && <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-3 mb-4 text-red-300 text-sm">{error}</div>}
        {success && <div className="bg-green-500/20 border border-green-500/50 rounded-lg p-3 mb-4 text-green-300 text-sm">{success}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <input type="text" placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-[#1a1f35] border border-[#D4AF37]/20 rounded-xl pl-10 pr-4 py-3 text-white placeholder-gray-500 focus:border-[#D4AF37]/50 focus:outline-none" />
            </div>
          )}
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required
              className="w-full bg-[#1a1f35] border border-[#D4AF37]/20 rounded-xl pl-10 pr-4 py-3 text-white placeholder-gray-500 focus:border-[#D4AF37]/50 focus:outline-none" />
          </div>
          {mode !== 'forgot' && (
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6}
                className="w-full bg-[#1a1f35] border border-[#D4AF37]/20 rounded-xl pl-10 pr-4 py-3 text-white placeholder-gray-500 focus:border-[#D4AF37]/50 focus:outline-none" />
            </div>
          )}
          {mode === 'signin' && (
            <button type="button" onClick={() => setMode('forgot')} className="text-[#D4AF37]/70 text-sm hover:text-[#D4AF37]">Forgot password?</button>
          )}
          <button type="submit" disabled={loading}
            className="w-full bg-gradient-to-r from-[#D4AF37] to-[#B8962E] text-[#0a0e1a] font-semibold py-3 rounded-xl hover:opacity-90 transition-opacity flex items-center justify-center gap-2">
            {loading ? <Loader2 className="animate-spin" size={20} /> : (mode === 'signin' ? 'Enter the Dojo' : mode === 'signup' ? 'Begin Journey' : 'Send Reset Link')}
          </button>
        </form>

        {mode !== 'forgot' && (
          <>
            <div className="my-6 flex items-center gap-4">
              <div className="flex-1 h-px bg-[#D4AF37]/20" />
              <span className="text-gray-500 text-sm">or continue with</span>
              <div className="flex-1 h-px bg-[#D4AF37]/20" />
            </div>
            <div className="flex gap-3">
              <button onClick={() => handleSocialLogin('google')} className="flex-1 bg-[#1a1f35] border border-[#D4AF37]/20 rounded-xl py-3 text-white hover:bg-[#252b45] transition-colors flex items-center justify-center gap-2">
                <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                Google
              </button>
              <button onClick={() => handleSocialLogin('apple')} className="flex-1 bg-[#1a1f35] border border-[#D4AF37]/20 rounded-xl py-3 text-white hover:bg-[#252b45] transition-colors flex items-center justify-center gap-2">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>
                Apple
              </button>
            </div>
          </>
        )}

        <p className="text-center mt-6 text-gray-400 text-sm">
          {mode === 'signin' ? "New to the Dojo? " : mode === 'signup' ? "Already a warrior? " : ""}
          {mode !== 'forgot' && (
            <button onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')} className="text-[#D4AF37] hover:underline">
              {mode === 'signin' ? 'Join Now' : 'Sign In'}
            </button>
          )}
        </p>
      </div>
    </div>
  );
};

export default AuthModal;
