import React, { useState, useEffect, useCallback } from 'react';
import { fetchApi } from '../lib/api';
import { getHospitalInfo } from '../lib/auth';
import { useSocket } from '../context/SocketContext';
import {
  Truck, AlertTriangle, Phone, CheckCircle2,
  Clock, RefreshCw, Radio, ShieldAlert,
  Zap, X, MapPin, User, Navigation, Check,
  Volume2, VolumeX, UserCheck, Tag, DollarSign, Activity, Wifi
} from 'lucide-react';

// ─── LIVE SOS CARD WITH REAL-TIME COUNTDOWN ──────────────────────────────────
function IncomingSOSCard({ item, onAccept, onDecline, submittingId, availableFleetCount }) {
  const [secondsLeft, setSecondsLeft] = useState(() => {
    if (!item.expiresAt) return 60;
    const diff = Math.max(0, Math.floor((new Date(item.expiresAt).getTime() - Date.now()) / 1000));
    return diff || 60;
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const progressPct = Math.max(0, Math.min(100, (secondsLeft / 60) * 100));

  return (
    <div className="bg-gradient-to-br from-rose-950/95 via-slate-900 to-[#0e1726] text-white rounded-3xl p-6 border-2 border-rose-500/80 shadow-2xl shadow-rose-950/50 relative overflow-hidden animate-in fade-in zoom-in-95 space-y-5">
      {/* Background Pulse Glow */}
      <div className="absolute top-0 right-0 w-72 h-72 bg-rose-500/15 rounded-full blur-3xl pointer-events-none -mr-16 -mt-16"></div>

      {/* Header Bar: Emergency Badge + Live Countdown */}
      <div className="flex items-center justify-between relative z-10">
        <div className="flex items-center space-x-2.5">
          <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping"></span>
          <span className="px-3 py-1 rounded-full bg-rose-600/30 border border-rose-500 text-rose-300 font-mono font-black text-xs uppercase tracking-widest">
            🚨 EMERGENCY SOS CALL
          </span>
        </div>

        <div className="flex items-center space-x-2 bg-slate-800/90 px-3.5 py-1.5 rounded-full border border-slate-700 font-mono font-black text-xs text-amber-400">
          <Clock className="w-3.5 h-3.5" />
          <span>{secondsLeft}s remaining</span>
        </div>
      </div>

      {/* Urgency Progress Bar */}
      <div className="w-full bg-slate-800/80 h-1.5 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-1000 ${
            secondsLeft < 15 ? 'bg-rose-500 animate-pulse' : 'bg-gradient-to-r from-amber-400 to-rose-500'
          }`}
          style={{ width: `${progressPct}%` }}
        ></div>
      </div>

      {/* Patient & Location Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10">
        {/* Caller Info */}
        <div className="bg-slate-800/60 backdrop-blur-sm p-4 rounded-2xl border border-slate-700/80 space-y-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Patient / Caller Details
          </span>
          <div className="flex items-center space-x-2">
            <User className="w-4 h-4 text-indigo-400" />
            <h4 className="text-base font-black text-white">
              {item.patient?.name || 'Emergency Patient'}
            </h4>
          </div>
          {item.patient?.phone && (
            <p className="text-xs text-slate-300 font-mono flex items-center space-x-1.5">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              <span>{item.patient.phone}</span>
            </p>
          )}
          <div className="inline-block mt-1">
            <span className="px-2.5 py-0.5 rounded-lg bg-rose-900/60 border border-rose-700/60 text-rose-300 text-[10px] font-extrabold uppercase tracking-wider">
              {item.emergencyType || 'Medical Emergency'}
            </span>
          </div>
        </div>

        {/* Pickup & Distance Info */}
        <div className="bg-slate-800/60 backdrop-blur-sm p-4 rounded-2xl border border-slate-700/80 space-y-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Pickup Destination
          </span>
          <div className="flex items-start space-x-2">
            <MapPin className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <p className="text-xs font-semibold text-slate-200 line-clamp-2">
              {item.pickup?.address || 'GPS Coordinates provided on dispatch'}
            </p>
          </div>
          <div className="flex items-center space-x-2 pt-1">
            <Navigation className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-xs font-black font-mono text-emerald-400">
              {item.distanceKm ? `${item.distanceKm} km away from hospital` : 'Nearby facility radius'}
            </span>
          </div>
        </div>
      </div>

      {/* Action Buttons (Ola / Uber Driver Accept style) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 relative z-10">
        <button
          onClick={() => onDecline(item._id)}
          disabled={submittingId === item._id}
          className="py-3.5 px-4 rounded-2xl border border-slate-700 hover:bg-slate-800 text-slate-300 font-bold text-xs uppercase tracking-wider transition flex items-center justify-center space-x-2"
        >
          <X className="w-4 h-4" />
          <span>Decline</span>
        </button>

        <button
          onClick={() => onAccept(item)}
          disabled={submittingId === item._id || secondsLeft === 0 || availableFleetCount === 0}
          className="sm:col-span-2 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 hover:opacity-95 text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-emerald-600/40 transition flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
        >
          <Zap className="w-5 h-5 fill-white" />
          <span>
            {availableFleetCount > 0
              ? '⚡ ACCEPT & DISPATCH AMBULANCE'
              : 'NO AMBULANCES AVAILABLE'}
          </span>
        </button>
      </div>
    </div>
  );
}

// ─── MAIN AMBULANCE DISPATCH PANEL (FRONT DESK) ──────────────────────────────
export default function AmbulanceDispatchPanel() {
  const hospital = getHospitalInfo();
  const {
    incomingRequests,
    removeIncomingRequest,
    isConnected,
    connectionStatus,
    soundEnabled,
    toggleSound,
    toastNotification,
  } = useSocket();

  const [fleet, setFleet] = useState([]);
  const [sosRequests, setSosRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [submittingId, setSubmittingId] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);

  // Accept Dispatch Modal State
  const [acceptTarget, setAcceptTarget] = useState(null);
  const [selectedAmbulanceId, setSelectedAmbulanceId] = useState('');

  // Load Real Fleet & Dispatched Cases Data
  const loadFleetAndDispatches = useCallback(async (isManual = false) => {
    if (isManual) setIsRefreshing(true);
    else setLoading(true);

    try {
      const [ambRes, sosRes] = await Promise.all([
        fetchApi('/hospitals/ambulances'),
        fetchApi('/hospitals/ambulance/sos-requests'),
      ]);

      if (ambRes.success && ambRes.data) {
        setFleet(ambRes.data.ambulances || []);
      }

      if (sosRes.success && sosRes.data) {
        setSosRequests(sosRes.data.sosRequests || []);
      }
    } catch (e) {
      console.warn('Load fleet error:', e.message);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadFleetAndDispatches();
  }, [loadFleetAndDispatches]);

  // Open Accept Modal with available-only vehicles
  const handleOpenAcceptModal = (request) => {
    setAcceptTarget(request);
    const availableUnits = fleet.filter((f) => f.isAvailable);
    if (availableUnits.length > 0) {
      setSelectedAmbulanceId(availableUnits[0]._id);
    } else {
      setSelectedAmbulanceId('');
    }
  };

  // Confirm Accept & Dispatch
  const handleConfirmAccept = async () => {
    if (!acceptTarget || !selectedAmbulanceId) return;
    const reqId = acceptTarget._id;
    setSubmittingId(reqId);

    const chosenUnit = fleet.find((f) => f._id === selectedAmbulanceId);

    // Optimistic UI update: flip ambulance status to busy and remove from incoming
    setFleet((prev) =>
      prev.map((a) => (a._id === selectedAmbulanceId ? { ...a, isAvailable: false } : a))
    );
    removeIncomingRequest(reqId);

    try {
      const res = await fetchApi(`/hospitals/ambulance/sos-requests/${reqId}/accept`, {
        method: 'PATCH',
        body: JSON.stringify({ ambulanceId: selectedAmbulanceId }),
      });

      if (!res.success) {
        throw new Error(res.message || 'Failed to accept SOS request');
      }

      setAcceptTarget(null);
      await loadFleetAndDispatches(true);
    } catch (err) {
      alert(err.message || 'Failed to accept SOS request');
      await loadFleetAndDispatches(true);
    } finally {
      setSubmittingId(null);
    }
  };

  // Decline Request
  const handleDecline = async (requestId) => {
    setSubmittingId(requestId);
    removeIncomingRequest(requestId);

    try {
      await fetchApi(`/hospitals/ambulance/sos-requests/${requestId}/decline`, {
        method: 'PATCH',
      });
    } catch (err) {
      console.warn('Decline error:', err.message);
    } finally {
      setSubmittingId(null);
    }
  };

  // Update Ongoing SOS Dispatch Status
  const handleUpdateSOSStatus = async (requestId, nextStatus) => {
    setActionLoading(requestId);
    try {
      const res = await fetchApi(`/hospitals/ambulance/sos-requests/${requestId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!res.success) {
        throw new Error(res.message || 'Failed to update SOS dispatch');
      }

      setSosRequests((prev) =>
        prev.map((r) => (r._id === requestId ? { ...r, status: nextStatus } : r))
      );
      await loadFleetAndDispatches(true);
    } catch (err) {
      alert(err.message || 'Failed to update status');
    } finally {
      setActionLoading(null);
    }
  };

  const availableUnits = fleet.filter((f) => f.isAvailable);
  const availableCount = availableUnits.length;
  const busyCount = fleet.filter((f) => !f.isAvailable).length;
  const activeDispatchesCount = sosRequests.filter((s) =>
    ['accepted', 'dispatched', 'en-route', 'arrived'].includes(s.status)
  ).length;

  return (
    <div className="space-y-8">
      {/* Toast Notification from Context */}
      {toastNotification && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-slate-700 flex items-center space-x-3 text-xs font-bold animate-in slide-in-from-bottom-4">
          <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
          <span>{toastNotification.message}</span>
        </div>
      )}

      {/* ─── 4 TOP METRIC CARDS ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Owned Vehicles</p>
            <p className="text-2xl font-black text-slate-900 mt-1">
              {fleet.length.toString().padStart(2, '0')}
            </p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Truck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Available Ready</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">
              {availableCount.toString().padStart(2, '0')}
            </p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Busy / Dispatched</p>
            <p className="text-2xl font-black text-amber-600 mt-1">
              {busyCount.toString().padStart(2, '0')}
            </p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Activity className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active SOS Calls</p>
            <p className="text-2xl font-black text-rose-600 mt-1">
              {(incomingRequests.length + activeDispatchesCount).toString().padStart(2, '0')}
            </p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* ─── 1. REAL HOSPITAL AMBULANCE FLEET SECTION ─────────────────── */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Truck className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-extrabold text-slate-900">Hospital Ambulance Fleet</h2>
          </div>

          <button
            onClick={() => loadFleetAndDispatches(true)}
            disabled={isRefreshing}
            className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition flex items-center space-x-1.5 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh Fleet</span>
          </button>
        </div>

        {fleet.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 shadow-xs space-y-2">
            <Truck className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-xs font-bold text-slate-700">No Ambulances Registered</p>
            <p className="text-[11px] text-slate-400">
              Your hospital administrator can register fleet vehicles from the Hospital Admin Portal.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {fleet.map((unit) => {
              const isReady = unit.isAvailable;

              return (
                <div
                  key={unit._id}
                  className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-xs flex flex-col justify-between space-y-4 hover:border-slate-300 transition"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="font-mono text-xs font-black px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-900 border border-slate-200">
                          {unit.vehicleNumber}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 mt-2">{unit.name}</h4>
                      </div>

                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                          isReady
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        ● {isReady ? 'Available' : 'On-Duty / Dispatched'}
                      </span>
                    </div>

                    <p className="text-xs text-indigo-600 font-bold">{unit.type}</p>

                    {/* Driver info */}
                    <div className="space-y-1 text-xs text-slate-600 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase text-slate-400">Driver</span>
                        <span className="font-bold text-slate-800">{unit.driverName || '—'}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase text-slate-400">Phone</span>
                        <span className="font-mono text-slate-700">{unit.driverPhone || '—'}</span>
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                        <span className="text-[10px] font-bold uppercase text-slate-400">Fare</span>
                        <span className="font-bold text-indigo-600">
                          ₹{unit.baseFare ?? 500} base · ₹{unit.perKmRate ?? 20}/km
                        </span>
                      </div>
                    </div>

                    {/* Equipment tags */}
                    {unit.equipment && unit.equipment.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {unit.equipment.map((eq, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold"
                          >
                            {eq}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ─── 2. INCOMING EMERGENCY SOS ROUTING STREAM (LIVE PUSH) ───────── */}
      <section className="space-y-4 pt-4 border-t border-slate-200/80">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <span className="w-3 h-3 rounded-full bg-rose-600 animate-ping"></span>
            <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight">
              Live Emergency SOS Routing Stream
            </h2>
            {incomingRequests.length > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 font-mono font-black text-xs">
                {incomingRequests.length} ACTIVE
              </span>
            )}
          </div>

          <div className="flex items-center space-x-3">
            <span className="text-[11px] font-bold text-slate-400 hidden sm:inline">
              {isConnected ? '⚡ Real-Time Push Active' : 'Connecting to live socket…'}
            </span>
            <button
              onClick={toggleSound}
              className={`p-2 rounded-xl border transition ${
                soundEnabled
                  ? 'bg-indigo-50 border-indigo-100 text-indigo-600'
                  : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
              title={soundEnabled ? 'Alert Chimes Enabled' : 'Alert Chimes Muted'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {incomingRequests.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 shadow-xs space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">Terminal Ready & Listening</h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              No emergency ambulance calls currently pending in your radius. Live patient SOS calls will ring and appear here instantly via Socket.io.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {incomingRequests.map((item) => (
              <IncomingSOSCard
                key={item._id}
                item={item}
                onAccept={handleOpenAcceptModal}
                onDecline={handleDecline}
                submittingId={submittingId}
                availableFleetCount={availableCount}
              />
            ))}
          </div>
        )}
      </section>

      {/* ─── 3. ONGOING DISPATCHED AMBULANCES ─────────────────────────── */}
      <section className="space-y-4 pt-4 border-t border-slate-200/80">
        <h2 className="text-base font-extrabold text-slate-900 flex items-center space-x-2">
          <ShieldAlert className="w-4 h-4 text-indigo-600" />
          <span>Active Dispatches & En-Route Cases</span>
        </h2>

        {sosRequests.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 shadow-xs text-xs text-slate-500">
            No active ambulance dispatches currently assigned to this hospital.
          </div>
        ) : (
          <div className="space-y-3">
            {sosRequests.map((sos) => {
              const isAccepted = sos.status === 'accepted';
              const isEnRoute = sos.status === 'en-route' || sos.status === 'dispatched';
              const isArrived = sos.status === 'arrived';
              const isCompleted = sos.status === 'completed';
              const isCancelled = sos.status === 'cancelled';

              return (
                <div
                  key={sos._id}
                  className={`bg-white rounded-3xl p-5 border shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 transition ${
                    isAccepted
                      ? 'border-amber-300 bg-amber-50/20'
                      : isEnRoute
                      ? 'border-indigo-300 bg-indigo-50/20'
                      : isArrived
                      ? 'border-emerald-300 bg-emerald-50/20'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-black font-mono text-slate-900">
                        CASE #{sos._id.slice(-4).toUpperCase()}
                      </span>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                          isAccepted
                            ? 'bg-amber-100 text-amber-800'
                            : isEnRoute
                            ? 'bg-indigo-100 text-indigo-800'
                            : isArrived
                            ? 'bg-emerald-100 text-emerald-800'
                            : isCompleted
                            ? 'bg-slate-100 text-slate-700'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        ● {sos.status}
                      </span>
                    </div>

                    <p className="text-sm font-bold text-slate-900">
                      Patient: {sos.patient?.name || 'Emergency Patient'} · {sos.patient?.phone || 'No phone'}
                    </p>

                    <p className="text-xs text-slate-500">
                      Pickup: {sos.pickup?.address || 'Live Coordinates'}
                    </p>

                    {sos.vehicleNumber && (
                      <p className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-xl w-fit">
                        Dispatched Unit: {sos.vehicleNumber} ({sos.driverName || 'Driver'} • {sos.driverPhone || '—'})
                      </p>
                    )}
                  </div>

                  {/* Status progression buttons */}
                  <div className="flex items-center space-x-2">
                    {isAccepted && (
                      <button
                        onClick={() => handleUpdateSOSStatus(sos._id, 'en-route')}
                        disabled={actionLoading === sos._id}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider transition shadow-xs"
                      >
                        Mark En-Route
                      </button>
                    )}

                    {isEnRoute && (
                      <button
                        onClick={() => handleUpdateSOSStatus(sos._id, 'arrived')}
                        disabled={actionLoading === sos._id}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider transition shadow-xs"
                      >
                        Mark Arrived at Patient
                      </button>
                    )}

                    {isArrived && (
                      <button
                        onClick={() => handleUpdateSOSStatus(sos._id, 'completed')}
                        disabled={actionLoading === sos._id}
                        className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider transition shadow-xs"
                      >
                        Complete Case
                      </button>
                    )}

                    {!isCompleted && !isCancelled && (
                      <button
                        onClick={() => handleUpdateSOSStatus(sos._id, 'cancelled')}
                        disabled={actionLoading === sos._id}
                        className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-rose-50 text-rose-600 font-bold text-xs transition"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ─── ACCEPT & DISPATCH MODAL (AVAILABLE-ONLY FLEET) ──────────── */}
      {acceptTarget && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-5 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <Zap className="w-5 h-5 fill-emerald-600" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Dispatch Available Ambulance</h3>
                  <p className="text-xs text-slate-400">Select available unit from hospital fleet</p>
                </div>
              </div>

              <button
                onClick={() => setAcceptTarget(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Case Preview Box */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">Patient: {acceptTarget.patient?.name}</span>
                <span className="font-mono text-rose-600 font-bold">{acceptTarget.emergencyType}</span>
              </div>
              <p className="text-slate-500 flex items-start space-x-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>{acceptTarget.pickup?.address || 'Live GPS Coordinates'}</span>
              </p>
            </div>

            {/* Select Ambulance Dropdown (Available Fleet Only) */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                Select Available Ambulance Unit ({availableUnits.length} Ready)
              </label>

              {availableUnits.length === 0 ? (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                  ⚠️ No ambulances are currently available in your fleet.
                </div>
              ) : (
                <select
                  value={selectedAmbulanceId}
                  onChange={(e) => setSelectedAmbulanceId(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-xs font-bold focus:outline-none focus:border-indigo-600 focus:bg-white"
                >
                  {availableUnits.map((unit) => (
                    <option key={unit._id} value={unit._id}>
                      {unit.vehicleNumber} — {unit.name} ({unit.type}) · Driver: {unit.driverName}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Confirm Actions */}
            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setAcceptTarget(null)}
                className="w-full py-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={submittingId === acceptTarget._id || !selectedAmbulanceId || availableUnits.length === 0}
                onClick={handleConfirmAccept}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-emerald-600/30 transition flex items-center justify-center space-x-1.5 disabled:opacity-50 cursor-pointer"
              >
                {submittingId === acceptTarget._id ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Zap className="w-4 h-4 fill-white" />
                    <span>Confirm Dispatch</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
