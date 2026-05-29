import {
  IGroupMemberRepository,
  IGroupRepository,
} from '../../../domain/repositories';
import { ISubject, GroupEvents } from '../../../domain/observer/ISubject';

export class UpdateAvailability {
  private groupMemberRepo: IGroupMemberRepository;
  private groupRepo: IGroupRepository;
  private studyGroupSubject: ISubject;

  constructor(
    groupMemberRepo: IGroupMemberRepository,
    groupRepo: IGroupRepository,
    studyGroupSubject: ISubject
  ) {
    this.groupMemberRepo = groupMemberRepo;
    this.groupRepo = groupRepo;
    this.studyGroupSubject = studyGroupSubject;
  }

  async execute(
    groupId: number,
    userId: number,
    availability: string[]
  ): Promise<{ success: boolean; availability: string[] }> {
    const member = await this.groupMemberRepo.findByGroupAndUser(groupId, userId);
    if (!member) {
      throw new Error('Solo los miembros del grupo pueden actualizar su disponibilidad.');
    }

    const group = await this.groupRepo.findById(groupId);
    if (!group) {
      throw new Error('El grupo especificado no existe.');
    }

    if (group.creatorId && group.creatorId !== userId) {
      this.studyGroupSubject.notify(GroupEvents.DISPONIBILIDAD_ACTUALIZADA, {
        groupId,
        groupName: group.name,
        targetUserId: group.creatorId,
        userName: member.userName || 'Un compañero',
      });
    }

    return {
      success: true,
      availability,
    };
  }
}
export default UpdateAvailability;
