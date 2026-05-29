import {
  IResourceRepository,
  IGroupMemberRepository,
} from '../../../domain/repositories';

export class GetGroupResources {
  private resourceRepo: IResourceRepository;
  private groupMemberRepo: IGroupMemberRepository;

  constructor(
    resourceRepo: IResourceRepository,
    groupMemberRepo: IGroupMemberRepository
  ) {
    this.resourceRepo = resourceRepo;
    this.groupMemberRepo = groupMemberRepo;
  }

  async execute(
    groupId: number,
    userId: number,
    filters?: { type?: 'link' | 'file' | 'note' }
  ): Promise<Record<string, unknown>[]> {
    const member = await this.groupMemberRepo.findByGroupAndUser(groupId, userId);
    if (!member) {
      throw new Error('NOT_A_MEMBER');
    }

    return this.resourceRepo.findByGroupId(groupId, filters);
  }
}
export default GetGroupResources;
