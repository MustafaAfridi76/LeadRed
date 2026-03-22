import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { ScreenShell } from '@/components/screen-shell';
import { AppTheme, leadCategories } from '@/constants/app-theme';
import { useAuthSession } from '@/hooks/use-auth-session';
import { useUserLeads } from '@/hooks/use-user-leads';
import { calculateConversionRate } from '@/lib/lead-utils';

export default function AnalyticsScreen() {
  const { user, loading: authLoading } = useAuthSession();
  const { leads, loading, error } = useUserLeads(user?.uid);

  const totalLeads = leads.length;
  const activeLeads = leads.filter((lead) => lead.status === 'active').length;
  const followedUpLeads = leads.filter((lead) => lead.status === 'followed_up').length;
  const closedLeads = leads.filter((lead) => lead.status === 'closed').length;
  const killedLeads = leads.filter((lead) => lead.status === 'killed').length;
  const dueToday = leads.filter((lead) => {
    if (!lead.nextFollowUpAt || !('toDate' in lead.nextFollowUpAt) || typeof lead.nextFollowUpAt.toDate !== 'function') {
      return false;
    }

    return lead.nextFollowUpAt.toDate().getTime() <= Date.now();
  }).length;

  const categoryStats = leadCategories.map((category) => ({
    ...category,
    count: leads.filter((lead) => lead.category === category.value).length,
  }));

  const conversionRate = calculateConversionRate(totalLeads, closedLeads);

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
        <Text style={styles.eyebrow}>Performance snapshot</Text>
        <Text style={styles.title}>Analytics</Text>
        <Text style={styles.body}>Lean metrics for the MVP so you can see what is moving and what is dying.</Text>
      </View>

      {!user ? (
        <View style={styles.panel}>
          <Text style={styles.titleSmall}>Sign in first</Text>
          <Text style={styles.body}>Analytics will populate once you have an authenticated user and some leads saved.</Text>
        </View>
      ) : (
        <>
          <View style={styles.metricGrid}>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Total</Text>
              <Text style={styles.metricValue}>{totalLeads}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Active</Text>
              <Text style={styles.metricValue}>{activeLeads}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Closed</Text>
              <Text style={styles.metricValue}>{closedLeads}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Conv.</Text>
              <Text style={styles.metricValue}>{conversionRate}%</Text>
            </View>
          </View>

          <View style={styles.panel}>
            <Text style={styles.titleSmall}>Pipeline breakdown</Text>
            <Text style={styles.body}>A quick count of what needs action right now.</Text>

            {loading ? <ActivityIndicator color={AppTheme.accent} /> : null}
            {error ? <Text style={styles.error}>{error}</Text> : null}

            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Followed up</Text>
              <Text style={styles.breakdownValue}>{followedUpLeads}</Text>
            </View>
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Killed</Text>
              <Text style={styles.breakdownValue}>{killedLeads}</Text>
            </View>
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Due now</Text>
              <Text style={styles.breakdownValue}>{dueToday}</Text>
            </View>
          </View>

          <View style={styles.panel}>
            <Text style={styles.titleSmall}>Lead mix by category</Text>
            <Text style={styles.body}>This gives you a rough signal on what people are actually asking for.</Text>

            {categoryStats.map((category) => {
              const width = `${
                totalLeads ? Math.max((category.count / totalLeads) * 100, category.count ? 8 : 0) : 0
              }%` as `${number}%`;

              return (
                <View key={category.value} style={styles.barGroup}>
                  <View style={styles.breakdownRow}>
                    <Text style={styles.breakdownLabel}>{category.label}</Text>
                    <Text style={styles.breakdownValue}>{category.count}</Text>
                  </View>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width }]} />
                  </View>
                </View>
              );
            })}
          </View>
        </>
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
    color: AppTheme.success,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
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
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricCard: {
    minWidth: 130,
    flex: 1,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: AppTheme.panel,
    padding: 18,
    gap: 8,
  },
  metricLabel: {
    color: AppTheme.mutedText,
    fontSize: 13,
    textTransform: 'uppercase',
  },
  metricValue: {
    color: AppTheme.text,
    fontSize: 30,
    fontWeight: '800',
  },
  panel: {
    gap: 14,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: AppTheme.panel,
    padding: 20,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  breakdownLabel: {
    color: AppTheme.text,
    fontSize: 15,
    fontWeight: '600',
  },
  breakdownValue: {
    color: AppTheme.accent,
    fontSize: 16,
    fontWeight: '800',
  },
  barGroup: {
    gap: 8,
  },
  track: {
    height: 10,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: 'rgba(148, 163, 184, 0.14)',
  },
  fill: {
    height: 10,
    borderRadius: 999,
    backgroundColor: AppTheme.accent,
  },
  error: {
    color: AppTheme.danger,
  },
});
