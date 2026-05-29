import express, { Router, Request, Response } from 'express';
import { GoogleTokenController } from '../controllers/GoogleTokenController';
import { authMiddleware } from '../middlewares/authMiddleware';
import { asyncHandler } from '../middlewares/errorMiddleware';

export function createGoogleTokenRoutes(controller: GoogleTokenController): Router {
  const router = express.Router();

  router.post('/google/token', asyncHandler((req: Request, res: Response) => controller.exchangeIdToken(req, res)));

  router.patch('/me/onboarding', authMiddleware, asyncHandler((req: Request, res: Response) => controller.completeOnboarding(req, res)));

  return router;
}
