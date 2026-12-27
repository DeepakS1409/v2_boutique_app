import { CategoryItem, ProductCardItem, PromoBannerItem } from '@/types/navigation';

export const PROMO_BANNERS: PromoBannerItem[] = [
  {
    id: 'festive-edit',
    tag: 'FESTIVE EDIT',
    title: 'Handcrafted Ethnic Wear',
    subtitle: 'Curated kurtis, silk sarees & occasion sets',
    accentColor: '#9B2C48',
    backgroundColor: '#F9EEF1',
  },
  {
    id: 'new-season',
    tag: 'NEW SEASON',
    title: 'V2 Signature Collection',
    subtitle: 'Lightweight cottons & modern silhouettes',
    accentColor: '#B89352',
    backgroundColor: '#F4EDE0',
  },
  {
    id: 'bridal-studio',
    tag: 'BOUTIQUE SPECIAL',
    title: 'Artisan Embroidery',
    subtitle: 'Timeless zari, mirror work & dupattas',
    accentColor: '#2A2623',
    backgroundColor: '#F3EFE9',
  },
];

export const HOME_CATEGORIES: CategoryItem[] = [
  { id: 'kurtis', label: 'Kurtis', iconName: 'shirt-outline', tint: '#9B2C48' },
  { id: 'sarees', label: 'Sarees', iconName: 'sparkles-outline', tint: '#B89352' },
  { id: 'sets', label: 'Ethnic Sets', iconName: 'layers-outline', tint: '#6E5042' },
  { id: 'lehengas', label: 'Lehengas', iconName: 'ribbon-outline', tint: '#9B2C48' },
  { id: 'dupattas', label: 'Dupattas', iconName: 'albums-outline', tint: '#7A6340' },
  { id: 'jewellery', label: 'Jewellery', iconName: 'diamond-outline', tint: '#B89352' },
  { id: 'footwear', label: 'Footwear', iconName: 'footsteps-outline', tint: '#4E4742' },
  { id: 'festive', label: 'Festive', iconName: 'flower-outline', tint: '#9B2C48' },
];

export const NEW_ARRIVALS: ProductCardItem[] = [
  {
    id: 'na-1',
    title: 'Chanderi Silk Kurta Set',
    category: 'Ethnic Sets',
    price: '₹1,899',
    originalPrice: '₹2,499',
    badge: 'NEW',
    swatchColor: '#F2E5DC',
  },
  {
    id: 'na-2',
    title: 'Banarasi Zari Woven Saree',
    category: 'Sarees',
    price: '₹3,299',
    originalPrice: '₹4,199',
    badge: 'NEW',
    swatchColor: '#F5E8EB',
  },
  {
    id: 'na-3',
    title: 'Cotton Chikankari Kurti',
    category: 'Kurtis',
    price: '₹1,199',
    badge: 'PURE COTTON',
    swatchColor: '#EDEBE6',
  },
  {
    id: 'na-4',
    title: 'Organza Floral Dupatta',
    category: 'Dupattas',
    price: '₹899',
    originalPrice: '₹1,199',
    swatchColor: '#F4EDE0',
  },
];

export const TRENDING_PRODUCTS: ProductCardItem[] = [
  {
    id: 'tr-1',
    title: 'Embroidered Anarkali Gown',
    category: 'Festive',
    price: '₹2,799',
    originalPrice: '₹3,599',
    badge: 'TRENDING',
    swatchColor: '#F3E7E9',
  },
  {
    id: 'tr-2',
    title: 'Kundan Pearl Jhumka Set',
    category: 'Jewellery',
    price: '₹699',
    originalPrice: '₹999',
    badge: 'BESTSELLER',
    swatchColor: '#F5EFE2',
  },
  {
    id: 'tr-3',
    title: 'Pastel Mirror Work Lehenga',
    category: 'Lehengas',
    price: '₹4,499',
    badge: 'TRENDING',
    swatchColor: '#EFECE8',
  },
  {
    id: 'tr-4',
    title: 'Zardozi Mojaris',
    category: 'Footwear',
    price: '₹1,099',
    originalPrice: '₹1,499',
    swatchColor: '#F1EAE0',
  },
];
