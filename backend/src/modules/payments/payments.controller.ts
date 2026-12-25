import { NextFunction, Request, Response } from 'express';
import { RawBodyRequest } from '../../app';
import * as paymentsService from './payments.service';

export async function handleWebhook(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawBody = (req as RawBodyRequest).rawBody;
    const signatureHeader = req.header('X-Signature') ?? req.header('x-signature');

    const result = await paymentsService.processPaymentWebhook({
      signatureHeader,
      rawBody,
      payload: req.body,
    });

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
