import { NextFunction, Request, Response } from 'express';
import { trackingPubSub, TrackingEventPayload } from './tracking.pubsub';
import { getTrackingSnapshot } from './tracking.service';

function writeSseEvent(res: Response, payload: TrackingEventPayload): void {
  res.write(`id: ${payload.id}\n`);
  res.write(`event: ${payload.event}\n`);
  res.write(`data: ${JSON.stringify(payload.data)}\n\n`);
}

/**
 * SSE endpoint: streams initial snapshot, live rider location/status events, and 15s heartbeats.
 */
export async function streamOrderTracking(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const orderId = String(req.params.id);
    const snapshot = await getTrackingSnapshot(orderId, req.user!);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    writeSseEvent(res, {
      id: `snap-${Date.now()}`,
      event: 'snapshot',
      data: snapshot as unknown as Record<string, unknown>,
    });

    const lastEventId = req.header('Last-Event-ID');
    if (lastEventId) {
      const missed = await trackingPubSub.getMissedEvents(orderId, lastEventId);
      for (const evt of missed) {
        writeSseEvent(res, evt);
      }
    }

    const unsubscribe = await trackingPubSub.subscribe(orderId, (payload) => {
      writeSseEvent(res, payload);
    });

    const heartbeatInterval = setInterval(() => {
      res.write(`: heartbeat ${Date.now()}\n\n`);
    }, 15_000);

    req.on('close', () => {
      clearInterval(heartbeatInterval);
      void unsubscribe();
      res.end();
    });
  } catch (err) {
    next(err);
  }
}
