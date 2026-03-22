import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Linking from 'expo-linking';

import { ScreenShell } from '@/components/screen-shell';
import { AppTheme } from '@/constants/app-theme';
import { db } from '@/firebase/config';
import { useAuthSession } from '@/hooks/use-auth-session';
import { buildLeadMessage, formatPhoneDisplay, formatTimestamp, getHeatColor, nextFollowUpDate } from '@/lib/lead-utils';
import { LeadRecord, LeadStatus } from '@/types/lead';

export default function LeadDetailScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const leadId = Array.isArray(params.id) ? params.id[0] : params.id;

  const { user, loading: authLoading } = useAuthSession();
  const [lead, setLead] = useState<LeadRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [messageVisible, setMessageVisible] = useState(false);
  const [messageDraft, setMessageDraft] = useState('');
  const [actionPending, setActionPending] = useState(false);

  useEffect(() => {
    if (!leadId || !user) {
      setLoading(false);
      return;
    }

    const leadRef = doc(db, 'leads', leadId);

    return onSnapshot(
      leadRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          setLead(null);
          setError('This lead does not exist anymore.');
          setLoading(false);
          return;
        }

        const nextLead = {
          id: snapshot.id,
          ...(snapshot.data() as Omit<LeadRecord, 'id'>),
        };

        setLead(nextLead);
        setMessageDraft(nextLead.lastGeneratedMessage || buildLeadMessage(nextLead));
        setError(null);
        setLoading(false);
      },
      (nextError) => {
        setError(nextError.message);
        setLoading(false);
      }
    );
  }, [leadId, user]);

  const handleCall = async () => {
    if (!lead) {
      return;
    }

    await Linking.openURL(`tel:${lead.phone}`);
  };

  const handleGenerateMessage = async () => {
    if (!lead) {
      return;
    }

    const nextMessage = buildLeadMessage(lead);
    setMessageDraft(nextMessage);

    try {
      await updateDoc(doc(db, 'leads', lead.id), {
        lastGeneratedMessage: nextMessage,
      });
    } catch (nextError) {
      const message = nextError instanceof Error ? nextError.message : 'Message could not be saved.';
      Alert.alert('Message save failed', message);
    }
  };

  const handleSendSms = async () => {
    if (!lead) {
      return;
    }

    const separator = Platform.OS === 'ios' ? '&' : '?';

    try {
      await updateDoc(doc(db, 'leads', lead.id), {
        lastGeneratedMessage: messageDraft,
        lastContactedAt: serverTimestamp(),
      });

      await Linking.openURL(`sms:${lead.phone}${separator}body=${encodeURIComponent(messageDraft)}`);
      setMessageVisible(false);
    } catch (nextError) {
      const message = nextError instanceof Error ? nextError.message : 'SMS action failed.';
      Alert.alert('SMS failed', message);
    }
  };

  const handleStatusUpdate = async (status: LeadStatus) => {
    if (!lead) {
      return;
    }

    setActionPending(true);

    try {
      await updateDoc(doc(db, 'leads', lead.id), {
        status,
        lastContactedAt: status === 'followed_up' ? serverTimestamp() : lead.lastContactedAt ?? null,
        nextFollowUpAt: status === 'followed_up' ? nextFollowUpDate(3) : lead.nextFollowUpAt ?? null,
      });
    } catch (nextError) {
      const message = nextError instanceof Error ? nextError.message : 'Status update failed.';
      Alert.alert('Update failed', message);
    } finally {
      setActionPending(false);
    }
  };

  if (authLoading || loading) {
    return (
      <ScreenShell>
        <View style={styles.centerCard}>
          <ActivityIndicator color={AppTheme.accent} size="large" />
        </View>
      </ScreenShell>
    );
  }

  if (!user) {
    return (
      <ScreenShell>
        <View style={styles.centerCard}>
          <Text style={styles.title}>Sign in first</Text>
          <Text style={styles.body}>Go back to the Leads tab and authenticate before opening lead detail screens.</Text>
        </View>
      </ScreenShell>
    );
  }

  if (error || !lead) {
    return (
      <ScreenShell>
        <View style={styles.centerCard}>
          <Text style={styles.title}>Lead unavailable</Text>
          <Text style={styles.errorText}>{error ?? 'This lead could not be loaded.'}</Text>
          <Pressable onPress={() => router.back()} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Go back</Text>
          </Pressable>
        </View>
      </ScreenShell>
    );
  }

  return (
    <View style={styles.root}>
      <ScreenShell>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.iconButton}>
            <MaterialIcons color={AppTheme.text} name="arrow-back" size={20} />
          </Pressable>
          <Pressable onPress={handleCall} style={styles.callButton}>
            <MaterialIcons color={AppTheme.background} name="call" size={18} />
            <Text style={styles.callButtonText}>Call</Text>
          </Pressable>
        </View>

        <View style={styles.heroCard}>
          <View style={styles.leadHeader}>
            <View style={styles.leadIdentity}>
              <Text style={styles.title}>{lead.name}</Text>
              <Text style={styles.body}>
                {formatPhoneDisplay(lead.phone)} · {lead.category}
              </Text>
            </View>

            <View style={[styles.heatBadge, { borderColor: getHeatColor(lead.heatScore) }]}>
              <Text style={[styles.heatText, { color: getHeatColor(lead.heatScore) }]}>{lead.heatScore}</Text>
            </View>
          </View>

          <View style={styles.quickActions}>
            <Pressable onPress={() => setMessageVisible(true)} style={styles.primaryAction}>
              <MaterialIcons color={AppTheme.background} name="sms" size={18} />
              <Text style={styles.primaryActionText}>Message</Text>
            </Pressable>
            <Pressable
              onPress={() => handleStatusUpdate('followed_up')}
              style={[styles.secondaryAction, actionPending && styles.disabledAction]}>
              <Text style={styles.secondaryActionText}>Follow up</Text>
            </Pressable>
            <Pressable
              onPress={() => handleStatusUpdate('closed')}
              style={[styles.secondaryAction, actionPending && styles.disabledAction]}>
              <Text style={styles.secondaryActionText}>Closed</Text>
            </Pressable>
            <Pressable
              onPress={() => handleStatusUpdate('killed')}
              style={[styles.secondaryAction, actionPending && styles.disabledAction]}>
              <Text style={styles.secondaryActionText}>Kill</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.panel}>
          <Text style={styles.sectionTitle}>Notes</Text>
          <Text style={styles.body}>{lead.notes || 'No notes added yet.'}</Text>
        </View>

        <View style={styles.panel}>
          <Text style={styles.sectionTitle}>Tags</Text>
          <View style={styles.tagWrap}>
            {lead.tags.length ? (
              lead.tags.map((tag) => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagText}>{tag}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.body}>No extracted tags yet.</Text>
            )}
          </View>
        </View>

        <View style={styles.panel}>
          <Text style={styles.sectionTitle}>Timeline</Text>
          <View style={styles.timelineRow}>
            <Text style={styles.timelineLabel}>Created</Text>
            <Text style={styles.timelineValue}>{formatTimestamp(lead.createdAt ?? null)}</Text>
          </View>
          <View style={styles.timelineRow}>
            <Text style={styles.timelineLabel}>Last contacted</Text>
            <Text style={styles.timelineValue}>{formatTimestamp(lead.lastContactedAt ?? null)}</Text>
          </View>
          <View style={styles.timelineRow}>
            <Text style={styles.timelineLabel}>Next follow-up</Text>
            <Text style={styles.timelineValue}>{formatTimestamp(lead.nextFollowUpAt ?? null)}</Text>
          </View>
          <View style={styles.timelineRow}>
            <Text style={styles.timelineLabel}>Matched offers</Text>
            <Text style={styles.timelineValue}>{lead.matchedOfferIds.length}</Text>
          </View>
        </View>
      </ScreenShell>

      <Modal animationType="slide" transparent visible={messageVisible} onRequestClose={() => setMessageVisible(false)}>
        <View style={styles.modalScrim}>
          <View style={styles.modalCard}>
            <View style={styles.headerRow}>
              <Text style={styles.sectionTitle}>Follow-up Message</Text>
              <Pressable onPress={() => setMessageVisible(false)}>
                <MaterialIcons color={AppTheme.text} name="close" size={24} />
              </Pressable>
            </View>

            <Text style={styles.body}>Generate a short human text, tweak it, then fire it into the native SMS app.</Text>

            <TextInput
              multiline
              onChangeText={setMessageDraft}
              placeholder="Message draft"
              placeholderTextColor={AppTheme.mutedText}
              style={styles.messageInput}
              textAlignVertical="top"
              value={messageDraft}
            />

            <View style={styles.modalActionRow}>
              <Pressable onPress={handleGenerateMessage} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Generate</Text>
              </Pressable>
              <Pressable onPress={handleSendSms} style={styles.primaryAction}>
                <MaterialIcons color={AppTheme.background} name="send" size={18} />
                <Text style={styles.primaryActionText}>Send SMS</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: AppTheme.background,
  },
  centerCard: {
    gap: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: AppTheme.panel,
    padding: 28,
    minHeight: 220,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  iconButton: {
    width: 46,
    height: 46,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: AppTheme.panel,
  },
  callButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    backgroundColor: AppTheme.success,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  callButtonText: {
    color: AppTheme.background,
    fontWeight: '800',
  },
  heroCard: {
    gap: 16,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: AppTheme.panelStrong,
    padding: 22,
  },
  leadHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 14,
  },
  leadIdentity: {
    flex: 1,
    gap: 4,
  },
  title: {
    color: AppTheme.text,
    fontSize: 30,
    fontWeight: '800',
  },
  body: {
    color: AppTheme.mutedText,
    fontSize: 15,
    lineHeight: 22,
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  primaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 18,
    backgroundColor: AppTheme.accent,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  primaryActionText: {
    color: AppTheme.background,
    fontWeight: '800',
  },
  secondaryAction: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  secondaryActionText: {
    color: AppTheme.text,
    fontWeight: '700',
  },
  disabledAction: {
    opacity: 0.6,
  },
  panel: {
    gap: 14,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: AppTheme.panel,
    padding: 20,
  },
  sectionTitle: {
    color: AppTheme.text,
    fontSize: 22,
    fontWeight: '800',
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tag: {
    borderRadius: 999,
    backgroundColor: AppTheme.accentSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  tagText: {
    color: AppTheme.accent,
    fontWeight: '700',
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  timelineLabel: {
    color: AppTheme.mutedText,
    fontSize: 14,
  },
  timelineValue: {
    color: AppTheme.text,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'right',
    flex: 1,
  },
  heatBadge: {
    minWidth: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
  },
  heatText: {
    fontSize: 16,
    fontWeight: '800',
  },
  errorText: {
    color: AppTheme.danger,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  secondaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    minHeight: 52,
    paddingHorizontal: 16,
  },
  secondaryButtonText: {
    color: AppTheme.text,
    fontWeight: '700',
  },
  modalScrim: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(2, 6, 23, 0.76)',
  },
  modalCard: {
    gap: 16,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: AppTheme.backgroundAlt,
    padding: 20,
    paddingBottom: 34,
  },
  messageInput: {
    minHeight: 140,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: 'rgba(10, 16, 31, 0.94)',
    color: AppTheme.text,
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  modalActionRow: {
    flexDirection: 'row',
    gap: 12,
  },
});
