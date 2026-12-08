export type UserRole = 'researcher' | 'physician' | 'admin';

export type VerificationStatus = 'verified' | 'pending' | 'flagged';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  title: string;
  specialty: string;
  institution: string;
  country: string;
  orcid?: string;
  licenseNumber?: string;
  role: UserRole;
  verificationStatus: VerificationStatus;
  avatarUrl?: string;
  bio: string;
  publicationsCount: number;
  hIndex: number;
  createdAt: string;
}

export interface Publication {
  id: string;
  title: string;
  authors: string[];
  journal: string;
  year: number;
  specialty: string;
  studyType: 'Randomized Controlled Trial' | 'Cohort Study' | 'Meta-Analysis' | 'Clinical Guideline' | 'Surveillance Report';
  doi: string;
  pubmedUrl: string;
  abstract: string;
  keyFindings: string[];
  evidenceLevel: 'Level I' | 'Level II' | 'WHO/CDC Reference';
  citationCount: number;
  dataSourceLabel: string;
  moderationStatus: 'approved' | 'pending' | 'archived';
}

export interface Bookmark {
  id: string;
  userId: string;
  publicationId: string;
  collection: string;
  notes: string;
  createdAt: string;
}

export interface ClinicalCaseComment {
  id: string;
  caseId: string;
  authorId: string;
  authorName: string;
  authorSpecialty: string;
  authorInstitution: string;
  content: string;
  evidenceReference?: string;
  createdAt: string;
}

export interface ClinicalCase {
  id: string;
  title: string;
  specialty: string;
  ageBracket: string;
  sex: 'Female' | 'Male' | 'Unspecified';
  region: string;
  presentingSummary: string;
  diagnosticWorkup: string;
  clinicalQuestion: string;
  imageUrl?: string;
  imageCaption?: string;
  authorId: string;
  authorName: string;
  authorInstitution: string;
  consentConfirmed: boolean;
  deidentifiedConfirmed: boolean;
  moderationStatus: 'approved' | 'pending' | 'flagged';
  isDemonstrationData: boolean;
  createdAt: string;
  comments: ClinicalCaseComment[];
}

export interface ForumReply {
  id: string;
  authorId: string;
  authorName: string;
  authorSpecialty: string;
  content: string;
  createdAt: string;
}

export interface ForumThread {
  id: string;
  title: string;
  specialty: string;
  authorId: string;
  authorName: string;
  authorInstitution: string;
  body: string;
  moderationStatus: 'approved' | 'flagged';
  createdAt: string;
  replies: ForumReply[];
}

export interface CollaborationRequest {
  id: string;
  fromUserId: string;
  fromUserName: string;
  fromInstitution: string;
  toUserId: string;
  toUserName: string;
  projectTitle: string;
  message: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  category: 'Clinical Guidelines' | 'Medical Technology' | 'Latest Discoveries' | 'Educational Monograph';
  specialty: string;
  summary: string;
  fullText: string;
  sourceOrganization: string;
  sourceUrl: string;
  publishedDate: string;
  readTimeMinutes: number;
  imageUrl?: string;
}

export interface ConferenceEvent {
  id: string;
  title: string;
  organizer: string;
  specialty: string;
  location: string;
  format: 'In-Person' | 'Hybrid' | 'Virtual';
  startDate: string;
  endDate: string;
  cmeCredits: number;
  websiteUrl: string;
  description: string;
}

export interface CountryDiseaseStat {
  isoNumeric: string;
  isoAlpha3: string;
  countryName: string;
  whoRegion: 'EURO' | 'AMRO' | 'WPRO' | 'SEARO' | 'EMRO' | 'AFRO';
  respiratoryPositivityPct: number;
  amrResistanceIndex: number;
  vectorBornePer100k: number;
  cardiovascularMortalityPer100k: number;
  dataProvenance: 'WHO/CDC Reference Baseline' | 'Demonstration Surveillance Model';
  sourceAgency: string;
  lastUpdated: string;
  historicalTrend: Array<{
    year: string;
    respiratory: number;
    amr: number;
    vectorBorne: number;
    cardiovascular: number;
  }>;
  notes: string;
}

export interface PredictionInput {
  modelId: 'cvd_10yr' | 't2d_metabolic' | 'copd_exacerbation';
  age: number;
  sex: 'female' | 'male';
  systolicBp: number;
  totalCholesterolMgDl: number;
  hdlCholesterolMgDl: number;
  bmi: number;
  fastingGlucoseMgDl: number;
  fev1PercentPredicted: number;
  priorExacerbationsPerYear: number;
  smoker: boolean;
  hypertensionTreatment: boolean;
  familyHistoryMetabolic: boolean;
}

export interface FeatureContribution {
  feature: string;
  impactScore: number;
  direction: 'increases_risk' | 'reduces_risk' | 'baseline';
  observedValue: string;
}

export interface PredictionResult {
  modelId: string;
  modelName: string;
  cohortReference: string;
  riskPercent: number;
  confidenceInterval: [number, number];
  stratum: 'Low' | 'Moderate' | 'Elevated' | 'High Research Priority';
  populationPercentile: number;
  aucValidationScore: number;
  featureContributions: FeatureContribution[];
  calibrationCurve: Array<{
    decile: string;
    predictedPct: number;
    observedCohortPct: number;
  }>;
  limitations: string[];
  disclaimer: string;
  isDemonstrationModel: true;
}

export interface AIResearchSynthesis {
  query: string;
  modelUsed: string;
  executiveSummary: string;
  keyFindings: Array<{
    claim: string;
    evidenceGrade: string;
    citationRef: string;
  }>;
  researchGaps: string[];
  emergingTrends: string[];
  limitationsNote: string;
  matchedPublications: Publication[];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorEmail: string;
  actorRole: UserRole | 'anonymous';
  action: string;
  resource: string;
  complianceTag: 'AUTH' | 'PRIVACY_PHI_CHECK' | 'MODERATION' | 'CREDENTIALS' | 'AI_QUERY' | 'PREDICTION';
  outcome: 'SUCCESS' | 'BLOCKED';
}
