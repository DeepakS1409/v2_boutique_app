import { USE_SAMPLE_PRODUCTS_FALLBACK } from '@/constants/sampleConfig';
import { SAMPLE_CATEGORIES, SAMPLE_PRODUCTS } from '@/constants/sampleProducts';
import { ProductQueryParams } from '@/services/productService';
import { ApiCategory, ApiProduct, PaginatedApiResponse } from '@/types/api';

export function isSampleModeEnabled(): boolean {
  return USE_SAMPLE_PRODUCTS_FALLBACK;
}

export function isSampleProduct(product?: ApiProduct | null): boolean {
  return Boolean(product?.id?.startsWith('sample-'));
}

export function getSampleCategories(): ApiCategory[] {
  return SAMPLE_CATEGORIES;
}

export function getSampleFeaturedProducts(limit = 4): ApiProduct[] {
  return SAMPLE_PRODUCTS.filter((p) => p.is_featured).slice(0, limit);
}

export function getSampleProductsPage(
  params: ProductQueryParams = {}
): PaginatedApiResponse<ApiProduct> {
  const page = Math.max(1, params.page ?? 1);
  const perPage = Math.max(1, params.per_page ?? 10);

  let filtered = [...SAMPLE_PRODUCTS];

  if (params.category) {
    const cat = params.category.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.category?.slug.toLowerCase() === cat ||
        p.category?.name.toLowerCase() === cat
    );
  }

  if (params.q) {
    const term = params.q.trim().toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        p.category?.name.toLowerCase().includes(term) ||
        p.description?.toLowerCase().includes(term) ||
        p.primary_colour?.toLowerCase().includes(term)
    );
  }

  if (params.sort === 'price_asc') {
    filtered.sort((a, b) => a.selling_price - b.selling_price);
  } else if (params.sort === 'price_desc') {
    filtered.sort((a, b) => b.selling_price - a.selling_price);
  } else if (params.sort === 'recommended') {
    filtered.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
  }

  const total = filtered.length;
  const lastPage = Math.max(1, Math.ceil(total / perPage));
  const start = (page - 1) * perPage;
  const data = filtered.slice(start, start + perPage);

  return {
    success: true,
    data,
    meta: {
      current_page: page,
      per_page: perPage,
      total,
      last_page: lastPage,
    },
  };
}

export function getSampleProductBySlug(slug: string): ApiProduct | null {
  return SAMPLE_PRODUCTS.find((p) => p.slug === slug) ?? null;
}
