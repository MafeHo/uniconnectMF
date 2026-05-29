import 'reflect-metadata';
import dotenv from 'dotenv';
dotenv.config();

import express, { Request, Response } from 'express';
import cors from 'cors';
import http from 'http';
import { Server, Socket } from 'socket.io';
import { AppDataSource } from '@uniconnect/database';

// Infrastructure
import { CloudinaryService } from './src/infrastructure/external/CloudinaryService';
import { TypeOrmChatRepository } from './src/infrastructure/database/TypeOrmChatRepository';
import { TypeOrmMessageRepository } from './src/infrastructure/database/TypeOrmMessageRepository';
import { TypeOrmGroupMessageRepository } from './src/infrastructure/database/TypeOrmGroupMessageRepository';
import { TypeOrmGroupMemberRepository } from './src/infrastructure/database/TypeOrmGroupMemberRepository';

// Use Cases
import { GetOrCreateChat } from './src/application/use-cases/getOrCreateChat';
import { SendMessage } from './src/application/use-cases/sendMessage';
import { SendFileMessage } from './src/application/use-cases/sendFileMessage';
import { GetMessages } from './src/application/use-cases/getMessages';
import { SendGroupMessage } from './src/application/use-cases/sendGroupMessage';
import { AddReaction } from './src/application/use-cases/addReaction';
import { AddGroupReaction } from './src/application/use-cases/addGroupReaction';
import { CreatePoll } from './src/application/use-cases/createPoll';
import { VotePoll } from './src/application/use-cases/votePoll';
import { PollScheduler } from './src/application/scheduler/PollScheduler';

// Observer Pattern
import chatSubject from './src/application/observer/ChatSubject';
import { GroupChatObserver } from './src/infrastructure/observers/GroupChatObserver';
import { MentionNotificationObserver } from './src/infrastructure/observers/MentionNotificationObserver';

// Controllers
import { ChatController } from './src/infrastructure/http/controllers/chatController';
import { GroupChatController } from './src/infrastructure/http/controllers/groupChatController';

// Routes
import createChatRoutes from './src/infrastructure/http/routes/chatRoutes';
import createGroupChatRoutes from './src/infrastructure/http/routes/groupChatRoutes';

async function bootstrap() {
  // Initialize TypeORM
  await AppDataSource.initialize();
  console.log('[Chat] Database connected');

  const cloudinaryService = new CloudinaryService({
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET
  });

  const chatRepo = new TypeOrmChatRepository();
  const messageRepo = new TypeOrmMessageRepository();
  const groupMessageRepo = new TypeOrmGroupMessageRepository();
  const groupMemberRepo = new TypeOrmGroupMemberRepository();

  const socketService = {
    emitToChat: (chatId: number, event: string, data: unknown) => io.to(String(chatId)).emit(event, data),
    emitToGroup: (groupId: number, event: string, data: unknown) => io.to(String(groupId)).emit(event, data),
  };

  const getOrCreateChatUC = new GetOrCreateChat(chatRepo);
  const sendMessageUC = new SendMessage(messageRepo, chatRepo);
  const sendFileMessageUC = new SendFileMessage(cloudinaryService, sendMessageUC);
  const getMessagesUC = new GetMessages(messageRepo);
  const sendGroupMessageUC = new SendGroupMessage(groupMessageRepo, groupMemberRepo, cloudinaryService);
  const addReactionUC = new AddReaction(messageRepo, socketService);
  const addGroupReactionUC = new AddGroupReaction(groupMessageRepo, socketService);

  const pollScheduler = PollScheduler.getInstance();
  pollScheduler.init(groupMessageRepo);

  const createPollUC = new CreatePoll(groupMessageRepo, groupMemberRepo, pollScheduler);
  const votePollUC = new VotePoll(groupMessageRepo, groupMemberRepo);

  const chatCtrl = new ChatController({
    getOrCreateChat: getOrCreateChatUC,
    sendMessage: sendMessageUC,
    sendFileMessage: sendFileMessageUC,
    getMessages: getMessagesUC,
    addReaction: addReactionUC
  });

  const groupChatCtrl = new GroupChatController({
    sendGroupMessage: sendGroupMessageUC,
    addGroupReaction: addGroupReactionUC,
    createPoll: createPollUC,
    votePoll: votePollUC,
    groupMessageRepo: groupMessageRepo
  });

  const app: express.Application = express();
  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'ok',
      service: 'chat-service',
      timestamp: new Date().toISOString()
    });
  });

  app.use('/', createChatRoutes(chatCtrl));
  app.use('/groups', createGroupChatRoutes(groupChatCtrl));

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  const groupChatObserver = new GroupChatObserver(io);
  chatSubject.attach(groupChatObserver);

  const mentionObserver = new MentionNotificationObserver();
  chatSubject.attach(mentionObserver);

  pollScheduler.restoreActivePolls(groupMessageRepo).then(() => {
    console.log('[PollScheduler] Encuestas activas restauradas con éxito');
  }).catch(err => {
    console.error('[PollScheduler] Error al restaurar encuestas activas:', err);
  });

  const activeUsers = new Map<string, string>();

  interface RawMessageDTO {
    id?: string;
    messageId?: string;
    createdAt?: { toDate?: () => Date } | Date | null;
    senderId?: string;
    text?: string;
    content?: string;
    renderedContent?: string;
    metadata?: Record<string, unknown>;
    [key: string]: unknown;
  }

  const formatMessageDTO = (msg: RawMessageDTO) => {
    const id = msg.id || msg.messageId || `temp_${Date.now()}`;
    const createdAt = msg.createdAt;

    const timestamp = (createdAt && typeof (createdAt as { toDate?: () => Date }).toDate === 'function')
      ? (createdAt as { toDate: () => Date }).toDate().toISOString()
      : (createdAt instanceof Date ? createdAt.toISOString() : new Date().toISOString());

    return {
      message_id: id,
      timestamp,
      sender: { id: msg.senderId },
      content: msg.text || msg.content,
      renderedContent: msg.renderedContent,
      metadata: msg.metadata || msg
    };
  };

  const formatErrorDTO = (error: Error & { codigo?: string; detalles?: string }) => ({
    error: true,
    codigo: error.codigo || 'INTERNAL_ERROR',
    mensaje: error.message || 'Ha ocurrido un error inesperado',
    detalles: error.detalles || (error.codigo === 'MESSAGE_TOO_LONG' ? 'Máximo 2000 caracteres' : null),
    timestamp: new Date().toISOString()
  });

  io.on('connection', async (socket: Socket) => {
    const { userId, study_group_id } = socket.handshake.query as { userId?: string; study_group_id?: string };

    console.log(`[Socket] Nuevo intento de conexión. Usuario: ${userId}, Grupo Inicial: ${study_group_id}`);

    if (!userId) {
      console.error('[Socket] Falta userId en la conexión');
      return socket.disconnect();
    }

    (socket as Socket & { userId?: string }).userId = userId;

    activeUsers.set(userId, socket.id);
    socket.join(`user_${userId}`);

    try {
      const groupIds = await groupMemberRepo.getGroupsByUserId(Number(userId));
      groupIds.forEach(gid => {
        io.to(String(gid)).emit('USER_STATUS_CHANGED', { userId, status: 'online' });
      });
      console.log(`[Socket] Presencia segmentada: Notificado online a ${groupIds.length} grupos.`);
    } catch (err) {
      console.error("[Socket] Error notificando presencia segmentada:", err);
      io.emit('USER_STATUS_CHANGED', { userId, status: 'online' });
    }

    try {
      const chats = await chatRepo.findByUserId(Number(userId));
      chats.forEach(chat => {
        const otherId = (chat.participants as number[]).find(p => p !== Number(userId));
        if (otherId && activeUsers.has(String(otherId))) {
          io.to(`user_${otherId}`).emit('USER_STATUS_CHANGED', { userId, status: 'online' });
        }
      });
      console.log(`[Socket] Presencia 1 a 1: Notificado online a ${chats.length} contactos.`);
    } catch (err) {
      console.error("[Socket] Error notificando presencia 1 a 1:", err);
    }

    socket.on('check_user_status', ({ userId: targetUserId }: { userId: string }, callback: (res: { userId: string; status: 'online' | 'offline' }) => void) => {
      const isOnline = activeUsers.has(targetUserId);
      if (callback) callback({ userId: targetUserId, status: isOnline ? 'online' : 'offline' });
    });

    if (study_group_id) {
      try {
        const isMember = await groupMemberRepo.isMember(Number(study_group_id), Number(userId));
        if (isMember) {
          socket.join(study_group_id);
          console.log(`[Socket] Usuario ${userId} unido a la sala (handshake): ${study_group_id}`);
        }
      } catch (err) {
        console.error("[Socket] Error uniendo a sala inicial:", err);
      }
    }

    socket.on('join_group', async ({ groupId, userId: eventUserId }: { groupId: string; userId?: string }) => {
      const uid = eventUserId || (socket as Socket & { userId?: string }).userId || userId;
      console.log(`[Socket] Solicitud join_group: Usuario ${uid} -> Grupo ${groupId}`);

      try {
        const isMember = await groupMemberRepo.isMember(Number(groupId), Number(uid));
        if (isMember) {
          socket.join(groupId);
          console.log(`[Socket] Usuario ${uid} unido con éxito a la sala: ${groupId}`);
        } else {
          console.warn(`[Socket] Acceso denegado: ${uid} no es miembro de ${groupId}`);
        }
      } catch (error) {
        console.error("[Socket] Error en join_group:", error);
      }
    });

    socket.on('leave_group', ({ groupId }: { groupId: string }) => {
      socket.leave(groupId);
      console.log(`[Socket] Usuario ${(socket as Socket & { userId?: string }).userId || userId} salió de la sala: ${groupId}`);
    });

    socket.on('get_mention_suggestions', async ({ groupId, query }: { groupId: string; query?: string }, callback: (res: { success: boolean; data?: unknown[]; error?: string }) => void) => {
      try {
        let members = await groupMemberRepo.getGroupMembersWithNames(Number(groupId));

        if (query) {
          const q = query.toLowerCase();
          members = members.filter(m =>
            (m.name && m.name.toLowerCase().includes(q)) ||
            (m.id && m.id.toLowerCase().includes(q))
          );
        } else {
          members = members.slice(0, 15);
        }

        if (callback) callback({ success: true, data: members });
      } catch (error) {
        console.error("[Socket] Error obteniendo miembros para menciones:", error);
        if (callback) callback({ success: false, error: 'Error obteniendo miembros' });
      }
    });

    socket.on('join_private_chat', ({ chatId }: { chatId: string }) => {
      const roomName = `room_private_${chatId}`;
      socket.join(roomName);
      console.log(`[Socket] Usuario ${(socket as Socket & { userId?: string }).userId || userId} unido al chat privado: ${roomName}`);
    });

    socket.on('get_chat_header_info', async ({ chatId, userId }: { chatId: string; userId: string }, callback: (res: { success: boolean; error?: string; data?: { name: string; photoUrl: string | null; status: 'online' | 'offline' } }) => void) => {
      try {
        const chat = await chatRepo.findById(Number(chatId));
        if (!chat) {
          return callback({ success: false, error: 'Chat no encontrado' });
        }

        const otherId = (chat.participants as number[]).find(p => p !== Number(userId));
        if (!otherId) {
          return callback({ success: false, error: 'Participante no encontrado' });
        }

        if (callback) callback({
          success: true,
          data: {
            name: 'Compañero',
            photoUrl: null,
            status: activeUsers.has(String(otherId)) ? 'online' : 'offline'
          }
        });
      } catch (err) {
        console.error("[Socket] Error en get_chat_header_info:", err);
        if (callback) callback({ success: false, error: 'Error interno' });
      }
    });

    socket.on('send_private_message', async (rawPayload: unknown, callback: (res: { success: boolean; [key: string]: unknown }) => void) => {
      let payload = rawPayload;
      if (typeof rawPayload === 'string') {
        try { payload = JSON.parse(rawPayload); } catch (e) { }
      }

      const typedPayload = payload as { chatId?: string; senderId?: string; receiverId?: string; text?: string; file?: { url: string; name: string } } | null;
      const { chatId, senderId, receiverId, text, file } = typedPayload || {};

      if (!chatId || !senderId || (!text && !file)) {
        if (callback) callback({ success: false, error: 'Campos requeridos faltantes para chat privado' });
        return;
      }

      try {
        const messageData = file ? { type: 'file', fileUrl: file.url, fileName: file.name, text } : { type: 'text', text };
        const result = await sendMessageUC.execute(Number(chatId), Number(senderId), messageData);

        const responseData = formatMessageDTO(result);

        socketService.emitToChat(Number(chatId), 'receive_private_message', responseData);
        socketService.emitToGroup(Number(senderId), 'receive_private_message', responseData);

        if (receiverId) {
          socketService.emitToGroup(Number(receiverId), 'receive_private_message', responseData);
        }

        if (callback) callback({ success: true, data: responseData });
      } catch (error) {
        console.error('[Socket Debug] ❌ ERROR en flujo send_private_message:', error);

        const errorDTO = formatErrorDTO(error as Error & { codigo?: string; detalles?: string });
        socket.emit('error_message', errorDTO);

        if (callback) callback({ success: false, ...errorDTO });
      }
    });

    socket.on('get_private_history', async ({ chatId, limit = 20, lastMessageId }: { chatId: string; limit?: number; lastMessageId?: string | null }, callback: (res: { success?: boolean; error?: string; messages?: unknown[]; lastMessageId?: string | null; hasMore?: boolean }) => void) => {
      if (!chatId) {
        if (callback) callback({ success: false, error: 'chatId es requerido' });
        return;
      }
      try {
        const messages = await messageRepo.findWithPagination(Number(chatId), limit, lastMessageId ? Number(lastMessageId) : null);
        const formattedMessages = messages.map(formatMessageDTO);
        const newLastId = formattedMessages.length > 0 ? formattedMessages[0].message_id : null;
        const hasMore = messages.length === limit;

        if (callback) callback({
          messages: formattedMessages,
          lastMessageId: newLastId,
          hasMore
        });
      } catch (error) {
        console.error("[Socket Debug] ❌ Error obteniendo historial privado:", error);
        if (callback) callback({ success: false, error: 'Error al obtener historial' });
      }
    });

    socket.on('get_messages_since', async ({ chatId, timestamp }: { chatId: string; timestamp: string | Date }, callback: (res: unknown[]) => void) => {
      if (!chatId || !timestamp) {
        if (callback) callback([]);
        return;
      }
      try {
        const messages = await messageRepo.getMessagesSince(Number(chatId), timestamp);
        const formattedMessages = messages.map(formatMessageDTO);
        if (callback) callback(formattedMessages);
      } catch (error) {
        console.error("[Socket Debug] ❌ Error obteniendo messages desde timestamp:", error);
        if (callback) callback([]);
      }
    });

    socket.on('get_group_history', async ({ groupId, limit = 20, lastMessageId }: { groupId: string; limit?: number; lastMessageId?: string | null }, callback: (res: { success?: boolean; error?: string; messages?: unknown[]; lastMessageId?: string | null; hasMore?: boolean }) => void) => {
      if (!groupId) {
        if (callback) callback({ success: false, error: 'groupId es requerido' });
        return;
      }
      try {
        const messages = await groupMessageRepo.findWithPagination(Number(groupId), limit, lastMessageId ? Number(lastMessageId) : null);
        const formattedMessages = messages.map(formatMessageDTO);
        const newLastId = formattedMessages.length > 0 ? formattedMessages[0].message_id : null;
        const hasMore = messages.length === limit;

        if (callback) callback({
          messages: formattedMessages,
          lastMessageId: newLastId,
          hasMore
        });
      } catch (error) {
        console.error("[Socket Debug] ❌ Error historial grupal:", error);
        if (callback) callback({ success: false, error: 'Error al obtener historial' });
      }
    });

    socket.on('get_group_messages_since', async ({ groupId, timestamp }: { groupId: string; timestamp: string | Date }, callback: (res: unknown[]) => void) => {
      if (!groupId || !timestamp) {
        if (callback) callback([]);
        return;
      }
      try {
        const messages = await groupMessageRepo.getMessagesSince(Number(groupId), timestamp);
        const formattedMessages = messages.map(formatMessageDTO);
        if (callback) callback(formattedMessages);
      } catch (error) {
        console.error("[Socket Debug] ❌ Error delta sync grupal:", error);
        if (callback) callback([]);
      }
    });

    socket.on('create_poll', async (rawPayload: unknown, callback: (res: { success: boolean; [key: string]: unknown }) => void) => {
      let payload = rawPayload;

      if (typeof rawPayload === 'string') {
        try {
          payload = JSON.parse(rawPayload);
        } catch (e) {
          console.error("[Socket Debug] Error parseando payload de create_poll string:", e);
        }
      }

      const typedPayload = payload as { sender_id?: string; group_id?: string; question?: string; options?: string[]; duration?: number; text?: string } | null;
      const { sender_id, group_id, question, options, duration, text } = typedPayload || {};

      if (!sender_id || !group_id || !question || !options || !duration) {
        if (callback) callback({ success: false, error: 'Campos requeridos faltantes' });
        return;
      }

      try {
        const result = await createPollUC.execute(Number(group_id), Number(sender_id), {
          question,
          options,
          duration,
          text
        });

        const responseData = formatMessageDTO(result);

        if (callback) {
          callback({ success: true, data: responseData });
        }
      } catch (error) {
        console.error('[Socket Debug] ❌ ERROR en create_poll:', error);
        const errorDTO = formatErrorDTO(error as Error & { codigo?: string; detalles?: string });
        socket.emit('error_message', errorDTO);
        if (callback) callback({ success: false, ...errorDTO });
      }
    });

    socket.on('vote_poll', async (rawPayload: unknown, callback: (res: { success: boolean; [key: string]: unknown }) => void) => {
      let payload = rawPayload;

      if (typeof rawPayload === 'string') {
        try {
          payload = JSON.parse(rawPayload);
        } catch (e) {
          console.error("[Socket Debug] Error parseando payload de vote_poll string:", e);
        }
      }

      const typedPayload = payload as { group_id?: string; message_id?: string; option_index?: number } | null;
      const { group_id, message_id, option_index } = typedPayload || {};
      const userIdOfSocket = (socket as Socket & { userId?: string }).userId || userId;

      if (!group_id || !message_id || option_index === undefined || !userIdOfSocket) {
        if (callback) callback({ success: false, error: 'Campos requeridos faltantes' });
        return;
      }

      try {
        const result = await votePollUC.execute(Number(group_id), Number(message_id), Number(userIdOfSocket), option_index);
        if (callback) {
          callback({ success: true, data: result });
        }
      } catch (error: any) {
        console.error('[Socket Debug] ❌ ERROR en vote_poll:', error);
        const errorDTO = formatErrorDTO(error);
        socket.emit('error_message', errorDTO);
        if (callback) {
          callback({
            success: false,
            ...errorDTO
          });
        }
      }
    });

    socket.on('get_poll_results', async (rawPayload: unknown, callback: (res: { success: boolean; [key: string]: unknown }) => void) => {
      let payload = rawPayload;

      if (typeof rawPayload === 'string') {
        try {
          payload = JSON.parse(rawPayload);
        } catch (e) {
          console.error("[Socket Debug] Error parseando payload de get_poll_results string:", e);
        }
      }

      const typedPayload = payload as { group_id?: string; message_id?: string } | null;
      const { group_id, message_id } = typedPayload || {};

      if (!group_id || !message_id) {
        if (callback) callback({ success: false, error: 'Campos requeridos faltantes' });
        return;
      }

      try {
        const msg = await groupMessageRepo.getById(Number(group_id), Number(message_id));
        if (!msg) {
          if (callback) callback({ success: false, error: 'Encuesta no encontrada' });
          return;
        }

        const metadata = (msg.metadata || {}) as Record<string, any>;
        const encuesta = metadata.encuesta || msg.encuesta;

        if (!encuesta) {
          if (callback) callback({ success: false, error: 'El mensaje no contiene una encuesta' });
          return;
        }

        const votes = (encuesta.votes || {}) as Record<string, string[]>;
        encuesta.options.forEach((_: string, idx: number) => {
          if (!votes[String(idx)]) {
            votes[String(idx)] = [];
          }
        });

        const totalVotes = Object.values(votes).reduce((sum, arr) => sum + arr.length, 0);
        const optionsWithResults = encuesta.options.map((optionText: string, idx: number) => {
          const optVotes = (votes[String(idx)] || []).length;
          return {
            text: optionText,
            votes: optVotes,
            percentage: totalVotes > 0 ? Math.round((optVotes / totalVotes) * 100) : 0,
            voters: votes[String(idx)] || []
          };
        });

        if (callback) {
          callback({
            success: true,
            data: {
              question: encuesta.question,
              options: optionsWithResults,
              totalVotes,
              isClosed: encuesta.isClosed,
              closesAt: encuesta.closesAt,
              creatorId: encuesta.creatorId
            }
          });
        }
      } catch (error) {
        console.error('[Socket Debug] ❌ ERROR en get_poll_results:', error);
        if (callback) callback({ success: false, error: 'Error al obtener resultados' });
      }
    });

    socket.on('send_message', async (rawPayload: unknown, callback: (res: { success: boolean; [key: string]: unknown }) => void) => {
      let payload = rawPayload;

      if (typeof rawPayload === 'string') {
        try {
          payload = JSON.parse(rawPayload);
        } catch (e) {
          console.error("[Socket Debug] Error parseando payload string:", e);
        }
      }

      const typedPayload = payload as { sender_id?: string; group_id?: string; content?: string } | null;
      const { sender_id, group_id, content } = typedPayload || {};
      console.log(`[Socket Debug] 1. Payload procesado: sender=${sender_id}, group=${group_id}`);

      if (!sender_id || !group_id || !content) {
        console.log(`[Socket Debug] Error: Campos faltantes en payload`);
        if (callback) callback({ success: false, error: 'Campos requeridos faltantes' });
        return;
      }

      try {
        console.log(`[Socket Debug] 2. Llamando a sendGroupMessageUC.execute...`);

        const result = await sendGroupMessageUC.execute(Number(group_id), Number(sender_id), { text: content });

        console.log(`[Socket Debug] 3. Persistencia exitosa, ID: ${result.messageId}`);

        const responseData = formatMessageDTO(result);

        socketService.emitToGroup(Number(sender_id), 'receive_message', responseData);

        if (callback) {
          console.log(`[Socket Debug] 4. Enviando callback de éxito al cliente`);
          callback({ success: true, data: responseData });
        }

      } catch (error) {
        console.error('[Socket Debug] ❌ ERROR en flujo send_message:', error);
        const errorDTO = formatErrorDTO(error as Error & { codigo?: string; detalles?: string });
        socket.emit('error_message', errorDTO);
        if (callback) callback({ success: false, ...errorDTO });
      }
    });

    socket.on('disconnect', async () => {
      console.log(`[Socket] Usuario ${userId} desconectado`);
      if (activeUsers.get(userId) === socket.id) {
        activeUsers.delete(userId);

        try {
          const groupIds = await groupMemberRepo.getGroupsByUserId(Number(userId));
          groupIds.forEach(gid => {
            io.to(String(gid)).emit('USER_STATUS_CHANGED', { userId, status: 'offline' });
          });
          console.log(`[Socket] Presencia segmentada: Notificado offline a ${groupIds.length} grupos.`);
        } catch (err) {
          console.error("[Socket] Error notificando offline segmentado:", err);
          io.emit('USER_STATUS_CHANGED', { userId, status: 'offline' });
        }

        try {
          const chats = await chatRepo.findByUserId(Number(userId));
          chats.forEach(chat => {
            const otherId = (chat.participants as number[]).find(p => p !== Number(userId));
            if (otherId && activeUsers.has(String(otherId))) {
              io.to(`user_${otherId}`).emit('USER_STATUS_CHANGED', { userId, status: 'offline' });
            }
          });
          console.log(`[Socket] Presencia 1 a 1: Notificado offline a ${chats.length} contactos.`);
        } catch (err) {
          console.error("[Socket] Error notificando offline 1 a 1:", err);
        }
      }
    });
  });

  const PORT = process.env.PORT || 3004;
  server.listen(PORT, () => {
    console.log(`💬 Chat Service listo en puerto ${PORT} (Observer Pattern & Socket.io activo)`);
  });

  return app;
}

bootstrap().catch(err => {
  console.error('[Chat] Failed to start:', err);
  process.exit(1);
});
