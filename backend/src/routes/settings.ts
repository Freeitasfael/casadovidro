import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import prisma from '../config/database';
import { logger } from '../utils/logger';
import { getOrCreateSettings } from '../services/bootstrap.service';
import { CompanySettings } from '@prisma/client';

const router = Router();

// Remove segredos antes de devolver as configurações ao navegador
function toSafeSettings(settings: CompanySettings) {
  const mask = (value: string | null) => (value ? '••••••••' + value.slice(-4) : null);
  const { googleRefreshToken, ...rest } = settings;
  return {
    ...rest,
    aiApiKey: mask(settings.aiApiKey),
    evolutionApiKey: mask(settings.evolutionApiKey),
    googleClientSecret: settings.googleClientSecret ? '••••••••' : null,
    hasAiKey: !!settings.aiApiKey,
    hasEvolutionKey: !!settings.evolutionApiKey,
    hasGoogleSecret: !!settings.googleClientSecret,
  };
}

// GET /api/settings - Retrieve all settings
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const settings = await getOrCreateSettings();

    res.json({
      success: true,
      data: toSafeSettings(settings),
    });
  } catch (error: any) {
    logger.error('Error fetching settings:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch settings' });
  }
});

// PUT /api/settings - Update general company settings
router.put('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const current = await getOrCreateSettings();
    const {
      companyName,
      phone,
      address,
      logoUrl,
      primaryColor,
      timezone,
      workingHours,
    } = req.body;

    const updated = await prisma.companySettings.update({
      where: { id: current.id },
      data: {
        ...(companyName !== undefined && { companyName }),
        ...(phone !== undefined && { phone }),
        ...(address !== undefined && { address }),
        ...(logoUrl !== undefined && { logoUrl }),
        ...(primaryColor !== undefined && { primaryColor }),
        ...(timezone !== undefined && { timezone }),
        ...(workingHours !== undefined && { workingHours }),
      },
    });

    res.json({
      success: true,
      message: 'Configurações da empresa atualizadas',
      data: toSafeSettings(updated),
    });
  } catch (error: any) {
    logger.error('Error updating company settings:', error);
    res.status(500).json({ error: error.message || 'Failed to update settings' });
  }
});

// PUT /api/settings/ai - Update AI settings
router.put('/ai', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const current = await getOrCreateSettings();
    const {
      aiProvider,
      aiModel,
      aiApiKey,
      aiSystemPrompt,
      aiTemperature,
    } = req.body;

    const updateData: any = {};
    if (aiProvider !== undefined) updateData.aiProvider = aiProvider;
    if (aiModel !== undefined) updateData.aiModel = aiModel;
    if (aiSystemPrompt !== undefined) updateData.aiSystemPrompt = aiSystemPrompt;
    if (aiTemperature !== undefined) updateData.aiTemperature = parseFloat(aiTemperature);
    // Only update key if actually provided and not masked placeholder
    if (aiApiKey && !aiApiKey.startsWith('••••')) {
      updateData.aiApiKey = aiApiKey;
    }

    const updated = await prisma.companySettings.update({
      where: { id: current.id },
      data: updateData,
    });

    res.json({
      success: true,
      message: 'Configurações de IA salvas com sucesso',
      data: toSafeSettings(updated),
    });
  } catch (error: any) {
    logger.error('Error updating AI settings:', error);
    res.status(500).json({ error: error.message || 'Failed to update AI settings' });
  }
});

// PUT /api/settings/whatsapp - Update WhatsApp configuration
router.put('/whatsapp', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const current = await getOrCreateSettings();
    const {
      evolutionApiUrl,
      evolutionApiKey,
      whatsappInstance,
      allowGroups,
      testModeOnly,
      allowedTestNumbers,
    } = req.body;

    const updateData: any = {};
    if (evolutionApiUrl !== undefined) updateData.evolutionApiUrl = evolutionApiUrl;
    if (whatsappInstance !== undefined) updateData.whatsappInstance = whatsappInstance;
    if (allowGroups !== undefined) updateData.allowGroups = Boolean(allowGroups);
    if (testModeOnly !== undefined) updateData.testModeOnly = Boolean(testModeOnly);
    if (allowedTestNumbers !== undefined) updateData.allowedTestNumbers = allowedTestNumbers;
    if (evolutionApiKey && !evolutionApiKey.startsWith('••••')) {
      updateData.evolutionApiKey = evolutionApiKey;
    }

    const updated = await prisma.companySettings.update({
      where: { id: current.id },
      data: updateData,
    });

    res.json({
      success: true,
      message: 'Configurações do WhatsApp atualizadas com sucesso',
      data: toSafeSettings(updated),
    });
  } catch (error: any) {
    logger.error('Error updating WhatsApp settings:', error);
    res.status(500).json({ error: error.message || 'Failed to update WhatsApp settings' });
  }
});

// PUT /api/settings/calendar - Update Calendar configuration
router.put('/calendar', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const current = await getOrCreateSettings();
    const {
      googleClientId,
      googleClientSecret,
      googleCalendarId,
      visitDuration,
      visitInterval,
      autoConfirmVisits,
    } = req.body;

    const updateData: any = {};
    if (googleClientId !== undefined) updateData.googleClientId = googleClientId;
    if (googleCalendarId !== undefined) updateData.googleCalendarId = googleCalendarId;
    if (visitDuration !== undefined) updateData.visitDuration = parseInt(visitDuration, 10);
    if (visitInterval !== undefined) updateData.visitInterval = parseInt(visitInterval, 10);
    if (autoConfirmVisits !== undefined) updateData.autoConfirmVisits = Boolean(autoConfirmVisits);
    if (googleClientSecret && !googleClientSecret.startsWith('••••')) {
      updateData.googleClientSecret = googleClientSecret;
    }

    const updated = await prisma.companySettings.update({
      where: { id: current.id },
      data: updateData,
    });

    res.json({
      success: true,
      message: 'Configurações de agenda atualizadas com sucesso',
      data: toSafeSettings(updated),
    });
  } catch (error: any) {
    logger.error('Error updating calendar settings:', error);
    res.status(500).json({ error: error.message || 'Failed to update calendar settings' });
  }
});

// PUT /api/settings/notifications - Update notification settings
router.put('/notifications', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const current = await getOrCreateSettings();
    const {
      ownerWhatsapp,
      notifyNewQuote,
      notifyOldQuote,
      notifyFileReceived,
      notifyVisitBooked,
      notifyVisitChanged,
      notifyAiNeedsHelp,
      notifyDisconnect,
    } = req.body;

    const updated = await prisma.companySettings.update({
      where: { id: current.id },
      data: {
        ...(ownerWhatsapp !== undefined && { ownerWhatsapp }),
        ...(notifyNewQuote !== undefined && { notifyNewQuote }),
        ...(notifyOldQuote !== undefined && { notifyOldQuote }),
        ...(notifyFileReceived !== undefined && { notifyFileReceived }),
        ...(notifyVisitBooked !== undefined && { notifyVisitBooked }),
        ...(notifyVisitChanged !== undefined && { notifyVisitChanged }),
        ...(notifyAiNeedsHelp !== undefined && { notifyAiNeedsHelp }),
        ...(notifyDisconnect !== undefined && { notifyDisconnect }),
      },
    });

    res.json({
      success: true,
      message: 'Configurações de notificações atualizadas com sucesso',
      data: toSafeSettings(updated),
    });
  } catch (error: any) {
    logger.error('Error updating notification settings:', error);
    res.status(500).json({ error: error.message || 'Failed to update notification settings' });
  }
});

export default router;
