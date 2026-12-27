import { apiDelete, apiGet, apiPut } from '@/services/apiClient';
import { ApiResponse } from '@/types/api';
import {
  CartItem,
  RemoveCartItemPayload,
  UpsertCartItemPayload,
} from '@/types/cart';

export async function fetchCart(
  token: string,
  signal?: AbortSignal
): Promise<CartItem[]> {
  const response = await apiGet<ApiResponse<CartItem[]>>('/cart', {
    token,
    signal,
  });
  return Array.isArray(response.data) ? response.data : [];
}

export async function upsertCartItem(
  token: string,
  payload: UpsertCartItemPayload
): Promise<void> {
  await apiPut<ApiResponse<unknown>>('/cart/items', payload, { token });
}

export async function removeCartItem(
  token: string,
  payload: RemoveCartItemPayload
): Promise<void> {
  await apiDelete<ApiResponse<unknown>>('/cart/items', payload, { token });
}
