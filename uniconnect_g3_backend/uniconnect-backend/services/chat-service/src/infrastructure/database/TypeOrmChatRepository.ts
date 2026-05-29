import { AppDataSource } from '@uniconnect/database';
import { Group, Membership } from '@uniconnect/database';
import { IChatRepository } from '../../domain/repositories';

export class TypeOrmChatRepository implements IChatRepository {
  async findById(chatId: number): Promise<{ id: number; participants: number[]; lastMessage?: string } | null> {
    const groupRepo = AppDataSource.getRepository(Group);
    const membershipRepo = AppDataSource.getRepository(Membership);

    const group = await groupRepo.findOne({ where: { id_group: chatId, is_direct_message: true } });
    if (!group) return null;

    const memberships = await membershipRepo.find({ where: { id_group: chatId } });
    const participants = memberships.map((m) => m.id_user).filter((id): id is number => id !== null);

    return {
      id: group.id_group,
      participants,
      lastMessage: undefined,
    };
  }

  async findOrCreateBetween(userA: number, userB: number): Promise<number> {
    const groupRepo = AppDataSource.getRepository(Group);
    const membershipRepo = AppDataSource.getRepository(Membership);

    const membershipsA = await membershipRepo.find({ where: { id_user: userA } });
    for (const m of membershipsA) {
      if (!m.id_group) continue;
      const group = await groupRepo.findOne({ where: { id_group: m.id_group, is_direct_message: true } });
      if (!group) continue;
      const otherMember = await membershipRepo.findOne({ where: { id_group: m.id_group, id_user: userB } });
      if (otherMember) {
        return group.id_group;
      }
    }

    const newGroup = groupRepo.create({
      is_direct_message: true,
      owner_id: userA,
    });
    const savedGroup = await groupRepo.save(newGroup);

    await membershipRepo.save(membershipRepo.create({ id_group: savedGroup.id_group, id_user: userA, is_admin: false, joined_at: new Date() }));
    await membershipRepo.save(membershipRepo.create({ id_group: savedGroup.id_group, id_user: userB, is_admin: false, joined_at: new Date() }));

    return savedGroup.id_group;
  }

  async findByUserId(userId: number): Promise<Array<{ id: number; participants: number[]; lastMessage?: string }>> {
    const membershipRepo = AppDataSource.getRepository(Membership);
    const groupRepo = AppDataSource.getRepository(Group);

    const memberships = await membershipRepo.find({ where: { id_user: userId } });
    const results: Array<{ id: number; participants: number[]; lastMessage?: string }> = [];

    for (const m of memberships) {
      if (!m.id_group) continue;
      const group = await groupRepo.findOne({ where: { id_group: m.id_group, is_direct_message: true } });
      if (!group) continue;

      const allMembers = await membershipRepo.find({ where: { id_group: m.id_group } });
      const participants = allMembers.map((mem) => mem.id_user).filter((id): id is number => id !== null);

      results.push({ id: group.id_group, participants });
    }

    return results;
  }

  async updateLastMessage(chatId: number, text: string): Promise<void> {
    void chatId;
    void text;
  }
}
