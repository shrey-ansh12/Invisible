export type DayOption =
  | "mon"
  | "tue"
  | "wed"
  | "thu"
  | "fri"
  | "sat"
  | "sun"
  | "weekdays"
  | "weekends";

export type TimeSlotOption = "morning" | "afternoon" | "evening" | "flexible";

export interface AvailabilityPreference {
  days: DayOption[];
  time_slots: TimeSlotOption[];
}

export interface UserResponse {
  id: number;
  email: string;
  username: string;
  is_active: boolean;
  is_admin: boolean;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface ProfileUpdate {
  display_name?: string | null;
  bio?: string | null;
  interests?: string | null;
  city?: string | null;
  availability?: AvailabilityPreference | null;
}

export interface ProfileResponse {
  id: number;
  display_name: string | null;
  bio: string | null;
  interests: string | null;
  city: string | null;
  availability: AvailabilityPreference | null;
}

export interface CheckInCreate {
  mood?: string | null;
  interests?: string | null;
  connection_need?: string | null;
  is_private?: boolean | null;
}

export interface CheckInResponse {
  id: number;
  mood: string | null;
  interests: string | null;
  connection_need: string | null;
  is_private: boolean;
}

export interface SupportRequestCreate {
  category?: string | null;
  description: string;
  city?: string | null;
  is_anonymous: boolean;
}

export interface SupportRequestResponse {
  id: number;
  category: string | null;
  description: string;
  city: string | null;
  is_anonymous: boolean;
  status: string;
  fulfillment_note?: string | null;
  user_confirmed_fulfillment?: boolean;
}

export interface CommunityCreate {
  name: string;
  description?: string | null;
  category?: string | null;
  city?: string | null;
  availability?: AvailabilityPreference | null;
}

export interface CommunityResponse {
  id: number;
  name: string;
  description: string | null;
  category: string | null;
  city: string | null;
  availability: AvailabilityPreference | null;
  created_by: number | null;
  is_active: boolean;
}

export interface MembershipResponse {
  id: number;
  user_id: number;
  community_id: number;
  status: string;
  joined_at: string;
  left_at: string | null;
}

export interface CommunitySummary {
  id: number;
  name: string;
  category: string | null;
  city: string | null;
  is_active: boolean;
}

export interface CommunityMemberView {
  membership_id: number;
  user_id: number;
  username: string;
  display_name: string | null;
  status: string;
  joined_at: string;
  left_at: string | null;
}

export interface MyMembershipResponse {
  id: number;
  community_id: number;
  status: string;
  joined_at: string;
  left_at: string | null;
  community: CommunitySummary;
}

export type ResourceSourceType = "external_public" | "invisible_curated";
export type VerificationStatus = "verified" | "partial" | "needs_verification";

export interface ResourceResponse {
  id: number;
  name: string;
  description: string | null;
  category: string | null;
  city: string | null;
  address: string | null;
  contact_info: string | null;
  website: string | null;
  external_slug?: string | null;
  source_type?: ResourceSourceType | string;
  organization_kind?: string | null;
  source_url?: string | null;
  volunteer_info?: string | null;
  state_region?: string | null;
  country?: string | null;
  verification_status?: VerificationStatus | string;
  verified_at?: string | null;
  is_official_partner?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  created_by: number | null;
  is_active: boolean;
  created_at: string | null;
}

export type ConsentCategory =
  | "essential_account"
  | "interest_matching"
  | "aggregated_insights";

export interface ConsentItemResponse {
  category: ConsentCategory | string;
  is_required: boolean;
  granted: boolean;
  purpose: string;
  granted_at: string | null;
  withdrawn_at: string | null;
  updated_at: string;
}

export interface ConsentAuditEntryResponse {
  id: number;
  category: string;
  action: string;
  previous_granted: boolean | null;
  new_granted: boolean;
  created_at: string;
}

export interface ConsentOverviewResponse {
  consents: ConsentItemResponse[];
  note: string;
}

export interface ConsentUpdateRequest {
  essential_account?: boolean | null;
  interest_matching?: boolean | null;
  aggregated_insights?: boolean | null;
}

export interface PrivacyPreferenceResponse {
  default_checkin_private: boolean;
  allow_interest_matching: boolean;
  allow_aggregated_insights: boolean;
  updated_at: string;
}

export interface AccountDeletionPolicyResponse {
  confirmation_required: string;
  deleted_immediately: string[];
  anonymized_and_retained: string[];
  protected_community_records: string[];
  access_revocation: string;
}

export interface DataExportResponse {
  exported_at: string;
  account: UserResponse & { created_at: string | null };
  profile: Omit<ProfileResponse, "id"> | null;
  privacy_preferences: PrivacyPreferenceResponse;
  consents: ConsentItemResponse[];
  consent_history: ConsentAuditEntryResponse[];
  check_ins: Array<CheckInResponse & { created_at?: string | null }>;
  support_requests: Array<SupportRequestResponse & { created_at?: string | null }>;
  memberships: Array<{
    id: number;
    community_id: number;
    community_name: string | null;
    status: string;
    joined_at: string;
    left_at: string | null;
  }>;
}

export interface CommunityRecommendation {
  community_id: number;
  name: string;
  description: string | null;
  category: string | null;
  city: string | null;
  availability: AvailabilityPreference | null;
  relevance_score: number;
  match_reasons: string[];
}

export interface EventRecommendation {
  event_id: number;
  title: string;
  description: string | null;
  event_date: string;
  event_time: string;
  location: string;
  event_type: string;
  cause: string;
  organization_mode: CharityEventOrganizationMode;
  partner_ngo_name: string | null;
  participant_count: number;
  is_joined: boolean;
  relevance_score: number;
  match_reasons: string[];
}

export interface MatchingCommunitiesResponse {
  matching_enabled: boolean;
  message: string;
  total: number;
  limit: intOrNumber;
  offset: number;
  recommendations: CommunityRecommendation[];
  recommended_events?: EventRecommendation[];
}

type intOrNumber = number;

export type DemandLevel = "moderate" | "high" | "very_high";
export type OpportunityType = "missing_community" | "underserved_capacity";

export interface ConnectionGapItem {
  city: string;
  category: string;
  demand_band: string;
  demand_level: DemandLevel;
  active_communities_available: number;
  unmet_gap: boolean;
}

export interface ConnectionGapsResponse {
  min_cohort_threshold: number;
  suppressed_cohorts_count: number;
  privacy_notice: string;
  gaps: ConnectionGapItem[];
}

export interface CommunityOpportunityItem {
  city: string;
  category: string;
  demand_band: string;
  demand_level: DemandLevel;
  active_communities_count: number;
  opportunity_type: OpportunityType;
  suggested_community_name: string;
  action_recommendation: string;
}

export interface OpportunityRadarResponse {
  min_cohort_threshold: number;
  suppressed_cohorts_count: number;
  privacy_notice: string;
  opportunities: CommunityOpportunityItem[];
}

export interface ParticipationCreate {
  user_id: number;
  community_id: number;
  activity_title: string;
  activity_date: string;
  notes?: string | null;
}

export interface ParticipationResponse {
  id: number;
  user_id: number;
  community_id: number;
  recorded_by: number;
  activity_title: string;
  activity_date: string;
  notes: string | null;
  user_confirmed: boolean;
  confirmed_at: string | null;
  created_at: string;
}

export interface ImpactSummaryResponse {
  signups: {
    active_registered_users: number;
    total_registered_accounts: number;
  };
  memberships: {
    active_memberships: number;
    total_membership_records: number;
  };
  matches: {
    recommendations_generated: number;
    unique_user_community_matches: number;
    unique_users_matched: number;
    total_recommendation_deliveries: number;
  };
  participation: {
    confirmed_participations: number;
    pending_confirmation_records: number;
    unique_confirmed_participants: number;
  };
  fulfilled_requests: {
    confirmed_fulfilled_requests: number;
    pending_confirmation_fulfilled_requests: number;
    open_support_requests: number;
  };
  methodology_note: string;
}

export type BasemapStyle = "esri" | "light" | "dark" | "satellite" | "osm";

export type CharityEventOrganizationMode = "independent" | "collaborative";
export type CharityEventStatus = "upcoming" | "completed" | "cancelled";

export interface CollaboratingCommunity {
  id: number;
  name: string;
  category: string | null;
  city: string | null;
}

export interface CharityEventResponse {
  id: number;
  title: string;
  description: string | null;
  event_date: string;
  event_time: string;
  location: string;
  event_type: string;
  cause: string;
  organization_mode: CharityEventOrganizationMode;
  partner_ngo_name: string | null;
  status: CharityEventStatus;
  created_by: number;
  organizer_username: string;
  participant_count: number;
  is_joined: boolean;
  collaborating_communities: CollaboratingCommunity[];
  created_at: string;
  updated_at: string;
}

export interface CharityEventCreate {
  title: string;
  description?: string | null;
  event_date: string;
  event_time: string;
  location: string;
  event_type: string;
  cause: string;
  organization_mode: CharityEventOrganizationMode;
  partner_ngo_name?: string | null;
  community_ids?: number[];
}

export interface CharityEventUpdate {
  title?: string;
  description?: string | null;
  event_date?: string;
  event_time?: string;
  location?: string;
  event_type?: string;
  cause?: string;
  organization_mode?: CharityEventOrganizationMode;
  partner_ngo_name?: string | null;
  community_ids?: number[];
  status?: CharityEventStatus;
}

export interface CharityEventParticipantView {
  participant_id: number;
  user_id: number;
  username: string;
  display_name: string | null;
  role: string | null;
  status: string;
  joined_at: string;
  left_at: string | null;
}

export type AppLocale =
  | "en"
  | "de"
  | "hi"
  | "es"
  | "tr"
  | "uk"
  | "fr"
  | "it"
  | "pt"
  | "nl"
  | "pl"
  | "ro"
  | "el"
  | "cs"
  | "sv"
  | "hu"
  | "bg"
  | "da"
  | "fi"
  | "sk"
  | "hr"
  | "lt"
  | "sl"
  | "lv"
  | "et"
  | "ga"
  | "mt"
  | "no"
  | "is"
  | "sq"
  | "sr"
  | "bs"
  | "mk"
  | "be"
  | "ca"
  | "eu"
  | "gl"
  | "cy"
  | "ru"
  | "lb";
export type ViewPerspective = "individual" | "organizer";
export type WorkspaceTab =
  | "overview"
  | "matching"
  | "checkin"
  | "radar"
  | "hub"
  | "charity"
  | "impact"
  | "privacy";
