import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import prisma from '../config/database';
import { env } from '../config/env';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { hashPassword, passwordProblem, revokeSessions } from '../services/user.service';

const router = Router();

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email e senha são obrigatórios' });
    }

    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email e senha inválidos' });
    }

    const admin = await prisma.admin.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (!admin) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    const isValid = await bcrypt.compare(password, admin.passwordHash);
    if (!isValid) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    if (!admin.active) {
      return res.status(403).json({ error: 'Seu acesso está desativado. Fale com o administrador.' });
    }

    // Generate token
    const token = jwt.sign({ adminId: admin.id }, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRY as any,
      jwtid: randomUUID(), // dois logins no mesmo segundo geram tokens diferentes
    });

    // Create session
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await prisma.session.create({
      data: {
        adminId: admin.id,
        token,
        expiresAt,
      },
    });

    await prisma.admin.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });

    // Set cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return res.json({
      token,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
        mustChangePassword: admin.mustChangePassword,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// POST /api/auth/logout
router.post('/logout', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.session.deleteMany({ where: { token: req.sessionToken } });
    res.clearCookie('token');
    return res.json({ message: 'Logout realizado com sucesso' });
  } catch (error) {
    return res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// GET /api/auth/me
router.get('/me', authMiddleware, async (req: AuthRequest, res: Response) => {
  return res.json({ admin: req.admin });
});

// PUT /api/auth/password
router.put('/password', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (typeof currentPassword !== 'string' || !currentPassword) {
      return res.status(400).json({ error: 'Informe a senha atual' });
    }
    const problem = passwordProblem(newPassword);
    if (problem) return res.status(400).json({ error: problem });

    const admin = await prisma.admin.findUnique({ where: { id: req.adminId } });
    if (!admin) return res.status(404).json({ error: 'Usuário não encontrado' });

    // 400 e não 401: o painel trata 401 como sessão expirada e desloga
    if (!(await bcrypt.compare(currentPassword, admin.passwordHash))) {
      return res.status(400).json({ error: 'Senha atual incorreta' });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ error: 'A nova senha precisa ser diferente da atual' });
    }

    await prisma.admin.update({
      where: { id: admin.id },
      data: { passwordHash: await hashPassword(newPassword), mustChangePassword: false },
    });
    // Desconecta os outros aparelhos e mantém este
    await revokeSessions(admin.id, req.app.get('io'), req.sessionToken);

    return res.json({ message: 'Senha atualizada com sucesso' });
  } catch (error) {
    return res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

export default router;
