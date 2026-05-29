import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { TokenBlacklist, AppDataSource } from '@uniconnect/database';

export interface DecodedUser {
  id_user: number;
  full_name: string;
  email: string;
  [key: string]: unknown;
}

export interface AuthenticatedRequest {
  cookies?: {
    uniconnect_token?: string;
    [key: string]: string | undefined;
  };
  user?: DecodedUser;
}

const blacklistRepo = AppDataSource.getRepository(TokenBlacklist);

export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  let token = req.cookies?.uniconnect_token;

  if (!token) {
    const authHeader = (req.headers?.authorization || req.headers?.Authorization) as string | undefined;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split('Bearer ')[1];
    }
  }

  if (!token) {
    return res.status(401).json({
      error: 'No autenticado',
      code: 'NO_TOKEN',
      message: 'No se proveyó un token de sesión'
    });
  }

  // Verificar si el token está en blacklist
  const blacklisted = await blacklistRepo.findOne({
    where: { token },
  });
  if (blacklisted) {
    return res.status(401).json({
      error: 'Sesión revocada',
      code: 'TOKEN_REVOKED',
      message: 'La sesión ha sido cerrada'
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || '') as DecodedUser;
    (req as Request & { user?: DecodedUser }).user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      error: 'Token inválido o expirado',
      code: 'INVALID_TOKEN',
      message: 'La sesión ha expirado o el token es incorrecto'
    });
  }
};
