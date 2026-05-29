import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { io, type Socket } from 'socket.io-client';
import { authStore } from '@uniconnect/shared';
import { useMyPresence } from '../hooks/usePresence';

interface SocketContextType {
  notifSocket: Socket | null;
  chatSocket: Socket | null;
}

const SocketContext = createContext<SocketContextType>({
  notifSocket: null,
  chatSocket: null,
});

const BASE = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';
const NOTIF_WS_URL = import.meta.env.VITE_NOTIF_WS_URL || `${BASE}/notif-socket`;
const CHAT_WS_URL = import.meta.env.VITE_CHAT_WS_URL || `${BASE}/socket.io`;

export function SocketProvider({ children }: { children: ReactNode }) {
  const notifSocketRef = useRef<Socket | null>(null);
  const chatSocketRef = useRef<Socket | null>(null);
  const { user } = authStore();

  useEffect(() => {
    const userId = user?.id_user ? String(user.id_user) : user?.uid;
    if (!userId) return;

    const notifSocket = io(NOTIF_WS_URL, {
      transports: ['polling', 'websocket'],
      query: { userId },
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });
    notifSocket.on('connect', () => console.log('[NotifSocket] Conectado'));
    notifSocket.on('connect_error', (err) => console.warn('[NotifSocket] Error:', err.message));

    const chatSocket = io(CHAT_WS_URL, {
      transports: ['polling', 'websocket'],
      query: { userId },
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });
    chatSocket.on('connect', () => console.log('[ChatSocket] Conectado'));
    chatSocket.on('connect_error', (err) => console.warn('[ChatSocket] Error:', err.message));

    notifSocketRef.current = notifSocket;
    chatSocketRef.current = chatSocket;

    return () => {
      notifSocket.disconnect();
      chatSocket.disconnect();
    };
  }, [user?.id_user, user?.uid]);

  useMyPresence(notifSocketRef.current);

  return (
    <SocketContext.Provider value={{ notifSocket: notifSocketRef.current, chatSocket: chatSocketRef.current }}>
      {children}
    </SocketContext.Provider>
  );
}

export const useNotifSocket = () => useContext(SocketContext).notifSocket;
export const useChatSocket = () => useContext(SocketContext).chatSocket;
export const useSocket = () => useContext(SocketContext).chatSocket;
