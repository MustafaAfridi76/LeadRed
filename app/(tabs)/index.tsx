import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { LeadCard } from '@/components/lead-card';
import { ScreenShell } from '@/components/screen-shell';
import { AppTheme, heatPresets, leadCategories } from '@/constants/app-theme';
import { auth, db } from '@/firebase/config';
import { useAuthSession } from '@/hooks/use-auth-session';
import { useUserLeads } from '@/hooks/use-user-leads';
import { calculateConversionRate, extractLeadTags, nextFollowUpDate, normalizePhone } from '@/lib/lead-utils';
import { LeadCategory } from '@/types/lead';

type AuthMode = 'sign-in' | 'sign-up';

export default function LeadsScreen() {
  const { user, loading: authLoading } = useAuthSession();
  const { leads, loading: leadsLoading, error: leadsError } = useUserLeads(user?.uid);

  const [authMode, setAuthMode] = useState<AuthMode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authPending, setAuthPending] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [addLeadVisible, setAddLeadVisible] = useState(false);
  const [createPending, setCreatePending] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [category, setCategory] = useState<LeadCategory>('mobility');
  const [heatScore, setHeatScore] = useState(70);

  const totalLeads = leads.length;
  const hotLeads = leads.filter((lead) => lead.heatScore >= 70 && lead.status !== 'closed').length;
  const closedLeads = leads.filter((lead) => lead.status === 'closed').length;
  const conversionRate = calculateConversionRate(totalLeads, closedLeads);

  const resetLeadForm = () => {
    setName('');
    setPhone('');
    setNotes('');
    setCategory('mobility');
    setHeatScore(70);
  };

  const handleAuth = async () => {
    if (!email.trim() || !password.trim()) {
      setAuthError('Email and password are required.');
      return;
    }

    setAuthPending(true);
    setAuthError(null);

    try {
      if (authMode === 'sign-up') {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Authentication failed.';
      setAuthError(message);
    } finally {
      setAuthPending(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not sign out.';
      Alert.alert('Sign-out failed', message);
    }
  };

  const handleCreateLead = async () => {
    if (!user) {
      Alert.alert('Sign in required', 'Create or sign into an account before saving leads.');
      return;
    }

    if (!name.trim() || !phone.trim()) {
      Alert.alert('Missing details', 'Name and phone are the only required fields for quick capture.');
      return;
    }

    setCreatePending(true);

    try {
      await addDoc(collection(db, 'leads'), {
        userId: user.uid,
        name: name.trim(),
        phone: normalizePhone(phone),
        category,
        notes: notes.trim(),
        heatScore,
        status: 'active',
        createdAt: serverTimestamp(),
        lastContactedAt: null,
        nextFollowUpAt: nextFollowUpDate(3),
        matchedOfferIds: [],
        tags: extractLeadTags(notes),
        lastGeneratedMessage: '',
      });

      resetLeadForm();
      setAddLeadVisible(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Lead could not be saved.';
      Alert.alert('Save failed', message);
    } finally {
      setCreatePending(false);
    }
  };

  const openLead = (id: string) => {
    router.push({ pathname: '/leads/[id]', params: { id } });
  };

  if (authLoading) {
    return (
      <ScreenShell>
        <View style={styles.heroCard}>
          <Text style={styles.heroTitle}>LeadRED</Text>
          <Text style={styles.heroSubtitle}>Loading your pipeline...</Text>
        </View>
        <View style={styles.centerCard}>
          <ActivityIndicator color={AppTheme.accent} size="large" />
        </View>
      </ScreenShell>
    );
  }

  return (
    <View style={styles.root}>
      <ScreenShell>
        <View style={styles.heroCard}>
          <Text style={styles.heroEyebrow}>Retail telecom follow-up stack</Text>
          <Text style={styles.heroTitle}>Close faster with less typing.</Text>
          <Text style={styles.heroSubtitle}>
            Capture leads fast, push follow-ups in one tap, and keep hot opportunities from dying in the queue.
          </Text>
        </View>

        {!user ? (
          <View style={styles.panel}>
            <Text style={styles.sectionTitle}>Authentication</Text>
            <Text style={styles.sectionBody}>
              Firestore is already live. Sign in here so new leads can be written under your user account.
            </Text>

            <View style={styles.authToggleRow}>
              <Pressable
                onPress={() => setAuthMode('sign-in')}
                style={[styles.toggleChip, authMode === 'sign-in' && styles.toggleChipActive]}>
                <Text style={[styles.toggleChipText, authMode === 'sign-in' && styles.toggleChipTextActive]}>
                  Sign in
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setAuthMode('sign-up')}
                style={[styles.toggleChip, authMode === 'sign-up' && styles.toggleChipActive]}>
                <Text style={[styles.toggleChipText, authMode === 'sign-up' && styles.toggleChipTextActive]}>
                  Create account
                </Text>
              </Pressable>
            </View>

            <TextInput
              autoCapitalize="none"
              keyboardType="email-address"
              onChangeText={setEmail}
              placeholder="you@leadred.com"
              placeholderTextColor={AppTheme.mutedText}
              style={styles.input}
              value={email}
            />
            <TextInput
              autoCapitalize="none"
              onChangeText={setPassword}
              placeholder="Password"
              placeholderTextColor={AppTheme.mutedText}
              secureTextEntry
              style={styles.input}
              value={password}
            />

            {authError ? <Text style={styles.errorText}>{authError}</Text> : null}

            <Pressable onPress={handleAuth} style={styles.primaryButton}>
              {authPending ? (
                <ActivityIndicator color={AppTheme.background} />
              ) : (
                <Text style={styles.primaryButtonText}>
                  {authMode === 'sign-up' ? 'Create account' : 'Sign in'}
                </Text>
              )}
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.panel}>
              <View style={styles.headerRow}>
                <View style={styles.headerTextBlock}>
                  <Text style={styles.sectionTitle}>Pipeline Overview</Text>
                  <Text style={styles.sectionBody}>{user.email ?? 'Signed in sales rep'}</Text>
                </View>

                <Pressable onPress={handleSignOut} style={styles.ghostButton}>
                  <Text style={styles.ghostButtonText}>Sign out</Text>
                </Pressable>
              </View>

              <View style={styles.statGrid}>
                <View style={styles.statCard}>
                  <Text style={styles.statLabel}>Leads</Text>
                  <Text style={styles.statValue}>{totalLeads}</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statLabel}>Hot</Text>
                  <Text style={styles.statValue}>{hotLeads}</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statLabel}>Conversion</Text>
                  <Text style={styles.statValue}>{conversionRate}%</Text>
                </View>
              </View>
            </View>

            <View style={styles.panel}>
              <View style={styles.headerRow}>
                <View style={styles.headerTextBlock}>
                  <Text style={styles.sectionTitle}>Your Leads</Text>
                  <Text style={styles.sectionBody}>Tap any lead to call, message, or update status.</Text>
                </View>

                <Pressable onPress={() => setAddLeadVisible(true)} style={styles.primaryPill}>
                  <Text style={styles.primaryPillText}>Add Lead</Text>
                </Pressable>
              </View>

              {leadsLoading ? <ActivityIndicator color={AppTheme.accent} /> : null}
              {leadsError ? <Text style={styles.errorText}>{leadsError}</Text> : null}

              {!leadsLoading && !leads.length ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyTitle}>No leads yet.</Text>
                  <Text style={styles.sectionBody}>
                    Use the add button to create your first lead and start filling the pipeline.
                  </Text>
                </View>
              ) : null}

              {leads.map((lead) => (
                <LeadCard key={lead.id} lead={lead} onPress={() => openLead(lead.id)} />
              ))}
            </View>
          </>
        )}
      </ScreenShell>

      {user ? (
        <Pressable onPress={() => setAddLeadVisible(true)} style={styles.fab}>
          <MaterialIcons color={AppTheme.background} name="add" size={28} />
        </Pressable>
      ) : null}

      <Modal animationType="slide" transparent visible={addLeadVisible} onRequestClose={() => setAddLeadVisible(false)}>
        <View style={styles.modalScrim}>
          <View style={styles.modalCard}>
            <View style={styles.headerRow}>
              <View style={styles.headerTextBlock}>
                <Text style={styles.sectionTitle}>Quick Add Lead</Text>
                <Text style={styles.sectionBody}>Capture the essentials first. Clean it up later.</Text>
              </View>

              <Pressable onPress={() => setAddLeadVisible(false)}>
                <MaterialIcons color={AppTheme.text} name="close" size={24} />
              </Pressable>
            </View>

            <TextInput
              onChangeText={setName}
              placeholder="Customer name"
              placeholderTextColor={AppTheme.mutedText}
              style={styles.input}
              value={name}
            />
            <TextInput
              keyboardType="phone-pad"
              onChangeText={setPhone}
              placeholder="Phone number"
              placeholderTextColor={AppTheme.mutedText}
              style={styles.input}
              value={phone}
            />

            <View style={styles.categoryWrap}>
              {leadCategories.map((option) => (
                <Pressable
                  key={option.value}
                  onPress={() => setCategory(option.value)}
                  style={[styles.choiceChip, category === option.value && styles.choiceChipActive]}>
                  <Text style={[styles.choiceChipText, category === option.value && styles.choiceChipTextActive]}>
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <TextInput
              multiline
              onChangeText={setNotes}
              placeholder="Context, objections, deal breakers, gift card mention, roaming, anything useful..."
              placeholderTextColor={AppTheme.mutedText}
              style={[styles.input, styles.notesInput]}
              textAlignVertical="top"
              value={notes}
            />

            <View style={styles.heatRow}>
              <Text style={styles.sectionBody}>Heat score</Text>
              <View style={styles.categoryWrap}>
                {heatPresets.map((value) => (
                  <Pressable
                    key={value}
                    onPress={() => setHeatScore(value)}
                    style={[styles.choiceChip, heatScore === value && styles.choiceChipActive]}>
                    <Text style={[styles.choiceChipText, heatScore === value && styles.choiceChipTextActive]}>
                      {value}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <Pressable onPress={handleCreateLead} style={styles.primaryButton}>
              {createPending ? (
                <ActivityIndicator color={AppTheme.background} />
              ) : (
                <Text style={styles.primaryButtonText}>Save lead</Text>
              )}
            </Pressable>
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
  heroCard: {
    gap: 10,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: AppTheme.panelStrong,
    padding: 24,
  },
  heroEyebrow: {
    color: AppTheme.accent,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.3,
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: AppTheme.text,
    fontSize: 34,
    fontWeight: '800',
    lineHeight: 38,
  },
  heroSubtitle: {
    color: AppTheme.mutedText,
    fontSize: 16,
    lineHeight: 24,
  },
  centerCard: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: AppTheme.panel,
    padding: 32,
    minHeight: 180,
  },
  panel: {
    gap: 16,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: AppTheme.panel,
    padding: 20,
  },
  sectionTitle: {
    color: AppTheme.text,
    fontSize: 24,
    fontWeight: '800',
  },
  sectionBody: {
    color: AppTheme.mutedText,
    fontSize: 15,
    lineHeight: 22,
  },
  authToggleRow: {
    flexDirection: 'row',
    gap: 10,
  },
  toggleChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  toggleChipActive: {
    borderColor: AppTheme.accent,
    backgroundColor: AppTheme.accentSoft,
  },
  toggleChipText: {
    color: AppTheme.mutedText,
    fontWeight: '700',
  },
  toggleChipTextActive: {
    color: AppTheme.accent,
  },
  input: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: 'rgba(10, 16, 31, 0.94)',
    color: AppTheme.text,
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  notesInput: {
    minHeight: 120,
  },
  errorText: {
    color: AppTheme.danger,
    fontSize: 14,
    lineHeight: 20,
  },
  primaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: AppTheme.accent,
    minHeight: 54,
    paddingHorizontal: 18,
  },
  primaryButtonText: {
    color: AppTheme.background,
    fontSize: 16,
    fontWeight: '800',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTextBlock: {
    flex: 1,
    gap: 4,
  },
  ghostButton: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: AppTheme.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  ghostButtonText: {
    color: AppTheme.text,
    fontWeight: '700',
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    minWidth: 100,
    flex: 1,
    borderRadius: 22,
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
    padding: 16,
    gap: 8,
  },
  statLabel: {
    color: AppTheme.mutedText,
    fontSize: 13,
    textTransform: 'uppercase',
  },
  statValue: {
    color: AppTheme.text,
    fontSize: 28,
    fontWeight: '800',
  },
  primaryPill: {
    borderRadius: 999,
    backgroundColor: AppTheme.accent,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  primaryPillText: {
    color: AppTheme.background,
    fontWeight: '800',
  },
  emptyState: {
    gap: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: 'rgba(10, 16, 31, 0.72)',
    padding: 18,
  },
  emptyTitle: {
    color: AppTheme.text,
    fontSize: 18,
    fontWeight: '700',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 32,
    width: 64,
    height: 64,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AppTheme.accent,
    shadowColor: AppTheme.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 20,
    elevation: 8,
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
    paddingBottom: 36,
  },
  categoryWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  choiceChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: AppTheme.border,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  choiceChipActive: {
    borderColor: AppTheme.accent,
    backgroundColor: AppTheme.accentSoft,
  },
  choiceChipText: {
    color: AppTheme.mutedText,
    fontWeight: '700',
  },
  choiceChipTextActive: {
    color: AppTheme.accent,
  },
  heatRow: {
    gap: 10,
  },
});
