import { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppTheme } from '@/constants/app-theme';

type ScreenShellProps = PropsWithChildren<{
  scroll?: boolean;
}>;

export function ScreenShell({ children, scroll = true }: ScreenShellProps) {
  const content = scroll ? (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  ) : (
    <View style={styles.content}>{children}</View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.root}>
        <View style={[styles.glow, styles.glowTop]} />
        <View style={[styles.glow, styles.glowBottom]} />
        {content}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AppTheme.background,
  },
  root: {
    flex: 1,
    backgroundColor: AppTheme.background,
  },
  content: {
    padding: 20,
    paddingBottom: 120,
    gap: 16,
  },
  glow: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.22,
  },
  glowTop: {
    width: 260,
    height: 260,
    backgroundColor: AppTheme.accentStrong,
    top: -110,
    right: -80,
  },
  glowBottom: {
    width: 240,
    height: 240,
    backgroundColor: AppTheme.danger,
    bottom: -150,
    left: -100,
  },
});
