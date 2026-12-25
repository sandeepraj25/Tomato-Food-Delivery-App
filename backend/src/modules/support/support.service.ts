import { SupportSender, UserRole } from '@prisma/client';
import { prisma } from '../../config/database';
import { llmProvider } from '../../services/llm.service';
import { AuthenticatedUser } from '../../types/auth.types';
import { AppError } from '../../utils/AppError';
import { getTrackingSnapshot } from '../tracking/tracking.service';
import { AskSupportInput } from './support.schema';
import {
  buildGroundedFallbackAnswer,
  classifyOrderDelay,
  OrderSupportContext,
} from './support.tools';

/**
 * Controlled read-only lookup tool for customer support.
 * Enforces ownership so customers can never access another customer's order.
 */
async function lookupOrderContext(
  user: AuthenticatedUser,
  orderId?: string
): Promise<OrderSupportContext> {
  let targetOrderId = orderId;

  if (!targetOrderId) {
    if (user.role !== UserRole.CUSTOMER || !user.actorId) {
      throw new AppError('orderId is required', 400, 'ORDER_ID_REQUIRED');
    }
    const latestOrder = await prisma.order.findFirst({
      where: { customerId: user.actorId },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });
    if (!latestOrder) {
      throw new AppError('No orders found for your account', 404, 'ORDER_NOT_FOUND');
    }
    targetOrderId = latestOrder.id;
  }

  const order = await prisma.order.findUnique({
    where: { id: targetOrderId },
    include: {
      restaurant: { select: { name: true, prepTimeMinutes: true } },
      delivery: {
        include: {
          rider: { include: { user: { select: { name: true } } } },
        },
      },
    },
  });

  if (!order) {
    throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
  }

  if (user.role !== UserRole.ADMIN && order.customerId !== user.actorId) {
    throw new AppError('You do not have permission to access this order', 403, 'FORBIDDEN');
  }

  const tracking = await getTrackingSnapshot(order.id, user);
  const minutesSinceCreated = Math.max(
    0,
    Math.floor((Date.now() - order.createdAt.getTime()) / 60_000)
  );

  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    restaurantName: order.restaurant.name,
    prepTimeMinutes: order.restaurant.prepTimeMinutes,
    estimatedMinutes: order.estimatedMinutes,
    minutesSinceCreated,
    hasAssignedRider: Boolean(order.delivery),
    riderName: order.delivery?.rider.user.name ?? null,
    etaMinutes: tracking.etaMinutes,
    distanceRemainingKm: tracking.distanceRemainingKm,
  };
}

/**
 * Answers customer order questions using real DB/Redis state + optional LLM + safe fallback.
 */
export async function askCustomerSupport(user: AuthenticatedUser, input: AskSupportInput) {
  const ctx = await lookupOrderContext(user, input.orderId);
  const delay = classifyOrderDelay(ctx);
  const fallbackAnswer = buildGroundedFallbackAnswer(ctx, delay);

  const llmAnswer = await llmProvider.generateAnswer({
    systemPrompt:
      'You are Tomato food delivery customer support. Answer concisely using ONLY the provided factual order JSON. Never invent statuses, ETAs, or rider details.',
    userPrompt: `Customer question: "${input.question}"\nFactual order data: ${JSON.stringify({
      ...ctx,
      delayCategory: delay.category,
      delayReason: delay.reason,
    })}`,
  });

  const answer = llmAnswer ?? fallbackAnswer;

  // Persist conversation for auditability when the caller is a customer.
  if (user.actorId && user.role === UserRole.CUSTOMER) {
    const conversation = await prisma.supportConversation.create({
      data: {
        customerId: user.actorId,
        orderId: ctx.orderId,
        messages: {
          create: [
            { sender: SupportSender.USER, content: input.question },
            {
              sender: SupportSender.ASSISTANT,
              content: answer,
              delayCategory: delay.category,
              metadata: {
                status: ctx.status,
                etaMinutes: ctx.etaMinutes,
                usedLlm: Boolean(llmAnswer),
              },
            },
          ],
        },
      },
    });

    return {
      conversationId: conversation.id,
      orderId: ctx.orderId,
      orderStatus: ctx.status,
      delayCategory: delay.category,
      etaMinutes: ctx.etaMinutes,
      answer,
      usedFallback: !llmAnswer,
    };
  }

  return {
    orderId: ctx.orderId,
    orderStatus: ctx.status,
    delayCategory: delay.category,
    etaMinutes: ctx.etaMinutes,
    answer,
    usedFallback: !llmAnswer,
  };
}
