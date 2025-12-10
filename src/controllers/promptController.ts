import type { Response } from 'express';
import { SystemPrompt } from '../models/SystemPrompt';
import { sendSuccess, sendError } from '../utils/response';
import type { AuthRequest } from '../middleware/auth';

// @desc    Get all prompts for user
// @route   GET /api/prompts
export const getPrompts = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const prompts = await SystemPrompt.find({ userId: req.user?._id }).sort('-createdAt');
        sendSuccess(res, 'Prompts retrieved successfully', prompts);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get prompts';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Create new prompt
// @route   POST /api/prompts
export const createPrompt = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { name, prompt, isActive } = req.body;

        const newPrompt = await SystemPrompt.create({
            userId: req.user?._id,
            name,
            prompt,
            isActive: isActive || false,
        });

        sendSuccess(res, 'Prompt created successfully', newPrompt, 201);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to create prompt';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Update prompt
// @route   PUT /api/prompts/:id
export const updatePrompt = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { name, prompt, isActive } = req.body;

        const existingPrompt = await SystemPrompt.findOne({
            _id: req.params.id,
            userId: req.user?._id,
        });

        if (!existingPrompt) {
            sendError(res, 'Prompt not found', undefined, 404);
            return;
        }

        existingPrompt.name = name || existingPrompt.name;
        existingPrompt.prompt = prompt || existingPrompt.prompt;
        if (typeof isActive === 'boolean') existingPrompt.isActive = isActive;

        await existingPrompt.save();

        sendSuccess(res, 'Prompt updated successfully', existingPrompt);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to update prompt';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Delete prompt
// @route   DELETE /api/prompts/:id
export const deletePrompt = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const prompt = await SystemPrompt.findOneAndDelete({
            _id: req.params.id,
            userId: req.user?._id,
        });

        if (!prompt) {
            sendError(res, 'Prompt not found', undefined, 404);
            return;
        }

        sendSuccess(res, 'Prompt deleted successfully');
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to delete prompt';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Activate prompt
// @route   PUT /api/prompts/:id/activate
export const activatePrompt = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        // Deactivate all other prompts
        await SystemPrompt.updateMany(
            { userId: req.user?._id },
            { isActive: false }
        );

        // Activate selected prompt
        const prompt = await SystemPrompt.findOneAndUpdate(
            { _id: req.params.id, userId: req.user?._id },
            { isActive: true },
            { new: true }
        );

        if (!prompt) {
            sendError(res, 'Prompt not found', undefined, 404);
            return;
        }

        sendSuccess(res, 'Prompt activated successfully', prompt);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to activate prompt';
        sendError(res, message, undefined, 500);
    }
};
