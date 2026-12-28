import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import {
  ApiError,
  fetchAdminCategories,
  fetchAdminProducts,
} from '@/services';
import { AdminCategory, AdminProduct } from '@/types/admin';

export default function AdminCategoriesScreen() {
  const { token, isAdmin } = useAuth();
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!token || !isAdmin) return;
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const [cats, prods] = await Promise.all([
          fetchAdminCategories(token),
          fetchAdminProducts(token),
        ]);
        setCategories(cats);
        setProducts(prods);
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load categories.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, isAdmin]
  );

  useFocusEffect(
    useCallback(() => {
      void loadData(false);
    }, [loadData])
  );

  const countsByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    products.forEach((p) => {
      const key = p.category.toLowerCase();
      map[key] = (map[key] ?? 0) + 1;
    });
    return map;
  }, [products]);

  return (
    <View style={styles.container}>
      <View style={styles.infoBanner}>
        <Ionicons
          name="information-circle-outline"
          size={18}
          color={Colors.champagne}
        />
        <Text style={styles.infoText}>
          Categories are loaded from the backend API. New categories are
          automatically created when adding or editing a product with a new
          category name (the backend does not expose standalone category
          create/delete routes).
        </Text>
      </View>

      {loading && categories.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.rosewood} />
        </View>
      ) : error && categories.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable
            onPress={() => void loadData(false)}
            style={styles.retryBtn}
          >
            <Text style={styles.retryText}>RETRY</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={categories}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadData(true)}
              tintColor={Colors.champagne}
            />
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>No categories found.</Text>
          }
          renderItem={({ item }) => {
            const count = countsByCategory[item.name.toLowerCase()] ?? 0;
            return (
              <View style={styles.card}>
                <View style={styles.cardMain}>
                  <Text style={styles.catName}>{item.name}</Text>
                  <Text style={styles.catSlug}>/{item.slug}</Text>
                  {item.description ? (
                    <Text style={styles.catDesc} numberOfLines={2}>
                      {item.description}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.rightCol}>
                  <View
                    style={[
                      styles.statusBadge,
                      item.status === 'active'
                        ? styles.statusActive
                        : styles.statusArchived,
                    ]}
                  >
                    <Text style={styles.statusText}>
                      {item.status.toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.countText}>
                    {count} {count === 1 ? 'product' : 'products'}
                  </Text>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.champagneLight,
    borderBottomWidth: 1,
    borderBottomColor: Colors.champagneMuted,
    padding: Spacing.md,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: Colors.obsidian,
    lineHeight: 17,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  errorText: {
    ...Typography.body,
    color: Colors.rosewood,
  },
  retryBtn: {
    backgroundColor: Colors.obsidian,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: 8,
  },
  retryText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.warmWhite,
  },
  listContent: {
    padding: Spacing.lg,
    gap: Spacing.sm,
    paddingBottom: Spacing.xxl,
  },
  emptyText: {
    ...Typography.body,
    color: Colors.slate,
    textAlign: 'center',
    marginTop: Spacing.xl,
  },
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  cardMain: {
    flex: 1,
    gap: 2,
  },
  catName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  catSlug: {
    fontSize: 11,
    color: Colors.mutedText,
  },
  catDesc: {
    fontSize: 12,
    color: Colors.slate,
    marginTop: 2,
  },
  rightCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
  },
  statusActive: {
    backgroundColor: '#E8F5E9',
  },
  statusArchived: {
    backgroundColor: Colors.surfaceSoft,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  countText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.slate,
  },
});
