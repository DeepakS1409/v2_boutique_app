import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import {
  ApiError,
  createAdminProduct,
  deleteAdminProduct,
  fetchAdminCategories,
  fetchAdminProducts,
  updateAdminProduct,
} from '@/services';
import {
  AdminCategory,
  AdminProduct,
  AdminProductPayload,
  AdminSizeStock,
} from '@/types/admin';

const FILTER_OPTIONS = ['all', 'active', 'draft', 'out_of_stock'] as const;
const COMMON_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'];

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export default function AdminProductsScreen() {
  const { token, isAdmin } = useAuth();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] =
    useState<(typeof FILTER_OPTIONS)[number]>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Add / Edit modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [primaryColour, setPrimaryColour] = useState('');
  const [primaryColourHex, setPrimaryColourHex] = useState('#D8CBB8');
  const [status, setStatus] = useState<'active' | 'draft'>('active');
  const [image1, setImage1] = useState('');
  const [image2, setImage2] = useState('');
  const [pickingSlot, setPickingSlot] = useState<1 | 2 | null>(null);
  const [sizeStocks, setSizeStocks] = useState<AdminSizeStock[]>([
    { size: 'S', stock: 5 },
    { size: 'M', stock: 5 },
    { size: 'L', stock: 5 },
  ]);
  const [fallbackStock, setFallbackStock] = useState('0');
  const [newSizeLabel, setNewSizeLabel] = useState('');
  const [preservedSizeMap, setPreservedSizeMap] = useState<
    Record<string, number>
  >({});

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
        const [prods, cats] = await Promise.all([
          fetchAdminProducts(token),
          fetchAdminCategories(token),
        ]);
        setProducts(prods);
        setCategories(cats);
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : 'Unable to load products.'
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

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (filter === 'active' && p.status !== 'active') return false;
      if (filter === 'draft' && p.status !== 'draft') return false;
      if (filter === 'out_of_stock' && p.stock > 0) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, filter]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setName('');
    setCategory(categories[0]?.name ?? '');
    setDescription('');
    setSellingPrice('');
    setOriginalPrice('');
    setPrimaryColour('Sand');
    setPrimaryColourHex('#D8CBB8');
    setStatus('active');
    setImage1('');
    setImage2('');
    setSizeStocks([]);
    setPreservedSizeMap({});
    setFallbackStock('0');
    setModalVisible(true);
  };

  const openEditModal = (product: AdminProduct) => {
    setEditingProduct(product);
    setName(product.name);
    setCategory(product.category);
    setDescription(product.description);
    setSellingPrice(String(product.sellingPrice));
    setOriginalPrice(
      product.originalPrice ? String(product.originalPrice) : ''
    );
    setPrimaryColour(product.primaryColour);
    setPrimaryColourHex(product.primaryColourHex || '#D8CBB8');
    setStatus(product.status);
    setImage1(product.images[0] ?? '');
    setImage2(product.images[1] ?? '');

    const initialSizes =
      product.sizeStocks.length > 0
        ? product.sizeStocks.map((s) => ({ size: s.size, stock: s.stock }))
        : [];
    const nextPreserved: Record<string, number> = {};
    for (const entry of initialSizes) {
      if (entry.stock > 0) {
        nextPreserved[entry.size.toLowerCase()] = entry.stock;
      }
    }
    for (const entry of product.preservedSizes ?? []) {
      if (entry.size && entry.stock > 0) {
        nextPreserved[entry.size.toLowerCase()] = entry.stock;
      }
    }

    setSizeStocks(initialSizes);
    setPreservedSizeMap(nextPreserved);
    setFallbackStock(String(product.stock));
    setModalVisible(true);
  };

  const handleAddSizeRow = (sizeName: string) => {
    const clean = sizeName.trim();
    if (!clean) return;
    if (sizeStocks.some((s) => s.size.toLowerCase() === clean.toLowerCase())) {
      return;
    }
    const restoredStock = preservedSizeMap[clean.toLowerCase()];
    const defaultStock = restoredStock !== undefined ? restoredStock : 1;
    setSizeStocks((prev) => [...prev, { size: clean, stock: defaultStock }]);
    setNewSizeLabel('');
  };

  const handlePickPhoto = async (slot: 1 | 2) => {
    setPickingSlot(slot);
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          'Please allow photo library access in Android settings to choose product photos.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 5],
        quality: 0.65,
        base64: true,
      });

      if (result.canceled || !result.assets?.[0]) {
        return;
      }

      const asset = result.assets[0];
      if (!asset.base64) {
        Alert.alert(
          'Image Error',
          'Could not read image data from the selected photo. Please try another image.'
        );
        return;
      }

      const mimeType =
        asset.mimeType && asset.mimeType.startsWith('image/')
          ? asset.mimeType
          : 'image/jpeg';
      const dataUrl = `data:${mimeType};base64,${asset.base64}`;

      if (slot === 1) {
        setImage1(dataUrl);
      } else {
        setImage2(dataUrl);
      }
    } catch {
      Alert.alert(
        'Gallery Error',
        'Unable to open the photo gallery. Please try again.'
      );
    } finally {
      setPickingSlot(null);
    }
  };

  const handleSave = async () => {
    if (!token) return;
    const trimmedName = name.trim();
    const trimmedCat = category.trim();
    const trimmedColour = primaryColour.trim();
    const priceNum = Number(sellingPrice);
    const origNum = originalPrice.trim() ? Number(originalPrice) : null;
    const img1 = image1.trim();
    const img2 = image2.trim() || img1;

    if (!trimmedName || !trimmedCat || !trimmedColour) {
      Alert.alert(
        'Missing Fields',
        'Product name, category, and primary colour are required.'
      );
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum < 1) {
      Alert.alert('Invalid Price', 'Selling price must be at least ₹1.');
      return;
    }
    if (!img1) {
      Alert.alert(
        'Images Required',
        'Please choose a product photo or enter a valid image URL.'
      );
      return;
    }
    if (
      img1.startsWith('file://') ||
      img1.startsWith('content://') ||
      img2.startsWith('file://') ||
      img2.startsWith('content://')
    ) {
      Alert.alert(
        'Invalid Image',
        'Temporary device file paths cannot be saved. Please re-select the photo from Gallery or enter an HTTPS image URL.'
      );
      return;
    }

    const payload: AdminProductPayload = {
      name: trimmedName,
      category: trimmedCat,
      description: description.trim() || undefined,
      sellingPrice: priceNum,
      originalPrice: origNum && Number.isFinite(origNum) ? origNum : null,
      primaryColour: trimmedColour,
      primaryColourHex: primaryColourHex.trim() || '#D8CBB8',
      status,
      images: [img1, img2],
      ...(sizeStocks.length > 0
        ? { sizeStocks }
        : { stock: Math.max(0, Number(fallbackStock) || 0), sizeStocks: [] }),
    };

    setSaving(true);
    try {
      if (editingProduct) {
        await updateAdminProduct(token, editingProduct.id, payload);
      } else {
        await createAdminProduct(token, payload);
      }
      setModalVisible(false);
      await loadData(true);
    } catch (err) {
      Alert.alert(
        'Save Failed',
        err instanceof ApiError ? err.message : 'Unable to save product.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (product: AdminProduct) => {
    if (!token) return;
    Alert.alert(
      'Delete Product',
      `Are you sure you want to delete "${product.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                await deleteAdminProduct(token, product.id);
                setProducts((prev) => prev.filter((p) => p.id !== product.id));
              } catch (err) {
                Alert.alert(
                  'Delete Failed',
                  err instanceof ApiError
                    ? err.message
                    : 'Unable to delete product.'
                );
              }
            })();
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.topControls}>
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={16} color={Colors.slate} />
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search products..."
              placeholderTextColor={Colors.mutedText}
            />
          </View>
          <Pressable onPress={openCreateModal} style={styles.addBtn}>
            <Ionicons name="add" size={18} color={Colors.warmWhite} />
            <Text style={styles.addBtnText}>Add</Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt;
            return (
              <Pressable
                key={opt}
                onPress={() => setFilter(opt)}
                style={[styles.filterChip, active ? styles.filterChipActive : null]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active ? styles.filterChipTextActive : null,
                  ]}
                >
                  {opt.replace(/_/g, ' ').toUpperCase()}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading && products.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.rosewood} />
        </View>
      ) : error && products.length === 0 ? (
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
          data={filteredProducts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadData(true)}
              tintColor={Colors.champagne}
            />
          }
          renderItem={({ item }) => (
            <View style={styles.productCard}>
              <Image
                source={item.images[0] ? { uri: item.images[0] } : undefined}
                style={styles.thumb}
                resizeMode="cover"
              />
              <View style={styles.productInfo}>
                <Text style={styles.productName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.productMeta}>
                  {item.category} • {item.primaryColour}
                </Text>
                <View style={styles.priceStockRow}>
                  <Text style={styles.productPrice}>
                    {formatInr(item.sellingPrice)}
                  </Text>
                  <Text
                    style={[
                      styles.stockText,
                      item.stock === 0 ? styles.stockOut : null,
                    ]}
                  >
                    Stock: {item.stock} • {item.status.toUpperCase()}
                  </Text>
                </View>
              </View>
              <View style={styles.cardActions}>
                <Pressable
                  onPress={() => openEditModal(item)}
                  style={styles.iconBtn}
                >
                  <Ionicons
                    name="create-outline"
                    size={18}
                    color={Colors.obsidian}
                  />
                </Pressable>
                <Pressable
                  onPress={() => handleDelete(item)}
                  style={styles.iconBtn}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={Colors.rosewood}
                  />
                </Pressable>
              </View>
            </View>
          )}
        />
      )}

      <Modal
        visible={modalVisible}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalWrap}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </Text>
            <Pressable onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={24} color={Colors.obsidian} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.modalBody}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.fieldLabel}>Product Name *</Text>
            <TextInput
              style={styles.fieldInput}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Ivory Chikankari Kurti"
            />

            <Text style={styles.fieldLabel}>Category *</Text>
            <TextInput
              style={styles.fieldInput}
              value={category}
              onChangeText={setCategory}
              placeholder="Select below or type category"
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipPickRow}
            >
              {categories.map((cat) => (
                <Pressable
                  key={cat.id}
                  onPress={() => setCategory(cat.name)}
                  style={[
                    styles.pickChip,
                    category.toLowerCase() === cat.name.toLowerCase()
                      ? styles.pickChipActive
                      : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.pickChipText,
                      category.toLowerCase() === cat.name.toLowerCase()
                        ? styles.pickChipTextActive
                        : null,
                    ]}
                  >
                    {cat.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.twoCol}>
              <View style={styles.half}>
                <Text style={styles.fieldLabel}>Selling Price (₹) *</Text>
                <TextInput
                  style={styles.fieldInput}
                  value={sellingPrice}
                  onChangeText={setSellingPrice}
                  keyboardType="numeric"
                  placeholder="1499"
                />
              </View>
              <View style={styles.half}>
                <Text style={styles.fieldLabel}>Original Price (₹)</Text>
                <TextInput
                  style={styles.fieldInput}
                  value={originalPrice}
                  onChangeText={setOriginalPrice}
                  keyboardType="numeric"
                  placeholder="1999"
                />
              </View>
            </View>

            <View style={styles.twoCol}>
              <View style={styles.half}>
                <Text style={styles.fieldLabel}>Primary Colour *</Text>
                <TextInput
                  style={styles.fieldInput}
                  value={primaryColour}
                  onChangeText={setPrimaryColour}
                  placeholder="Ivory"
                />
              </View>
              <View style={styles.half}>
                <Text style={styles.fieldLabel}>Colour Hex</Text>
                <TextInput
                  style={styles.fieldInput}
                  value={primaryColourHex}
                  onChangeText={setPrimaryColourHex}
                  placeholder="#FAF8F5"
                />
              </View>
            </View>

            <Text style={styles.fieldLabel}>Status</Text>
            <View style={styles.statusToggleRow}>
              {(['active', 'draft'] as const).map((s) => (
                <Pressable
                  key={s}
                  onPress={() => setStatus(s)}
                  style={[
                    styles.statusOption,
                    status === s ? styles.statusOptionActive : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusOptionText,
                      status === s ? styles.statusOptionTextActive : null,
                    ]}
                  >
                    {s.toUpperCase()}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.fieldLabel}>Description</Text>
            <TextInput
              style={[styles.fieldInput, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              multiline
              placeholder="Product fabric, fit, and care details..."
            />

            {([1, 2] as const).map((slot) => {
              const currentValue = slot === 1 ? image1 : image2;
              const setCurrentValue = slot === 1 ? setImage1 : setImage2;
              const isDataUrl = currentValue.startsWith('data:image/');
              const isPicking = pickingSlot === slot;

              return (
                <View key={slot} style={styles.imageSlotCard}>
                  <View style={styles.imageSlotHeader}>
                    <Text style={styles.fieldLabel}>
                      {slot === 1 ? 'Primary Photo *' : 'Secondary Photo'}
                    </Text>
                    {currentValue ? (
                      <Pressable
                        onPress={() => setCurrentValue('')}
                        hitSlop={8}
                      >
                        <Text style={styles.removePhotoText}>Remove</Text>
                      </Pressable>
                    ) : null}
                  </View>

                  {currentValue ? (
                    <View style={styles.previewRow}>
                      <Image
                        source={{ uri: currentValue }}
                        style={styles.previewThumb}
                        resizeMode="cover"
                      />
                      <View style={styles.previewMeta}>
                        <Text style={styles.previewBadge}>
                          {isDataUrl
                            ? 'Selected from Phone Gallery'
                            : 'Image URL Attached'}
                        </Text>
                        <Pressable
                          onPress={() => void handlePickPhoto(slot)}
                          disabled={isPicking || saving}
                          style={styles.replaceBtn}
                        >
                          <Ionicons
                            name="images-outline"
                            size={14}
                            color={Colors.obsidian}
                          />
                          <Text style={styles.replaceBtnText}>
                            {isPicking ? 'Opening...' : 'Replace Photo'}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  ) : null}

                  <Pressable
                    onPress={() => void handlePickPhoto(slot)}
                    disabled={isPicking || saving}
                    style={[
                      styles.galleryBtn,
                      isPicking || saving ? styles.btnDisabled : null,
                    ]}
                  >
                    {isPicking ? (
                      <ActivityIndicator size="small" color={Colors.obsidian} />
                    ) : (
                      <Ionicons
                        name="image-outline"
                        size={17}
                        color={Colors.obsidian}
                      />
                    )}
                    <Text style={styles.galleryBtnText}>
                      {isPicking
                        ? 'Opening Gallery...'
                        : currentValue
                          ? 'Choose Different Photo from Gallery'
                          : 'Choose Photo from Gallery'}
                    </Text>
                  </Pressable>

                  <TextInput
                    style={styles.fieldInput}
                    value={isDataUrl ? '' : currentValue}
                    onChangeText={setCurrentValue}
                    autoCapitalize="none"
                    editable={!saving}
                    placeholder={
                      isDataUrl
                        ? 'Gallery photo selected (or paste https:// URL to override)'
                        : slot === 1
                          ? 'Or paste https:// image URL'
                          : 'Or paste https:// image URL (defaults to primary)'
                    }
                  />
                </View>
              );
            })}

            <Text style={styles.fieldLabel}>
              Sizes &amp; Stock (Total Stock:{' '}
              {sizeStocks.length > 0
                ? sizeStocks.reduce((sum, s) => sum + Math.max(0, s.stock), 0)
                : Math.max(0, Number(fallbackStock) || 0)}
              )
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipPickRow}
            >
              {COMMON_SIZES.map((sz) => (
                <Pressable
                  key={sz}
                  onPress={() => handleAddSizeRow(sz)}
                  style={styles.pickChip}
                >
                  <Text style={styles.pickChipText}>+ {sz}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.customSizeRow}>
              <TextInput
                style={[styles.fieldInput, styles.flexInput]}
                value={newSizeLabel}
                onChangeText={setNewSizeLabel}
                placeholder="Custom size..."
              />
              <Pressable
                onPress={() => handleAddSizeRow(newSizeLabel)}
                style={styles.smallAddBtn}
              >
                <Text style={styles.smallAddText}>Add Size</Text>
              </Pressable>
            </View>

            {sizeStocks.length > 0 ? (
              sizeStocks.map((entry, idx) => (
                <View
                  key={`${editingProduct?.id ?? 'new'}-${entry.size}-${idx}`}
                  style={styles.sizeStockRow}
                >
                  <Text style={styles.sizeStockLabel}>{entry.size}</Text>
                  <TextInput
                    style={styles.sizeStockInput}
                    value={String(entry.stock)}
                    keyboardType="numeric"
                    onChangeText={(txt) => {
                      const val = Math.max(0, Number(txt.replace(/\D/g, '')) || 0);
                      setSizeStocks((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, stock: val } : row
                        )
                      );
                    }}
                  />
                  <Pressable
                    onPress={() => {
                      if (entry.stock > 0) {
                        setPreservedSizeMap((prev) => ({
                          ...prev,
                          [entry.size.toLowerCase()]: entry.stock,
                        }));
                      }
                      setSizeStocks((prev) => prev.filter((_, i) => i !== idx));
                    }}
                  >
                    <Ionicons
                      name="close-circle-outline"
                      size={20}
                      color={Colors.rosewood}
                    />
                  </Pressable>
                </View>
              ))
            ) : (
              <>
                <Text style={styles.fieldLabel}>Total Stock (No Size Variants)</Text>
                <TextInput
                  style={styles.fieldInput}
                  value={fallbackStock}
                  onChangeText={setFallbackStock}
                  keyboardType="numeric"
                />
              </>
            )}

            <Pressable
              onPress={handleSave}
              disabled={saving}
              style={[styles.saveBtn, saving ? styles.btnDisabled : null]}
            >
              {saving ? (
                <ActivityIndicator size="small" color={Colors.warmWhite} />
              ) : (
                <Text style={styles.saveBtnText}>
                  {editingProduct ? 'SAVE CHANGES' : 'CREATE PRODUCT'}
                </Text>
              )}
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topControls: {
    backgroundColor: Colors.warmWhite,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  searchRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: Spacing.md,
    height: 40,
    gap: Spacing.xs,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.obsidian,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.obsidian,
    paddingHorizontal: 14,
    borderRadius: 8,
    justifyContent: 'center',
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.warmWhite,
  },
  filterRow: {
    gap: Spacing.xs,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.obsidian,
    borderColor: Colors.obsidian,
  },
  filterChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.slate,
  },
  filterChipTextActive: {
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
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: Spacing.sm,
    gap: Spacing.md,
  },
  thumb: {
    width: 60,
    height: 74,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSoft,
  },
  productInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  productName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  productMeta: {
    fontSize: 11,
    color: Colors.slate,
  },
  priceStockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: 2,
  },
  productPrice: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  stockText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.slate,
  },
  stockOut: {
    color: Colors.rosewood,
  },
  cardActions: {
    gap: 8,
  },
  iconBtn: {
    padding: 6,
  },
  modalWrap: {
    flex: 1,
    backgroundColor: Colors.ivory,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.warmWhite,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: {
    ...Typography.heading,
    color: Colors.obsidian,
  },
  modalBody: {
    padding: Spacing.lg,
    gap: Spacing.sm,
    paddingBottom: Spacing.xxl,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.obsidian,
    marginTop: 4,
  },
  fieldInput: {
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: Spacing.md,
    height: 42,
    fontSize: 13,
    color: Colors.obsidian,
  },
  textArea: {
    height: 82,
    paddingTop: Spacing.sm,
    textAlignVertical: 'top',
  },
  chipPickRow: {
    gap: 6,
    paddingVertical: 4,
  },
  pickChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pickChipActive: {
    backgroundColor: Colors.obsidian,
    borderColor: Colors.obsidian,
  },
  pickChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  pickChipTextActive: {
    color: Colors.champagne,
  },
  twoCol: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  half: {
    flex: 1,
  },
  statusToggleRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  statusOption: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.warmWhite,
    alignItems: 'center',
  },
  statusOptionActive: {
    backgroundColor: Colors.obsidian,
    borderColor: Colors.obsidian,
  },
  statusOptionText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.slate,
  },
  statusOptionTextActive: {
    color: Colors.champagne,
  },
  customSizeRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'center',
  },
  flexInput: {
    flex: 1,
  },
  smallAddBtn: {
    backgroundColor: Colors.obsidian,
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 8,
    justifyContent: 'center',
  },
  smallAddText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.warmWhite,
  },
  sizeStockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
  },
  sizeStockLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  sizeStockInput: {
    width: 72,
    height: 34,
    backgroundColor: Colors.surfaceSoft,
    borderRadius: 6,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  saveBtn: {
    backgroundColor: Colors.obsidian,
    height: 46,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.md,
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
    color: Colors.warmWhite,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  imageSlotCard: {
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: Spacing.sm,
    gap: Spacing.xs,
    marginTop: 4,
  },
  imageSlotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  removePhotoText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.rosewood,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: 4,
  },
  previewThumb: {
    width: 64,
    height: 80,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSoft,
  },
  previewMeta: {
    flex: 1,
    gap: 6,
  },
  previewBadge: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  replaceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  replaceBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  galleryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: 8,
    backgroundColor: Colors.champagneLight,
    borderWidth: 1,
    borderColor: Colors.champagne,
  },
  galleryBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.obsidian,
  },
});
