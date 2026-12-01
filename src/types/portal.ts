export type ViewId =
  | 'home'
  | 'about'
  | 'policy'
  | 'students'
  | 'results'
  | 'faq'
  | 'admin';

export type StudentTabId = 'survey' | 'concern' | 'suggest';

export type PolicyLang = 'ar' | 'fr' | 'en';

export type ConcernStatus = 'مستلم' | 'محوَّل' | 'قيد الدراسة' | 'معالَج';

export interface SurveyEntry {
  id: string;
  type: string;
  dept: string;
  lvl: string;
  spec: string;
  studentCardId: string;
  scores: number[];
  avg: number;
  note: string;
  date: string;
}

export interface ConcernEntry {
  num: string;
  type: string;
  dept: string;
  studentCardId: string;
  text: string;
  name?: string;
  status: ConcernStatus;
  adminNote?: string;
  date: string;
  updatedAt: string;
}

export interface PublicConcernTrack {
  num: string;
  type: string;
  dept: string;
  status: ConcernStatus;
  adminNote?: string;
  date: string;
  updatedAt: string;
}

export interface SuggestionEntry {
  id: string;
  area: string;
  text: string;
  from: string;
  date: string;
}

export interface SurveyBreakdownRow {
  type: string;
  percent: number;
  count: number;
}

export interface PublicStatsResponse {
  totalSurveys: number;
  totalConcerns: number;
  resolvedConcerns: number;
  overallSatisfaction: number | null;
  breakdown: SurveyBreakdownRow[];
}

export type SurveyInputMode = 'likert' | 'stars';

export interface SurveyTemplate {
  id: string;
  title: string;
  items: string[];
  mode: SurveyInputMode;
  enabled: boolean;
}

export interface ActiveSurveysResponse {
  surveys: SurveyTemplate[];
  enabledSurveys: string[];
}

export interface PolicyDocumentMeta {
  url: string;
  originalName: string;
  mimeType: string;
  updatedAt: string;
}

export interface PortalMeta {
  logoUrl: string | null;
  policyDocuments: Record<PolicyLang, PolicyDocumentMeta | null>;
}

export interface SyncEventPayload {
  scope:
    | 'connected'
    | 'all'
    | 'stats'
    | 'surveys'
    | 'templates'
    | 'concerns'
    | 'suggestions'
    | 'meta';
  savedAt: string;
}

export interface AdminDashboardResponse {
  stats: PublicStatsResponse;
  enabledSurveys: string[];
  surveyTemplates: SurveyTemplate[];
  surveys: SurveyEntry[];
  concerns: ConcernEntry[];
  suggestions: SuggestionEntry[];
  meta: PortalMeta;
  lastSavedAt?: string;
}
