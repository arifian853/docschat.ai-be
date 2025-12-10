import type { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';
import { User } from '../models/User';
import type { IUser } from '../models/User';
import { sendError } from '../utils/response';

export interface AuthRequest extends Request {
    user?: IUser;
}

export const protect = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        let token: string | undefined;

        // Check for token in Authorization header
        if (req.headers.authorization?.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }
        // Check for token in cookies
        else if (req.cookies?.token) {
            token = req.cookies.token;
        }

        if (!token) {
            sendError(res, 'Not authorized, no token provided', undefined, 401);
            return;
        }

        // Verify token
        const decoded = verifyToken(token);

        if (!decoded) {
            sendError(res, 'Not authorized, token invalid or expired', undefined, 401);
            return;
        }

        // Get user from token
        const user = await User.findById(decoded.id).select('-password');

        if (!user) {
            sendError(res, 'User not found', undefined, 401);
            return;
        }

        req.user = user;
        next();
    } catch (error) {
        sendError(res, 'Not authorized', undefined, 401);
    }
};
