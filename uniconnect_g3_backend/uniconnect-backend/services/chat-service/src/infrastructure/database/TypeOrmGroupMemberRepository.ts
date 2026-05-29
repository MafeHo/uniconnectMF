import { AppDataSource } from '@uniconnect/database';
import { Membership, User } from '@uniconnect/database';
import { IGroupMemberRepository, User as UserDomain } from '../../domain/repositories';

export class TypeOrmGroupMemberRepository implements IGroupMemberRepository {
  async getGroupMembersWithNames(groupId: number): Promise<UserDomain[]> {
    const membershipRepo = AppDataSource.getRepository(Membership);
    const userRepo = AppDataSource.getRepository(User);

    const memberships = await membershipRepo.find({ where: { id_group: groupId } });
    const userIds = memberships.map((m) => m.id_user).filter((id): id is number => id !== null);

    if (userIds.length === 0) return [];

    const users = await userRepo.findByIds(userIds);
    return users.map((u) => ({
      id: String(u.id_user),
      name: u.full_name || u.email || 'Unknown',
      displayName: u.full_name || undefined,
      email: u.email || undefined,
    }));
  }

  async isMember(groupId: number, userId: number): Promise<boolean> {
    const membershipRepo = AppDataSource.getRepository(Membership);
    const membership = await membershipRepo.findOne({ where: { id_group: groupId, id_user: userId } });
    return membership !== null;
  }

  async getGroupsByUserId(userId: number): Promise<number[]> {
    const membershipRepo = AppDataSource.getRepository(Membership);
    const memberships = await membershipRepo.find({ where: { id_user: userId } });
    return memberships.map((m) => m.id_group).filter((id): id is number => id !== null);
  }
}
