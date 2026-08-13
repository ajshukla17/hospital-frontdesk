import React, { useState, useEffect } from 'react';
import {
  Building2, User, LogOut, Clock, ShieldAlert,
  Radio, ArrowRight, Volume2, VolumeX, Wifi, WifiOff
} from 'lucide-react';
import { getStaffUser, getHospitalInfo } from '../../lib/auth';
import { useSocket } from '../../context/SocketContext';

export default function Header({ onLogout, onNavigateTab }) {
  const staff = getStaffUser();
  const hospital = getHospitalInfo();
  const { incomingCount, connectionStatus, soundEnabled, toggleSound } = useSocket();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = time.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const formattedDate = time.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const isLive = connectionStatus === 'connected';
  const isConnecting = connectionStatus === 'connecting';

  return (
    <header className="h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-6 sm:px-8 flex items-center justify-between sticky top-0 z-20 shadow-xs">
      {/* Left Hospital Badge + Live Network Indicator */}
      <div className="flex items-center space-x-3">
        <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
          <Building2 className="w-4 h-4" />
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-sm font-extrabold text-slate-900 leading-none">
              {hospital?.name || 'Hospital Facility'}
            </h2>

            {/* Connection status badge (matching Hospital Admin style) */}
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${
                isLive
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : isConnecting
                  ? 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isLive ? 'bg-emerald-500 animate-ping' : isConnecting ? 'bg-amber-500' : 'bg-rose-500'
                }`}
              />
              <span>{isLive ? 'NETWORK LIVE' : isConnecting ? 'CONNECTING' : 'OFFLINE'}</span>
            </span>
          </div>

          <p className="text-[11px] text-slate-400 mt-0.5">
            {hospital?.type || 'Multispecialty'} · {hospital?.address?.city || 'Facility Center'}
          </p>
        </div>
      </div>

      {/* Center Persistent SOS Alert Banner (if incoming requests active) */}
      {incomingCount > 0 && (
        <button
          onClick={() => onNavigateTab && onNavigateTab('ambulances')}
          className="flex items-center space-x-2 px-4 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs tracking-wider animate-pulse shadow-md shadow-rose-600/30 transition cursor-pointer"
        >
          <Radio className="w-3.5 h-3.5 animate-spin" />
          <span>🚨 INCOMING SOS DISPATCH ({incomingCount}) — RESPOND NOW</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      )}

      {/* Right Sound Toggle, Live Clock, Receptionist Info & Logout */}
      <div className="flex items-center space-x-3 sm:space-x-5">
        {/* Sound Chime Toggle */}
        <button
          onClick={toggleSound}
          className={`p-2 rounded-xl border transition ${
            soundEnabled
              ? 'bg-indigo-50 border-indigo-100 text-indigo-600 hover:bg-indigo-100'
              : 'bg-slate-50 border-slate-200 text-slate-400 hover:bg-slate-100'
          }`}
          title={soundEnabled ? 'Alert Chimes Active' : 'Alert Chimes Muted'}
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        {/* Live Clock */}
        <div className="hidden md:flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-mono font-bold text-slate-700">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          <span>{formattedDate} · {formattedTime}</span>
        </div>

        {/* Staff User Capsule */}
        <div className="flex items-center space-x-3 pl-2 sm:pl-3 border-l border-slate-200">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white flex items-center justify-center text-xs font-bold shadow-xs">
            {staff?.name ? staff.name.slice(0, 2).toUpperCase() : 'FD'}
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-xs font-bold text-slate-900 leading-tight">{staff?.name || 'Receptionist'}</p>
            <p className="text-[10px] font-mono text-slate-400">{staff?.loginId || 'Front Desk'}</p>
          </div>

          <button
            onClick={onLogout}
            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
