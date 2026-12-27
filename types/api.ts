export interface ApiCategory {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  image_url?: string | null;
  products_count?: number;
}

export interface ApiProductImage {
  position: number;
  url: string;
}

export interface ApiProductSize {
  label: string;
  available: boolean;
  stock_quantity: number;
}

export interface ApiProductColour {
  name: string;
  hex: string;
  available: boolean;
}

export interface ApiProduct {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  category?: {
    id: string;
    name: string;
    slug: string;
  } | null;
  selling_price: number;
  original_price?: number | null;
  discount_percent?: number | null;
  currency?: string;
  stock_quantity: number;
  in_stock: boolean;
  stock_label: string;
  is_featured: boolean;
  material?: string | null;
  badge?: string | null;
  edition_code?: string | null;
  collection_tag?: string | null;
  silhouette_note?: string | null;
  tags?: string[];
  images?: ApiProductImage[];
  primary_image?: string | null;
  secondary_image?: string | null;
  primary_colour?: string | null;
  primary_colour_hex?: string | null;
  sizes?: ApiProductSize[];
  colours?: ApiProductColour[];
}

export interface PaginationMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedApiResponse<T> {
  success: boolean;
  data: T[];
  meta: PaginationMeta;
  message?: string;
}
