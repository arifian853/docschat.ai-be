import mongoose, { Document, Schema } from 'mongoose';

export interface IChatMessage {
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: Date;
    sources?: Array<{
        documentId: string;
        chunkId: string;
        score: number;
    }>;
}

export interface IConversation extends Document {
    _id: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    title: string;
    messages: IChatMessage[];
    provider: 'google' | 'groq' | 'openrouter' | 'openai';
    modelName: string;
    knowledgeBaseIds: mongoose.Types.ObjectId[];
    systemPromptId?: mongoose.Types.ObjectId;
    tokensUsed: number;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const chatMessageSchema = new Schema<IChatMessage>(
    {
        role: {
            type: String,
            enum: ['user', 'assistant', 'system'],
            required: true,
        },
        content: {
            type: String,
            required: true,
        },
        timestamp: {
            type: Date,
            default: Date.now,
        },
        sources: [{
            documentId: String,
            chunkId: String,
            score: Number,
        }],
    },
    { _id: false }
);

const conversationSchema = new Schema<IConversation>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        title: {
            type: String,
            required: true,
            trim: true,
            default: 'New Conversation',
        },
        messages: [chatMessageSchema],
        provider: {
            type: String,
            enum: ['google', 'groq', 'openrouter', 'openai'],
            required: true,
        },
        modelName: {
            type: String,
            required: true,
        },
        knowledgeBaseIds: [{
            type: Schema.Types.ObjectId,
            ref: 'KnowledgeBase',
        }],
        systemPromptId: {
            type: Schema.Types.ObjectId,
            ref: 'SystemPrompt',
        },
        tokensUsed: {
            type: Number,
            default: 0,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

// Indexes
conversationSchema.index({ userId: 1, isActive: 1, updatedAt: -1 });

export const Conversation = mongoose.model<IConversation>('Conversation', conversationSchema);
