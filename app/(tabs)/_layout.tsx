import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors } from '@/constants/theme';
import { useCartWishlist } from '@/contexts/CartWishlistContext';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

function renderTabIcon(activeName: IoniconName, inactiveName: IoniconName) {
  function TabBarIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return (
      <Ionicons
        name={focused ? activeName : inactiveName}
        size={21}
        color={typeof color === 'string' ? color : Colors.slate}
      />
    );
  }
  return TabBarIcon;
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { cartCount, wishlistCount } = useCartWishlist();
  const bottomInset = Math.max(insets.bottom, 6);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.rosewood,
        tabBarInactiveTintColor: Colors.slate,
        tabBarStyle: {
          backgroundColor: Colors.warmWhite,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          height: 54 + bottomInset,
          paddingBottom: bottomInset,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          letterSpacing: 0.2,
        },
        tabBarBadgeStyle: {
          backgroundColor: Colors.rosewood,
          color: Colors.warmWhite,
          fontSize: 10,
          fontWeight: '700',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: renderTabIcon('home', 'home-outline'),
        }}
      />
      <Tabs.Screen
        name="categories"
        options={{
          title: 'Categories',
          tabBarIcon: renderTabIcon('grid', 'grid-outline'),
        }}
      />
      <Tabs.Screen
        name="wishlist"
        options={{
          title: 'Wishlist',
          tabBarIcon: renderTabIcon('heart', 'heart-outline'),
          tabBarBadge: wishlistCount > 0 ? wishlistCount : undefined,
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Cart',
          tabBarIcon: renderTabIcon('bag', 'bag-outline'),
          tabBarBadge: cartCount > 0 ? cartCount : undefined,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'Account',
          tabBarIcon: renderTabIcon('person', 'person-outline'),
        }}
      />
    </Tabs>
  );
}
