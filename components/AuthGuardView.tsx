import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colors, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';

interface AuthGuardViewProps {
  featureName: string;
  redirect: string;
  children: React.ReactNode;
}

/**
 * Protects shopping feature screens so unauthenticated users are guided to login.
 */
export function AuthGuardView({
  featureName,
  redirect,
  children,
}: AuthGuardViewProps) {
  const { isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.rosewood} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View style={styles.container}>
        <View style={styles.iconCircle}>
          <Ionicons name="lock-closed-outline" size={28} color={Colors.champagne} />
        </View>
        <Text style={styles.title}>Sign In Required</Text>
        <Text style={styles.subtitle}>
          Please sign in to your V2 BOUTIQUE customer account to access {featureName}.
        </Text>

        <View style={styles.actions}>
          <Pressable
            onPress={() =>
              router.push({ pathname: '/auth/login', params: { redirect } })
            }
            style={({ pressed }) => [
              styles.loginBtn,
              pressed ? styles.btnPressed : null,
            ]}
            accessibilityRole="button"
          >
            <Text style={styles.loginBtnText}>LOGIN</Text>
          </Pressable>

          <Pressable
            onPress={() =>
              router.push({ pathname: '/auth/signup', params: { redirect } })
            }
            style={({ pressed }) => [
              styles.signupBtn,
              pressed ? styles.btnPressed : null,
            ]}
            accessibilityRole="button"
          >
            <Text style={styles.signupBtnText}>CREATE ACCOUNT</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.champagneLight,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  title: {
    ...Typography.heading,
    color: Colors.obsidian,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    ...Typography.body,
    color: Colors.slate,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  actions: {
    width: '100%',
    gap: Spacing.md,
  },
  loginBtn: {
    height: 44,
    borderRadius: 8,
    backgroundColor: Colors.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginBtnText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
    color: Colors.warmWhite,
  },
  signupBtn: {
    height: 44,
    borderRadius: 8,
    backgroundColor: Colors.warmWhite,
    borderWidth: 1,
    borderColor: Colors.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signupBtnText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
    color: Colors.obsidian,
  },
  btnPressed: {
    opacity: 0.85,
  },
});
