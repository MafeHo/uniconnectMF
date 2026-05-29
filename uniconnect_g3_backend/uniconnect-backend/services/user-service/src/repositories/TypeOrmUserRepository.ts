import { Repository } from 'typeorm';
import { AppDataSource, User } from '@uniconnect/database';
import { IUserRepository } from '../domain/repositories';

export class TypeOrmUserRepository implements IUserRepository {
  private repo: Repository<User>;

  constructor() {
    this.repo = AppDataSource.getRepository(User);
  }

  async findById(id: number): Promise<User | null> {
    return this.repo.findOne({ where: { id_user: id } });
  }

  async findByIds(ids: number[]): Promise<User[]> {
    if (ids.length === 0) return [];
    return this.repo.find({ where: ids.map((id) => ({ id_user: id })) });
  }

  async findByUids(ids: number[]): Promise<User[]> {
    return this.findByIds(ids);
  }

  async save(id: number, data: Partial<User>): Promise<User> {
    await this.repo.update(id, data);
    const updated = await this.findById(id);
    if (!updated) throw new Error(`User ${id} not found after update`);
    return updated;
  }

  async searchByName(name: string, excludeId?: number): Promise<User[]> {
    const qb = this.repo
      .createQueryBuilder('u')
      .where('LOWER(u.full_name) LIKE :name', { name: `%${name.toLowerCase()}%` });

    if (excludeId) {
      qb.andWhere('u.id_user != :excludeId', { excludeId });
    }

    return qb.take(10).getMany();
  }
}
