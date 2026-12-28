import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AddressFormModal } from '@/components/AddressFormModal';
import { AuthGuardView } from '@/components/AuthGuardView';
import { EmptyStateView } from '@/components/EmptyStateView';
import { resolveImageUrl } from '@/constants/api';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { useCartWishlist } from '@/contexts/CartWishlistContext';
import {
  ApiError,
  createSavedAddress,
  fetchProductBySlug,
  fetchSavedAddresses,
  fetchStoreSettings,
  placeOrderApi,
} from '@/services';
import { SaveAddressPayload } from '@/services/addressService';
import {
  DeliveryAddressInput,
  PlaceOrderResponseData,
  SavedAddress,
  StoreSettings,
} from '@/types/order';
import {
  ESTIMATED_DELIVERY_DAYS,
  STANDARD_DELIVERY_CHARGE_INR,
  addCalendarDays,
  formatEstimatedDeliveryDate,
  formatPrice,
  resolveEstimatedDeliveryDate,
} from '@/utils/formatters';
import { openWhatsAppOrder } from '@/utils/whatsapp';

function createIdempotencyKey(): string {
  return `mob-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function CheckoutScreen() {
  const params = useLocalSearchParams<{
    mode?: string;
    productId?: string;
    slug?: string;
    name?: string;
    price?: string;
    currency?: string;
    image?: string;
    size?: string;
    colour?: string;
    quantity?: string;
  }>();

  const { user, token } = useAuth();
  const { cartItems, cartSubtotal, refreshAll } = useCartWishlist();

  const isBuyNow = params.mode === 'buy_now' && Boolean(params.productId);
  const buyNowQty = Math.max(1, Number(params.quantity || 1) || 1);
  const [verifiedBuyNowPrice, setVerifiedBuyNowPrice] = useState<number>(
    Number(params.price || 0) || 0
  );

  const checkoutItems = isBuyNow
    ? [
        {
          productId: String(params.productId),
          slug: params.slug || '',
          name: params.name || 'Product',
          price: verifiedBuyNowPrice,
          image: params.image || '',
          size: params.size || 'One Size',
          colour: params.colour || 'Default',
          quantity: buyNowQty,
        },
      ]
    : cartItems;

  const checkoutSubtotal = isBuyNow
    ? verifiedBuyNowPrice * buyNowQty
    : cartSubtotal;

  const [storeSettings, setStoreSettings] = useState<StoreSettings | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [addressModalVisible, setAddressModalVisible] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [address, setAddress] = useState<DeliveryAddressInput>({
    fullName: user?.name || '',
    mobileNumber: (user?.mobile_number || '').replace(/\D/g, '').slice(-10),
    houseFlat: '',
    street: '',
    area: '',
    city: '',
    state: '',
    pinCode: '',
    landmark: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<PlaceOrderResponseData | null>(
    null
  );
  const [whatsAppOpened, setWhatsAppOpened] = useState(false);
  const [whatsAppError, setWhatsAppError] = useState<string | null>(null);
  const [openingWhatsApp, setOpeningWhatsApp] = useState(false);

  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());
  const submittingRef = useRef(false);
  const openingWhatsAppRef = useRef(false);

  const applySavedAddress = useCallback(
    (addr: SavedAddress) => {
      setSelectedAddressId(addr.id);
      setAddress({
        fullName: addr.fullName || addr.full_name || user?.name || '',
        mobileNumber: (
          addr.mobileNumber ||
          addr.mobile_number ||
          user?.mobile_number ||
          ''
        )
          .replace(/\D/g, '')
          .slice(-10),
        houseFlat: addr.houseFlat || addr.house_flat || '',
        street: addr.street || '',
        area: addr.area || '',
        city: addr.city || '',
        state: addr.state || '',
        pinCode: addr.pinCode || addr.pin_code || '',
        landmark: addr.landmark || '',
      });
    },
    [user?.name, user?.mobile_number]
  );

  const loadCheckoutContext = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const settings = await fetchStoreSettings(signal);
        setStoreSettings(settings);
      } catch {
        // Non-blocking: fallback boutique name is used if settings fail.
      }

      if (isBuyNow && params.slug) {
        try {
          const liveProduct = await fetchProductBySlug(params.slug, signal);
          setVerifiedBuyNowPrice(liveProduct.selling_price);
        } catch {
          // Order placement still verifies price on backend.
        }
      }

      if (token) {
        try {
          const addresses = await fetchSavedAddresses(token, signal);
          setSavedAddresses(addresses);
          const preferred =
            addresses.find((a) => a.is_default) ?? addresses[0];
          if (preferred) {
            applySavedAddress(preferred);
          }
        } catch {
          // Non-blocking: customer can enter address manually.
        }
      }
    },
    [token, isBuyNow, params.slug, applySavedAddress]
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void loadCheckoutContext(controller.signal);
    }, 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [loadCheckoutContext]);

  useFocusEffect(
    useCallback(() => {
      if (!token || placedOrder) return;
      const controller = new AbortController();
      const timer = setTimeout(() => {
        void fetchSavedAddresses(token, controller.signal)
          .then((addresses) => {
            setSavedAddresses(addresses);
          })
          .catch(() => {});
      }, 0);
      return () => {
        clearTimeout(timer);
        controller.abort();
      };
    }, [token, placedOrder])
  );

  const handleCreateAddress = async (payload: SaveAddressPayload) => {
    if (!token) return;
    setSavingAddress(true);
    try {
      const created = await createSavedAddress(token, payload);
      const updatedList = await fetchSavedAddresses(token);
      setSavedAddresses(updatedList);
      applySavedAddress(created);
      setAddressModalVisible(false);
    } finally {
      setSavingAddress(false);
    }
  };

  const updateField = (field: keyof DeliveryAddressInput, value: string) => {
    setAddress((prev) => ({ ...prev, [field]: value }));
  };

  const validateAddress = (): string | null => {
    if (!address.fullName.trim()) return 'Please enter recipient full name.';
    const digits = address.mobileNumber.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return 'Please enter a valid 10-digit Indian mobile number.';
    }
    if (!address.houseFlat.trim()) return 'Please enter House / Flat No.';
    if (!address.street.trim()) return 'Please enter Street / Road.';
    if (!address.area.trim()) return 'Please enter Area / Locality.';
    if (!address.city.trim()) return 'Please enter City.';
    if (!address.state.trim()) return 'Please enter State.';
    if (!/^\d{6}$/.test(address.pinCode.trim())) {
      return 'Please enter a valid 6-digit PIN code.';
    }
    return null;
  };

  const handlePlaceOrder = async () => {
    if (submittingRef.current || !token) return;
    setErrorMessage(null);

    const validationError = validateAddress();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    if (checkoutItems.length === 0) {
      setErrorMessage('Your checkout list is empty.');
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);

    try {
      const result = await placeOrderApi(token, {
        address: {
          ...address,
          fullName: address.fullName.trim(),
          mobileNumber: address.mobileNumber.replace(/\D/g, '').slice(-10),
          houseFlat: address.houseFlat.trim(),
          street: address.street.trim(),
          area: address.area.trim(),
          city: address.city.trim(),
          state: address.state.trim(),
          pinCode: address.pinCode.trim(),
        },
        items: checkoutItems.map((item) => ({
          product_id: item.productId,
          slug: item.slug || undefined,
          size: item.size,
          colour: item.colour,
          quantity: item.quantity,
        })),
        paymentMethod: 'whatsapp',
        idempotencyKey: idempotencyKeyRef.current,
        isBuyNow,
      });

      setPlacedOrder(result);
      if (!isBuyNow) {
        await refreshAll();
      }

      const launch = await openWhatsAppOrder(
        result.order,
        storeSettings?.contactPhone,
        storeSettings?.boutiqueName || 'V2 BOUTIQUE'
      );
      setWhatsAppOpened(launch.opened);
      setWhatsAppError(launch.errorMessage ?? null);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to place order. Please try again.'
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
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
        <Text style={styles.headerTitle}>
          {placedOrder
            ? 'Order Confirmation'
            : isBuyNow
              ? 'Buy Now Checkout'
              : 'Cart Checkout'}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <AuthGuardView featureName="Checkout" redirect="/checkout">
        {placedOrder ? (
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <View style={styles.successCard}>
              <View style={styles.successIcon}>
                <Ionicons
                  name="checkmark-circle"
                  size={44}
                  color={Colors.champagne}
                />
              </View>
              <Text style={styles.successTitle}>Order Created</Text>
              <Text style={styles.orderNumberText}>
                Order ID: {placedOrder.orderNumber}
              </Text>
              <Text style={styles.statusMeta}>
                Order Status: {placedOrder.orderStatus} · Payment Status:{' '}
                {placedOrder.paymentStatus}
              </Text>
              <Text style={styles.totalConfirm}>
                Total Amount: {formatPrice(placedOrder.totalAmount, 'INR')}
              </Text>
              <Text style={styles.statusMeta}>
                Estimated Delivery:{' '}
                {formatEstimatedDeliveryDate(
                  resolveEstimatedDeliveryDate(
                    placedOrder.order.estimatedDeliveryDate,
                    placedOrder.order.createdAt
                  )
                )}
              </Text>

              <View style={styles.whatsAppBox}>
                <Text style={styles.whatsAppInfo}>
                  {whatsAppError
                    ? whatsAppError
                    : whatsAppOpened
                      ? 'WhatsApp was opened with your prefilled order details. Please press Send in WhatsApp to complete your message.'
                      : 'Your order is saved safely. Tap below to open WhatsApp and manually send your order details.'}
                </Text>
              </View>

              <Pressable
                disabled={openingWhatsApp}
                onPress={() => {
                  if (openingWhatsAppRef.current) return;
                  openingWhatsAppRef.current = true;
                  setOpeningWhatsApp(true);
                  setWhatsAppError(null);
                  void openWhatsAppOrder(
                    placedOrder.order,
                    storeSettings?.contactPhone,
                    storeSettings?.boutiqueName || 'V2 BOUTIQUE'
                  )
                    .then((launch) => {
                      setWhatsAppOpened(launch.opened);
                      setWhatsAppError(launch.errorMessage ?? null);
                    })
                    .finally(() => {
                      openingWhatsAppRef.current = false;
                      setOpeningWhatsApp(false);
                    });
                }}
                style={[
                  styles.whatsAppBtn,
                  openingWhatsApp ? styles.btnDisabled : null,
                ]}
                accessibilityRole="button"
              >
                {openingWhatsApp ? (
                  <ActivityIndicator size="small" color={Colors.warmWhite} />
                ) : (
                  <>
                    <Ionicons
                      name="logo-whatsapp"
                      size={18}
                      color={Colors.warmWhite}
                    />
                    <Text style={styles.whatsAppBtnText}>OPEN WHATSAPP</Text>
                  </>
                )}
              </Pressable>

              <Pressable
                onPress={() => router.replace('/orders')}
                style={styles.ordersBtn}
                accessibilityRole="button"
              >
                <Text style={styles.ordersBtnText}>VIEW MY ORDERS</Text>
              </Pressable>
            </View>
          </ScrollView>
        ) : checkoutItems.length === 0 ? (
          <EmptyStateView
            icon="bag-outline"
            title="Your Cart is Empty"
            subtitle="Add products to your cart before proceeding to checkout."
            ctaLabel="Browse Products"
            onCtaPress={() => router.replace('/(tabs)')}
          />
        ) : (
          <KeyboardAvoidingView
            style={styles.flex}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {errorMessage ? (
                <View style={styles.errorBanner}>
                  <Ionicons
                    name="alert-circle"
                    size={18}
                    color={Colors.rosewood}
                  />
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              ) : null}

              <View style={styles.modeBanner}>
                <Text style={styles.modeBannerText}>
                  {isBuyNow
                    ? 'Buy Now Checkout — Your normal shopping cart will not be modified.'
                    : 'Cart Checkout — Reviewing all items from your shopping cart.'}
                </Text>
                {isBuyNow && params.slug ? (
                  <Pressable
                    onPress={() => router.back()}
                    style={styles.backToProductBtn}
                  >
                    <Text style={styles.backToProductText}>Back to Product</Text>
                  </Pressable>
                ) : null}
              </View>

              <Text style={styles.sectionLabel}>
                ORDER ITEMS ({checkoutItems.length})
              </Text>
              <View style={styles.card}>
                {checkoutItems.map((item, idx) => {
                  const uri = resolveImageUrl(item.image);
                  return (
                    <View
                      key={`${item.productId}-${item.size}-${item.colour}`}
                      style={[
                        styles.itemRow,
                        idx < checkoutItems.length - 1 ? styles.rowBorder : null,
                      ]}
                    >
                      <View style={styles.thumb}>
                        {uri ? (
                          <Image
                            source={{ uri }}
                            style={styles.thumbImg}
                            resizeMode="cover"
                          />
                        ) : (
                          <Ionicons
                            name="shirt-outline"
                            size={18}
                            color={Colors.slate}
                          />
                        )}
                      </View>
                      <View style={styles.itemInfo}>
                        <Text style={styles.itemName} numberOfLines={1}>
                          {item.name}
                        </Text>
                        <Text style={styles.itemMeta} numberOfLines={1}>
                          Size: {item.size} · Colour: {item.colour} · Qty:{' '}
                          {item.quantity}
                        </Text>
                      </View>
                      <Text style={styles.itemPrice}>
                        {formatPrice((item.price ?? 0) * item.quantity, 'INR')}
                      </Text>
                    </View>
                  );
                })}
              </View>

              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionLabel}>DELIVERY DETAILS</Text>
                <View style={styles.addressHeaderActions}>
                  <Pressable onPress={() => setAddressModalVisible(true)}>
                    <Text style={styles.addressActionLink}>+ Add New</Text>
                  </Pressable>
                  <Pressable onPress={() => router.push('/addresses')}>
                    <Text style={styles.addressActionLink}>Manage</Text>
                  </Pressable>
                </View>
              </View>

              {savedAddresses.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.savedAddressRow}
                >
                  {savedAddresses.map((saved) => {
                    const selected = selectedAddressId === saved.id;
                    return (
                      <Pressable
                        key={saved.id}
                        onPress={() => applySavedAddress(saved)}
                        style={[
                          styles.savedAddrCard,
                          selected ? styles.savedAddrCardActive : null,
                        ]}
                      >
                        <Text style={styles.savedAddrName} numberOfLines={1}>
                          {saved.fullName || saved.full_name}
                        </Text>
                        <Text style={styles.savedAddrLine} numberOfLines={2}>
                          {[
                            saved.houseFlat || saved.house_flat,
                            saved.area,
                            saved.city,
                            saved.pinCode || saved.pin_code,
                          ]
                            .filter(Boolean)
                            .join(', ')}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              ) : null}

              <View style={styles.card}>
                <Text style={styles.fieldLabel}>Full Name</Text>
                <TextInput
                  style={styles.input}
                  value={address.fullName}
                  onChangeText={(v) => updateField('fullName', v)}
                  placeholder="Recipient full name"
                  placeholderTextColor={Colors.mutedText}
                />

                <Text style={styles.fieldLabel}>Mobile Number</Text>
                <TextInput
                  style={styles.input}
                  value={address.mobileNumber}
                  onChangeText={(v) =>
                    updateField('mobileNumber', v.replace(/\D/g, '').slice(0, 10))
                  }
                  placeholder="10-digit Indian mobile number"
                  placeholderTextColor={Colors.mutedText}
                  keyboardType="phone-pad"
                  maxLength={10}
                />

                <Text style={styles.fieldLabel}>House / Flat No.</Text>
                <TextInput
                  style={styles.input}
                  value={address.houseFlat}
                  onChangeText={(v) => updateField('houseFlat', v)}
                  placeholder="House / Flat / Building"
                  placeholderTextColor={Colors.mutedText}
                />

                <Text style={styles.fieldLabel}>Street / Road</Text>
                <TextInput
                  style={styles.input}
                  value={address.street}
                  onChangeText={(v) => updateField('street', v)}
                  placeholder="Street or landmark"
                  placeholderTextColor={Colors.mutedText}
                />

                <Text style={styles.fieldLabel}>Area / Locality</Text>
                <TextInput
                  style={styles.input}
                  value={address.area}
                  onChangeText={(v) => updateField('area', v)}
                  placeholder="Area or locality"
                  placeholderTextColor={Colors.mutedText}
                />

                <View style={styles.twoCol}>
                  <View style={styles.halfCol}>
                    <Text style={styles.fieldLabel}>City</Text>
                    <TextInput
                      style={styles.input}
                      value={address.city}
                      onChangeText={(v) => updateField('city', v)}
                      placeholder="City"
                      placeholderTextColor={Colors.mutedText}
                    />
                  </View>
                  <View style={styles.halfCol}>
                    <Text style={styles.fieldLabel}>State</Text>
                    <TextInput
                      style={styles.input}
                      value={address.state}
                      onChangeText={(v) => updateField('state', v)}
                      placeholder="State"
                      placeholderTextColor={Colors.mutedText}
                    />
                  </View>
                </View>

                <View style={styles.twoCol}>
                  <View style={styles.halfCol}>
                    <Text style={styles.fieldLabel}>PIN Code</Text>
                    <TextInput
                      style={styles.input}
                      value={address.pinCode}
                      onChangeText={(v) =>
                        updateField('pinCode', v.replace(/\D/g, '').slice(0, 6))
                      }
                      placeholder="6-digit PIN code"
                      placeholderTextColor={Colors.mutedText}
                      keyboardType="number-pad"
                      maxLength={6}
                    />
                  </View>
                  <View style={styles.halfCol}>
                    <Text style={styles.fieldLabel}>Landmark (Optional)</Text>
                    <TextInput
                      style={styles.input}
                      value={address.landmark ?? ''}
                      onChangeText={(v) => updateField('landmark', v)}
                      placeholder="Near landmark"
                      placeholderTextColor={Colors.mutedText}
                    />
                  </View>
                </View>
              </View>

              <Text style={styles.sectionLabel}>PRICE SUMMARY</Text>
              <View style={styles.card}>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Subtotal</Text>
                  <Text style={styles.summaryValue}>
                    {formatPrice(checkoutSubtotal, 'INR')}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Delivery Charge</Text>
                  <Text style={styles.summaryValue}>
                    {formatPrice(
                      checkoutSubtotal > 0 ? STANDARD_DELIVERY_CHARGE_INR : 0,
                      'INR'
                    )}
                  </Text>
                </View>
                <Text style={styles.paymentNote}>
                  Delivery charges may vary based on your location.
                </Text>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Estimated Delivery</Text>
                  <Text style={styles.summaryValue}>
                    {formatEstimatedDeliveryDate(
                      addCalendarDays(new Date(), ESTIMATED_DELIVERY_DAYS)
                    )}
                  </Text>
                </View>
                <View style={[styles.summaryRow, styles.totalRow]}>
                  <Text style={styles.totalLabel}>Final Total</Text>
                  <Text style={styles.totalValue}>
                    {formatPrice(
                      checkoutSubtotal +
                        (checkoutSubtotal > 0 ? STANDARD_DELIVERY_CHARGE_INR : 0),
                      'INR'
                    )}
                  </Text>
                </View>
                <Text style={styles.paymentNote}>
                  Payment remains Pending until verified by V2 BOUTIQUE via WhatsApp.
                </Text>
              </View>
            </ScrollView>

            <View style={styles.bottomBar}>
              <Pressable
                onPress={() => void handlePlaceOrder()}
                disabled={submitting}
                style={({ pressed }) => [
                  styles.proceedBtn,
                  submitting ? styles.btnDisabled : null,
                  pressed && !submitting ? styles.btnPressed : null,
                ]}
                accessibilityRole="button"
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={Colors.warmWhite} />
                ) : (
                  <Text style={styles.proceedBtnText}>PROCEED TO PAYMENT</Text>
                )}
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        )}
      </AuthGuardView>

      <AddressFormModal
        visible={addressModalVisible}
        title="Add Delivery Address"
        initialValue={{
          fullName: user?.name || '',
          mobileNumber: (user?.mobile_number || '').replace(/\D/g, '').slice(-10),
          houseFlat: '',
          street: '',
          area: '',
          city: '',
          state: '',
          pinCode: '',
          landmark: '',
          isDefault: savedAddresses.length === 0,
        }}
        submitting={savingAddress}
        onSubmit={handleCreateAddress}
        onClose={() => setAddressModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.ivory,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.warmWhite,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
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
  },
  headerSpacer: {
    width: 36,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.rosewoodSoft,
    borderWidth: 1,
    borderColor: Colors.rosewood,
    borderRadius: 8,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.rosewood,
  },
  modeBanner: {
    backgroundColor: Colors.champagneLight,
    borderWidth: 1,
    borderColor: Colors.champagneMuted,
    borderRadius: 8,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    gap: Spacing.xs,
  },
  modeBannerText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  backToProductBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 2,
  },
  backToProductText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.rosewood,
  },
  sectionLabel: {
    ...Typography.caption,
    color: Colors.slate,
    marginBottom: Spacing.sm,
    marginTop: Spacing.sm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  addressHeaderActions: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  addressActionLink: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.rosewood,
  },
  savedAddressRow: {
    gap: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  savedAddrCard: {
    width: 190,
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: Spacing.md,
  },
  savedAddrCardActive: {
    borderColor: Colors.obsidian,
    backgroundColor: Colors.champagneLight,
  },
  savedAddrName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.obsidian,
    marginBottom: 2,
  },
  savedAddrLine: {
    fontSize: 11,
    color: Colors.slate,
  },
  card: {
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  thumb: {
    width: 44,
    height: 52,
    borderRadius: 6,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  itemInfo: {
    flex: 1,
    minWidth: 0,
  },
  itemName: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  itemMeta: {
    fontSize: 11,
    color: Colors.slate,
    marginTop: 2,
  },
  itemPrice: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.obsidian,
    marginBottom: 4,
    marginTop: Spacing.sm,
  },
  input: {
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: Spacing.md,
    height: 40,
    fontSize: 13,
    color: Colors.obsidian,
  },
  twoCol: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  halfCol: {
    flex: 1,
    minWidth: 0,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  summaryLabel: {
    ...Typography.body,
    color: Colors.slate,
  },
  summaryValue: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  totalLabel: {
    ...Typography.subheading,
    color: Colors.obsidian,
  },
  totalValue: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  paymentNote: {
    fontSize: 11,
    color: Colors.slate,
  },
  bottomBar: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.warmWhite,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  proceedBtn: {
    height: 46,
    borderRadius: 8,
    backgroundColor: Colors.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  proceedBtnText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
    color: Colors.warmWhite,
  },
  btnDisabled: {
    opacity: 0.65,
  },
  btnPressed: {
    opacity: 0.9,
  },
  successCard: {
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: Spacing.xl,
    alignItems: 'center',
  },
  successIcon: {
    marginBottom: Spacing.md,
  },
  successTitle: {
    ...Typography.heading,
    fontSize: 20,
    color: Colors.obsidian,
    marginBottom: 4,
  },
  orderNumberText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.rosewood,
    marginBottom: Spacing.xs,
  },
  statusMeta: {
    fontSize: 12,
    color: Colors.slate,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  totalConfirm: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.obsidian,
    marginBottom: Spacing.lg,
  },
  whatsAppBox: {
    backgroundColor: Colors.champagneLight,
    borderWidth: 1,
    borderColor: Colors.champagneMuted,
    borderRadius: 8,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    width: '100%',
  },
  whatsAppInfo: {
    ...Typography.body,
    color: Colors.obsidian,
    textAlign: 'center',
  },
  whatsAppBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    width: '100%',
    height: 44,
    borderRadius: 8,
    backgroundColor: '#1E8E5A',
    marginBottom: Spacing.md,
  },
  whatsAppBtnText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: Colors.warmWhite,
  },
  ordersBtn: {
    width: '100%',
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ordersBtnText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: Colors.obsidian,
  },
});
