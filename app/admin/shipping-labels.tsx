import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Print from 'expo-print';
import { router, useFocusEffect } from 'expo-router';
import * as Sharing from 'expo-sharing';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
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
  downloadAdminShippingLabelPdf,
  fetchAdminShippingLabelDetail,
  fetchAdminShippingLabels,
  generateAdminShippingLabel,
  scanAdminShippingLabel,
} from '@/services';
import {
  AdminShippingLabelDetail,
  AdminShippingLabelRow,
} from '@/types/admin';

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export default function AdminShippingLabelsScreen() {
  const { token, isAdmin } = useAuth();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  const [rows, setRows] = useState<AdminShippingLabelRow[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [scanCodeInput, setScanCodeInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanLocked, setScanLocked] = useState(false);
  const [previewDetail, setPreviewDetail] =
    useState<AdminShippingLabelDetail | null>(null);
  const [printing, setPrinting] = useState(false);

  const loadLabels = useCallback(
    async (isRefresh = false, q?: string) => {
      if (!token || !isAdmin) return;
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const list = await fetchAdminShippingLabels(token, q);
        setRows(list);
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load shipping labels.'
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
      void loadLabels(false, searchQuery);
    }, [loadLabels, searchQuery])
  );

  const handleGenerate = async (orderId: string) => {
    if (!token) return;
    setBusyOrderId(orderId);
    try {
      const detail = await generateAdminShippingLabel(token, orderId);
      setPreviewDetail(detail);
      await loadLabels(true, searchQuery);
    } catch (err) {
      Alert.alert(
        'Error',
        err instanceof ApiError
          ? err.message
          : 'Could not generate shipping label.'
      );
    } finally {
      setBusyOrderId(null);
    }
  };

  const handlePreview = async (orderId: string) => {
    if (!token) return;
    setBusyOrderId(orderId);
    try {
      const detail = await fetchAdminShippingLabelDetail(token, orderId);
      setPreviewDetail(detail);
    } catch (err) {
      Alert.alert(
        'Error',
        err instanceof ApiError ? err.message : 'Could not load label preview.'
      );
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleLookupCode = async (rawCode: string) => {
    const clean = rawCode.trim();
    if (!token || !clean) return;
    setBusyOrderId('scan');
    try {
      const detail = await scanAdminShippingLabel(token, clean);
      setPreviewDetail(detail);
    } catch (err) {
      Alert.alert(
        'Not Found',
        err instanceof ApiError
          ? err.message
          : 'No order found for that barcode or QR code.'
      );
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleOpenCameraScanner = async () => {
    if (!cameraPermission?.granted) {
      const res = await requestCameraPermission();
      if (!res.granted) {
        Alert.alert(
          'Camera Permission Required',
          'Please allow camera access in Android settings to scan shipping label barcodes and QR codes.'
        );
        return;
      }
    }
    setScanLocked(false);
    setScannerOpen(true);
  };

  const handleBarcodeScanned = (event: { data: string }) => {
    if (scanLocked || !event.data) return;
    setScanLocked(true);
    setScannerOpen(false);
    setScanCodeInput(event.data);
    void handleLookupCode(event.data);
  };

  const handlePrintLabel = async () => {
    if (!previewDetail) return;
    setPrinting(true);
    try {
      await Print.printAsync({ html: previewDetail.html });
    } catch {
      Alert.alert(
        'Print Unavailable',
        'Could not open the print dialog on this device. Try Export / Share PDF instead.'
      );
    } finally {
      setPrinting(false);
    }
  };

  const handleDownloadPdf = async (orderId: string, orderNumber: string) => {
    if (!token) return;
    setBusyOrderId(orderId);
    setPrinting(true);
    try {
      const uri = await downloadAdminShippingLabelPdf(token, orderId, orderNumber);
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Shipping Label ${orderNumber}`,
          UTI: 'com.adobe.pdf',
        });
      } else {
        Alert.alert('PDF Downloaded', `Saved to: ${uri}`);
      }
    } catch (err) {
      Alert.alert(
        'PDF Error',
        err instanceof ApiError
          ? err.message
          : 'Unable to download shipping label PDF.'
      );
    } finally {
      setPrinting(false);
      setBusyOrderId(null);
    }
  };

  const handleSharePdf = async () => {
    if (!previewDetail) return;
    await handleDownloadPdf(
      previewDetail.label.order.id,
      previewDetail.label.order.orderNumber
    );
  };

  const labelData = previewDetail?.label;

  return (
    <View style={styles.container}>
      <View style={styles.topControls}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={16} color={Colors.slate} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={() => void loadLabels(false, searchQuery)}
            returnKeyType="search"
            placeholder="Search order ID, customer name or phone..."
            placeholderTextColor={Colors.mutedText}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={16} color={Colors.slate} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.scanRow}>
          <TextInput
            style={styles.scanInput}
            value={scanCodeInput}
            onChangeText={setScanCodeInput}
            onSubmitEditing={() => void handleLookupCode(scanCodeInput)}
            placeholder="Barcode / QR code (V2LBL-...)"
            placeholderTextColor={Colors.mutedText}
            autoCapitalize="characters"
          />
          <Pressable
            onPress={() => void handleLookupCode(scanCodeInput)}
            style={styles.lookupBtn}
          >
            <Text style={styles.lookupBtnText}>Lookup</Text>
          </Pressable>
          <Pressable
            onPress={() => void handleOpenCameraScanner()}
            style={styles.cameraScanBtn}
            accessibilityRole="button"
            accessibilityLabel="Scan Barcode or QR Code"
          >
            <Ionicons name="qr-code-outline" size={17} color={Colors.obsidian} />
            <Text style={styles.cameraScanText}>Scan</Text>
          </Pressable>
        </View>
      </View>

      {loading && rows.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.rosewood} />
        </View>
      ) : error && rows.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable
            onPress={() => void loadLabels(false, searchQuery)}
            style={styles.retryBtn}
          >
            <Text style={styles.retryText}>RETRY</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(item) => item.orderId}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadLabels(true, searchQuery)}
              tintColor={Colors.champagne}
            />
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>No matching orders found.</Text>
          }
          renderItem={({ item }) => {
            const isBusy = busyOrderId === item.orderId;
            return (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.cardTitleWrap}>
                    <Text style={styles.orderNumber}>{item.orderNumber}</Text>
                    <Text style={styles.customerMeta} numberOfLines={1}>
                      {item.customerName} •{' '}
                      {item.customerMobile || item.deliveryCity}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      item.hasLabel ? styles.badgeGenerated : styles.badgePending,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        item.hasLabel
                          ? styles.badgeTextGenerated
                          : styles.badgeTextPending,
                      ]}
                    >
                      {item.hasLabel
                        ? `GENERATED (${item.generatedCount}×)`
                        : 'NOT GENERATED'}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardMid}>
                  <Text style={styles.metaText}>
                    {item.itemCount} items • {formatInr(item.totalAmount)} •{' '}
                    {item.orderStatus.toUpperCase()}
                  </Text>
                </View>

                <View style={styles.actionRow}>
                  <Pressable
                    onPress={() => void handleGenerate(item.orderId)}
                    disabled={isBusy}
                    style={[
                      styles.primaryAction,
                      isBusy ? styles.btnDisabled : null,
                    ]}
                  >
                    <Text style={styles.primaryActionText}>
                      {item.hasLabel ? 'Regenerate' : 'Generate Label'}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void handlePreview(item.orderId)}
                    disabled={isBusy}
                    style={styles.secondaryAction}
                  >
                    <Text style={styles.secondaryActionText}>Preview</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void handleDownloadPdf(item.orderId, item.orderNumber)}
                    disabled={isBusy}
                    style={[styles.secondaryAction, isBusy ? styles.btnDisabled : null]}
                  >
                    <Text style={styles.secondaryActionText}>PDF</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => router.push(`/admin/order/${item.orderId}`)}
                    style={styles.secondaryAction}
                  >
                    <Text style={styles.secondaryActionText}>Order</Text>
                  </Pressable>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Camera Barcode / QR Scanner Modal */}
      <Modal
        visible={scannerOpen}
        animationType="slide"
        onRequestClose={() => setScannerOpen(false)}
      >
        <View style={styles.scannerModal}>
          <View style={styles.scannerHeader}>
            <Text style={styles.scannerTitle}>Scan Shipping Label Code</Text>
            <Pressable onPress={() => setScannerOpen(false)}>
              <Ionicons name="close" size={24} color={Colors.warmWhite} />
            </Pressable>
          </View>
          <CameraView
            style={styles.cameraView}
            facing="back"
            barcodeScannerSettings={{
              barcodeTypes: ['qr', 'code128', 'code39', 'ean13'],
            }}
            onBarcodeScanned={handleBarcodeScanned}
          />
          <View style={styles.scannerFooter}>
            <Text style={styles.scannerHint}>
              Point the camera at the shipping label barcode or QR code.
            </Text>
          </View>
        </View>
      </Modal>

      {/* Single-Side Compact Shipping Label Preview Modal */}
      <Modal
        visible={Boolean(previewDetail)}
        animationType="slide"
        onRequestClose={() => setPreviewDetail(null)}
      >
        <View style={styles.previewModal}>
          <View style={styles.previewHeader}>
            <Text style={styles.previewHeaderTitle}>
              Label Preview · {labelData?.order.orderNumber}
            </Text>
            <Pressable onPress={() => setPreviewDetail(null)}>
              <Ionicons name="close" size={24} color={Colors.obsidian} />
            </Pressable>
          </View>

          {labelData ? (
            <ScrollView contentContainerStyle={styles.previewBody}>
              {/* Compact Black-on-White Sticker */}
              <View style={styles.sticker}>
                <View style={styles.stickerBox}>
                  <View style={styles.stickerHeaderRow}>
                    <View style={styles.stickerBrandRow}>
                      <Image
                        source={require('../../assets/icon.png')}
                        style={styles.stickerLogo}
                      />
                      <View>
                        <Text style={styles.stickerBrand}>V2 BOUTIQUE</Text>
                        <Text style={styles.stickerSub}>
                          SHIPPING LABEL &amp; INVOICE
                        </Text>
                      </View>
                    </View>
                    <View style={styles.stickerPayBadge}>
                      <Text style={styles.stickerPayText}>
                        {labelData.order.paymentMethod} ·{' '}
                        {labelData.order.paymentStatus}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.stickerBox}>
                  <Text style={styles.boxLabel}>DELIVER TO (CUSTOMER)</Text>
                  <Text style={styles.custName}>{labelData.customer.name}</Text>
                  <Text style={styles.boxText}>
                    Phone: {labelData.customer.phone}
                  </Text>
                  <Text style={styles.boxText}>
                    {labelData.customer.address}
                  </Text>
                  <Text style={styles.boxTextBold}>
                    {labelData.customer.city}, {labelData.customer.state} -{' '}
                    {labelData.customer.pinCode}
                  </Text>
                </View>

                <View style={styles.stickerBox}>
                  <View style={styles.orderQrRow}>
                    <View style={styles.orderInfoCol}>
                      <Text style={styles.boxLabel}>ORDER INFORMATION</Text>
                      <Text style={styles.boxText}>
                        Order: {labelData.order.orderNumber}
                      </Text>
                      <Text style={styles.boxText}>
                        Invoice: {labelData.label.invoiceNumber}
                      </Text>
                      <Text style={styles.boxText}>
                        Date: {labelData.order.orderDateFormatted}
                      </Text>
                      <Text style={styles.boxTextBold}>
                        Est. Delivery: {labelData.order.estimatedDeliveryFormatted}
                      </Text>
                      <Text style={styles.codeMono}>
                        {labelData.label.labelCode}
                      </Text>
                    </View>
                    <Image
                      source={{ uri: labelData.label.qrDataUri }}
                      style={styles.qrImage}
                      resizeMode="contain"
                    />
                  </View>
                  <Image
                    source={{ uri: labelData.label.barcodeDataUri }}
                    style={styles.barcodeImage}
                    resizeMode="stretch"
                  />
                </View>

                <View style={styles.stickerBox}>
                  <Text style={styles.boxLabel}>RETURN ADDRESS</Text>
                  <Text style={styles.boxTextBold}>
                    V2 BOUTIQUE · Seller: {labelData.seller.name}
                  </Text>
                  <Text style={styles.boxText}>
                    {labelData.seller.businessAddress}
                  </Text>
                  <Text style={styles.boxText}>
                    Contact: {labelData.seller.contactNumber}
                  </Text>
                </View>

                <View style={styles.stickerBox}>
                  <Text style={styles.boxLabel}>PRODUCT DETAILS</Text>
                  {labelData.items.map((item, idx) => (
                    <View
                      key={`${item.productId}-${idx}`}
                      style={styles.stickerItemRow}
                    >
                      <View style={styles.stickerItemLeft}>
                        <Text style={styles.boxTextBold}>{item.name}</Text>
                        <Text style={styles.boxSmall}>
                          SKU: {item.sku} · {item.category} · {item.size} ·{' '}
                          {item.colour}
                        </Text>
                      </View>
                      <Text style={styles.boxTextBold}>
                        ×{item.quantity} · {formatInr(item.sellingPrice)}
                      </Text>
                    </View>
                  ))}
                </View>

                <View style={[styles.stickerBox, styles.stickerBoxLast]}>
                  <Text style={styles.boxLabel}>INVOICE SUMMARY</Text>
                  <View style={styles.invRow}>
                    <Text style={styles.boxText}>
                      Gross ({labelData.invoice.totalQuantity} items)
                    </Text>
                    <Text style={styles.boxText}>
                      {formatInr(labelData.invoice.grossAmount)}
                    </Text>
                  </View>
                  <View style={styles.invRow}>
                    <Text style={styles.boxText}>Discount</Text>
                    <Text style={styles.boxText}>
                      -{formatInr(labelData.invoice.discount)}
                    </Text>
                  </View>
                  <View style={styles.invRow}>
                    <Text style={styles.boxText}>Delivery Charge</Text>
                    <Text style={styles.boxText}>
                      {formatInr(labelData.invoice.deliveryCharge)}
                    </Text>
                  </View>
                  <View style={[styles.invRow, styles.invTotalRow]}>
                    <Text style={styles.boxTextBold}>Final Order Total</Text>
                    <Text style={styles.boxTextBold}>
                      {formatInr(labelData.invoice.finalTotal)}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.previewActions}>
                <Pressable
                  onPress={() => void handleSharePdf()}
                  disabled={printing}
                  style={styles.pdfBtn}
                >
                  <Ionicons
                    name="download-outline"
                    size={16}
                    color={Colors.obsidian}
                  />
                  <Text style={styles.pdfBtnText}>PDF / Share</Text>
                </Pressable>
                <Pressable
                  onPress={() => void handlePrintLabel()}
                  disabled={printing}
                  style={styles.printBtn}
                >
                  <Ionicons
                    name="print-outline"
                    size={16}
                    color={Colors.warmWhite}
                  />
                  <Text style={styles.printBtnText}>Print Label</Text>
                </Pressable>
              </View>
            </ScrollView>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topControls: {
    backgroundColor: Colors.warmWhite,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.xs,
  },
  searchBox: {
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
  searchInput: { flex: 1, fontSize: 13, color: Colors.obsidian },
  scanRow: { flexDirection: 'row', gap: Spacing.xs, alignItems: 'center' },
  scanInput: {
    flex: 1,
    height: 38,
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: Spacing.md,
    fontSize: 12,
    color: Colors.obsidian,
  },
  lookupBtn: {
    backgroundColor: Colors.obsidian,
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 8,
    justifyContent: 'center',
  },
  lookupBtnText: { fontSize: 12, fontWeight: '700', color: Colors.warmWhite },
  cameraScanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: Colors.champagneLight,
    borderWidth: 1,
    borderColor: Colors.champagne,
  },
  cameraScanText: { fontSize: 12, fontWeight: '700', color: Colors.obsidian },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  errorText: { ...Typography.body, color: Colors.rosewood },
  retryBtn: {
    backgroundColor: Colors.obsidian,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: 8,
  },
  retryText: { color: Colors.warmWhite, fontSize: 12, fontWeight: '700' },
  listContent: { padding: Spacing.lg, gap: Spacing.sm, paddingBottom: Spacing.xxl },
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
    gap: 6,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  cardTitleWrap: { flex: 1, minWidth: 0 },
  orderNumber: { fontSize: 14, fontWeight: '700', color: Colors.obsidian },
  customerMeta: { fontSize: 12, color: Colors.slate, marginTop: 1 },
  statusBadge: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 5 },
  badgeGenerated: { backgroundColor: '#E8F5E9' },
  badgePending: { backgroundColor: Colors.champagneLight },
  statusBadgeText: { fontSize: 10, fontWeight: '700' },
  badgeTextGenerated: { color: '#2E7D32' },
  badgeTextPending: { color: Colors.champagne },
  cardMid: { paddingVertical: 2 },
  metaText: { fontSize: 12, fontWeight: '600', color: Colors.charcoal },
  actionRow: { flexDirection: 'row', gap: Spacing.xs, marginTop: 4 },
  primaryAction: {
    flex: 1,
    backgroundColor: Colors.obsidian,
    height: 36,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionText: { fontSize: 12, fontWeight: '700', color: Colors.warmWhite },
  secondaryAction: {
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 7,
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionText: { fontSize: 12, fontWeight: '600', color: Colors.obsidian },
  btnDisabled: { opacity: 0.6 },
  scannerModal: { flex: 1, backgroundColor: Colors.obsidian },
  scannerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  scannerTitle: { fontSize: 16, fontWeight: '700', color: Colors.warmWhite },
  cameraView: { flex: 1 },
  scannerFooter: { padding: Spacing.lg, alignItems: 'center' },
  scannerHint: { fontSize: 13, color: Colors.champagneMuted, textAlign: 'center' },
  previewModal: { flex: 1, backgroundColor: Colors.ivory },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.warmWhite,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  previewHeaderTitle: { ...Typography.subheading, color: Colors.obsidian },
  previewBody: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxl },
  sticker: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
  },
  stickerBox: {
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
    padding: 10,
    gap: 3,
  },
  stickerBoxLast: { borderBottomWidth: 0 },
  stickerHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  stickerBrandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stickerLogo: { width: 32, height: 32, borderRadius: 4 },
  stickerBrand: { fontSize: 15, fontWeight: '700', color: '#000000', letterSpacing: 1.2 },
  stickerSub: { fontSize: 9, fontWeight: '700', color: '#000000' },
  stickerPayBadge: { borderWidth: 1.5, borderColor: '#000000', paddingHorizontal: 6, paddingVertical: 3 },
  stickerPayText: { fontSize: 9, fontWeight: '700', color: '#000000' },
  boxLabel: { fontSize: 9, fontWeight: '700', color: '#000000', letterSpacing: 0.6 },
  custName: { fontSize: 13, fontWeight: '700', color: '#000000' },
  boxText: { fontSize: 11, color: '#000000' },
  boxTextBold: { fontSize: 11, fontWeight: '700', color: '#000000' },
  boxSmall: { fontSize: 10, color: '#333333' },
  orderQrRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  orderInfoCol: { flex: 1, gap: 2 },
  codeMono: { fontSize: 10, fontWeight: '700', color: '#000000', marginTop: 2 },
  qrImage: { width: 76, height: 76, backgroundColor: '#FFFFFF' },
  barcodeImage: { width: '100%', height: 42, marginTop: 6, backgroundColor: '#FFFFFF' },
  stickerItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 3,
    borderTopWidth: 0.5,
    borderTopColor: '#CCCCCC',
  },
  stickerItemLeft: { flex: 1 },
  invRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 1 },
  invTotalRow: { borderTopWidth: 1.2, borderTopColor: '#000000', marginTop: 4, paddingTop: 4 },
  previewActions: { flexDirection: 'row', gap: Spacing.sm },
  pdfBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: 8,
    backgroundColor: Colors.champagneLight,
    borderWidth: 1,
    borderColor: Colors.champagne,
  },
  pdfBtnText: { fontSize: 13, fontWeight: '700', color: Colors.obsidian },
  printBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: 8,
    backgroundColor: Colors.obsidian,
  },
  printBtnText: { fontSize: 13, fontWeight: '700', color: Colors.warmWhite },
});
