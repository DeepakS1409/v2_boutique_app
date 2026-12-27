import { apiDelete, apiGet, apiPost } from '@/services/apiClient';
import { ApiResponse } from '@/types/api';

export async function fetchWishlistIds(
  token: string,
  signal?: AbortSignal
): Promise<string[]> {
  const response = await apiGet<ApiResponse<string[]>>('/wishlist', {
    token,
    signal,
  });
  return Array.isArray(response.data) ? response.data : [];
}

export async function addToWishlistApi(
  token: string,
  productId: string
): Promise<string[]> {
  const response = await apiPost<ApiResponse<string[]>>(
    '/wishlist',
    { productId },
    { token }
  );
  return Array.isArray(response.data) ? response.data : [];
}

export async function removeFromWishlistApi(
  token: string,
  productId: string
): Promise<string[]> {
  const response = await apiDelete<ApiResponse<string[]>>(
    `/wishlist/${encodeURIComponent(productId)}`,
    undefined,
    { token }
  );
  return Array.isArray(response.data) ? response.data : [];
}
