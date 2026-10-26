import prisma from '../config/database';
import { logger } from '../utils/logger';
import fs from 'fs';
import path from 'path';

export class KnowledgeService {
  
  async addDocument(
    title: string,
    type: string,
    content?: string,
    filePath?: string,
    mimeType?: string,
    fileSize?: number
  ): Promise<any> {
    let extractedContent = content || '';

    // If file provided, try to extract text content
    if (filePath && type !== 'manual') {
      try {
        if (mimeType === 'text/plain' || filePath.endsWith('.txt')) {
          extractedContent = fs.readFileSync(filePath, 'utf-8');
        }
        // For PDF/DOCX, content extraction would need additional libraries
        // For now, store the file path and rely on the content field for searchability
      } catch (error) {
        logger.error('Failed to extract content from file:', error);
      }
    }

    const doc = await prisma.knowledgeDocument.create({
      data: {
        title,
        type,
        content: extractedContent || null,
        filePath: filePath || null,
        mimeType: mimeType || null,
        fileSize: fileSize || null,
        isActive: true,
        processedAt: new Date(),
      },
    });

    logger.info(`Knowledge document added: ${title} (${type})`);
    return doc;
  }

  async updateDocument(
    id: string,
    updates: { title?: string; content?: string; isActive?: boolean }
  ): Promise<any> {
    const doc = await prisma.knowledgeDocument.update({
      where: { id },
      data: {
        ...updates,
        processedAt: new Date(),
      },
    });

    logger.info(`Knowledge document updated: ${id}`);
    return doc;
  }

  async deleteDocument(id: string): Promise<void> {
    const doc = await prisma.knowledgeDocument.findUnique({ where: { id } });
    
    if (doc?.filePath) {
      try {
        fs.unlinkSync(doc.filePath);
      } catch (error) {
        logger.warn('Failed to delete file:', error);
      }
    }

    await prisma.knowledgeDocument.delete({ where: { id } });
    logger.info(`Knowledge document deleted: ${id}`);
  }

  async getActiveDocuments(): Promise<any[]> {
    return prisma.knowledgeDocument.findMany({
      where: { isActive: true },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async getAllDocuments(): Promise<any[]> {
    return prisma.knowledgeDocument.findMany({
      orderBy: { updatedAt: 'desc' },
    });
  }

  async searchKnowledge(query: string): Promise<string> {
    // Simple text search across active documents
    const documents = await prisma.knowledgeDocument.findMany({
      where: {
        isActive: true,
        OR: [
          { content: { contains: query, mode: 'insensitive' } },
          { title: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: 5,
    });

    if (documents.length === 0) {
      // If no direct match, return all active document summaries
      const allDocs = await this.getActiveDocuments();
      return allDocs
        .map(d => `[${d.title}]: ${d.content?.substring(0, 500) || 'Documento sem conteúdo textual'}`)
        .join('\n\n');
    }

    return documents
      .map(d => `[${d.title}]: ${d.content?.substring(0, 500) || 'Documento sem conteúdo textual'}`)
      .join('\n\n');
  }

  async getKnowledgeContext(): Promise<string> {
    const docs = await this.getActiveDocuments();
    
    if (docs.length === 0) {
      return 'Nenhum documento na base de conhecimento.';
    }

    return docs
      .map(d => `=== ${d.title} ===\n${d.content || '[Documento em arquivo - sem conteúdo textual extraído]'}`)
      .join('\n\n');
  }
}

export const knowledgeService = new KnowledgeService();
