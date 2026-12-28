import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/contexts/AuthContext';
import { CartWishlistProvider } from '@/contexts/CartWishlistContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <CartWishlistProvider>
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="products/index" />
            <Stack.Screen name="product/[slug]" />
            <Stack.Screen name="auth/login" />
            <Stack.Screen name="auth/signup" />
            <Stack.Screen name="checkout" />
            <Stack.Screen name="addresses/index" />
            <Stack.Screen name="orders/index" />
            <Stack.Screen name="orders/[orderNumber]" />
            <Stack.Screen name="admin" />
          </Stack>
        </CartWishlistProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
