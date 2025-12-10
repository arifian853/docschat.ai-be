import mongoose, { Document, Schema } from 'mongoose';

export interface IKnowledgeBase extends Document {
    _id: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    name: string;
    description?: string;
    documentCount: number;
    chunkCount: number;
    totalSize: number; // in bytes
    status: 'active' | 'processing' | 'error';
    createdAt: Date;
    updatedAt: Date;
}

const knowledgeBaseSchema = new Schema<IKnowledgeBase>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        name: {
            type: String,
            required: [true, 'Knowledge base name is required'],
            trim: true,
            maxlength: [100, 'Name cannot exceed 100 characters'],
        },
        description: {
            type: String,
            trim: true,
            maxlength: [500, 'Description cannot exceed 500 characters'],
        },
        documentCount: {
            type: Number,
            default: 0,
        },
        chunkCount: {
            type: Number,
            default: 0,
        },
        totalSize: {
            type: Number,
            default: 0,
        },
        status: {
            type: String,
            enum: ['active', 'processing', 'error'],
            default: 'active',
        },
    },
    {
        timestamps: true,
    }
);

// Index for faster queries
knowledgeBaseSchema.index({ userId: 1, status: 1 });

export const KnowledgeBase = mongoose.model<IKnowledgeBase>('KnowledgeBase', knowledgeBaseSchema);
