import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { INITIAL_ORDERS } from '@/data/orders';
import { ORDER_STATUS_META } from '@/lib/constants';
import type { Order, OrderStatus } from '@/types';

interface OrdersState {
  orders: Order[];
  placeOrder: (order: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'updatedAt' | 'timeline'>) => Order;
  cancelOrder: (orderId: string, reason: string) => { ok: boolean; message: string };
  updateOrderStatus: (orderId: string, status: OrderStatus, note?: string) => void;
  assignRider: (orderId: string, rider: { id: string; name: string; phone: string }) => void;
}

const CANCELLABLE_STATUSES: OrderStatus[] = ['pending', 'confirmed'];

export const useOrdersStore = create<OrdersState>()(
  persist(
    (set, get) => ({
      orders: INITIAL_ORDERS,

      placeOrder: (draft) => {
        const now = new Date().toISOString();
        const sequence = 1042 + get().orders.length;
        const newOrder: Order = {
          ...draft,
          id: `ord-${Date.now()}`,
          orderNumber: `TMT-2026-${sequence}`,
          createdAt: now,
          updatedAt: now,
          timeline: [
            {
              status: draft.status,
              label: ORDER_STATUS_META[draft.status].label,
              timestamp: now,
              note: 'Order submitted via Tomato frontend demo.',
            },
          ],
        };

        set((state) => ({
          orders: [newOrder, ...state.orders],
        }));

        return newOrder;
      },

      cancelOrder: (orderId, reason) => {
        const order = get().orders.find((o) => o.id === orderId);
        if (!order) return { ok: false, message: 'Order not found.' };
        if (!CANCELLABLE_STATUSES.includes(order.status)) {
          return {
            ok: false,
            message: 'Orders already being prepared or out for delivery cannot be cancelled.',
          };
        }

        const now = new Date().toISOString();
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: 'cancelled',
                  paymentStatus: o.paymentMethod === 'cod' ? 'pending' : 'refunded',
                  estimatedMinutes: 0,
                  updatedAt: now,
                  timeline: [
                    ...o.timeline,
                    {
                      status: 'cancelled',
                      label: 'Order Cancelled',
                      timestamp: now,
                      note: reason || 'Cancelled by customer.',
                    },
                  ],
                }
              : o
          ),
        }));

        return { ok: true, message: `Order ${order.orderNumber} has been cancelled.` };
      },

      updateOrderStatus: (orderId, status, note) => {
        const now = new Date().toISOString();
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status,
                  estimatedMinutes: status === 'delivered' || status === 'cancelled' ? 0 : o.estimatedMinutes,
                  updatedAt: now,
                  timeline: [
                    ...o.timeline,
                    {
                      status,
                      label: ORDER_STATUS_META[status].label,
                      timestamp: now,
                      note,
                    },
                  ],
                }
              : o
          ),
        }));
      },

      assignRider: (orderId, rider) => {
        const now = new Date().toISOString();
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  riderId: rider.id,
                  riderName: rider.name,
                  riderPhone: rider.phone,
                  updatedAt: now,
                }
              : o
          ),
        }));
      },
    }),
    {
      name: 'tomato-orders',
    }
  )
);
