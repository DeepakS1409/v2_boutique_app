import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import {
  ApiError,
  fetchStoreSettings,
  updateAdminStoreSettings,
} from '@/services';
import { StoreSettings } from '@/types/admin';

export default function AdminStoreSettingsScreen() {
  const { token, isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [boutiqueName, setBoutiqueName] = useState('V2 BOUTIQUE');
  const [storeDescription, setStoreDescription] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState('3');
  const [showFeaturedCollections, setShowFeaturedCollections] = useState(true);
  const [showDiscounts, setShowDiscounts] = useState(true);

  const loadSettings = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const data = await fetchStoreSettings();
      setBoutiqueName(data.boutiqueName || 'V2 BOUTIQUE');
      setStoreDescription(data.storeDescription || '');
      setContactEmail(data.contactEmail || '');
      setContactPhone(data.contactPhone || '');
      setLowStockThreshold(String(data.lowStockThreshold ?? 3));
      setShowFeaturedCollections(Boolean(data.showFeaturedCollections));
      setShowDiscounts(Boolean(data.showDiscounts));
    } catch (err) {
      Alert.alert(
        'Error',
        err instanceof ApiError
          ? err.message
          : 'Unable to load store settings.'
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useFocusEffect(
    useCallback(() => {
      void loadSettings();
    }, [loadSettings])
  );

  const handleSave = async () => {
    if (!token) return;
    if (boutiqueName.trim().length < 2) {
      Alert.alert(
        'Invalid Name',
        'Boutique name must be at least 2 characters.'
      );
      return;
    }

    const payload: StoreSettings = {
      boutiqueName: boutiqueName.trim(),
      storeDescription: storeDescription.trim(),
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim(),
      lowStockThreshold: Math.max(
        1,
        Math.min(50, Number(lowStockThreshold) || 3)
      ),
      showFeaturedCollections,
      showDiscounts,
    };

    setSaving(true);
    try {
      await updateAdminStoreSettings(token, payload);
      Alert.alert('Saved', 'Store settings updated successfully.');
    } catch (err) {
      Alert.alert(
        'Save Failed',
        err instanceof ApiError
          ? err.message
          : 'Could not save store settings.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.rosewood} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.pageTitle}>Store Settings</Text>

        <View style={styles.card}>
          <Text style={styles.label}>Boutique Name *</Text>
          <TextInput
            style={styles.input}
            value={boutiqueName}
            onChangeText={setBoutiqueName}
          />

          <Text style={styles.label}>Store Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={storeDescription}
            onChangeText={setStoreDescription}
            multiline
          />

          <Text style={styles.label}>Contact Email</Text>
          <TextInput
            style={styles.input}
            value={contactEmail}
            onChangeText={setContactEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={styles.label}>WhatsApp / Contact Phone</Text>
          <TextInput
            style={styles.input}
            value={contactPhone}
            onChangeText={setContactPhone}
            keyboardType="phone-pad"
          />

          <Text style={styles.label}>Low Stock Alert Threshold (1-50)</Text>
          <TextInput
            style={styles.input}
            value={lowStockThreshold}
            onChangeText={setLowStockThreshold}
            keyboardType="numeric"
          />

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Show Featured Collections</Text>
            <Switch
              value={showFeaturedCollections}
              onValueChange={setShowFeaturedCollections}
              trackColor={{ false: Colors.border, true: Colors.champagne }}
            />
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Show Discounts</Text>
            <Switch
              value={showDiscounts}
              onValueChange={setShowDiscounts}
              trackColor={{ false: Colors.border, true: Colors.champagne }}
            />
          </View>

          <Pressable
            onPress={handleSave}
            disabled={saving}
            style={[styles.saveBtn, saving ? styles.btnDisabled : null]}
          >
            {saving ? (
              <ActivityIndicator size="small" color={Colors.warmWhite} />
            ) : (
              <Text style={styles.saveBtnText}>SAVE SETTINGS</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  pageTitle: {
    ...Typography.heading,
    color: Colors.obsidian,
  },
  card: {
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.obsidian,
    marginTop: 4,
  },
  input: {
    backgroundColor: Colors.surfaceSoft,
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  switchLabel: {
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
});
