import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { getStoredTokens, fetchApi } from '../lib/api';
import { getHospitalInfo, isAuthenticated } from '../lib/auth';
import { SOCKET_URL } from '../lib/socket';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('disconnected'); // 'connected' | 'connecting' | 'disconnected'
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(() => {
    try {
      const stored = localStorage.getItem('km_sound_enabled');
      return stored !== null ? JSON.parse(stored) : true;
    } catch {
      return true;
    }
  });
  const [toastNotification, setToastNotification] = useState(null);

  const socketRef = useRef(null);
  const audioContextRef = useRef(null);

  // Play audio alert chime
  const playAlertChime = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContextClass();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const now = ctx.currentTime;
      // Multi-tone urgent emergency sweep (880Hz -> 1320Hz -> 880Hz)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1320, now + 0.15);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.35);

      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.45);
    } catch {
      // Safe audio policy fallback
    }
  }, [soundEnabled]);

  const showToast = useCallback((message, type = 'emergency') => {
    setToastNotification({ message, type, id: Date.now() });
    setTimeout(() => {
      setToastNotification((prev) => (prev?.message === message ? null : prev));
    }, 5000);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('km_sound_enabled', JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  // Initial fetch of pending requests
  const fetchInitialRequests = useCallback(async () => {
    if (!isAuthenticated()) return;
    try {
      const res = await fetchApi('/hospitals/ambulance/sos-requests');
      if (res.success && res.data?.incomingRequests) {
        setIncomingRequests(res.data.incomingRequests);
      }
    } catch (e) {
      console.warn('Initial SOS fetch warning:', e.message);
    }
  }, []);

  // Initialize and maintain single socket connection
  useEffect(() => {
    if (!isAuthenticated()) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocket(null);
        setConnectionStatus('disconnected');
      }
      return;
    }

    const { accessToken } = getStoredTokens();
    const hospital = getHospitalInfo();

    setConnectionStatus('connecting');

    const s = io(SOCKET_URL, {
      auth: { token: accessToken },
      query: { token: accessToken },
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    socketRef.current = s;
    setSocket(s);

    s.on('connect', () => {
      console.log('⚡ [FrontDesk Socket] Connected:', s.id);
      setConnectionStatus('connected');

      // Join hospital room explicitly (also auto-joined server-side)
      if (hospital?._id) {
        s.emit('hospital:join', { hospitalId: hospital._id });
      }
    });

    s.on('hospital:joined', (info) => {
      console.log('🏥 [FrontDesk Socket] Successfully joined hospital room:', info);
    });

    s.on('disconnect', (reason) => {
      console.log('⚡ [FrontDesk Socket] Disconnected:', reason);
      setConnectionStatus('disconnected');
    });

    s.on('connect_error', (err) => {
      console.warn('⚡ [FrontDesk Socket] Connection error:', err.message);
      setConnectionStatus('connecting');
    });

    s.on('reconnect_attempt', () => {
      setConnectionStatus('connecting');
    });

    s.on('reconnect', () => {
      setConnectionStatus('connected');
      if (hospital?._id) {
        s.emit('hospital:join', { hospitalId: hospital._id });
      }
      fetchInitialRequests();
    });

    // ─── REAL-TIME SOS EVENT HANDLERS (PUSH) ─────────────────────────
    const handleNewRequest = (data) => {
      console.log('🚨 [Live Socket Push] Incoming SOS Request:', data);
      playAlertChime();

      const patientName = data.request?.patient?.name || 'Emergency Patient';
      showToast(`🚨 NEW SOS CALL: ${patientName} (${data.distanceKm ? data.distanceKm + ' km away' : 'Nearby'})!`);

      setIncomingRequests((prev) => {
        const reqId = data.requestId || data.request?._id;
        if (prev.some((r) => r._id === reqId)) return prev;
        const formatted = {
          ...(data.request || {}),
          _id: reqId,
          distanceKm: data.distanceKm,
          distanceMeters: data.distanceMeters,
          expiresAt: data.expiresAt || data.request?.expiresAt,
          hospitalName: data.hospitalName,
        };
        return [formatted, ...prev];
      });
    };

    const handleRequestExpired = (data) => {
      console.log('⏱️ [Live Socket Push] SOS Request Expired:', data);
      const reqId = data.requestId;
      setIncomingRequests((prev) => prev.filter((r) => r._id !== reqId));
    };

    const handleRequestTaken = (data) => {
      console.log('🚑 [Live Socket Push] SOS Accepted Elsewhere:', data);
      const reqId = data.requestId;
      const hospName = data.acceptedHospitalName || 'another facility';
      showToast(`SOS #${reqId?.slice(-4)?.toUpperCase()} was accepted by ${hospName}.`, 'info');
      setIncomingRequests((prev) => prev.filter((r) => r._id !== reqId));
    };

    const handleDeclined = (data) => {
      const reqId = data.requestId;
      setIncomingRequests((prev) => prev.filter((r) => r._id !== reqId));
    };

    // Register dual event aliases
    s.on('sos:new-request', handleNewRequest);
    s.on('sos:incoming', handleNewRequest);

    s.on('sos:request-expired', handleRequestExpired);
    s.on('sos:expired', handleRequestExpired);

    s.on('sos:request-taken', handleRequestTaken);
    s.on('sos:accepted_elsewhere', handleRequestTaken);

    s.on('sos:declined', handleDeclined);

    fetchInitialRequests();

    return () => {
      s.off('sos:new-request', handleNewRequest);
      s.off('sos:incoming', handleNewRequest);
      s.off('sos:request-expired', handleRequestExpired);
      s.off('sos:expired', handleRequestExpired);
      s.off('sos:request-taken', handleRequestTaken);
      s.off('sos:accepted_elsewhere', handleRequestTaken);
      s.off('sos:declined', handleDeclined);

      s.disconnect();
      socketRef.current = null;
    };
  }, [playAlertChime, showToast, fetchInitialRequests]);

  const removeIncomingRequest = useCallback((requestId) => {
    setIncomingRequests((prev) => prev.filter((r) => r._id !== requestId));
  }, []);

  const value = {
    socket,
    connectionStatus,
    isConnected: connectionStatus === 'connected',
    incomingRequests,
    incomingCount: incomingRequests.length,
    removeIncomingRequest,
    soundEnabled,
    toggleSound,
    playAlertChime,
    toastNotification,
    setToastNotification,
    refreshIncomingRequests: fetchInitialRequests,
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
}
