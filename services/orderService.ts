import { apiGet, apiPost } from '@/services/apiClient';
import { ApiResponse } from '@/types/api';
import {
  CustomerOrder,
  PlaceOrderPayload,
  PlaceOrderResponseData,
  SavedAddress,
  StoreSettings,
} from '@/types/order';

export async function fetchStoreSettings(
  signal?: AbortSignal
): Promise<StoreSettings> {
  const response = await apiGet<ApiResponse<StoreSettings>>('/store-settings', {
    signal,
  });
  return response.data;
}

export async function fetchSavedAddresses(
  token: string,
  signal?: AbortSignal
): Promise<SavedAddress[]> {
  const response = await apiGet<ApiResponse<SavedAddress[]>>(
    '/account/addresses',
    { token, signal }
  );
  return Array.isArray(response.data) ? response.data : [];
}

export async function placeOrderApi(
  token: string,
  payload: PlaceOrderPayload
): Promise<PlaceOrderResponseData> {
  const response = await apiPost<ApiResponse<PlaceOrderResponseData>>(
    '/orders',
    payload,
    { token }
  );
  return response.data;
}

export async function fetchCustomerOrders(
  token: string,
  signal?: AbortSignal
): Promise<CustomerOrder[]> {
  const response = await apiGet<ApiResponse<CustomerOrder[]>>('/orders', {
    token,
    signal,
  });
  return Array.isArray(response.data) ? response.data : [];
}

export async function fetchCustomerOrderByNumber(
  token: string,
  orderNumber: string,
  signal?: AbortSignal
): Promise<CustomerOrder> {
  const response = await apiGet<ApiResponse<CustomerOrder>>(
    `/orders/${encodeURIComponent(orderNumber)}`,
    { token, signal }
  );
  return response.data;
}
