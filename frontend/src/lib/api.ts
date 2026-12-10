import {
  computeDemoMatches,
  createInitialDemoState,
  DEMO_DELETION_POLICY,
  DemoStoreState,
} from "./demo-data";
import {
  AccountDeletionPolicyResponse,
  CharityEventCreate,
  CharityEventParticipantView,
  CharityEventResponse,
  CharityEventUpdate,
  CheckInCreate,
  CheckInResponse,
  CommunityCreate,
  CommunityMemberView,
  CommunityResponse,
  ConnectionGapsResponse,
  ConsentAuditEntryResponse,
  ConsentOverviewResponse,
  ConsentUpdateRequest,
  DataExportResponse,
  ImpactSummaryResponse,
  MatchingCommunitiesResponse,
  MembershipResponse,
  MyMembershipResponse,
  OpportunityRadarResponse,
  ParticipationCreate,
  ParticipationResponse,
  PrivacyPreferenceResponse,
  ProfileResponse,
  ProfileUpdate,
  ResourceResponse,
  SupportRequestCreate,
  SupportRequestResponse,
  TokenResponse,
  UserResponse,
} from "./types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
  "https://invisible-api.onrender.com";

const TOKEN_STORAGE_KEY = "invisible_jwt_token";
const MODE_STORAGE_KEY = "invisible_session_mode";

export type SessionMode = "demo" | "live";

class InvisibleApiClient {
  private demoState: DemoStoreState = createInitialDemoState();
  private mode: SessionMode = "demo";

  constructor() {
    if (typeof window !== "undefined") {
      const savedMode = window.localStorage.getItem(MODE_STORAGE_KEY);
      const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
      if (savedMode === "live" && token) {
        this.mode = "live";
      }
    }
  }

  getBaseUrl(): string {
    return API_BASE_URL;
  }

  getMode(): SessionMode {
    return this.mode;
  }

  setMode(mode: SessionMode) {
    this.mode = mode;
    if (typeof window !== "undefined") {
      window.localStorage.setItem(MODE_STORAGE_KEY, mode);
    }
  }

  getToken(): string | null {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  }

  setToken(token: string | null) {
    if (typeof window === "undefined") return;
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }

  resetDemo() {
    this.demoState = createInitialDemoState();
  }

  private async request<T>(
    path: string,
    options: RequestInit = {},
    authRequired = true
  ): Promise<T> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string> | undefined),
    };

    if (authRequired) {
      const token = this.getToken();
      if (!token) {
        throw new Error("Not authenticated");
      }
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });

    if (!res.ok) {
      let detail = `Request failed (${res.status})`;
      try {
        const body = await res.json();
        if (typeof body?.detail === "string") {
          detail = body.detail;
        } else if (Array.isArray(body?.detail)) {
          detail = body.detail.map((e: { msg?: string }) => e.msg || "Validation error").join(", ");
        }
      } catch {
        // ignore JSON parse failure
      }
      throw new Error(detail);
    }

    return (await res.json()) as T;
  }

  async checkBackendHealth(): Promise<{ online: boolean; dbConnected: boolean }> {
    try {
      const health = await fetch(`${API_BASE_URL}/health`, {
        signal: AbortSignal.timeout(2500),
      });
      if (!health.ok) return { online: false, dbConnected: false };
      try {
        const db = await fetch(`${API_BASE_URL}/db-health`, {
          signal: AbortSignal.timeout(2500),
        });
        return { online: true, dbConnected: db.ok };
      } catch {
        return { online: true, dbConnected: false };
      }
    } catch {
      return { online: false, dbConnected: false };
    }
  }

  async register(email: string, username: string, password: string): Promise<UserResponse> {
    return this.request<UserResponse>(
      "/auth/register",
      {
        method: "POST",
        body: JSON.stringify({ email, username, password }),
      },
      false
    );
  }

  async login(email: string, password: string): Promise<TokenResponse> {
    const token = await this.request<TokenResponse>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
      false
    );
    this.setToken(token.access_token);
    this.setMode("live");
    return token;
  }

  logout() {
    this.setToken(null);
    this.setMode("demo");
  }

  async getMe(): Promise<UserResponse> {
    if (this.mode === "demo") return this.demoState.user;
    return this.request<UserResponse>("/auth/me");
  }

  async getProfile(): Promise<ProfileResponse | null> {
    if (this.mode === "demo") return this.demoState.profile;
    try {
      return await this.request<ProfileResponse>("/profile/me");
    } catch {
      return null;
    }
  }

  async updateProfile(payload: ProfileUpdate): Promise<ProfileResponse> {
    if (this.mode === "demo") {
      this.demoState.profile = { ...this.demoState.profile, ...payload };
      return this.demoState.profile;
    }
    return this.request<ProfileResponse>("/profile/me", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  }

  async getCheckins(): Promise<CheckInResponse[]> {
    if (this.mode === "demo") return [...this.demoState.checkins];
    return this.request<CheckInResponse[]>("/checkin/my");
  }

  async createCheckin(payload: CheckInCreate): Promise<CheckInResponse> {
    if (this.mode === "demo") {
      const isPrivate =
        payload.is_private ?? this.demoState.preferences.default_checkin_private;
      const created: CheckInResponse = {
        id: Math.floor(Math.random() * 9000) + 100,
        mood: payload.mood ?? null,
        interests: payload.interests ?? null,
        connection_need: payload.connection_need ?? null,
        is_private: isPrivate,
      };
      this.demoState.checkins = [created, ...this.demoState.checkins];
      return created;
    }
    return this.request<CheckInResponse>("/checkin/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async getSupportRequests(): Promise<SupportRequestResponse[]> {
    if (this.mode === "demo") return [...this.demoState.supportRequests];
    return this.request<SupportRequestResponse[]>("/support-requests/my");
  }

  async createSupportRequest(
    payload: SupportRequestCreate
  ): Promise<SupportRequestResponse> {
    if (this.mode === "demo") {
      const created: SupportRequestResponse = {
        id: Math.floor(Math.random() * 9000) + 300,
        category: payload.category ?? null,
        description: payload.description,
        city: payload.city ?? null,
        is_anonymous: payload.is_anonymous,
        status: "open",
        user_confirmed_fulfillment: false,
      };
      this.demoState.supportRequests = [
        created,
        ...this.demoState.supportRequests,
      ];
      this.demoState.impactSummary.fulfilled_requests.open_support_requests += 1;
      return created;
    }
    return this.request<SupportRequestResponse>("/support-requests/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async confirmSupportFulfillment(
    requestId: number,
    confirmed: boolean,
    note?: string
  ): Promise<void> {
    if (this.mode === "demo") {
      this.demoState.supportRequests = this.demoState.supportRequests.map((req) =>
        req.id === requestId
          ? {
              ...req,
              status: confirmed ? "fulfilled" : "open",
              user_confirmed_fulfillment: confirmed,
              fulfillment_note: note || req.fulfillment_note,
            }
          : req
      );
      if (confirmed) {
        this.demoState.impactSummary.fulfilled_requests.confirmed_fulfilled_requests += 1;
        this.demoState.impactSummary.fulfilled_requests.pending_confirmation_fulfilled_requests =
          Math.max(
            0,
            this.demoState.impactSummary.fulfilled_requests
              .pending_confirmation_fulfilled_requests - 1
          );
      }
      return;
    }
    await this.request(`/impact/support-requests/${requestId}/confirm-fulfillment`, {
      method: "POST",
      body: JSON.stringify({ confirmed, note: note || null }),
    });
  }

  async fulfillSupportRequest(
    requestId: number,
    fulfillmentNote: string,
    fulfilledCommunityId?: number | null
  ): Promise<void> {
    if (this.mode === "demo") {
      const target = this.demoState.supportRequests.find((r) => r.id === requestId);
      if (!target) {
        throw new Error("Support request not found");
      }
      this.demoState.supportRequests = this.demoState.supportRequests.map((req) =>
        req.id === requestId
          ? {
              ...req,
              status: "fulfilled",
              fulfillment_note: fulfillmentNote,
              user_confirmed_fulfillment: false,
            }
          : req
      );
      this.demoState.impactSummary.fulfilled_requests.open_support_requests =
        Math.max(
          0,
          this.demoState.impactSummary.fulfilled_requests.open_support_requests - 1
        );
      this.demoState.impactSummary.fulfilled_requests.pending_confirmation_fulfilled_requests += 1;
      return;
    }
    await this.request(`/impact/support-requests/${requestId}/fulfill`, {
      method: "POST",
      body: JSON.stringify({
        fulfillment_note: fulfillmentNote,
        fulfilled_community_id: fulfilledCommunityId || null,
      }),
    });
  }

  async getCommunities(): Promise<CommunityResponse[]> {
    if (this.mode === "demo") return [...this.demoState.communities];
    return this.request<CommunityResponse[]>("/communities/", {}, false);
  }

  async createCommunity(payload: CommunityCreate): Promise<CommunityResponse> {
    if (this.mode === "demo") {
      const created: CommunityResponse = {
        id: this.demoState.communities.length + 10,
        name: payload.name,
        description: payload.description ?? null,
        category: payload.category ?? null,
        city: payload.city ?? null,
        availability: payload.availability ?? null,
        created_by: this.demoState.user.id,
        is_active: true,
      };
      this.demoState.communities = [created, ...this.demoState.communities];
      return created;
    }
    return this.request<CommunityResponse>("/communities/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async getMyMemberships(): Promise<MyMembershipResponse[]> {
    if (this.mode === "demo") {
      return this.demoState.memberships.filter((m) => m.status === "active");
    }
    return this.request<MyMembershipResponse[]>("/memberships/my?status=active");
  }

  async getCommunityMembers(
    communityId: number,
    statusFilter: "active" | "left" | "all" = "active"
  ): Promise<CommunityMemberView[]> {
    if (this.mode === "demo") {
      const community = this.demoState.communities.find(
        (c) => c.id === communityId
      );
      if (!community) throw new Error("Community not found");
      const allowed =
        this.demoState.user.is_admin ||
        (community.created_by !== null &&
          community.created_by === this.demoState.user.id);
      if (!allowed) {
        throw new Error("Not authorized to view members of this community");
      }
      const rows = this.demoState.communityMembers[communityId] || [];
      if (statusFilter === "all") return [...rows];
      return rows.filter((r) => r.status === statusFilter);
    }
    return this.request<CommunityMemberView[]>(
      `/communities/${communityId}/members?status=${statusFilter}`
    );
  }

  async joinCommunity(communityId: number): Promise<MembershipResponse> {
    if (this.mode === "demo") {
      const community = this.demoState.communities.find(
        (c) => c.id === communityId
      );
      if (!community) throw new Error("Community not found");
      const now = new Date().toISOString();
      const existing = this.demoState.memberships.find(
        (m) => m.community_id === communityId
      );
      if (existing) {
        existing.status = "active";
        existing.joined_at = now;
        existing.left_at = null;
      } else {
        this.demoState.memberships.unshift({
          id: Math.floor(Math.random() * 9000) + 400,
          community_id: communityId,
          status: "active",
          joined_at: now,
          left_at: null,
          community: {
            id: community.id,
            name: community.name,
            category: community.category,
            city: community.city,
            is_active: community.is_active,
          },
        });
      }
      this.demoState.impactSummary.memberships.active_memberships += 1;
      const memberList = this.demoState.communityMembers[communityId] || [];
      const existingMember = memberList.find(
        (m) => m.user_id === this.demoState.user.id
      );
      if (existingMember) {
        existingMember.status = "active";
        existingMember.joined_at = now;
        existingMember.left_at = null;
      } else {
        memberList.push({
          membership_id: existing?.id || Math.floor(Math.random() * 9000) + 400,
          user_id: this.demoState.user.id,
          username: this.demoState.user.username,
          display_name: this.demoState.profile.display_name,
          status: "active",
          joined_at: now,
          left_at: null,
        });
      }
      this.demoState.communityMembers[communityId] = memberList;
      return {
        id: existing?.id || 999,
        user_id: this.demoState.user.id,
        community_id: communityId,
        status: "active",
        joined_at: now,
        left_at: null,
      };
    }
    return this.request<MembershipResponse>(`/communities/${communityId}/join`, {
      method: "POST",
    });
  }

  async leaveCommunity(communityId: number): Promise<void> {
    if (this.mode === "demo") {
      const now = new Date().toISOString();
      this.demoState.memberships = this.demoState.memberships.map((m) =>
        m.community_id === communityId
          ? { ...m, status: "left", left_at: now }
          : m
      );
      const memberList = this.demoState.communityMembers[communityId];
      if (memberList) {
        this.demoState.communityMembers[communityId] = memberList.map((m) =>
          m.user_id === this.demoState.user.id
            ? { ...m, status: "left", left_at: now }
            : m
        );
      }
      this.demoState.impactSummary.memberships.active_memberships = Math.max(
        0,
        this.demoState.impactSummary.memberships.active_memberships - 1
      );
      return;
    }
    await this.request(`/communities/${communityId}/leave`, {
      method: "DELETE",
    });
  }

  async getResources(
    cityOrFilters?:
      | string
      | {
          city?: string;
          category?: string;
          state_region?: string;
          country?: string;
          organization_kind?: string;
          source_type?: string;
          verification_status?: string;
          q?: string;
        },
    categoryArg?: string
  ): Promise<ResourceResponse[]> {
    const filters =
      typeof cityOrFilters === "string" || cityOrFilters === undefined
        ? { city: cityOrFilters, category: categoryArg }
        : cityOrFilters;

    if (this.mode === "demo") {
      // Demo sandbox keeps simulated curated Support Hub entries strictly separate
      // from live DB external public listings.
      return this.demoState.resources.filter((r) => {
        const cityOk =
          !filters.city ||
          r.city?.toLowerCase().includes(filters.city.toLowerCase());
        const catOk =
          !filters.category ||
          r.category?.toLowerCase().includes(filters.category.toLowerCase());
        const kindOk =
          !filters.organization_kind ||
          r.organization_kind?.toLowerCase() ===
            filters.organization_kind.toLowerCase();
        const sourceOk =
          !filters.source_type ||
          (r.source_type || "invisible_curated").toLowerCase() ===
            filters.source_type.toLowerCase();
        const q = filters.q?.trim().toLowerCase();
        const qOk =
          !q ||
          `${r.name} ${r.description || ""} ${r.category || ""} ${r.city || ""} ${
            r.address || ""
          }`
            .toLowerCase()
            .includes(q);
        return cityOk && catOk && kindOk && sourceOk && qOk;
      });
    }

    const params = new URLSearchParams();
    if (filters.city) params.set("city", filters.city);
    if (filters.category) params.set("category", filters.category);
    if (filters.state_region) params.set("state_region", filters.state_region);
    if (filters.country) params.set("country", filters.country);
    if (filters.organization_kind)
      params.set("organization_kind", filters.organization_kind);
    if (filters.source_type) params.set("source_type", filters.source_type);
    if (filters.verification_status)
      params.set("verification_status", filters.verification_status);
    if (filters.q) params.set("q", filters.q);
    const qs = params.toString();
    return this.request<ResourceResponse[]>(
      `/resources/${qs ? `?${qs}` : ""}`,
      {},
      false
    );
  }

  async getMatchingCommunities(): Promise<MatchingCommunitiesResponse> {
    if (this.mode === "demo") return computeDemoMatches(this.demoState);
    return this.request<MatchingCommunitiesResponse>("/matching/communities");
  }

  async getConnectionGaps(): Promise<ConnectionGapsResponse> {
    if (this.mode === "demo") return this.demoState.connectionGaps;
    return this.request<ConnectionGapsResponse>("/intelligence/connection-gaps");
  }

  async getOpportunityRadar(): Promise<OpportunityRadarResponse> {
    if (this.mode === "demo") return this.demoState.opportunityRadar;
    return this.request<OpportunityRadarResponse>("/intelligence/opportunity-radar");
  }

  async getImpactSummary(): Promise<ImpactSummaryResponse> {
    if (this.mode === "demo") return this.demoState.impactSummary;
    return this.request<ImpactSummaryResponse>("/impact/summary");
  }

  async getMyParticipations(): Promise<ParticipationResponse[]> {
    if (this.mode === "demo") return [...this.demoState.participations];
    return this.request<ParticipationResponse[]>("/impact/participation/my");
  }

  async recordParticipation(
    payload: ParticipationCreate
  ): Promise<ParticipationResponse> {
    if (this.mode === "demo") {
      const community = this.demoState.communities.find(
        (c) => c.id === payload.community_id && c.is_active
      );
      if (!community) {
        throw new Error("Community not found or inactive");
      }
      const allowed =
        this.demoState.user.is_admin ||
        (community.created_by !== null &&
          community.created_by === this.demoState.user.id);
      if (!allowed) {
        throw new Error(
          "Only the community creator or an administrator can record participation"
        );
      }

      const memberList =
        this.demoState.communityMembers[payload.community_id] || [];
      const activeMember = memberList.find(
        (m) => m.user_id === payload.user_id && m.status === "active"
      );
      if (!activeMember) {
        throw new Error(
          "User must be an active member of the community to record participation"
        );
      }

      const duplicate = this.demoState.participations.some(
        (p) =>
          p.user_id === payload.user_id &&
          p.community_id === payload.community_id &&
          p.activity_title.toLowerCase() ===
            payload.activity_title.trim().toLowerCase() &&
          p.activity_date === payload.activity_date
      );
      if (duplicate) {
        throw new Error(
          "Duplicate participation record for this user, community, activity, and date"
        );
      }

      const record: ParticipationResponse = {
        id: Math.floor(Math.random() * 9000) + 600,
        user_id: payload.user_id,
        community_id: payload.community_id,
        recorded_by: this.demoState.user.id,
        activity_title: payload.activity_title.trim(),
        activity_date: payload.activity_date,
        notes: payload.notes?.trim() || null,
        user_confirmed: false,
        confirmed_at: null,
        created_at: new Date().toISOString(),
      };

      if (payload.user_id === this.demoState.user.id) {
        this.demoState.participations.unshift(record);
      }
      this.demoState.impactSummary.participation.pending_confirmation_records += 1;
      return record;
    }
    return this.request<ParticipationResponse>("/impact/participation", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async confirmParticipation(
    participationId: number
  ): Promise<ParticipationResponse> {
    if (this.mode === "demo") {
      const now = new Date().toISOString();
      let updated: ParticipationResponse | undefined;
      this.demoState.participations = this.demoState.participations.map((p) => {
        if (p.id === participationId) {
          updated = { ...p, user_confirmed: true, confirmed_at: now };
          return updated;
        }
        return p;
      });
      this.demoState.impactSummary.participation.confirmed_participations += 1;
      this.demoState.impactSummary.participation.pending_confirmation_records =
        Math.max(
          0,
          this.demoState.impactSummary.participation
            .pending_confirmation_records - 1
        );
      if (!updated) throw new Error("Participation record not found");
      return updated;
    }
    return this.request<ParticipationResponse>(
      `/impact/participation/${participationId}/confirm`,
      { method: "POST" }
    );
  }

  async getConsents(): Promise<ConsentOverviewResponse> {
    if (this.mode === "demo") return this.demoState.consents;
    return this.request<ConsentOverviewResponse>("/privacy/consents");
  }

  async updateConsents(
    payload: ConsentUpdateRequest
  ): Promise<ConsentOverviewResponse> {
    if (this.mode === "demo") {
      const now = new Date().toISOString();
      this.demoState.consents.consents = this.demoState.consents.consents.map(
        (item) => {
          const nextVal =
            item.category === "interest_matching"
              ? payload.interest_matching
              : item.category === "aggregated_insights"
              ? payload.aggregated_insights
              : undefined;
          if (nextVal === undefined || nextVal === null || nextVal === item.granted) {
            return item;
          }
          this.demoState.consentHistory.unshift({
            id: this.demoState.consentHistory.length + 10,
            category: item.category,
            action: nextVal ? "granted" : "withdrawn",
            previous_granted: item.granted,
            new_granted: nextVal,
            created_at: now,
          });
          if (item.category === "interest_matching") {
            this.demoState.preferences.allow_interest_matching = nextVal;
          }
          if (item.category === "aggregated_insights") {
            this.demoState.preferences.allow_aggregated_insights = nextVal;
          }
          return {
            ...item,
            granted: nextVal,
            granted_at: nextVal ? now : item.granted_at,
            withdrawn_at: nextVal ? null : now,
            updated_at: now,
          };
        }
      );
      return this.demoState.consents;
    }
    return this.request<ConsentOverviewResponse>("/privacy/consents", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  }

  async getConsentHistory(): Promise<ConsentAuditEntryResponse[]> {
    if (this.mode === "demo") return [...this.demoState.consentHistory];
    return this.request<ConsentAuditEntryResponse[]>("/privacy/consents/history");
  }

  async getPrivacyPreferences(): Promise<PrivacyPreferenceResponse> {
    if (this.mode === "demo") return this.demoState.preferences;
    return this.request<PrivacyPreferenceResponse>("/privacy/preferences");
  }

  async updatePrivacyPreferences(
    payload: Partial<
      Pick<
        PrivacyPreferenceResponse,
        "default_checkin_private" | "allow_interest_matching" | "allow_aggregated_insights"
      >
    >
  ): Promise<PrivacyPreferenceResponse> {
    if (this.mode === "demo") {
      this.demoState.preferences = {
        ...this.demoState.preferences,
        ...payload,
        updated_at: new Date().toISOString(),
      };
      if (
        payload.allow_interest_matching !== undefined ||
        payload.allow_aggregated_insights !== undefined
      ) {
        await this.updateConsents({
          interest_matching: payload.allow_interest_matching,
          aggregated_insights: payload.allow_aggregated_insights,
        });
      }
      return this.demoState.preferences;
    }
    return this.request<PrivacyPreferenceResponse>("/privacy/preferences", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  }

  async exportPersonalData(): Promise<DataExportResponse> {
    if (this.mode === "demo") {
      return {
        exported_at: new Date().toISOString(),
        account: {
          ...this.demoState.user,
          created_at: "2026-12-01T09:15:00Z",
        },
        profile: this.demoState.profile,
        privacy_preferences: this.demoState.preferences,
        consents: this.demoState.consents.consents,
        consent_history: this.demoState.consentHistory,
        check_ins: this.demoState.checkins,
        support_requests: this.demoState.supportRequests,
        memberships: this.demoState.memberships.map((m) => ({
          id: m.id,
          community_id: m.community_id,
          community_name: m.community.name,
          status: m.status,
          joined_at: m.joined_at,
          left_at: m.left_at,
        })),
      };
    }
    return this.request<DataExportResponse>("/privacy/export");
  }

  async getDeletionPolicy(): Promise<AccountDeletionPolicyResponse> {
    if (this.mode === "demo") return DEMO_DELETION_POLICY;
    return this.request<AccountDeletionPolicyResponse>("/privacy/deletion-policy");
  }

  async deleteAccount(confirmationPhrase: string): Promise<{ message: string }> {
    if (this.mode === "demo") {
      if (confirmationPhrase !== "DELETE MY ACCOUNT") {
        throw new Error("Confirmation phrase must exactly match 'DELETE MY ACCOUNT'");
      }
      this.resetDemo();
      return {
        message: "Demo sandbox account data cleared & anonymized cleanly.",
      };
    }
    const res = await this.request<{ message: string }>("/privacy/account", {
      method: "DELETE",
      body: JSON.stringify({
        confirm: true,
        confirmation_phrase: confirmationPhrase,
      }),
    });
    this.logout();
    return res;
  }

  async getCharityEvents(): Promise<CharityEventResponse[]> {
    if (this.mode === "demo") {
      return [...this.demoState.charityEvents];
    }
    return this.request<CharityEventResponse[]>("/charity-events/");
  }

  async getCharityEvent(eventId: number): Promise<CharityEventResponse> {
    if (this.mode === "demo") {
      const found = this.demoState.charityEvents.find((e) => e.id === eventId);
      if (!found) throw new Error("Charity event not found");
      return found;
    }
    return this.request<CharityEventResponse>(`/charity-events/${eventId}`);
  }

  async createCharityEvent(
    payload: CharityEventCreate
  ): Promise<CharityEventResponse> {
    if (this.mode === "demo") {
      const now = new Date().toISOString();
      const id =
        this.demoState.charityEvents.reduce((max, e) => Math.max(max, e.id), 700) + 1;
      const communityIds = payload.organization_mode === "collaborative"
        ? payload.community_ids || []
        : [];
      const collaborating = this.demoState.communities
        .filter((c) => communityIds.includes(c.id) && c.is_active)
        .map((c) => ({
          id: c.id,
          name: c.name,
          category: c.category,
          city: c.city,
        }));
      const created: CharityEventResponse = {
        id,
        title: payload.title,
        description: payload.description ?? null,
        event_date: payload.event_date,
        event_time: payload.event_time,
        location: payload.location,
        event_type: payload.event_type,
        cause: payload.cause,
        organization_mode: payload.organization_mode,
        partner_ngo_name:
          payload.organization_mode === "collaborative"
            ? payload.partner_ngo_name ?? null
            : null,
        status: "upcoming",
        created_by: this.demoState.user.id,
        organizer_username: this.demoState.user.username,
        participant_count: 0,
        is_joined: false,
        collaborating_communities: collaborating,
        created_at: now,
        updated_at: now,
      };
      this.demoState.charityEvents = [created, ...this.demoState.charityEvents];
      this.demoState.charityEventParticipants[id] = [];
      return created;
    }
    return this.request<CharityEventResponse>("/charity-events/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async updateCharityEvent(
    eventId: number,
    payload: CharityEventUpdate
  ): Promise<CharityEventResponse> {
    if (this.mode === "demo") {
      const now = new Date().toISOString();
      let updatedEvent: CharityEventResponse | undefined;
      this.demoState.charityEvents = this.demoState.charityEvents.map((ev) => {
        if (ev.id !== eventId) return ev;
        const nextMode = payload.organization_mode ?? ev.organization_mode;
        const nextCommunityIds =
          nextMode === "independent"
            ? []
            : payload.community_ids ?? ev.collaborating_communities.map((c) => c.id);
        const collaborating = this.demoState.communities
          .filter((c) => nextCommunityIds.includes(c.id) && c.is_active)
          .map((c) => ({
            id: c.id,
            name: c.name,
            category: c.category,
            city: c.city,
          }));
        updatedEvent = {
          ...ev,
          ...payload,
          organization_mode: nextMode,
          partner_ngo_name:
            nextMode === "independent"
              ? null
              : payload.partner_ngo_name !== undefined
              ? payload.partner_ngo_name
              : ev.partner_ngo_name,
          collaborating_communities: collaborating,
          updated_at: now,
        };
        return updatedEvent;
      });
      if (!updatedEvent) throw new Error("Charity event not found");
      return updatedEvent;
    }
    return this.request<CharityEventResponse>(`/charity-events/${eventId}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  }

  async cancelCharityEvent(eventId: number): Promise<CharityEventResponse> {
    if (this.mode === "demo") {
      const target = this.demoState.charityEvents.find((e) => e.id === eventId);
      if (!target) throw new Error("Charity event not found");
      if (target.status === "completed") {
        throw new Error("Completed events cannot be cancelled");
      }
      if (target.status === "cancelled") {
        throw new Error("Event is already cancelled");
      }
      return this.updateCharityEvent(eventId, { status: "cancelled" });
    }
    return this.request<CharityEventResponse>(
      `/charity-events/${eventId}/cancel`,
      { method: "POST" }
    );
  }

  async joinCharityEvent(
    eventId: number,
    role?: string
  ): Promise<CharityEventResponse> {
    if (this.mode === "demo") {
      const target = this.demoState.charityEvents.find((e) => e.id === eventId);
      if (!target) throw new Error("Charity event not found");
      if (target.status !== "upcoming") {
        throw new Error(`Cannot join an event with status '${target.status}'`);
      }
      const list = this.demoState.charityEventParticipants[eventId] || [];
      const existing = list.find((p) => p.user_id === this.demoState.user.id);
      const now = new Date().toISOString();
      if (existing && existing.status === "joined") {
        throw new Error("Already joined this charity event");
      }
      if (existing) {
        existing.status = "joined";
        existing.role = role || "Volunteer";
        existing.joined_at = now;
        existing.left_at = null;
      } else {
        list.push({
          participant_id: Math.floor(Math.random() * 9000) + 950,
          user_id: this.demoState.user.id,
          username: this.demoState.user.username,
          display_name: this.demoState.profile.display_name,
          role: role || "Volunteer",
          status: "joined",
          joined_at: now,
          left_at: null,
        });
      }
      this.demoState.charityEventParticipants[eventId] = list;
      const count = list.filter((p) => p.status === "joined").length;
      target.participant_count = count;
      target.is_joined = true;
      return { ...target };
    }
    return this.request<CharityEventResponse>(
      `/charity-events/${eventId}/join`,
      {
        method: "POST",
        body: JSON.stringify(role ? { role } : {}),
      }
    );
  }

  async leaveCharityEvent(eventId: number): Promise<CharityEventResponse> {
    if (this.mode === "demo") {
      const target = this.demoState.charityEvents.find((e) => e.id === eventId);
      if (!target) throw new Error("Charity event not found");
      const list = this.demoState.charityEventParticipants[eventId] || [];
      const existing = list.find(
        (p) => p.user_id === this.demoState.user.id && p.status === "joined"
      );
      if (!existing) throw new Error("Active participation not found");
      existing.status = "left";
      existing.left_at = new Date().toISOString();
      target.participant_count = list.filter((p) => p.status === "joined").length;
      target.is_joined = false;
      return { ...target };
    }
    return this.request<CharityEventResponse>(
      `/charity-events/${eventId}/leave`,
      { method: "DELETE" }
    );
  }

  async getCharityEventParticipants(
    eventId: number
  ): Promise<CharityEventParticipantView[]> {
    if (this.mode === "demo") {
      const list = this.demoState.charityEventParticipants[eventId] || [];
      return list.filter((p) => p.status === "joined");
    }
    return this.request<CharityEventParticipantView[]>(
      `/charity-events/${eventId}/participants`
    );
  }
}

export const invisibleApi = new InvisibleApiClient();
