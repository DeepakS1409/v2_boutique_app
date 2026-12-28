import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { ErrorStateView } from '@/components/ErrorStateView';
import { OrderTimeline } from '@/components/OrderTimeline';
import { resolveImageUrl } from '@/constants/api';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError, fetchCustomerOrderByNumber } from '@/services';
import { CustomerOrder } from '@/types/order';
import {
  formatEstimatedDeliveryDate,
  formatPrice,
  resolveEstimatedDeliveryDate,
} from '@/utils/formatters';

export default function OrderDetailsScreen() {
  const { orderNumber } = useLocalSearchParams<{ orderNumber: string }>();
  const { token, isAuthenticated } = useAuth();

  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const loadOrder = useCallback(
    async (isRefresh = false) => {
      if (!token || !isAuthenticated || !orderNumber) {
        setOrder(null);
        setLoading(false);
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMessage(null);

      try {
        const data = await fetchCustomerOrderByNumber(
          token,
          String(orderNumber),
          controller.signal
        );
        setOrder(data);
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : 'Unable to load order details.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, isAuthenticated, orderNumber]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadOrder(false);
    }, 0);
    return () => {
      clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [loadOrder]);

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => {
        void loadOrder(true);
      }, 0);
      return () => clearTimeout(timer);
    }, [loadOrder])
  );

  const addr = order?.deliveryAddress;
  const formattedAddress = addr
    ? [
        addr.houseFlat,
        addr.street,
        addr.area,
        addr.city,
        addr.state,
        addr.pinCode,
      ]
        .filter(Boolean)
        .map(String)
        .join(', ')
    : '';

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
          {order?.orderNumber || 'Order Details'}
        </Text>
        <Pressable
          onPress={() => void loadOrder(true)}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Refresh order status"
        >
          <Ionicons name="refresh" size={19} color={Colors.obsidian} />
        </Pressable>
      </View>

      <AuthGuardView featureName="Order Details" redirect="/orders">
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.rosewood} />
          </View>
        ) : errorMessage || !order ? (
          <View style={styles.padded}>
            <ErrorStateView
              title="Order Unavailable"
              message={errorMessage || 'Order could not be found.'}
              onRetry={() => void loadOrder()}
            />
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void loadOrder(true)}
                tintColor={Colors.champagne}
                colors={[Colors.rosewood]}
              />
            }
          >
            <View style={styles.card}>
              <Text style={styles.orderNumber}>{order.orderNumber}</Text>
              {order.createdAt ? (
                <Text style={styles.statusText}>
                  Placed on{' '}
                  {new Date(order.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </Text>
              ) : null}
            </View>

            <Text style={styles.sectionLabel}>ORDER TRACKING</Text>
            <View style={styles.card}>
              <OrderTimeline
                orderStatus={order.orderStatus}
                paymentStatus={order.paymentStatus}
              />
            </View>

            <Text style={styles.sectionLabel}>ITEMS</Text>
            <View style={styles.card}>
              {order.items.map((item, idx) => {
                const uri = resolveImageUrl(item.productImageSnapshot);
                return (
                  <View
                    key={item.id}
                    style={[
                      styles.itemRow,
                      idx < order.items.length - 1 ? styles.rowBorder : null,
                    ]}
                  >
                    <View style={styles.thumb}>
                      {uri ? (
                        <Image
                          source={{ uri }}
                          style={styles.thumbImg}
                          resizeMode="cover"
                        />
                      ) : (
                        <Ionicons
                          name="shirt-outline"
                          size={18}
                          color={Colors.slate}
                        />
                      )}
                    </View>
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemName} numberOfLines={2}>
                        {item.productNameSnapshot}
                      </Text>
                      <Text style={styles.itemMeta}>
                        Size: {item.selectedSize} · Colour:{' '}
                        {item.selectedColour} · Qty: {item.quantity}
                      </Text>
                    </View>
                    <Text style={styles.itemPrice}>
                      {formatPrice(item.lineTotal, 'INR')}
                    </Text>
                  </View>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>DELIVERY ADDRESS</Text>
            <View style={styles.card}>
              <Text style={styles.addrName}>
                {String(addr?.fullName || 'Customer')}
              </Text>
              <Text style={styles.addrText}>
                {String(addr?.mobileNumber || '')}
              </Text>
              <Text style={styles.addrText}>{formattedAddress}</Text>
            </View>

            <Text style={styles.sectionLabel}>SUMMARY</Text>
            <View style={styles.card}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Subtotal</Text>
                <Text style={styles.summaryValue}>
                  {formatPrice(order.subtotal, 'INR')}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Delivery Charge</Text>
                <Text style={styles.summaryValue}>
                  {formatPrice(order.deliveryCharge, 'INR')}
                </Text>
              </View>
              <Text style={{ fontSize: 11, color: Colors.slate, marginTop: -4, marginBottom: 4 }}>
                Delivery charges may vary based on your location.
              </Text>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Estimated Delivery</Text>
                <Text style={styles.summaryValue}>
                  {formatEstimatedDeliveryDate(
                    resolveEstimatedDeliveryDate(
                      order.estimatedDeliveryDate,
                      order.createdAt
                    )
                  )}
                </Text>
              </View>
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Total Amount</Text>
                <Text style={styles.totalValue}>
                  {formatPrice(order.totalAmount, 'INR')}
                </Text>
              </View>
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
  sectionLabel: {
    ...Typography.caption,
    color: Colors.slate,
    marginBottom: Spacing.sm,
    marginTop: Spacing.sm,
  },
  card: {
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  orderNumber: {
    ...Typography.subheading,
    color: Colors.obsidian,
    marginBottom: 4,
  },
  statusText: {
    ...Typography.body,
    color: Colors.slate,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  thumb: {
    width: 48,
    height: 56,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  itemInfo: {
    flex: 1,
    minWidth: 0,
  },
  itemName: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  itemMeta: {
    fontSize: 11,
    color: Colors.slate,
    marginTop: 2,
  },
  itemPrice: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  addrName: {
    ...Typography.subheading,
    fontSize: 14,
    color: Colors.obsidian,
    marginBottom: 2,
  },
  addrText: {
    ...Typography.body,
    color: Colors.slate,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
    marginBottom: 0,
  },
  totalLabel: {
    ...Typography.subheading,
    color: Colors.obsidian,
  },
  totalValue: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.obsidian,
  },
});
