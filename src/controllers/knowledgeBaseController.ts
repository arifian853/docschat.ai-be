import type { Response } from 'express';
import { KnowledgeBase } from '../models/KnowledgeBase';
import { File } from '../models/File';
import { sendSuccess, sendError } from '../utils/response';
import type { AuthRequest } from '../middleware/auth';

// @desc    Get all knowledge bases for user
// @route   GET /api/knowledge-bases
export const getKnowledgeBases = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const knowledgeBases = await KnowledgeBase.find({ userId: req.user?._id }).sort('-updatedAt');
        sendSuccess(res, 'Knowledge bases retrieved successfully', knowledgeBases);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get knowledge bases';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Get single knowledge base
// @route   GET /api/knowledge-bases/:id
export const getKnowledgeBase = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const knowledgeBase = await KnowledgeBase.findOne({
            _id: req.params.id,
            userId: req.user?._id,
        });

        if (!knowledgeBase) {
            sendError(res, 'Knowledge base not found', undefined, 404);
            return;
        }

        // Get associated files
        const files = await File.find({ knowledgeBaseId: knowledgeBase._id }).sort('-createdAt');

        sendSuccess(res, 'Knowledge base retrieved', { knowledgeBase, files });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get knowledge base';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Create new knowledge base
// @route   POST /api/knowledge-bases
export const createKnowledgeBase = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { name, description } = req.body;

        const knowledgeBase = await KnowledgeBase.create({
            userId: req.user?._id,
            name,
            description,
        });

        sendSuccess(res, 'Knowledge base created successfully', knowledgeBase, 201);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to create knowledge base';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Update knowledge base
// @route   PUT /api/knowledge-bases/:id
export const updateKnowledgeBase = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { name, description } = req.body;

        const knowledgeBase = await KnowledgeBase.findOneAndUpdate(
            { _id: req.params.id, userId: req.user?._id },
            { name, description },
            { new: true, runValidators: true }
        );

        if (!knowledgeBase) {
            sendError(res, 'Knowledge base not found', undefined, 404);
            return;
        }

        sendSuccess(res, 'Knowledge base updated successfully', knowledgeBase);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to update knowledge base';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Delete knowledge base
// @route   DELETE /api/knowledge-bases/:id
export const deleteKnowledgeBase = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const knowledgeBase = await KnowledgeBase.findOneAndDelete({
            _id: req.params.id,
            userId: req.user?._id,
        });

        if (!knowledgeBase) {
            sendError(res, 'Knowledge base not found', undefined, 404);
            return;
        }

        // Delete associated files
        await File.deleteMany({ knowledgeBaseId: req.params.id });

        // TODO: Notify Backend AI to delete vector store

        sendSuccess(res, 'Knowledge base deleted successfully');
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to delete knowledge base';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Get knowledge base stats
// @route   GET /api/knowledge-bases/stats
export const getKnowledgeBaseStats = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const stats = await KnowledgeBase.aggregate([
            { $match: { userId: req.user?._id } },
            {
                $group: {
                    _id: null,
                    totalKnowledgeBases: { $sum: 1 },
                    totalDocuments: { $sum: '$documentCount' },
                    totalChunks: { $sum: '$chunkCount' },
                    totalSize: { $sum: '$totalSize' },
                },
            },
        ]);

        const result = stats[0] || {
            totalKnowledgeBases: 0,
            totalDocuments: 0,
            totalChunks: 0,
            totalSize: 0,
        };

        sendSuccess(res, 'Stats retrieved', result);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get stats';
        sendError(res, message, undefined, 500);
    }
};
