import { LeadCategory, LeadStatus } from '@/types/lead';

export const AppTheme = {
  background: '#0a0f1d',
  backgroundAlt: '#101827',
  panel: 'rgba(15, 23, 42, 0.82)',
  panelStrong: 'rgba(10, 16, 31, 0.94)',
  border: 'rgba(148, 163, 184, 0.16)',
  text: '#f8fafc',
  mutedText: '#94a3b8',
  accent: '#38bdf8',
  accentStrong: '#0ea5e9',
  accentSoft: 'rgba(56, 189, 248, 0.14)',
  success: '#34d399',
  warning: '#fbbf24',
  danger: '#fb7185',
  cold: '#94a3b8',
  shadow: '#020617',
} as const;

export const leadCategories: Array<{ label: string; value: LeadCategory }> = [
  { label: 'Mobility', value: 'mobility' },
  { label: 'Internet', value: 'internet' },
  { label: 'TV', value: 'tv' },
  { label: 'Home', value: 'home' },
  { label: 'Bundle', value: 'bundle' },
];

export const leadStatuses: Array<{ label: string; value: LeadStatus }> = [
  { label: 'Active', value: 'active' },
  { label: 'Followed up', value: 'followed_up' },
  { label: 'Closed', value: 'closed' },
  { label: 'Killed', value: 'killed' },
];

export const heatPresets = [20, 45, 70, 95];
