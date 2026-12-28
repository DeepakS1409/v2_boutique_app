import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError, fetchCustomerOrders } from '@/services';
import { CustomerOrder } from '@/types/order';
import {
  formatEstimatedDeliveryDate,
  formatPrice,
  resolveEstimatedDeliveryDate,
} from '@/utils/formatters';

function formatOrderDate(iso?: string | null): string {
  if (!iso) return 'Recent';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Recent';
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function MyOrdersScreen() {
  const { token, isAuthenticated } = useAuth();
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const loadOrders = useCallback(
    async (mode: 'initial' | 'refresh' | 'retry') => {
      if (!token || !isAuthenticated) {
        setOrders([]);
        setLoading(false);
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (mode === 'refresh') {
        setRefreshing(true);
        setErrorMessage(null);
      } else if (mode === 'retry') {
        setLoading(true);
        setErrorMessage(null);
      }

      try {
        const data = await fetchCustomerOrders(token, controller.signal);
        setOrders(data);
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : 'Unable to load your orders.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, isAuthenticated]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadOrders('initial');
    }, 0);
    return () => {
      clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [loadOrders]);

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => {
        void loadOrders('refresh');
      }, 0);
      return () => clearTimeout(timer);
    }, [loadOrders])
  );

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
        <Text style={styles.headerTitle}>My Orders</Text>
        <Pressable
          onPress={() => void loadOrders('refresh')}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Refresh orders"
        >
          <Ionicons name="refresh" size={19} color={Colors.obsidian} />
        </Pressable>
      </View>

      <AuthGuardView featureName="My Orders" redirect="/orders">
        {loading && orders.length === 0 ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.rosewood} />
          </View>
        ) : errorMessage && orders.length === 0 ? (
          <View style={styles.padded}>
            <ErrorStateView
              title="Could Not Load Orders"
              message={errorMessage}
              onRetry={() => void loadOrders('retry')}
            />
          </View>
        ) : orders.length === 0 ? (
          <EmptyStateView
            icon="receipt-outline"
            title="No Orders Yet"
            subtitle="Your V2 BOUTIQUE orders will appear here after checkout."
            ctaLabel="Start Shopping"
            onCtaPress={() => router.replace('/(tabs)')}
          />
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void loadOrders('refresh')}
                tintColor={Colors.champagne}
                colors={[Colors.rosewood]}
              />
            }
          >
            {orders.map((order) => (
              <Pressable
                key={order.id}
                onPress={() =>
                  router.push({
                    pathname: '/orders/[orderNumber]',
                    params: { orderNumber: order.orderNumber },
                  })
                }
                style={({ pressed }) => [
                  styles.orderCard,
                  pressed ? styles.cardPressed : null,
                ]}
              >
                <View style={styles.topRow}>
                  <Text style={styles.orderNumber}>{order.orderNumber}</Text>
                  <Text style={styles.orderDate}>
                    {formatOrderDate(order.createdAt)}
                  </Text>
                </View>

                <View style={styles.midRow}>
                  <Text style={styles.itemCount}>
                    {order.items.length}{' '}
                    {order.items.length === 1 ? 'item' : 'items'} • Est.{' '}
                    {formatEstimatedDeliveryDate(
                      resolveEstimatedDeliveryDate(
                        order.estimatedDeliveryDate,
                        order.createdAt
                      )
                    )}
                  </Text>
                  <Text style={styles.totalAmount}>
                    {formatPrice(order.totalAmount, 'INR')}
                  </Text>
                </View>

                <View style={styles.statusRow}>
                  <View style={styles.pill}>
                    <Text style={styles.pillText}>
                      Order: {order.orderStatus}
                    </Text>
                  </View>
                  <View style={[styles.pill, styles.paymentPill]}>
                    <Text style={styles.paymentPillText}>
                      Payment: {order.paymentStatus}
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={Colors.mutedText}
                  />
                </View>
              </Pressable>
            ))}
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
  orderCard: {
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  cardPressed: {
    opacity: 0.9,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  orderNumber: {
    ...Typography.subheading,
    fontSize: 14,
    color: Colors.obsidian,
  },
  orderDate: {
    fontSize: 12,
    color: Colors.slate,
  },
  midRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  itemCount: {
    ...Typography.body,
    color: Colors.slate,
  },
  totalAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
  },
  pill: {
    backgroundColor: Colors.surfaceSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  paymentPill: {
    backgroundColor: Colors.champagneLight,
    marginRight: 'auto',
  },
  paymentPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.champagne,
  },
});
