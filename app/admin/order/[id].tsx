import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colors, Spacing, Typography } from '@/constants/theme';
import {
  formatEstimatedDeliveryDate,
  resolveEstimatedDeliveryDate,
} from '@/utils/formatters';
import { useAuth } from '@/contexts/AuthContext';
import {
  ApiError,
  fetchAdminOrders,
  markAdminOrderPaid,
  updateAdminOrderStatus,
} from '@/services';
import { AdminNextOrderStatus, AdminOrder } from '@/types/admin';

const TIMELINE_STEPS = [
  'new',
  'accepted',
  'packed',
  'dispatched',
  'delivered',
] as const;

const NEXT_STATUS_MAP: Record<string, AdminNextOrderStatus | undefined> = {
  new: 'accepted',
  pending: 'accepted',
  confirmed: 'accepted',
  accepted: 'packed',
  packed: 'dispatched',
  dispatched: 'delivered',
};

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export default function AdminOrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, isAdmin } = useAuth();
  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!token || !isAdmin || !id) return;
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAdminOrders(token);
      const found = list.find((item) => item.id === id) ?? null;
      if (!found) {
        setError('Order not found.');
      }
      setOrder(found);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to load order details.'
      );
    } finally {
      setLoading(false);
    }
  }, [token, isAdmin, id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadOrder();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadOrder]);

  const handleAdvanceStatus = (nextStatus: AdminNextOrderStatus) => {
    if (!token || !order) return;
    Alert.alert(
      'Update Order Status',
      `Move order ${order.orderNumber} to "${nextStatus.toUpperCase()}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: () => {
            void (async () => {
              setMutating(true);
              try {
                const updated = await updateAdminOrderStatus(
                  token,
                  order.id,
                  nextStatus
                );
                setOrder(updated);
              } catch (err) {
                Alert.alert(
                  'Update Failed',
                  err instanceof ApiError
                    ? err.message
                    : 'Could not update order status.'
                );
              } finally {
                setMutating(false);
              }
            })();
          },
        },
      ]
    );
  };

  const handleMarkPaid = () => {
    if (!token || !order) return;
    Alert.alert(
      'Verify & Mark Paid',
      `Confirm that you have verified the payment for ${order.orderNumber} (${formatInr(order.totalAmount)}) and want to mark it as PAID?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark as Paid',
          onPress: () => {
            void (async () => {
              setMutating(true);
              try {
                const updated = await markAdminOrderPaid(token, order.id);
                setOrder(updated);
              } catch (err) {
                Alert.alert(
                  'Action Failed',
                  err instanceof ApiError
                    ? err.message
                    : 'Could not mark payment as paid.'
                );
              } finally {
                setMutating(false);
              }
            })();
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.rosewood} />
      </View>
    );
  }

  if (error || !order) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error || 'Order not found.'}</Text>
        <Pressable
          onPress={() => router.replace('/admin/orders')}
          style={styles.backBtn}
        >
          <Text style={styles.backBtnText}>Back to Orders</Text>
        </Pressable>
      </View>
    );
  }

  const normalizedStatus = order.orderStatus.toLowerCase();
  const mappedCurrent =
    normalizedStatus === 'pending' || normalizedStatus === 'confirmed'
      ? 'new'
      : normalizedStatus;
  const activeIndex = TIMELINE_STEPS.indexOf(
    mappedCurrent as (typeof TIMELINE_STEPS)[number]
  );
  const nextStatus = NEXT_STATUS_MAP[normalizedStatus];

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <Pressable
        onPress={() => router.replace('/admin/orders')}
        style={styles.topBackLink}
      >
        <Ionicons name="arrow-back" size={16} color={Colors.obsidian} />
        <Text style={styles.topBackText}>All Orders</Text>
      </Pressable>

      <View style={styles.card}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.orderNumber}>{order.orderNumber}</Text>
            <Text style={styles.dateText}>
              {order.createdAt
                ? new Date(order.createdAt).toLocaleString('en-IN')
                : ''}
            </Text>
          </View>
          <View
            style={[
              styles.payBadge,
              order.paymentStatus === 'paid'
                ? styles.payBadgePaid
                : styles.payBadgePending,
            ]}
          >
            <Text
              style={[
                styles.payBadgeText,
                order.paymentStatus === 'paid'
                  ? styles.payBadgeTextPaid
                  : styles.payBadgeTextPending,
              ]}
            >
              {order.paymentStatus.toUpperCase()}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionHeading}>Order Status Timeline</Text>
        <View style={styles.timelineRow}>
          {TIMELINE_STEPS.map((step, index) => {
            const reached = activeIndex >= index;
            return (
              <View key={step} style={styles.timelineStep}>
                <View
                  style={[
                    styles.timelineDot,
                    reached ? styles.timelineDotActive : null,
                  ]}
                />
                <Text
                  style={[
                    styles.timelineLabel,
                    reached ? styles.timelineLabelActive : null,
                  ]}
                >
                  {step.toUpperCase()}
                </Text>
              </View>
            );
          })}
        </View>

        <View style={styles.actionRow}>
          {nextStatus ? (
            <Pressable
              onPress={() => handleAdvanceStatus(nextStatus)}
              disabled={mutating}
              style={[
                styles.primaryActionBtn,
                mutating ? styles.btnDisabled : null,
              ]}
            >
              <Text style={styles.primaryActionText}>
                MARK AS {nextStatus.toUpperCase()}
              </Text>
            </Pressable>
          ) : null}

          {order.paymentStatus !== 'paid' &&
          normalizedStatus !== 'cancelled' ? (
            <Pressable
              onPress={handleMarkPaid}
              disabled={mutating}
              style={[
                styles.paidActionBtn,
                mutating ? styles.btnDisabled : null,
              ]}
            >
              <Text style={styles.paidActionText}>MARK PAYMENT PAID</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionHeading}>Customer & Delivery</Text>
        <Text style={styles.detailLine}>{order.customerName}</Text>
        {order.customerMobile ? (
          <Text style={styles.detailSub}>{order.customerMobile}</Text>
        ) : null}
        {order.customerEmail ? (
          <Text style={styles.detailSub}>{order.customerEmail}</Text>
        ) : null}
        <Text style={styles.addressText}>{order.deliveryAddress}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionHeading}>Ordered Items</Text>
        {order.items.map((item, idx) => (
          <View key={`${item.productName}-${idx}`} style={styles.itemRow}>
            <View style={styles.itemInfo}>
              <Text style={styles.itemTitle}>{item.productName}</Text>
              <Text style={styles.itemMeta}>
                Size: {item.size || 'Std'} • Colour: {item.colour || 'Default'} •
                Qty: {item.quantity}
              </Text>
            </View>
            <Text style={styles.itemPrice}>
              {formatInr(item.price * item.quantity)}
            </Text>
          </View>
        ))}

        <View style={styles.totalsBlock}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal</Text>
            <Text style={styles.totalVal}>{formatInr(order.subtotal)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Delivery</Text>
            <Text style={styles.totalVal}>
              {formatInr(order.deliveryCharge)}
            </Text>
          </View>
          {order.discount > 0 ? (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Discount</Text>
              <Text style={styles.totalVal}>
                -{formatInr(order.discount)}
              </Text>
            </View>
          ) : null}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Estimated Delivery</Text>
            <Text style={styles.totalVal}>
              {formatEstimatedDeliveryDate(
                resolveEstimatedDeliveryDate(
                  order.estimatedDeliveryDate,
                  order.createdAt
                )
              )}
            </Text>
          </View>
          <View style={[styles.totalRow, styles.grandTotalRow]}>
            <Text style={styles.grandTotalLabel}>Total Amount</Text>
            <Text style={styles.grandTotalVal}>
              {formatInr(order.totalAmount)}
            </Text>
          </View>
        </View>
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
  errorText: {
    ...Typography.body,
    color: Colors.rosewood,
  },
  backBtn: {
    backgroundColor: Colors.obsidian,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: 8,
  },
  backBtnText: {
    color: Colors.warmWhite,
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  topBackLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topBackText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  card: {
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  orderNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  dateText: {
    fontSize: 11,
    color: Colors.mutedText,
    marginTop: 2,
  },
  payBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 5,
  },
  payBadgePaid: {
    backgroundColor: '#E8F5E9',
  },
  payBadgePending: {
    backgroundColor: Colors.champagneLight,
  },
  payBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  payBadgeTextPaid: {
    color: '#2E7D32',
  },
  payBadgeTextPending: {
    color: Colors.champagne,
  },
  sectionHeading: {
    ...Typography.subheading,
    fontSize: 14,
    color: Colors.obsidian,
    marginTop: 4,
  },
  timelineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  timelineStep: {
    alignItems: 'center',
    flex: 1,
    gap: 4,
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.border,
  },
  timelineDotActive: {
    backgroundColor: Colors.champagne,
  },
  timelineLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: Colors.mutedText,
  },
  timelineLabelActive: {
    color: Colors.obsidian,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: 4,
  },
  primaryActionBtn: {
    flex: 1,
    minWidth: 140,
    backgroundColor: Colors.obsidian,
    paddingVertical: 11,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryActionText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: Colors.warmWhite,
  },
  paidActionBtn: {
    flex: 1,
    minWidth: 140,
    backgroundColor: Colors.champagneLight,
    borderWidth: 1,
    borderColor: Colors.champagne,
    paddingVertical: 11,
    borderRadius: 8,
    alignItems: 'center',
  },
  paidActionText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: Colors.obsidian,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  detailLine: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  detailSub: {
    fontSize: 12,
    color: Colors.slate,
  },
  addressText: {
    fontSize: 12,
    color: Colors.charcoal,
    lineHeight: 18,
    marginTop: 2,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: Spacing.sm,
  },
  itemInfo: {
    flex: 1,
  },
  itemTitle: {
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
  totalsBlock: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
    gap: 4,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  totalLabel: {
    fontSize: 12,
    color: Colors.slate,
  },
  totalVal: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  grandTotalRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 6,
    marginTop: 4,
  },
  grandTotalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  grandTotalVal: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.obsidian,
  },
});
