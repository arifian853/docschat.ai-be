import { Router } from 'express';
import {
    getConversations,
    getConversation,
    createConversation,
    updateConversation,
    addMessage,
    deleteConversation,
    getAvailableModels,
} from '../controllers/conversationController';
import { protect } from '../middleware/auth';

const router = Router();

// All routes are protected
router.use(protect);

router.route('/available-models').get(getAvailableModels);
router.route('/').get(getConversations).post(createConversation);
router.route('/:id').get(getConversation).put(updateConversation).delete(deleteConversation);
router.route('/:id/messages').post(addMessage);

export default router;
