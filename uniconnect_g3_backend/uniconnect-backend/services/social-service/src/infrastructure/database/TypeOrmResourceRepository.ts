import { AppDataSource } from '@uniconnect/database';

export class TypeOrmResourceRepository {
  async create(groupId: number, data: Record<string, unknown>): Promise<number> {
    const result = await AppDataSource.query(
      `INSERT INTO resource (id_group, type, title, url, description, uploaded_by, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id_resource`,
      [
        groupId,
        data.type || 'file',
        data.title || '',
        data.url || '',
        data.description || '',
        data.uploadedBy || null,
        new Date(),
        new Date(),
      ],
    );
    return result[0].id_resource;
  }

  async findById(groupId: number, resourceId: number): Promise<Record<string, unknown> | null> {
    const rows = await AppDataSource.query(
      `SELECT * FROM resource WHERE id_resource = $1 AND id_group = $2`,
      [resourceId, groupId],
    );
    if (rows.length === 0) return null;
    return this.mapRow(rows[0]);
  }

  async findByGroupId(groupId: number, filters?: { type?: string }): Promise<Record<string, unknown>[]> {
    let query = `SELECT * FROM resource WHERE id_group = $1`;
    const params: unknown[] = [groupId];

    if (filters?.type) {
      query += ` AND type = $${params.length + 1}`;
      params.push(filters.type);
    }

    query += ` ORDER BY created_at DESC`;
    const rows = await AppDataSource.query(query, params);
    return rows.map((r: Record<string, unknown>) => this.mapRow(r));
  }

  async update(groupId: number, resourceId: number, data: Partial<Record<string, unknown>>): Promise<void> {
    const updates: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (data.type !== undefined) { updates.push(`type = $${paramIndex++}`); values.push(data.type); }
    if (data.title !== undefined) { updates.push(`title = $${paramIndex++}`); values.push(data.title); }
    if (data.url !== undefined) { updates.push(`url = $${paramIndex++}`); values.push(data.url); }
    if (data.description !== undefined) { updates.push(`description = $${paramIndex++}`); values.push(data.description); }

    if (updates.length === 0) return;

    updates.push(`updated_at = $${paramIndex++}`);
    values.push(new Date());

    values.push(resourceId, groupId);
    await AppDataSource.query(
      `UPDATE resource SET ${updates.join(', ')} WHERE id_resource = $${paramIndex++} AND id_group = $${paramIndex}`,
      values,
    );
  }

  async delete(groupId: number, resourceId: number): Promise<void> {
    await AppDataSource.query(
      `DELETE FROM resource WHERE id_resource = $1 AND id_group = $2`,
      [resourceId, groupId],
    );
  }

  private mapRow(row: Record<string, unknown>): Record<string, unknown> {
    return {
      id: row.id_resource,
      groupId: row.id_group,
      type: row.type,
      title: row.title,
      url: row.url,
      description: row.description,
      uploadedBy: row.uploaded_by,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
