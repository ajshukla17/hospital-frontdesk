import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchApi } from '../lib/api';
import { setStaffSession } from '../lib/auth';
import {
  Key, ShieldCheck, Lock, User,
  ArrowRight, AlertCircle, Sparkles
} from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!loginId.trim() || !password) {
      setError('Please provide both Login ID and password.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetchApi('/auth/staff/login', {
        method: 'POST',
        body: JSON.stringify({
          loginId: loginId.trim(),
          password,
        }),
      });

      if (!res.success || !res.data) {
        throw new Error(res.message || 'Invalid Login ID or password');
      }

      const { accessToken, refreshToken, user, hospital } = res.data;
      setStaffSession(accessToken, refreshToken, user, hospital);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden font-sans antialiased text-slate-800 selection:bg-indigo-500/20">
      {/* Background Ambient Gradient Glows */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -mt-20"></div>
      <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -mb-20"></div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center relative z-10 space-y-3">
        {/* Brand Logo */}
        <div className="inline-flex items-center justify-center">
          <img
            src="/knockmedic_logo.jpg"
            alt="KnockMedic"
            className="w-16 h-16 rounded-2xl object-contain shadow-lg shadow-indigo-600/10 border border-slate-200"
          />
        </div>

        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 uppercase">
          KNOCKMEDIC
        </h1>
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200/80 text-indigo-700 text-xs font-black tracking-widest uppercase">
          <Sparkles className="w-3.5 h-3.5" />
          <span>FRONT DESK RECEPTION PORTAL</span>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 relative z-10">
        <div className="bg-white py-8 px-6 sm:px-10 rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-200 space-y-6">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Sign in to Desk Terminal</h2>
            <p className="text-xs text-slate-500 mt-1">
              Enter your assigned staff Login ID and password to access hospital operations.
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start space-x-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Staff Login ID
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder="e.g. FD-A1B2C3"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm font-mono font-bold placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:border-indigo-600 focus:bg-white transition uppercase"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                  required
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider transition flex items-center justify-center space-x-2 shadow-md shadow-indigo-600/20 disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Sign In to Terminal</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Help Banner */}
          <div className="pt-4 border-t border-slate-100 text-center">
            <p className="text-[11px] text-slate-400">
              Forgot or need a password reset? Reach out to your Facility Admin to issue new credentials.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
