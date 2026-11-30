export type CivicCategory =
  | 'Roads and potholes'
  | 'Waste management'
  | 'Water supply and drainage'
  | 'Streetlights'
  | 'Public safety'
  | 'Sanitation'
  | 'Other civic issues';

export const CIVIC_CATEGORIES: CivicCategory[] = [
  'Roads and potholes',
  'Waste management',
  'Water supply and drainage',
  'Streetlights',
  'Public safety',
  'Sanitation',
  'Other civic issues',
];

export type UrgencyLevel = 'Low' | 'Medium' | 'High' | 'Critical';
export type PriorityLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export type IncidentStatus =
  | 'Reported'
  | 'Under review'
  | 'Assigned'
  | 'In progress'
  | 'Resolved'
  | 'Reopened';

export const INCIDENT_STATUSES: IncidentStatus[] = [
  'Reported',
  'Under review',
  'Assigned',
  'In progress',
  'Resolved',
  'Reopened',
];

export type FeedbackOutcome = 'Actually fixed' | 'Partially fixed' | 'Not fixed';

export type NavRoute =
  | 'command'
  | 'signals'
  | 'fusion'
  | 'risk'
  | 'resolution'
  | 'memory'
  | 'voice'
  | 'analytics';

export type UserRole =
  | 'Municipal Administrator'
  | 'Civic Operations Manager'
  | 'Field Resolution Officer'
  | 'Citizen View';

export interface CitizenReport {
  id: string;
  title: string;
  description: string;
  category: CivicCategory;
  locality: string;
  urgency: UrgencyLevel;
  createdAt: string;
  reporterLabel: string;
  imageDataUrl?: string;
  imageCaption?: string;
  status: 'Inbox' | 'Merged' | 'Standalone Incident';
  linkedIncidentId?: string;
  aiSummary?: string;
  isSignatureDemo?: boolean;
}

export interface FusionGroup {
  id: string;
  reportIds: string[];
  category: CivicCategory;
  locality: string;
  suggestedTitle: string;
  suggestedDescription: string;
  confidence: number;
  matchingEvidence: string[];
  status: 'Pending Review' | 'Approved' | 'Rejected';
  consolidatedIncidentId?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  aiExplanation?: string;
}

export interface RiskBreakdown {
  categoryScore: number;
  urgencyScore: number;
  corroborationScore: number;
  contextScore: number;
}

export interface RiskAssessment {
  score: number;
  priority: PriorityLevel;
  autoPriority: PriorityLevel;
  breakdown: RiskBreakdown;
  reasons: string[];
  suggestedResponseTime: string;
  recommendedDepartment: string;
  explanation: string;
  aiExplanation?: string;
  overrideReason?: string;
  overriddenBy?: string;
  overriddenAt?: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  completed: boolean;
}

export interface WorkOrder {
  id: string;
  incidentId: string;
  department: string;
  assignedTeam: string;
  assignedOfficer: string;
  responseDeadline: string;
  actionChecklist: ChecklistItem[];
  resolutionNotes: string;
  aiDraftBrief?: string;
}

export interface ConsolidatedIncident {
  id: string;
  title: string;
  description: string;
  category: CivicCategory;
  locality: string;
  status: IncidentStatus;
  sourceReportIds: string[];
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  risk: RiskAssessment;
  workOrder?: WorkOrder;
  auditTrail: AuditEntry[];
  evidenceThumbnails: { reportId: string; caption: string; imageDataUrl?: string }[];
  followUpFlagged?: boolean;
}

export interface HistoricalIncident {
  id: string;
  title: string;
  category: CivicCategory;
  locality: string;
  reportedAt: string;
  resolvedAt: string;
  department: string;
  resolutionSummary: string;
}

export interface RecurrenceTimelineNode {
  date: string;
  recordId: string;
  recordType: 'Historical Resolved' | 'Active Incident' | 'Connected Signal';
  category: CivicCategory;
  title: string;
  status: string;
}

export interface CivicMemoryPattern {
  id: string;
  label: 'Possible recurring pattern — investigation recommended.';
  locality: string;
  primaryCategory: CivicCategory;
  linkedHistoricalIds: string[];
  linkedIncidentIds: string[];
  connectedCategories: CivicCategory[];
  timeline: RecurrenceTimelineNode[];
  patternSummary: string;
  investigationRecommendation: string;
  preventiveMaintenanceSuggestion: string;
  aiSummary?: string;
}

export interface CivicVoiceFeedback {
  id: string;
  incidentId: string;
  incidentTitle: string;
  department: string;
  locality: string;
  outcome: FeedbackOutcome;
  timelinessRating: number;
  satisfactionRating: number;
  comment: string;
  submittedAt: string;
  citizenAlias: string;
}

export interface CivicVoiceBaselineDept {
  department: string;
  locality: string;
  officiallyResolved: number;
  actuallyFixed: number;
  partiallyFixed: number;
  notFixed: number;
}

export interface FusionAuditRecord {
  id: string;
  fusionGroupId: string;
  decision: 'Approved' | 'Rejected';
  preservedReportIds: string[];
  resultingIncidentId?: string;
  decidedBy: string;
  decidedAt: string;
  note: string;
}

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  route: NavRoute;
  timestamp: string;
  read: boolean;
}

export interface NagarikState {
  reports: CitizenReport[];
  fusionGroups: FusionGroup[];
  fusionAudit: FusionAuditRecord[];
  incidents: ConsolidatedIncident[];
  historicalIncidents: HistoricalIncident[];
  feedbacks: CivicVoiceFeedback[];
  baselineVoiceStats: CivicVoiceBaselineDept[];
  notifications: AppNotification[];
  activeRole: UserRole;
  lastGovernanceReport?: string;
}
