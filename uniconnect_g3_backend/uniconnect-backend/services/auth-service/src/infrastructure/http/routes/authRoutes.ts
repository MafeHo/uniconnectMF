import express, { Router, Request, Response } from 'express';
import passport from 'passport';
import { verifyJwtCookie } from '../middlewares/verifyJwtCookie';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { AuthController } from '../controllers/authController';
import { asyncHandler } from '../middlewares/errorMiddleware';

interface PassportUser {
  user: {
    id_user: number;
    full_name: string;
    email: string;
    onboarding_completed: boolean;
  };
  token: string;
}

export function createAuthRoutes(authController: AuthController): Router {
  const router = express.Router();
  const frontendUrl = process.env.FRONTEND_URL;

  // Iniciar flujo OAuth
  router.get('/google', (req, res, next) => {
    const redirectTarget = req.query.redirect as string | undefined;
    passport.authenticate('google', {
      scope: ['profile', 'email'],
      state: redirectTarget,
      prompt: 'select_account'
    })(req, res, next);
  });

  // Callback de Google
  router.get('/google/callback', (req, res, next) => {
    passport.authenticate('google', { session: false }, (err: Error | null, result: PassportUser | false | null, _info: unknown) => {
      const state = req.query.state as string | undefined;
      const targetUrl = state && state !== 'web' ? state : frontendUrl;

      if (err || !result) {
        console.error('[AuthRoutes] OAuth callback error:', { err: err?.message || err, hasResult: !!result, resultValue: result });
        const errorType = result === false ? 'domain_not_allowed' : 'auth_failed';
        return res.redirect(`${targetUrl}/auth/callback?error=${errorType}`);
      }

      const { user, token } = result;

      const onboardingCompleted = user.onboarding_completed ? 'true' : 'false';

      if (state === 'web') {
        res.cookie('uniconnect_token', token, {
          httpOnly: true,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
          maxAge: 7 * 24 * 60 * 60 * 1000
        });
      }

      res.redirect(`${targetUrl}/auth/callback?token=${token}&name=${encodeURIComponent(user.full_name)}&email=${encodeURIComponent(user.email)}&id_user=${encodeURIComponent(String(user.id_user))}&onboarding_completed=${onboardingCompleted}`);
    })(req, res, next);
  });

  router.get('/me', verifyJwtCookie, asyncHandler((req: Request, res: Response) => authController.checkSession(req as AuthenticatedRequest, res)));

  router.post('/logout', asyncHandler((req: Request, res: Response) => authController.logout(req, res)));

  // Rutas de autenticación email/password
  router.post('/login', asyncHandler((req: Request, res: Response) => authController.login(req, res)));
  router.post('/register', asyncHandler((req: Request, res: Response) => authController.register(req, res)));

  return router;
}
