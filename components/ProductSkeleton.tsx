import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';

interface ProductSkeletonGridProps {
  cardWidth: number;
  count?: number;
}

/**
 * Lightweight static skeleton cards for 2-column product loading states.
 */
export function ProductSkeletonGrid({ cardWidth, count = 4 }: ProductSkeletonGridProps) {
  const placeholders = Array.from({ length: count }, (_, idx) => idx);

  return (
    <View style={styles.grid}>
      {placeholders.map((idx) => (
        <View key={idx} style={[styles.card, { width: cardWidth }]}>
          <View style={styles.imageBox} />
          <View style={styles.body}>
            <View style={styles.lineShort} />
            <View style={styles.lineFull} />
            <View style={styles.lineHalf} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  card: {
    backgroundColor: Colors.warmWhite,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    marginBottom: Spacing.md,
  },
  imageBox: {
    height: 152,
    backgroundColor: Colors.surfaceSoft,
  },
  body: {
    padding: Spacing.sm,
    gap: 6,
  },
  lineShort: {
    height: 10,
    width: '45%',
    borderRadius: 4,
    backgroundColor: Colors.surfaceSoft,
  },
  lineFull: {
    height: 14,
    width: '90%',
    borderRadius: 4,
    backgroundColor: Colors.surfaceSoft,
  },
  lineHalf: {
    height: 12,
    width: '55%',
    borderRadius: 4,
    backgroundColor: Colors.surfaceSoft,
  },
});
