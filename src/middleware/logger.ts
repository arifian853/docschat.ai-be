import type { Request, Response, NextFunction } from 'express';

// Color codes for terminal
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    dim: '\x1b[2m',

    // Foreground colors
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m',
    red: '\x1b[31m',
    magenta: '\x1b[35m',
    white: '\x1b[37m',

    // Background colors
    bgGreen: '\x1b[42m',
    bgYellow: '\x1b[43m',
    bgRed: '\x1b[41m',
    bgBlue: '\x1b[44m',
    bgCyan: '\x1b[46m',
};

const getMethodColor = (method: string): string => {
    switch (method) {
        case 'GET': return colors.green;
        case 'POST': return colors.yellow;
        case 'PUT': return colors.blue;
        case 'PATCH': return colors.cyan;
        case 'DELETE': return colors.red;
        default: return colors.white;
    }
};

const getStatusColor = (status: number): string => {
    if (status >= 500) return colors.red;
    if (status >= 400) return colors.yellow;
    if (status >= 300) return colors.cyan;
    if (status >= 200) return colors.green;
    return colors.white;
};

const getStatusBgColor = (status: number): string => {
    if (status >= 500) return colors.bgRed;
    if (status >= 400) return colors.bgYellow;
    if (status >= 300) return colors.bgCyan;
    if (status >= 200) return colors.bgGreen;
    return '';
};

const formatTime = (ms: number): string => {
    if (ms < 1) return `${(ms * 1000).toFixed(0)}μs`;
    if (ms < 1000) return `${ms.toFixed(0)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
};

const getTimestamp = (): string => {
    const now = new Date();
    return now.toLocaleTimeString('en-US', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
};

export const requestLogger = (req: Request, res: Response, next: NextFunction): void => {
    const startTime = performance.now();
    const timestamp = getTimestamp();

    // Store original end function
    const originalEnd = res.end.bind(res);

    // Override end function to log after response
    res.end = function (this: Response, chunk?: unknown, encoding?: BufferEncoding | (() => void), callback?: () => void): Response {
        const endTime = performance.now();
        const duration = endTime - startTime;
        const statusCode = res.statusCode;

        const methodColor = getMethodColor(req.method);
        const statusBgColor = getStatusBgColor(statusCode);

        // Format: timestamp | METHOD /path | status | duration | IP
        const logParts = [
            `${colors.dim}${timestamp}${colors.reset}`,
            `${methodColor}${colors.bright}${req.method.padEnd(7)}${colors.reset}`,
            `${colors.white}${req.originalUrl}${colors.reset}`,
            `${statusBgColor}${colors.bright} ${statusCode} ${colors.reset}`,
            `${colors.dim}${formatTime(duration).padStart(8)}${colors.reset}`,
        ];

        // Add client IP (optional)
        const clientIP = req.ip || req.socket.remoteAddress || '-';
        logParts.push(`${colors.dim}${clientIP}${colors.reset}`);

        console.log(logParts.join(' │ '));

        // Log request body for POST/PUT/PATCH (without sensitive data)
        if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body && Object.keys(req.body).length > 0) {
            const sanitizedBody = sanitizeBody(req.body);
            if (Object.keys(sanitizedBody).length > 0) {
                console.log(`${colors.dim}    └─ Body: ${JSON.stringify(sanitizedBody)}${colors.reset}`);
            }
        }

        // Log error details for 4xx and 5xx
        if (statusCode >= 400 && chunk) {
            try {
                const body = typeof chunk === 'string' ? JSON.parse(chunk) : chunk;
                if (body.message) {
                    console.log(`${colors.red}    └─ Error: ${body.message}${colors.reset}`);
                }
            } catch {
                // Ignore parse errors
            }
        }

        // Call original end
        return originalEnd(chunk, encoding as BufferEncoding, callback);
    } as typeof res.end;

    next();
};

// Sanitize sensitive fields from request body
const sanitizeBody = (body: Record<string, unknown>): Record<string, unknown> => {
    const sensitiveFields = ['password', 'currentPassword', 'newPassword', 'token', 'key', 'secret'];
    const sanitized: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(body)) {
        if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
            sanitized[key] = '***HIDDEN***';
        } else if (typeof value === 'string' && value.length > 100) {
            sanitized[key] = value.substring(0, 100) + '...';
        } else {
            sanitized[key] = value;
        }
    }

    return sanitized;
};

// Startup banner
export const printStartupBanner = (port: number | string): void => {
    console.log(`
${colors.cyan}╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   ${colors.bright}🚀 Agentic RAG - Backend Web Server${colors.reset}${colors.cyan}                    ║
║                                                           ║
║   ${colors.green}➜${colors.cyan}  Local:    ${colors.white}http://localhost:${port}${colors.cyan}                     ║
║   ${colors.green}➜${colors.cyan}  Mode:     ${colors.yellow}${process.env.NODE_ENV || 'development'}${colors.cyan}                            ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝${colors.reset}
  `);
};
