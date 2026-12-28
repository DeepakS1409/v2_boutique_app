import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyStateView } from '@/components/EmptyStateView';
import { ErrorStateView } from '@/components/ErrorStateView';
import {
  FilterSortModal,
  ProductFiltersState,
} from '@/components/FilterSortModal';
import { ProductCard } from '@/components/ProductCard';
import { ProductSkeletonGrid } from '@/components/ProductSkeleton';
import { SearchBar } from '@/components/SearchBar';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { ApiError, fetchCategories, fetchProducts } from '@/services';
import { ProductSortOption } from '@/services/productService';
import { ApiCategory, ApiProduct } from '@/types/api';
import {
  clearRecentSearches,
  getRecentSearches,
  saveRecentSearch,
} from '@/utils/recentSearches';

const DEFAULT_SUGGESTIONS = ['Kurti', 'Saree', 'Dress', 'Silk', 'Cotton'];

export default function ProductListingScreen() {
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{
    category?: string;
    q?: string;
    sort?: ProductSortOption;
    title?: string;
  }>();

  const [searchInput, setSearchInput] = useState(params.q ?? '');
  const [debouncedQuery, setDebouncedQuery] = useState(params.q ?? '');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  const [filters, setFilters] = useState<ProductFiltersState>({
    category: params.category,
    sort: params.sort ?? 'recommended',
  });

  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadingMoreRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const cardWidth = Math.floor((width - Spacing.lg * 2 - Spacing.md) / 2);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void getRecentSearches().then(setRecentSearches);
      void fetchCategories(controller.signal)
        .then(setCategories)
        .catch(() => {
          // Non-blocking: filter modal still shows price, size, colour, sort.
        });
    }, 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  // Debounce search input by 400ms to avoid unnecessary API calls.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadPage = useCallback(
    async (targetPage: number, mode: 'initial' | 'refresh' | 'more') => {
      if (mode === 'more' && loadingMoreRef.current) return;

      if (mode !== 'more') {
        abortRef.current?.abort();
        abortRef.current = new AbortController();
      }
      const controller = abortRef.current ?? new AbortController();

      if (mode === 'initial') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      if (mode === 'more') {
        loadingMoreRef.current = true;
        setLoadingMore(true);
      }
      setErrorMessage(null);

      try {
        const res = await fetchProducts(
          {
            page: targetPage,
            per_page: 10,
            category: filters.category,
            q: debouncedQuery || undefined,
            min_price: filters.minPrice,
            max_price: filters.maxPrice,
            size: filters.size,
            colour: filters.colour,
            in_stock: filters.inStockOnly,
            featured: filters.featuredOnly,
            sort: filters.sort,
          },
          controller.signal
        );

        setProducts((prev) =>
          targetPage === 1 ? res.data : [...prev, ...res.data]
        );
        setPage(res.meta.current_page);
        setLastPage(res.meta.last_page);
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : 'Unable to load products.'
        );
      } finally {
        loadingMoreRef.current = false;
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [debouncedQuery, filters]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadPage(1, 'initial');
    }, 0);
    return () => {
      clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [loadPage]);

  const handleSearchSubmit = async () => {
    const trimmed = searchInput.trim();
    setDebouncedQuery(trimmed);
    if (trimmed) {
      const updated = await saveRecentSearch(trimmed);
      setRecentSearches(updated);
    }
  };

  const handleSelectSearchTerm = async (term: string) => {
    setSearchInput(term);
    setDebouncedQuery(term);
    const updated = await saveRecentSearch(term);
    setRecentSearches(updated);
  };

  const handleLoadMore = () => {
    if (!loading && !refreshing && !loadingMore && page < lastPage) {
      void loadPage(page + 1, 'more');
    }
  };

  const clearAllFilters = () => {
    setFilters({ sort: 'recommended' });
    setSearchInput('');
    setDebouncedQuery('');
  };

  const activeFilterChips = useMemo(() => {
    const chips: { key: string; label: string; onClear: () => void }[] = [];

    if (filters.category) {
      const catName =
        categories.find((c) => c.slug === filters.category)?.name ||
        filters.category;
      chips.push({
        key: 'category',
        label: `Category: ${catName}`,
        onClear: () => setFilters((p) => ({ ...p, category: undefined })),
      });
    }
    if (filters.minPrice !== undefined) {
      chips.push({
        key: 'minPrice',
        label: `Min: ${filters.minPrice}`,
        onClear: () => setFilters((p) => ({ ...p, minPrice: undefined })),
      });
    }
    if (filters.maxPrice !== undefined) {
      chips.push({
        key: 'maxPrice',
        label: `Max: ${filters.maxPrice}`,
        onClear: () => setFilters((p) => ({ ...p, maxPrice: undefined })),
      });
    }
    if (filters.size) {
      chips.push({
        key: 'size',
        label: `Size: ${filters.size}`,
        onClear: () => setFilters((p) => ({ ...p, size: undefined })),
      });
    }
    if (filters.colour) {
      chips.push({
        key: 'colour',
        label: `Colour: ${filters.colour}`,
        onClear: () => setFilters((p) => ({ ...p, colour: undefined })),
      });
    }
    if (filters.inStockOnly) {
      chips.push({
        key: 'inStock',
        label: 'In Stock Only',
        onClear: () => setFilters((p) => ({ ...p, inStockOnly: undefined })),
      });
    }
    if (filters.featuredOnly) {
      chips.push({
        key: 'featured',
        label: 'Featured Only',
        onClear: () => setFilters((p) => ({ ...p, featuredOnly: undefined })),
      });
    }
    if (filters.sort !== 'recommended') {
      const sortLabels: Record<ProductSortOption, string> = {
        recommended: 'Featured First',
        newest: 'Newest',
        price_asc: 'Price: Low-High',
        price_desc: 'Price: High-Low',
      };
      chips.push({
        key: 'sort',
        label: `Sort: ${sortLabels[filters.sort]}`,
        onClear: () => setFilters((p) => ({ ...p, sort: 'recommended' })),
      });
    }

    return chips;
  }, [filters, categories]);

  const suggestions = useMemo(() => {
    const fromCategories = categories.slice(0, 4).map((c) => c.name);
    return fromCategories.length > 0 ? fromCategories : DEFAULT_SUGGESTIONS;
  }, [categories]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color={Colors.obsidian} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {params.title || 'Discover Products'}
        </Text>
        <Pressable
          onPress={() => setFilterModalVisible(true)}
          style={styles.filterIconBtn}
          accessibilityRole="button"
          accessibilityLabel="Filter and sort"
        >
          <Ionicons name="options-outline" size={20} color={Colors.obsidian} />
          {activeFilterChips.length > 0 ? (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>
                {activeFilterChips.length}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <View style={styles.searchWrap}>
        <SearchBar
          value={searchInput}
          onChangeText={setSearchInput}
          onSubmit={() => void handleSearchSubmit()}
          onClear={() => {
            setSearchInput('');
            setDebouncedQuery('');
          }}
          placeholder="Search kurtis, sarees, dresses, fabric..."
        />

        {!searchInput.trim() && (recentSearches.length > 0 || suggestions.length > 0) ? (
          <View style={styles.discoveryBox}>
            {recentSearches.length > 0 ? (
              <View style={styles.chipSection}>
                <View style={styles.chipHeader}>
                  <Text style={styles.chipLabel}>Recent</Text>
                  <Pressable
                    onPress={() => {
                      void clearRecentSearches();
                      setRecentSearches([]);
                    }}
                  >
                    <Text style={styles.clearLink}>Clear</Text>
                  </Pressable>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalChips}
                >
                  {recentSearches.map((term) => (
                    <Pressable
                      key={term}
                      onPress={() => void handleSelectSearchTerm(term)}
                      style={styles.suggestionChip}
                    >
                      <Ionicons
                        name="time-outline"
                        size={12}
                        color={Colors.slate}
                      />
                      <Text style={styles.suggestionText}>{term}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalChips}
            >
              {suggestions.map((term) => (
                <Pressable
                  key={term}
                  onPress={() => void handleSelectSearchTerm(term)}
                  style={styles.suggestionChip}
                >
                  <Text style={styles.suggestionText}>{term}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {activeFilterChips.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.activeFiltersRow}
          >
            {activeFilterChips.map((chip) => (
              <Pressable
                key={chip.key}
                onPress={chip.onClear}
                style={styles.activeChip}
              >
                <Text style={styles.activeChipText}>{chip.label}</Text>
                <Ionicons name="close" size={13} color={Colors.obsidian} />
              </Pressable>
            ))}
            <Pressable onPress={clearAllFilters} style={styles.clearAllChip}>
              <Text style={styles.clearAllText}>Clear All</Text>
            </Pressable>
          </ScrollView>
        ) : null}
      </View>

      {loading ? (
        <View style={styles.skeletonWrap}>
          <ProductSkeletonGrid cardWidth={cardWidth} count={6} />
        </View>
      ) : errorMessage && products.length === 0 ? (
        <View style={styles.padded}>
          <ErrorStateView
            title="Could Not Load Products"
            message={errorMessage}
            onRetry={() => void loadPage(1, 'initial')}
          />
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadPage(1, 'refresh')}
              tintColor={Colors.champagne}
              colors={[Colors.rosewood]}
            />
          }
          renderItem={({ item }) => (
            <ProductCard
              item={item}
              cardWidth={cardWidth}
              onPress={() =>
                router.push({
                  pathname: '/product/[slug]',
                  params: { slug: item.slug },
                })
              }
            />
          )}
          ListEmptyComponent={
            <EmptyStateView
              icon="search-outline"
              title="No Matching Products"
              subtitle="Try adjusting your search keywords or clearing some filters."
              ctaLabel={
                activeFilterChips.length > 0 || debouncedQuery
                  ? 'Clear Filters'
                  : undefined
              }
              onCtaPress={
                activeFilterChips.length > 0 || debouncedQuery
                  ? clearAllFilters
                  : undefined
              }
            />
          }
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={Colors.rosewood} />
              </View>
            ) : undefined
          }
        />
      )}

      <FilterSortModal
        visible={filterModalVisible}
        categories={categories}
        initialFilters={filters}
        onApply={setFilters}
        onClose={() => setFilterModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.ivory,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.warmWhite,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...Typography.subheading,
    color: Colors.obsidian,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: Spacing.sm,
  },
  filterIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.rosewood,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  filterBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.warmWhite,
  },
  searchWrap: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.warmWhite,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  discoveryBox: {
    gap: Spacing.xs,
  },
  chipSection: {
    gap: 4,
  },
  chipHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chipLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.slate,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  clearLink: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.rosewood,
  },
  horizontalChips: {
    gap: Spacing.sm,
    paddingVertical: 2,
  },
  suggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  suggestionText: {
    fontSize: 11,
    color: Colors.obsidian,
    fontWeight: '500',
  },
  activeFiltersRow: {
    gap: Spacing.sm,
    paddingTop: 2,
  },
  activeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: Colors.champagneLight,
    borderWidth: 1,
    borderColor: Colors.champagneMuted,
  },
  activeChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  clearAllChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: Colors.rosewoodSoft,
    borderWidth: 1,
    borderColor: Colors.rosewood,
  },
  clearAllText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.rosewood,
  },
  skeletonWrap: {
    padding: Spacing.lg,
  },
  padded: {
    padding: Spacing.lg,
  },
  listContent: {
    padding: Spacing.lg,
    flexGrow: 1,
  },
  columnWrapper: {
    justifyContent: 'space-between',
  },
  footerLoader: {
    paddingVertical: Spacing.lg,
    alignItems: 'center',
  },
});
