import { UserRole } from '@prisma/client';
import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import * as ridersController from './riders.controller';
import { updateLocationSchema } from './riders.schema';

const router = Router();

router.use(authenticate);

router.post(
  '/:id/location',
  authorize(UserRole.RIDER, UserRole.ADMIN),
  validate({ body: updateLocationSchema }),
  ridersController.updateLocation
);

router.get('/:id/offers', authorize(UserRole.RIDER, UserRole.ADMIN), ridersController.getOffers);

router.post(
  '/:id/offers/:offerId/accept',
  authorize(UserRole.RIDER, UserRole.ADMIN),
  ridersController.acceptOffer
);

router.post(
  '/:id/offers/:offerId/reject',
  authorize(UserRole.RIDER, UserRole.ADMIN),
  ridersController.rejectOffer
);

export default router;
