import mongoose, { Document, Schema } from 'mongoose';

export interface ISystemPrompt extends Document {
    _id: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    name: string;
    prompt: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const systemPromptSchema = new Schema<ISystemPrompt>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        name: {
            type: String,
            required: [true, 'Prompt name is required'],
            trim: true,
            maxlength: [100, 'Name cannot exceed 100 characters'],
        },
        prompt: {
            type: String,
            required: [true, 'Prompt content is required'],
            maxlength: [5000, 'Prompt cannot exceed 5000 characters'],
        },
        isActive: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

// Ensure only one active prompt per user
systemPromptSchema.pre('save', async function () {
    if (this.isActive) {
        await mongoose.model('SystemPrompt').updateMany(
            { userId: this.userId, _id: { $ne: this._id } },
            { isActive: false }
        );
    }
});

export const SystemPrompt = mongoose.model<ISystemPrompt>('SystemPrompt', systemPromptSchema);
