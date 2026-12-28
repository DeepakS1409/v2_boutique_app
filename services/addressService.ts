import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from '@/services/apiClient';
import { ApiResponse } from '@/types/api';
import { DeliveryAddressInput, SavedAddress } from '@/types/order';

export interface SaveAddressPayload extends DeliveryAddressInput {
  isDefault?: boolean;
}

function toBackendBody(payload: SaveAddressPayload) {
  return {
    full_name: payload.fullName.trim(),
    mobile_number: payload.mobileNumber.replace(/\D/g, '').slice(-10),
    house_flat: payload.houseFlat.trim(),
    street: payload.street.trim(),
    area: payload.area.trim(),
    city: payload.city.trim(),
    state: payload.state.trim(),
    pin_code: payload.pinCode.trim(),
    landmark: payload.landmark?.trim() || null,
    is_default: payload.isDefault,
  };
}

export async function listSavedAddresses(
  token: string,
  signal?: AbortSignal
): Promise<SavedAddress[]> {
  const res = await apiGet<ApiResponse<SavedAddress[]>>('/account/addresses', {
    token,
    signal,
  });
  return Array.isArray(res.data) ? res.data : [];
}

export async function createSavedAddress(
  token: string,
  payload: SaveAddressPayload
): Promise<SavedAddress> {
  const res = await apiPost<ApiResponse<SavedAddress>>(
    '/account/addresses',
    toBackendBody(payload),
    { token }
  );
  return res.data;
}

export async function updateSavedAddress(
  token: string,
  id: string,
  payload: SaveAddressPayload
): Promise<SavedAddress> {
  const res = await apiPut<ApiResponse<SavedAddress>>(
    `/account/addresses/${encodeURIComponent(id)}`,
    toBackendBody(payload),
    { token }
  );
  return res.data;
}

export async function deleteSavedAddress(
  token: string,
  id: string
): Promise<void> {
  await apiDelete<ApiResponse<unknown>>(
    `/account/addresses/${encodeURIComponent(id)}`,
    undefined,
    { token }
  );
}

export async function setDefaultSavedAddress(
  token: string,
  id: string
): Promise<SavedAddress> {
  const res = await apiPatch<ApiResponse<SavedAddress>>(
    `/account/addresses/${encodeURIComponent(id)}/default`,
    undefined,
    { token }
  );
  return res.data;
}
