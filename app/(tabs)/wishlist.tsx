import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthGuardView } from '@/components/AuthGuardView';
import { EmptyStateView } from '@/components/EmptyStateView';
import { ErrorStateView } from '@/components/ErrorStateView';
import { resolveImageUrl } from '@/constants/api';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { useCartWishlist } from '@/contexts/CartWishlistContext';
import { ApiProduct } from '@/types/api';
import { formatPrice } from '@/utils/formatters';

export default function WishlistScreen() {
  const { width } = useWindowDimensions();
  const {
    wishlistProducts,
    wishlistCount,
    isLoading,
    isMutating,
    errorMessage,
    refreshAll,
    removeFromWishlist,
    addToCart,
  } = useCartWishlist();

  const [sizeModalProduct, setSizeModalProduct] = useState<ApiProduct | null>(
    null
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => {
        void refreshAll();
      }, 0);
      return () => clearTimeout(timer);
    }, [refreshAll])
  );

  const cardWidth = Math.floor((width - Spacing.lg * 2 - Spacing.md) / 2);

  const handleMoveToCartPress = async (product: ApiProduct) => {
    setFeedback(null);
    const availableSizes =
      product.sizes?.filter((s) => s.available && s.stock_quantity > 0) ?? [];

    if (availableSizes.length > 0) {
      setSizeModalProduct(product);
      return;
    }

    try {
      await addToCart(product, {
        colour: product.primary_colour,
        quantity: 1,
      });
      setFeedback(`Added "${product.name}" to your Cart.`);
    } catch (error) {
      setFeedback(
        error instanceof Error ? error.message : 'Unable to add item to cart.'
      );
    }
  };

  const handleConfirmSizeAndMove = async (sizeLabel: string) => {
    if (!sizeModalProduct) return;
    const target = sizeModalProduct;
    setSizeModalProduct(null);

    try {
      await addToCart(target, {
        size: sizeLabel,
        colour: target.primary_colour,
        quantity: 1,
      });
      setFeedback(`Added "${target.name}" (${sizeLabel}) to your Cart.`);
    } catch (error) {
      setFeedback(
        error instanceof Error ? error.message : 'Unable to add item to cart.'
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          Wishlist{wishlistCount > 0 ? ` (${wishlistCount})` : ''}
        </Text>
      </View>

      <AuthGuardView featureName="your Wishlist" redirect="/(tabs)/wishlist">
        {isLoading && wishlistProducts.length === 0 ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.rosewood} />
          </View>
        ) : errorMessage && wishlistProducts.length === 0 ? (
          <View style={styles.padded}>
            <ErrorStateView
              title="Could Not Load Wishlist"
              message={errorMessage}
              onRetry={() => void refreshAll()}
            />
          </View>
        ) : wishlistProducts.length === 0 ? (
          <EmptyStateView
            icon="heart-outline"
            title="Your Wishlist is Empty"
            subtitle="Save your favourite kurtis, sarees, and boutique pieces here."
            ctaLabel="Explore Collection"
            onCtaPress={() => router.push('/(tabs)')}
          />
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isLoading}
                onRefresh={() => void refreshAll()}
                tintColor={Colors.champagne}
                colors={[Colors.rosewood]}
              />
            }
          >
            {feedback ? (
              <View style={styles.feedbackBanner}>
                <Text style={styles.feedbackText}>{feedback}</Text>
                <Pressable onPress={() => setFeedback(null)} hitSlop={8}>
                  <Ionicons name="close" size={16} color={Colors.slate} />
                </Pressable>
              </View>
            ) : null}

            <View style={styles.grid}>
              {wishlistProducts.map((product) => {
                const imageUri = resolveImageUrl(
                  product.primary_image ?? product.images?.[0]?.url
                );

                return (
                  <View
                    key={product.id}
                    style={[styles.card, { width: cardWidth }]}
                  >
                    <Pressable
                      onPress={() =>
                        router.push({
                          pathname: '/product/[slug]',
                          params: { slug: product.slug },
                        })
                      }
                      style={styles.imageBox}
                    >
                      {imageUri ? (
                        <Image
                          source={{ uri: imageUri }}
                          style={styles.image}
                          resizeMode="cover"
                        />
                      ) : (
                        <Ionicons
                          name="shirt-outline"
                          size={30}
                          color={Colors.slate}
                        />
                      )}

                      <Pressable
                        onPress={() => void removeFromWishlist(product.id)}
                        disabled={isMutating}
                        style={styles.removeBadge}
                        accessibilityRole="button"
                        accessibilityLabel="Remove from wishlist"
                      >
                        <Ionicons
                          name="close"
                          size={14}
                          color={Colors.obsidian}
                        />
                      </Pressable>
                    </Pressable>

                    <View style={styles.cardBody}>
                      <Text style={styles.name} numberOfLines={2}>
                        {product.name}
                      </Text>
                      <Text style={styles.price}>
                        {formatPrice(product.selling_price, product.currency)}
                      </Text>

                      <Pressable
                        onPress={() => void handleMoveToCartPress(product)}
                        disabled={!product.in_stock || isMutating}
                        style={[
                          styles.moveBtn,
                          !product.in_stock ? styles.btnDisabled : null,
                        ]}
                        accessibilityRole="button"
                      >
                        <Text style={styles.moveBtnText}>
                          {product.in_stock ? 'ADD TO CART' : 'OUT OF STOCK'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        )}
      </AuthGuardView>

      <Modal
        visible={Boolean(sizeModalProduct)}
        transparent
        animationType="fade"
        onRequestClose={() => setSizeModalProduct(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Select Size</Text>
            <Text style={styles.modalSubtitle} numberOfLines={1}>
              {sizeModalProduct?.name}
            </Text>

            <View style={styles.sizeRow}>
              {sizeModalProduct?.sizes
                ?.filter((s) => s.available && s.stock_quantity > 0)
                .map((size, index) => (
                  <Pressable
                    key={`${sizeModalProduct.id}-${size.label}-${index}`}
                    onPress={() => void handleConfirmSizeAndMove(size.label)}
                    style={styles.sizeOption}
                  >
                    <Text style={styles.sizeOptionText}>{size.label}</Text>
                  </Pressable>
                ))}
            </View>

            <Pressable
              onPress={() => setSizeModalProduct(null)}
              style={styles.cancelBtn}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.ivory,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.warmWhite,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    ...Typography.heading,
    color: Colors.obsidian,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  padded: {
    padding: Spacing.lg,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.champagneLight,
    borderWidth: 1,
    borderColor: Colors.champagneMuted,
    borderRadius: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  feedbackText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  card: {
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: Spacing.md,
  },
  imageBox: {
    height: 150,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  removeBadge: {
    position: 'absolute',
    top: Spacing.sm,
    right: Spacing.sm,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    padding: Spacing.sm,
  },
  name: {
    ...Typography.body,
    fontWeight: '500',
    color: Colors.obsidian,
    minHeight: 36,
    marginBottom: 4,
  },
  price: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.obsidian,
    marginBottom: Spacing.sm,
  },
  moveBtn: {
    height: 34,
    borderRadius: 6,
    backgroundColor: Colors.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moveBtnText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: Colors.warmWhite,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(24, 22, 21, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  modalCard: {
    width: '100%',
    backgroundColor: Colors.warmWhite,
    borderRadius: 12,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalTitle: {
    ...Typography.subheading,
    color: Colors.obsidian,
    marginBottom: 4,
  },
  modalSubtitle: {
    ...Typography.body,
    color: Colors.slate,
    marginBottom: Spacing.lg,
  },
  sizeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  sizeOption: {
    minWidth: 48,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.obsidian,
    backgroundColor: Colors.ivory,
    alignItems: 'center',
  },
  sizeOptionText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  cancelBtn: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.rosewood,
  },
});
