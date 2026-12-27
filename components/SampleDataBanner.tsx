import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';

interface SampleDataBannerProps {
  message?: string;
}

/**
 * Development-only indicator so temporary sample products are never mistaken for live inventory.
 */
export function SampleDataBanner({
  message = 'SAMPLE DATA MODE — Showing temporary local test products only.',
}: SampleDataBannerProps) {
  return (
    <View style={styles.banner}>
      <Ionicons name="flask-outline" size={15} color={Colors.champagne} />
      <Text style={styles.text} numberOfLines={2}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.champagneLight,
    borderWidth: 1,
    borderColor: Colors.champagneMuted,
    borderRadius: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
  },
  text: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: Colors.obsidian,
  },
});
