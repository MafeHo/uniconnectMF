import { useEffect, useCallback } from 'react';
import { authStore, NotificationApi } from '@uniconnect/shared';
import apiClient from '../../data/sources/ApiClient';
import { useNotificationContext } from '../context/NotificationContext';
import { useSocket } from './useSocket';
import { AppNotification } from '../../domain/entities/AppNotification';

const notificationApi = new NotificationApi(apiClient);

const FRIENDLY_TYPES: Record<string, string> = {
  'SOLICITUD_INGRESO': 'join_request',
  'TRANSFERENCIA_ADMIN_SOLICITADA': 'admin_transfer',
  'MIEMBRO_ACEPTADO': 'new_member',
  'MIEMBRO_RECHAZADO': 'request_rejected',
  'TRANSFERENCIA_ADMIN': 'admin_assigned',
  'TRANSFERENCIA_ADMIN_ACEPTADA': 'admin_transfer_accepted',
  'TRANSFERENCIA_ADMIN_RECHAZADA': 'admin_transfer_rejected',
  'NUEVO_EVENTO': 'new_event',
};

export const useSocketNotifications = () => {
  const user = authStore((state) => state.user);
  const { addNotification, addToastOnly, setPersistedNotifications, markAsRead, removeNotification, clearAll } = useNotificationContext();
  const { socket, isConnected } = useSocket();

  // 1. REST API → load notifications
  useEffect(() => {
    if (!user?.uid) return;

    notificationApi.getNotifications(user.uid)
      .then((res) => {
        const items = res.data || [];
        const mapped: AppNotification[] = items.map((d: any) => ({
          id: d.id || d.id_notification,
          type: FRIENDLY_TYPES[d.type] || d.type || 'general',
          message: d.message || d.body || '',
          timestamp: d.createdAt || d.created_at || new Date().toISOString(),
          read: d.status === 'read' || d.read || false,
          data: {
            groupId: d.groupId || d.related_entity_id,
            groupName: d.groupName,
            eventId: d.eventId,
            eventName: d.eventName,
            category: d.category,
          },
        }));
        setPersistedNotifications(mapped);
      })
      .catch((err: unknown) => console.warn('[useSocketNotifications] API error:', err));
  }, [user?.uid, setPersistedNotifications]);

  // 2. WebSocket → toast + local state
  useEffect(() => {
    if (!socket || !user?.uid) return;

    const handleNotification = (payload: any) => {
      console.log('[Socket] Received notification:', payload);

      const friendlyType = FRIENDLY_TYPES[payload.type] || payload.type;

      addNotification({
        type: friendlyType,
        message: payload.message,
        data: {
          groupId: payload.groupId,
          groupName: payload.groupName,
          eventId: payload.eventId,
          eventName: payload.eventName,
          category: payload.category,
          ...payload.data
        }
      });
    };

    socket.on('notification', handleNotification);

    return () => {
      socket.off('notification', handleNotification);
    };
  }, [socket, user?.uid, addNotification]);

  // Wrappers that call REST API + update local state
  const persistedMarkAsRead = useCallback(async (id: string) => {
    markAsRead(id);
    try {
      await notificationApi.markAsRead(id);
    } catch (e) {
      console.warn('[useSocketNotifications] Error marking as read:', e);
    }
  }, [markAsRead, user?.uid]);

  const persistedRemove = useCallback(async (id: string) => {
    removeNotification(id);
    // No delete endpoint yet — local-only removal
  }, [removeNotification]);

  const persistedClearAll = useCallback(async () => {
    clearAll();
    if (!user?.uid) return;
    try {
      await notificationApi.markAllAsRead(user.uid);
    } catch (e) {
      console.warn('[useSocketNotifications] Error clearing all:', e);
    }
  }, [clearAll, user?.uid]);

  return {
    markAsRead: persistedMarkAsRead,
    removeNotification: persistedRemove,
    clearAll: persistedClearAll,
    isConnected,
  };
};
