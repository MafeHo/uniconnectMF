import { AppDataSource } from '@uniconnect/database';
import { ForumQuestion } from '../../domain/ForumQuestion';

export class TypeOrmForumQuestionRepository {
  async create(subjectId: number, question: ForumQuestion): Promise<number> {
    const result = await AppDataSource.query(
      `INSERT INTO forum_question (id_subject, title, body, author_id, author_name, status, accepted_answer_id, vote_count, votes, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING id_question`,
      [
        subjectId,
        question.title,
        question.body,
        question.authorId,
        question.authorName,
        question.status,
        question.acceptedAnswerId,
        question.voteCount,
        JSON.stringify(question.votes),
        question.createdAt,
        question.updatedAt,
      ],
    );
    return result[0].id_question;
  }

  async findById(subjectId: number, questionId: number): Promise<ForumQuestion | null> {
    const rows = await AppDataSource.query(
      `SELECT * FROM forum_question WHERE id_question = $1 AND id_subject = $2`,
      [questionId, subjectId],
    );
    if (rows.length === 0) return null;
    return this.mapToDomain(rows[0]);
  }

  async findBySubjectId(subjectId: number, statusFilter?: string): Promise<ForumQuestion[]> {
    let query = `SELECT * FROM forum_question WHERE id_subject = $1`;
    const params: unknown[] = [subjectId];

    if (statusFilter) {
      query += ` AND status = $${params.length + 1}`;
      params.push(statusFilter);
    }

    query += ` ORDER BY created_at DESC`;
    const rows = await AppDataSource.query(query, params);
    return rows.map((r: Record<string, unknown>) => this.mapToDomain(r));
  }

  async update(subjectId: number, questionId: number, data: Partial<ForumQuestion>): Promise<void> {
    const updates: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (data.title !== undefined) { updates.push(`title = $${paramIndex++}`); values.push(data.title); }
    if (data.body !== undefined) { updates.push(`body = $${paramIndex++}`); values.push(data.body); }
    if (data.status !== undefined) { updates.push(`status = $${paramIndex++}`); values.push(data.status); }
    if (data.acceptedAnswerId !== undefined) { updates.push(`accepted_answer_id = $${paramIndex++}`); values.push(data.acceptedAnswerId); }
    if (data.voteCount !== undefined) { updates.push(`vote_count = $${paramIndex++}`); values.push(data.voteCount); }
    if (data.votes !== undefined) { updates.push(`votes = $${paramIndex++}`); values.push(JSON.stringify(data.votes)); }

    if (updates.length === 0) return;

    updates.push(`updated_at = $${paramIndex++}`);
    values.push(new Date());

    values.push(questionId, subjectId);
    await AppDataSource.query(
      `UPDATE forum_question SET ${updates.join(', ')} WHERE id_question = $${paramIndex++} AND id_subject = $${paramIndex}`,
      values,
    );
  }

  private mapToDomain(row: Record<string, unknown>): ForumQuestion {
    return new ForumQuestion({
      id: row.id_question as number,
      title: row.title as string,
      body: row.body as string,
      authorId: row.author_id as number,
      authorName: row.author_name as string,
      subjectId: row.id_subject as number,
      status: (row.status as 'open' | 'resolved') || 'open',
      acceptedAnswerId: row.accepted_answer_id as number | null,
      voteCount: row.vote_count as number,
      votes: (row.votes ? JSON.parse(row.votes as string) : {}) as Record<string, 1 | -1>,
      createdAt: row.created_at as Date,
      updatedAt: row.updated_at as Date,
    });
  }
}
