import React from 'react';
import {
  Calendar, Stethoscope, Bed, Truck,
  LogOut
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'appointments', label: 'Appointments Queue', icon: Calendar },
  { id: 'doctors',      label: 'Doctor Directory',   icon: Stethoscope },
  { id: 'beds',          label: 'Bed Availability',   icon: Bed },
  { id: 'ambulances',   label: 'Ambulance & SOS',    icon: Truck },
];

export default function Sidebar({ activeTab, onTabChange, onLogout }) {
  return (
    <aside className="w-64 flex-shrink-0 bg-white border-r border-slate-200/80 flex flex-col min-h-screen sticky top-0 z-30 select-none">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-slate-100">
        <div className="flex items-center space-x-3">
          <img
            src="/knockmedic_logo.jpg"
            alt="KnockMedic"
            className="w-8 h-8 rounded-xl object-contain shadow-xs border border-slate-100"
          />
          <div>
            <span className="font-black text-sm tracking-wider text-slate-900 uppercase">
              KNOCKMEDIC
            </span>
            <span className="block text-[9px] font-bold tracking-widest text-indigo-600 uppercase">
              FRONT DESK PORTAL
            </span>
          </div>
        </div>
      </div>

      {/* Navigation Section */}
      <div className="p-4 space-y-1.5 flex-1">
        <p className="px-3 pb-2 text-[10px] font-bold tracking-widest text-slate-400 uppercase">
          OPERATIONAL DESK
        </p>

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center space-x-3 px-3.5 py-3 rounded-xl text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-indigo-50/90 text-indigo-600 shadow-xs font-bold border border-indigo-100'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Sidebar Footer */}
      <div className="p-4 border-t border-slate-100 space-y-2">
        <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-500">
          <p className="font-bold text-slate-700">Need Assistance?</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Contact Hospital Administrator for account support.</p>
        </div>

        <button
          onClick={onLogout}
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-semibold transition"
        >
          <span>Sign Out</span>
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
}
