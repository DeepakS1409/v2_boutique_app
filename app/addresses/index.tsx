import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AddressFormModal } from '@/components/AddressFormModal';
import { AuthGuardView } from '@/components/AuthGuardView';
import { EmptyStateView } from '@/components/EmptyStateView';
import { ErrorStateView } from '@/components/ErrorStateView';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import {
  ApiError,
  createSavedAddress,
  deleteSavedAddress,
  listSavedAddresses,
  setDefaultSavedAddress,
  updateSavedAddress,
} from '@/services';
import { SaveAddressPayload } from '@/services/addressService';
import { SavedAddress } from '@/types/order';

function toFormPayload(addr?: SavedAddress | null, fallbackName = '', fallbackMobile = ''): SaveAddressPayload {
  return {
    fullName: addr?.fullName || addr?.full_name || fallbackName,
    mobileNumber: (addr?.mobileNumber || addr?.mobile_number || fallbackMobile)
      .replace(/\D/g, '')
      .slice(-10),
    houseFlat: addr?.houseFlat || addr?.house_flat || '',
    street: addr?.street || '',
    area: addr?.area || '',
    city: addr?.city || '',
    state: addr?.state || '',
    pinCode: addr?.pinCode || addr?.pin_code || '',
    landmark: addr?.landmark || '',
    isDefault: Boolean(addr?.is_default),
  };
}

export default function AddressesScreen() {
  const { user, token, isAuthenticated } = useAuth();
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [editingAddress, setEditingAddress] = useState<SavedAddress | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  const loadAddresses = useCallback(
    async (mode: 'initial' | 'refresh' | 'retry') => {
      if (!token || !isAuthenticated) {
        setAddresses([]);
        setLoading(false);
        return;
      }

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
        const data = await listSavedAddresses(token, controller.signal);
        setAddresses(data);
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : 'Unable to load saved addresses.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, isAuthenticated]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAddresses('initial');
    }, 0);
    return () => {
      clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [loadAddresses]);

  const handleSaveAddress = async (payload: SaveAddressPayload) => {
    if (!token) return;
    setSubmitting(true);
    try {
      if (editingAddress) {
        await updateSavedAddress(token, editingAddress.id, payload);
      } else {
        await createSavedAddress(token, payload);
      }
      setModalVisible(false);
      setEditingAddress(null);
      await loadAddresses('refresh');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id: string) => {
    if (!token) return;
    Alert.alert(
      'Delete Address',
      'Are you sure you want to delete this delivery address?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              setSubmitting(true);
              try {
                await deleteSavedAddress(token, id);
                await loadAddresses('refresh');
              } finally {
                setSubmitting(false);
              }
            })();
          },
        },
      ]
    );
  };

  const handleSetDefault = async (id: string) => {
    if (!token) return;
    setSubmitting(true);
    try {
      await setDefaultSavedAddress(token, id);
      await loadAddresses('refresh');
    } finally {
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
        >
          <Ionicons name="arrow-back" size={20} color={Colors.obsidian} />
        </Pressable>
        <Text style={styles.headerTitle}>Saved Addresses</Text>
        <Pressable
          onPress={() => {
            setEditingAddress(null);
            setModalVisible(true);
          }}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Add address"
        >
          <Ionicons name="add" size={22} color={Colors.obsidian} />
        </Pressable>
      </View>

      <AuthGuardView featureName="Saved Addresses" redirect="/addresses">
        {loading && addresses.length === 0 ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.rosewood} />
          </View>
        ) : errorMessage && addresses.length === 0 ? (
          <View style={styles.padded}>
            <ErrorStateView
              title="Could Not Load Addresses"
              message={errorMessage}
              onRetry={() => void loadAddresses('retry')}
            />
          </View>
        ) : addresses.length === 0 ? (
          <EmptyStateView
            icon="location-outline"
            title="No Saved Addresses"
            subtitle="Add a delivery address for faster checkout."
            ctaLabel="Add Address"
            onCtaPress={() => {
              setEditingAddress(null);
              setModalVisible(true);
            }}
          />
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void loadAddresses('refresh')}
                tintColor={Colors.champagne}
                colors={[Colors.rosewood]}
              />
            }
          >
            {addresses.map((addr) => {
              const name = addr.fullName || addr.full_name || '';
              const phone = addr.mobileNumber || addr.mobile_number || '';
              const line = [
                addr.houseFlat || addr.house_flat,
                addr.street,
                addr.area,
                addr.city,
                addr.state,
                addr.pinCode || addr.pin_code,
              ]
                .filter(Boolean)
                .join(', ');

              return (
                <View key={addr.id} style={styles.card}>
                  <View style={styles.topRow}>
                    <Text style={styles.name}>{name}</Text>
                    {addr.is_default ? (
                      <View style={styles.defaultBadge}>
                        <Text style={styles.defaultText}>DEFAULT</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.meta}>{phone}</Text>
                  <Text style={styles.meta}>{line}</Text>
                  {addr.landmark ? (
                    <Text style={styles.landmark}>Landmark: {addr.landmark}</Text>
                  ) : null}

                  <View style={styles.actions}>
                    {!addr.is_default ? (
                      <Pressable
                        onPress={() => void handleSetDefault(addr.id)}
                        disabled={submitting}
                        style={styles.actionBtn}
                      >
                        <Text style={styles.actionText}>Set Default</Text>
                      </Pressable>
                    ) : null}
                    <Pressable
                      onPress={() => {
                        setEditingAddress(addr);
                        setModalVisible(true);
                      }}
                      disabled={submitting}
                      style={styles.actionBtn}
                    >
                      <Text style={styles.actionText}>Edit</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => handleDelete(addr.id)}
                      disabled={submitting}
                      style={styles.actionBtn}
                    >
                      <Text style={styles.deleteText}>Delete</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </ScrollView>
        )}
      </AuthGuardView>

      <AddressFormModal
        visible={modalVisible}
        title={editingAddress ? 'Edit Address' : 'Add New Address'}
        initialValue={toFormPayload(
          editingAddress,
          user?.name || '',
          user?.mobile_number || ''
        )}
        submitting={submitting}
        onSubmit={handleSaveAddress}
        onClose={() => {
          setModalVisible(false);
          setEditingAddress(null);
        }}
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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  padded: {
    padding: Spacing.lg,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  card: {
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  name: {
    ...Typography.subheading,
    fontSize: 14,
    color: Colors.obsidian,
  },
  defaultBadge: {
    backgroundColor: Colors.champagneLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  defaultText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.champagne,
  },
  meta: {
    ...Typography.body,
    color: Colors.slate,
  },
  landmark: {
    fontSize: 12,
    color: Colors.mutedText,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.lg,
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  actionBtn: {
    paddingVertical: 2,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  deleteText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.rosewood,
  },
});
