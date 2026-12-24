import { Router, Response } from 'express';
import { Prisma } from '@prisma/client';
import prisma from '../config/database';
import { authMiddleware, requireAdmin, AuthRequest } from '../middleware/auth';
import {
  ROLES,
  hashPassword,
  normalizeEmail,
  passwordProblem,
  revokeSessions,
} from '../services/user.service';

const router = Router();
router.use(authMiddleware, requireAdmin);

const publicFields = {
  id: true,
  name: true,
  email: true,
  role: true,
  active: true,
  mustChangePassword: true,
  lastLoginAt: true,
  createdAt: true,
} as const;

function handleError(error: unknown, res: Response) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') return res.status(409).json({ error: 'Já existe um usuário com este e-mail' });
    if (error.code === 'P2025') return res.status(404).json({ error: 'Usuário não encontrado' });
  }
  console.error('Users error:', error);
  return res.status(500).json({ error: 'Erro interno do servidor' });
}

const validName = (name: unknown): name is string =>
  typeof name === 'string' && name.trim().length >= 2 && name.trim().length <= 100;

// GET /api/users
router.get('/', async (_req: AuthRequest, res: Response) => {
  try {
    const users = await prisma.admin.findMany({
      select: publicFields,
      orderBy: [{ active: 'desc' }, { name: 'asc' }],
    });
    return res.json({ users });
  } catch (error) {
    return handleError(error, res);
  }
});

// POST /api/users: a senha informada é provisória, trocada no primeiro acesso
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { name, password, role = 'user' } = req.body;
    const email = normalizeEmail(req.body.email);

    if (!validName(name)) return res.status(400).json({ error: 'Informe o nome (2 a 100 caracteres)' });
    if (!email) return res.status(400).json({ error: 'E-mail inválido' });
    if (!ROLES.includes(role)) return res.status(400).json({ error: 'Perfil inválido' });
    const problem = passwordProblem(password);
    if (problem) return res.status(400).json({ error: problem });

    const user = await prisma.admin.create({
      data: {
        name: name.trim(),
        email,
        role,
        passwordHash: await hashPassword(password),
        mustChangePassword: true,
      },
      select: publicFields,
    });
    return res.status(201).json({ user });
  } catch (error) {
    return handleError(error, res);
  }
});

// PUT /api/users/:id: nome, e-mail, perfil e acesso
router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const { name, role, active } = req.body;
    const data: Prisma.AdminUpdateInput = {};

    if (name !== undefined) {
      if (!validName(name)) return res.status(400).json({ error: 'Informe o nome (2 a 100 caracteres)' });
      data.name = name.trim();
    }
    if (req.body.email !== undefined) {
      const email = normalizeEmail(req.body.email);
      if (!email) return res.status(400).json({ error: 'E-mail inválido' });
      data.email = email;
    }
    if (role !== undefined) {
      if (!ROLES.includes(role)) return res.status(400).json({ error: 'Perfil inválido' });
      data.role = role;
    }
    if (active !== undefined) {
      if (typeof active !== 'boolean') return res.status(400).json({ error: 'Situação inválida' });
      data.active = active;
    }

    // Garante que sempre reste um administrador: ninguém tira o próprio acesso
    if (id === req.adminId && (active === false || (role !== undefined && role !== 'admin'))) {
      return res.status(400).json({ error: 'Você não pode desativar nem rebaixar o seu próprio usuário' });
    }

    const user = await prisma.admin.update({ where: { id }, data, select: publicFields });
    if (active === false) await revokeSessions(id, req.app.get('io'));
    return res.json({ user });
  } catch (error) {
    return handleError(error, res);
  }
});

// PUT /api/users/:id/password: redefine com uma senha provisória
router.put('/:id/password', async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    if (id === req.adminId) {
      return res.status(400).json({ error: 'Para a sua própria senha, use "Trocar minha senha"' });
    }
    const problem = passwordProblem(req.body.password);
    if (problem) return res.status(400).json({ error: problem });

    const user = await prisma.admin.update({
      where: { id },
      data: { passwordHash: await hashPassword(req.body.password), mustChangePassword: true },
      select: publicFields,
    });
    await revokeSessions(id, req.app.get('io'));
    return res.json({ user });
  } catch (error) {
    return handleError(error, res);
  }
});

export default router;
