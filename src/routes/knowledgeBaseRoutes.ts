import { Router } from 'express';
import {
    getKnowledgeBases,
    getKnowledgeBase,
    createKnowledgeBase,
    updateKnowledgeBase,
    deleteKnowledgeBase,
    getKnowledgeBaseStats,
} from '../controllers/knowledgeBaseController';
import { protect } from '../middleware/auth';

const router = Router();

// All routes are protected
router.use(protect);

router.route('/stats').get(getKnowledgeBaseStats);
router.route('/').get(getKnowledgeBases).post(createKnowledgeBase);
router.route('/:id').get(getKnowledgeBase).put(updateKnowledgeBase).delete(deleteKnowledgeBase);

export default router;
