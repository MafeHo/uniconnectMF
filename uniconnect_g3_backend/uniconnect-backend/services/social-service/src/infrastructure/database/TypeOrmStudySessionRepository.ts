import { AppDataSource } from '@uniconnect/database';
import { StudySession } from '../../domain/StudySession';

export class TypeOrmStudySessionRepository {
  async create(session: StudySession): Promise<number> {
    const result = await AppDataSource.query(
      `INSERT INTO study_session (id_group, title, description, date, time, duration, location, creator_id, series_id, recurrence_rule, status, reminder_minutes_before, attendees, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
       RETURNING id_session`,
      [
        session.groupId,
        session.title,
        session.description,
        session.date,
        session.time,
        session.duration,
        session.location,
        session.creatorId,
        session.seriesId,
        session.recurrenceRule ? JSON.stringify(session.recurrenceRule) : null,
        session.status,
        session.reminderMinutesBefore,
        JSON.stringify(session.attendees),
        session.createdAt || new Date(),
        session.updatedAt || new Date(),
      ],
    );
    return result[0].id_session;
  }

  async createBatch(sessions: StudySession[]): Promise<number[]> {
    const ids: number[] = [];
    for (const session of sessions) {
      const id = await this.create(session);
      ids.push(id);
    }
    return ids;
  }

  async findByGroupId(groupId: number): Promise<StudySession[]> {
    const rows = await AppDataSource.query(
      `SELECT * FROM study_session WHERE id_group = $1 ORDER BY date ASC, time ASC`,
      [groupId],
    );
    return rows.map((r: Record<string, unknown>) => this.mapToDomain(r));
  }

  async findById(groupId: number, sessionId: number): Promise<StudySession | null> {
    const rows = await AppDataSource.query(
      `SELECT * FROM study_session WHERE id_session = $1 AND id_group = $2`,
      [sessionId, groupId],
    );
    if (rows.length === 0) return null;
    return this.mapToDomain(rows[0]);
  }

  async update(groupId: number, sessionId: number, data: Partial<StudySession>): Promise<void> {
    const updates: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (data.title !== undefined) { updates.push(`title = $${paramIndex++}`); values.push(data.title); }
    if (data.description !== undefined) { updates.push(`description = $${paramIndex++}`); values.push(data.description); }
    if (data.date !== undefined) { updates.push(`date = $${paramIndex++}`); values.push(data.date); }
    if (data.time !== undefined) { updates.push(`time = $${paramIndex++}`); values.push(data.time); }
    if (data.duration !== undefined) { updates.push(`duration = $${paramIndex++}`); values.push(data.duration); }
    if (data.location !== undefined) { updates.push(`location = $${paramIndex++}`); values.push(data.location); }
    if (data.status !== undefined) { updates.push(`status = $${paramIndex++}`); values.push(data.status); }
    if (data.attendees !== undefined) { updates.push(`attendees = $${paramIndex++}`); values.push(JSON.stringify(data.attendees)); }

    if (updates.length === 0) return;

    updates.push(`updated_at = $${paramIndex++}`);
    values.push(new Date());

    values.push(sessionId, groupId);
    const whereClause = `id_session = $${paramIndex++} AND id_group = $${paramIndex}`;

    await AppDataSource.query(
      `UPDATE study_session SET ${updates.join(', ')} WHERE ${whereClause}`,
      values,
    );
  }

  async cancelById(groupId: number, sessionId: number): Promise<void> {
    await AppDataSource.query(
      `UPDATE study_session SET status = 'cancelled', updated_at = $1 WHERE id_session = $2 AND id_group = $3`,
      [new Date(), sessionId, groupId],
    );
  }

  async findUpcoming(minutesBefore: number): Promise<StudySession[]> {
    const rows = await AppDataSource.query(
      `SELECT * FROM study_session
       WHERE status = 'scheduled'
       AND (date || ' ' || time)::timestamp <= NOW() + ($1 * interval '1 minute')
       AND (date || ' ' || time)::timestamp >= NOW()
       ORDER BY date ASC, time ASC`,
      [minutesBefore],
    );
    return rows.map((r: Record<string, unknown>) => this.mapToDomain(r));
  }

  async findBySeriesId(groupId: number, seriesId: string): Promise<StudySession[]> {
    const rows = await AppDataSource.query(
      `SELECT * FROM study_session WHERE id_group = $1 AND series_id = $2 ORDER BY date ASC, time ASC`,
      [groupId, seriesId],
    );
    return rows.map((r: Record<string, unknown>) => this.mapToDomain(r));
  }

  private mapToDomain(row: Record<string, unknown>): StudySession {
    return new StudySession({
      id: row.id_session as number,
      groupId: row.id_group as number,
      title: row.title as string,
      description: row.description as string,
      date: row.date as string,
      time: row.time as string,
      duration: row.duration as number,
      location: row.location as string,
      creatorId: row.creator_id as number,
      seriesId: row.series_id as string | null,
      recurrenceRule: row.recurrence_rule ? JSON.parse(row.recurrence_rule as string) : null,
      status: (row.status as 'scheduled' | 'cancelled') || 'scheduled',
      reminderMinutesBefore: (row.reminder_minutes_before as number) || 30,
      attendees: (row.attendees ? JSON.parse(row.attendees as string) : {}) as Record<string, 'confirmed' | 'declined' | 'pending'>,
      createdAt: row.created_at as Date,
      updatedAt: row.updated_at as Date,
    });
  }
}
