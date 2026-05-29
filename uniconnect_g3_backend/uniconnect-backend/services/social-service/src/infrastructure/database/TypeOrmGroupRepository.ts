import { AppDataSource, Group as GroupEntity } from '@uniconnect/database';
import { Group } from '../../domain/Group';

export class TypeOrmGroupRepository {
  private repo = AppDataSource.getRepository(GroupEntity);

  async findById(groupId: number): Promise<Group | null> {
    const group = await this.repo.findOne({
      where: { id_group: groupId },
      relations: ['course'],
    });
    if (!group) return null;
    return this.mapToDomain(group);
  }

  async create(groupData: Partial<Group>): Promise<Group> {
    const entity = this.repo.create({
      name: groupData.name,
      description: groupData.description,
      id_course: groupData.subjectId,
      owner_id: groupData.creatorId,
      created_at: groupData.createdAt || new Date(),
    });
    const saved = await this.repo.save(entity);
    return this.mapToDomain(saved);
  }

  async update(groupId: number, data: Partial<Group>): Promise<Group | null> {
    const existing = await this.repo.findOne({ where: { id_group: groupId } });
    if (!existing) return null;

    if (data.name !== undefined) existing.name = data.name;
    if (data.description !== undefined) existing.description = data.description;
    if (data.subjectId !== undefined) existing.id_course = data.subjectId;
    if (data.creatorId !== undefined) existing.owner_id = data.creatorId;
    if (data.pendingAdminTransfer !== undefined) {
      const candidateId = data.pendingAdminTransfer?.candidateId;
      if (candidateId !== undefined) {
        existing.pending_owner_id = candidateId;
      }
    }

    const saved = await this.repo.save(existing);
    return this.mapToDomain(saved);
  }

  async delete(groupId: number): Promise<boolean> {
    const result = await this.repo.delete(groupId);
    return (result.affected ?? 0) > 0;
  }

  async findAll(): Promise<Group[]> {
    const groups = await this.repo.find({ relations: ['course'] });
    return groups.map((g) => this.mapToDomain(g));
  }

  async findByName(name: string): Promise<Group | null> {
    const group = await this.repo.findOne({
      where: { name },
      relations: ['course'],
    });
    if (!group) return null;
    return this.mapToDomain(group);
  }

  async updateCreatorId(groupId: number, newCreatorId: number): Promise<void> {
    await this.repo.update(groupId, { owner_id: newCreatorId });
  }

  async countBySubjectId(subjectId: number): Promise<number> {
    return this.repo.count({ where: { id_course: subjectId } });
  }

  private mapToDomain(entity: GroupEntity): Group {
    return new Group({
      id: entity.id_group,
      name: entity.name || '',
      subjectId: entity.id_course || 0,
      description: entity.description || '',
      creatorId: entity.owner_id || 0,
      createdAt: entity.created_at,
      updatedAt: entity.created_at,
      subjectName: entity.course?.name,
    });
  }
}
