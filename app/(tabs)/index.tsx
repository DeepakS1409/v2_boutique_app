import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMonogram } from '@/components/BrandMonogram';
import { ErrorStateView } from '@/components/ErrorStateView';
import { ProductCard } from '@/components/ProductCard';
import { ProductSkeletonGrid } from '@/components/ProductSkeleton';
import { PromoCarousel } from '@/components/PromoCarousel';
import { SampleDataBanner } from '@/components/SampleDataBanner';
import { SearchBar } from '@/components/SearchBar';
import { SectionHeader } from '@/components/SectionHeader';
import { PROMO_BANNERS } from '@/constants/mockUiData';
import { Colors, Spacing, Typography } from '@/constants/theme';
import {
  ApiError,
  fetchCategories,
  fetchFeaturedProducts,
  fetchProducts,
} from '@/services';
import { ApiCategory, ApiProduct } from '@/types/api';
import { formatBrandHeading } from '@/utils/formatters';
import {
  getSampleCategories,
  getSampleFeaturedProducts,
  getSampleProductsPage,
  isSampleModeEnabled,
} from '@/utils/sampleFallback';

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const [searchQuery, setSearchQuery] = useState('');
  const [noticeText, setNoticeText] = useState<string | null>(null);

  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [newArrivals, setNewArrivals] = useState<ApiProduct[]>([]);
  const [trending, setTrending] = useState<ApiProduct[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [usingSampleData, setUsingSampleData] = useState(false);

  const inFlightRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const cardWidth = Math.floor((width - Spacing.lg * 2 - Spacing.md) / 2);

  const loadHomeData = useCallback(async (mode: 'initial' | 'refresh' | 'retry') => {
    if (inFlightRef.current && mode !== 'refresh') return;
    abortRef.current?.abort();

    const controller = new AbortController();
    abortRef.current = controller;
    inFlightRef.current = true;

    if (mode === 'refresh') {
      setRefreshing(true);
      setErrorMessage(null);
    } else if (mode === 'retry') {
      setLoading(true);
      setErrorMessage(null);
    }

    try {
      const [catsResult, newestResult, featuredResult] = await Promise.all([
        fetchCategories(controller.signal),
        fetchProducts({ sort: 'newest', per_page: 4 }, controller.signal),
        fetchFeaturedProducts(4, controller.signal),
      ]);

      const hasLiveProducts =
        newestResult.data.length > 0 || featuredResult.length > 0;

      if (!hasLiveProducts && isSampleModeEnabled()) {
        setCategories(catsResult.length > 0 ? catsResult : getSampleCategories());
        setNewArrivals(getSampleProductsPage({ sort: 'newest', per_page: 4 }).data);
        setTrending(getSampleFeaturedProducts(4));
        setUsingSampleData(true);
      } else {
        setCategories(catsResult);
        setNewArrivals(newestResult.data);
        setTrending(featuredResult);
        setUsingSampleData(false);
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return;
      }
      if (isSampleModeEnabled()) {
        setCategories(getSampleCategories());
        setNewArrivals(getSampleProductsPage({ sort: 'newest', per_page: 4 }).data);
        setTrending(getSampleFeaturedProducts(4));
        setUsingSampleData(true);
        setErrorMessage(null);
      } else {
        const message =
          error instanceof ApiError
            ? error.message
            : 'Unable to load products right now.';
        setErrorMessage(message);
      }
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadHomeData('initial');
    }, 0);
    return () => {
      clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [loadHomeData]);

  const handleSearchSubmit = () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    router.push({
      pathname: '/products',
      params: { q: trimmed, title: `Search: ${trimmed}` },
    });
  };

  const openProductDetails = (slug: string) => {
    router.push({
      pathname: '/product/[slug]',
      params: { slug },
    });
  };

  const renderProductGrid = (items: ApiProduct[]) => (
    <View style={styles.productGrid}>
      {items.map((item) => (
        <ProductCard
          key={item.id}
          item={item}
          cardWidth={cardWidth}
          onPress={() => openProductDetails(item.slug)}
        />
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="dark" />

      <View style={styles.topHeader}>
        <View style={styles.brandRow}>
          <BrandMonogram size="sm" />
          <View style={styles.brandTextWrap}>
            <Text style={styles.brandName} numberOfLines={1}>
              {formatBrandHeading('V2 BOUTIQUE')}
            </Text>
            <Text style={styles.brandTag} numberOfLines={1}>
              INDIAN FASHION STUDIO
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() =>
            setNoticeText('Notifications will appear here once alerts are enabled.')
          }
          style={styles.notificationBtn}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
        >
          <Ionicons name="notifications-outline" size={21} color={Colors.obsidian} />
          <View style={styles.notificationDot} />
        </Pressable>
      </View>

      <View style={styles.searchWrap}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmit={handleSearchSubmit}
          onClear={() => setSearchQuery('')}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadHomeData('refresh')}
            tintColor={Colors.champagne}
            colors={[Colors.rosewood]}
          />
        }
      >
        {noticeText ? (
          <View style={styles.feedbackBanner}>
            <Text style={styles.feedbackText} numberOfLines={2}>
              {noticeText}
            </Text>
            <Pressable onPress={() => setNoticeText(null)} hitSlop={8}>
              <Ionicons name="close" size={16} color={Colors.slate} />
            </Pressable>
          </View>
        ) : null}

        {usingSampleData ? <SampleDataBanner /> : null}

        <PromoCarousel items={PROMO_BANNERS} />

        {categories.length > 0 ? (
          <>
            <SectionHeader
              title="Shop by Category"
              onViewAll={() => router.push('/(tabs)/categories')}
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryRow}
            >
              {categories.map((category) => (
                <Pressable
                  key={category.id}
                  onPress={() =>
                    router.push({
                      pathname: '/products',
                      params: { category: category.slug, title: category.name },
                    })
                  }
                  style={styles.categoryItem}
                >
                  <View style={styles.categoryCircle}>
                    <Ionicons name="sparkles-outline" size={20} color={Colors.rosewood} />
                  </View>
                  <Text style={styles.categoryLabel} numberOfLines={1}>
                    {category.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={styles.sectionSpacer} />
          </>
        ) : null}

        {loading ? (
          <>
            <SectionHeader title="New Arrivals" />
            <ProductSkeletonGrid cardWidth={cardWidth} count={4} />
          </>
        ) : errorMessage ? (
          <ErrorStateView
            title="Could Not Load Products"
            message={errorMessage}
            onRetry={() => void loadHomeData('retry')}
          />
        ) : (
          <>
            <SectionHeader
              title="New Arrivals"
              onViewAll={() =>
                router.push({
                  pathname: '/products',
                  params: { sort: 'newest', title: 'New Arrivals' },
                })
              }
            />
            {newArrivals.length > 0 ? (
              renderProductGrid(newArrivals)
            ) : (
              <View style={styles.emptySection}>
                <Text style={styles.emptyText}>No new arrivals available right now.</Text>
              </View>
            )}

            <View style={styles.sectionSpacer} />

            <SectionHeader
              title="Trending Products"
              onViewAll={() =>
                router.push({
                  pathname: '/products',
                  params: { sort: 'recommended', title: 'Trending Products' },
                })
              }
            />
            {trending.length > 0 ? (
              renderProductGrid(trending)
            ) : (
              <View style={styles.emptySection}>
                <Text style={styles.emptyText}>No trending products available right now.</Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.ivory,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    backgroundColor: Colors.warmWhite,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
    minWidth: 0,
  },
  brandTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  brandName: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 2.2,
    color: Colors.obsidian,
  },
  brandTag: {
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 1.2,
    color: Colors.champagne,
  },
  notificationBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Colors.rosewood,
  },
  searchWrap: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.warmWhite,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.champagneLight,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  feedbackText: {
    ...Typography.body,
    flex: 1,
    color: Colors.obsidian,
  },
  categoryRow: {
    gap: Spacing.md,
    paddingRight: Spacing.sm,
  },
  categoryItem: {
    alignItems: 'center',
    width: 68,
  },
  categoryCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  categoryLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.obsidian,
    textAlign: 'center',
  },
  sectionSpacer: {
    height: Spacing.md,
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  emptySection: {
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: Spacing.lg,
    alignItems: 'center',
  },
  emptyText: {
    ...Typography.body,
    color: Colors.slate,
  },
});
