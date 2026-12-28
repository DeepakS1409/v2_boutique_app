import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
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
import { SaveAddressPayload } from '@/services/addressService';

interface AddressFormModalProps {
  visible: boolean;
  title: string;
  initialValue: SaveAddressPayload;
  submitting?: boolean;
  onSubmit: (payload: SaveAddressPayload) => Promise<void>;
  onClose: () => void;
}

export function AddressFormModal({
  visible,
  title,
  initialValue,
  submitting = false,
  onSubmit,
  onClose,
}: AddressFormModalProps) {
  if (!visible) return null;

  return (
    <AddressFormModalBody
      title={title}
      initialValue={initialValue}
      submitting={submitting}
      onSubmit={onSubmit}
      onClose={onClose}
    />
  );
}

function AddressFormModalBody({
  title,
  initialValue,
  submitting,
  onSubmit,
  onClose,
}: Omit<AddressFormModalProps, 'visible'>) {
  const [form, setForm] = useState<SaveAddressPayload>(initialValue);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const updateField = (key: keyof SaveAddressPayload, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setErrorMessage(null);

    if (!form.fullName.trim()) {
      setErrorMessage('Please enter full name.');
      return;
    }
    const digits = form.mobileNumber.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setErrorMessage('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!form.houseFlat.trim()) {
      setErrorMessage('Please enter House / Flat No.');
      return;
    }
    if (!form.street.trim()) {
      setErrorMessage('Please enter Street / Road.');
      return;
    }
    if (!form.area.trim()) {
      setErrorMessage('Please enter Area / Locality.');
      return;
    }
    if (!form.city.trim()) {
      setErrorMessage('Please enter City.');
      return;
    }
    if (!form.state.trim()) {
      setErrorMessage('Please enter State.');
      return;
    }
    if (!/^\d{6}$/.test(form.pinCode.trim())) {
      setErrorMessage('Please enter a valid 6-digit Indian PIN code.');
      return;
    }

    try {
      await onSubmit({
        ...form,
        mobileNumber: digits,
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to save address.'
      );
    }
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={Colors.obsidian} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {errorMessage ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              value={form.fullName}
              onChangeText={(v) => updateField('fullName', v)}
              placeholder="Recipient full name"
              placeholderTextColor={Colors.mutedText}
            />

            <Text style={styles.label}>Mobile Number</Text>
            <TextInput
              style={styles.input}
              value={form.mobileNumber}
              onChangeText={(v) =>
                updateField('mobileNumber', v.replace(/\D/g, '').slice(0, 10))
              }
              placeholder="10-digit Indian mobile number"
              placeholderTextColor={Colors.mutedText}
              keyboardType="phone-pad"
              maxLength={10}
            />

            <Text style={styles.label}>House / Flat No.</Text>
            <TextInput
              style={styles.input}
              value={form.houseFlat}
              onChangeText={(v) => updateField('houseFlat', v)}
              placeholder="House / Flat / Building"
              placeholderTextColor={Colors.mutedText}
            />

            <Text style={styles.label}>Street / Road</Text>
            <TextInput
              style={styles.input}
              value={form.street}
              onChangeText={(v) => updateField('street', v)}
              placeholder="Street or road name"
              placeholderTextColor={Colors.mutedText}
            />

            <Text style={styles.label}>Area / Locality</Text>
            <TextInput
              style={styles.input}
              value={form.area}
              onChangeText={(v) => updateField('area', v)}
              placeholder="Area or locality"
              placeholderTextColor={Colors.mutedText}
            />

            <View style={styles.twoCol}>
              <View style={styles.half}>
                <Text style={styles.label}>City</Text>
                <TextInput
                  style={styles.input}
                  value={form.city}
                  onChangeText={(v) => updateField('city', v)}
                  placeholder="City"
                  placeholderTextColor={Colors.mutedText}
                />
              </View>
              <View style={styles.half}>
                <Text style={styles.label}>State</Text>
                <TextInput
                  style={styles.input}
                  value={form.state}
                  onChangeText={(v) => updateField('state', v)}
                  placeholder="State"
                  placeholderTextColor={Colors.mutedText}
                />
              </View>
            </View>

            <View style={styles.twoCol}>
              <View style={styles.half}>
                <Text style={styles.label}>PIN Code</Text>
                <TextInput
                  style={styles.input}
                  value={form.pinCode}
                  onChangeText={(v) =>
                    updateField('pinCode', v.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="6-digit PIN"
                  placeholderTextColor={Colors.mutedText}
                  keyboardType="number-pad"
                  maxLength={6}
                />
              </View>
              <View style={styles.half}>
                <Text style={styles.label}>Landmark (Optional)</Text>
                <TextInput
                  style={styles.input}
                  value={form.landmark ?? ''}
                  onChangeText={(v) => updateField('landmark', v)}
                  placeholder="Near landmark"
                  placeholderTextColor={Colors.mutedText}
                />
              </View>
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Set as default address</Text>
              <Switch
                value={Boolean(form.isDefault)}
                onValueChange={(v) => updateField('isDefault', v)}
                trackColor={{ false: Colors.border, true: Colors.champagne }}
                thumbColor={Colors.warmWhite}
              />
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              onPress={() => void handleSave()}
              disabled={submitting}
              style={[styles.saveBtn, submitting ? styles.btnDisabled : null]}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={Colors.warmWhite} />
              ) : (
                <Text style={styles.saveText}>SAVE ADDRESS</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(24, 22, 21, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.warmWhite,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    ...Typography.subheading,
    color: Colors.obsidian,
  },
  body: {
    padding: Spacing.lg,
  },
  errorBanner: {
    backgroundColor: Colors.rosewoodSoft,
    borderWidth: 1,
    borderColor: Colors.rosewood,
    borderRadius: 8,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.rosewood,
  },
  label: {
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
  half: {
    flex: 1,
    minWidth: 0,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  switchLabel: {
    ...Typography.body,
    fontWeight: '600',
    color: Colors.obsidian,
  },
  footer: {
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  saveBtn: {
    height: 46,
    borderRadius: 8,
    backgroundColor: Colors.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
    color: Colors.warmWhite,
  },
  btnDisabled: {
    opacity: 0.65,
  },
});
