import type { Response } from 'express';
import { File } from '../models/File';
import { KnowledgeBase } from '../models/KnowledgeBase';
import { sendSuccess, sendError } from '../utils/response';
import type { AuthRequest } from '../middleware/auth';

// @desc    Get all files for user
// @route   GET /api/files
export const getFiles = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { knowledgeBaseId, status } = req.query;

        const query: Record<string, unknown> = { userId: req.user?._id };
        if (knowledgeBaseId) query.knowledgeBaseId = knowledgeBaseId;
        if (status) query.status = status;

        const files = await File.find(query)
            .populate('knowledgeBaseId', 'name')
            .sort('-createdAt');

        sendSuccess(res, 'Files retrieved successfully', files);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get files';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Get single file
// @route   GET /api/files/:id
export const getFile = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const file = await File.findOne({
            _id: req.params.id,
            userId: req.user?._id,
        }).populate('knowledgeBaseId', 'name');

        if (!file) {
            sendError(res, 'File not found', undefined, 404);
            return;
        }

        sendSuccess(res, 'File retrieved', file);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get file';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Create file record (called before upload to Cloudinary)
// @route   POST /api/files
export const createFile = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { filename, originalName, mimeType, size, knowledgeBaseId } = req.body;

        // Validate knowledge base if provided
        if (knowledgeBaseId) {
            const kb = await KnowledgeBase.findOne({
                _id: knowledgeBaseId,
                userId: req.user?._id,
            });
            if (!kb) {
                sendError(res, 'Knowledge base not found', undefined, 404);
                return;
            }
        }

        const file = await File.create({
            userId: req.user?._id,
            filename,
            originalName,
            mimeType,
            size,
            knowledgeBaseId,
            status: 'uploading',
        });

        sendSuccess(res, 'File record created', file, 201);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to create file';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Update file (after Cloudinary upload or processing)
// @route   PUT /api/files/:id
export const updateFile = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { cloudinaryUrl, cloudinaryPublicId, status, chunkCount, errorMessage } = req.body;

        const file = await File.findOneAndUpdate(
            { _id: req.params.id, userId: req.user?._id },
            {
                cloudinaryUrl,
                cloudinaryPublicId,
                status,
                chunkCount,
                errorMessage,
            },
            { new: true, runValidators: true }
        );

        if (!file) {
            sendError(res, 'File not found', undefined, 404);
            return;
        }

        // Update knowledge base stats if file is indexed
        if (status === 'indexed' && file.knowledgeBaseId) {
            await KnowledgeBase.findByIdAndUpdate(file.knowledgeBaseId, {
                $inc: {
                    documentCount: 1,
                    chunkCount: chunkCount || 0,
                    totalSize: file.size,
                },
            });
        }

        sendSuccess(res, 'File updated successfully', file);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to update file';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Delete file
// @route   DELETE /api/files/:id
export const deleteFile = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const file = await File.findOne({
            _id: req.params.id,
            userId: req.user?._id,
        });

        if (!file) {
            sendError(res, 'File not found', undefined, 404);
            return;
        }

        // Update knowledge base stats
        if (file.knowledgeBaseId && file.status === 'indexed') {
            await KnowledgeBase.findByIdAndUpdate(file.knowledgeBaseId, {
                $inc: {
                    documentCount: -1,
                    chunkCount: -(file.chunkCount || 0),
                    totalSize: -file.size,
                },
            });
        }

        // TODO: Delete from Cloudinary
        // TODO: Notify Backend AI to delete from vector store

        await file.deleteOne();

        sendSuccess(res, 'File deleted successfully');
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to delete file';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Get file stats
// @route   GET /api/files/stats
export const getFileStats = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const stats = await File.aggregate([
            { $match: { userId: req.user?._id } },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 },
                    totalSize: { $sum: '$size' },
                },
            },
        ]);

        const totalFiles = await File.countDocuments({ userId: req.user?._id });
        const totalSize = await File.aggregate([
            { $match: { userId: req.user?._id } },
            { $group: { _id: null, total: { $sum: '$size' } } },
        ]);

        sendSuccess(res, 'Stats retrieved', {
            totalFiles,
            totalSize: totalSize[0]?.total || 0,
            byStatus: stats,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get stats';
        sendError(res, message, undefined, 500);
    }
};
