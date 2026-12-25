import { apiClient } from '@/lib/api-client';
import { BackendOfferItem, mapBackendOfferToFrontend } from './adapters';

export async function updateRiderLocationApi(
  riderId: string,
  lat: number,
  lng: number,
  isOnline = true
) {
  return apiClient.post(`/api/riders/${riderId}/location`, { lat, lng, isOnline });
}

export async function getRiderOffersApi(riderId: string) {
  const res = await apiClient.get<{ offers: BackendOfferItem[] }>(`/api/riders/${riderId}/offers`);
  return res.offers.map(mapBackendOfferToFrontend);
}

export async function acceptRiderOfferApi(riderId: string, offerId: string) {
  return apiClient.post(`/api/riders/${riderId}/offers/${offerId}/accept`);
}

export async function rejectRiderOfferApi(riderId: string, offerId: string) {
  return apiClient.post(`/api/riders/${riderId}/offers/${offerId}/reject`);
}
