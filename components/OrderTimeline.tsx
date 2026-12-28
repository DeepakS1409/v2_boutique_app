import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';

const ORDER_STEPS = ['New', 'Accepted', 'Packed', 'Dispatched', 'Delivered'] as const;

function resolveStepIndex(rawStatus: string): {
  index: number;
  isCancelled: boolean;
} {
  const normalized = rawStatus.trim().toLowerCase();
  if (normalized === 'cancelled' || normalized === 'canceled') {
    return { index: -1, isCancelled: true };
  }
  if (normalized === 'delivered') return { index: 4, isCancelled: false };
  if (normalized === 'dispatched' || normalized === 'shipped') {
    return { index: 3, isCancelled: false };
  }
  if (normalized === 'packed') return { index: 2, isCancelled: false };
  if (normalized === 'accepted' || normalized === 'confirmed') {
    return { index: 1, isCancelled: false };
  }
  return { index: 0, isCancelled: false };
}

interface OrderTimelineProps {
  orderStatus: string;
  paymentStatus: string;
}

/**
 * Lightweight 2D visual timeline for V2 BOUTIQUE order and payment statuses.
 */
export function OrderTimeline({
  orderStatus,
  paymentStatus,
}: OrderTimelineProps) {
  const { index: activeIndex, isCancelled } = resolveStepIndex(orderStatus);
  const paymentNormalized = paymentStatus.trim().toLowerCase();
  const isPaid = paymentNormalized === 'paid';
  const isFailed = paymentNormalized === 'failed';

  return (
    <View style={styles.container}>
      <View style={styles.paymentRow}>
        <Text style={styles.paymentLabel}>Payment Status</Text>
        <View
          style={[
            styles.paymentBadge,
            isPaid
              ? styles.paidBadge
              : isFailed
                ? styles.failedBadge
                : styles.pendingBadge,
          ]}
        >
          <Text
            style={[
              styles.paymentBadgeText,
              isPaid
                ? styles.paidText
                : isFailed
                  ? styles.failedText
                  : styles.pendingText,
            ]}
          >
            {paymentStatus}
          </Text>
        </View>
      </View>

      {isCancelled ? (
        <View style={styles.cancelledBox}>
          <Ionicons name="close-circle" size={18} color={Colors.rosewood} />
          <Text style={styles.cancelledText}>Order Cancelled</Text>
        </View>
      ) : (
        <View style={styles.stepsWrap}>
          {ORDER_STEPS.map((step, idx) => {
            const completed = idx <= activeIndex;
            const isLast = idx === ORDER_STEPS.length - 1;
            return (
              <View key={step} style={styles.stepRow}>
                <View style={styles.indicatorCol}>
                  <View
                    style={[
                      styles.dot,
                      completed ? styles.dotActive : styles.dotInactive,
                    ]}
                  >
                    {completed ? (
                      <Ionicons
                        name="checkmark"
                        size={11}
                        color={Colors.warmWhite}
                      />
                    ) : null}
                  </View>
                  {!isLast ? (
                    <View
                      style={[
                        styles.line,
                        idx < activeIndex ? styles.lineActive : styles.lineInactive,
                      ]}
                    />
                  ) : null}
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    completed ? styles.stepLabelActive : styles.stepLabelInactive,
                  ]}
                >
                  {step}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.md,
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  paymentLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.slate,
  },
  paymentBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  pendingBadge: {
    backgroundColor: Colors.champagneLight,
  },
  paidBadge: {
    backgroundColor: '#E6F4EC',
  },
  failedBadge: {
    backgroundColor: Colors.rosewoodSoft,
  },
  paymentBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  pendingText: {
    color: Colors.champagne,
  },
  paidText: {
    color: '#1E7A45',
  },
  failedText: {
    color: Colors.rosewood,
  },
  cancelledBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.rosewoodSoft,
    padding: Spacing.md,
    borderRadius: 8,
  },
  cancelledText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.rosewood,
  },
  stepsWrap: {
    paddingTop: 2,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  indicatorCol: {
    alignItems: 'center',
    width: 20,
  },
  dot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotActive: {
    backgroundColor: Colors.obsidian,
  },
  dotInactive: {
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  line: {
    width: 2,
    height: 18,
  },
  lineActive: {
    backgroundColor: Colors.obsidian,
  },
  lineInactive: {
    backgroundColor: Colors.border,
  },
  stepLabel: {
    fontSize: 13,
    paddingTop: 1,
  },
  stepLabelActive: {
    fontWeight: '700',
    color: Colors.obsidian,
  },
  stepLabelInactive: {
    fontWeight: '400',
    color: Colors.mutedText,
  },
});
