import { IObserver } from '../../domain/observer/IObserver';
import { Server } from 'socket.io';
import { ICategoryRepository } from '../../domain/repositories';
import { AppDataSource, Notification } from '@uniconnect/database';

export class EventoUniversidadObserver extends IObserver {
  private io: Server;
  private categoryRepo: ICategoryRepository;
  private notifRepo = AppDataSource.getRepository(Notification);

  constructor(io: Server, categoryRepo: ICategoryRepository) {
    super();
    this.io = io;
    this.categoryRepo = categoryRepo;
  }

  async update(event: string, data: Record<string, unknown>): Promise<void> {
    if (event !== 'NUEVO_EVENTO') return;

    try {
      const payload = data as { id?: number; title?: string; type?: string; categoryId?: number };
      console.log(`[Observer Evento] Procesando evento: ${event} para categoría: ${payload.type}`);

      const categoryId = (payload.categoryId || payload.type) as number | undefined;

      let categoryName = payload.type || '';
      if (this.categoryRepo && categoryId) {
        const cats = await this.categoryRepo.findAll();
        const found = cats.find(c => c.id === categoryId);
        if (found && found.name) categoryName = found.name;
      }

      const subscribers = categoryId
        ? await AppDataSource.query(
            `SELECT id_user FROM event_subscription WHERE id_program = $1`,
            [categoryId],
          )
        : [];

      if (!subscribers || subscribers.length === 0) {
        console.log(`[Observer Evento] No hay usuarios suscritos a la categoría ${categoryName}`);
        return;
      }

      for (const row of subscribers) {
        const userId = row.id_user as number;
        if (!userId) continue;

        const notification = this.notifRepo.create({
          id_user: userId,
          message: `Nuevo evento de la categoría ${categoryName}: ${payload.title || ''}`,
          is_read: false,
          related_entity_id: payload.id ? Number(payload.id) : undefined,
          notification_type: 'new_event',
          push_sent: false,
        });
        await this.notifRepo.save(notification);

        if (this.io) {
          this.io.to(String(userId)).emit('notification', {
            type: event,
            eventId: payload.id,
            eventName: payload.title,
            category: categoryName,
            message: notification.message,
          });
        }
      }

      console.log(`[Observer Evento] Notificaciones enviadas a ${subscribers.length} usuarios.`);

    } catch (error) {
      console.error('[Observer Evento] Error procesando notificación de evento:', error);
    }
  }
}
export default EventoUniversidadObserver;
