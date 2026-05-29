import { IGroupMemberRepository, IGroupRepository } from '../../../domain/repositories';
import { ISubject, GroupEvents } from '../../../domain/observer/ISubject';

export class TransferAdmin {
  private groupMemberRepo: IGroupMemberRepository;
  private groupRepo: IGroupRepository;
  private subject: ISubject;

  constructor(
    groupMemberRepo: IGroupMemberRepository,
    groupRepo: IGroupRepository,
    subject: ISubject
  ) {
    this.groupMemberRepo = groupMemberRepo;
    this.groupRepo = groupRepo;
    this.subject = subject;
  }

  async execute(groupId: number, adminId: number, newAdminId: number): Promise<any> {
    if (!adminId || !newAdminId) {
      throw new Error('MISSING_FIELDS');
    }

    const group = await this.groupRepo.findById(groupId);
    if (!group) {
      throw new Error('GROUP_NOT_FOUND');
    }

    const currentAdmin = await this.groupMemberRepo.findByGroupAndUser(groupId, adminId);
    if (!currentAdmin || currentAdmin.role !== 'admin') {
      throw new Error('NOT_AUTHORIZED');
    }

    const newAdmin = await this.groupMemberRepo.findByGroupAndUser(groupId, newAdminId);
    if (!newAdmin) {
      throw new Error('NEW_ADMIN_NOT_FOUND');
    }

    await this.groupRepo.updateCreatorId(groupId, newAdminId);
    await this.groupMemberRepo.updateRole(groupId, newAdminId, 'admin');
    await this.groupMemberRepo.remove(groupId, adminId);

    if (this.subject) {
      this.subject.notify(GroupEvents.TRANSFERENCIA_ADMIN, {
        targetUserId: newAdminId,
        groupId,
        groupName: group.name,
      });
    }

    return { success: true };
  }
}
export default TransferAdmin;
