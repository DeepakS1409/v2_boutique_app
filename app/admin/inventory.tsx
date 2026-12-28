import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import {
  ApiError,
  fetchAdminProducts,
  updateAdminProductStock,
  visualSearchAdminInventory,
} from '@/services';
import {
  AdminProduct,
  AdminSizeStock,
  AdminVisualSearchMatch,
} from '@/types/admin';

const INVENTORY_FILTERS = ['all', 'low', 'out'] as const;

export default function AdminInventoryScreen() {
  const { token, isAdmin } = useAuth();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [filter, setFilter] =
    useState<(typeof INVENTORY_FILTERS)[number]>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [editSizeStocks, setEditSizeStocks] = useState<AdminSizeStock[]>([]);
  const [editSingleStock, setEditSingleStock] = useState('0');

  const [searchQuery, setSearchQuery] = useState('');
  const [queryImageUri, setQueryImageUri] = useState<string | null>(null);
  const [queryImageMime, setQueryImageMime] = useState<string>('image/jpeg');
  const [queryImageBase64, setQueryImageBase64] = useState<string | null>(null);
  const [visualSearching, setVisualSearching] = useState(false);
  const [visualResults, setVisualResults] = useState<
    AdminVisualSearchMatch[] | null
  >(null);
  const [comparedCount, setComparedCount] = useState(0);

  const loadProducts = useCallback(
    async (isRefresh = false) => {
      if (!token || !isAdmin) return;
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const list = await fetchAdminProducts(token);
        setProducts(list);
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : 'Unable to load inventory.'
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
      void loadProducts(false);
    }, [loadProducts])
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (filter === 'low' && !(p.stock > 0 && p.stock <= 3)) return false;
      if (filter === 'out' && p.stock !== 0) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
      );
    });
  }, [products, filter, searchQuery]);

  const handlePickVisualQuery = async (source: 'gallery' | 'camera') => {
    try {
      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          `Please allow ${source === 'camera' ? 'camera' : 'photo library'} access to search by image.`
        );
        return;
      }

      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.6,
        base64: true,
      };

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(options)
          : await ImagePicker.launchImageLibraryAsync(options);

      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      setQueryImageUri(asset.uri);
      setQueryImageMime(asset.mimeType || 'image/jpeg');
      setQueryImageBase64(asset.base64 ?? null);
      setVisualResults(null);
    } catch {
      Alert.alert('Image Error', 'Unable to select image. Please try again.');
    }
  };

  const handleRunVisualSearch = async () => {
    if (!token || !queryImageUri || visualSearching) return;
    setVisualSearching(true);
    try {
      const res = await visualSearchAdminInventory(
        token,
        queryImageUri,
        queryImageMime,
        queryImageBase64
      );
      setVisualResults(res.matches);
      setComparedCount(res.comparedCount);
    } catch (err) {
      Alert.alert(
        'Visual Search Failed',
        err instanceof Error && err.message
          ? err.message
          : 'Could not perform visual product search.'
      );
    } finally {
      setVisualSearching(false);
    }
  };

  const handleClearVisualSearch = () => {
    setQueryImageUri(null);
    setQueryImageBase64(null);
    setVisualResults(null);
  };

  const openStockModal = (product: AdminProduct) => {
    const safeSizeStocks = Array.isArray(product.sizeStocks)
      ? product.sizeStocks
      : [];
    setEditing(product);
    setEditSizeStocks(
      safeSizeStocks.map((s) => ({ size: s.size, stock: s.stock }))
    );
    setEditSingleStock(String(product.stock));
  };

  const handleSaveStock = async () => {
    if (!token || !editing) return;
    setSaving(true);
    try {
      const updated = await updateAdminProductStock(
        token,
        editing.id,
        editSizeStocks.length > 0
          ? { sizeStocks: editSizeStocks }
          : { stock: Math.max(0, Number(editSingleStock) || 0) }
      );
      setProducts((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p))
      );
      setEditing(null);
    } catch (err) {
      Alert.alert(
        'Update Failed',
        err instanceof ApiError ? err.message : 'Could not update stock.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchControlsWrap}>
        <View style={styles.searchInputBox}>
          <Ionicons name="search-outline" size={16} color={Colors.slate} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search by product name, category or ID..."
            placeholderTextColor={Colors.mutedText}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={16} color={Colors.slate} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.visualActionRow}>
          <Pressable
            onPress={() => void handlePickVisualQuery('gallery')}
            style={styles.visualPickBtn}
          >
            <Ionicons name="images-outline" size={15} color={Colors.obsidian} />
            <Text style={styles.visualPickText}>
              {queryImageUri ? 'Replace Photo' : 'Search by Image'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => void handlePickVisualQuery('camera')}
            style={styles.visualPickBtn}
          >
            <Ionicons name="camera-outline" size={15} color={Colors.obsidian} />
            <Text style={styles.visualPickText}>Camera</Text>
          </Pressable>
        </View>

        {queryImageUri ? (
          <View style={styles.queryPreviewCard}>
            <Image
              source={{ uri: queryImageUri }}
              style={styles.queryThumb}
              resizeMode="cover"
            />
            <View style={styles.queryPreviewActions}>
              <Pressable
                onPress={() => void handleRunVisualSearch()}
                disabled={visualSearching}
                style={[
                  styles.findMatchesBtn,
                  visualSearching ? styles.btnDisabled : null,
                ]}
              >
                {visualSearching ? (
                  <ActivityIndicator size="small" color={Colors.warmWhite} />
                ) : (
                  <>
                    <Ionicons
                      name="sparkles-outline"
                      size={14}
                      color={Colors.champagne}
                    />
                    <Text style={styles.findMatchesText}>Find Matches</Text>
                  </>
                )}
              </Pressable>
              <Pressable
                onPress={handleClearVisualSearch}
                style={styles.clearImageBtn}
              >
                <Text style={styles.clearImageText}>Remove</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {visualResults !== null ? (
          <View style={styles.visualResultsPanel}>
            <View style={styles.visualResultsHeader}>
              <Text style={styles.visualResultsTitle}>
                Visual Matches ({visualResults.length} / {comparedCount} compared)
              </Text>
              <Pressable onPress={() => setVisualResults(null)}>
                <Text style={styles.closeResultsText}>Close</Text>
              </Pressable>
            </View>

            {visualResults.length === 0 ? (
              <Text style={styles.noMatchText}>
                No visually similar products found. Try a clearer photo of the
                garment.
              </Text>
            ) : (
              visualResults.map((match) => {
                const matchedProduct = products.find((p) => p.id === match.id);
                return (
                  <Pressable
                    key={match.id}
                    onPress={() => {
                      if (matchedProduct) {
                        openStockModal(matchedProduct);
                      }
                    }}
                    style={styles.visualMatchCard}
                  >
                    <Image
                      source={{ uri: match.secondImage }}
                      style={styles.matchThumb}
                      resizeMode="cover"
                    />
                    <View style={styles.matchInfo}>
                      <View style={styles.matchTopRow}>
                        <Text style={styles.matchName} numberOfLines={1}>
                          {match.name}
                        </Text>
                        <View style={styles.matchScoreBadge}>
                          <Text style={styles.matchScoreText}>
                            ~{match.similarityPercent}%
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.matchMeta} numberOfLines={1}>
                        ID: {match.id} • {match.category} • ₹
                        {Math.round(match.sellingPrice)}
                      </Text>
                      <Text style={styles.matchStockLine}>
                        {match.availabilityStatus} ({match.stock} total)
                        {match.sizeStocks.length > 0
                          ? ` • ${match.sizeStocks
                              .map((s) => `${s.size}:${s.stock}`)
                              .join(' ')}`
                          : ''}
                      </Text>
                    </View>
                  </Pressable>
                );
              })
            )}
          </View>
        ) : null}
      </View>

      <View style={styles.filterBar}>
        {INVENTORY_FILTERS.map((opt) => {
          const active = filter === opt;
          const label =
            opt === 'all'
              ? 'ALL'
              : opt === 'low'
                ? 'LOW STOCK (<=3)'
                : 'OUT OF STOCK';
          return (
            <Pressable
              key={opt}
              onPress={() => setFilter(opt)}
              style={[styles.filterChip, active ? styles.filterChipActive : null]}
            >
              <Text
                style={[
                  styles.filterText,
                  active ? styles.filterTextActive : null,
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading && products.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.rosewood} />
        </View>
      ) : error && products.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable
            onPress={() => void loadProducts(false)}
            style={styles.retryBtn}
          >
            <Text style={styles.retryText}>RETRY</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filteredProducts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadProducts(true)}
              tintColor={Colors.champagne}
            />
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>No products match this filter.</Text>
          }
          renderItem={({ item }) => {
            const safeSizeStocks = Array.isArray(item.sizeStocks)
              ? item.sizeStocks
              : [];
            return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardTitleWrap}>
                    <Text style={styles.productName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.productCat}>
                      {item.category} • Total: {item.stock}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => openStockModal(item)}
                    style={styles.editStockBtn}
                  >
                    <Text style={styles.editStockText}>Update</Text>
                  </Pressable>
                </View>

                {safeSizeStocks.length > 0 ? (
                  <View style={styles.sizeRow}>
                    {safeSizeStocks.map((s, index) => (
                      <View
                        key={`${item.id}-${s.size}-${index}`}
                        style={[
                          styles.sizePill,
                          s.stock === 0
                            ? styles.sizePillOut
                            : s.stock <= 3
                              ? styles.sizePillLow
                              : null,
                        ]}
                      >
                        <Text style={styles.sizePillText}>
                          {s.size}: {s.stock}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.noSizeNote}>
                    Single-stock item ({item.stock} available)
                  </Text>
                )}
              </View>
            );
          }}
        />
      )}

      <Modal
        visible={Boolean(editing)}
        transparent
        animationType="fade"
        onRequestClose={() => setEditing(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                {editing?.name}
              </Text>
              <Pressable onPress={() => setEditing(null)}>
                <Ionicons name="close" size={22} color={Colors.obsidian} />
              </Pressable>
            </View>

            {editSizeStocks.length > 0 ? (
              editSizeStocks.map((row, idx) => (
                <View
                  key={`${editing?.id ?? 'edit'}-${row.size}-${idx}`}
                  style={styles.stockEditRow}
                >
                  <Text style={styles.stockEditLabel}>Size {row.size}</Text>
                  <TextInput
                    style={styles.stockEditInput}
                    value={String(row.stock)}
                    keyboardType="numeric"
                    onChangeText={(txt) => {
                      const val = Math.max(
                        0,
                        Number(txt.replace(/\D/g, '')) || 0
                      );
                      setEditSizeStocks((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, stock: val } : item
                        )
                      );
                    }}
                  />
                </View>
              ))
            ) : (
              <View style={styles.stockEditRow}>
                <Text style={styles.stockEditLabel}>Total Stock</Text>
                <TextInput
                  style={styles.stockEditInput}
                  value={editSingleStock}
                  keyboardType="numeric"
                  onChangeText={setEditSingleStock}
                />
              </View>
            )}

            <Pressable
              onPress={handleSaveStock}
              disabled={saving}
              style={[styles.saveBtn, saving ? styles.btnDisabled : null]}
            >
              {saving ? (
                <ActivityIndicator size="small" color={Colors.warmWhite} />
              ) : (
                <Text style={styles.saveBtnText}>SAVE STOCK</Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filterBar: {
    flexDirection: 'row',
    backgroundColor: Colors.warmWhite,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.xs,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.obsidian,
    borderColor: Colors.obsidian,
  },
  filterText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.slate,
  },
  filterTextActive: {
    color: Colors.champagne,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
    color: Colors.warmWhite,
    fontSize: 12,
    fontWeight: '700',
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
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  cardTitleWrap: {
    flex: 1,
    minWidth: 0,
  },
  productName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  productCat: {
    fontSize: 11,
    color: Colors.slate,
    marginTop: 2,
  },
  editStockBtn: {
    backgroundColor: Colors.obsidian,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  editStockText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.warmWhite,
  },
  sizeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  sizePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sizePillLow: {
    backgroundColor: Colors.champagneLight,
    borderColor: Colors.champagne,
  },
  sizePillOut: {
    backgroundColor: Colors.rosewoodSoft,
    borderColor: Colors.rosewood,
  },
  sizePillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  noSizeNote: {
    fontSize: 12,
    color: Colors.slate,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    backgroundColor: Colors.warmWhite,
    borderRadius: 12,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  modalTitle: {
    ...Typography.subheading,
    color: Colors.obsidian,
    flex: 1,
  },
  stockEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  stockEditLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  stockEditInput: {
    width: 80,
    height: 36,
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 6,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  saveBtn: {
    backgroundColor: Colors.obsidian,
    height: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.sm,
  },
  saveBtnText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    color: Colors.warmWhite,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  searchControlsWrap: {
    backgroundColor: Colors.warmWhite,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.xs,
  },
  searchInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: Spacing.md,
    height: 38,
    gap: Spacing.xs,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.obsidian,
    paddingVertical: 0,
  },
  visualActionRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  visualPickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 36,
    borderRadius: 8,
    backgroundColor: Colors.champagneLight,
    borderWidth: 1,
    borderColor: Colors.champagne,
  },
  visualPickText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  queryPreviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.xs,
    backgroundColor: Colors.surfaceSoft,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  queryThumb: {
    width: 48,
    height: 58,
    borderRadius: 6,
    backgroundColor: Colors.warmWhite,
  },
  queryPreviewActions: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  findMatchesBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 36,
    borderRadius: 8,
    backgroundColor: Colors.obsidian,
  },
  findMatchesText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.warmWhite,
  },
  clearImageBtn: {
    paddingHorizontal: 10,
    height: 36,
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: Colors.rosewoodSoft,
  },
  clearImageText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.rosewood,
  },
  visualResultsPanel: {
    backgroundColor: Colors.surfaceSoft,
    borderRadius: 8,
    padding: Spacing.sm,
    gap: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  visualResultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  visualResultsTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  closeResultsText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.rosewood,
  },
  noMatchText: {
    fontSize: 12,
    color: Colors.slate,
  },
  visualMatchCard: {
    flexDirection: 'row',
    gap: Spacing.sm,
    backgroundColor: Colors.warmWhite,
    borderRadius: 8,
    padding: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  matchThumb: {
    width: 48,
    height: 60,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSoft,
  },
  matchInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  matchTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  matchName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  matchScoreBadge: {
    backgroundColor: Colors.obsidian,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  matchScoreText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.champagne,
  },
  matchMeta: {
    fontSize: 11,
    color: Colors.slate,
  },
  matchStockLine: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.charcoal,
  },
});
