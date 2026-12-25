import { UserRole } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { authenticate, authorize } from '../../src/middleware/auth';
import { hashPassword, signAuthToken, verifyPassword } from '../../src/modules/auth/auth.service';
import { AppError } from '../../src/utils/AppError';

function mockRes(): Response {
  return {} as Response;
}

describe('Auth Unit Tests (Password, JWT, RBAC)', () => {
  it('hashes and verifies passwords securely', async () => {
    const hash = await hashPassword('Secret123!');
    expect(hash).not.toBe('Secret123!');
    expect(await verifyPassword('Secret123!', hash)).toBe(true);
    expect(await verifyPassword('WrongPass', hash)).toBe(false);
  });

  it('signs and verifies JWT via authenticate middleware', () => {
    const token = signAuthToken({
      sub: 'user-1',
      role: UserRole.CUSTOMER,
      email: 'cust@example.com',
      actorId: 'cust-1',
    });

    const req = {
      headers: { authorization: `Bearer ${token}` },
      query: {},
    } as unknown as Request;
    const next = vi.fn() as unknown as NextFunction;

    authenticate(req, mockRes(), next);

    expect(next).toHaveBeenCalledWith();
    expect(req.user).toEqual({
      userId: 'user-1',
      role: UserRole.CUSTOMER,
      email: 'cust@example.com',
      actorId: 'cust-1',
    });
  });

  it('rejects missing or invalid JWT with 401', () => {
    const reqMissing = { headers: {}, query: {} } as unknown as Request;
    const nextMissing = vi.fn();
    authenticate(reqMissing, mockRes(), nextMissing as unknown as NextFunction);
    const errMissing = nextMissing.mock.calls[0][0] as AppError;
    expect(errMissing.statusCode).toBe(401);

    const reqInvalid = {
      headers: { authorization: 'Bearer invalid.jwt.token' },
      query: {},
    } as unknown as Request;
    const nextInvalid = vi.fn();
    authenticate(reqInvalid, mockRes(), nextInvalid as unknown as NextFunction);
    const errInvalid = nextInvalid.mock.calls[0][0] as AppError;
    expect(errInvalid.statusCode).toBe(401);
  });

  it('rejects unauthorized roles with 403', () => {
    const req = {
      user: {
        userId: 'user-1',
        role: UserRole.CUSTOMER,
        email: 'cust@example.com',
      },
    } as unknown as Request;
    const next = vi.fn();

    authorize(UserRole.RESTAURANT, UserRole.ADMIN)(
      req,
      mockRes(),
      next as unknown as NextFunction
    );

    const err = next.mock.calls[0][0] as AppError;
    expect(err.statusCode).toBe(403);
    expect(err.code).toBe('FORBIDDEN');
  });
});
