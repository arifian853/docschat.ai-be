import mongoose, { Document, Schema } from 'mongoose';
import crypto from 'crypto';

export interface IApiKey extends Document {
    userId: mongoose.Types.ObjectId;
    provider: 'google' | 'groq' | 'openrouter' | 'openai';
    name: string;
    apiKey: string; // encrypted
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    decryptKey(): string;
    getMaskedKey(): string;
}

const ApiKeySchema = new Schema<IApiKey>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        provider: {
            type: String,
            enum: ['google', 'groq', 'openrouter', 'openai'],
            required: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        apiKey: {
            type: String,
            required: true,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true }
);

// Encrypt API key before saving
ApiKeySchema.pre('save', function () {
    if (!this.isModified('apiKey')) return;

    // Simple encryption using AES-256
    const algorithm = 'aes-256-cbc';
    const secretKey = process.env.API_KEY_SECRET || 'default-secret-key-change-in-production!!';
    const key = crypto.scryptSync(secretKey, 'salt', 32);
    const iv = crypto.randomBytes(16);

    const cipher = crypto.createCipheriv(algorithm, key, iv);
    let encrypted = cipher.update(this.apiKey, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    this.apiKey = iv.toString('hex') + ':' + encrypted;
});

// Method to decrypt API key
ApiKeySchema.methods.decryptKey = function (): string {
    const algorithm = 'aes-256-cbc';
    const secretKey = process.env.API_KEY_SECRET || 'default-secret-key-change-in-production!!';
    const key = crypto.scryptSync(secretKey, 'salt', 32);

    const [ivHex, encrypted] = this.apiKey.split(':');
    const iv = Buffer.from(ivHex, 'hex');

    const decipher = crypto.createDecipheriv(algorithm, key, iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
};

// Method to get masked key for display
ApiKeySchema.methods.getMaskedKey = function (): string {
    try {
        const decrypted = this.decryptKey();
        if (decrypted.length <= 8) return '****';
        return decrypted.substring(0, 4) + '...' + decrypted.substring(decrypted.length - 4);
    } catch {
        return '****...****';
    }
};

// Index for faster queries
ApiKeySchema.index({ userId: 1, provider: 1 });

export const ApiKey = mongoose.model<IApiKey>('ApiKey', ApiKeySchema);
