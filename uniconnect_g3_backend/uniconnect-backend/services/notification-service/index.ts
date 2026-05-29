import * as dotenv from 'dotenv';
import * as http from 'http';
import 'reflect-metadata';
import express, { Request, Response } from 'express';
import { Server } from 'socket.io';
import { z, ZodError } from 'zod';
import { NotificationSchemas, UserSchemas } from '@uniconnect/api-types';
import { AppDataSource } from '@uniconnect/database';

dotenv.config();

// Infrastructure
import { TypeOrmNotificationRepository } from './src/infrastructure/repositories/TypeOrmNotificationRepository';
import { TypeOrmTokenRepository } from './src/infrastructure/repositories/TypeOrmTokenRepository';
import { TypeOrmPreferenceRepository } from './src/infrastructure/repositories/TypeOrmPreferenceRepository';

// Strategies
import { InAppWebSocketStrategy } from './src/infrastructure/strategies/InAppWebSocketStrategy';
import { PushMovilStrategy } from './src/infrastructure/strategies/PushMovilStrategy';
import { EmailInstitucionalStrategy } from './src/infrastructure/strategies/EmailInstitucionalStrategy';
import { ResumenDiarioStrategy } from './src/infrastructure/strategies/ResumenDiarioStrategy';

// Application
import { SendNotification } from './src/application/use-cases/SendNotification';
import { NotificationObserver, NotificationResult } from './src/application/observers/NotificationObserver';
import { MarkNotificationAsRead } from './src/application/use-cases/MarkNotificationAsRead';
import { startDailySummaryJob } from './src/infrastructure/jobs/dailySummaryJob';

// HTTP Server
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
  }
});
app.use(express.json());

const PORT = process.env.NOTIFICATION_PORT || 3006;

// Repositories (initialized after DB connection)
let notificationRepo: TypeOrmNotificationRepository;
let tokenRepo: TypeOrmTokenRepository;
let preferenceRepo: TypeOrmPreferenceRepository;
let notificationObserver: NotificationObserver;

async function setupRoutes() {
  notificationRepo = new TypeOrmNotificationRepository();
  tokenRepo = new TypeOrmTokenRepository();
  preferenceRepo = new TypeOrmPreferenceRepository();

  const strategies = [
    new InAppWebSocketStrategy(notificationRepo, io),
    new PushMovilStrategy(tokenRepo),
    new EmailInstitucionalStrategy(),
    new ResumenDiarioStrategy(),
  ];

  const sendNotificationUseCase = new SendNotification(strategies, preferenceRepo);
  notificationObserver = new NotificationObserver(sendNotificationUseCase);
  const markNotificationAsReadUseCase = new MarkNotificationAsRead(notificationRepo);

  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok', service: 'notification-service' });
  });

  app.post('/notify', async (req: Request, res: Response) => {
    try {
      const { event, payload } = NotificationSchemas.NotifyRequestSchema.parse(req.body);
      let result: NotificationResult | undefined;
      switch (event) {
        case 'SOLICITUD_INGRESO':
          result = await notificationObserver.onGroupRequest(payload.targetUserId as string, payload.userName as string, payload.groupName as string, payload.groupId as string, payload.requestId as string); break;
        case 'SOLICITUD_ACEPTADA':
          result = await notificationObserver.onGroupRequestHandled(payload.userId as string, true, payload.groupName as string, payload.groupId as string); break;
        case 'SOLICITUD_RECHAZADA':
          result = await notificationObserver.onGroupRequestHandled(payload.userId as string, false, payload.groupName as string, payload.groupId as string); break;
        case 'TRANSFER_ADMIN':
          result = await notificationObserver.onAdminTransfer(payload.userId as string, payload.groupName as string, payload.groupId as string); break;
        case 'TRANSFER_ADMIN_SOLICITADA':
          result = await notificationObserver.onAdminTransferRequested(payload.userId as string, payload.userName as string, payload.groupName as string, payload.groupId as string); break;
        case 'TRANSFER_ADMIN_ACEPTADA':
          result = await notificationObserver.onAdminTransferAccepted(payload.userId as string, payload.userName as string, payload.groupName as string, payload.groupId as string); break;
        case 'TRANSFER_ADMIN_RECHAZADA':
          result = await notificationObserver.onAdminTransferRejected(payload.userId as string, payload.userName as string, payload.groupName as string, payload.groupId as string); break;
        case 'MENCION':
          result = await notificationObserver.onMention(payload.userId as string, payload.senderName as string, payload.groupName as string, payload.message as string, payload.groupId as string); break;
        case 'NUEVO_EVENTO':
          result = await notificationObserver.onNewEvent(payload.userId as string, payload.categoryName as string, payload.eventTitle as string, payload.eventId as string); break;
        case 'RECORDATORIO_SESION':
          result = await notificationObserver.onStudySessionReminder(payload.userId as string, payload.sessionTitle as string, payload.sessionDate as string, payload.sessionTime as string, payload.groupName as string, payload.groupId as string); break;
        case 'SESION_CREADA':
          result = await notificationObserver.onStudySessionCreated(payload.userId as string, payload.sessionTitle as string, payload.groupName as string, payload.groupId as string); break;
        case 'DISPONIBILIDAD_ACTUALIZADA':
          result = await notificationObserver.onAvailabilityUpdated(payload.targetUserId as string, payload.userName as string, payload.groupName as string, payload.groupId as string); break;
        default:
          res.status(400).json({ error: `Unknown event type: ${event}` }); return;
      }
      res.json({ success: true, result });
    } catch (error: unknown) {
      if (error instanceof ZodError) {
        res.status(400).json({ error: true, message: 'Datos de entrada inválidos', details: error.errors.map(e => ({ field: e.path.join('.'), message: e.message })) }); return;
      }
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error('[NotificationService] Error:', error);
      res.status(500).json({ error: errMsg });
    }
  });

  app.get('/notifications/:userId', async (req: Request, res: Response) => {
    try {
      const { userId } = UserSchemas.UserIdParamSchema.parse(req.params);
      const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
      const notifications = await notificationRepo.findByUserId(userId, limit);
      res.json({ success: true, data: notifications });
    } catch (error: unknown) {
      if (error instanceof ZodError) {
        res.status(400).json({ error: true, message: 'Datos de entrada inválidos', details: error.errors.map(e => ({ field: e.path.join('.'), message: e.message })) }); return;
      }
      console.error('[NotificationService] Error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.get('/notifications/:userId/unread-count', async (req: Request, res: Response) => {
    try {
      const { userId } = UserSchemas.UserIdParamSchema.parse(req.params);
      const count = await notificationRepo.countUnread(userId);
      res.json({ success: true, unreadCount: count });
    } catch (error: unknown) {
      if (error instanceof ZodError) {
        res.status(400).json({ error: true, message: 'Datos de entrada inválidos', details: error.errors.map(e => ({ field: e.path.join('.'), message: e.message })) }); return;
      }
      console.error('[NotificationService] Error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.patch('/notifications/:id/read', async (req: Request, res: Response) => {
    try {
      const { id } = z.object({ id: z.string().min(1, 'El id es requerido') }).parse(req.params);
      const { authUserId } = NotificationSchemas.MarkReadRequestSchema.parse({ authUserId: req.body.authUserId || req.body.userId });
      await markNotificationAsReadUseCase.execute(id, authUserId);
      res.json({ success: true });
    } catch (error: unknown) {
      if (error instanceof ZodError) {
        res.status(400).json({ error: true, message: 'Datos de entrada inválidos', details: error.errors.map(e => ({ field: e.path.join('.'), message: e.message })) }); return;
      }
      const errMsg = error instanceof Error ? error.message : String(error);
      const status = errMsg === 'UNAUTHORIZED' ? 403 : (errMsg === 'NOTIFICATION_NOT_FOUND' ? 404 : 500);
      res.status(status).json({ error: errMsg });
    }
  });

  app.patch('/notifications/user/:userId/read-all', async (req: Request, res: Response) => {
    try {
      const { userId } = UserSchemas.UserIdParamSchema.parse(req.params);
      await notificationRepo.markAllAsRead(userId);
      res.json({ success: true });
    } catch (error: unknown) {
      if (error instanceof ZodError) {
        res.status(400).json({ error: true, message: 'Datos de entrada inválidos', details: error.errors.map(e => ({ field: e.path.join('.'), message: e.message })) }); return;
      }
      console.error('[NotificationService] Error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : String(error) });
    }
  });
}

async function startServer() {
  try {
    await AppDataSource.initialize();
    console.log('✅ PostgreSQL conectado — Notification Service');

    await setupRoutes();

    server.listen(PORT, () => {
      console.log(`🔔 Notification Service running on port ${PORT}`);
      startDailySummaryJob();
    });
  } catch (error) {
    console.error('❌ Error al conectar PostgreSQL:', error);
    process.exit(1);
  }
}

startServer();

export { notificationObserver };
