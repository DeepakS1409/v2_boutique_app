import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Spacing, Typography } from '@/constants/theme';

interface SectionHeaderProps {
  title: string;
  onViewAll?: () => void;
}

/**
 * Compact section header with optional View All navigation link.
 */
export function SectionHeader({ title, onViewAll }: SectionHeaderProps) {
  return (
    <View style={styles.row}>
      <Text style={styles.title}>{title}</Text>
      {onViewAll ? (
        <Pressable
          onPress={onViewAll}
          hitSlop={8}
          style={styles.linkButton}
          accessibilityRole="button"
          accessibilityLabel={`View all ${title}`}
        >
          <Text style={styles.linkText}>View All</Text>
          <Ionicons name="chevron-forward" size={14} color={Colors.rosewood} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  title: {
    ...Typography.subheading,
    color: Colors.obsidian,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  linkText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.rosewood,
  },
});
