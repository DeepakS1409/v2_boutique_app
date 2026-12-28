import { Ionicons } from '@expo/vector-icons';
import {
  Href,
  Redirect,
  router,
  Slot,
  usePathname,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMonogram } from '@/components/BrandMonogram';
import { Colors, Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { isSyntheticMobileEmail } from '@/services';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

interface AdminNavItem {
  key: string;
  label: string;
  href: Href;
  matchPrefix: string;
  icon: IoniconName;
}

const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    href: '/admin',
    matchPrefix: '/admin',
    icon: 'grid-outline',
  },
  {
    key: 'orders',
    label: 'Orders',
    href: '/admin/orders',
    matchPrefix: '/admin/order',
    icon: 'receipt-outline',
  },
  {
    key: 'shipping-labels',
    label: 'Shipping Labels',
    href: '/admin/shipping-labels',
    matchPrefix: '/admin/shipping-labels',
    icon: 'pricetag-outline',
  },
  {
    key: 'products',
    label: 'Products',
    href: '/admin/products',
    matchPrefix: '/admin/products',
    icon: 'shirt-outline',
  },
  {
    key: 'categories',
    label: 'Categories',
    href: '/admin/categories',
    matchPrefix: '/admin/categories',
    icon: 'albums-outline',
  },
  {
    key: 'inventory',
    label: 'Inventory',
    href: '/admin/inventory',
    matchPrefix: '/admin/inventory',
    icon: 'cube-outline',
  },
  {
    key: 'customers',
    label: 'Customers',
    href: '/admin/customers',
    matchPrefix: '/admin/customers',
    icon: 'people-outline',
  },
  {
    key: 'settings',
    label: 'Settings',
    href: '/admin/settings',
    matchPrefix: '/admin/settings',
    icon: 'settings-outline',
  },
];

export default function AdminLayout() {
  const { user, isAuthenticated, isAdmin, isInitializing } = useAuth();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const drawerWidth = Math.min(286, Math.round(width * 0.8));

  const [drawerMounted, setDrawerMounted] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [translateX] = useState(() => new Animated.Value(-300));
  const [backdropOpacity] = useState(() => new Animated.Value(0));

  const openDrawer = useCallback(() => {
    translateX.setValue(-drawerWidth);
    backdropOpacity.setValue(0);
    setDrawerMounted(true);
    setDrawerOpen(true);
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();
  }, [backdropOpacity, drawerWidth, translateX]);

  const closeDrawer = useCallback(
    (onClosed?: () => void) => {
      setDrawerOpen(false);
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: -drawerWidth,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) {
          setDrawerMounted(false);
        }
        onClosed?.();
      });
    },
    [backdropOpacity, drawerWidth, translateX]
  );

  useEffect(() => {
    if (!drawerOpen) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      closeDrawer();
      return true;
    });
    return () => sub.remove();
  }, [drawerOpen, closeDrawer]);

  if (isInitializing) {
    return (
      <SafeAreaView style={styles.guardCenter}>
        <ActivityIndicator size="large" color={Colors.champagne} />
        <Text style={styles.guardText}>Verifying admin session...</Text>
      </SafeAreaView>
    );
  }

  if (!isAuthenticated || !isAdmin) {
    return <Redirect href="/(tabs)/account" />;
  }

  const isNavActive = (item: AdminNavItem): boolean => {
    if (item.key === 'dashboard') {
      return pathname === '/admin' || pathname === '/admin/';
    }
    return pathname.startsWith(item.matchPrefix);
  };

  const activeItem =
    ADMIN_NAV_ITEMS.find((item) => isNavActive(item)) ?? ADMIN_NAV_ITEMS[0];

  const handleSelectNav = (href: Href) => {
    closeDrawer(() => {
      router.replace(href);
    });
  };

  const handleBackToShopping = () => {
    closeDrawer(() => {
      router.replace('/(tabs)');
    });
  };

  const adminIdentity =
    user?.email && !isSyntheticMobileEmail(user.email)
      ? user.email
      : user?.mobile_number || 'Authenticated Admin';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="light" />

      <View style={styles.topBar}>
        <Pressable
          onPress={openDrawer}
          style={({ pressed }) => [
            styles.hamburgerBtn,
            pressed ? styles.pressed : null,
          ]}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Open admin menu"
        >
          <Ionicons name="menu-outline" size={24} color={Colors.warmWhite} />
        </Pressable>

        <View style={styles.topTitleWrap}>
          <Text style={styles.brandTitle} numberOfLines={1}>
            {activeItem.label.toUpperCase()}
          </Text>
          <Text style={styles.brandSubtitle} numberOfLines={1}>
            V2 BOUTIQUE · ADMIN
          </Text>
        </View>

        <View style={styles.topBadge}>
          <Ionicons
            name="shield-checkmark"
            size={15}
            color={Colors.champagne}
          />
        </View>
      </View>

      <View style={styles.contentWrap}>
        <Slot />
      </View>

      {drawerMounted ? (
        <View style={styles.drawerRoot} pointerEvents="box-none">
          <Animated.View
            style={[styles.backdrop, { opacity: backdropOpacity }]}
          >
            <Pressable
              style={styles.backdropPress}
              onPress={() => closeDrawer()}
              accessibilityLabel="Close admin menu"
            />
          </Animated.View>

          <Animated.View
            style={[
              styles.drawerPanel,
              {
                width: drawerWidth,
                transform: [{ translateX }],
              },
            ]}
          >
            <View style={styles.drawerHeader}>
              <View style={styles.drawerBrandRow}>
                <BrandMonogram size="sm" />
                <View style={styles.drawerBrandText}>
                  <Text style={styles.drawerBoutiqueName}>V2 BOUTIQUE</Text>
                  <Text style={styles.drawerConsoleLabel}>ADMIN CONSOLE</Text>
                </View>
                <Pressable
                  onPress={() => closeDrawer()}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Close menu"
                >
                  <Ionicons name="close" size={20} color={Colors.warmWhite} />
                </Pressable>
              </View>

              <View style={styles.adminIdentityCard}>
                <View style={styles.adminAvatar}>
                  <Text style={styles.adminAvatarText}>
                    {(user?.name || 'A').charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.adminIdentityInfo}>
                  <Text style={styles.adminName} numberOfLines={1}>
                    {user?.name || 'Super Admin'}
                  </Text>
                  <Text style={styles.adminMeta} numberOfLines={1}>
                    {adminIdentity}
                  </Text>
                </View>
              </View>
            </View>

            <ScrollView
              style={styles.drawerMenuScroll}
              contentContainerStyle={styles.drawerMenuContent}
              showsVerticalScrollIndicator={false}
            >
              {ADMIN_NAV_ITEMS.map((item) => {
                const active = isNavActive(item);
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => handleSelectNav(item.href)}
                    style={({ pressed }) => [
                      styles.drawerItem,
                      active ? styles.drawerItemActive : null,
                      pressed && !active ? styles.drawerItemPressed : null,
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Ionicons
                      name={item.icon}
                      size={19}
                      color={active ? Colors.obsidian : Colors.champagne}
                    />
                    <Text
                      style={[
                        styles.drawerItemText,
                        active ? styles.drawerItemTextActive : null,
                      ]}
                    >
                      {item.label}
                    </Text>
                    {active ? (
                      <Ionicons
                        name="chevron-forward"
                        size={16}
                        color={Colors.obsidian}
                      />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.drawerFooter}>
              <Pressable
                onPress={handleBackToShopping}
                style={({ pressed }) => [
                  styles.backToShopBtn,
                  pressed ? styles.pressed : null,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Back to Shopping"
              >
                <Ionicons
                  name="bag-outline"
                  size={17}
                  color={Colors.obsidian}
                />
                <Text style={styles.backToShopText}>Back to Shopping</Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.obsidian,
  },
  guardCenter: {
    flex: 1,
    backgroundColor: Colors.ivory,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  guardText: {
    fontSize: 13,
    color: Colors.slate,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.obsidian,
    borderBottomWidth: 1,
    borderBottomColor: Colors.darkBorder,
    gap: Spacing.sm,
  },
  hamburgerBtn: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: Colors.charcoal,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitleWrap: {
    flex: 1,
    minWidth: 0,
  },
  brandTitle: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: Colors.warmWhite,
  },
  brandSubtitle: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1.1,
    color: Colors.champagne,
  },
  topBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.charcoal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.85,
  },
  contentWrap: {
    flex: 1,
    backgroundColor: Colors.ivory,
  },
  drawerRoot: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    flexDirection: 'row',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(13, 13, 15, 0.62)',
  },
  backdropPress: {
    flex: 1,
  },
  drawerPanel: {
    height: '100%',
    backgroundColor: Colors.obsidian,
    borderRightWidth: 1,
    borderRightColor: Colors.darkBorder,
    justifyContent: 'space-between',
  },
  drawerHeader: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.darkBorder,
    gap: Spacing.md,
  },
  drawerBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  drawerBrandText: {
    flex: 1,
    minWidth: 0,
  },
  drawerBoutiqueName: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 2,
    color: Colors.warmWhite,
  },
  drawerConsoleLabel: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1.2,
    color: Colors.champagne,
  },
  adminIdentityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.charcoal,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
    borderRadius: 10,
    padding: Spacing.sm,
  },
  adminAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.champagne,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminAvatarText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.obsidian,
  },
  adminIdentityInfo: {
    flex: 1,
    minWidth: 0,
  },
  adminName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.warmWhite,
  },
  adminMeta: {
    fontSize: 11,
    color: Colors.champagneMuted,
    marginTop: 1,
  },
  drawerMenuScroll: {
    flex: 1,
  },
  drawerMenuContent: {
    padding: Spacing.md,
    gap: 6,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderRadius: 10,
  },
  drawerItemActive: {
    backgroundColor: Colors.champagne,
  },
  drawerItemPressed: {
    backgroundColor: Colors.charcoal,
  },
  drawerItemText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.warmWhite,
  },
  drawerItemTextActive: {
    color: Colors.obsidian,
    fontWeight: '700',
  },
  drawerFooter: {
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.darkBorder,
  },
  backToShopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.champagne,
    height: 44,
    borderRadius: 10,
  },
  backToShopText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
    color: Colors.obsidian,
  },
});
