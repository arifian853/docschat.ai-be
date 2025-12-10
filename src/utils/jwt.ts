import jwt, { type SignOptions } from 'jsonwebtoken';
import type { IUser } from '../models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export const generateToken = (user: IUser): string => {
    const options: SignOptions = { expiresIn: JWT_EXPIRES_IN as SignOptions['expiresIn'] };
    return jwt.sign(
        {
            id: user._id,
            email: user.email
        },
        JWT_SECRET,
        options
    );
};

export const verifyToken = (token: string): { id: string; email: string } | null => {
    try {
        return jwt.verify(token, JWT_SECRET) as { id: string; email: string };
    } catch {
        return null;
    }
};

export const generateResetToken = (): string => {
    return jwt.sign(
        { purpose: 'reset-password' },
        JWT_SECRET,
        { expiresIn: '1h' }
    );
};
