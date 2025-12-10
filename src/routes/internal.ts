/**
 * Internal API Routes
 * For backend-to-backend communication between Backend Web and Backend AI
 */

import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { ApiKey } from '../models/ApiKey';
import { SystemPrompt } from '../models/SystemPrompt';
import { Usage } from '../models/Usage';
import { User } from '../models/User';
import { KnowledgeBase } from '../models/KnowledgeBase';
import { File } from '../models/File';
import { sendSuccess, sendError } from '../utils/response';

const router = express.Router();

// Internal API key middleware
const verifyInternalApiKey = (req: Request, res: Response, next: NextFunction): void => {
    const apiKey = req.headers['x-internal-api-key'] as string;
    const expectedKey = process.env.BACKEND_AI_API_KEY || 'internal-api-key-for-backend-communication';

    if (!apiKey || apiKey !== expectedKey) {
        sendError(res, 'Invalid internal API key', undefined, 401);
        return;
    }

    next();
};

// Apply internal auth to all routes
router.use(verifyInternalApiKey);

// =============================================================================
// API Keys
// =============================================================================

/**
 * Get decrypted API key for a user and provider
 * GET /api/internal/api-keys/:userId/:provider
 */
router.get('/api-keys/:userId/:provider', async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId, provider } = req.params;

        const apiKey = await ApiKey.findOne({
            userId,
            provider,
            isActive: true,
        }).sort('-createdAt');

        if (!apiKey) {
            sendError(res, 'API key not found', undefined, 404);
            return;
        }

        // Decrypt the API key
        const decryptedKey = apiKey.decryptKey();

        sendSuccess(res, 'API key retrieved', {
            provider: apiKey.provider,
            apiKey: decryptedKey,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get API key';
        sendError(res, message, undefined, 500);
    }
});

// =============================================================================
// System Prompts
// =============================================================================

/**
 * Get active system prompt for a user
 * GET /api/internal/prompts/:userId/active
 */
router.get('/prompts/:userId/active', async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId } = req.params;

        const prompt = await SystemPrompt.findOne({
            userId,
            isActive: true,
        });

        if (!prompt) {
            sendSuccess(res, 'No active prompt', { prompt: null });
            return;
        }

        sendSuccess(res, 'Prompt retrieved', {
            id: prompt._id,
            name: prompt.name,
            prompt: prompt.prompt,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get prompt';
        sendError(res, message, undefined, 500);
    }
});

/**
 * Get specific system prompt by ID
 * GET /api/internal/prompts/:userId/:promptId
 */
router.get('/prompts/:userId/:promptId', async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId, promptId } = req.params;

        const prompt = await SystemPrompt.findOne({
            _id: promptId,
            userId,
        });

        if (!prompt) {
            sendError(res, 'Prompt not found', undefined, 404);
            return;
        }

        sendSuccess(res, 'Prompt retrieved', {
            id: prompt._id,
            name: prompt.name,
            prompt: prompt.prompt,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get prompt';
        sendError(res, message, undefined, 500);
    }
});

// =============================================================================
// Usage Tracking
// =============================================================================

/**
 * Record usage statistics
 * POST /api/internal/usage/:userId/record
 */
router.post('/usage/:userId/record', async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId } = req.params;
        const { queries = 0, tokensUsed = 0, documentsProcessed = 0 } = req.body;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        await Usage.findOneAndUpdate(
            { userId, date: today },
            {
                $inc: {
                    queries,
                    tokensUsed,
                    documentsProcessed,
                },
            },
            { upsert: true, new: true }
        );

        sendSuccess(res, 'Usage recorded');
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to record usage';
        sendError(res, message, undefined, 500);
    }
});

// =============================================================================
// Knowledge Base
// =============================================================================

/**
 * Get knowledge base info
 * GET /api/internal/knowledge-bases/:userId/:kbId
 */
router.get('/knowledge-bases/:userId/:kbId', async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId, kbId } = req.params;

        const knowledgeBase = await KnowledgeBase.findOne({
            _id: kbId,
            userId,
        });

        if (!knowledgeBase) {
            sendError(res, 'Knowledge base not found', undefined, 404);
            return;
        }

        sendSuccess(res, 'Knowledge base retrieved', {
            id: knowledgeBase._id,
            userId: knowledgeBase.userId,
            name: knowledgeBase.name,
            documentCount: knowledgeBase.documentCount,
            chunkCount: knowledgeBase.chunkCount,
            totalSize: knowledgeBase.totalSize,
            status: knowledgeBase.status,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get knowledge base';
        sendError(res, message, undefined, 500);
    }
});

/**
 * Update knowledge base stats
 * PUT /api/internal/knowledge-bases/:userId/:kbId/stats
 */
router.put('/knowledge-bases/:userId/:kbId/stats', async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId, kbId } = req.params;
        const { documentCount, chunkCount } = req.body;

        const knowledgeBase = await KnowledgeBase.findOneAndUpdate(
            { _id: kbId, userId },
            {
                $inc: {
                    documentCount: documentCount || 0,
                    chunkCount: chunkCount || 0,
                },
            },
            { new: true }
        );

        if (!knowledgeBase) {
            sendError(res, 'Knowledge base not found', undefined, 404);
            return;
        }

        sendSuccess(res, 'Stats updated', {
            id: knowledgeBase._id,
            documentCount: knowledgeBase.documentCount,
            chunkCount: knowledgeBase.chunkCount,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to update stats';
        sendError(res, message, undefined, 500);
    }
});

// =============================================================================
// User Validation
// =============================================================================

/**
 * Validate user exists
 * GET /api/internal/users/:userId/validate
 */
router.get('/users/:userId/validate', async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId } = req.params;

        const user = await User.findById(userId).select('_id');

        if (!user) {
            sendError(res, 'User not found', undefined, 404);
            return;
        }

        sendSuccess(res, 'User valid', { userId });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to validate user';
        sendError(res, message, undefined, 500);
    }
});

// =============================================================================
// Files
// =============================================================================

/**
 * Create file record after Cloudinary upload
 * POST /api/internal/files/:userId
 */
router.post('/files/:userId', async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId } = req.params;
        const {
            filename,
            originalName,
            mimeType,
            size,
            knowledgeBaseId,
            cloudinaryUrl,
            cloudinaryPublicId,
            documentId,
            chunkCount,
            status = 'indexed'
        } = req.body;

        const file = await File.create({
            userId,
            filename: filename || originalName,
            originalName,
            mimeType,
            size,
            knowledgeBaseId,
            cloudinaryUrl,
            cloudinaryPublicId,
            documentId,
            chunkCount,
            status,
        });

        sendSuccess(res, 'File record created', {
            id: file._id,
            documentId: file.documentId,
            filename: file.filename,
            status: file.status,
        }, 201);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to create file record';
        sendError(res, message, undefined, 500);
    }
});

/**
 * Get files for a user
 * GET /api/internal/files/:userId
 */
router.get('/files/:userId', async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId } = req.params;
        const { knowledgeBaseId } = req.query;

        const query: Record<string, unknown> = { userId };
        if (knowledgeBaseId) query.knowledgeBaseId = knowledgeBaseId;

        const files = await File.find(query)
            .populate('knowledgeBaseId', 'name')
            .sort('-createdAt');

        sendSuccess(res, 'Files retrieved', files);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get files';
        sendError(res, message, undefined, 500);
    }
});

/**
 * Delete file record
 * DELETE /api/internal/files/:userId/:documentId
 */
router.delete('/files/:userId/:documentId', async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId, documentId } = req.params;

        const file = await File.findOneAndDelete({
            userId,
            documentId,
        });

        if (!file) {
            sendError(res, 'File not found', undefined, 404);
            return;
        }

        sendSuccess(res, 'File record deleted');
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to delete file';
        sendError(res, message, undefined, 500);
    }
});

export default router;
