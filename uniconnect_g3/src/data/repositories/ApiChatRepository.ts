import { IChatRepository } from '../../domain/repositories/IChatRepository';
import { Message } from '../../domain/entities/Message';
import { Chat } from '../../domain/entities/Chat';
import apiClient from '../sources/ApiClient';

export class ApiChatRepository implements IChatRepository {
  async sendMessage(chatId: string, text: string, senderId: string): Promise<void> {
    await apiClient.post(`/api/chat/${chatId}/messages`, {
      senderId,
      text,
    });
  }

  async sendFileMessage(chatId: string, senderId: string, file: any, text?: string): Promise<void> {
    const f = file.uri ? file : file.assets?.[0];
    if (!f || !f.uri) {
      throw new Error('Objeto de archivo inválido');
    }

    const uri: string = f.uri;
    const name: string = f.name || 'archivo_uniconnect';
    const type: string = f.mimeType || f.type || 'application/octet-stream';

    const formData = new FormData();
    formData.append('senderId', senderId);
    if (text) formData.append('text', text);

    if (file.file) {
      formData.append('file', file.file);
    } else {
      formData.append('file', { uri, name, type } as any);
    }

    await apiClient.post(`/api/chat/${chatId}/files`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  }

  async addReaction(chatId: string, messageId: string, emoji: string, userId: string): Promise<void> {
    await apiClient.post(`/api/chat/${chatId}/messages/${messageId}/reactions`, { emoji, userId });
  }

  async getMessages(chatId: string): Promise<Message[]> {
    const res = await apiClient.get<any[]>(`/api/chat/${chatId}/messages`);
    return (res.data || []).map((data: any) => {
      const archivo = data.metadata?.archivo;
      return {
        id: data.id,
        type: data.type ?? 'text',
        ...data,
        fileUrl: data.fileUrl || archivo?.url || null,
        fileName: data.fileName || archivo?.fileName || null,
        size: data.fileSize || archivo?.tamano || null,
      } as Message;
    });
  }

  async getUserChats(userId: string): Promise<Chat[]> {
    const res = await apiClient.get<Chat[]>(`/api/chat?userId=${userId}`);
    return res.data || [];
  }

  async getOrCreateChat(
    currentUserId: string,
    otherUserId: string,
    currentUserName?: string,
    otherUserName?: string
  ): Promise<string> {
    const res = await apiClient.post<{ chatId: string }>('/api/chat', {
      userA: currentUserId,
      userB: otherUserId,
      currentUserName,
      otherUserName,
    });
    return res.data!.chatId;
  }

  async getChatDetails(chatId: string): Promise<any> {
    const res = await apiClient.get<any>(`/api/chat/${chatId}`);
    return res.data;
  }

  // Stub for backward compat — real-time is handled at hook level via Socket.IO
  subscribeToMessages(_chatId: string, _callback: (messages: Message[]) => void): () => void {
    return () => {};
  }

  subscribeToUserChats(_userId: string, _callback: (chats: Chat[]) => void): () => void {
    return () => {};
  }
}
