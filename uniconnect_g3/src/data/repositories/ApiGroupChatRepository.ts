import { Message } from '../../domain/entities/Message';
import { IGroupChatRepository } from '../../domain/repositories/IGroupChatRepository';
import apiClient from '../sources/ApiClient';

export class ApiGroupChatRepository implements IGroupChatRepository {
  async sendGroupMessage(groupId: string, text: string, senderId: string): Promise<void> {
    await apiClient.post(`/api/group-chats/${groupId}/messages`, { senderId, text });
  }

  async sendGroupFileMessage(groupId: string, senderId: string, file: any, text?: string): Promise<void> {
    const formData = new FormData();
    formData.append('senderId', senderId);
    if (text) formData.append('text', text);

    if (typeof File !== 'undefined' && file instanceof File) {
      formData.append('file', file, file.name);
    } else if (file && file.uri) {
      const name = file.name || 'archivo_uniconnect';
      const type = file.mimeType || file.type || 'application/octet-stream';
      formData.append('file', { uri: file.uri, name, type } as any);
    } else if (file && file.file) {
      formData.append('file', file.file, file.file.name || 'archivo_uniconnect');
    } else {
      throw new Error('Objeto de archivo inválido');
    }

    await apiClient.post(`/api/group-chats/${groupId}/files`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  }

  async addGroupReaction(groupId: string, messageId: string, emoji: string, userId: string): Promise<void> {
    await apiClient.post(`/api/group-chats/${groupId}/messages/${messageId}/reactions`, { emoji, userId });
  }

  async getGroupMessages(groupId: string): Promise<Message[]> {
    const res = await apiClient.get<any[]>(`/api/group-chats/${groupId}/messages`);
    return (res.data || []).map((data: any) => {
      const archivo = data.metadata?.archivo;
      return {
        id: data.id,
        type: data.type ?? 'text',
        ...data,
        text: data.text || data.content,
        senderId: data.senderId || data.sender?.id,
        fileUrl: data.fileUrl || archivo?.url || null,
        fileName: data.fileName || archivo?.fileName || null,
        size: data.size || data.fileSize || archivo?.tamano || null,
      } as Message;
    });
  }

  // Stub for backward compat — real-time is handled at hook level via Socket.IO
  subscribeToGroupMessages(_groupId: string, _callback: (messages: Message[]) => void): () => void {
    return () => {};
  }
}
