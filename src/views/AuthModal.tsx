import React, { useState } from 'react';
import { X, Lock, Mail, User, Phone, ShieldCheck, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { UsaaLogo } from '../components/UsaaLogo';
import { User as UserType } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: UserType) => void;
  initialMode?: 'login' | 'register';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  initialMode = 'login'
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [username, setUsername] = useState('dannyvance');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingNotice, setPendingNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [forgotSubmitted, setForgotSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleQuickDemoLogin = async (role: 'customer' | 'admin') => {
    setLoading(true);
    setError(null);
    setPendingNotice(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          demoRole: role,
          username: role === 'admin' ? 'admin@usaa.demo' : 'dannyvance'
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to login with demo credentials.');
      if (data.user) {
        onLoginSuccess(data.user);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to login with demo credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setPendingNotice(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid credentials');
      onLoginSuccess(data.user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreeTerms) {
      setError('Please agree to the USAA Demo Terms & Privacy Policy');
      return;
    }
    setLoading(true);
    setError(null);
    setPendingNotice(null);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName, lastName, email, phone, username, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      if (data.pendingApproval) {
        setPendingNotice(
          data.message ||
            'Account submitted! An administrator must approve your new account in the Admin Portal before it can become active.'
        );
        setFirstName('');
        setLastName('');
        setEmail('');
        setPhone('');
        setAgreeTerms(false);
        setMode('login');
        return;
      }
      onLoginSuccess(data.user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden border border-[#E0E8F0] animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-[#082F53] px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UsaaLogo variant="light" size="sm" />
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded">
            <X className="w-5 h-5 text-slate-300" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {pendingNotice && (
            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-lg flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{pendingNotice}</span>
            </div>
          )}

          {/* Quick 1-Click Demo Buttons */}
          <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg space-y-2">
            <div className="text-[11px] font-bold text-[#082F53] uppercase tracking-wider text-center">
              Instant Demo Access
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('customer')}
                className="py-1.5 px-2 bg-[#1769C2] hover:bg-[#1258a3] text-white text-xs font-semibold rounded transition-colors text-center shadow-xs"
              >
                Log In as Danny (Customer)
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('admin')}
                className="py-1.5 px-2 bg-[#062440] hover:bg-[#0c355c] text-amber-300 text-xs font-semibold rounded transition-colors text-center shadow-xs border border-amber-400/30"
              >
                Log In as Administrator
              </button>
            </div>
          </div>

          {/* SIGN IN FORM */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="text-center">
                <h3 className="text-lg font-bold text-[#102D4F]">USAA Online Banking Log On</h3>
                <p className="text-xs text-slate-500 mt-0.5">Enter your online credentials to access your accounts.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102D4F] mb-1">Online ID / Username</label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    placeholder="e.g. dannyvance"
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102D4F] mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="w-full pl-9 pr-10 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-1.5 cursor-pointer text-slate-600">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded text-[#1769C2]"
                  />
                  Remember Online ID
                </label>
                <button
                  type="button"
                  onClick={() => setMode('forgot')}
                  className="text-[#1769C2] hover:underline font-medium"
                >
                  Forgot ID / Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-[#082F53] hover:bg-[#103E6B] text-white font-bold text-xs rounded-lg transition-colors shadow-sm"
              >
                {loading ? 'Authenticating...' : 'Log On Securely'}
              </button>

              <div className="text-center text-xs text-slate-500 pt-2 border-t border-slate-100">
                Don't have an online account?{' '}
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="text-[#1769C2] font-bold hover:underline"
                >
                  Register Demo Member
                </button>
              </div>
            </form>
          )}

          {/* REGISTER FORM */}
          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <div className="text-center">
                <h3 className="text-base font-bold text-[#102D4F]">Register New Demo Account</h3>
                <p className="text-[11px] text-slate-500">Create a simulated member profile with checking & savings accounts.</p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">First Name</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="e.g. John"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Last Name</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="e.g. Miller"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="john.miller@example.com"
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Phone Number</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(210) 555-0100"
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Create Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                />
                <div className="mt-1 flex items-center gap-1 text-[10px] text-emerald-600 font-semibold">
                  <ShieldCheck className="w-3 h-3" />
                  Strong password encryption
                </div>
              </div>

              <label className="flex items-start gap-2 text-[11px] text-slate-600 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-0.5 rounded text-[#1769C2]"
                />
                <span>I agree to USAA Simulated Banking Terms & Demo Conditions.</span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2 bg-[#1769C2] hover:bg-[#1258a3] text-white font-bold text-xs rounded transition-colors shadow-xs"
              >
                {loading ? 'Creating Demo Account...' : 'Complete Registration'}
              </button>

              <div className="text-center text-xs text-slate-500 pt-1">
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-[#1769C2] font-bold hover:underline"
                >
                  Log In
                </button>
              </div>
            </form>
          )}

          {/* FORGOT PASSWORD FORM */}
          {mode === 'forgot' && (
            <div className="space-y-4">
              <div className="text-center">
                <h3 className="text-base font-bold text-[#102D4F]">Reset Your Credentials</h3>
                <p className="text-xs text-slate-500 mt-0.5">Enter your email to receive simulated reset instructions.</p>
              </div>

              {forgotSubmitted ? (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 text-center">
                  Password reset link sent to registered email! Use password: <code>password123</code>
                </div>
              ) : (
                <div className="space-y-3">
                  <input
                    type="email"
                    placeholder="Enter registered email..."
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                  />
                  <button
                    onClick={() => setForgotSubmitted(true)}
                    className="w-full py-2 bg-[#082F53] text-white font-bold text-xs rounded"
                  >
                    Send Recovery Code
                  </button>
                </div>
              )}

              <div className="text-center text-xs">
                <button
                  onClick={() => setMode('login')}
                  className="text-[#1769C2] font-semibold hover:underline"
                >
                  ← Back to Log On
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
