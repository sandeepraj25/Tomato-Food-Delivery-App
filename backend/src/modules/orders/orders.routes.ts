import { UserRole } from '@prisma/client';
import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { streamOrderTracking } from '../tracking/tracking.controller';
import * as ordersController from './orders.controller';
import { createOrderSchema, updateOrderStatusSchema } from './orders.schema';

const router = Router();

router.use(authenticate);

router.post(
  '/',
  authorize(UserRole.CUSTOMER, UserRole.ADMIN),
  validate({ body: createOrderSchema }),
  ordersController.createOrder
);

router.get('/', ordersController.listOrders);
router.get('/:id', ordersController.getOrder);
router.get('/:id/track', streamOrderTracking);

router.post(
  '/:id/status',
  validate({ body: updateOrderStatusSchema }),
  ordersController.updateStatus
);

export default router;
