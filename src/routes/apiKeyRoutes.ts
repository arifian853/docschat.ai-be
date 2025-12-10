import { Router } from 'express';
import { protect } from '../middleware/auth';
import {
    getApiKeys,
    createApiKey,
    updateApiKey,
    deleteApiKey,
    toggleApiKey,
    getKeyByProvider,
} from '../controllers/apiKeyController';

const router = Router();

// All routes are protected
router.use(protect);

router.route('/')
    .get(getApiKeys)
    .post(createApiKey);

router.route('/:id')
    .put(updateApiKey)
    .delete(deleteApiKey);

router.put('/:id/toggle', toggleApiKey);
router.get('/provider/:provider', getKeyByProvider);

export default router;
