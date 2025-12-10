import type { Response } from 'express';
import { Usage } from '../models/Usage';
import { sendSuccess, sendError } from '../utils/response';
import type { AuthRequest } from '../middleware/auth';

// @desc    Get usage statistics
// @route   GET /api/usage
export const getUsage = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { days = 30 } = req.query;
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - Number(days));

        const usage = await Usage.find({
            userId: req.user?._id,
            date: { $gte: startDate },
        }).sort('-date');

        // Calculate totals
        const totals = usage.reduce(
            (acc, u) => ({
                queries: acc.queries + u.queries,
                tokensUsed: acc.tokensUsed + u.tokensUsed,
                documentsProcessed: acc.documentsProcessed + u.documentsProcessed,
            }),
            { queries: 0, tokensUsed: 0, documentsProcessed: 0 }
        );

        sendSuccess(res, 'Usage retrieved successfully', {
            totals,
            daily: usage,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get usage';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Record usage (internal use)
// @route   POST /api/usage/record
export const recordUsage = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { queries = 0, tokensUsed = 0, documentsProcessed = 0 } = req.body;
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const usage = await Usage.findOneAndUpdate(
            { userId: req.user?._id, date: today },
            {
                $inc: { queries, tokensUsed, documentsProcessed },
            },
            { upsert: true, new: true }
        );

        sendSuccess(res, 'Usage recorded successfully', usage);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to record usage';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Get usage summary
// @route   GET /api/usage/summary
export const getUsageSummary = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        // Get this month's usage
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);

        const monthlyUsage = await Usage.aggregate([
            {
                $match: {
                    userId: req.user?._id,
                    date: { $gte: startOfMonth },
                },
            },
            {
                $group: {
                    _id: null,
                    totalQueries: { $sum: '$queries' },
                    totalTokens: { $sum: '$tokensUsed' },
                    totalDocuments: { $sum: '$documentsProcessed' },
                },
            },
        ]);

        const summary = monthlyUsage[0] || {
            totalQueries: 0,
            totalTokens: 0,
            totalDocuments: 0,
        };

        sendSuccess(res, 'Usage summary retrieved successfully', {
            ...summary,
            monthlyLimit: {
                queries: 1000,
                tokens: 100000,
                documents: 50,
            },
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get usage summary';
        sendError(res, message, undefined, 500);
    }
};
