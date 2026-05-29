import express, { Router } from 'express';
import { ResourceController } from '../controllers/resourceController';

export function createResourceRoutes(controller: ResourceController): Router {
  const router = express.Router();

  router.post('/:groupId/resources', controller.createResource);
  router.get('/:groupId/resources', controller.getGroupResources);
  router.get('/:groupId/resources/:resourceId', controller.getResourceById);
  router.put('/:groupId/resources/:resourceId', controller.updateResource);
  router.delete('/:groupId/resources/:resourceId', controller.deleteResource);
  router.post('/:groupId/resources/:resourceId/tags', controller.addTags);
  router.post('/:groupId/resources/:resourceId/rate', controller.rateResource);
  router.post('/:groupId/resources/:resourceId/comments', controller.commentResource);

  return router;
}

export default createResourceRoutes;
