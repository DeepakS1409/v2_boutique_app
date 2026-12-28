import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { resolveImageUrl } from '@/constants/api';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { ApiProduct } from '@/types/api';
import { formatPrice } from '@/utils/formatters';

interface ProductCardProps {
  item: ApiProduct;
  cardWidth: number;
  onPress?: () => void;
}

/**
 * Lightweight 2D product card displaying live backend product data.
 */
export function ProductCard({ item, cardWidth, onPress }: ProductCardProps) {
  const [imageError, setImageError] = useState(false);
  const imageUri = resolveImageUrl(item.primary_image ?? item.images?.[0]?.url);
  const showImage = Boolean(imageUri && !imageError);

  const isLowStock = item.in_stock && item.stock_quantity > 0 && item.stock_quantity <= 5;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { width: cardWidth },
        pressed ? styles.cardPressed : null,
      ]}
    >
      <View
        style={[
          styles.imageContainer,
          { backgroundColor: item.primary_colour_hex || Colors.surfaceSoft },
        ]}
      >
        {showImage ? (
          <Image
            key={imageUri!}
            source={{ uri: imageUri! }}
            style={styles.image}
            resizeMode="cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <Ionicons name="shirt-outline" size={30} color={Colors.slate} />
        )}

        {item.badge ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText} numberOfLines={1}>
              {item.badge}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.details}>
        <Text style={styles.category} numberOfLines={1}>
          {item.category?.name || 'V2 BOUTIQUE'}
        </Text>
        <Text style={styles.title} numberOfLines={2}>
          {item.name}
        </Text>

        <View style={styles.priceRow}>
          <Text style={styles.price}>
            {formatPrice(item.selling_price, item.currency)}
          </Text>
          {item.original_price && item.original_price > item.selling_price ? (
            <Text style={styles.originalPrice}>
              {formatPrice(item.original_price, item.currency)}
            </Text>
          ) : null}
        </View>

        <Text
          style={[styles.stockText, isLowStock ? styles.stockLow : styles.stockOk]}
          numberOfLines={1}
        >
          {item.stock_label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.warmWhite,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    marginBottom: Spacing.md,
  },
  cardPressed: {
    opacity: 0.9,
  },
  imageContainer: {
    height: 152,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  badge: {
    position: 'absolute',
    top: Spacing.sm,
    left: Spacing.sm,
    backgroundColor: Colors.warmWhite,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.border,
    maxWidth: '80%',
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: Colors.rosewood,
  },
  details: {
    padding: Spacing.sm,
  },
  category: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.champagne,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  title: {
    ...Typography.body,
    fontWeight: '500',
    color: Colors.obsidian,
    marginBottom: Spacing.xs,
    minHeight: 36,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  price: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  originalPrice: {
    fontSize: 11,
    color: Colors.mutedText,
    textDecorationLine: 'line-through',
  },
  stockText: {
    fontSize: 10,
    fontWeight: '500',
  },
  stockOk: {
    color: Colors.slate,
  },
  stockLow: {
    color: Colors.rosewood,
  },
});
