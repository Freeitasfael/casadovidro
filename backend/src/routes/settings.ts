import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import prisma from '../config/database';
import { logger } from '../utils/logger';

const router = Router();

// Helper to get or create settings singleton
async function getOrCreateSettings() {
  let settings = await prisma.companySettings.findFirst();
  if (!settings) {
    settings = await prisma.companySettings.create({
      data: {
        companyName: 'Casa do Vidro',
        logoUrl: '/logo.png',
        phone: '11999999999',
        address: 'Av. Principal, 1000 - Centro',
        workingHours: {
          segunda: { open: '08:00', close: '18:00', active: true },
          terca: { open: '08:00', close: '18:00', active: true },
          quarta: { open: '08:00', close: '18:00', active: true },
          quinta: { open: '08:00', close: '18:00', active: true },
          sexta: { open: '08:00', close: '18:00', active: true },
          sabado: { open: '08:00', close: '12:00', active: true },
          domingo: { open: '00:00', close: '00:00', active: false },
        },
        aiProvider: 'gemini',
        aiModel: 'gemini-2.0-flash',
        aiTemperature: 0.7,
        visitDuration: 60,
        visitInterval: 30,
        autoConfirmVisits: false,
        notifyNewQuote: true,
        notifyOldQuote: true,
        notifyFileReceived: true,
        notifyVisitBooked: true,
        notifyVisitChanged: true,
        notifyAiNeedsHelp: true,
        notifyDisconnect: true,
      },
    });
  }
  return settings;
}

// GET /api/settings - Retrieve all settings
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const settings = await getOrCreateSettings();

    // Mask sensitive keys for safety
    const safeSettings = {
      ...settings,
      aiApiKey: settings.aiApiKey ? '••••••••' + settings.aiApiKey.slice(-4) : null,
      evolutionApiKey: settings.evolutionApiKey ? '••••••••' + settings.evolutionApiKey.slice(-4) : null,
      googleClientSecret: settings.googleClientSecret ? '••••••••' : null,
      hasAiKey: !!settings.aiApiKey,
      hasEvolutionKey: !!settings.evolutionApiKey,
      hasGoogleSecret: !!settings.googleClientSecret,
    };

    res.json({
      success: true,
      data: safeSettings,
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
      data: updated,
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
      data: {
        ...updated,
        aiApiKey: updated.aiApiKey ? '••••••••' + updated.aiApiKey.slice(-4) : null,
      },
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
      data: updated,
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
      data: updated,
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
      data: updated,
    });
  } catch (error: any) {
    logger.error('Error updating notification settings:', error);
    res.status(500).json({ error: error.message || 'Failed to update notification settings' });
  }
});

export default router;
