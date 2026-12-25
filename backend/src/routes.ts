import { Router } from 'express';
import authRoutes from './modules/auth/auth.routes';
import kycRoutes from './modules/kyc/kyc.routes';
import categoriesRoutes from './modules/categories/categories.routes';
import itemsRoutes from './modules/items/items.routes';
import discoveryRoutes from './modules/discovery/discovery.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/kyc', kycRoutes);
router.use('/categories', categoriesRoutes);
router.use('/items', itemsRoutes);
router.use('/discovery', discoveryRoutes);

export default router;