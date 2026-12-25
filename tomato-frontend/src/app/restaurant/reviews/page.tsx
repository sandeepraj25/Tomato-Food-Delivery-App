'use client';

import { useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Card, CardContent, EmptyState, RatingBadge, Skeleton, Textarea } from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { formatDate } from '@/lib/formatters';
import { useRestaurantStore } from '@/stores';

export default function RestaurantReviewsPage() {
  const hydrated = useHydrated();
  const reviews = useRestaurantStore((state) => state.reviews);
  const restaurant = useRestaurantStore((state) => state.restaurant);
  const replyToReview = useRestaurantStore((state) => state.replyToReview);

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  if (!hydrated) return <Skeleton className="h-64 w-full" />;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Reviews & Ratings</h1>
          <p className="text-sm text-gray-500">Respond to customer feedback for {restaurant.name}.</p>
        </div>
        <RatingBadge rating={restaurant.rating} count={restaurant.reviewCount} size="md" />
      </div>

      {reviews.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-6 w-6" />}
          title="No reviews yet"
          description="Customer reviews will appear here after completed deliveries."
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <Card key={rev.id}>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-gray-900">{rev.customerName}</p>
                    <p className="text-xs text-gray-400">
                      Order {rev.orderId} · {formatDate(rev.createdAt)}
                    </p>
                  </div>
                  <RatingBadge rating={rev.rating} />
                </div>

                <p className="text-sm leading-relaxed text-gray-700">{rev.comment}</p>

                {rev.reply ? (
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3">
                    <p className="text-xs font-bold text-emerald-800">Your reply</p>
                    <p className="mt-0.5 text-sm text-gray-700">{rev.reply}</p>
                  </div>
                ) : (
                  <div className="space-y-2 border-t border-gray-100 pt-3">
                    <Textarea
                      rows={2}
                      placeholder="Write a polite reply to this customer..."
                      value={replyDrafts[rev.id] ?? ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                      }
                    />
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        disabled={!replyDrafts[rev.id]?.trim()}
                        onClick={() => {
                          const text = replyDrafts[rev.id]?.trim();
                          if (!text) return;
                          replyToReview(rev.id, text);
                          setReplyDrafts((prev) => ({ ...prev, [rev.id]: '' }));
                          toast.success('Reply published (demo).');
                        }}
                      >
                        <Send className="h-3.5 w-3.5" />
                        Post Reply
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
