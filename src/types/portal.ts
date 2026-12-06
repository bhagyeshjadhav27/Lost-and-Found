export type ReportType = 'lost' | 'found';

export type ItemStatus = 'open' | 'pending_claim' | 'returned';

export type ItemCategory =
  | 'Electronics'
  | 'Bags & Apparel'
  | 'Keys & IDs'
  | 'Bottles & Gear'
  | 'Books & Notes'
  | 'Accessories';

export type CampusBuilding = 'Library';

export interface ItemTimelineEvent {
  id: string;
  authorId: string;
  timestamp: string;
  actor: string;
  message: string;
  kind: 'reported' | 'claim' | 'sighting' | 'returned' | 'reopened';
}

export interface ClaimSubmission {
  id: string;
  claimantId: string;
  claimantName: string;
  claimantEmail: string;
  studentId: string;
  verificationDetails: string;
  submittedAt: string;
}

export interface CampusItem {
  id: string;
  userId: string;
  itemName: string;
  category: ItemCategory;
  description: string;
  type: ReportType;
  location: CampusBuilding;
  locationDetail: string;
  distinguishingFeatures: string;
  date: string;
  imageUrl: string;
  status: ItemStatus;
  pickupDesk: string;
  reporterDisplayName: string;
  createdAt: string;
  updatedAt: string;
}

export interface NewReportInput {
  type: ReportType;
  itemName: string;
  category: ItemCategory;
  location: CampusBuilding;
  locationDetail: string;
  date: string;
  description: string;
  distinguishingFeatures: string;
  reporterDisplayName: string;
  imageUrl?: string;
}

export interface UpdateReportInput {
  itemName: string;
  category: ItemCategory;
  location: CampusBuilding;
  locationDetail: string;
  date: string;
  description: string;
  distinguishingFeatures: string;
  imageUrl?: string;
  status?: ItemStatus;
}

export type MatchSuggestionStatus = 'suggested' | 'confirmed' | 'dismissed';

export interface MatchSuggestion {
  id: string;
  lostItemId: string;
  foundItemId: string;
  lostUserId: string;
  foundUserId: string;
  lostItemName: string;
  foundItemName: string;
  confidenceScore: number;
  matchReason: string;
  status: MatchSuggestionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface MatchNotification {
  id: string;
  notificationUserId: string;
  senderUserId: string;
  lostItemId: string;
  foundItemId: string;
  relatedItemId: string;
  title: string;
  message: string;
  confidenceScore: number;
  isRead: boolean;
  createdAt: string;
}

export type AdminModerationAction =
  | 'mark_returned'
  | 'reopen_item'
  | 'delete_item'
  | 'dismiss_claim';

export interface AdminAuditLog {
  id: string;
  adminUid: string;
  adminEmail: string;
  action: AdminModerationAction;
  targetItemId: string;
  reason: string;
  createdAt: string;
}

export interface CampusDeskInfo {
  building: string;
  deskName: string;
  room: string;
  hours: string;
  phone: string;
}
