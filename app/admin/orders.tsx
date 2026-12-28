import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError, fetchAdminOrders } from '@/services';
import { AdminOrder } from '@/types/admin';

const STATUS_FILTERS = [
  'all',
  'new',
  'accepted',
  'packed',
  'dispatched',
  'delivered',
] as const;

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export default function AdminOrdersScreen() {
  const { token, isAdmin } = useAuth();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] =
    useState<(typeof STATUS_FILTERS)[number]>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(
    async (isRefresh = false) => {
      if (!token || !isAdmin) return;
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const list = await fetchAdminOrders(token);
        setOrders(list);
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : 'Unable to load orders.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, isAdmin]
  );

  useFocusEffect(
    useCallback(() => {
      void loadOrders(false);
    }, [loadOrders])
  );

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      const normalizedStatus = (order.orderStatus ?? '').toLowerCase();
      if (statusFilter !== 'all') {
        if (statusFilter === 'new') {
          if (
            normalizedStatus !== 'new' &&
            normalizedStatus !== 'pending' &&
            normalizedStatus !== 'confirmed'
          ) {
            return false;
          }
        } else if (normalizedStatus !== statusFilter) {
          return false;
        }
      }

      if (!q) return true;
      return (
        (order.orderNumber ?? '').toLowerCase().includes(q) ||
        (order.customerName ?? '').toLowerCase().includes(q) ||
        (order.customerMobile ?? '').toLowerCase().includes(q)
      );
    });
  }, [orders, searchQuery, statusFilter]);

  return (
    <View style={styles.container}>
      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={17} color={Colors.slate} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search order # or customer..."
            placeholderTextColor={Colors.mutedText}
            autoCapitalize="none"
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={17} color={Colors.slate} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {STATUS_FILTERS.map((status) => {
            const active = statusFilter === status;
            return (
              <Pressable
                key={status}
                onPress={() => setStatusFilter(status)}
                style={[styles.filterChip, active ? styles.filterChipActive : null]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active ? styles.filterChipTextActive : null,
                  ]}
                >
                  {status.toUpperCase()}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading && orders.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.rosewood} />
        </View>
      ) : error && orders.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable
            onPress={() => void loadOrders(false)}
            style={styles.retryBtn}
          >
            <Text style={styles.retryText}>RETRY</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={(item, index) => item.id || item.orderNumber || String(index)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadOrders(true)}
              tintColor={Colors.champagne}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="receipt-outline" size={32} color={Colors.slate} />
              <Text style={styles.emptyText}>No matching orders found.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const paymentStatus = (item.paymentStatus ?? 'pending').toLowerCase();
            const orderStatus = (item.orderStatus ?? 'new').toUpperCase();
            return (
              <Pressable
                onPress={() => router.push(`/admin/order/${item.id}`)}
                style={styles.orderCard}
              >
                <View style={styles.cardTop}>
                  <Text style={styles.orderNumber}>{item.orderNumber ?? 'Order'}</Text>
                  <View style={styles.badgeRow}>
                    <View
                      style={[
                        styles.badge,
                        paymentStatus === 'paid'
                          ? styles.badgePaid
                          : styles.badgePending,
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          paymentStatus === 'paid'
                            ? styles.badgeTextPaid
                            : styles.badgeTextPending,
                        ]}
                      >
                        {paymentStatus.toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.badgeNeutral}>
                      <Text style={styles.badgeNeutralText}>
                        {orderStatus}
                      </Text>
                    </View>
                  </View>
                </View>

                <Text style={styles.customerName}>
                  {item.customerName ?? 'Customer'} •{' '}
                  {item.customerMobile || item.deliveryCity || '—'}
                </Text>
                <Text style={styles.itemsSummary} numberOfLines={2}>
                  {item.itemsSummary || 'No items recorded'}
                </Text>

                <View style={styles.cardBottom}>
                  <Text style={styles.dateText}>
                    {item.createdAt
                      ? new Date(item.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : ''}
                  </Text>
                  <Text style={styles.totalAmount}>
                    {formatInr(Number(item.totalAmount) || 0)}
                  </Text>
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchWrap: {
    backgroundColor: Colors.warmWhite,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: Spacing.md,
    height: 40,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.obsidian,
    paddingVertical: 0,
  },
  filterRow: {
    gap: Spacing.xs,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.obsidian,
    borderColor: Colors.obsidian,
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.slate,
  },
  filterChipTextActive: {
    color: Colors.champagne,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  errorText: {
    ...Typography.body,
    color: Colors.rosewood,
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: Colors.obsidian,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: 8,
  },
  retryText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.warmWhite,
  },
  listContent: {
    padding: Spacing.lg,
    gap: Spacing.sm,
    paddingBottom: Spacing.xxl,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
    gap: Spacing.sm,
  },
  emptyText: {
    ...Typography.body,
    color: Colors.slate,
  },
  orderCard: {
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: Spacing.md,
    gap: 6,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  orderNumber: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgePaid: {
    backgroundColor: '#E8F5E9',
  },
  badgePending: {
    backgroundColor: Colors.champagneLight,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  badgeTextPaid: {
    color: '#2E7D32',
  },
  badgeTextPending: {
    color: Colors.champagne,
  },
  badgeNeutral: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: Colors.surfaceSoft,
  },
  badgeNeutralText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  customerName: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.charcoal,
  },
  itemsSummary: {
    fontSize: 12,
    color: Colors.slate,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  dateText: {
    fontSize: 11,
    color: Colors.mutedText,
  },
  totalAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.obsidian,
  },
});
