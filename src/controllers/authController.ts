import type { Request, Response } from 'express';
import crypto from 'crypto';
import { User } from '../models/User';
import { generateToken } from '../utils/jwt';
import { sendSuccess, sendError } from '../utils/response';
import type { AuthRequest } from '../middleware/auth';

// @desc    Register user
// @route   POST /api/auth/register
export const register = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, email, password } = req.body;

        // Check if user exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            sendError(res, 'User already exists with this email', undefined, 400);
            return;
        }

        // Create user
        const user = await User.create({ name, email, password });

        // Generate token
        const token = generateToken(user);

        // Set cookie
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        });

        sendSuccess(res, 'User registered successfully', {
            user: { id: user._id, name: user.name, email: user.email, avatar: user.avatar },
            token,
        }, 201);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Registration failed';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Login user
// @route   POST /api/auth/login
export const login = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;

        // Check if user exists
        const user = await User.findOne({ email }).select('+password');
        if (!user) {
            sendError(res, 'Invalid credentials', undefined, 401);
            return;
        }

        // Check if user has password (not Google OAuth user)
        if (!user.password) {
            sendError(res, 'Please login with Google', undefined, 401);
            return;
        }

        // Check password
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            sendError(res, 'Invalid credentials', undefined, 401);
            return;
        }

        // Generate token
        const token = generateToken(user);

        // Set cookie
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        sendSuccess(res, 'Login successful', {
            user: { id: user._id, name: user.name, email: user.email, avatar: user.avatar },
            token,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Login failed';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Logout user
// @route   POST /api/auth/logout
export const logout = async (_req: Request, res: Response): Promise<void> => {
    res.cookie('token', '', { httpOnly: true, expires: new Date(0) });
    sendSuccess(res, 'Logged out successfully');
};

// @desc    Get current user
// @route   GET /api/auth/me
export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const user = req.user;
        if (!user) {
            sendError(res, 'User not found', undefined, 404);
            return;
        }
        sendSuccess(res, 'User retrieved successfully', {
            id: user._id, name: user.name, email: user.email, avatar: user.avatar,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to get user';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ email });

        if (!user) {
            // Don't reveal if user exists
            sendSuccess(res, 'If email exists, reset instructions will be sent');
            return;
        }

        // Generate reset token
        const resetToken = crypto.randomBytes(32).toString('hex');
        user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
        user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
        await user.save();

        // TODO: Send email with reset link
        // For now, just return success
        sendSuccess(res, 'If email exists, reset instructions will be sent', { resetToken }); // Remove resetToken in production
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to process request';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Reset password
// @route   POST /api/auth/reset-password/:token
export const resetPassword = async (req: Request, res: Response): Promise<void> => {
    try {
        const { token } = req.params;
        const { password } = req.body;

        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: Date.now() },
        });

        if (!user) {
            sendError(res, 'Invalid or expired reset token', undefined, 400);
            return;
        }

        user.password = password;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;
        await user.save();

        sendSuccess(res, 'Password reset successful');
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to reset password';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Change password
// @route   PUT /api/auth/change-password
export const changePassword = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { currentPassword, newPassword } = req.body;

        const user = await User.findById(req.user?._id).select('+password');
        if (!user || !user.password) {
            sendError(res, 'User not found', undefined, 404);
            return;
        }

        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            sendError(res, 'Current password is incorrect', undefined, 400);
            return;
        }

        user.password = newPassword;
        await user.save();

        sendSuccess(res, 'Password changed successfully');
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to change password';
        sendError(res, message, undefined, 500);
    }
};

// @desc    Update profile
// @route   PUT /api/auth/profile
export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { name, avatar } = req.body;

        const user = await User.findByIdAndUpdate(
            req.user?._id,
            { name, avatar },
            { new: true, runValidators: true }
        );

        if (!user) {
            sendError(res, 'User not found', undefined, 404);
            return;
        }

        sendSuccess(res, 'Profile updated successfully', {
            id: user._id, name: user.name, email: user.email, avatar: user.avatar,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to update profile';
        sendError(res, message, undefined, 500);
    }
};
