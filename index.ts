import 'dotenv/config';
import createApp from './src/app';
import connectDB from './src/config/database';
import { printStartupBanner } from './src/middleware/logger';

const PORT = process.env.PORT || 3000;

const startServer = async () => {
    try {
        // Connect to MongoDB
        await connectDB();

        // Create Express app
        const app = createApp();

        // Start server
        app.listen(PORT, () => {
            printStartupBanner(PORT);
            console.log('\x1b[2m───────────────────────────────────────────────────────────────\x1b[0m');
            console.log('\x1b[2mWaiting for requests...\x1b[0m\n');
        });
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
};

startServer();