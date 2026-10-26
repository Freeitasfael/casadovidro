import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import prisma from '../config/database';

export interface AuthRequest extends Request {
  adminId?: string;
  admin?: {
    id: string;
    email: string;
    name: string;
  };
}

export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    const cookieToken = req.cookies?.token;
    
    const token = authHeader?.startsWith('Bearer ') 
      ? authHeader.slice(7) 
      : cookieToken;

    if (!token) {
      return res.status(401).json({ error: 'Token de autenticação não fornecido' });
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as { adminId: string };
    
    // Verify session exists and is valid
    const session = await prisma.session.findFirst({
      where: {
        token,
        adminId: decoded.adminId,
        expiresAt: { gt: new Date() },
      },
      include: {
        admin: {
          select: { id: true, email: true, name: true },
        },
      },
    });

    if (!session) {
      return res.status(401).json({ error: 'Sessão inválida ou expirada' });
    }

    req.adminId = decoded.adminId;
    req.admin = session.admin;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token inválido' });
  }
};
