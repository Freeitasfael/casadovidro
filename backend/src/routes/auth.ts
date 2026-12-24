import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/database';
import { env } from '../config/env';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email e senha são obrigatórios' });
    }

    let admin = await prisma.admin.findUnique({ where: { email } });
    if (!admin) {
      const adminCount = await prisma.admin.count().catch(() => 0);
      if (adminCount === 0 && email === 'admin@vidracaria.com') {
        const passwordHash = await bcrypt.hash(env.ADMIN_INITIAL_PASSWORD, 10);
        admin = await prisma.admin.create({
          data: {
            email: 'admin@vidracaria.com',
            name: 'Administrador Casa do Vidro',
            passwordHash,
          },
        });
      } else {
        return res.status(401).json({ error: 'Credenciais inválidas' });
      }
    }

    const isValid = await bcrypt.compare(password, admin.passwordHash);
    if (!isValid) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    // Generate token
    const token = jwt.sign({ adminId: admin.id }, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRY as any,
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
    const token = req.headers.authorization?.slice(7) || req.cookies?.token;
    if (token) {
      await prisma.session.deleteMany({ where: { token } });
    }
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

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Senhas são obrigatórias' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'A nova senha deve ter pelo menos 8 caracteres' });
    }

    const admin = await prisma.admin.findUnique({ where: { id: req.adminId } });
    if (!admin) return res.status(404).json({ error: 'Admin não encontrado' });

    const isValid = await bcrypt.compare(currentPassword, admin.passwordHash);
    if (!isValid) return res.status(401).json({ error: 'Senha atual incorreta' });

    const hash = await bcrypt.hash(newPassword, 12);
    await prisma.admin.update({
      where: { id: req.adminId },
      data: { passwordHash: hash },
    });

    return res.json({ message: 'Senha atualizada com sucesso' });
  } catch (error) {
    return res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

export default router;
