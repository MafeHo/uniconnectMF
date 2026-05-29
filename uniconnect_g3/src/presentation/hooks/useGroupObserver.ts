import { useEffect, useRef, useState, useCallback } from 'react';
import { GroupApi } from '@uniconnect/shared';
import apiClient from '../../data/sources/ApiClient';

const groupApi = new GroupApi(apiClient);

interface UseGroupObserverOptions {
  onTransferAccepted?: () => void;
  onTransferRejected?: (candidateName?: string) => void;
  currentAdminId?: string;
  onMembersChanged?: () => void;
  enabled?: boolean;
  userId?: string;
}

export const useGroupObserver = (
  groupId: string | undefined,
  options: UseGroupObserverOptions = {}
) => {
  const {
    onTransferAccepted,
    onTransferRejected,
    currentAdminId,
    onMembersChanged,
    enabled = true,
    userId,
  } = options;

  const [requests, setRequests] = useState<any[]>([]);
  const [groupData, setGroupData] = useState<any>(null);
  const [loadingObs, setLoadingObs] = useState(true);
  const [userRequest, setUserRequest] = useState<{ status: 'pending' | 'accepted' | 'rejected' } | null>(null);

  const prevTransferRef = useRef<any>(null);
  const prevCreatorRef = useRef<string | null>(null);
  const prevMembersCountRef = useRef<number>(0);

  const pollData = useCallback(async () => {
    if (!groupId || !enabled) return;

    try {
      // Fetch group detail
      const groupRes = await groupApi.getGroup(groupId);
      const data = (groupRes as any)?.data || groupRes;
      setGroupData(data);
      setLoadingObs(false);

      if (data) {
        const prevTransfer = prevTransferRef.current;
        const prevCreator = prevCreatorRef.current;
        const newTransfer = data.pendingAdminTransfer ?? null;
        const newCreator = data.creatorId ?? null;

        const wasPending = prevTransfer && prevTransfer.status === 'pending';
        const isNowNull = !newTransfer;

        if (wasPending && isNowNull) {
          if (currentAdminId && newCreator && newCreator !== currentAdminId && prevCreator === currentAdminId) {
            onTransferAccepted?.();
          } else {
            onTransferRejected?.(prevTransfer?.candidateName);
          }
        }

        prevTransferRef.current = newTransfer;
        prevCreatorRef.current = newCreator;
      }

      // Fetch requests
      try {
        const reqRes = await groupApi.getRequests(groupId);
        const raw = (reqRes as any)?.data ?? reqRes;
        const pending = (Array.isArray(raw) ? raw : []).filter((r: any) => r.status === 'pending');
        setRequests(pending);

        // Check user request
        if (userId) {
          const userReq = pending.find((r: any) => r.userId === userId || r.id === userId);
          setUserRequest(userReq ? { status: userReq.status } : null);
        }
      } catch {
        setRequests([]);
      }

      // Check members change
      if (data?.members && data.members.length !== prevMembersCountRef.current) {
        prevMembersCountRef.current = data.members.length;
        onMembersChanged?.();
      }
    } catch (err) {
      console.warn('[useGroupObserver] poll error:', err);
      setLoadingObs(false);
    }
  }, [groupId, enabled, currentAdminId, userId, onTransferAccepted, onTransferRejected, onMembersChanged]);

  useEffect(() => {
    if (!groupId || !enabled) return;

    pollData();
    const interval = setInterval(pollData, 10000); // Poll every 10s

    return () => clearInterval(interval);
  }, [pollData]);

  return {
    requests,
    groupData,
    loadingObs,
    pendingTransfer: groupData?.pendingAdminTransfer ?? null,
    userRequest,
  };
};
