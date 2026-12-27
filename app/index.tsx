import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { BrandMonogram } from '@/components/BrandMonogram';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAppReady } from '@/hooks/useAppReady';

/**
 * Lightweight 2D V2 BOUTIQUE launch screen.
 */
export default function LaunchScreen() {
  const isReady = useAppReady(1800);
  const [fadeAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  useEffect(() => {
    if (isReady) {
      router.replace('/(tabs)');
    }
  }, [isReady]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <Animated.View style={[styles.centerBlock, { opacity: fadeAnim }]}>
        <BrandMonogram size="lg" />

        <View style={styles.divider} />

        <Text style={styles.brandName}>V2 BOUTIQUE</Text>
        <Text style={styles.tagline}>CURATED ESSENTIALS</Text>
      </Animated.View>

      <Pressable
        style={styles.skipButton}
        onPress={() => router.replace('/(tabs)')}
        accessibilityRole="button"
        accessibilityLabel="Enter V2 BOUTIQUE"
      >
        <Text style={styles.skipText}>ENTER</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  centerBlock: {
    alignItems: 'center',
  },
  divider: {
    width: 48,
    height: 1,
    backgroundColor: Colors.champagne,
    marginVertical: Spacing.lg,
  },
  brandName: {
    ...Typography.brandTitle,
    color: Colors.warmWhite,
    textAlign: 'center',
  },
  tagline: {
    ...Typography.caption,
    color: Colors.champagneMuted,
    marginTop: Spacing.sm,
    textAlign: 'center',
  },
  skipButton: {
    position: 'absolute',
    bottom: Spacing.xxl,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
    borderRadius: 4,
  },
  skipText: {
    ...Typography.caption,
    color: Colors.champagneMuted,
  },
});
