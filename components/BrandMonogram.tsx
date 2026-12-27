import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';

interface BrandMonogramProps {
  size?: 'sm' | 'lg';
}

/**
 * Lightweight 2D geometric V2 BOUTIQUE monogram.
 */
export function BrandMonogram({ size = 'lg' }: BrandMonogramProps) {
  const isLarge = size === 'lg';

  return (
    <View style={[styles.outerFrame, isLarge ? styles.outerLarge : styles.outerSmall]}>
      <View style={[styles.innerFrame, isLarge ? styles.innerLarge : styles.innerSmall]}>
        <Text style={[styles.monogramText, isLarge ? styles.textLarge : styles.textSmall]}>
          V2
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerFrame: {
    borderWidth: 1,
    borderColor: Colors.champagne,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerLarge: {
    width: 96,
    height: 96,
    padding: Spacing.xs,
  },
  outerSmall: {
    width: 36,
    height: 36,
    padding: 2,
  },
  innerFrame: {
    width: '100%',
    height: '100%',
    borderWidth: 1,
    borderColor: Colors.darkBorder,
    backgroundColor: Colors.charcoal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerLarge: {
    padding: Spacing.sm,
  },
  innerSmall: {
    padding: 2,
  },
  monogramText: {
    color: Colors.champagne,
    fontWeight: '300',
  },
  textLarge: {
    fontSize: 32,
    letterSpacing: 4,
  },
  textSmall: {
    fontSize: 13,
    letterSpacing: 1.5,
  },
});
