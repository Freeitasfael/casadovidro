import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import prisma from '../config/database';

export interface AuthRequest extends Request {
  adminId?: string;
  sessionToken?: string;
  admin?: {
    id: string;
    email: string;
    name: string;
    role: string;
    mustChangePassword: boolean;
  };
}

// Sessão válida de um usuário ativo, ou null. Lança erro se o token for inválido.
export async function findActiveSession(token: string) {
  const decoded = jwt.verify(token, env.JWT_SECRET) as { adminId: string };
  return prisma.session.findFirst({
    where: {
      token,
      adminId: decoded.adminId,
      expiresAt: { gt: new Date() },
      admin: { active: true },
    },
    include: {
      admin: {
        select: { id: true, email: true, name: true, role: true, mustChangePassword: true },
      },
    },
  });
}

export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7)
      : req.cookies?.token;

    if (!token) {
      return res.status(401).json({ error: 'Token de autenticação não fornecido' });
    }

    const session = await findActiveSession(token);
    if (!session) {
      return res.status(401).json({ error: 'Sessão inválida ou expirada' });
    }

    // Senha provisória só dá acesso às rotas de /api/auth (ver perfil, trocar senha, sair)
    if (session.admin.mustChangePassword && req.baseUrl !== '/api/auth') {
      return res.status(403).json({
        error: 'Crie sua nova senha para continuar',
        code: 'PASSWORD_CHANGE_REQUIRED',
      });
    }

    req.adminId = session.adminId;
    req.sessionToken = token;
    req.admin = session.admin;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token inválido' });
  }
};

// Usar depois do authMiddleware
export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (req.admin?.role !== 'admin') {
    return res.status(403).json({ error: 'Somente administradores podem fazer isso' });
  }
  next();
};
