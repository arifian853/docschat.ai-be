import type { Response } from 'express';
import { ApiKey } from '../models/ApiKey';
import { sendSuccess, sendError } from '../utils/response';
import type { AuthRequest } from '../middleware/auth';

// Provider display names
const providerNames: Record<string, string> = {
    google: 'Google Gemini',
    groq: 'Groq',
    openrouter: 'OpenRouter',
    openai: 'OpenAI',
};

// @desc    Get all API keys for user
// @route   GET /api/api-keys
export const getApiKeys = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const apiKeys = await ApiKey.find({ userId: req.user?._id }).sort('-createdAt');

        // Return keys with masked values
        const maskedKeys = apiKeys.map(key => ({
            id: key._id,
            provider: key.provider,
            providerName: providerNames[key.provider] || key.provider,
            name: key.name,
            maskedKey: key.getMaskedKey(),
            isActive: key.isActive,
            createdAt: key.createdAt,
            updatedAt: key.updatedAt,
        }));

        sendSuccess(res, 'API keys retrieved successfully', maskedKeys);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get API keys';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Create new API key
// @route   POST /api/api-keys
export const createApiKey = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { provider, name, apiKey } = req.body;

        // Validate provider
        if (!['google', 'groq', 'openrouter', 'openai'].includes(provider)) {
            sendError(res, 'Invalid provider. Must be google, groq, openrouter, or openai', undefined, 400);
            return;
        }

        // Validate API key format based on provider
        if (!apiKey || apiKey.trim().length < 10) {
            sendError(res, 'Invalid API key format', undefined, 400);
            return;
        }

        const newApiKey = await ApiKey.create({
            userId: req.user?._id,
            provider,
            name: name || `${providerNames[provider]} Key`,
            apiKey: apiKey.trim(),
        });

        sendSuccess(res, 'API key added successfully', {
            id: newApiKey._id,
            provider: newApiKey.provider,
            providerName: providerNames[newApiKey.provider],
            name: newApiKey.name,
            maskedKey: newApiKey.getMaskedKey(),
            isActive: newApiKey.isActive,
            createdAt: newApiKey.createdAt,
        }, 201);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to add API key';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Update API key
// @route   PUT /api/api-keys/:id
export const updateApiKey = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { name, apiKey, isActive } = req.body;

        const existingKey = await ApiKey.findOne({
            _id: req.params.id,
            userId: req.user?._id,
        });

        if (!existingKey) {
            sendError(res, 'API key not found', undefined, 404);
            return;
        }

        if (name) existingKey.name = name;
        if (apiKey) existingKey.apiKey = apiKey.trim();
        if (typeof isActive === 'boolean') existingKey.isActive = isActive;

        await existingKey.save();

        sendSuccess(res, 'API key updated successfully', {
            id: existingKey._id,
            provider: existingKey.provider,
            providerName: providerNames[existingKey.provider],
            name: existingKey.name,
            maskedKey: existingKey.getMaskedKey(),
            isActive: existingKey.isActive,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to update API key';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Delete API key
// @route   DELETE /api/api-keys/:id
export const deleteApiKey = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const apiKey = await ApiKey.findOneAndDelete({
            _id: req.params.id,
            userId: req.user?._id,
        });

        if (!apiKey) {
            sendError(res, 'API key not found', undefined, 404);
            return;
        }

        sendSuccess(res, 'API key deleted successfully');
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to delete API key';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Toggle API key status
// @route   PUT /api/api-keys/:id/toggle
export const toggleApiKey = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const apiKey = await ApiKey.findOne({
            _id: req.params.id,
            userId: req.user?._id,
        });

        if (!apiKey) {
            sendError(res, 'API key not found', undefined, 404);
            return;
        }

        apiKey.isActive = !apiKey.isActive;
        await apiKey.save();

        sendSuccess(res, `API key ${apiKey.isActive ? 'activated' : 'deactivated'} successfully`, {
            id: apiKey._id,
            isActive: apiKey.isActive,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to toggle API key';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Get decrypted API key (for internal use with AI backend)
// @route   GET /api/api-keys/:id/decrypt
export const getDecryptedKey = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const apiKey = await ApiKey.findOne({
            _id: req.params.id,
            userId: req.user?._id,
            isActive: true,
        });

        if (!apiKey) {
            sendError(res, 'API key not found or inactive', undefined, 404);
            return;
        }

        sendSuccess(res, 'API key retrieved', {
            provider: apiKey.provider,
            apiKey: apiKey.decryptKey(),
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get API key';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Get active API key by provider
// @route   GET /api/api-keys/provider/:provider
export const getKeyByProvider = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { provider } = req.params;

        const apiKey = await ApiKey.findOne({
            userId: req.user?._id,
            provider,
            isActive: true,
        }).sort('-createdAt');

        if (!apiKey) {
            sendError(res, `No active ${providerNames[provider] || provider} API key found`, undefined, 404);
            return;
        }

        sendSuccess(res, 'API key found', {
            id: apiKey._id,
            provider: apiKey.provider,
            providerName: providerNames[apiKey.provider],
            name: apiKey.name,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get API key';
        sendError(res, message, undefined, 500);
    }
};
