import { AppDataSource } from '@uniconnect/database';
import { GroupJoinRequest } from '@uniconnect/database';
import { GroupRequest } from '../../domain/repositories';

export class TypeOrmGroupRequestRepository {
  private repo = AppDataSource.getRepository(GroupJoinRequest);

  async createRequest(requestData: Partial<GroupRequest>): Promise<GroupRequest> {
    return this.create(requestData);
  }

  async create(requestData: Partial<GroupRequest>): Promise<GroupRequest> {
    const entity = this.repo.create({
      requester_id: requestData.userId || 0,
      id_group: requestData.groupId || 0,
      status: requestData.status || 'pending',
      requested_at: requestData.requestedAt instanceof Date ? requestData.requestedAt : new Date(),
    });
    const saved = await this.repo.save(entity);
    return this.mapToDomain(saved);
  }

  async findPendingByUserAndGroup(userId: number, groupId: number): Promise<GroupRequest | null> {
    const request = await this.repo.findOne({
      where: { requester_id: userId, id_group: groupId, status: 'pending' },
    });
    if (!request) return null;
    return this.mapToDomain(request);
  }

  async findPendingByGroup(groupId: number): Promise<GroupRequest[]> {
    const requests = await this.repo.find({
      where: { id_group: groupId, status: 'pending' },
    });
    return requests.map((r) => this.mapToDomain(r));
  }

  async findPendingByGroupId(groupId: number): Promise<GroupRequest[]> {
    return this.findPendingByGroup(groupId);
  }

  async updateStatus(groupId: number, userId: number, status: string): Promise<void> {
    await this.repo.update(
      { id_group: groupId, requester_id: userId, status: 'pending' },
      { status, responded_at: new Date() },
    );
  }

  async findById(requestId: number): Promise<GroupRequest | null> {
    const request = await this.repo.findOne({ where: { id_request: requestId } });
    if (!request) return null;
    return this.mapToDomain(request);
  }

  async deletePendingByUserId(userId: number): Promise<void> {
    await this.repo.delete({ requester_id: userId, status: 'pending' });
  }

  async deleteByUserAndGroup(groupId: number, userId: number): Promise<boolean> {
    const result = await this.repo.delete({ id_group: groupId, requester_id: userId });
    return (result.affected ?? 0) > 0;
  }

  async findByGroupAndUser(groupId: number, userId: number): Promise<GroupRequest | null> {
    const request = await this.repo.findOne({
      where: { id_group: groupId, requester_id: userId },
    });
    if (!request) return null;
    return this.mapToDomain(request);
  }

  private mapToDomain(entity: GroupJoinRequest): GroupRequest {
    return {
      id: entity.id_request,
      groupId: entity.id_group,
      userId: entity.requester_id,
      status: entity.status,
      requestedAt: entity.requested_at,
    };
  }
}
