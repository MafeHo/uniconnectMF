import { Repository } from 'typeorm';
import { AppDataSource, PushToken } from '@uniconnect/database';
import { ITokenRepository } from '../../domain/repositories/ITokenRepository';

export class TypeOrmTokenRepository implements ITokenRepository {
  private repo: Repository<PushToken>;

  constructor() {
    this.repo = AppDataSource.getRepository(PushToken);
  }

  async getTokensByUserId(userId: string): Promise<string[]> {
    const tokens = await this.repo.find({
      where: { id_user: parseInt(userId, 10), is_active: true },
    });
    return tokens.map(t => t.token);
  }

  async saveToken(userId: string, token: string): Promise<void> {
    const existing = await this.repo.findOne({ where: { token } });
    if (existing) {
      await this.repo.update({ id_token: existing.id_token }, { is_active: true, updated_at: new Date() });
      return;
    }
    this.repo.create({
      id_user: parseInt(userId, 10),
      token,
      device_type: 'unknown',
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    });
    await this.repo.save(this.repo.create({
      id_user: parseInt(userId, 10),
      token,
      device_type: 'unknown',
      is_active: true,
    }));
  }

  async removeToken(token: string): Promise<void> {
    await this.repo.update({ token }, { is_active: false });
  }
}
