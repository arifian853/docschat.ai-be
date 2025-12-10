import mongoose, { Document, Schema } from 'mongoose';

export interface IUsage extends Document {
    _id: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    date: Date;
    queries: number;
    tokensUsed: number;
    documentsProcessed: number;
    createdAt: Date;
    updatedAt: Date;
}

const usageSchema = new Schema<IUsage>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        date: {
            type: Date,
            required: true,
            default: () => new Date().setHours(0, 0, 0, 0),
        },
        queries: {
            type: Number,
            default: 0,
        },
        tokensUsed: {
            type: Number,
            default: 0,
        },
        documentsProcessed: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
    }
);

// Compound index for efficient lookups
usageSchema.index({ userId: 1, date: 1 }, { unique: true });

export const Usage = mongoose.model<IUsage>('Usage', usageSchema);
