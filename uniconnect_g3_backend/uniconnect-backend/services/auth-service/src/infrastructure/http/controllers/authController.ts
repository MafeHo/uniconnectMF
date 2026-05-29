import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { User, TokenBlacklist, AppDataSource } from '@uniconnect/database';
import { TypeOrmUserRepository } from '../../../repositories/TypeOrmUserRepository';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';

import { LoginRequestSchema, RegisterRequestSchema } from '@uniconnect/api-types/dist/schemas/auth.schema';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-change-in-production';
const JWT_EXPIRES_IN = (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'];
const BCRYPT_ROUNDS = 10;

// Helper: sign JWT and set cookie
function signAndRespond(res: Response, user: User) {
  const token = jwt.sign(
    { id_user: user.id_user, email: user.email, full_name: user.full_name },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  res.cookie('uniconnect_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return res.json({
    user: {
      id_user: user.id_user,
      full_name: user.full_name,
      email: user.email,
      picture: user.picture,
    },
    token,
  });
}

export class AuthController {
  private userRepo: TypeOrmUserRepository;

  constructor() {
    this.userRepo = new TypeOrmUserRepository();
  }

  async checkSession(req: AuthenticatedRequest, res: Response) {
    const userId = (req.user as any)?.id_user;
    if (!userId) {
      return res.status(401).json({ error: 'No autenticado' });
    }
    const user = await this.userRepo.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    res.json({
      id_user: user.id_user,
      full_name: user.full_name,
      email: user.email,
      picture: user.picture,
      onboarding_completed: user.onboarding_completed,
    });
  }

  async login(req: Request, res: Response) {
    const validatedData = LoginRequestSchema.parse(req.body);

    const user = await this.userRepo.findByEmail(validatedData.email);
    if (!user || !user.password_hash) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const isPasswordValid = await bcrypt.compare(validatedData.password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    return signAndRespond(res, user);
  }

  async register(req: Request, res: Response) {
    const validatedData = RegisterRequestSchema.parse(req.body);

    const allowedDomains = (process.env.ALLOWED_DOMAINS || 'ucaldas.edu.co').split(',').map(d => d.trim());
    const isAllowed = allowedDomains.some(domain => validatedData.email.endsWith(`@${domain}`));
    if (!isAllowed) {
      return res.status(400).json({ error: 'Dominio de correo no permitido' });
    }

    const existingUser = await this.userRepo.findByEmail(validatedData.email);
    if (existingUser) {
      return res.status(400).json({ error: 'El correo electrónico ya está registrado' });
    }

    const passwordHash = await bcrypt.hash(validatedData.password, BCRYPT_ROUNDS);

    const user = await this.userRepo.create({
      full_name: validatedData.displayName,
      email: validatedData.email,
      password_hash: passwordHash,
      id_role: 2, // role 'student' por defecto
    });

    return signAndRespond(res, user);
  }

  async logout(req: Request, res: Response) {
    const token =
      (req.cookies as any)?.uniconnect_token ||
      req.headers.authorization?.split('Bearer ')[1];

    if (!token) {
      return res.status(400).json({ error: 'No token provided' });
    }

    try {
      const decoded = jwt.decode(token) as { exp?: number; id_user?: number } | null;
      if (!decoded?.exp) {
        return res.status(400).json({ error: 'Token inválido' });
      }

      const blacklistRepo = AppDataSource.getRepository(TokenBlacklist);
      await blacklistRepo.save({
        token,
        user_id: decoded.id_user || 0,
        expires_at: new Date(decoded.exp * 1000),
      });

      res.clearCookie('uniconnect_token');
      return res.json({ message: 'Logout exitoso' });
    } catch {
      return res.status(400).json({ error: 'Token inválido' });
    }
  }
}
