import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMonogram } from '@/components/BrandMonogram';
import { Colors, Spacing, Typography } from '@/constants/theme';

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
    hint: 'Manage delivery addresses in upcoming stages',
    icon: 'location-outline',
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
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Account</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.guestCard}>
          <BrandMonogram size="sm" />
          <View style={styles.guestTextWrap}>
            <Text style={styles.guestTitle}>Welcome to V2 BOUTIQUE</Text>
            <Text style={styles.guestSubtitle}>
              Guest preview mode. Sign in and profile features will be added in future stages.
            </Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>ACCOUNT SECTIONS</Text>

        <View style={styles.menuCard}>
          {ACCOUNT_PLACEHOLDERS.map((row, index) => (
            <View
              key={row.id}
              style={[
                styles.menuRow,
                index < ACCOUNT_PLACEHOLDERS.length - 1 ? styles.menuRowBorder : null,
              ]}
            >
              <View style={styles.menuIconWrap}>
                <Ionicons name={row.icon} size={19} color={Colors.obsidian} />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuLabel}>{row.label}</Text>
                <Text style={styles.menuHint}>{row.hint}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={Colors.mutedText} />
            </View>
          ))}
        </View>
      </ScrollView>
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
  scrollContent: {
    padding: Spacing.lg,
  },
  guestCard: {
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
});
