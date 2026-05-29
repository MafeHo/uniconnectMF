import { AppDataSource } from '@uniconnect/database';
import { Event as EventEntity } from '@uniconnect/database';
import { Event } from '../../domain/Event';

export class TypeOrmEventRepository {
  private repo = AppDataSource.getRepository(EventEntity);

  async findAll(categoryId?: number | null): Promise<Event[]> {
    const where: Record<string, unknown> = {};
    if (categoryId !== undefined && categoryId !== null) {
      where.id_program = categoryId;
    }
    const events = await this.repo.find({ where });
    return events.map((e) => this.mapToDomain(e));
  }

  async create(eventData: Partial<Event>): Promise<Event> {
    const entity = this.repo.create({
      title: eventData.title || '',
      description: eventData.description || '',
      date: eventData.date ? new Date(eventData.date) : new Date(),
      time: eventData.time || '',
      location: eventData.location || '',
      type: eventData.type || 'Academico',
      created_by: 0,
    });
    const saved = await this.repo.save(entity);
    return this.mapToDomain(saved);
  }

  private mapToDomain(entity: EventEntity): Event {
    return new Event({
      id: entity.id_event,
      title: entity.title,
      location: entity.location,
      date: entity.date.toISOString().split('T')[0],
      time: entity.time,
      duration: '',
      description: entity.description,
      type: entity.type,
      imageUrl: '',
    });
  }
}
