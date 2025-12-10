import { Router } from 'express';
import {
    getUsage,
    recordUsage,
    getUsageSummary,
} from '../controllers/usageController';
import { protect } from '../middleware/auth';

const router = Router();

// All routes are protected
router.use(protect);

router.get('/', getUsage);
router.get('/summary', getUsageSummary);
router.post('/record', recordUsage);

export default router;
