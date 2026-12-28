import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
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
import {
  ApiError,
  deactivateAdminCustomer,
  fetchAdminCustomerDetail,
  fetchAdminCustomers,
} from '@/services';
import { AdminCustomer, AdminCustomerDetail } from '@/types/admin';

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export default function AdminCustomersScreen() {
  const { token, isAdmin } = useAuth();
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [statusFilter, setStatusFilter] = useState<'active' | 'deactivated'>(
    'active'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [detail, setDetail] = useState<AdminCustomerDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadCustomers = useCallback(
    async (isRefresh = false) => {
      if (!token || !isAdmin) return;
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const res = await fetchAdminCustomers(token, {
          status: statusFilter,
          q: searchQuery.trim() || undefined,
          per_page: 50,
        });
        setCustomers(res.customers);
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : 'Unable to load customers.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, isAdmin, statusFilter, searchQuery]
  );

  useFocusEffect(
    useCallback(() => {
      void loadCustomers(false);
    }, [loadCustomers])
  );

  const openCustomerDetail = async (customerId: string) => {
    if (!token) return;
    setDetailLoading(true);
    try {
      const data = await fetchAdminCustomerDetail(token, customerId);
      setDetail(data);
    } catch (err) {
      Alert.alert(
        'Error',
        err instanceof ApiError
          ? err.message
          : 'Unable to load customer details.'
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleDeactivate = (customer: AdminCustomer) => {
    if (!token) return;
    Alert.alert(
      'Deactivate Customer',
      `Deactivate "${customer.name}"? Their active sessions will be revoked.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deactivate',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                await deactivateAdminCustomer(token, customer.id);
                setDetail(null);
                await loadCustomers(true);
              } catch (err) {
                Alert.alert(
                  'Failed',
                  err instanceof ApiError
                    ? err.message
                    : 'Could not deactivate customer.'
                );
              }
            })();
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={16} color={Colors.slate} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={() => void loadCustomers(false)}
            returnKeyType="search"
            placeholder="Search name, email or mobile..."
            placeholderTextColor={Colors.mutedText}
          />
        </View>

        <View style={styles.tabRow}>
          {(['active', 'deactivated'] as const).map((tab) => {
            const active = statusFilter === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setStatusFilter(tab)}
                style={[styles.tabBtn, active ? styles.tabBtnActive : null]}
              >
                <Text
                  style={[styles.tabText, active ? styles.tabTextActive : null]}
                >
                  {tab.toUpperCase()}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {loading && customers.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.rosewood} />
        </View>
      ) : error && customers.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable
            onPress={() => void loadCustomers(false)}
            style={styles.retryBtn}
          >
            <Text style={styles.retryText}>RETRY</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={customers}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadCustomers(true)}
              tintColor={Colors.champagne}
            />
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>No customers found.</Text>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => void openCustomerDetail(item.id)}
              style={styles.card}
            >
              <View style={styles.cardMain}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.meta}>
                  {item.mobileNumber || 'No mobile'} • {item.email}
                </Text>
              </View>
              <View style={styles.rightCol}>
                <Text style={styles.ordersCount}>
                  {item.ordersCount} orders
                </Text>
                <Text style={styles.spent}>
                  {formatInr(item.totalSpent)}
                </Text>
              </View>
            </Pressable>
          )}
        />
      )}

      {detailLoading ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={Colors.champagne} />
        </View>
      ) : null}

      <Modal
        visible={Boolean(detail)}
        animationType="slide"
        onRequestClose={() => setDetail(null)}
      >
        <View style={styles.modalWrap}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Customer Details</Text>
            <Pressable onPress={() => setDetail(null)}>
              <Ionicons name="close" size={24} color={Colors.obsidian} />
            </Pressable>
          </View>

          {detail ? (
            <ScrollView contentContainerStyle={styles.modalBody}>
              <View style={styles.detailCard}>
                <Text style={styles.detailName}>{detail.customer.name}</Text>
                <Text style={styles.detailSub}>
                  Mobile: {detail.customer.mobileNumber || 'Not set'}
                </Text>
                <Text style={styles.detailSub}>
                  Email: {detail.customer.email}
                </Text>
                <Text style={styles.detailSub}>
                  Orders: {detail.customer.ordersCount} • Total Spent:{' '}
                  {formatInr(detail.customer.totalSpent)}
                </Text>
              </View>

              <Text style={styles.sectionTitle}>Order History</Text>
              {detail.orders.length > 0 ? (
                detail.orders.map((ord) => (
                  <View key={ord.id} style={styles.orderRow}>
                    <View>
                      <Text style={styles.orderNum}>{ord.orderNumber}</Text>
                      <Text style={styles.orderMeta}>
                        {ord.orderStatus.toUpperCase()} •{' '}
                        {ord.paymentStatus.toUpperCase()}
                      </Text>
                    </View>
                    <Text style={styles.orderAmt}>
                      {formatInr(ord.totalAmount)}
                    </Text>
                  </View>
                ))
              ) : (
                <Text style={styles.emptyText}>No orders placed yet.</Text>
              )}

              {detail.customer.isActive ? (
                <Pressable
                  onPress={() => handleDeactivate(detail.customer)}
                  style={styles.deactivateBtn}
                >
                  <Text style={styles.deactivateText}>DEACTIVATE CUSTOMER</Text>
                </Pressable>
              ) : null}
            </ScrollView>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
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
    gap: Spacing.xs,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.obsidian,
  },
  tabRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: Colors.obsidian,
  },
  tabText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.slate,
  },
  tabTextActive: {
    color: Colors.champagne,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  errorText: {
    ...Typography.body,
    color: Colors.rosewood,
  },
  retryBtn: {
    backgroundColor: Colors.obsidian,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: 8,
  },
  retryText: {
    color: Colors.warmWhite,
    fontSize: 12,
    fontWeight: '700',
  },
  listContent: {
    padding: Spacing.lg,
    gap: Spacing.sm,
    paddingBottom: Spacing.xxl,
  },
  emptyText: {
    ...Typography.body,
    color: Colors.slate,
    textAlign: 'center',
    marginTop: Spacing.lg,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  cardMain: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  meta: {
    fontSize: 11,
    color: Colors.slate,
    marginTop: 2,
  },
  rightCol: {
    alignItems: 'flex-end',
  },
  ordersCount: {
    fontSize: 11,
    color: Colors.slate,
  },
  spent: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255,255,255,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalWrap: {
    flex: 1,
    backgroundColor: Colors.ivory,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.warmWhite,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: {
    ...Typography.heading,
    color: Colors.obsidian,
  },
  modalBody: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  detailCard: {
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: Spacing.md,
    gap: 4,
  },
  detailName: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  detailSub: {
    fontSize: 13,
    color: Colors.slate,
  },
  sectionTitle: {
    ...Typography.subheading,
    color: Colors.obsidian,
  },
  orderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: Spacing.md,
  },
  orderNum: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  orderMeta: {
    fontSize: 11,
    color: Colors.slate,
    marginTop: 2,
  },
  orderAmt: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  deactivateBtn: {
    backgroundColor: Colors.rosewoodSoft,
    borderWidth: 1,
    borderColor: Colors.rosewood,
    borderRadius: 8,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.md,
  },
  deactivateText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    color: Colors.rosewood,
  },
});
