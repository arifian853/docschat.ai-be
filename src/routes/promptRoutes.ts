import { Router } from 'express';
import {
    getPrompts,
    createPrompt,
    updatePrompt,
    deletePrompt,
    activatePrompt,
} from '../controllers/promptController';
import { protect } from '../middleware/auth';

const router = Router();

// All routes are protected
router.use(protect);

router.route('/')
    .get(getPrompts)
    .post(createPrompt);

router.route('/:id')
    .put(updatePrompt)
    .delete(deletePrompt);

router.put('/:id/activate', activatePrompt);

export default router;
