import { UserRole } from '@prisma/client';

export interface JwtPayload {
  sub: string;
  role: UserRole;
  email: string;
  actorId?: string; // customerId, restaurantId, or riderId when applicable
}

export interface AuthenticatedUser {
  userId: string;
  role: UserRole;
  email: string;
  actorId?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
