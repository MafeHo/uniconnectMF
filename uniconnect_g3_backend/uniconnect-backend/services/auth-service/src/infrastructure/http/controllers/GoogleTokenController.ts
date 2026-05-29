import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import { z } from 'zod';
import { User, AppDataSource } from '@uniconnect/database';
import { TypeOrmUserRepository } from '../../../repositories/TypeOrmUserRepository';
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-change-in-production';
const JWT_EXPIRES_IN = (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'];

const IdTokenRequestSchema = z.object({
  idToken: z.string().min(1, 'El idToken de Google es requerido'),
});

const OnboardingCompleteSchema = z.object({
  onboarding_completed: z.literal(true),
});

export class GoogleTokenController {
  private userRepo: TypeOrmUserRepository;

  constructor() {
    this.userRepo = new TypeOrmUserRepository();
  }

  async exchangeIdToken(req: Request, res: Response) {
    try {
      const { idToken } = IdTokenRequestSchema.parse(req.body);

      // 1. Verify idToken with Google's tokeninfo endpoint
      const verifyResponse = await axios.get(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`
      );

      const googlePayload = verifyResponse.data;

      // 2. Verify audience matches our client ID
      if (googlePayload.aud !== process.env.GOOGLE_CLIENT_ID) {
        return res.status(401).json({ error: true, message: 'Token inválido: audiencia incorrecta' });
      }

      if (!googlePayload.email_verified) {
        return res.status(400).json({ error: true, message: 'Correo electrónico no verificado por Google' });
      }

      const email: string = googlePayload.email;

      // 3. Validate domain
      const allowedDomains = (process.env.ALLOWED_DOMAINS || 'ucaldas.edu.co').split(',').map(d => d.trim());
      const isAllowed = allowedDomains.some(domain => email.endsWith(`@${domain}`));
      if (!isAllowed) {
        return res.status(400).json({ error: true, message: 'Dominio no permitido' });
      }

      // 4. Find or create user
      const googleSub: string = googlePayload.sub;
      let user = await this.userRepo.findByGoogleSub(googleSub);

      const isNewUser = !user;

      if (!user) {
        user = await this.userRepo.create({
          full_name: googlePayload.name || '',
          email,
          google_sub: googleSub,
          picture: googlePayload.picture || null,
          id_role: 2,
        } as Partial<User>);
      }

      // 5. Sign JWT
      const token = jwt.sign(
        { id_user: user.id_user, email: user.email, full_name: user.full_name },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
      );

      // 6. Determine if onboarding is required
      const onboardingRequired = isNewUser || !user.onboarding_completed;

      // 7. Return JSON response
      return res.json({
        token,
        user: {
          id_user: user.id_user,
          full_name: user.full_name,
          email: user.email,
          picture: user.picture,
          onboarding_completed: user.onboarding_completed,
        },
        onboarding_required: onboardingRequired,
      });
    } catch (error: unknown) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          error: true,
          message: 'Datos de entrada inválidos',
          details: error.errors.map(e => ({ field: e.path.join('.'), message: e.message })),
        });
      }

      if (axios.isAxiosError(error)) {
        const status = error.response?.status || 500;
        const data = error.response?.data;
        const message = data?.error_description || data?.error || error.message || 'Error al comunicarse con Google';
        return res.status(status).json({ error: true, message });
      }

      console.error('[GoogleTokenController] Error:', error);
      return res.status(500).json({ error: true, message: 'Error interno del servidor' });
    }
  }

  async completeOnboarding(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id_user;
      if (!userId) {
        return res.status(401).json({ error: true, message: 'No autenticado' });
      }

      OnboardingCompleteSchema.parse(req.body);

      const user = await this.userRepo.update(userId, {
        onboarding_completed: true,
        first_login_at: new Date(),
      } as Partial<User>);

      return res.json({
        id_user: user.id_user,
        onboarding_completed: user.onboarding_completed,
      });
    } catch (error: unknown) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          error: true,
          message: 'Datos de entrada inválidos',
          details: error.errors.map(e => ({ field: e.path.join('.'), message: e.message })),
        });
      }
      console.error('[GoogleTokenController] Error:', error);
      return res.status(500).json({ error: true, message: 'Error interno del servidor' });
    }
  }
}
