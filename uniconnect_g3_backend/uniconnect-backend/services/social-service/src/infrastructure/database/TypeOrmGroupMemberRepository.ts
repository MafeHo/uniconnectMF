import { AppDataSource } from '@uniconnect/database';
import { Membership } from '@uniconnect/database';
import { GroupMember } from '../../domain/GroupMember';

export class TypeOrmGroupMemberRepository {
  private repo = AppDataSource.getRepository(Membership);

  async findByGroupId(groupId: number): Promise<GroupMember[]> {
    const memberships = await this.repo.find({
      where: { id_group: groupId },
    });
    return memberships.map((m) => this.mapToDomain(m));
  }

  async findByUserId(userId: number, role?: string): Promise<GroupMember[]> {
    const where: Record<string, unknown> = { id_user: userId };
    if (role) {
      where.is_admin = role === 'admin';
    }
    const memberships = await this.repo.find({ where });
    return memberships.map((m) => this.mapToDomain(m));
  }

  async findByGroupAndUser(groupId: number, userId: number): Promise<GroupMember | null> {
    const membership = await this.repo.findOne({
      where: { id_group: groupId, id_user: userId },
    });
    if (!membership) return null;
    return this.mapToDomain(membership);
  }

  async add(memberData: Partial<GroupMember>): Promise<void> {
    const entity = this.repo.create({
      id_group: memberData.groupId,
      id_user: memberData.userId,
      is_admin: memberData.role === 'admin',
      joined_at: memberData.joinedAt || new Date(),
    });
    await this.repo.save(entity);
  }

  async remove(groupId: number, userId: number): Promise<boolean> {
    const result = await this.repo.delete({ id_group: groupId, id_user: userId });
    return (result.affected ?? 0) > 0;
  }

  async updateRole(groupId: number, userId: number, newRole: string): Promise<boolean> {
    const result = await this.repo.update(
      { id_group: groupId, id_user: userId },
      { is_admin: newRole === 'admin' },
    );
    return (result.affected ?? 0) > 0;
  }

  private mapToDomain(entity: Membership): GroupMember {
    return new GroupMember({
      groupId: entity.id_group || 0,
      userId: entity.id_user || 0,
      role: entity.is_admin ? 'admin' : 'student',
      joinedAt: entity.joined_at,
    });
  }
}
