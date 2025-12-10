import { Router } from 'express';
import {
    getFiles,
    getFile,
    createFile,
    updateFile,
    deleteFile,
    getFileStats,
} from '../controllers/fileController';
import { protect } from '../middleware/auth';

const router = Router();

// All routes are protected
router.use(protect);

router.route('/stats').get(getFileStats);
router.route('/').get(getFiles).post(createFile);
router.route('/:id').get(getFile).put(updateFile).delete(deleteFile);

export default router;
