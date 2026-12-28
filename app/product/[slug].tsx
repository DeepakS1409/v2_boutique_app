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
import { useAuth } from '@/contexts/AuthContext';
import { useCartWishlist } from '@/contexts/CartWishlistContext';
import { ApiError, fetchProductBySlug } from '@/services';
import { ApiProduct } from '@/types/api';
import { formatPrice } from '@/utils/formatters';

export default function ProductDetailsScreen() {
  const { width } = useWindowDimensions();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { isAuthenticated } = useAuth();
  const { isInWishlist, toggleWishlist, addToCart, isMutating } =
    useCartWishlist();

  const [product, setProduct] = useState<ApiProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColour, setSelectedColour] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  const abortRef = useRef<AbortController | null>(null);

  const initProductSelection = (data: ApiProduct) => {
    const firstAvailableSize = data.sizes?.find(
      (s) => s.available && s.stock_quantity > 0
    );
    setSelectedSize(firstAvailableSize?.label ?? null);

    const firstColour =
      data.colours?.find((c) => c.available)?.name ??
      data.primary_colour ??
      null;
    setSelectedColour(firstColour);
    setQuantity(1);
  };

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
    setActionMessage(null);

    try {
      const data = await fetchProductBySlug(String(slug), controller.signal);
      setProduct(data);
      initProductSelection(data);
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

    return [
      resolveImageUrl(product.primary_image),
      resolveImageUrl(product.secondary_image),
    ].filter((u): u is string => Boolean(u));
  })();

  const allSizes = product?.sizes ?? [];
  const availableSizes = allSizes.filter(
    (s) => s.available && s.stock_quantity > 0
  );
  const selectedSizeObj = allSizes.find((s) => s.label === selectedSize);
  const maxStock = selectedSizeObj
    ? selectedSizeObj.stock_quantity
    : (product?.stock_quantity ?? 0);
  const maxOrderQty = Math.max(1, Math.min(10, maxStock));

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

  const savedInWishlist = product ? isInWishlist(product.id) : false;

  const handleGalleryScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const idx = Math.round(event.nativeEvent.contentOffset.x / width);
    if (idx >= 0 && idx < galleryUrls.length) {
      setActiveImageIndex(idx);
    }
  };

  const handleToggleWishlist = async () => {
    if (!product) return;
    setActionMessage(null);

    if (!isAuthenticated) {
      router.push({
        pathname: '/auth/login',
        params: { redirect: `/product/${product.slug}` },
      });
      return;
    }

    try {
      const added = await toggleWishlist(product);
      setActionMessage(added ? 'Saved to your Wishlist.' : 'Removed from Wishlist.');
    } catch (error) {
      setActionMessage(
        error instanceof Error ? error.message : 'Unable to update wishlist.'
      );
    }
  };

  const handleAddToCart = async () => {
    if (!product) return;
    setActionMessage(null);

    if (!isAuthenticated) {
      router.push({
        pathname: '/auth/login',
        params: { redirect: `/product/${product.slug}` },
      });
      return;
    }

    try {
      await addToCart(product, {
        size: selectedSize,
        colour: selectedColour,
        quantity,
      });
      setActionMessage(`Added ${quantity} × ${product.name} to your Shopping Cart.`);
    } catch (error) {
      setActionMessage(
        error instanceof Error ? error.message : 'Unable to add to cart.'
      );
    }
  };

  const handleBuyNow = () => {
    if (!product) return;
    setActionMessage(null);

    if (!isAuthenticated) {
      router.push({
        pathname: '/auth/login',
        params: { redirect: `/product/${product.slug}` },
      });
      return;
    }

    if (!product.in_stock || product.stock_quantity <= 0) {
      setActionMessage('This product is currently out of stock.');
      return;
    }

    let effectiveSize = selectedSize?.trim() || '';
    if (availableSizes.length > 0) {
      if (!effectiveSize) {
        setActionMessage('Please select an available size before continuing.');
        return;
      }
      const matched = availableSizes.find((s) => s.label === effectiveSize);
      if (!matched) {
        setActionMessage('Selected size is currently out of stock.');
        return;
      }
    } else {
      effectiveSize = effectiveSize || 'One Size';
    }

    const effectiveColour =
      selectedColour?.trim() || product.primary_colour || 'Default';
    const previewImage =
      resolveImageUrl(product.primary_image ?? product.images?.[0]?.url) || '';

    router.push({
      pathname: '/checkout',
      params: {
        mode: 'buy_now',
        productId: product.id,
        slug: product.slug,
        name: product.name,
        price: String(product.selling_price),
        currency: product.currency || 'INR',
        image: previewImage,
        size: effectiveSize,
        colour: effectiveColour,
        quantity: String(Math.min(quantity, maxOrderQty)),
      },
    });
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
        <Pressable
          onPress={() => void handleToggleWishlist()}
          disabled={!product || isMutating}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Toggle wishlist"
        >
          <Ionicons
            name={savedInWishlist ? 'heart' : 'heart-outline'}
            size={20}
            color={savedInWishlist ? Colors.rosewood : Colors.obsidian}
          />
        </Pressable>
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
        <>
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
                    <>
                      <View style={styles.galleryCounter}>
                        <Text style={styles.galleryCounterText}>
                          {activeImageIndex + 1} / {galleryUrls.length}
                        </Text>
                      </View>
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
                    </>
                  ) : null}
                </>
              ) : (
                <View style={[styles.galleryPlaceholder, { width }]}>
                  <Ionicons name="shirt-outline" size={48} color={Colors.slate} />
                </View>
              )}
            </View>

            <View style={styles.infoSection}>
              {actionMessage ? (
                <View style={styles.actionBanner}>
                  <Text style={styles.actionBannerText}>{actionMessage}</Text>
                </View>
              ) : null}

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

              {allSizes.length > 0 ? (
                <View style={styles.block}>
                  <View style={styles.blockHeaderRow}>
                    <Text style={styles.blockTitle}>Select Size</Text>
                    {selectedSizeObj ? (
                      <Text style={styles.selectionFeedback}>
                        Selected: {selectedSizeObj.label} · {selectedSizeObj.stock_quantity} left
                      </Text>
                    ) : null}
                  </View>
                  <View style={styles.chipRow}>
                    {allSizes.map((size, index) => {
                      const isAvailable = size.available && size.stock_quantity > 0;
                      const isSelected = selectedSize === size.label;
                      return (
                        <Pressable
                          key={`${product.id}-${size.label}-${index}`}
                          disabled={!isAvailable}
                          onPress={() => {
                            setSelectedSize(size.label);
                            setQuantity((q) =>
                              Math.min(q, Math.max(1, Math.min(10, size.stock_quantity)))
                            );
                          }}
                          style={[
                            styles.sizeChip,
                            isSelected ? styles.sizeChipActive : null,
                            !isAvailable ? styles.sizeChipDisabled : null,
                          ]}
                        >
                          <Text
                            style={[
                              styles.sizeChipText,
                              isSelected ? styles.sizeChipTextActive : null,
                              !isAvailable ? styles.sizeChipTextDisabled : null,
                            ]}
                          >
                            {size.label}
                          </Text>
                          <Text
                            style={[
                              styles.sizeStockLabel,
                              isSelected ? styles.sizeChipTextActive : null,
                              !isAvailable ? styles.sizeChipTextDisabled : null,
                            ]}
                          >
                            {isAvailable ? `${size.stock_quantity} left` : 'Out'}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              {product.in_stock && maxStock > 0 ? (
                <View style={styles.block}>
                  <View style={styles.qtyRow}>
                    <View>
                      <Text style={styles.blockTitle}>Quantity</Text>
                      <Text style={styles.qtyHint}>
                        Max {maxOrderQty} per order ({maxStock} in stock)
                      </Text>
                    </View>
                    <View style={styles.qtyControl}>
                      <Pressable
                        onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                        disabled={quantity <= 1}
                        style={styles.qtyBtn}
                        accessibilityRole="button"
                        accessibilityLabel="Decrease quantity"
                      >
                        <Ionicons
                          name="remove"
                          size={16}
                          color={quantity <= 1 ? Colors.mutedText : Colors.obsidian}
                        />
                      </Pressable>
                      <Text style={styles.qtyValue}>{quantity}</Text>
                      <Pressable
                        onPress={() =>
                          setQuantity((q) => Math.min(maxOrderQty, q + 1))
                        }
                        disabled={quantity >= maxOrderQty}
                        style={styles.qtyBtn}
                        accessibilityRole="button"
                        accessibilityLabel="Increase quantity"
                      >
                        <Ionicons
                          name="add"
                          size={16}
                          color={
                            quantity >= maxOrderQty
                              ? Colors.mutedText
                              : Colors.obsidian
                          }
                        />
                      </Pressable>
                    </View>
                  </View>
                </View>
              ) : null}

              {availableColours.length > 0 ? (
                <View style={styles.block}>
                  <Text style={styles.blockTitle}>Available Colours</Text>
                  <View style={styles.chipRow}>
                    {availableColours.map((colour) => {
                      const isSelected = selectedColour === colour.name;
                      return (
                        <Pressable
                          key={colour.name}
                          onPress={() => setSelectedColour(colour.name)}
                          style={[
                            styles.colourChip,
                            isSelected ? styles.colourChipActive : null,
                          ]}
                        >
                          <View
                            style={[
                              styles.colourSwatch,
                              { backgroundColor: colour.hex || Colors.champagne },
                            ]}
                          />
                          <Text style={styles.colourName}>{colour.name}</Text>
                        </Pressable>
                      );
                    })}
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

          <View style={styles.bottomBar}>
            <Pressable
              onPress={() => void handleToggleWishlist()}
              disabled={isMutating}
              style={styles.wishlistBarBtn}
              accessibilityRole="button"
              accessibilityLabel="Save to wishlist"
            >
              <Ionicons
                name={savedInWishlist ? 'heart' : 'heart-outline'}
                size={20}
                color={savedInWishlist ? Colors.rosewood : Colors.obsidian}
              />
            </Pressable>

            <Pressable
              onPress={() => void handleAddToCart()}
              disabled={!product.in_stock || isMutating}
              style={({ pressed }) => [
                styles.addToCartBtn,
                (!product.in_stock || isMutating) ? styles.btnDisabled : null,
                pressed && product.in_stock ? styles.btnPressed : null,
              ]}
              accessibilityRole="button"
            >
              {isMutating ? (
                <ActivityIndicator size="small" color={Colors.obsidian} />
              ) : (
                <Text style={styles.addToCartText}>
                  {product.in_stock ? 'ADD TO CART' : 'OUT OF STOCK'}
                </Text>
              )}
            </Pressable>

            <Pressable
              onPress={handleBuyNow}
              disabled={!product.in_stock || isMutating}
              style={({ pressed }) => [
                styles.buyNowBtn,
                (!product.in_stock || isMutating) ? styles.btnDisabled : null,
                pressed && product.in_stock ? styles.btnPressed : null,
              ]}
              accessibilityRole="button"
            >
              <Text style={styles.buyNowText}>BUY NOW</Text>
            </Pressable>
          </View>
        </>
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
    paddingBottom: Spacing.xl,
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
  galleryCounter: {
    position: 'absolute',
    bottom: 42,
    right: Spacing.md,
    backgroundColor: 'rgba(24, 22, 21, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  galleryCounterText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.warmWhite,
  },
  infoSection: {
    padding: Spacing.lg,
    backgroundColor: Colors.warmWhite,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  actionBanner: {
    backgroundColor: Colors.champagneLight,
    borderWidth: 1,
    borderColor: Colors.champagneMuted,
    borderRadius: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
  },
  actionBannerText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.obsidian,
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
  blockHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  selectionFeedback: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.rosewood,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  sizeChip: {
    minWidth: 54,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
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
  sizeChipDisabled: {
    backgroundColor: Colors.surfaceSoft,
    borderColor: Colors.border,
    opacity: 0.55,
  },
  sizeChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  sizeChipTextActive: {
    color: Colors.warmWhite,
  },
  sizeChipTextDisabled: {
    color: Colors.mutedText,
    textDecorationLine: 'line-through',
  },
  sizeStockLabel: {
    fontSize: 10,
    color: Colors.slate,
    marginTop: 1,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qtyHint: {
    fontSize: 11,
    color: Colors.slate,
    marginTop: -4,
  },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSoft,
  },
  qtyBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyValue: {
    minWidth: 28,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: Colors.obsidian,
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
  colourChipActive: {
    borderColor: Colors.obsidian,
    backgroundColor: Colors.champagneLight,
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
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.warmWhite,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  wishlistBarBtn: {
    width: 46,
    height: 46,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addToCartBtn: {
    flex: 1,
    height: 46,
    borderRadius: 8,
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addToCartText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: Colors.obsidian,
  },
  buyNowBtn: {
    flex: 1,
    height: 46,
    borderRadius: 8,
    backgroundColor: Colors.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buyNowText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: Colors.warmWhite,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  btnPressed: {
    opacity: 0.9,
  },
});
