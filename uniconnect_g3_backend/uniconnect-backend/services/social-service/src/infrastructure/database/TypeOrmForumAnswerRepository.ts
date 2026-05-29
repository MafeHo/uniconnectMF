import { AppDataSource } from '@uniconnect/database';
import { ForumAnswer } from '../../domain/ForumAnswer';

export class TypeOrmForumAnswerRepository {
  async create(subjectId: number, questionId: number, answer: ForumAnswer): Promise<number> {
    const result = await AppDataSource.query(
      `INSERT INTO forum_answer (id_subject, id_question, body, author_id, author_name, is_accepted, vote_count, votes, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id_answer`,
      [
        subjectId,
        questionId,
        answer.body,
        answer.authorId,
        answer.authorName,
        answer.isAccepted,
        answer.voteCount,
        JSON.stringify(answer.votes),
        answer.createdAt,
        answer.updatedAt,
      ],
    );
    return result[0].id_answer;
  }

  async findByQuestionId(subjectId: number, questionId: number): Promise<ForumAnswer[]> {
    const rows = await AppDataSource.query(
      `SELECT * FROM forum_answer WHERE id_question = $1 AND id_subject = $2 ORDER BY created_at ASC`,
      [questionId, subjectId],
    );
    return rows.map((r: Record<string, unknown>) => this.mapToDomain(r));
  }

  async findById(subjectId: number, questionId: number, answerId: number): Promise<ForumAnswer | null> {
    const rows = await AppDataSource.query(
      `SELECT * FROM forum_answer WHERE id_answer = $1 AND id_question = $2 AND id_subject = $3`,
      [answerId, questionId, subjectId],
    );
    if (rows.length === 0) return null;
    return this.mapToDomain(rows[0]);
  }

  async update(subjectId: number, questionId: number, answerId: number, data: Partial<ForumAnswer>): Promise<void> {
    const updates: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (data.body !== undefined) { updates.push(`body = $${paramIndex++}`); values.push(data.body); }
    if (data.isAccepted !== undefined) { updates.push(`is_accepted = $${paramIndex++}`); values.push(data.isAccepted); }
    if (data.voteCount !== undefined) { updates.push(`vote_count = $${paramIndex++}`); values.push(data.voteCount); }
    if (data.votes !== undefined) { updates.push(`votes = $${paramIndex++}`); values.push(JSON.stringify(data.votes)); }

    if (updates.length === 0) return;

    updates.push(`updated_at = $${paramIndex++}`);
    values.push(new Date());

    values.push(answerId, questionId, subjectId);
    await AppDataSource.query(
      `UPDATE forum_answer SET ${updates.join(', ')} WHERE id_answer = $${paramIndex++} AND id_question = $${paramIndex++} AND id_subject = $${paramIndex}`,
      values,
    );
  }

  private mapToDomain(row: Record<string, unknown>): ForumAnswer {
    return new ForumAnswer({
      id: row.id_answer as number,
      questionId: row.id_question as number,
      body: row.body as string,
      authorId: row.author_id as number,
      authorName: row.author_name as string,
      isAccepted: row.is_accepted as boolean,
      voteCount: row.vote_count as number,
      votes: (row.votes ? JSON.parse(row.votes as string) : {}) as Record<string, 1 | -1>,
      createdAt: row.created_at as Date,
      updatedAt: row.updated_at as Date,
    });
  }
}
