import { UserRole } from '@prisma/client';
import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import * as supportController from './support.controller';
import { askSupportSchema } from './support.schema';

const router = Router();

router.use(authenticate);

router.post(
  '/ask',
  authorize(UserRole.CUSTOMER, UserRole.ADMIN),
  validate({ body: askSupportSchema }),
  supportController.ask
);

export default router;
