import React, { useState, useEffect } from 'react';
import { fetchApi } from '../lib/api';
import {
  Calendar, Search, Filter, CheckCircle2, Clock,
  AlertCircle, X, ChevronRight, Phone, RefreshCw,
  RotateCcw, User, Stethoscope, Check
} from 'lucide-react';

export default function AppointmentsPanel() {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  // Modals
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  const loadData = async () => {
    setLoading(true);
    const [appRes, docRes] = await Promise.all([
      fetchApi('/hospitals/appointments?limit=100'),
      fetchApi('/hospitals/doctors'),
    ]);

    if (appRes.success && appRes.data?.appointments) {
      setAppointments(appRes.data.appointments);
    }
    if (docRes.success && docRes.data?.doctors) {
      setDoctors(docRes.data.doctors);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  // Update Status Action
  const handleStatusUpdate = async (appointmentId, action, extraBody = {}) => {
    setSubmittingAction(true);
    try {
      const res = await fetchApi(`/hospitals/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ action, ...extraBody }),
      });

      if (!res.success) {
        throw new Error(res.message || 'Status update failed');
      }

      setAppointments((prev) =>
        prev.map((app) =>
          app._id === appointmentId ? { ...app, ...res.data.appointment } : app
        )
      );

      setRescheduleTarget(null);
      setCancelTarget(null);
    } catch (err) {
      alert(err.message || 'Failed to update appointment');
    } finally {
      setSubmittingAction(false);
    }
  };

  // Filter Appointments
  const filteredAppointments = appointments.filter((app) => {
    const matchesSearch =
      (app.patient?.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (app.patient?.phone || '').includes(search) ||
      (app.doctorName || '').toLowerCase().includes(search.toLowerCase());

    const matchesDoctor =
      !selectedDoctor ||
      app.doctorId === selectedDoctor ||
      app.doctorId?._id === selectedDoctor;

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'upcoming' && ['booked', 'confirmed'].includes(app.status)) ||
      app.status === statusFilter;

    const matchesDate = !dateFilter || app.dateKey === dateFilter;

    return matchesSearch && matchesDoctor && matchesStatus && matchesDate;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'arrived':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
            ● In Waiting Area
          </span>
        );
      case 'in-consultation':
      case 'in_consultation':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200">
            ● In Consultation
          </span>
        );
      case 'confirmed':
      case 'booked':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
            ● Confirmed
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
            ✓ Completed
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
            ✕ Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-600">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* ─── CONTROLS & FILTER BAR ────────────────────────────────────── */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          {/* Search Box */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient name, phone, or consulting doctor..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-600 focus:bg-white transition"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            {/* Doctor Filter */}
            <select
              value={selectedDoctor}
              onChange={(e) => setSelectedDoctor(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-600 transition"
            >
              <option value="">All Affiliated Doctors</option>
              {doctors.map((doc) => (
                <option key={doc._id} value={doc._id}>
                  Dr. {doc.name} ({doc.specialization})
                </option>
              ))}
            </select>

            {/* Date Filter */}
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-600 transition"
            />

            <button
              onClick={loadData}
              className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 transition"
              title="Refresh Stream"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center space-x-2 overflow-x-auto pt-2 border-t border-slate-100">
          {[
            { id: 'all', label: 'All Queue' },
            { id: 'arrived', label: 'Waiting Area (Arrived)' },
            { id: 'in-consultation', label: 'In Consultation' },
            { id: 'upcoming', label: 'Upcoming Today' },
            { id: 'completed', label: 'Completed' },
            { id: 'cancelled', label: 'Cancelled' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                statusFilter === tab.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ─── APPOINTMENT CARDS / TABLE ────────────────────────────────── */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <div className="w-8 h-8 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin"></div>
          <p className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Loading appointment queue...</p>
        </div>
      ) : filteredAppointments.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-xs space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Calendar className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">No appointments found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              {search || statusFilter !== 'all' || dateFilter
                ? 'Try clearing active filters or searching for another patient name.'
                : 'No online patient bookings currently in queue for this hospital.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAppointments.map((app) => {
            const isArrived = app.status === 'arrived';
            const isCompleted = app.status === 'completed';
            const isCancelled = app.status === 'cancelled';
            const isConfirmed = app.status === 'confirmed' || app.status === 'booked';
            const isInConsult = app.status === 'in-consultation' || app.status === 'in_consultation';

            return (
              <div
                key={app._id}
                className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-4 relative"
              >
                {/* Header: Date/Time + Status */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center space-x-2 text-xs font-bold text-slate-700">
                    <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-800 font-mono">
                      {app.dateKey || 'Today'}
                    </span>
                    <span className="font-mono text-indigo-600">{app.startTime || '—'}</span>
                    {app.source === 'walk-in' && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[9px] font-extrabold uppercase tracking-wider">
                        Walk-In
                      </span>
                    )}
                  </div>
                  {getStatusBadge(app.status)}
                </div>

                {/* Patient Info */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between">
                    <h4 className="text-base font-extrabold text-slate-900 leading-tight">
                      {app.patient?.name || 'Walk-In Patient'}
                    </h4>
                    {app.patient?.gender && (
                      <span className="text-[10px] font-bold text-slate-400 uppercase">
                        {app.patient.gender} · {app.patient.age ? `${app.patient.age}y` : ''}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 text-xs text-slate-500">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{app.patient?.phone || 'No phone'}</span>
                  </div>

                  {app.chiefComplaint && (
                    <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100 line-clamp-2">
                      <span className="font-bold text-slate-500">Reason: </span>
                      {app.chiefComplaint}
                    </p>
                  )}
                </div>

                {/* Doctor Assigned */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs">
                      Dr
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 leading-none">
                        Dr. {app.doctorName || app.doctorId?.name || 'Assigned Doctor'}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {app.doctorSpecialization || app.doctorId?.specialization || 'Specialist'}
                      </p>
                    </div>
                  </div>

                  <span className="font-bold text-slate-700">₹{app.fee || 0}</span>
                </div>

                {/* Front Desk Action Buttons */}
                {!isCompleted && !isCancelled && (
                  <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
                    {isConfirmed && (
                      <button
                        onClick={() => handleStatusUpdate(app._id, 'arrived')}
                        disabled={submittingAction}
                        className="py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs transition flex items-center justify-center space-x-1 shadow-xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Mark Arrived</span>
                      </button>
                    )}

                    {isArrived && (
                      <button
                        onClick={() => handleStatusUpdate(app._id, 'in-consultation')}
                        disabled={submittingAction}
                        className="py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition flex items-center justify-center space-x-1 shadow-xs"
                      >
                        <span>Send Inside</span>
                      </button>
                    )}

                    {isInConsult && (
                      <button
                        onClick={() => handleStatusUpdate(app._id, 'completed')}
                        disabled={submittingAction}
                        className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition flex items-center justify-center space-x-1 shadow-xs col-span-2"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Completed</span>
                      </button>
                    )}

                    {!isInConsult && (
                      <button
                        onClick={() => {
                          setRescheduleTarget(app);
                          setRescheduleDate(app.dateKey || '');
                          setRescheduleTime(app.startTime || '');
                        }}
                        className="py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition flex items-center justify-center space-x-1"
                      >
                        <RotateCcw className="w-3 h-3 text-slate-400" />
                        <span>Reschedule</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ─── RESCHEDULE MODAL ─────────────────────────────────────────── */}
      {rescheduleTarget && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5 border border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">Reschedule Appointment</h3>
              <button
                onClick={() => setRescheduleTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Patient: <span className="font-bold text-slate-800">{rescheduleTarget.patient?.name}</span> with{' '}
              <span className="font-bold text-slate-800">Dr. {rescheduleTarget.doctorName}</span>
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">New Date</label>
                <input
                  type="date"
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-600 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">New Time Slot</label>
                <input
                  type="time"
                  value={rescheduleTime}
                  onChange={(e) => setRescheduleTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-600 focus:bg-white"
                  required
                />
              </div>
            </div>

            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="w-full py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submittingAction || !rescheduleDate || !rescheduleTime}
                onClick={() =>
                  handleStatusUpdate(rescheduleTarget._id, 'reschedule', {
                    newDateKey: rescheduleDate,
                    newStartTime: rescheduleTime,
                  })
                }
                className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold uppercase tracking-wider hover:bg-indigo-700 disabled:opacity-50"
              >
                {submittingAction ? 'Updating...' : 'Save & Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
