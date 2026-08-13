import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';
import AppointmentsPanel from '../components/AppointmentsPanel';
import DoctorAvailabilityPanel from '../components/DoctorAvailabilityPanel';
import AmbulanceDispatchPanel from '../components/AmbulanceDispatchPanel';
import BedAvailabilityPanel from '../components/BedAvailabilityPanel';
import { clearStaffSession, getHospitalInfo, getStaffUser } from '../lib/auth';
import { fetchApi } from '../lib/api';
import {
  Calendar, Stethoscope, Bed, Truck,
  Clock, RefreshCw
} from 'lucide-react';

export default function Dashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('appointments');
  const [summaryStats, setSummaryStats] = useState({
    todayAppointments: 0,
    arrivedCount: 0,
    doctorsCount: 0,
    bedsAvailable: 0,
    sosCount: 0,
  });
  const [refreshing, setRefreshing] = useState(false);

  const staff = getStaffUser();
  const hospital = getHospitalInfo();

  const handleLogout = () => {
    clearStaffSession();
    navigate('/login', { replace: true });
  };

  const loadSummaryStats = async () => {
    setRefreshing(true);
    const [appRes, docRes, sosRes, bedRes] = await Promise.all([
      fetchApi('/hospitals/appointments?limit=100'),
      fetchApi('/hospitals/doctors'),
      fetchApi('/hospitals/sos-requests'),
      fetchApi('/hospitals/beds'),
    ]);

    let todayCount = 0;
    let arrived = 0;
    if (appRes.success && appRes.data?.appointments) {
      const apps = appRes.data.appointments;
      todayCount = apps.length;
      arrived = apps.filter((a) => a.status === 'arrived').length;
    }

    let docCount = 0;
    if (docRes.success && docRes.data?.doctors) {
      docCount = docRes.data.doctors.filter((d) => d.affiliationStatus === 'active' || d.isActive).length;
    }

    let sosActive = 0;
    if (sosRes.success && sosRes.data?.sosRequests) {
      sosActive = sosRes.data.sosRequests.filter((s) => ['pending', 'en-route', 'assigned'].includes(s.status)).length;
    }

    let bedsAvail = 0;
    if (bedRes.success && bedRes.data?.summary) {
      bedsAvail = bedRes.data.summary.available || 0;
    }

    setSummaryStats({
      todayAppointments: todayCount,
      arrivedCount: arrived,
      doctorsCount: docCount,
      bedsAvailable: bedsAvail,
      sosCount: sosActive,
    });
    setRefreshing(false);
  };

  useEffect(() => {
    loadSummaryStats();
  }, [activeTab]);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans flex antialiased selection:bg-indigo-500/20">
      {/* ─── LEFT SIDEBAR NAVIGATION ──────────────────────────────────── */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        onLogout={handleLogout}
      />

      {/* ─── MAIN CONTENT AREA ────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header onLogout={handleLogout} onNavigateTab={(tab) => setActiveTab(tab)} />

        <main className="p-6 sm:p-8 space-y-8 max-w-7xl w-full mx-auto">
          {/* ─── HERO GREETING BANNER ───────────────────────────────────── */}
          <div className="bg-[#0e1726] rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -mr-16 -mt-16"></div>

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700/80 text-emerald-400 text-xs font-bold tracking-wider uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>TERMINAL ACTIVE · {staff?.loginId || 'FRONT DESK'}</span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                  Welcome, <span className="text-indigo-400">{staff?.name || 'Receptionist'}</span>
                </h1>

                <p className="text-slate-400 text-xs sm:text-sm">
                  {hospital?.name || 'Facility Operations Desk'} · Live patient queue, check-in arrival status, doctor directory, and emergency dispatch terminal.
                </p>
              </div>

              {/* Refresh Terminal Data Button */}
              <div className="flex items-center space-x-3 shrink-0">
                <button
                  onClick={loadSummaryStats}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-xs uppercase tracking-wider transition flex items-center space-x-2"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  <span>Sync Terminal</span>
                </button>
              </div>
            </div>
          </div>

          {/* ─── 4 SUMMARY STAT CARDS ─────────────────────────────────── */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div
              onClick={() => setActiveTab('appointments')}
              className={`bg-white rounded-3xl p-5 border shadow-xs cursor-pointer transition hover:border-indigo-200 ${
                activeTab === 'appointments' ? 'border-indigo-500 ring-2 ring-indigo-500/10' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Today's App Queue</span>
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 mt-2">
                {summaryStats.todayAppointments.toString().padStart(2, '0')}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Online Bookings</p>
            </div>

            <div
              onClick={() => setActiveTab('appointments')}
              className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs cursor-pointer transition hover:border-amber-200"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Waiting Area</span>
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-amber-600 mt-2">
                {summaryStats.arrivedCount.toString().padStart(2, '0')}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Patients Checked-In</p>
            </div>

            <div
              onClick={() => setActiveTab('doctors')}
              className={`bg-white rounded-3xl p-5 border shadow-xs cursor-pointer transition hover:border-emerald-200 ${
                activeTab === 'doctors' ? 'border-emerald-500 ring-2 ring-emerald-500/10' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Doctors Available</span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Stethoscope className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-emerald-600 mt-2">
                {summaryStats.doctorsCount.toString().padStart(2, '0')}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Affiliated Specialists</p>
            </div>

            <div
              onClick={() => setActiveTab('beds')}
              className={`bg-white rounded-3xl p-5 border shadow-xs cursor-pointer transition hover:border-cyan-200 ${
                activeTab === 'beds' ? 'border-cyan-500 ring-2 ring-cyan-500/10' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Beds Available</span>
                <div className="w-8 h-8 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
                  <Bed className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-cyan-600 mt-2">
                {summaryStats.bedsAvailable.toString().padStart(2, '0')}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Open Bed Slots</p>
            </div>

            <div
              onClick={() => setActiveTab('ambulances')}
              className={`bg-white rounded-3xl p-5 border shadow-xs cursor-pointer transition hover:border-rose-200 ${
                activeTab === 'ambulances' ? 'border-rose-500 ring-2 ring-rose-500/10' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active SOS</span>
                <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                  <Truck className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-rose-600 mt-2">
                {summaryStats.sosCount.toString().padStart(2, '0')}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Emergency Dispatches</p>
            </div>
          </div>

          {/* ─── ACTIVE PANEL VIEW ──────────────────────────────────────── */}
          <div>
            {activeTab === 'appointments' && (
              <AppointmentsPanel />
            )}
            {activeTab === 'doctors' && (
              <DoctorAvailabilityPanel />
            )}
            {activeTab === 'beds' && (
              <BedAvailabilityPanel />
            )}
            {activeTab === 'ambulances' && (
              <AmbulanceDispatchPanel />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
