import { Ionicons } from '@expo/vector-icons';
import { Href, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
  ActivityIndicator,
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

import { BrandMonogram } from '@/components/BrandMonogram';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError } from '@/services';

export default function LoginScreen() {
  const { login, loginAdmin, isMutating } = useAuth();
  const params = useLocalSearchParams<{
    redirect?: string;
    registered?: string;
    mobile?: string;
  }>();

  const [loginMode, setLoginMode] = useState<'customer' | 'admin'>('customer');
  const [mobileNumber, setMobileNumber] = useState(params.mobile ?? '');
  const [adminIdentifier, setAdminIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState(false);

  const handleLogin = async () => {
    setErrorMessage(null);
    setForgotNotice(false);

    if (loginMode === 'admin') {
      const trimmedId = adminIdentifier.trim();
      if (!trimmedId) {
        setErrorMessage('Please enter your admin email or mobile number.');
        return;
      }
      if (!password) {
        setErrorMessage('Please enter your password.');
        return;
      }

      try {
        await loginAdmin(trimmedId, password);
        const target = (params.redirect || '/(tabs)/account') as Href;
        router.replace(target);
      } catch (error) {
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : 'Unable to sign in as admin. Please check your credentials.'
        );
      }
      return;
    }

    const digits = mobileNumber.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setErrorMessage('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    try {
      await login({ mobile_number: digits, password });
      const target = (params.redirect || '/(tabs)/account') as Href;
      router.replace(target);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Unable to sign in. Please try again.'
      );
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
        <Text style={styles.headerTitle}>Sign In</Text>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brandBlock}>
            <BrandMonogram size="sm" />
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>
              Sign in with your V2 BOUTIQUE mobile number and password.
            </Text>
          </View>

          {params.registered === '1' ? (
            <View style={styles.successBanner}>
              <Ionicons name="checkmark-circle" size={18} color={Colors.champagne} />
              <Text style={styles.successText}>
                Account created successfully! Please sign in to continue.
              </Text>
            </View>
          ) : null}

          {errorMessage ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color={Colors.rosewood} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {forgotNotice ? (
            <View style={styles.infoBanner}>
              <Text style={styles.infoText}>
                Password reset will be available in upcoming stages.
              </Text>
            </View>
          ) : null}

          <View style={styles.formCard}>
            <View style={styles.modeRow}>
              <Pressable
                onPress={() => {
                  setLoginMode('customer');
                  setErrorMessage(null);
                }}
                style={[
                  styles.modeChip,
                  loginMode === 'customer' ? styles.modeChipActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.modeChipText,
                    loginMode === 'customer' ? styles.modeChipTextActive : null,
                  ]}
                >
                  Customer
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setLoginMode('admin');
                  setErrorMessage(null);
                }}
                style={[
                  styles.modeChip,
                  loginMode === 'admin' ? styles.modeChipActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.modeChipText,
                    loginMode === 'admin' ? styles.modeChipTextActive : null,
                  ]}
                >
                  Admin
                </Text>
              </Pressable>
            </View>

            {loginMode === 'customer' ? (
              <>
                <Text style={styles.label}>Mobile Number</Text>
                <View style={styles.inputRow}>
                  <Text style={styles.prefix}>+91</Text>
                  <TextInput
                    style={styles.input}
                    value={mobileNumber}
                    onChangeText={(text) =>
                      setMobileNumber(text.replace(/\D/g, '').slice(0, 10))
                    }
                    placeholder="10-digit mobile number"
                    placeholderTextColor={Colors.mutedText}
                    keyboardType="phone-pad"
                    maxLength={10}
                    editable={!isMutating}
                  />
                </View>
              </>
            ) : (
              <>
                <Text style={styles.label}>Admin Email or Mobile</Text>
                <View style={styles.inputRow}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={18}
                    color={Colors.slate}
                  />
                  <TextInput
                    style={styles.input}
                    value={adminIdentifier}
                    onChangeText={setAdminIdentifier}
                    placeholder="Email address or 10-digit mobile"
                    placeholderTextColor={Colors.mutedText}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    editable={!isMutating}
                  />
                </View>
              </>
            )}

            <Text style={styles.label}>Password</Text>
            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                placeholderTextColor={Colors.mutedText}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isMutating}
              />
              <Pressable
                onPress={() => setShowPassword((prev) => !prev)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={Colors.slate}
                />
              </Pressable>
            </View>

            <Pressable
              onPress={() => setForgotNotice(true)}
              style={styles.forgotLink}
              accessibilityRole="button"
            >
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </Pressable>

            <Pressable
              onPress={handleLogin}
              disabled={isMutating}
              style={({ pressed }) => [
                styles.primaryBtn,
                isMutating ? styles.btnDisabled : null,
                pressed && !isMutating ? styles.btnPressed : null,
              ]}
              accessibilityRole="button"
            >
              {isMutating ? (
                <ActivityIndicator size="small" color={Colors.warmWhite} />
              ) : (
                <Text style={styles.primaryBtnText}>LOGIN</Text>
              )}
            </Pressable>
          </View>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>New to V2 BOUTIQUE? </Text>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/auth/signup',
                  params: params.redirect ? { redirect: params.redirect } : undefined,
                })
              }
            >
              <Text style={styles.footerLink}>Sign Up</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
    marginTop: Spacing.sm,
  },
  title: {
    ...Typography.heading,
    fontSize: 22,
    color: Colors.obsidian,
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.slate,
    textAlign: 'center',
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.champagneLight,
    borderWidth: 1,
    borderColor: Colors.champagneMuted,
    borderRadius: 8,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  successText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.obsidian,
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
  infoBanner: {
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  infoText: {
    fontSize: 12,
    color: Colors.slate,
  },
  formCard: {
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: Spacing.lg,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.obsidian,
    marginBottom: 6,
    marginTop: Spacing.sm,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: Spacing.md,
    height: 44,
    gap: Spacing.sm,
  },
  prefix: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.slate,
  },
  input: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    color: Colors.obsidian,
    paddingVertical: 0,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginTop: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  forgotText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.rosewood,
  },
  primaryBtn: {
    backgroundColor: Colors.obsidian,
    height: 46,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: {
    opacity: 0.65,
  },
  btnPressed: {
    opacity: 0.9,
  },
  primaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: Colors.warmWhite,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.xl,
  },
  footerText: {
    ...Typography.body,
    color: Colors.slate,
  },
  footerLink: {
    ...Typography.body,
    fontWeight: '700',
    color: Colors.rosewood,
  },
  modeRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceSoft,
    borderRadius: 8,
    padding: 3,
    gap: 4,
    marginBottom: Spacing.sm,
  },
  modeChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 6,
    alignItems: 'center',
  },
  modeChipActive: {
    backgroundColor: Colors.obsidian,
  },
  modeChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.slate,
  },
  modeChipTextActive: {
    color: Colors.champagne,
  },
});
