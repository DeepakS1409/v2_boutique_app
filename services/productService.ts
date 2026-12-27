import { apiGet } from '@/services/apiClient';
import {
  ApiCategory,
  ApiProduct,
  ApiResponse,
  PaginatedApiResponse,
} from '@/types/api';

export interface ProductQueryParams {
  page?: number;
  per_page?: number;
  category?: string;
  q?: string;
  sort?: 'recommended' | 'newest' | 'price_asc' | 'price_desc';
  featured?: boolean;
  in_stock?: boolean;
}

function filterInStock(products: ApiProduct[]): ApiProduct[] {
  return products.filter((item) => item.in_stock && item.stock_quantity > 0);
}

export async function fetchCategories(signal?: AbortSignal): Promise<ApiCategory[]> {
  const response = await apiGet<ApiResponse<ApiCategory[]>>('/categories', { signal });
  return Array.isArray(response.data) ? response.data : [];
}

export async function fetchProducts(
  params: ProductQueryParams = {},
  signal?: AbortSignal
): Promise<PaginatedApiResponse<ApiProduct>> {
  const response = await apiGet<PaginatedApiResponse<ApiProduct>>('/products', {
    params: {
      page: params.page ?? 1,
      per_page: params.per_page ?? 10,
      category: params.category,
      q: params.q,
      sort: params.sort,
      featured: params.featured,
      in_stock: params.in_stock ?? true,
    },
    signal,
  });

  return {
    ...response,
    data: filterInStock(Array.isArray(response.data) ? response.data : []),
  };
}

export async function fetchFeaturedProducts(
  limit = 4,
  signal?: AbortSignal
): Promise<ApiProduct[]> {
  const response = await apiGet<ApiResponse<ApiProduct[]>>('/products/featured', {
    params: { limit },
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
