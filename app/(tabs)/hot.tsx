import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { LeadCard } from '@/components/lead-card';
import { ScreenShell } from '@/components/screen-shell';
import { AppTheme } from '@/constants/app-theme';
import { useAuthSession } from '@/hooks/use-auth-session';
import { useUserLeads } from '@/hooks/use-user-leads';

export default function HotLeadsScreen() {
  const { user, loading: authLoading } = useAuthSession();
  const { leads, loading, error } = useUserLeads(user?.uid);

  const hotLeads = leads
    .filter((lead) => lead.heatScore >= 70 && lead.status !== 'closed' && lead.status !== 'killed')
    .sort((a, b) => b.heatScore - a.heatScore);

  if (authLoading) {
    return (
      <ScreenShell>
        <View style={styles.panel}>
          <ActivityIndicator color={AppTheme.accent} size="large" />
        </View>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <View style={styles.heroCard}>
        <Text style={styles.eyebrow}>Priority queue</Text>
        <Text style={styles.title}>Hot Leads</Text>
        <Text style={styles.body}>The fastest follow-up opportunities, sorted by heat and ready for action.</Text>
      </View>

      {!user ? (
        <View style={styles.panel}>
          <Text style={styles.titleSmall}>Sign in first</Text>
          <Text style={styles.body}>Use the Leads tab to sign in, then this view will automatically populate.</Text>
        </View>
      ) : (
        <View style={styles.panel}>
          {loading ? <ActivityIndicator color={AppTheme.accent} /> : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}

          {!loading && !hotLeads.length ? (
            <View style={styles.emptyState}>
              <Text style={styles.titleSmall}>No hot leads yet.</Text>
              <Text style={styles.body}>Anything with a heat score of 70 or more will surface here.</Text>
            </View>
          ) : null}

          {hotLeads.map((lead) => (
            <LeadCard
              key={lead.id}
              lead={lead}
              onPress={() => router.push({ pathname: '/leads/[id]', params: { id: lead.id } })}
            />
          ))}
        </View>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    gap: 8,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: AppTheme.panelStrong,
    padding: 24,
  },
  eyebrow: {
    color: AppTheme.warning,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  title: {
    color: AppTheme.text,
    fontSize: 32,
    fontWeight: '800',
  },
  titleSmall: {
    color: AppTheme.text,
    fontSize: 22,
    fontWeight: '800',
  },
  body: {
    color: AppTheme.mutedText,
    fontSize: 15,
    lineHeight: 22,
  },
  panel: {
    gap: 16,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: AppTheme.panel,
    padding: 20,
  },
  emptyState: {
    gap: 8,
  },
  error: {
    color: AppTheme.danger,
  },
});
