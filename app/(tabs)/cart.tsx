import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthGuardView } from '@/components/AuthGuardView';
import { EmptyStateView } from '@/components/EmptyStateView';
import { ErrorStateView } from '@/components/ErrorStateView';
import { resolveImageUrl } from '@/constants/api';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { useCartWishlist } from '@/contexts/CartWishlistContext';
import { formatPrice } from '@/utils/formatters';

export default function CartScreen() {
  const {
    cartItems,
    cartCount,
    cartSubtotal,
    isLoading,
    isMutating,
    errorMessage,
    refreshAll,
    getMaxCartQuantity,
    updateCartQuantity,
    removeFromCart,
  } = useCartWishlist();
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => {
        void refreshAll();
      }, 0);
      return () => clearTimeout(timer);
    }, [refreshAll])
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          Shopping Cart{cartCount > 0 ? ` (${cartCount})` : ''}
        </Text>
      </View>

      <AuthGuardView featureName="your Shopping Cart" redirect="/(tabs)/cart">
        {isLoading && cartItems.length === 0 ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.rosewood} />
          </View>
        ) : errorMessage && cartItems.length === 0 ? (
          <View style={styles.padded}>
            <ErrorStateView
              title="Could Not Load Cart"
              message={errorMessage}
              onRetry={() => void refreshAll()}
            />
          </View>
        ) : cartItems.length === 0 ? (
          <EmptyStateView
            icon="bag-outline"
            title="Your Cart is Empty"
            subtitle="Add items from V2 BOUTIQUE product pages to see them here."
            ctaLabel="Shop Now"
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
            {actionFeedback ? (
              <View style={styles.feedbackBanner}>
                <Text style={styles.feedbackText}>{actionFeedback}</Text>
                <Pressable onPress={() => setActionFeedback(null)} hitSlop={8}>
                  <Ionicons name="close" size={16} color={Colors.slate} />
                </Pressable>
              </View>
            ) : null}

            {cartItems.map((item) => {
              const imageUri = resolveImageUrl(item.image);
              const unitPrice = item.price ?? 0;
              const maxQty = getMaxCartQuantity(item);

              return (
                <View
                  key={`${item.productId}-${item.size}-${item.colour}`}
                  style={styles.itemCard}
                >
                  <Pressable
                    onPress={() =>
                      item.slug
                        ? router.push({
                            pathname: '/product/[slug]',
                            params: { slug: item.slug },
                          })
                        : undefined
                    }
                    style={styles.thumbBox}
                  >
                    {imageUri ? (
                      <Image
                        source={{ uri: imageUri }}
                        style={styles.thumbImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <Ionicons
                        name="shirt-outline"
                        size={24}
                        color={Colors.slate}
                      />
                    )}
                  </Pressable>

                  <View style={styles.itemBody}>
                    <Text style={styles.itemName} numberOfLines={2}>
                      {item.name}
                    </Text>

                    <Text style={styles.itemMeta} numberOfLines={1}>
                      Size: {item.size} · Colour: {item.colour}
                    </Text>

                    <Text style={styles.itemPrice}>
                      {formatPrice(unitPrice, 'INR')} × {item.quantity} ={' '}
                      {formatPrice(unitPrice * item.quantity, 'INR')}
                    </Text>

                    <View style={styles.actionsRow}>
                      <View style={styles.qtyControl}>
                        <Pressable
                          onPress={() => {
                            setActionFeedback(null);
                            void updateCartQuantity(item, item.quantity - 1).catch(
                              (err) =>
                                setActionFeedback(
                                  err instanceof Error
                                    ? err.message
                                    : 'Unable to update quantity.'
                                )
                            );
                          }}
                          disabled={item.quantity <= 1 || isMutating}
                          style={styles.qtyBtn}
                          accessibilityRole="button"
                          accessibilityLabel="Decrease quantity"
                        >
                          <Ionicons
                            name="remove"
                            size={15}
                            color={
                              item.quantity <= 1
                                ? Colors.mutedText
                                : Colors.obsidian
                            }
                          />
                        </Pressable>

                        <Text style={styles.qtyText}>{item.quantity}</Text>

                        <Pressable
                          onPress={() => {
                            setActionFeedback(null);
                            void updateCartQuantity(item, item.quantity + 1).catch(
                              (err) =>
                                setActionFeedback(
                                  err instanceof Error
                                    ? err.message
                                    : 'Unable to update quantity.'
                                )
                            );
                          }}
                          disabled={item.quantity >= maxQty || isMutating}
                          style={styles.qtyBtn}
                          accessibilityRole="button"
                          accessibilityLabel="Increase quantity"
                        >
                          <Ionicons
                            name="add"
                            size={15}
                            color={
                              item.quantity >= maxQty
                                ? Colors.mutedText
                                : Colors.obsidian
                            }
                          />
                        </Pressable>
                      </View>

                      <Pressable
                        onPress={() => {
                          Alert.alert(
                            'Remove Item',
                            `Remove "${item.name}" from your shopping cart?`,
                            [
                              { text: 'Cancel', style: 'cancel' },
                              {
                                text: 'Remove',
                                style: 'destructive',
                                onPress: () => {
                                  setActionFeedback(null);
                                  void removeFromCart(item)
                                    .then(() =>
                                      setActionFeedback(
                                        `Removed "${item.name}" from cart.`
                                      )
                                    )
                                    .catch((err) =>
                                      setActionFeedback(
                                        err instanceof Error
                                          ? err.message
                                          : 'Unable to remove item.'
                                      )
                                    );
                                },
                              },
                            ]
                          );
                        }}
                        disabled={isMutating}
                        style={styles.removeBtn}
                        accessibilityRole="button"
                      >
                        <Ionicons
                          name="trash-outline"
                          size={15}
                          color={Colors.rosewood}
                        />
                        <Text style={styles.removeText}>Remove</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}

            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>Order Summary</Text>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>
                  Subtotal ({cartCount} {cartCount === 1 ? 'item' : 'items'})
                </Text>
                <Text style={styles.summaryValue}>
                  {formatPrice(cartSubtotal, 'INR')}
                </Text>
              </View>
              <View style={[styles.summaryRow, styles.summaryTotalRow]}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>
                  {formatPrice(cartSubtotal, 'INR')}
                </Text>
              </View>

              <Pressable
                onPress={() => router.push('/checkout')}
                style={({ pressed }) => [
                  styles.checkoutBtn,
                  pressed ? styles.btnPressed : null,
                ]}
                accessibilityRole="button"
              >
                <Text style={styles.checkoutBtnText}>PROCEED TO CHECKOUT</Text>
              </Pressable>
            </View>
          </ScrollView>
        )}
      </AuthGuardView>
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
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  itemCard: {
    flexDirection: 'row',
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: Spacing.md,
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  thumbBox: {
    width: 84,
    height: 102,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  itemBody: {
    flex: 1,
    minWidth: 0,
  },
  itemName: {
    ...Typography.subheading,
    fontSize: 14,
    color: Colors.obsidian,
    marginBottom: 4,
  },
  itemMeta: {
    fontSize: 12,
    color: Colors.slate,
    marginBottom: 4,
  },
  itemPrice: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.obsidian,
    marginBottom: Spacing.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSoft,
  },
  qtyBtn: {
    width: 30,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    minWidth: 24,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  removeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.rosewood,
  },
  summaryCard: {
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: Spacing.lg,
    marginTop: Spacing.sm,
  },
  summaryTitle: {
    ...Typography.subheading,
    color: Colors.obsidian,
    marginBottom: Spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  summaryLabel: {
    ...Typography.body,
    color: Colors.slate,
  },
  summaryValue: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  summaryTotalRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.md,
    marginTop: Spacing.xs,
    marginBottom: 0,
  },
  totalLabel: {
    ...Typography.subheading,
    color: Colors.obsidian,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  checkoutBtn: {
    marginTop: Spacing.lg,
    height: 44,
    borderRadius: 8,
    backgroundColor: Colors.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkoutBtnText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
    color: Colors.warmWhite,
  },
  btnPressed: {
    opacity: 0.9,
  },
});
