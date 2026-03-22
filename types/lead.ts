import type { Timestamp } from 'firebase/firestore';

export type LeadStatus = 'active' | 'followed_up' | 'closed' | 'killed';
export type LeadCategory = 'mobility' | 'internet' | 'tv' | 'home' | 'bundle';

export type LeadRecord = {
  id: string;
  userId: string;
  name: string;
  phone: string;
  category: LeadCategory;
  notes: string;
  heatScore: number;
  status: LeadStatus;
  createdAt?: Timestamp | null;
  lastContactedAt?: Timestamp | null;
  nextFollowUpAt?: Timestamp | Date | null;
  matchedOfferIds: string[];
  tags: string[];
  lastGeneratedMessage: string;
};

export type LeadInput = Omit<LeadRecord, 'id' | 'createdAt' | 'lastContactedAt' | 'nextFollowUpAt'> & {
  nextFollowUpAt?: Date | null;
};
