import { NextFunction, Request, Response } from 'express';
import * as evalService from './eval.service';

export async function createActors(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await evalService.createEvalActors(req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}
