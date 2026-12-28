import { File, Paths } from 'expo-file-system';

import { API_CONFIG } from '@/constants/api';
import {
  ApiError,
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
  apiPut,
} from '@/services/apiClient';
import {
  AdminCategory,
  AdminCustomer,
  AdminCustomerDetail,
  AdminCustomerListResponse,
  AdminDashboardData,
  AdminNextOrderStatus,
  AdminOrder,
  AdminProduct,
  AdminProductPayload,
  AdminShippingLabelDetail,
  AdminShippingLabelRow,
  AdminSizeStock,
  AdminVisualSearchResult,
  StoreSettings,
} from '@/types/admin';
import { ApiResponse } from '@/types/api';
import { AuthResponseData, AuthUser } from '@/types/auth';

export async function adminLogin(
  identifier: string,
  password: string
): Promise<AuthResponseData> {
  const response = await apiPost<ApiResponse<AuthResponseData>>(
    '/admin/login',
    {
      identifier: identifier.trim(),
      password,
    }
  );
  return response.data;
}

export async function fetchAdminMe(
  token: string,
  signal?: AbortSignal
): Promise<AuthUser> {
  const response = await apiGet<ApiResponse<AuthUser>>('/admin/me', {
    token,
    signal,
  });
  return response.data;
}

export async function logoutAdmin(token: string): Promise<void> {
  await apiPost('/admin/logout', undefined, { token });
}

export async function fetchAdminDashboard(
  token: string,
  signal?: AbortSignal
): Promise<AdminDashboardData> {
  const response = await apiGet<ApiResponse<AdminDashboardData>>(
    '/admin/dashboard',
    { token, signal }
  );
  return response.data;
}

function normalizeStringArray(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => (typeof item === 'string' ? item.trim() : String(item ?? '').trim()))
      .filter((item) => item.length > 0);
  }
  if (raw && typeof raw === 'object') {
    return Object.values(raw)
      .map((item) => (typeof item === 'string' ? item.trim() : String(item ?? '').trim()))
      .filter((item) => item.length > 0);
  }
  return [];
}

function normalizeSizeStocks(raw: unknown): AdminSizeStock[] {
  if (Array.isArray(raw)) {
    return raw
      .map((entry): AdminSizeStock | null => {
        if (!entry || typeof entry !== 'object') return null;
        const record = entry as Record<string, unknown>;
        const size = String(record.size ?? '').trim();
        if (!size) return null;
        const qty = Number(record.stock ?? record.stock_quantity ?? 0);
        return {
          size,
          stock: Number.isFinite(qty) ? Math.max(0, Math.floor(qty)) : 0,
        };
      })
      .filter((entry): entry is AdminSizeStock => entry !== null);
  }

  if (raw && typeof raw === 'object') {
    return Object.entries(raw as Record<string, unknown>)
      .map(([key, value]): AdminSizeStock | null => {
        if (value && typeof value === 'object') {
          const record = value as Record<string, unknown>;
          const size = String(record.size ?? '').trim();
          if (!size) return null;
          const qty = Number(record.stock ?? record.stock_quantity ?? 0);
          return {
            size,
            stock: Number.isFinite(qty) ? Math.max(0, Math.floor(qty)) : 0,
          };
        }

        const size = key.trim();
        if (!size) return null;
        const qty = Number(value ?? 0);
        return {
          size,
          stock: Number.isFinite(qty) ? Math.max(0, Math.floor(qty)) : 0,
        };
      })
      .filter((entry): entry is AdminSizeStock => entry !== null);
  }

  return [];
}

function normalizeAdminProduct(raw: AdminProduct): AdminProduct {
  const sizeStocks = normalizeSizeStocks((raw as { sizeStocks?: unknown }).sizeStocks);
  const sizes = normalizeStringArray((raw as { sizes?: unknown }).sizes);
  const images = normalizeStringArray((raw as { images?: unknown }).images);
  const colours = normalizeStringArray((raw as { colours?: unknown }).colours);
  const preservedSizes = normalizeSizeStocks(
    (raw as { preservedSizes?: unknown }).preservedSizes
  );
  const stockNum = Number(raw.stock ?? 0);

  return {
    ...raw,
    name: String(raw.name ?? ''),
    slug: String(raw.slug ?? ''),
    category: String(raw.category ?? ''),
    description: String(raw.description ?? ''),
    sellingPrice: Number.isFinite(Number(raw.sellingPrice)) ? Number(raw.sellingPrice) : 0,
    originalPrice:
      raw.originalPrice !== null && raw.originalPrice !== undefined && Number.isFinite(Number(raw.originalPrice))
        ? Number(raw.originalPrice)
        : null,
    stock: Number.isFinite(stockNum) ? Math.max(0, Math.floor(stockNum)) : 0,
    primaryColour: String(raw.primaryColour ?? ''),
    primaryColourHex: String(raw.primaryColourHex ?? '#D8CBB8'),
    sizes: sizes.length > 0 ? sizes : sizeStocks.map((s) => s.size),
    sizeStocks,
    preservedSizes,
    colours,
    status: raw.status === 'draft' ? 'draft' : 'active',
    images,
  };
}

export async function fetchAdminProducts(
  token: string,
  signal?: AbortSignal
): Promise<AdminProduct[]> {
  const response = await apiGet<ApiResponse<AdminProduct[]>>(
    '/admin/products',
    { token, signal }
  );
  const list = Array.isArray(response.data) ? response.data : [];
  return list.map(normalizeAdminProduct);
}

export async function createAdminProduct(
  token: string,
  payload: AdminProductPayload
): Promise<AdminProduct> {
  const response = await apiPost<ApiResponse<AdminProduct>>(
    '/admin/products',
    payload,
    { token }
  );
  return normalizeAdminProduct(response.data);
}

export async function updateAdminProduct(
  token: string,
  id: string,
  payload: AdminProductPayload
): Promise<AdminProduct> {
  const response = await apiPut<ApiResponse<AdminProduct>>(
    `/admin/products/${encodeURIComponent(id)}`,
    payload,
    { token }
  );
  return normalizeAdminProduct(response.data);
}

export async function updateAdminProductStock(
  token: string,
  id: string,
  payload: { stock?: number; sizeStocks?: AdminSizeStock[] }
): Promise<AdminProduct> {
  const response = await apiPatch<ApiResponse<AdminProduct>>(
    `/admin/products/${encodeURIComponent(id)}/stock`,
    payload,
    { token }
  );
  return normalizeAdminProduct(response.data);
}

export async function deleteAdminProduct(
  token: string,
  id: string
): Promise<void> {
  await apiDelete(`/admin/products/${encodeURIComponent(id)}`, { token });
}

export async function fetchAdminCategories(
  token: string,
  signal?: AbortSignal
): Promise<AdminCategory[]> {
  const response = await apiGet<ApiResponse<AdminCategory[]>>(
    '/admin/categories',
    { token, signal }
  );
  return response.data;
}

export async function fetchAdminOrders(
  token: string,
  params?: { q?: string; status?: string },
  signal?: AbortSignal
): Promise<AdminOrder[]> {
  const response = await apiGet<ApiResponse<AdminOrder[]>>('/admin/orders', {
    token,
    params,
    signal,
  });
  return Array.isArray(response.data) ? response.data : [];
}

export async function updateAdminOrderStatus(
  token: string,
  id: string,
  status: AdminNextOrderStatus
): Promise<AdminOrder> {
  const response = await apiPatch<ApiResponse<AdminOrder>>(
    `/admin/orders/${encodeURIComponent(id)}/status`,
    { status },
    { token }
  );
  return response.data;
}

export async function markAdminOrderPaid(
  token: string,
  id: string
): Promise<AdminOrder> {
  const response = await apiPatch<ApiResponse<AdminOrder>>(
    `/admin/orders/${encodeURIComponent(id)}/payment-status`,
    undefined,
    { token }
  );
  return response.data;
}

export async function fetchAdminCustomers(
  token: string,
  params?: {
    status?: 'active' | 'deactivated';
    q?: string;
    per_page?: number;
    page?: number;
  },
  signal?: AbortSignal
): Promise<AdminCustomerListResponse> {
  const response = await apiGet<ApiResponse<AdminCustomerListResponse>>(
    '/admin/customers',
    { token, params, signal }
  );
  return response.data;
}

export async function fetchAdminCustomerDetail(
  token: string,
  id: string,
  signal?: AbortSignal
): Promise<AdminCustomerDetail> {
  const response = await apiGet<ApiResponse<AdminCustomerDetail>>(
    `/admin/customers/${encodeURIComponent(id)}`,
    { token, signal }
  );
  return response.data;
}

export async function deactivateAdminCustomer(
  token: string,
  id: string
): Promise<AdminCustomer> {
  const response = await apiDelete<ApiResponse<AdminCustomer>>(
    `/admin/customers/${encodeURIComponent(id)}`,
    { token }
  );
  return response.data;
}

export async function updateAdminStoreSettings(
  token: string,
  payload: StoreSettings
): Promise<StoreSettings> {
  const response = await apiPut<ApiResponse<StoreSettings>>(
    '/admin/store-settings',
    payload,
    { token }
  );
  return response.data;
}

export async function visualSearchAdminInventory(
  token: string,
  imageUri: string,
  mimeType = 'image/jpeg',
  base64Data?: string | null
): Promise<AdminVisualSearchResult> {
  const normalizedMime = mimeType.toLowerCase();
  const ext = normalizedMime.includes('png')
    ? 'png'
    : normalizedMime.includes('webp')
      ? 'webp'
      : 'jpg';

  let resolvedBase64 = base64Data?.trim() || null;
  if (!resolvedBase64 && imageUri) {
    try {
      const file = new File(imageUri);
      if (file.exists) {
        resolvedBase64 = await file.base64();
      }
    } catch {
      resolvedBase64 = null;
    }
  }

  let data: AdminVisualSearchResult | undefined;

  if (resolvedBase64) {
    const dataUri = resolvedBase64.startsWith('data:')
      ? resolvedBase64
      : `data:${normalizedMime || 'image/jpeg'};base64,${resolvedBase64}`;
    const response = await apiPost<ApiResponse<AdminVisualSearchResult>>(
      '/admin/inventory/visual-search',
      { imageBase64: dataUri },
      { token, timeoutMs: 45000 }
    );
    data = response.data;
  } else {
    const formData = new FormData();
    formData.append('image', {
      uri: imageUri,
      name: `query.${ext}`,
      type: normalizedMime || 'image/jpeg',
    } as unknown as Blob);

    let response: Response;
    try {
      response = await fetch(
        `${API_CONFIG.v1BaseUrl}/admin/inventory/visual-search`,
        {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );
    } catch (err) {
      throw new ApiError(
        err instanceof Error
          ? `Network error during visual search: ${err.message}`
          : 'Network error during visual search.',
        { isNetworkError: true }
      );
    }

    const json = (await response.json().catch(() => null)) as
      | (ApiResponse<AdminVisualSearchResult> & {
          message?: string;
          errors?: Record<string, string[]>;
        })
      | null;

    if (!response.ok || !json) {
      const firstFieldError = json?.errors
        ? Object.values(json.errors).flat()[0]
        : undefined;
      throw new ApiError(
        firstFieldError ||
          json?.message ||
          `Visual search failed (${response.status}).`,
        { status: response.status }
      );
    }
    data = json.data;
  }

  return {
    matches: Array.isArray(data?.matches)
      ? data.matches.map((m) => ({
          ...m,
          sizeStocks: normalizeSizeStocks(
            (m as { sizeStocks?: unknown }).sizeStocks
          ),
        }))
      : [],
    comparedCount: Number(data?.comparedCount ?? 0),
    thresholdPercent: Number(data?.thresholdPercent ?? 42),
  };
}

export async function fetchAdminShippingLabels(
  token: string,
  q?: string,
  signal?: AbortSignal
): Promise<AdminShippingLabelRow[]> {
  const response = await apiGet<ApiResponse<AdminShippingLabelRow[]>>(
    '/admin/shipping-labels',
    {
      token,
      params: q?.trim() ? { q: q.trim() } : undefined,
      signal,
    }
  );
  return Array.isArray(response.data) ? response.data : [];
}

export async function generateAdminShippingLabel(
  token: string,
  orderId: string
): Promise<AdminShippingLabelDetail> {
  const response = await apiPost<ApiResponse<AdminShippingLabelDetail>>(
    `/admin/shipping-labels/${encodeURIComponent(orderId)}/generate`,
    undefined,
    { token }
  );
  return response.data;
}

export async function fetchAdminShippingLabelDetail(
  token: string,
  orderId: string,
  signal?: AbortSignal
): Promise<AdminShippingLabelDetail> {
  const response = await apiGet<ApiResponse<AdminShippingLabelDetail>>(
    `/admin/shipping-labels/${encodeURIComponent(orderId)}`,
    { token, signal }
  );
  return response.data;
}

function extractScanCode(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      const qp =
        parsed.searchParams.get('scan') || parsed.searchParams.get('code');
      if (qp?.trim()) return qp.trim();
      const parts = parsed.pathname.split('/').filter(Boolean);
      const last = parts[parts.length - 1];
      if (last) return decodeURIComponent(last).trim();
    } catch {
      // Fallback to raw trimmed string
    }
  }
  return trimmed;
}

export async function scanAdminShippingLabel(
  token: string,
  code: string
): Promise<AdminShippingLabelDetail> {
  const cleanCode = extractScanCode(code);
  const response = await apiGet<ApiResponse<AdminShippingLabelDetail>>(
    `/admin/shipping-labels/scan/${encodeURIComponent(cleanCode)}`,
    { token }
  );
  return response.data;
}

export async function downloadAdminShippingLabelPdf(
  token: string,
  orderId: string,
  orderNumber: string
): Promise<string> {
  const safeOrderNum = (orderNumber || orderId).replace(/[^A-Za-z0-9._-]/g, '_');
  const url = `${API_CONFIG.v1BaseUrl}/admin/shipping-labels/${encodeURIComponent(orderId)}/pdf`;
  const destination = new File(Paths.cache, `V2-Label-${safeOrderNum}.pdf`);

  const downloaded = await File.downloadFileAsync(url, destination, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/pdf',
    },
    idempotent: true,
  });

  if (!downloaded.exists || downloaded.size === 0) {
    throw new ApiError('Downloaded PDF file is empty.');
  }

  const head = await downloaded.text();
  if (!head.startsWith('%PDF-')) {
    let message = 'Unable to download shipping label PDF.';
    try {
      const parsed = JSON.parse(head) as { message?: string };
      if (parsed?.message) {
        message = parsed.message;
      }
    } catch {
      // Keep default message
    }
    try {
      downloaded.delete();
    } catch {
      // Ignore cleanup errors
    }
    throw new ApiError(message);
  }

  return downloaded.uri;
}
