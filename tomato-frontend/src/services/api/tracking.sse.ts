import { apiClient } from '@/lib/api-client';
import { env } from '@/lib/env';
import { getStoredJwtToken } from './adapters';

export interface TrackingHandlers {
  onSnapshot?: (data: unknown) => void;
  onLocation?: (data: unknown) => void;
  onStatus?: (data: unknown) => void;
  onRiderAssigned?: (data: unknown) => void;
  onError?: (err: Event) => void;
}

/**
 * Connects to GET /api/orders/:id/track via Server-Sent Events (EventSource).
 */
export function subscribeToOrderTracking(orderId: string, handlers: TrackingHandlers): () => void {
  const baseUrl = env.trackingUrl || env.apiUrl;
  const token = getStoredJwtToken();
  const url = `${baseUrl}/api/orders/${orderId}/track${token ? `?token=${encodeURIComponent(token)}` : ''}`;

  const source = new EventSource(url);

  source.addEventListener('snapshot', (evt) => {
    handlers.onSnapshot?.(JSON.parse((evt as MessageEvent).data));
  });

  source.addEventListener('location', (evt) => {
    handlers.onLocation?.(JSON.parse((evt as MessageEvent).data));
  });

  source.addEventListener('status', (evt) => {
    handlers.onStatus?.(JSON.parse((evt as MessageEvent).data));
  });

  source.addEventListener('rider_assigned', (evt) => {
    handlers.onRiderAssigned?.(JSON.parse((evt as MessageEvent).data));
  });

  source.onerror = (err) => {
    handlers.onError?.(err);
  };

  return () => {
    source.close();
  };
}

export async function askSupportApi(question: string, orderId?: string) {
  return apiClient.post<{
    success: boolean;
    data: {
      orderId: string;
      orderStatus: string;
      delayCategory: string;
      etaMinutes: number | null;
      answer: string;
      usedFallback: boolean;
    };
  }>('/api/support/ask', { question, orderId });
}
