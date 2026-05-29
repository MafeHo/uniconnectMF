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

  async findByEmail(email: string): Promise<User | null> {
    return this.repo.findOne({ where: { email } });
  }

  async findByGoogleSub(googleSub: string): Promise<User | null> {
    return this.repo.findOne({ where: { google_sub: googleSub } });
  }

  async create(userData: Partial<User>): Promise<User> {
    const user = this.repo.create(userData);
    return this.repo.save(user);
  }

  async update(id: number, userData: Partial<User>): Promise<User> {
    await this.repo.update(id, userData);
    const updated = await this.findById(id);
    if (!updated) throw new Error('User not found after update');
    return updated;
  }

  async findAll(): Promise<User[]> {
    return this.repo.find();
  }
}
