import { NextFunction, Request, Response } from 'express';
import * as ordersService from './orders.service';

export async function createOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const idempotencyKey = req.header('Idempotency-Key') ?? req.header('idempotency-key');
    const result = await ordersService.createOrder(req.user!, req.body, idempotencyKey);
    res.status(result.statusCode).json(result.body);
  } catch (err) {
    next(err);
  }
}

export async function getOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const order = await ordersService.getOrderById(String(req.params.id), req.user!);
    res.status(200).json(order);
  } catch (err) {
    next(err);
  }
}

export async function listOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const orders = await ordersService.listOrdersForUser(req.user!);
    res.status(200).json({ orders });
  } catch (err) {
    next(err);
  }
}

export async function updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const order = await ordersService.updateOrderStatus(
      String(req.params.id),
      req.user!,
      req.body
    );
    res.status(200).json(order);
  } catch (err) {
    next(err);
  }
}
