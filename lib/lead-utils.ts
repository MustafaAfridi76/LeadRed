import { AppTheme } from '@/constants/app-theme';
import { LeadRecord, LeadStatus } from '@/types/lead';

const TAG_PATTERNS: Array<{ tag: string; words: string[] }> = [
  { tag: 'price', words: ['price', 'cheap', 'discount', 'cost', 'expensive'] },
  { tag: 'gift_card', words: ['gift card', 'giftcard', 'bonus'] },
  { tag: 'roaming', words: ['roaming', 'travel', 'international'] },
  { tag: 'activation_fee', words: ['activation fee', 'setup fee', 'fee waived'] },
  { tag: 'family', words: ['family', 'kids', 'spouse'] },
  { tag: 'business', words: ['business', 'work', 'company'] },
  { tag: 'upgrade', words: ['upgrade', 'renewal', 'switch'] },
];

export function extractLeadTags(notes: string) {
  const text = notes.toLowerCase();

  return TAG_PATTERNS.filter(({ words }) => words.some((word) => text.includes(word))).map(
    ({ tag }) => tag
  );
}

export function normalizePhone(phone: string) {
  const digits = phone.replace(/\D/g, '');

  if (digits.length === 11 && digits.startsWith('1')) {
    return `+${digits}`;
  }

  if (digits.length === 10) {
    return `+1${digits}`;
  }

  return phone.trim();
}

export function formatPhoneDisplay(phone: string) {
  const digits = phone.replace(/\D/g, '').slice(-10);

  if (digits.length !== 10) {
    return phone;
  }

  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export function getHeatColor(heatScore: number) {
  if (heatScore >= 75) {
    return AppTheme.danger;
  }

  if (heatScore >= 45) {
    return AppTheme.warning;
  }

  return AppTheme.cold;
}

export function getStatusLabel(status: LeadStatus) {
  return status.replace('_', ' ');
}

function isDateLike(value: unknown): value is { toDate: () => Date } {
  return !!value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function';
}

export function formatTimestamp(value?: Date | { toDate: () => Date } | null) {
  if (!value) {
    return 'Not set';
  }

  const date = isDateLike(value) ? value.toDate() : value;

  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function nextFollowUpDate(days = 3) {
  const next = new Date();
  next.setDate(next.getDate() + days);
  return next;
}

export function buildLeadMessage(lead: LeadRecord) {
  const firstName = lead.name.trim().split(' ')[0] || 'there';
  const context = `Hey ${firstName}, it's LeadRED following up about the ${lead.category} options you checked out.`;

  let value = 'I can line up a cleaner quote if you still want to compare the best fit.';

  if (lead.tags.includes('gift_card')) {
    value = 'There is a bonus offer in play right now that makes the deal better than when you came in.';
  } else if (lead.tags.includes('price')) {
    value = 'I can usually tighten up the monthly price if budget was the main thing holding you back.';
  } else if (lead.tags.includes('roaming')) {
    value = 'I found an option that is much friendlier for roaming and travel than the standard setup.';
  } else if (lead.matchedOfferIds.length > 0) {
    value = 'A fresh offer landed that matches what you were looking for.';
  }

  const cta =
    lead.status === 'followed_up'
      ? 'If you want me to hold the details, just text me back.'
      : 'If you want the details, text me back and I will send the best option over.';

  return `${context} ${value} ${cta}`;
}

export function calculateConversionRate(total: number, closed: number) {
  if (!total) {
    return 0;
  }

  return Math.round((closed / total) * 100);
}

export function createdAtMillis(lead: LeadRecord) {
  const raw = lead.createdAt;

  if (!raw) {
    return 0;
  }

  if ('toDate' in raw && typeof raw.toDate === 'function') {
    return raw.toDate().getTime();
  }

  return 0;
}

export function sortLeadsNewestFirst(leads: LeadRecord[]) {
  return [...leads].sort((a, b) => createdAtMillis(b) - createdAtMillis(a));
}
