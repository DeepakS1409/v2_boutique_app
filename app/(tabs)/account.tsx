import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMonogram } from '@/components/BrandMonogram';
import { EditProfileModal } from '@/components/EditProfileModal';
import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { isSyntheticMobileEmail } from '@/services';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

interface AccountRow {
  id: string;
  label: string;
  hint: string;
  icon: IoniconName;
}

const ACCOUNT_PLACEHOLDERS: AccountRow[] = [
  {
    id: 'orders',
    label: 'My Orders',
    hint: 'Order tracking will be available after checkout integration',
    icon: 'receipt-outline',
  },
  {
    id: 'addresses',
    label: 'Saved Addresses',
    hint: 'Manage your delivery addresses',
    icon: 'location-outline',
  },
  {
    id: 'wishlist',
    label: 'Wishlist',
    hint: 'View your saved boutique pieces',
    icon: 'heart-outline',
  },
  {
    id: 'preferences',
    label: 'Style Preferences',
    hint: 'Personalize size and ethnic wear preferences',
    icon: 'sparkles-outline',
  },
  {
    id: 'support',
    label: 'Help & Support',
    hint: 'V2 BOUTIQUE customer care placeholder',
    icon: 'help-circle-outline',
  },
];

export default function AccountScreen() {
  const {
    user,
    isAuthenticated,
    isAdmin,
    isInitializing,
    isMutating,
    logout,
    updateProfile,
  } = useAuth();
  const [editModalVisible, setEditModalVisible] = useState(false);

  const handleConfirmLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to log out of V2 BOUTIQUE?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: () => void logout(),
      },
    ]);
  };

  const displayEmail =
    user?.email && !isSyntheticMobileEmail(user.email)
      ? user.email
      : 'Email not provided';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Account</Text>
      </View>

      {isInitializing ? (
        <View style={styles.centerLoading}>
          <ActivityIndicator size="large" color={Colors.rosewood} />
          <Text style={styles.loadingText}>Restoring your session...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {isAuthenticated && user ? (
            <View style={styles.profileCard}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarInitial}>
                  {user.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.profileInfo}>
                <Text style={styles.profileName} numberOfLines={1}>
                  {user.name}
                </Text>
                <Text style={styles.profileMeta} numberOfLines={1}>
                  {user.mobile_number || 'Mobile not set'}
                </Text>
                <Text style={styles.profileMeta} numberOfLines={1}>
                  {displayEmail}
                </Text>
              </View>
              <Pressable
                onPress={() => setEditModalVisible(true)}
                style={styles.editProfileBtn}
                accessibilityRole="button"
                accessibilityLabel="Edit profile"
              >
                <Ionicons name="create-outline" size={18} color={Colors.obsidian} />
              </Pressable>
            </View>
          ) : (
            <View style={styles.guestCard}>
              <View style={styles.guestTop}>
                <BrandMonogram size="sm" />
                <View style={styles.guestTextWrap}>
                  <Text style={styles.guestTitle}>Welcome to V2 BOUTIQUE</Text>
                  <Text style={styles.guestSubtitle}>
                    Sign in to access your wishlist, shopping cart, and orders.
                  </Text>
                </View>
              </View>

              <View style={styles.authButtonsRow}>
                <Pressable
                  onPress={() => router.push('/auth/login')}
                  style={({ pressed }) => [
                    styles.loginBtn,
                    pressed ? styles.btnPressed : null,
                  ]}
                  accessibilityRole="button"
                >
                  <Text style={styles.loginBtnText}>LOGIN</Text>
                </Pressable>

                <Pressable
                  onPress={() => router.push('/auth/signup')}
                  style={({ pressed }) => [
                    styles.signupBtn,
                    pressed ? styles.btnPressed : null,
                  ]}
                  accessibilityRole="button"
                >
                  <Text style={styles.signupBtnText}>SIGN UP</Text>
                </Pressable>
              </View>
            </View>
          )}

          {isAuthenticated && isAdmin ? (
            <Pressable
              onPress={() => router.push('/admin')}
              style={({ pressed }) => [
                styles.adminPanelCard,
                pressed ? styles.btnPressed : null,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Open Admin Panel"
            >
              <View style={styles.adminPanelIconWrap}>
                <Ionicons
                  name="shield-checkmark"
                  size={20}
                  color={Colors.champagne}
                />
              </View>
              <View style={styles.adminPanelTextWrap}>
                <Text style={styles.adminPanelTitle}>Admin Panel</Text>
                <Text style={styles.adminPanelSubtitle}>
                  Manage orders, products, inventory & store settings
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={Colors.champagne}
              />
            </Pressable>
          ) : null}

          <Text style={styles.sectionLabel}>ACCOUNT SECTIONS</Text>

          <View style={styles.menuCard}>
            {ACCOUNT_PLACEHOLDERS.map((row, index) => (
              <Pressable
                key={row.id}
                onPress={
                  row.id === 'orders'
                    ? () => router.push('/orders')
                    : row.id === 'addresses'
                      ? () => router.push('/addresses')
                      : row.id === 'wishlist'
                        ? () => router.push('/(tabs)/wishlist')
                        : undefined
                }
                style={[
                  styles.menuRow,
                  index < ACCOUNT_PLACEHOLDERS.length - 1
                    ? styles.menuRowBorder
                    : null,
                ]}
              >
                <View style={styles.menuIconWrap}>
                  <Ionicons name={row.icon} size={19} color={Colors.obsidian} />
                </View>
                <View style={styles.menuTextWrap}>
                  <Text style={styles.menuLabel}>{row.label}</Text>
                  <Text style={styles.menuHint}>{row.hint}</Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={Colors.mutedText}
                />
              </Pressable>
            ))}
          </View>

          {isAuthenticated ? (
            <Pressable
              onPress={handleConfirmLogout}
              disabled={isMutating}
              style={({ pressed }) => [
                styles.logoutBtn,
                isMutating ? styles.btnDisabled : null,
                pressed && !isMutating ? styles.btnPressed : null,
              ]}
              accessibilityRole="button"
            >
              {isMutating ? (
                <ActivityIndicator size="small" color={Colors.rosewood} />
              ) : (
                <>
                  <Ionicons
                    name="log-out-outline"
                    size={18}
                    color={Colors.rosewood}
                  />
                  <Text style={styles.logoutText}>LOGOUT</Text>
                </>
              )}
            </Pressable>
          ) : null}
        </ScrollView>
      )}

      {user ? (
        <EditProfileModal
          visible={editModalVisible}
          user={user}
          submitting={isMutating}
          onSave={async (payload) => {
            await updateProfile(payload);
            setEditModalVisible(false);
          }}
          onClose={() => setEditModalVisible(false)}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.ivory,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.warmWhite,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    ...Typography.heading,
    color: Colors.obsidian,
  },
  centerLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  loadingText: {
    ...Typography.body,
    color: Colors.slate,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: Spacing.lg,
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 20,
    fontWeight: '600',
    color: Colors.champagne,
  },
  profileInfo: {
    flex: 1,
    minWidth: 0,
  },
  profileName: {
    ...Typography.subheading,
    color: Colors.obsidian,
    marginBottom: 2,
  },
  profileMeta: {
    ...Typography.body,
    color: Colors.slate,
  },
  editProfileBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestCard: {
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
    gap: Spacing.lg,
  },
  guestTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  guestTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  guestTitle: {
    ...Typography.subheading,
    color: Colors.obsidian,
    marginBottom: 2,
  },
  guestSubtitle: {
    ...Typography.body,
    color: Colors.slate,
  },
  authButtonsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  loginBtn: {
    flex: 1,
    height: 42,
    borderRadius: 8,
    backgroundColor: Colors.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginBtnText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    color: Colors.warmWhite,
  },
  signupBtn: {
    flex: 1,
    height: 42,
    borderRadius: 8,
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signupBtnText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    color: Colors.obsidian,
  },
  sectionLabel: {
    ...Typography.caption,
    color: Colors.slate,
    marginBottom: Spacing.sm,
  },
  menuCard: {
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    gap: Spacing.md,
  },
  menuRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  menuIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  menuLabel: {
    ...Typography.subheading,
    fontSize: 14,
    color: Colors.obsidian,
  },
  menuHint: {
    fontSize: 12,
    color: Colors.slate,
    marginTop: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.xl,
    height: 46,
    borderRadius: 10,
    backgroundColor: Colors.rosewoodSoft,
    borderWidth: 1,
    borderColor: Colors.rosewood,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
    color: Colors.rosewood,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  btnPressed: {
    opacity: 0.85,
  },
  adminPanelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.obsidian,
    borderRadius: 12,
    padding: Spacing.md,
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  adminPanelIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminPanelTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  adminPanelTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.champagne,
  },
  adminPanelSubtitle: {
    fontSize: 12,
    color: Colors.warmWhite,
    opacity: 0.85,
    marginTop: 2,
  },
});
