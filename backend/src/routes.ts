import { Router } from 'express';
import authRoutes from './modules/auth/auth.routes';
import kycRoutes from './modules/kyc/kyc.routes';
import categoriesRoutes from './modules/categories/categories.routes';
import itemsRoutes from './modules/items/items.routes';
import discoveryRoutes from './modules/discovery/discovery.routes';
import borrowingRequestsRoutes from './modules/borrowing-requests/borrowing-requests.routes';
import borrowingsRoutes from './modules/borrowings/borrowings.routes';
import profileRoutes from './modules/profile/profile.routes';
import placesRoutes from './modules/places/places.routes';
import dashboardRoutes from './modules/dashboard/dashboard.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/kyc', kycRoutes);
router.use('/categories', categoriesRoutes);
router.use('/items', itemsRoutes);
router.use('/discovery', discoveryRoutes);
router.use('/borrowing-requests', borrowingRequestsRoutes);
router.use('/borrowings', borrowingsRoutes);
router.use('/profile', profileRoutes);
router.use('/places', placesRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;