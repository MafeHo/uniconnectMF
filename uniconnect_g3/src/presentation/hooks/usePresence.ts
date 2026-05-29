import { useEffect, useState, useRef, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { authStore } from '@uniconnect/shared';
import type { Socket } from 'socket.io-client';

export function useMyPresence(socket: Socket | null) {
  const { user } = authStore();
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    if (!user?.uid || !socket) return;

    const markOnline = () => {
      socket.emit('presence:online', { userId: user.uid });
    };

    const markOffline = () => {
      socket.emit('presence:offline', { userId: user.uid });
    };

    markOnline();

    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') markOnline();
      else if (nextState === 'background' || nextState === 'inactive') markOffline();
      appState.current = nextState;
    });

    socket.on('connect', markOnline);
    socket.on('disconnect', markOffline);

    return () => {
      markOffline();
      subscription.remove();
      socket.off('connect', markOnline);
      socket.off('disconnect', markOffline);
    };
  }, [user?.uid, socket]);
}

export function useOtherPresence(otherUserId: string | null) {
  const [isOnline, setIsOnline] = useState(false);
  const [lastSeen, setLastSeen] = useState<Date | null>(null);

  const handleOnline = useCallback((data: { userId: string }) => {
    if (data.userId === otherUserId) {
      setIsOnline(true);
      setLastSeen(new Date());
    }
  }, [otherUserId]);

  const handleOffline = useCallback((data: { userId: string; lastSeen?: string }) => {
    if (data.userId === otherUserId) {
      setIsOnline(false);
      setLastSeen(data.lastSeen ? new Date(data.lastSeen) : new Date());
    }
  }, [otherUserId]);

  useEffect(() => {
    if (!otherUserId) return;

    const onOnline = (e: any) => handleOnline(e.detail);
    const onOffline = (e: any) => handleOffline(e.detail);

    // Use DeviceEventEmitter for RN cross-component communication
    const { DeviceEventEmitter } = require('react-native');
    const subOnline = DeviceEventEmitter.addListener('presence:online', onOnline);
    const subOffline = DeviceEventEmitter.addListener('presence:offline', onOffline);

    return () => {
      subOnline.remove();
      subOffline.remove();
    };
  }, [otherUserId, handleOnline, handleOffline]);

  return { isOnline, lastSeen };
}
