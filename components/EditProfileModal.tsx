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
  Text,
  TextInput,
  View,
} from 'react-native';

import { Colors, Spacing, Typography } from '@/constants/theme';
import { isSyntheticMobileEmail } from '@/services';
import { AuthUser } from '@/types/auth';

interface EditProfileModalProps {
  visible: boolean;
  user: AuthUser;
  submitting: boolean;
  onSave: (payload: {
    name: string;
    email: string;
    mobile_number: string | null;
  }) => Promise<void>;
  onClose: () => void;
}

export function EditProfileModal({
  visible,
  user,
  submitting,
  onSave,
  onClose,
}: EditProfileModalProps) {
  if (!visible) return null;

  return (
    <EditProfileModalBody
      user={user}
      submitting={submitting}
      onSave={onSave}
      onClose={onClose}
    />
  );
}

function EditProfileModalBody({
  user,
  submitting,
  onSave,
  onClose,
}: Omit<EditProfileModalProps, 'visible'>) {
  const [name, setName] = useState(user.name);
  const [mobile, setMobile] = useState(
    (user.mobile_number || '').replace(/\D/g, '').slice(-10)
  );
  const [email, setEmail] = useState(
    isSyntheticMobileEmail(user.email) ? '' : user.email
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async () => {
    setErrorMessage(null);
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setErrorMessage('Please enter your full name.');
      return;
    }

    const digits = mobile.replace(/\D/g, '');
    if (digits && !/^[6-9]\d{9}$/.test(digits)) {
      setErrorMessage('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    const trimmedEmail = email.trim();
    const effectiveEmail =
      trimmedEmail || (isSyntheticMobileEmail(user.email) ? user.email : '');
    if (!effectiveEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(effectiveEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    try {
      await onSave({
        name: trimmedName,
        email: effectiveEmail,
        mobile_number: digits || null,
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to update profile.'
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
            <Text style={styles.headerTitle}>Edit Profile</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={Colors.obsidian} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
          >
            {errorMessage ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Full name"
              placeholderTextColor={Colors.mutedText}
            />

            <Text style={styles.label}>Mobile Number</Text>
            <TextInput
              style={styles.input}
              value={mobile}
              onChangeText={(v) => setMobile(v.replace(/\D/g, '').slice(0, 10))}
              placeholder="10-digit Indian mobile number"
              placeholderTextColor={Colors.mutedText}
              keyboardType="phone-pad"
              maxLength={10}
            />

            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={Colors.mutedText}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              onPress={() => void handleSubmit()}
              disabled={submitting}
              style={[styles.saveBtn, submitting ? styles.btnDisabled : null]}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={Colors.warmWhite} />
              ) : (
                <Text style={styles.saveText}>SAVE CHANGES</Text>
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
    height: 42,
    fontSize: 13,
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
