import React, { useState, useEffect } from 'react';
import { fetchApi } from '../lib/api';
import {
  Stethoscope, Search, Phone, Mail, Clock,
  CheckCircle2, RefreshCw, Sparkles, MessageSquare
} from 'lucide-react';

export default function DoctorAvailabilityPanel() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('All');

  const loadDoctors = async () => {
    setLoading(true);
    const res = await fetchApi('/hospitals/doctors');
    if (res.success && res.data?.doctors) {
      setDoctors(res.data.doctors);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadDoctors();
  }, []);

  const specializations = ['All', ...new Set(doctors.map((d) => d.specialization).filter(Boolean))];

  const filteredDoctors = doctors.filter((doc) => {
    const matchesSearch =
      doc.name.toLowerCase().includes(search.toLowerCase()) ||
      (doc.specialization || '').toLowerCase().includes(search.toLowerCase()) ||
      (doc.phone && doc.phone.includes(search));

    const matchesSpecialty = specialtyFilter === 'All' || doc.specialization === specialtyFilter;

    return matchesSearch && matchesSpecialty;
  });

  return (
    <div className="space-y-6">
      {/* ─── FILTER & SEARCH ─────────────────────────────────────────── */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search doctor by name, specialty, or phone..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-600 focus:bg-white transition"
            />
          </div>

          <button
            onClick={loadDoctors}
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 transition"
            title="Refresh Doctor List"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Specialization Filter Pills */}
        <div className="flex items-center space-x-2 overflow-x-auto pt-2 border-t border-slate-100">
          {specializations.map((spec) => (
            <button
              key={spec}
              onClick={() => setSpecialtyFilter(spec)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                specialtyFilter === spec
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {spec}
            </button>
          ))}
        </div>
      </div>

      {/* ─── DOCTORS GRID ─────────────────────────────────────────────── */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <div className="w-8 h-8 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin"></div>
          <p className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Loading affiliated doctors...</p>
        </div>
      ) : filteredDoctors.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-xs space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Stethoscope className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">No doctors found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            No affiliated doctors match your search or filter criteria.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDoctors.map((doc) => {
            const isActive = doc.affiliationStatus === 'active' || doc.isActive;
            const isPending = doc.affiliationStatus === 'pending' || doc.isPendingInvite;

            return (
              <div
                key={doc._id || doc.phone}
                className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white font-black text-sm flex items-center justify-center shadow-xs uppercase">
                        {doc.name.slice(0, 2)}
                      </div>
                      <div>
                        <h4 className="text-base font-extrabold text-slate-900 leading-tight">
                          Dr. {doc.name}
                        </h4>
                        <p className="text-xs font-bold text-indigo-600 mt-0.5">
                          {doc.specialization || 'General Physician'}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : isPending
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      <span>●</span>
                      <span>{isActive ? 'Available' : isPending ? 'Invite Pending' : 'Offline'}</span>
                    </span>
                  </div>

                  {/* Doctor Info Details */}
                  <div className="mt-4 space-y-2 text-xs text-slate-600 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 font-bold uppercase text-[10px]">Experience</span>
                      <span className="font-bold text-slate-800">{doc.experience || 0} Years</span>
                    </div>

                    {doc.medicalRegistrationNumber && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 font-bold uppercase text-[10px]">Reg Number</span>
                        <span className="font-mono font-bold text-slate-800">{doc.medicalRegistrationNumber}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 font-bold uppercase text-[10px]">Mobile</span>
                      <span className="font-bold text-slate-800">{doc.phone || '—'}</span>
                    </div>
                  </div>
                </div>

                {/* Footer Quick Connect */}
                {doc.phone && (
                  <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                    <a
                      href={`tel:${doc.phone}`}
                      className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition flex items-center justify-center space-x-1.5"
                    >
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>Call Doctor</span>
                    </a>

                    <a
                      href={`https://wa.me/${doc.phone.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs transition flex items-center justify-center space-x-1.5"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
