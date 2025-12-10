import { Router } from 'express';
import authRoutes from './authRoutes';
import promptRoutes from './promptRoutes';
import apiKeyRoutes from './apiKeyRoutes';
import usageRoutes from './usageRoutes';
import knowledgeBaseRoutes from './knowledgeBaseRoutes';
import fileRoutes from './fileRoutes';
import conversationRoutes from './conversationRoutes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/prompts', promptRoutes);
router.use('/api-keys', apiKeyRoutes);
router.use('/usage', usageRoutes);
router.use('/knowledge-bases', knowledgeBaseRoutes);
router.use('/files', fileRoutes);
router.use('/conversations', conversationRoutes);

export default router;

