import { useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { authStore } from '@uniconnect/shared';

let sharedSocket: Socket | null = null;

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:3000';
const NOTIF_WS_URL = process.env.EXPO_PUBLIC_NOTIF_WS_URL || `${BASE}/notif-socket`;

export const useSocket = () => {
  const user = authStore((state) => state.user);

  useEffect(() => {
    if (!user?.uid) {
      if (sharedSocket) {
        sharedSocket.disconnect();
        sharedSocket = null;
      }
      return;
    }

    if (!sharedSocket) {
      sharedSocket = io(NOTIF_WS_URL, {
        query: { userId: user.uid },
        transports: ['websocket', 'polling'],
        reconnection: true,
      });

      sharedSocket.on('connect', () => {
        console.log('[Socket] Connected to notification server');
      });

      sharedSocket.on('disconnect', () => {
        console.log('[Socket] Disconnected');
      });
    }

    return () => {};
  }, [user?.uid]);

  return {
    socket: sharedSocket,
    isConnected: sharedSocket?.connected || false,
  };
};
