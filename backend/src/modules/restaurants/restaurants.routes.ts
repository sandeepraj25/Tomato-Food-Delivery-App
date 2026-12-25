import { Request, Response, Router } from 'express';
import { prisma } from '../../config/database';
import { AppError } from '../../utils/AppError';

const router = Router();

router.get('/', async (_req: Request, res: Response, next) => {
  try {
    const restaurants = await prisma.restaurant.findMany({
      where: { isOpen: true },
      orderBy: { rating: 'desc' },
      take: 50,
    });
    res.status(200).json({ restaurants });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req: Request, res: Response, next) => {
  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: String(req.params.id) },
      include: {
        categories: { orderBy: { sortOrder: 'asc' } },
        menuItems: { where: { isAvailable: true } },
      },
    });
    if (!restaurant) {
      throw new AppError('Restaurant not found', 404, 'RESTAURANT_NOT_FOUND');
    }
    res.status(200).json(restaurant);
  } catch (err) {
    next(err);
  }
});

export default router;
