import { Router } from 'express';
import { validate } from '../../middleware/validate';
import * as paymentsController from './payments.controller';
import { paymentWebhookSchema } from './payments.schema';

const router = Router();

router.post(
  '/webhook',
  validate({ body: paymentWebhookSchema }),
  paymentsController.handleWebhook
);

export default router;
