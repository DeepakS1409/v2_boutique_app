import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorStateView } from '@/components/ErrorStateView';
import { SampleDataBanner } from '@/components/SampleDataBanner';
import { SearchBar } from '@/components/SearchBar';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { ApiError, fetchCategories } from '@/services';
import { ApiCategory } from '@/types/api';
import { getSampleCategories, isSampleModeEnabled } from '@/utils/sampleFallback';

export default function CategoriesScreen() {
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [usingSampleData, setUsingSampleData] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const cardWidth = Math.floor((width - Spacing.lg * 2 - Spacing.md) / 2);

  const loadCategories = useCallback(async (mode: 'initial' | 'refresh' | 'retry') => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (mode === 'refresh') {
      setRefreshing(true);
      setErrorMessage(null);
    } else if (mode === 'retry') {
      setLoading(true);
      setErrorMessage(null);
    }

    try {
      const data = await fetchCategories(controller.signal);
      if (data.length === 0 && isSampleModeEnabled()) {
        setCategories(getSampleCategories());
        setUsingSampleData(true);
      } else {
        setCategories(data);
        setUsingSampleData(false);
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      if (isSampleModeEnabled()) {
        setCategories(getSampleCategories());
        setUsingSampleData(true);
        setErrorMessage(null);
      } else {
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : 'Unable to load categories.'
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadCategories('initial');
    }, 0);
    return () => {
      clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [loadCategories]);

  const filteredCategories = categories.filter((cat) =>
    cat.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Categories</Text>
        <Text style={styles.headerSubtitle}>Explore V2 BOUTIQUE collections</Text>
      </View>

      <View style={styles.searchWrap}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery('')}
          placeholder="Filter categories..."
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadCategories('refresh')}
            tintColor={Colors.champagne}
            colors={[Colors.rosewood]}
          />
        }
      >
        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={Colors.rosewood} />
          </View>
        ) : errorMessage ? (
          <ErrorStateView
            title="Could Not Load Categories"
            message={errorMessage}
            onRetry={() => void loadCategories('retry')}
          />
        ) : filteredCategories.length === 0 ? (
          <View style={styles.centerBox}>
            <Text style={styles.emptyTitle}>No categories found</Text>
            <Text style={styles.emptySubtitle}>
              Try clearing your filter or pull down to refresh.
            </Text>
          </View>
        ) : (
          <>
            {usingSampleData ? <SampleDataBanner /> : null}
            <View style={styles.grid}>
            {filteredCategories.map((category) => (
              <Pressable
                key={category.id}
                onPress={() =>
                  router.push({
                    pathname: '/products',
                    params: { category: category.slug, title: category.name },
                  })
                }
                style={({ pressed }) => [
                  styles.card,
                  { width: cardWidth },
                  pressed ? styles.cardPressed : null,
                ]}
              >
                <View style={styles.iconBox}>
                  <Ionicons name="sparkles-outline" size={24} color={Colors.rosewood} />
                </View>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {category.name}
                </Text>
                <Text style={styles.cardCaption} numberOfLines={1}>
                  {typeof category.products_count === 'number'
                    ? `${category.products_count} items`
                    : 'Browse collection'}
                </Text>
              </Pressable>
            ))}
          </View>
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
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    backgroundColor: Colors.warmWhite,
  },
  headerTitle: {
    ...Typography.heading,
    color: Colors.obsidian,
  },
  headerSubtitle: {
    ...Typography.body,
    color: Colors.slate,
    marginTop: 2,
  },
  searchWrap: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.warmWhite,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  card: {
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: Spacing.lg,
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  cardPressed: {
    opacity: 0.9,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  cardTitle: {
    ...Typography.subheading,
    color: Colors.obsidian,
    marginBottom: 2,
  },
  cardCaption: {
    fontSize: 11,
    color: Colors.slate,
  },
  centerBox: {
    paddingVertical: Spacing.xxl,
    alignItems: 'center',
  },
  emptyTitle: {
    ...Typography.subheading,
    color: Colors.obsidian,
    marginBottom: Spacing.xs,
  },
  emptySubtitle: {
    ...Typography.body,
    color: Colors.slate,
    textAlign: 'center',
  },
});
