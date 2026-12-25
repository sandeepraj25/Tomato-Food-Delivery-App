import { UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { JwtPayload } from '../../types/auth.types';
import { AppError } from '../../utils/AppError';
import { LoginInput, RegisterInput } from './auth.schema';

const BCRYPT_ROUNDS = 10;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signAuthToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

/**
 * Registers a new customer account inside a transaction (User + Customer profile).
 */
export async function registerCustomer(input: RegisterInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
  }

  if (input.phone) {
    const phoneExists = await prisma.user.findUnique({ where: { phone: input.phone } });
    if (phoneExists) {
      throw new AppError('An account with this phone number already exists', 409, 'PHONE_EXISTS');
    }
  }

  const passwordHash = await hashPassword(input.password);

  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        passwordHash,
        role: UserRole.CUSTOMER,
      },
    });

    const customer = await tx.customer.create({
      data: { userId: user.id },
    });

    return { user, customer };
  });

  const token = signAuthToken({
    sub: created.user.id,
    role: created.user.role,
    email: created.user.email,
    actorId: created.customer.id,
  });

  return {
    token,
    user: {
      id: created.user.id,
      actorId: created.customer.id,
      name: created.user.name,
      email: created.user.email,
      phone: created.user.phone,
      role: created.user.role,
    },
  };
}

/**
 * Authenticates any role (CUSTOMER, RESTAURANT, RIDER, ADMIN) and returns a signed JWT.
 */
export async function loginUser(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    include: {
      customer: { select: { id: true } },
      restaurant: { select: { id: true } },
      rider: { select: { id: true } },
    },
  });

  if (!user || !user.isActive) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  if (input.role && user.role !== input.role) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const actorId = user.customer?.id ?? user.restaurant?.id ?? user.rider?.id;

  const token = signAuthToken({
    sub: user.id,
    role: user.role,
    email: user.email,
    actorId,
  });

  return {
    token,
    user: {
      id: user.id,
      actorId,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    },
  };
}

export async function getAuthenticatedProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
      customer: { select: { id: true, status: true } },
      restaurant: { select: { id: true, name: true, slug: true, isOpen: true } },
      rider: { select: { id: true, capacity: true, activeCount: true, isOnline: true } },
    },
  });

  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  return user;
}
