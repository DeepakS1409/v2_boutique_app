import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Colors, Spacing, Typography } from '@/constants/theme';
import { ProductSortOption } from '@/services/productService';
import { ApiCategory } from '@/types/api';

export interface ProductFiltersState {
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  size?: string;
  colour?: string;
  inStockOnly?: boolean;
  featuredOnly?: boolean;
  sort: ProductSortOption;
}

interface FilterSortModalProps {
  visible: boolean;
  categories: ApiCategory[];
  initialFilters: ProductFiltersState;
  onApply: (filters: ProductFiltersState) => void;
  onClose: () => void;
}

const SORT_OPTIONS: { value: ProductSortOption; label: string }[] = [
  { value: 'recommended', label: 'Featured First' },
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
];

const SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', 'One Size'];
const COLOUR_OPTIONS = [
  'Black',
  'White',
  'Ivory',
  'Red',
  'Pink',
  'Blue',
  'Green',
  'Gold',
];

export function FilterSortModal({
  visible,
  categories,
  initialFilters,
  onApply,
  onClose,
}: FilterSortModalProps) {
  if (!visible) return null;

  return (
    <FilterSortModalBody
      categories={categories}
      initialFilters={initialFilters}
      onApply={onApply}
      onClose={onClose}
    />
  );
}

function FilterSortModalBody({
  categories,
  initialFilters,
  onApply,
  onClose,
}: Omit<FilterSortModalProps, 'visible'>) {
  const [draft, setDraft] = useState<ProductFiltersState>(initialFilters);
  const [minPriceText, setMinPriceText] = useState(
    initialFilters.minPrice !== undefined ? String(initialFilters.minPrice) : ''
  );
  const [maxPriceText, setMaxPriceText] = useState(
    initialFilters.maxPrice !== undefined ? String(initialFilters.maxPrice) : ''
  );

  const handleReset = () => {
    setDraft({ sort: 'recommended' });
    setMinPriceText('');
    setMaxPriceText('');
  };

  const handleApply = () => {
    const parsedMin = minPriceText.trim() ? Number(minPriceText.trim()) : undefined;
    const parsedMax = maxPriceText.trim() ? Number(maxPriceText.trim()) : undefined;

    onApply({
      ...draft,
      minPrice:
        parsedMin !== undefined && Number.isFinite(parsedMin) && parsedMin >= 0
          ? parsedMin
          : undefined,
      maxPrice:
        parsedMax !== undefined && Number.isFinite(parsedMax) && parsedMax >= 0
          ? parsedMax
          : undefined,
    });
    onClose();
  };

  return (
    <Modal
      visible
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Filter & Sort</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={Colors.obsidian} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.body}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.sectionTitle}>Sort By</Text>
            <View style={styles.chipWrap}>
              {SORT_OPTIONS.map((opt) => {
                const active = draft.sort === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => setDraft((prev) => ({ ...prev, sort: opt.value }))}
                    style={[styles.chip, active ? styles.chipActive : null]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active ? styles.chipTextActive : null,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {categories.length > 0 ? (
              <>
                <Text style={styles.sectionTitle}>Category</Text>
                <View style={styles.chipWrap}>
                  {categories.map((cat) => {
                    const active = draft.category === cat.slug;
                    return (
                      <Pressable
                        key={cat.id}
                        onPress={() =>
                          setDraft((prev) => ({
                            ...prev,
                            category: active ? undefined : cat.slug,
                          }))
                        }
                        style={[styles.chip, active ? styles.chipActive : null]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            active ? styles.chipTextActive : null,
                          ]}
                        >
                          {cat.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : null}

            <Text style={styles.sectionTitle}>Price Range</Text>
            <View style={styles.priceRow}>
              <TextInput
                style={styles.priceInput}
                value={minPriceText}
                onChangeText={(t) => setMinPriceText(t.replace(/[^\d.]/g, ''))}
                placeholder="Min Price"
                placeholderTextColor={Colors.mutedText}
                keyboardType="numeric"
              />
              <Text style={styles.priceDash}>–</Text>
              <TextInput
                style={styles.priceInput}
                value={maxPriceText}
                onChangeText={(t) => setMaxPriceText(t.replace(/[^\d.]/g, ''))}
                placeholder="Max Price"
                placeholderTextColor={Colors.mutedText}
                keyboardType="numeric"
              />
            </View>

            <Text style={styles.sectionTitle}>Size</Text>
            <View style={styles.chipWrap}>
              {SIZE_OPTIONS.map((size) => {
                const active = draft.size === size;
                return (
                  <Pressable
                    key={size}
                    onPress={() =>
                      setDraft((prev) => ({
                        ...prev,
                        size: active ? undefined : size,
                      }))
                    }
                    style={[styles.chip, active ? styles.chipActive : null]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active ? styles.chipTextActive : null,
                      ]}
                    >
                      {size}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionTitle}>Colour</Text>
            <View style={styles.chipWrap}>
              {COLOUR_OPTIONS.map((colour) => {
                const active = draft.colour === colour;
                return (
                  <Pressable
                    key={colour}
                    onPress={() =>
                      setDraft((prev) => ({
                        ...prev,
                        colour: active ? undefined : colour,
                      }))
                    }
                    style={[styles.chip, active ? styles.chipActive : null]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active ? styles.chipTextActive : null,
                      ]}
                    >
                      {colour}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>In Stock Only</Text>
              <Switch
                value={Boolean(draft.inStockOnly)}
                onValueChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    inStockOnly: val ? true : undefined,
                  }))
                }
                trackColor={{ false: Colors.border, true: Colors.champagne }}
                thumbColor={Colors.warmWhite}
              />
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Featured Products Only</Text>
              <Switch
                value={Boolean(draft.featuredOnly)}
                onValueChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    featuredOnly: val ? true : undefined,
                  }))
                }
                trackColor={{ false: Colors.border, true: Colors.champagne }}
                thumbColor={Colors.warmWhite}
              />
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Pressable onPress={handleReset} style={styles.resetBtn}>
              <Text style={styles.resetText}>RESET</Text>
            </Pressable>
            <Pressable onPress={handleApply} style={styles.applyBtn}>
              <Text style={styles.applyText}>APPLY FILTERS</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(24, 22, 21, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.warmWhite,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    ...Typography.subheading,
    color: Colors.obsidian,
  },
  body: {
    padding: Spacing.lg,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.obsidian,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: Spacing.sm,
    marginTop: Spacing.md,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.ivory,
  },
  chipActive: {
    borderColor: Colors.obsidian,
    backgroundColor: Colors.obsidian,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.obsidian,
  },
  chipTextActive: {
    color: Colors.warmWhite,
    fontWeight: '600',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  priceInput: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSoft,
    paddingHorizontal: Spacing.md,
    fontSize: 13,
    color: Colors.obsidian,
  },
  priceDash: {
    color: Colors.slate,
    fontWeight: '600',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  switchLabel: {
    ...Typography.subheading,
    fontSize: 14,
    color: Colors.obsidian,
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  resetBtn: {
    flex: 1,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    color: Colors.obsidian,
  },
  applyBtn: {
    flex: 2,
    height: 44,
    borderRadius: 8,
    backgroundColor: Colors.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    color: Colors.warmWhite,
  },
});
