import React, { useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { Colors, Spacing, Typography } from '@/constants/theme';
import { PromoBannerItem } from '@/types/navigation';

interface PromoCarouselProps {
  items: PromoBannerItem[];
}

/**
 * Lightweight 2D promotional banner carousel with static placeholders.
 */
export function PromoCarousel({ items }: PromoCarouselProps) {
  const { width } = useWindowDimensions();
  const [activeIndex, setActiveIndex] = useState(0);
  const slideWidth = Math.max(width - Spacing.lg * 2, 240);

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / slideWidth);
    if (index >= 0 && index < items.length) {
      setActiveIndex(index);
    }
  };

  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}
        decelerationRate="fast"
        snapToInterval={slideWidth}
      >
        {items.map((item) => (
          <View
            key={item.id}
            style={[
              styles.slide,
              { width: slideWidth, backgroundColor: item.backgroundColor },
            ]}
          >
            <View style={[styles.accentStrip, { backgroundColor: item.accentColor }]} />
            <View style={styles.slideBody}>
              <Text style={[styles.tag, { color: item.accentColor }]}>{item.tag}</Text>
              <Text style={styles.title} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.subtitle} numberOfLines={2}>
                {item.subtitle}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.dots}>
        {items.map((item, idx) => (
          <View
            key={item.id}
            style={[styles.dot, idx === activeIndex ? styles.dotActive : null]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: Spacing.lg,
  },
  slide: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    overflow: 'hidden',
    minHeight: 112,
  },
  accentStrip: {
    width: 5,
  },
  slideBody: {
    flex: 1,
    padding: Spacing.lg,
    justifyContent: 'center',
  },
  tag: {
    ...Typography.caption,
    fontWeight: '700',
    marginBottom: Spacing.xs,
  },
  title: {
    ...Typography.heading,
    color: Colors.obsidian,
    marginBottom: Spacing.xs,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.slate,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.sm,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.border,
  },
  dotActive: {
    width: 16,
    backgroundColor: Colors.champagne,
  },
});
