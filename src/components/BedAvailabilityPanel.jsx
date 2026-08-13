import React, { useState, useEffect, useRef } from 'react';
import { fetchApi } from '../lib/api';
import {
  Bed, Search, X, CheckCircle2, Activity, Wrench,
  UserPlus, LogOut as DischargeIcon, RefreshCw, User,
  Phone, FileText, ChevronDown, AlertTriangle, Clock
} from 'lucide-react';

/* ─── Constants ──────────────────────────────────────────────────────────────── */

const WARD_COLORS = {
  General:   { bg: 'bg-blue-50',    text: 'text-blue-700',    border: 'border-blue-100',   ring: 'ring-blue-500/20',   bar: 'bg-blue-500' },
  ICU:       { bg: 'bg-rose-50',    text: 'text-rose-700',    border: 'border-rose-100',   ring: 'ring-rose-500/20',   bar: 'bg-rose-500' },
  Private:   { bg: 'bg-violet-50',  text: 'text-violet-700',  border: 'border-violet-100', ring: 'ring-violet-500/20', bar: 'bg-violet-500' },
  Emergency: { bg: 'bg-amber-50',   text: 'text-amber-700',   border: 'border-amber-100',  ring: 'ring-amber-500/20',  bar: 'bg-amber-500' },
  Maternity: { bg: 'bg-pink-50',    text: 'text-pink-700',    border: 'border-pink-100',   ring: 'ring-pink-500/20',   bar: 'bg-pink-500' },
  Pediatric: { bg: 'bg-teal-50',    text: 'text-teal-700',    border: 'border-teal-100',   ring: 'ring-teal-500/20',   bar: 'bg-teal-500' },
  Surgical:  { bg: 'bg-orange-50',  text: 'text-orange-700',  border: 'border-orange-100', ring: 'ring-orange-500/20', bar: 'bg-orange-500' },
  Other:     { bg: 'bg-slate-100',  text: 'text-slate-700',   border: 'border-slate-200',  ring: 'ring-slate-500/20',  bar: 'bg-slate-500' },
};

function relativeTime(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/* ─── Component ──────────────────────────────────────────────────────────────── */

export default function BedAvailabilityPanel() {
  const [wards, setWards] = useState([]);
  const [summary, setSummary] = useState({ totalBeds: 0, available: 0, occupied: 0, maintenance: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Selected ward for detail view
  const [selectedWardId, setSelectedWardId] = useState(null);

  // Assign modal
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignWard, setAssignWard] = useState(null);
  const [patientSearch, setPatientSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [assignNotes, setAssignNotes] = useState('');
  const [assignMode, setAssignMode] = useState('search'); // 'search' | 'walkin'
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignError, setAssignError] = useState('');

  // Discharge modal
  const [showDischargeModal, setShowDischargeModal] = useState(false);
  const [dischargeAssignment, setDischargeAssignment] = useState(null);
  const [releaseNotes, setReleaseNotes] = useState('');
  const [dischargeLoading, setDischargeLoading] = useState(false);

  const searchTimeout = useRef(null);

  /* ─── Data Loading ───────────────────────────────────────────────────────── */

  const loadBeds = async (showLoader = false) => {
    if (showLoader) setLoading(true);
    else setRefreshing(true);

    const res = await fetchApi('/hospitals/beds');
    if (res.success && res.data) {
      setWards(res.data.wards || []);
      setSummary(res.data.summary || { totalBeds: 0, available: 0, occupied: 0, maintenance: 0 });
    }

    if (showLoader) setLoading(false);
    else setRefreshing(false);
  };

  useEffect(() => { loadBeds(true); }, []);

  /* ─── Patient Search (debounced) ─────────────────────────────────────────── */

  useEffect(() => {
    if (patientSearch.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(async () => {
      setIsSearching(true);
      const res = await fetchApi(`/hospitals/beds/search-patients?q=${encodeURIComponent(patientSearch.trim())}`);
      if (res.success && res.data?.patients) {
        setSearchResults(res.data.patients);
      }
      setIsSearching(false);
    }, 350);

    return () => clearTimeout(searchTimeout.current);
  }, [patientSearch]);

  /* ─── Assign Bed ─────────────────────────────────────────────────────────── */

  const openAssignModal = (ward) => {
    setAssignWard(ward);
    setAssignError('');
    setPatientSearch('');
    setSearchResults([]);
    setSelectedPatient(null);
    setWalkInName('');
    setWalkInPhone('');
    setAssignNotes('');
    setAssignMode('search');
    setShowAssignModal(true);
  };

  const handleAssign = async () => {
    setAssignError('');
    const body = { wardId: assignWard._id, patientNotes: assignNotes || null };

    if (assignMode === 'search' && selectedPatient) {
      body.patientId = selectedPatient._id;
      body.patientName = selectedPatient.name;
      body.patientPhone = selectedPatient.phone || '';
    } else if (assignMode === 'walkin' && walkInName.trim()) {
      body.patientName = walkInName.trim();
      body.patientPhone = walkInPhone.trim() || '';
    } else {
      setAssignError('Please select a patient or enter walk-in patient details.');
      return;
    }

    setAssignLoading(true);
    const res = await fetchApi('/hospitals/beds/assign', {
      method: 'POST',
      body: JSON.stringify(body),
    });

    if (res.success) {
      setShowAssignModal(false);
      await loadBeds();
    } else {
      setAssignError(res.message || 'Failed to assign bed');
    }
    setAssignLoading(false);
  };

  /* ─── Discharge / Release ────────────────────────────────────────────────── */

  const openDischargeModal = (assignment) => {
    setDischargeAssignment(assignment);
    setReleaseNotes('');
    setShowDischargeModal(true);
  };

  const handleDischarge = async () => {
    setDischargeLoading(true);
    const res = await fetchApi('/hospitals/beds/release', {
      method: 'POST',
      body: JSON.stringify({
        assignmentId: dischargeAssignment._id,
        releaseNotes: releaseNotes || null,
      }),
    });

    if (res.success) {
      setShowDischargeModal(false);
      await loadBeds();
    } else {
      alert(res.message || 'Failed to discharge patient');
    }
    setDischargeLoading(false);
  };

  /* ─── Derived ────────────────────────────────────────────────────────────── */

  const selectedWard = wards.find((w) => w._id === selectedWardId);

  /* ─── Loading ────────────────────────────────────────────────────────────── */

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-4">
        <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin"></div>
        <p className="text-slate-500 text-xs font-semibold tracking-wider uppercase">Loading Bed Availability...</p>
      </div>
    );
  }

  if (wards.length === 0) {
    return (
      <div className="py-16 px-4 text-center rounded-3xl bg-white border border-dashed border-slate-200 space-y-3">
        <Bed className="w-10 h-10 text-slate-300 mx-auto" />
        <p className="text-sm font-bold text-slate-700">No wards configured</p>
        <p className="text-xs text-slate-400">Ask the hospital administrator to set up wards in the Bed Management section.</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">

        {/* ─── Section Header ─────────────────────────────────────────── */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center">
              <Bed className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Bed Availability</h2>
              <p className="text-[11px] text-slate-400 font-medium">Live ward occupancy · Assign & discharge beds</p>
            </div>
          </div>
          <button
            onClick={() => loadBeds()}
            disabled={refreshing}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center space-x-1.5 border border-slate-200 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* ─── Summary Stat Badges ────────────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600">
              <Bed className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xl font-black text-slate-900">{summary.totalBeds}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Beds</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xl font-black text-emerald-600">{summary.available}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Available</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-100 text-amber-600">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xl font-black text-amber-600">{summary.occupied}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Occupied</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-purple-50 border border-purple-100 text-purple-600">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xl font-black text-purple-600">{summary.maintenance}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Maintenance</p>
            </div>
          </div>
        </div>

        {/* ─── Ward Cards Grid ────────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {wards.map((ward) => {
            const colors = WARD_COLORS[ward.wardType] || WARD_COLORS.Other;
            const utilization = ward.totalBeds > 0 ? Math.round((ward.occupied / ward.totalBeds) * 100) : 0;
            const isSelected = selectedWardId === ward._id;
            const assignmentCount = ward.activeAssignments?.length || 0;

            return (
              <button
                key={ward._id}
                onClick={() => setSelectedWardId(isSelected ? null : ward._id)}
                className={`bg-white rounded-2xl border p-5 shadow-xs text-left transition hover:shadow-md cursor-pointer w-full ${
                  isSelected ? `border-indigo-500 ring-2 ${colors.ring}` : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <span className={`px-2.5 py-1 rounded-full ${colors.bg} ${colors.text} border ${colors.border} font-bold text-[10px] uppercase`}>
                      {ward.wardType}
                    </span>
                    {ward.pricePerBed !== undefined && ward.pricePerBed !== null && ward.pricePerBed > 0 && (
                      <span className="text-[10px] font-bold text-slate-500 font-mono">
                        ₹{ward.pricePerBed.toLocaleString('en-IN')}/day
                      </span>
                    )}
                  </div>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isSelected ? 'rotate-180' : ''}`} />
                </div>

                {/* Counts row */}
                <div className="grid grid-cols-3 gap-3 mb-3">
                  <div>
                    <p className="text-lg font-black text-emerald-600">{ward.available}</p>
                    <p className="text-[9px] font-bold text-slate-400 uppercase">Available</p>
                  </div>
                  <div>
                    <p className="text-lg font-black text-amber-600">{ward.occupied}</p>
                    <p className="text-[9px] font-bold text-slate-400 uppercase">Occupied</p>
                  </div>
                  <div>
                    <p className="text-lg font-black text-purple-600">{ward.maintenance}</p>
                    <p className="text-[9px] font-bold text-slate-400 uppercase">Maint.</p>
                  </div>
                </div>

                {/* Utilization bar */}
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      utilization >= 90 ? 'bg-rose-500' : utilization >= 70 ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(utilization, 100)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between mt-1.5">
                  <span className="text-[10px] text-slate-400 font-semibold">{utilization}% utilized</span>
                  {assignmentCount > 0 && (
                    <span className="text-[10px] text-indigo-600 font-bold">{assignmentCount} patient{assignmentCount > 1 ? 's' : ''}</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* ─── Selected Ward Detail Panel ─────────────────────────────── */}
        {selectedWard && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            {/* Ward header */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <span className={`px-3 py-1 rounded-full ${(WARD_COLORS[selectedWard.wardType] || WARD_COLORS.Other).bg} ${(WARD_COLORS[selectedWard.wardType] || WARD_COLORS.Other).text} border ${(WARD_COLORS[selectedWard.wardType] || WARD_COLORS.Other).border} font-bold text-xs uppercase`}>
                  {selectedWard.wardType} Ward
                </span>
                <span className="text-xs text-slate-400 font-medium">
                  {selectedWard.totalBeds} total beds · {selectedWard.available} available
                  {selectedWard.pricePerBed !== undefined && selectedWard.pricePerBed !== null && selectedWard.pricePerBed > 0
                    ? ` · ₹${selectedWard.pricePerBed.toLocaleString('en-IN')}/day`
                    : ''}
                </span>
              </div>

              {selectedWard.available > 0 && (
                <button
                  onClick={() => openAssignModal(selectedWard)}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition flex items-center space-x-1.5 shadow-md shadow-indigo-600/20"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Assign Bed</span>
                </button>
              )}
            </div>

            {/* Active assignments */}
            {(!selectedWard.activeAssignments || selectedWard.activeAssignments.length === 0) ? (
              <div className="py-12 text-center">
                <Bed className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                <p className="text-xs text-slate-400 font-medium">No patients currently assigned to this ward</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-50">
                {selectedWard.activeAssignments.map((assignment) => (
                  <div key={assignment._id} className="px-6 py-4 flex items-center justify-between hover:bg-slate-50/30 transition">
                    <div className="flex items-center space-x-4 min-w-0">
                      {/* Patient avatar */}
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-xs">
                        {assignment.patientName ? assignment.patientName.slice(0, 2).toUpperCase() : 'PT'}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-slate-900 truncate">{assignment.patientName}</p>
                        <div className="flex items-center space-x-3 text-[10px] text-slate-400 font-semibold mt-0.5">
                          {assignment.patientPhone && (
                            <span className="flex items-center space-x-1">
                              <Phone className="w-3 h-3" />
                              <span>{assignment.patientPhone}</span>
                            </span>
                          )}
                          <span className="flex items-center space-x-1">
                            <Clock className="w-3 h-3" />
                            <span>Admitted {relativeTime(assignment.assignedAt || assignment.createdAt)}</span>
                          </span>
                          <span>by {assignment.assignedByName}</span>
                        </div>
                        {assignment.patientNotes && (
                          <p className="text-[10px] text-slate-400 mt-1 truncate max-w-xs">
                            <FileText className="w-3 h-3 inline mr-1" />{assignment.patientNotes}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => openDischargeModal(assignment)}
                      className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition flex items-center space-x-1.5 shrink-0"
                    >
                      <DischargeIcon className="w-3.5 h-3.5" />
                      <span>Discharge</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ─── ASSIGN BED MODAL ──────────────────────────────────────────── */}
      {showAssignModal && assignWard && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 relative border border-slate-200">
            <button
              onClick={() => setShowAssignModal(false)}
              className="absolute top-6 right-6 p-1.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <h3 className="text-xl font-extrabold text-slate-900">Assign Bed</h3>
              <p className="text-xs text-slate-500 font-medium">
                Assign an available bed in the <span className="font-bold text-slate-700">{assignWard.wardType}</span> ward
                ({assignWard.available} available
                {assignWard.pricePerBed !== undefined && assignWard.pricePerBed !== null && assignWard.pricePerBed > 0
                  ? ` · ₹${assignWard.pricePerBed.toLocaleString('en-IN')}/day`
                  : ''})
              </p>
            </div>

            {assignError && (
              <div className="flex items-center space-x-2 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{assignError}</span>
              </div>
            )}

            {/* Mode toggle */}
            <div className="flex space-x-2">
              <button
                onClick={() => { setAssignMode('search'); setSelectedPatient(null); }}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition border ${
                  assignMode === 'search'
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                    : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Search Registered Patient
              </button>
              <button
                onClick={() => { setAssignMode('walkin'); setSelectedPatient(null); }}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition border ${
                  assignMode === 'walkin'
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                    : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Walk-in Patient
              </button>
            </div>

            {assignMode === 'search' ? (
              <div className="space-y-3">
                {/* Search input */}
                <div className="relative">
                  <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={patientSearch}
                    onChange={(e) => { setPatientSearch(e.target.value); setSelectedPatient(null); }}
                    placeholder="Search by patient name or phone..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-600 transition"
                  />
                  {isSearching && (
                    <div className="absolute right-3.5 top-2.5">
                      <div className="w-4 h-4 border-2 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin"></div>
                    </div>
                  )}
                </div>

                {/* Search results */}
                {searchResults.length > 0 && !selectedPatient && (
                  <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-50">
                    {searchResults.map((p) => (
                      <button
                        key={p._id}
                        onClick={() => { setSelectedPatient(p); setSearchResults([]); }}
                        className="w-full px-4 py-3 flex items-center space-x-3 hover:bg-indigo-50/50 transition text-left"
                      >
                        <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-[10px] font-bold">
                          {p.name ? p.name.slice(0, 2).toUpperCase() : 'PT'}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900">{p.name || 'Unknown'}</p>
                          <p className="text-[10px] text-slate-400">{p.phone || p.email || 'No contact'}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {patientSearch.length >= 2 && searchResults.length === 0 && !isSearching && !selectedPatient && (
                  <p className="text-xs text-slate-400 text-center py-2">No patients found. Try a different search or use walk-in mode.</p>
                )}

                {/* Selected patient card */}
                {selectedPatient && (
                  <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">
                        {selectedPatient.name?.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-emerald-900">{selectedPatient.name}</p>
                        <p className="text-[10px] text-emerald-700">{selectedPatient.phone || selectedPatient.email}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setSelectedPatient(null)}
                      className="p-1 rounded-lg text-emerald-600 hover:bg-emerald-100 transition"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* Walk-in fields */
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Patient Name *</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={walkInName}
                      onChange={(e) => setWalkInName(e.target.value)}
                      placeholder="Full name"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={walkInPhone}
                      onChange={(e) => setWalkInPhone(e.target.value)}
                      placeholder="+91 XXXXX XXXXX"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Notes */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Notes (optional)</label>
              <textarea
                value={assignNotes}
                onChange={(e) => setAssignNotes(e.target.value)}
                placeholder="Reason for admission, special requirements..."
                rows={2}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-indigo-600 resize-none"
              />
            </div>

            {/* Actions */}
            <div className="pt-2 flex items-center space-x-3">
              <button
                onClick={() => setShowAssignModal(false)}
                className="w-1/2 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleAssign}
                disabled={assignLoading}
                className="w-1/2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition shadow-md shadow-indigo-600/20 disabled:opacity-50"
              >
                {assignLoading ? 'Assigning...' : 'Confirm Assignment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── DISCHARGE MODAL ───────────────────────────────────────────── */}
      {showDischargeModal && dischargeAssignment && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 relative border border-slate-200">
            <button
              onClick={() => setShowDischargeModal(false)}
              className="absolute top-6 right-6 p-1.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <h3 className="text-xl font-extrabold text-slate-900">Discharge Patient</h3>
              <p className="text-xs text-slate-500 font-medium">
                Release bed assignment and mark patient as discharged.
              </p>
            </div>

            {/* Patient info card */}
            <div className="flex items-center space-x-3 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200">
              <div className="w-10 h-10 rounded-full bg-amber-600 text-white flex items-center justify-center text-xs font-bold">
                {dischargeAssignment.patientName?.slice(0, 2).toUpperCase() || 'PT'}
              </div>
              <div>
                <p className="text-sm font-bold text-amber-900">{dischargeAssignment.patientName}</p>
                <p className="text-[10px] text-amber-700">
                  {dischargeAssignment.wardType} ward · Admitted {relativeTime(dischargeAssignment.assignedAt || dischargeAssignment.createdAt)}
                </p>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Discharge Notes (optional)</label>
              <textarea
                value={releaseNotes}
                onChange={(e) => setReleaseNotes(e.target.value)}
                placeholder="Discharge summary, follow-up instructions..."
                rows={3}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-indigo-600 resize-none"
              />
            </div>

            <div className="pt-2 flex items-center space-x-3">
              <button
                onClick={() => setShowDischargeModal(false)}
                className="w-1/2 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDischarge}
                disabled={dischargeLoading}
                className="w-1/2 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition shadow-md shadow-rose-600/20 disabled:opacity-50"
              >
                {dischargeLoading ? 'Discharging...' : 'Confirm Discharge'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
