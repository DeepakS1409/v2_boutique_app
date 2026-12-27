export type TabRouteName = 'index' | 'categories' | 'wishlist' | 'cart' | 'account';

export interface PromoBannerItem {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  accentColor: string;
  backgroundColor: string;
}

export interface CategoryItem {
  id: string;
  label: string;
  iconName: string;
  tint: string;
}

export interface ProductCardItem {
  id: string;
  title: string;
  category: string;
  price: string;
  originalPrice?: string;
  badge?: string;
  swatchColor: string;
}
