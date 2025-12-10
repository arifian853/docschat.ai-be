import type { Response } from 'express';
import { Conversation } from '../models/Conversation';
import { ApiKey } from '../models/ApiKey';
import { sendSuccess, sendError } from '../utils/response';
import type { AuthRequest } from '../middleware/auth';

// @desc    Get all conversations for user
// @route   GET /api/conversations
export const getConversations = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const conversations = await Conversation.find({
            userId: req.user?._id,
            isActive: true,
        })
            .select('title provider modelName updatedAt messages')
            .sort('-updatedAt')
            .lean();

        // Add preview from last message
        const conversationsWithPreview = conversations.map(conv => ({
            ...conv,
            preview: conv.messages?.length > 0
                ? conv.messages[conv.messages.length - 1].content.substring(0, 100)
                : 'No messages yet',
            messageCount: conv.messages?.length || 0,
        }));

        sendSuccess(res, 'Conversations retrieved successfully', conversationsWithPreview);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get conversations';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Get single conversation with messages
// @route   GET /api/conversations/:id
export const getConversation = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const conversation = await Conversation.findOne({
            _id: req.params.id,
            userId: req.user?._id,
        })
            .populate('knowledgeBaseIds', 'name')
            .populate('systemPromptId', 'name prompt');

        if (!conversation) {
            sendError(res, 'Conversation not found', undefined, 404);
            return;
        }

        sendSuccess(res, 'Conversation retrieved', conversation);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get conversation';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Create new conversation
// @route   POST /api/conversations
export const createConversation = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { title, provider, modelName, knowledgeBaseIds, systemPromptId } = req.body;

        // Validate that user has active API key for the provider
        const apiKey = await ApiKey.findOne({
            userId: req.user?._id,
            provider,
            isActive: true,
        });

        if (!apiKey) {
            sendError(res, `No active API key found for ${provider}. Please add an API key first.`, undefined, 400);
            return;
        }

        const conversation = await Conversation.create({
            userId: req.user?._id,
            title: title || 'New Conversation',
            provider,
            modelName,
            knowledgeBaseIds: knowledgeBaseIds || [],
            systemPromptId,
            messages: [],
        });

        sendSuccess(res, 'Conversation created successfully', conversation, 201);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to create conversation';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Update conversation
// @route   PUT /api/conversations/:id
export const updateConversation = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { title, provider, modelName, knowledgeBaseIds, systemPromptId } = req.body;

        // If changing provider, validate API key exists
        if (provider) {
            const apiKey = await ApiKey.findOne({
                userId: req.user?._id,
                provider,
                isActive: true,
            });

            if (!apiKey) {
                sendError(res, `No active API key found for ${provider}`, undefined, 400);
                return;
            }
        }

        const conversation = await Conversation.findOneAndUpdate(
            { _id: req.params.id, userId: req.user?._id },
            { title, provider, modelName, knowledgeBaseIds, systemPromptId },
            { new: true, runValidators: true }
        );

        if (!conversation) {
            sendError(res, 'Conversation not found', undefined, 404);
            return;
        }

        sendSuccess(res, 'Conversation updated successfully', conversation);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to update conversation';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Add message to conversation
// @route   POST /api/conversations/:id/messages
export const addMessage = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { role, content, sources } = req.body;

        const conversation = await Conversation.findOne({
            _id: req.params.id,
            userId: req.user?._id,
        });

        if (!conversation) {
            sendError(res, 'Conversation not found', undefined, 404);
            return;
        }

        conversation.messages.push({
            role,
            content,
            timestamp: new Date(),
            sources,
        });

        // Auto-generate title from first user message
        if (conversation.title === 'New Conversation' && role === 'user') {
            conversation.title = content.substring(0, 50) + (content.length > 50 ? '...' : '');
        }

        await conversation.save();

        sendSuccess(res, 'Message added', conversation);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to add message';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Delete conversation (soft delete)
// @route   DELETE /api/conversations/:id
export const deleteConversation = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const conversation = await Conversation.findOneAndUpdate(
            { _id: req.params.id, userId: req.user?._id },
            { isActive: false },
            { new: true }
        );

        if (!conversation) {
            sendError(res, 'Conversation not found', undefined, 404);
            return;
        }

        sendSuccess(res, 'Conversation deleted successfully');
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to delete conversation';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Get available models for user (based on their API keys)
// @route   GET /api/conversations/available-models
export const getAvailableModels = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const activeKeys = await ApiKey.find({
            userId: req.user?._id,
            isActive: true,
        }).select('provider');

        const activeProviders = activeKeys.map(key => key.provider);

        // Model list per provider (should match Backend AI)
        const allModels: Record<string, { id: string; name: string }[]> = {
            google: [
                { id: 'gemini/gemini-2.0-flash-exp', name: 'Gemini 2.0 Flash' },
                { id: 'gemini/gemini-1.5-pro', name: 'Gemini 1.5 Pro' },
                { id: 'gemini/gemini-1.5-flash', name: 'Gemini 1.5 Flash' },
            ],
            groq: [
                { id: 'groq/llama-3.3-70b-versatile', name: 'Llama 3.3 70B' },
                { id: 'groq/llama-3.1-8b-instant', name: 'Llama 3.1 8B Instant' },
                { id: 'groq/mixtral-8x7b-32768', name: 'Mixtral 8x7B' },
            ],
            openrouter: [
                { id: 'openrouter/anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet' },
                { id: 'openrouter/openai/gpt-4o', name: 'GPT-4o' },
                { id: 'openrouter/google/gemini-2.0-flash-exp:free', name: 'Gemini 2.0 Flash (Free)' },
            ],
            openai: [
                { id: 'gpt-4o', name: 'GPT-4o' },
                { id: 'gpt-4o-mini', name: 'GPT-4o Mini' },
                { id: 'o1-mini', name: 'o1 Mini' },
            ],
        };

        // Filter to only providers user has active keys for
        const availableModels = Object.fromEntries(
            Object.entries(allModels).filter(([provider]) =>
                activeProviders.includes(provider as 'google' | 'groq' | 'openrouter' | 'openai')
            )
        );

        sendSuccess(res, 'Available models retrieved', {
            activeProviders,
            models: availableModels,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get models';
        sendError(res, message, undefined, 500);
    }
};
