import express from 'express';
import type { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import routes from './routes';
import internalRoutes from './routes/internal';
import { requestLogger } from './middleware/logger';

const createApp = (): Application => {
    const app = express();

    // CORS Configuration
    const allowedOrigins = [
        'http://localhost:5173',  // Frontend (Vite dev)
        'http://localhost:3000',  // Backend Web
        'http://localhost:8000',  // Backend AI
        process.env.FRONTEND_URL,
    ].filter(Boolean) as string[];

    app.use(cors({
        origin: (origin, callback) => {
            // Allow requests with no origin (like mobile apps or curl requests)
            if (!origin) return callback(null, true);

            if (allowedOrigins.includes(origin)) {
                callback(null, true);
            } else {
                console.warn(`CORS blocked origin: ${origin}`);
                callback(null, true); // Allow all for development
            }
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Internal-API-Key'],
        exposedHeaders: ['Content-Range', 'X-Content-Range'],
    }));
    app.use(express.json({ limit: '10mb' }));
    app.use(express.urlencoded({ extended: true, limit: '10mb' }));
    app.use(cookieParser());

    // Request logger middleware (like FastAPI)
    app.use(requestLogger);

    // Health check
    app.get('/health', (_req: Request, res: Response) => {
        res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
    });

    // API routes
    app.use('/api', routes);

    // Internal routes (for backend-to-backend communication)
    app.use('/api/internal', internalRoutes);

    // 404 handler
    app.use((_req: Request, res: Response) => {
        res.status(404).json({ success: false, message: 'Route not found' });
    });

    // Error handler
    app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
        console.error('Error:', err.message);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? err.message : undefined,
        });
    });

    return app;
};

export default createApp;
