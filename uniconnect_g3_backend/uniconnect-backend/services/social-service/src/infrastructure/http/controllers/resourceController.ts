import { Request, Response } from 'express';
import { asyncHandler } from '../middlewares/errorMiddleware';
import { SocialSchemas } from '@uniconnect/api-types';

interface UseCase {
  execute(...args: any[]): Promise<any>;
}

export interface ResourceUseCases {
  createResource: UseCase;
  getGroupResources: UseCase;
  updateResource: UseCase;
  deleteResource: UseCase;
  addTags: UseCase;
  rateResource: UseCase;
  commentResource: UseCase;
}

export class ResourceController {
  private createResourceUC: UseCase;
  private getGroupResourcesUC: UseCase;
  private updateResourceUC: UseCase;
  private deleteResourceUC: UseCase;
  private addTagsUC: UseCase;
  private rateResourceUC: UseCase;
  private commentResourceUC: UseCase;

  constructor(useCases: ResourceUseCases) {
    this.createResourceUC = useCases.createResource;
    this.getGroupResourcesUC = useCases.getGroupResources;
    this.updateResourceUC = useCases.updateResource;
    this.deleteResourceUC = useCases.deleteResource;
    this.addTagsUC = useCases.addTags;
    this.rateResourceUC = useCases.rateResource;
    this.commentResourceUC = useCases.commentResource;
  }

  createResource = asyncHandler(async (req: Request, res: Response) => {
    const data = SocialSchemas.CreateResourceRequestSchema.parse(req.body);
    const { groupId } = req.params;
    const result = await this.createResourceUC.execute(groupId, data.uploaderId, data);
    res.status(201).json(result);
  });

  getGroupResources = asyncHandler(async (req: Request, res: Response) => {
    const { groupId } = req.params;
    const query = SocialSchemas.ResourceFilterQuerySchema.parse(req.query);
    const resources = await this.getGroupResourcesUC.execute(groupId, query.userId, { type: query.type });
    res.json(resources);
  });

  getResourceById = asyncHandler(async (req: Request, res: Response) => {
    const { groupId, resourceId } = SocialSchemas.ResourceParamsSchema.parse(req.params);
    const userId = req.query.userId as string;
    if (!userId) {
      res.status(400).json({ error: 'El query parameter userId es requerido.' });
      return;
    }
    const resources = await this.getGroupResourcesUC.execute(groupId, userId);
    const resource = resources.find((r: any) => r.id === resourceId);
    if (!resource) {
      res.status(404).json({ error: 'RESOURCE_NOT_FOUND' });
      return;
    }
    res.json(resource);
  });

  updateResource = asyncHandler(async (req: Request, res: Response) => {
    const { groupId, resourceId } = SocialSchemas.ResourceParamsSchema.parse(req.params);
    const data = SocialSchemas.UpdateResourceRequestSchema.parse(req.body);
    const result = await this.updateResourceUC.execute(groupId, resourceId, data.userId, data);
    res.json(result);
  });

  deleteResource = asyncHandler(async (req: Request, res: Response) => {
    const { groupId, resourceId } = SocialSchemas.ResourceParamsSchema.parse(req.params);
    const { userId } = req.body;
    if (!userId) {
      res.status(400).json({ error: 'El userId es requerido en el cuerpo de la solicitud.' });
      return;
    }
    const result = await this.deleteResourceUC.execute(groupId, resourceId, userId);
    res.json(result);
  });

  addTags = asyncHandler(async (req: Request, res: Response) => {
    const { groupId, resourceId } = SocialSchemas.ResourceParamsSchema.parse(req.params);
    const data = SocialSchemas.AddTagsRequestSchema.parse(req.body);
    const result = await this.addTagsUC.execute(groupId, resourceId, data.userId, data.tags);
    res.json(result);
  });

  rateResource = asyncHandler(async (req: Request, res: Response) => {
    const { groupId, resourceId } = SocialSchemas.ResourceParamsSchema.parse(req.params);
    const data = SocialSchemas.RateResourceRequestSchema.parse(req.body);
    const result = await this.rateResourceUC.execute(groupId, resourceId, data.userId, data.score);
    res.json(result);
  });

  commentResource = asyncHandler(async (req: Request, res: Response) => {
    const { groupId, resourceId } = SocialSchemas.ResourceParamsSchema.parse(req.params);
    const data = SocialSchemas.CommentResourceRequestSchema.parse(req.body);
    const result = await this.commentResourceUC.execute(groupId, resourceId, data.userId, data.userName, data.text);
    res.json(result);
  });
}

export default ResourceController;
