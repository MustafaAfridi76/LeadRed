import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppTheme } from '@/constants/app-theme';
import { formatPhoneDisplay, formatTimestamp, getHeatColor, getStatusLabel } from '@/lib/lead-utils';
import { LeadRecord } from '@/types/lead';

type LeadCardProps = {
  lead: LeadRecord;
  onPress?: () => void;
};

export function LeadCard({ lead, onPress }: LeadCardProps) {
  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.row}>
        <View style={styles.identity}>
          <Text style={styles.name}>{lead.name}</Text>
          <Text style={styles.meta}>
            {formatPhoneDisplay(lead.phone)} · {lead.category}
          </Text>
        </View>

        <View style={[styles.heatBadge, { borderColor: getHeatColor(lead.heatScore) }]}>
          <Text style={[styles.heatText, { color: getHeatColor(lead.heatScore) }]}>
            {lead.heatScore}
          </Text>
        </View>
      </View>

      <View style={styles.statusRow}>
        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>{getStatusLabel(lead.status)}</Text>
        </View>
        <Text style={styles.meta}>Created {formatTimestamp(lead.createdAt ?? null)}</Text>
      </View>

      {lead.notes ? <Text style={styles.notes}>{lead.notes}</Text> : null}

      <View style={styles.footer}>
        <View style={styles.tagWrap}>
          {lead.tags.slice(0, 3).map((tag) => (
            <View key={tag} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>

        <MaterialIcons color={AppTheme.mutedText} name="chevron-right" size={22} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: AppTheme.panel,
    padding: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  identity: {
    flex: 1,
    gap: 4,
  },
  name: {
    color: AppTheme.text,
    fontSize: 20,
    fontWeight: '700',
  },
  meta: {
    color: AppTheme.mutedText,
    fontSize: 13,
  },
  heatBadge: {
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
  },
  heatText: {
    fontSize: 14,
    fontWeight: '700',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  statusBadge: {
    borderRadius: 999,
    backgroundColor: AppTheme.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  statusText: {
    color: AppTheme.accent,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  notes: {
    color: AppTheme.text,
    fontSize: 14,
    lineHeight: 21,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    flex: 1,
  },
  tag: {
    borderRadius: 999,
    backgroundColor: 'rgba(148, 163, 184, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tagText: {
    color: AppTheme.mutedText,
    fontSize: 12,
    fontWeight: '600',
  },
});
