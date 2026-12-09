export const ITEM_CATEGORIES = [
  'ID Card',
  'Books',
  'Electronics',
  'Accessories',
  'Bags',
  'Keys',
  'Other',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export type ReportType = 'lost' | 'found';
export type ItemStatus = 'active' | 'recovered';
export type ClaimStatus = 'Pending' | 'Approved' | 'Rejected';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ItemReport {
  id: string;
  ownerId: string;
  ownerName: string;
  itemName: string;
  category: ItemCategory;
  description: string;
  colour: string;
  location: string;
  date: string; // YYYY-MM-DD
  reportType: ReportType;
  imageUrl: string;
  status: ItemStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ClaimRequest {
  id: string;
  itemId: string;
  itemName: string;
  itemOwnerId: string;
  claimantId: string;
  claimantName: string;
  proofMessage: string;
  contactNote: string;
  status: ClaimStatus;
  ownerResponseNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface MatchSuggestion {
  sourceItem: ItemReport;
  candidateItem: ItemReport;
  score: number; // 0 - 100
  reasons: string[];
}

export type AppPage =
  | 'home'
  | 'browse'
  | 'report-lost'
  | 'report-found'
  | 'dashboard'
  | 'auth'
  | 'about'
  | 'contact'
  | 'privacy';
