import { Repository } from 'typeorm';
import { AppDataSource, Notification } from '@uniconnect/database';
import { INotificationRepository, INotificationWithId } from '../../application/use-cases/MarkNotificationAsRead';
import { INotificacionDTO } from '../../domain/entities/INotificacion';

export class TypeOrmNotificationRepository implements INotificationRepository {
  private repo: Repository<Notification>;

  constructor() {
    this.repo = AppDataSource.getRepository(Notification);
  }

  async save(notification: INotificacionDTO): Promise<string> {
    const entity = this.repo.create({
      id_user: parseInt(notification.userId, 10),
      message: `${notification.title}: ${notification.body}`,
      is_read: notification.status === 'read',
      notification_type: notification.type,
      push_sent: false,
    });
    const saved = await this.repo.save(entity);
    return String((saved as Notification).id_notification);
  }

  async findById(notificationId: string): Promise<INotificationWithId | null> {
    const entity = await this.repo.findOne({ where: { id_notification: parseInt(notificationId, 10) } });
    if (!entity) return null;
    return this.toDTO(entity);
  }

  async findByUserId(userId: string, limit: number = 20): Promise<INotificationWithId[]> {
    const entities = await this.repo.find({
      where: { id_user: parseInt(userId, 10) },
      order: { created_at: 'DESC' },
      take: limit,
    });
    return entities.map(e => this.toDTO(e));
  }

  async markAsRead(notificationId: string): Promise<void> {
    await this.repo.update({ id_notification: parseInt(notificationId, 10) }, { is_read: true });
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.repo.update({ id_user: parseInt(userId, 10), is_read: false }, { is_read: true });
  }

  async countUnread(userId: string): Promise<number> {
    return this.repo.count({ where: { id_user: parseInt(userId, 10), is_read: false } });
  }

  private toDTO(entity: Notification): INotificationWithId {
    return {
      id: String(entity.id_notification),
      userId: String(entity.id_user),
      title: entity.message || '',
      body: '',
      metadata: {},
      type: entity.notification_type || '',
      status: entity.is_read ? 'read' : 'unread',
      priority: 'normal',
      priorityWeight: 1,
      createdAt: entity.created_at,
    };
  }
}
