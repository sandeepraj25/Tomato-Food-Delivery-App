import { NextFunction, Request, Response } from 'express';
import * as dispatchService from '../dispatch/dispatch.service';
import * as ridersService from './riders.service';

export async function updateLocation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await ridersService.updateRiderLocation(
      String(req.params.id),
      req.user!,
      req.body
    );
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getOffers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await dispatchService.getRiderOffers(String(req.params.id), req.user!);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function acceptOffer(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await dispatchService.acceptOffer(
      String(req.params.id),
      String(req.params.offerId),
      req.user!
    );
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function rejectOffer(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await dispatchService.rejectOffer(
      String(req.params.id),
      String(req.params.offerId),
      req.user!
    );
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
