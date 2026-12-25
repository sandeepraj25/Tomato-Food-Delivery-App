import { PaymentStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { AppError } from '../../utils/AppError';
import { PaymentWebhookInput } from './payments.schema';
import { verifyWebhookSignature } from './payments.signature';

/**
 * Processes a signed payment provider webhook idempotently and transactionally.
 */
export async function processPaymentWebhook(params: {
  signatureHeader: string | undefined;
  rawBody: Buffer | undefined;
  payload: PaymentWebhookInput;
}) {
  verifyWebhookSignature({
    headerValue: params.signatureHeader,
    rawBody: params.rawBody,
    secret: env.PAYMENT_WEBHOOK_SECRET,
  });

  const { id: eventId, type, data } = params.payload;

  // Fast idempotency check before opening a write transaction.
  const alreadyProcessed = await prisma.paymentWebhookEvent.findUnique({
    where: { eventId },
  });
  if (alreadyProcessed) {
    logger.info({ eventId, orderId: data.order_id }, 'Duplicate payment webhook ignored');
    return { received: true, duplicate: true, eventId };
  }

  const nextPaymentStatus =
    type === 'payment.succeeded' ? PaymentStatus.SUCCEEDED : PaymentStatus.FAILED;

  try {
    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: data.order_id },
        include: { payment: true },
      });

      if (!order) {
        throw new AppError('Order not found for payment webhook', 404, 'ORDER_NOT_FOUND');
      }

      if (order.total !== data.amount) {
        throw new AppError(
          `Payment amount ${data.amount} does not match order total ${order.total}`,
          400,
          'AMOUNT_MISMATCH'
        );
      }

      await tx.paymentWebhookEvent.create({
        data: {
          eventId,
          eventType: type,
          orderId: order.id,
          amount: data.amount,
        },
      });

      await tx.order.update({
        where: { id: order.id },
        data: { paymentStatus: nextPaymentStatus },
      });

      if (order.payment) {
        await tx.payment.update({
          where: { id: order.payment.id },
          data: {
            status: nextPaymentStatus,
            providerRef: eventId,
            paidAt: nextPaymentStatus === PaymentStatus.SUCCEEDED ? new Date() : null,
          },
        });
      }
    });

    logger.info(
      { eventId, orderId: data.order_id, type, status: nextPaymentStatus },
      'Payment webhook processed'
    );

    return { received: true, duplicate: false, eventId, status: nextPaymentStatus };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return { received: true, duplicate: true, eventId };
    }
    throw err;
  }
}
