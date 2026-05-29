import { AppDataSource, User as UserEntity } from '@uniconnect/database';
import { User } from '../../domain/repositories';

export class TypeOrmUserRepository {
  private repo = AppDataSource.getRepository(UserEntity);

  async findById(userId: number): Promise<User | null> {
    const user = await this.repo.findOne({ where: { id_user: userId } });
    if (!user) return null;
    return this.mapToDomain(user);
  }

  async findByIds(userIds: number[]): Promise<User[]> {
    const users = await this.repo.findByIds(userIds);
    return users.map((u) => this.mapToDomain(u));
  }

  async save(userId: number, userData: Partial<User>): Promise<void> {
    await this.repo.update(userId, userData);
  }

  async findAll(): Promise<User[]> {
    const users = await this.repo.find();
    return users.map((u) => this.mapToDomain(u));
  }

  async findByUids(uids: number[]): Promise<User[]> {
    const users = await this.repo.findByIds(uids);
    return users.map((u) => this.mapToDomain(u));
  }

  private mapToDomain(entity: UserEntity): User {
    return {
      id: entity.id_user,
      name: entity.full_name || undefined,
      displayName: entity.full_name || undefined,
      email: entity.email,
      exists: true,
    };
  }
}
