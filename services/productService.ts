import { apiGet } from '@/services/apiClient';
import {
  ApiCategory,
  ApiProduct,
  ApiResponse,
  PaginatedApiResponse,
} from '@/types/api';

export type ProductSortOption =
  | 'recommended'
  | 'newest'
  | 'price_asc'
  | 'price_desc';

export interface ProductQueryParams {
  page?: number;
  per_page?: number;
  category?: string;
  q?: string;
  min_price?: number;
  max_price?: number;
  sort?: ProductSortOption;
  featured?: boolean;
  in_stock?: boolean;
  size?: string;
  colour?: string;
}

function filterInStock(products: ApiProduct[]): ApiProduct[] {
  return products.filter((item) => item.in_stock && item.stock_quantity > 0);
}

function normalizePositiveInt(
  value: number | undefined,
  fallback: number,
  max?: number
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  const intVal = Math.max(1, Math.floor(value));
  return max ? Math.min(max, intVal) : intVal;
}

export async function fetchCategories(signal?: AbortSignal): Promise<ApiCategory[]> {
  const response = await apiGet<ApiResponse<ApiCategory[]>>('/categories', { signal });
  return Array.isArray(response.data) ? response.data : [];
}

export async function fetchProducts(
  params: ProductQueryParams = {},
  signal?: AbortSignal
): Promise<PaginatedApiResponse<ApiProduct>> {
  const page = normalizePositiveInt(params.page, 1);
  const perPage = normalizePositiveInt(params.per_page, 12, 50);

  const response = await apiGet<Partial<PaginatedApiResponse<ApiProduct>>>('/products', {
    params: {
      page,
      per_page: perPage,
      category: params.category,
      q: params.q,
      min_price: params.min_price,
      max_price: params.max_price,
      sort: params.sort,
      featured: params.featured,
      in_stock: params.in_stock,
      size: params.size,
      colour: params.colour,
    },
    signal,
  });

  const items = filterInStock(Array.isArray(response.data) ? response.data : []);
  const meta = response.meta ?? {
    current_page: page,
    per_page: perPage,
    total: items.length,
    last_page: 1,
  };

  return {
    success: response.success ?? true,
    data: items,
    meta,
    message: response.message,
  };
}

export async function fetchFeaturedProducts(
  limit = 4,
  signal?: AbortSignal
): Promise<ApiProduct[]> {
  const safeLimit = normalizePositiveInt(limit, 4, 12);
  const response = await apiGet<ApiResponse<ApiProduct[]>>('/products/featured', {
    params: { limit: safeLimit },
    signal,
  });

  return filterInStock(Array.isArray(response.data) ? response.data : []);
}

export async function fetchProductBySlug(
  slug: string,
  signal?: AbortSignal
): Promise<ApiProduct> {
  const response = await apiGet<ApiResponse<ApiProduct>>(
    `/products/${encodeURIComponent(slug)}`,
    { signal }
  );
  return response.data;
}
