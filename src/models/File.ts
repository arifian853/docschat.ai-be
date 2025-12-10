import mongoose, { Document, Schema } from 'mongoose';

export interface IFile extends Document {
    _id: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    knowledgeBaseId?: mongoose.Types.ObjectId;
    documentId?: string; // UUID from backend-AI
    filename: string;
    originalName: string;
    mimeType: string;
    size: number; // in bytes
    cloudinaryUrl?: string;
    cloudinaryPublicId?: string;
    status: 'uploading' | 'uploaded' | 'processing' | 'indexed' | 'error';
    chunkCount: number;
    errorMessage?: string;
    createdAt: Date;
    updatedAt: Date;
}

const fileSchema = new Schema<IFile>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        knowledgeBaseId: {
            type: Schema.Types.ObjectId,
            ref: 'KnowledgeBase',
        },
        documentId: {
            type: String, // UUID from backend-AI
        },
        filename: {
            type: String,
            required: true,
        },
        originalName: {
            type: String,
            required: true,
        },
        mimeType: {
            type: String,
            required: true,
        },
        size: {
            type: Number,
            required: true,
        },
        cloudinaryUrl: {
            type: String,
        },
        cloudinaryPublicId: {
            type: String,
        },
        status: {
            type: String,
            enum: ['uploading', 'uploaded', 'processing', 'indexed', 'error'],
            default: 'uploading',
        },
        chunkCount: {
            type: Number,
            default: 0,
        },
        errorMessage: {
            type: String,
        },
    },
    {
        timestamps: true,
    }
);

// Indexes
fileSchema.index({ userId: 1, status: 1 });
fileSchema.index({ knowledgeBaseId: 1 });

export const File = mongoose.model<IFile>('File', fileSchema);
