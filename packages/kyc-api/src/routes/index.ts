import { Router } from 'express';
import credentialRoutes from './credential.js';
import kycRoutes from './kyc.js';
import authRoutes from './auth.js';
import adminRoutes from './admin.js';
import ipfsRoutes from './ipfs.js';
import didRoutes from './did.js';
import networkAdminRoutes from './networkAdmin.js';

const router = Router();

router.use('/credentials', credentialRoutes);
router.use('/kyc', kycRoutes);
router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/ipfs', ipfsRoutes);
router.use('/did', didRoutes);
router.use('/network', networkAdminRoutes);

export default router;
