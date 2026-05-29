import { AppDataSource } from '@uniconnect/database';

export class TypeOrmEventSubscriptionRepository {
  async subscribe(userId: number, categoryId: number): Promise<void> {
    await AppDataSource.query(
      `INSERT INTO event_subscription (id_user, id_program) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [userId, categoryId],
    );
  }

  async unsubscribe(userId: number, categoryId: number): Promise<void> {
    await AppDataSource.query(
      `DELETE FROM event_subscription WHERE id_user = $1 AND id_program = $2`,
      [userId, categoryId],
    );
  }

  async findByUser(userId: number): Promise<{ categoryId: number }[]> {
    const rows = await AppDataSource.query(
      `SELECT id_program as "categoryId" FROM event_subscription WHERE id_user = $1`,
      [userId],
    );
    return rows;
  }
}
