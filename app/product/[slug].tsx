import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorStateView } from '@/components/ErrorStateView';
import { resolveImageUrl } from '@/constants/api';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { ApiError, fetchProductBySlug } from '@/services';
import { ApiProduct } from '@/types/api';
import { formatPrice } from '@/utils/formatters';

export default function ProductDetailsScreen() {
  const { width } = useWindowDimensions();
  const { slug } = useLocalSearchParams<{ slug: string }>();

  const [product, setProduct] = useState<ApiProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const loadProduct = useCallback(async () => {
    if (!slug) {
      setErrorMessage('Invalid product reference.');
      setLoading(false);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setErrorMessage(null);

    try {
      const data = await fetchProductBySlug(String(slug), controller.signal);
      setProduct(data);
      const firstAvailable = data.sizes?.find(
        (s) => s.available && s.stock_quantity > 0
      );
      setSelectedSize(firstAvailable?.label ?? null);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to load product details.'
      );
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadProduct();
    }, 0);
    return () => {
      clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [loadProduct]);

  const galleryUrls = (() => {
    if (!product) return [];
    const fromImages =
      product.images
        ?.map((img) => resolveImageUrl(img.url))
        .filter((u): u is string => Boolean(u)) ?? [];
    if (fromImages.length > 0) return fromImages;

    const fallbacks = [
      resolveImageUrl(product.primary_image),
      resolveImageUrl(product.secondary_image),
    ].filter((u): u is string => Boolean(u));
    return fallbacks;
  })();

  const availableSizes =
    product?.sizes?.filter((s) => s.available && s.stock_quantity > 0) ?? [];

  const availableColours = (() => {
    if (!product) return [];
    const list = product.colours?.filter((c) => c.available) ?? [];
    if (list.length > 0) return list;
    if (product.primary_colour) {
      return [
        {
          name: product.primary_colour,
          hex: product.primary_colour_hex || '#D8CBB8',
          available: product.in_stock,
        },
      ];
    }
    return [];
  })();

  const handleGalleryScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const idx = Math.round(event.nativeEvent.contentOffset.x / width);
    if (idx >= 0 && idx < galleryUrls.length) {
      setActiveImageIndex(idx);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color={Colors.obsidian} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {product?.name || 'Product Details'}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={Colors.rosewood} />
          <Text style={styles.loadingText}>Loading product details...</Text>
        </View>
      ) : errorMessage || !product ? (
        <View style={styles.errorWrap}>
          <ErrorStateView
            title="Product Unavailable"
            message={errorMessage || 'This product could not be found.'}
            onRetry={loadProduct}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.galleryContainer}>
            {galleryUrls.length > 0 ? (
              <>
                <ScrollView
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onMomentumScrollEnd={handleGalleryScrollEnd}
                >
                  {galleryUrls.map((uri, idx) => (
                    <Image
                      key={`${uri}-${idx}`}
                      source={{ uri }}
                      style={[styles.galleryImage, { width }]}
                      resizeMode="cover"
                    />
                  ))}
                </ScrollView>

                {galleryUrls.length > 1 ? (
                  <View style={styles.dots}>
                    {galleryUrls.map((_, idx) => (
                      <View
                        key={idx}
                        style={[
                          styles.dot,
                          idx === activeImageIndex ? styles.dotActive : null,
                        ]}
                      />
                    ))}
                  </View>
                ) : null}
              </>
            ) : (
              <View style={[styles.galleryPlaceholder, { width }]}>
                <Ionicons name="shirt-outline" size={48} color={Colors.slate} />
              </View>
            )}
          </View>

          <View style={styles.infoSection}>
            <View style={styles.metaRow}>
              <Text style={styles.categoryTag}>
                {product.category?.name || 'V2 BOUTIQUE'}
              </Text>
              <Text
                style={[
                  styles.stockPill,
                  product.in_stock ? styles.stockOk : styles.stockOut,
                ]}
              >
                {product.stock_label}
              </Text>
            </View>

            <Text style={styles.productName}>{product.name}</Text>

            <View style={styles.priceRow}>
              <Text style={styles.price}>
                {formatPrice(product.selling_price, product.currency)}
              </Text>
              {product.original_price &&
              product.original_price > product.selling_price ? (
                <Text style={styles.originalPrice}>
                  {formatPrice(product.original_price, product.currency)}
                </Text>
              ) : null}
              {product.discount_percent ? (
                <Text style={styles.discountText}>
                  {product.discount_percent}% OFF
                </Text>
              ) : null}
            </View>

            {availableSizes.length > 0 ? (
              <View style={styles.block}>
                <Text style={styles.blockTitle}>Available Sizes</Text>
                <View style={styles.chipRow}>
                  {availableSizes.map((size) => {
                    const isSelected = selectedSize === size.label;
                    return (
                      <Pressable
                        key={size.label}
                        onPress={() => setSelectedSize(size.label)}
                        style={[
                          styles.sizeChip,
                          isSelected ? styles.sizeChipActive : null,
                        ]}
                      >
                        <Text
                          style={[
                            styles.sizeChipText,
                            isSelected ? styles.sizeChipTextActive : null,
                          ]}
                        >
                          {size.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {availableColours.length > 0 ? (
              <View style={styles.block}>
                <Text style={styles.blockTitle}>Available Colours</Text>
                <View style={styles.chipRow}>
                  {availableColours.map((colour) => (
                    <View key={colour.name} style={styles.colourChip}>
                      <View
                        style={[
                          styles.colourSwatch,
                          { backgroundColor: colour.hex || Colors.champagne },
                        ]}
                      />
                      <Text style={styles.colourName}>{colour.name}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {product.material ? (
              <View style={styles.block}>
                <Text style={styles.blockTitle}>Fabric & Material</Text>
                <Text style={styles.bodyText}>{product.material}</Text>
              </View>
            ) : null}

            {product.description ? (
              <View style={styles.block}>
                <Text style={styles.blockTitle}>Description</Text>
                <Text style={styles.bodyText}>{product.description}</Text>
              </View>
            ) : null}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.ivory,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.warmWhite,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...Typography.subheading,
    color: Colors.obsidian,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: Spacing.sm,
  },
  headerSpacer: {
    width: 36,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  loadingText: {
    ...Typography.body,
    color: Colors.slate,
  },
  errorWrap: {
    padding: Spacing.lg,
  },
  scrollContent: {
    paddingBottom: Spacing.xxl,
  },
  galleryContainer: {
    backgroundColor: Colors.surfaceSoft,
    position: 'relative',
  },
  galleryImage: {
    height: 340,
  },
  galleryPlaceholder: {
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.warmWhite,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.border,
  },
  dotActive: {
    width: 16,
    backgroundColor: Colors.rosewood,
  },
  infoSection: {
    padding: Spacing.lg,
    backgroundColor: Colors.warmWhite,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  categoryTag: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: Colors.champagne,
    textTransform: 'uppercase',
  },
  stockPill: {
    fontSize: 11,
    fontWeight: '600',
  },
  stockOk: {
    color: Colors.slate,
  },
  stockOut: {
    color: Colors.rosewood,
  },
  productName: {
    ...Typography.heading,
    fontSize: 20,
    color: Colors.obsidian,
    marginBottom: Spacing.sm,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  price: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  originalPrice: {
    fontSize: 14,
    color: Colors.mutedText,
    textDecorationLine: 'line-through',
  },
  discountText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.rosewood,
  },
  block: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.md,
    marginTop: Spacing.md,
  },
  blockTitle: {
    ...Typography.subheading,
    fontSize: 13,
    color: Colors.obsidian,
    marginBottom: Spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  sizeChip: {
    minWidth: 46,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.ivory,
    alignItems: 'center',
  },
  sizeChipActive: {
    borderColor: Colors.obsidian,
    backgroundColor: Colors.obsidian,
  },
  sizeChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  sizeChipTextActive: {
    color: Colors.warmWhite,
  },
  colourChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.ivory,
  },
  colourSwatch: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  colourName: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.obsidian,
  },
  bodyText: {
    ...Typography.body,
    color: Colors.slate,
  },
});
