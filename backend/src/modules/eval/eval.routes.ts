import { NextFunction, Request, Response, Router } from 'express';
import { isEvalEnabled } from '../../config/env';
import { validate } from '../../middleware/validate';
import { AppError } from '../../utils/AppError';
import * as evalController from './eval.controller';
import { createEvalActorsSchema } from './eval.schema';

const router = Router();

function ensureEvalEnabled(_req: Request, _res: Response, next: NextFunction): void {
  if (!isEvalEnabled()) {
    next(new AppError('Evaluation endpoints are disabled', 403, 'EVAL_DISABLED'));
    return;
  }
  next();
}

router.post(
  '/actors',
  ensureEvalEnabled,
  validate({ body: createEvalActorsSchema }),
  evalController.createActors
);

export default router;
