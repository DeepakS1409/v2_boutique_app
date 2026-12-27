import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyStateView } from '@/components/EmptyStateView';
import { ErrorStateView } from '@/components/ErrorStateView';
import { ProductCard } from '@/components/ProductCard';
import { ProductSkeletonGrid } from '@/components/ProductSkeleton';
import { SampleDataBanner } from '@/components/SampleDataBanner';
import { SearchBar } from '@/components/SearchBar';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { ApiError, fetchProducts } from '@/services';
import { ApiProduct } from '@/types/api';
import { getSampleProductsPage, isSampleModeEnabled } from '@/utils/sampleFallback';

type SortOption = 'recommended' | 'newest' | 'price_asc' | 'price_desc';

export default function ProductListingScreen() {
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{
    category?: string;
    q?: string;
    sort?: SortOption;
    title?: string;
  }>();

  const [searchQuery, setSearchQuery] = useState(params.q ?? '');
  const [activeQuery, setActiveQuery] = useState(params.q ?? '');
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [usingSampleData, setUsingSampleData] = useState(false);

  const loadingMoreRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const cardWidth = Math.floor((width - Spacing.lg * 2 - Spacing.md) / 2);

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
            category: params.category,
            q: activeQuery || undefined,
            sort: params.sort ?? 'recommended',
          },
          controller.signal
        );

        if (targetPage === 1 && res.data.length === 0 && isSampleModeEnabled()) {
          const sampleRes = getSampleProductsPage({
            page: 1,
            per_page: 10,
            category: params.category,
            q: activeQuery || undefined,
            sort: params.sort ?? 'recommended',
          });
          setProducts(sampleRes.data);
          setPage(sampleRes.meta.current_page);
          setLastPage(sampleRes.meta.last_page);
          setUsingSampleData(true);
        } else {
          setProducts((prev) =>
            targetPage === 1 ? res.data : [...prev, ...res.data]
          );
          setPage(res.meta.current_page);
          setLastPage(res.meta.last_page);
          if (targetPage === 1) setUsingSampleData(false);
        }
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
        if (isSampleModeEnabled()) {
          const sampleRes = getSampleProductsPage({
            page: targetPage,
            per_page: 10,
            category: params.category,
            q: activeQuery || undefined,
            sort: params.sort ?? 'recommended',
          });
          setProducts((prev) =>
            targetPage === 1 ? sampleRes.data : [...prev, ...sampleRes.data]
          );
          setPage(sampleRes.meta.current_page);
          setLastPage(sampleRes.meta.last_page);
          setUsingSampleData(true);
          setErrorMessage(null);
        } else {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : 'Unable to load products.'
          );
        }
      } finally {
        loadingMoreRef.current = false;
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [activeQuery, params.category, params.sort]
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

  const handleLoadMore = () => {
    if (!loading && !refreshing && !loadingMore && page < lastPage) {
      loadPage(page + 1, 'more');
    }
  };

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
          {params.title || 'All Products'}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.searchWrap}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmit={() => setActiveQuery(searchQuery.trim())}
          onClear={() => {
            setSearchQuery('');
            setActiveQuery('');
          }}
        />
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
            onRetry={() => loadPage(1, 'initial')}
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
              onRefresh={() => loadPage(1, 'refresh')}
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
          ListHeaderComponent={
            usingSampleData ? <SampleDataBanner /> : undefined
          }
          ListEmptyComponent={
            <EmptyStateView
              icon="search-outline"
              title="No Products Found"
              subtitle="Try adjusting your search or check back soon for new arrivals."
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
  headerSpacer: {
    width: 36,
  },
  searchWrap: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.warmWhite,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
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
