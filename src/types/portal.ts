export type ReportType = 'lost' | 'found';

export type ItemStatus = 'open' | 'pending_claim' | 'returned';

export type ItemCategory =
  | 'Electronics'
  | 'Bags & Apparel'
  | 'Keys & IDs'
  | 'Bottles & Gear'
  | 'Books & Notes'
  | 'Accessories';

export type CampusBuilding =
  | 'Main Library'
  | 'Student Union'
  | 'Engineering Quad'
  | 'Science Center'
  | 'Recreation Hall'
  | 'North Dining Commons';

export interface ItemTimelineEvent {
  id: string;
  timestamp: string;
  actor: string;
  message: string;
  kind: 'reported' | 'claim' | 'sighting' | 'returned' | 'reopened';
}

export interface ClaimSubmission {
  id: string;
  claimantName: string;
  claimantEmail: string;
  studentId: string;
  verificationDetails: string;
  submittedAt: string;
}

export interface CampusItem {
  id: string;
  type: ReportType;
  status: ItemStatus;
  title: string;
  category: ItemCategory;
  building: CampusBuilding;
  locationDetail: string;
  dateEvent: string;
  reportedAt: string;
  description: string;
  distinguishingFeatures: string;
  reporterName: string;
  reporterEmail: string;
  pickupDesk: string;
  imageUrl?: string;
  isUserCreated?: boolean;
  claim?: ClaimSubmission;
  timeline: ItemTimelineEvent[];
}

export interface NewReportInput {
  type: ReportType;
  title: string;
  category: ItemCategory;
  building: CampusBuilding;
  locationDetail: string;
  dateEvent: string;
  description: string;
  distinguishingFeatures: string;
  reporterName: string;
  reporterEmail: string;
  imageUrl?: string;
}

export interface CampusDeskInfo {
  building: CampusBuilding;
  deskName: string;
  room: string;
  hours: string;
  phone: string;
}
