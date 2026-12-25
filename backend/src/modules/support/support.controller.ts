import { NextFunction, Request, Response } from 'express';
import * as supportService from './support.service';

export async function ask(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await supportService.askCustomerSupport(req.user!, req.body);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
