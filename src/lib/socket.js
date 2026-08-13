import { io } from 'socket.io-client';
import { getStoredTokens } from './api';
import { getHospitalInfo } from './auth';

const rawBase = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_WS_URL || import.meta.env.VITE_API_URL || 'http://localhost:5000';
export const SOCKET_URL = rawBase.trim().replace(/\/+$/, '').replace(/\/api\/v1$/, '');

let socketInstance = null;

export function getSocket() {
  if (typeof window === 'undefined') return null;

  if (!socketInstance) {
    const { accessToken } = getStoredTokens();
    const hospital = getHospitalInfo();

    socketInstance = io(SOCKET_URL, {
      auth: { token: accessToken },
      query: { token: accessToken },
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socketInstance.on('connect', () => {
      console.log('⚡ [FrontDesk Socket] Connected:', socketInstance.id);
      if (hospital?._id) {
        socketInstance.emit('hospital:join', { hospitalId: hospital._id });
      }
    });

    socketInstance.on('disconnect', (reason) => {
      console.log('⚡ [FrontDesk Socket] Disconnected:', reason);
    });

    socketInstance.on('connect_error', (err) => {
      console.warn('⚡ [FrontDesk Socket] Connection error:', err.message);
    });
  }

  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
