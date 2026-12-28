import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import {
  ApiError,
  fetchAdminCategories,
  fetchAdminDashboard,
} from '@/services';
import { AdminDashboardData } from '@/types/admin';

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export default function AdminDashboardScreen() {
  const { token, isAdmin } = useAuth();
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [categoryCount, setCategoryCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!token || !isAdmin) return;
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const [dashData, categories] = await Promise.all([
          fetchAdminDashboard(token),
          fetchAdminCategories(token),
        ]);
        setDashboard(dashData);
        setCategoryCount(categories.length);
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : 'Failed to load admin dashboard.'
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
      void loadData(false);
    }, [loadData])
  );

  if (loading && !dashboard) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.rosewood} />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  if (error && !dashboard) {
    return (
      <View style={styles.center}>
        <Ionicons name="alert-circle-outline" size={36} color={Colors.rosewood} />
        <Text style={styles.errorText}>{error}</Text>
        <Pressable onPress={() => void loadData(false)} style={styles.retryBtn}>
          <Text style={styles.retryText}>RETRY</Text>
        </Pressable>
      </View>
    );
  }

  const summary = dashboard?.orderStatusSummary ?? {};
  const pendingOrdersCount =
    (summary.new ?? 0) + (summary.pending ?? 0) + (summary.confirmed ?? 0);

  const kpis = [
    {
      label: 'Total Revenue',
      value: formatInr(dashboard?.metrics.totalSales ?? 0),
      icon: 'cash-outline' as const,
      accent: Colors.champagne,
    },
    {
      label: 'Total Orders',
      value: String(dashboard?.metrics.totalOrders ?? 0),
      icon: 'receipt-outline' as const,
      accent: Colors.obsidian,
    },
    {
      label: 'Pending Orders',
      value: String(pendingOrdersCount),
      icon: 'time-outline' as const,
      accent: Colors.rosewood,
    },
    {
      label: 'Total Products',
      value: String(dashboard?.metrics.totalProducts ?? 0),
      icon: 'shirt-outline' as const,
      accent: Colors.obsidian,
    },
    {
      label: 'Total Categories',
      value: String(categoryCount),
      icon: 'albums-outline' as const,
      accent: Colors.champagne,
    },
    {
      label: 'Total Customers',
      value: String(dashboard?.metrics.totalCustomers ?? 0),
      icon: 'people-outline' as const,
      accent: Colors.obsidian,
    },
  ];

  const statusEntries = Object.entries(summary);

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadData(true)}
          tintColor={Colors.champagne}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.pageTitle}>Store Overview</Text>

      <View style={styles.kpiGrid}>
        {kpis.map((item) => (
          <View key={item.label} style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <Ionicons name={item.icon} size={18} color={item.accent} />
              <Text style={styles.kpiLabel}>{item.label}</Text>
            </View>
            <Text style={styles.kpiValue}>{item.value}</Text>
          </View>
        ))}
      </View>

      {statusEntries.length > 0 ? (
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Order Status Breakdown</Text>
          <View style={styles.statusPillRow}>
            {statusEntries.map(([statusKey, count]) => (
              <View key={statusKey} style={styles.statusPill}>
                <Text style={styles.statusPillCount}>{count}</Text>
                <Text style={styles.statusPillLabel}>
                  {statusKey.toUpperCase()}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Low Stock Alerts</Text>
          <Pressable onPress={() => router.replace('/admin/inventory')}>
            <Text style={styles.linkText}>Manage Inventory</Text>
          </Pressable>
        </View>
        {dashboard?.lowStockAlerts && dashboard.lowStockAlerts.length > 0 ? (
          dashboard.lowStockAlerts.map((item) => (
            <View key={item.id} style={styles.listRow}>
              <View style={styles.listMain}>
                <Text style={styles.listTitle} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.listMeta}>{item.category}</Text>
              </View>
              <View
                style={[
                  styles.stockBadge,
                  item.stockQuantity === 0
                    ? styles.stockBadgeOut
                    : styles.stockBadgeLow,
                ]}
              >
                <Text
                  style={[
                    styles.stockBadgeText,
                    item.stockQuantity === 0
                      ? styles.stockBadgeTextOut
                      : styles.stockBadgeTextLow,
                  ]}
                >
                  {item.stockQuantity === 0
                    ? 'OUT OF STOCK'
                    : `${item.stockQuantity} LEFT`}
                </Text>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.emptyNote}>All products are well stocked.</Text>
        )}
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Recent Orders</Text>
          <Pressable onPress={() => router.replace('/admin/orders')}>
            <Text style={styles.linkText}>View All</Text>
          </Pressable>
        </View>
        {dashboard?.recentOrders && dashboard.recentOrders.length > 0 ? (
          dashboard.recentOrders.map((order) => (
            <Pressable
              key={order.id}
              onPress={() => router.push(`/admin/order/${order.id}`)}
              style={styles.listRow}
            >
              <View style={styles.listMain}>
                <Text style={styles.listTitle}>{order.orderNumber}</Text>
                <Text style={styles.listMeta}>
                  {order.customerName} • {order.orderStatus.toUpperCase()}
                </Text>
              </View>
              <View style={styles.orderRight}>
                <Text style={styles.orderAmount}>
                  {formatInr(order.totalAmount)}
                </Text>
                <Text style={styles.paymentTag}>
                  {order.paymentStatus.toUpperCase()}
                </Text>
              </View>
            </Pressable>
          ))
        ) : (
          <Text style={styles.emptyNote}>No recent orders yet.</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  loadingText: {
    ...Typography.body,
    color: Colors.slate,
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
    letterSpacing: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  pageTitle: {
    ...Typography.heading,
    color: Colors.obsidian,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  kpiCard: {
    width: '48.5%',
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  kpiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.slate,
    flexShrink: 1,
  },
  kpiValue: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  sectionCard: {
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...Typography.subheading,
    color: Colors.obsidian,
  },
  linkText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.rosewood,
  },
  statusPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  statusPill: {
    backgroundColor: Colors.surfaceSoft,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    minWidth: 72,
  },
  statusPillCount: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  statusPillLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.slate,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: Spacing.sm,
  },
  listMain: {
    flex: 1,
    minWidth: 0,
  },
  listTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  listMeta: {
    fontSize: 11,
    color: Colors.slate,
    marginTop: 2,
  },
  stockBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
  },
  stockBadgeLow: {
    backgroundColor: Colors.champagneLight,
  },
  stockBadgeOut: {
    backgroundColor: Colors.rosewoodSoft,
  },
  stockBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  stockBadgeTextLow: {
    color: Colors.champagne,
  },
  stockBadgeTextOut: {
    color: Colors.rosewood,
  },
  orderRight: {
    alignItems: 'flex-end',
  },
  orderAmount: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  paymentTag: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.slate,
  },
  emptyNote: {
    fontSize: 12,
    color: Colors.slate,
  },
});
