import {
  IResourceRepository,
  IGroupMemberRepository,
} from '../../../domain/repositories';
import { RecursoBase } from '../../../domain/RecursoBase';
import { RecursoConComentarios } from '../../../domain/decorators/RecursoConComentarios';

export class CommentResource {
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
    resourceId: number,
    userId: number,
    userName: string,
    text: string
  ): Promise<Record<string, unknown>> {
    const member = await this.groupMemberRepo.findByGroupAndUser(groupId, userId);
    if (!member) {
      throw new Error('NOT_A_MEMBER');
    }

    const existing = await this.resourceRepo.findById(groupId, resourceId);
    if (!existing) {
      throw new Error('RESOURCE_NOT_FOUND');
    }

    const baseRecurso = new RecursoBase({
      id: existing.id as number,
      groupId: existing.groupId as number,
      title: existing.title as string,
      description: existing.description as string,
      url: existing.url as string,
      type: existing.type as any,
      uploaderId: existing.uploaderId as number,
      uploaderName: existing.uploaderName as string,
      openGraph: existing.openGraph as any,
      tags: existing.tags as string[],
      ratings: existing.ratings as any,
      averageRating: existing.averageRating as number,
      comments: existing.comments as any,
      createdAt: existing.createdAt,
      updatedAt: existing.updatedAt,
    });

    const comment = {
      userId: String(userId),
      userName,
      text,
      createdAt: new Date().toISOString(),
    };

    const recursoDecorado = new RecursoConComentarios(baseRecurso, comment);
    const metadata = recursoDecorado.getMetadata();

    await this.resourceRepo.update(groupId, resourceId, {
      comments: metadata.comments,
    });

    return {
      success: true,
      comment,
      totalComments: (metadata.comments as any[]).length,
    };
  }
}
export default CommentResource;
