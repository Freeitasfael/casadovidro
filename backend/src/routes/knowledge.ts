import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { upload } from '../middleware/upload';
import { knowledgeService } from '../services/knowledge.service';
import { logger } from '../utils/logger';

const router = Router();

// GET /api/knowledge - List all knowledge base items
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const docs = await knowledgeService.getAllDocuments();
    res.json({
      success: true,
      data: docs,
    });
  } catch (error: any) {
    logger.error('Error fetching knowledge documents:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch knowledge documents' });
  }
});

// POST /api/knowledge/manual - Add manual entry (FAQ, rules, company catalog text)
router.post('/manual', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { title, content } = req.body;
    if (!title || !content) {
      return res.status(400).json({ error: 'Título e conteúdo são obrigatórios' });
    }

    const doc = await knowledgeService.addDocument(title, 'manual', content);

    res.status(201).json({
      success: true,
      message: 'Documento criado com sucesso',
      data: doc,
    });
  } catch (error: any) {
    logger.error('Error creating manual knowledge document:', error);
    res.status(500).json({ error: error.message || 'Failed to create knowledge document' });
  }
});

// POST /api/knowledge/upload - Upload PDF/TXT/DOCX document
router.post('/upload', authMiddleware, upload.single('file'), async (req: AuthRequest, res: Response) => {
  try {
    const file = req.file;
    const title = req.body.title || file?.originalname;

    if (!file) {
      return res.status(400).json({ error: 'Nenhum arquivo enviado' });
    }

    const ext = file.originalname.split('.').pop()?.toLowerCase() || 'txt';
    const type = ext === 'pdf' ? 'pdf' : (ext === 'docx' || ext === 'doc') ? 'docx' : 'txt';

    const doc = await knowledgeService.addDocument(
      title,
      type,
      req.body.content || '',
      file.path,
      file.mimetype,
      file.size
    );

    res.status(201).json({
      success: true,
      message: 'Arquivo enviado e catalogado com sucesso',
      data: doc,
    });
  } catch (error: any) {
    logger.error('Error uploading knowledge document:', error);
    res.status(500).json({ error: error.message || 'Failed to upload knowledge document' });
  }
});

// PUT /api/knowledge/:id - Update document
router.put('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { title, content, isActive } = req.body;

    const doc = await knowledgeService.updateDocument(id, {
      title,
      content,
      isActive,
    });

    res.json({
      success: true,
      message: 'Documento atualizado com sucesso',
      data: doc,
    });
  } catch (error: any) {
    logger.error('Error updating knowledge document:', error);
    res.status(500).json({ error: error.message || 'Failed to update knowledge document' });
  }
});

// DELETE /api/knowledge/:id - Delete document
router.delete('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    await knowledgeService.deleteDocument(id);

    res.json({
      success: true,
      message: 'Documento removido com sucesso',
    });
  } catch (error: any) {
    logger.error('Error deleting knowledge document:', error);
    res.status(500).json({ error: error.message || 'Failed to delete knowledge document' });
  }
});

export default router;
