import { useEffect, useState, useCallback } from 'react';
import { useAuthStore } from '@uniconnect/shared';
import type { Socket } from 'socket.io-client';

export function useMyPresence(notifSocket: Socket | null) {
  const { user } = useAuthStore();

  useEffect(() => {
    const userId = user?.id_user ? String(user.id_user) : user?.uid;
    if (!userId || !notifSocket) return;

    const markOnline = () => {
      notifSocket.emit('presence:online', { userId });
    };

    const markOffline = () => {
      notifSocket.emit('presence:offline', { userId });
    };

    markOnline();

    notifSocket.on('connect', markOnline);
    notifSocket.on('disconnect', markOffline);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') markOffline();
      else markOnline();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      markOffline();
      document.removeEventListener('visibilitychange', handleVisibility);
      notifSocket.off('connect', markOnline);
      notifSocket.off('disconnect', markOffline);
    };
  }, [user?.id_user, user?.uid, notifSocket]);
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

    window.addEventListener('presence:online', handleOnline as any);
    window.addEventListener('presence:offline', handleOffline as any);

    return () => {
      window.removeEventListener('presence:online', handleOnline as any);
      window.removeEventListener('presence:offline', handleOffline as any);
    };
  }, [otherUserId, handleOnline, handleOffline]);

  return { isOnline, lastSeen };
}
