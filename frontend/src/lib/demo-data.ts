import {
  AccountDeletionPolicyResponse,
  CharityEventParticipantView,
  CharityEventResponse,
  CheckInResponse,
  CommunityResponse,
  ConnectionGapsResponse,
  ConsentAuditEntryResponse,
  ConsentOverviewResponse,
  ImpactSummaryResponse,
  MatchingCommunitiesResponse,
  MyMembershipResponse,
  OpportunityRadarResponse,
  ParticipationResponse,
  PrivacyPreferenceResponse,
  ProfileResponse,
  ResourceResponse,
  SupportRequestResponse,
  UserResponse,
} from "./types";

export interface DemoStoreState {
  user: UserResponse;
  profile: ProfileResponse;
  preferences: PrivacyPreferenceResponse;
  consents: ConsentOverviewResponse;
  consentHistory: ConsentAuditEntryResponse[];
  checkins: CheckInResponse[];
  supportRequests: SupportRequestResponse[];
  communities: CommunityResponse[];
  memberships: MyMembershipResponse[];
  resources: ResourceResponse[];
  participations: ParticipationResponse[];
  charityEvents: CharityEventResponse[];
  charityEventParticipants: Record<number, CharityEventParticipantView[]>;
  connectionGaps: ConnectionGapsResponse;
  opportunityRadar: OpportunityRadarResponse;
  impactSummary: ImpactSummaryResponse;
}

const nowIso = () => new Date().toISOString();

export function createInitialDemoState(): DemoStoreState {
  return {
    user: {
      id: 101,
      email: "aarav.sharma@tum-welcome.example",
      username: "aarav_muc",
      is_active: true,
      is_admin: true,
    },
    profile: {
      id: 1,
      display_name: "Aarav (New in Munich)",
      bio: "Graduate student who moved from Bengaluru to Munich. Looking for quiet library study partners, German language tandem, and weekend badminton.",
      interests: "Machine Learning, Study Buddy, German Language, Badminton, Hiking",
      city: "Munich",
      availability: {
        days: ["tue", "thu", "sat"],
        time_slots: ["evening", "afternoon"],
      },
    },
    preferences: {
      default_checkin_private: true,
      allow_interest_matching: true,
      allow_aggregated_insights: true,
      updated_at: nowIso(),
    },
    consents: {
      consents: [
        {
          category: "essential_account",
          is_required: true,
          granted: true,
          purpose:
            "Essential authentication, account security, and core session integrity.",
          granted_at: "2026-11-29T09:14:00Z",
          withdrawn_at: null,
          updated_at: "2026-11-29T09:14:00Z",
        },
        {
          category: "interest_matching",
          is_required: false,
          granted: true,
          purpose:
            "Use stated interests, city, and optional availability for deterministic, explainable community matching.",
          granted_at: "2026-12-02T14:23:00Z",
          withdrawn_at: null,
          updated_at: "2026-12-02T14:23:00Z",
        },
        {
          category: "aggregated_insights",
          is_required: false,
          granted: true,
          purpose:
            "Include anonymized counts in K anonymous Community Inclusion Maps with k >= 5 cohort suppression.",
          granted_at: "2026-12-02T14:24:00Z",
          withdrawn_at: null,
          updated_at: "2026-12-02T14:24:00Z",
        },
      ],
      note: "Essential account processing is required while your account is active. Optional consents default to off and can be granted or withdrawn at any time.",
    },
    consentHistory: [
      {
        id: 1,
        category: "essential_account",
        action: "granted",
        previous_granted: null,
        new_granted: true,
        created_at: "2026-11-29T09:14:00Z",
      },
      {
        id: 2,
        category: "interest_matching",
        action: "granted",
        previous_granted: false,
        new_granted: true,
        created_at: "2026-12-02T14:23:00Z",
      },
      {
        id: 3,
        category: "aggregated_insights",
        action: "granted",
        previous_granted: false,
        new_granted: true,
        created_at: "2026-12-02T14:24:00Z",
      },
    ],
    checkins: [
      {
        id: 11,
        mood: "Hopeful and adjusting",
        interests: "Study Buddy, German Language",
        connection_need:
          "Looking for two international students for quiet library study sessions twice a week.",
        is_private: true,
      },
      {
        id: 10,
        mood: "Seeking calm peer circle",
        interests: "Badminton, Weekend Walks",
        connection_need:
          "Casual weekend badminton or German and English language coffee.",
        is_private: false,
      },
    ],
    supportRequests: [
      {
        id: 204,
        category: "University Onboarding",
        description:
          "Recently arrived in Munich and overwhelmed by city registration and finding an accessible study group.",
        city: "Munich",
        is_anonymous: true,
        status: "fulfilled",
        fulfillment_note:
          "Connected to Munich International Welcome Circle and Buddy Peer Mentor guide.",
        user_confirmed_fulfillment: false,
      },
      {
        id: 201,
        category: "Language Tandem",
        description:
          "Seeking a patient German speaking partner for everyday conversation without judgment.",
        city: "Munich",
        is_anonymous: true,
        status: "open",
        user_confirmed_fulfillment: false,
      },
    ],
    communities: [
      {
        id: 1,
        name: "Munich International Study & Chai Circle",
        description:
          "Weekly quiet library study sessions, city registration peer tips, and warm chai breaks for newcomers worldwide.",
        category: "Study Buddy",
        city: "Munich",
        availability: {
          days: ["tue", "thu"],
          time_slots: ["evening"],
        },
        created_by: 12,
        is_active: true,
      },
      {
        id: 2,
        name: "Bavaria Language Tandem & Coffee",
        description:
          "Beginner friendly German and English peer pairing with small table prompts so nobody sits alone.",
        category: "German Language",
        city: "Munich",
        availability: {
          days: ["sat"],
          time_slots: ["afternoon"],
        },
        created_by: 19,
        is_active: true,
      },
      {
        id: 3,
        name: "English Garden Weekend Badminton",
        description:
          "Relaxed recreational badminton and walking group welcoming newcomers and solo remote workers.",
        category: "Badminton",
        city: "Munich",
        availability: {
          days: ["sat", "sun"],
          time_slots: ["morning", "afternoon"],
        },
        created_by: 21,
        is_active: true,
      },
      {
        id: 4,
        name: "Neukölln Remote Workers Desk",
        description:
          "Structured silent coworking and shared community lunch for solo remote engineers and designers.",
        category: "Remote Coworking",
        city: "Berlin",
        availability: {
          days: ["weekdays"],
          time_slots: ["morning", "afternoon"],
        },
        created_by: 33,
        is_active: true,
      },
      {
        id: 5,
        name: "Silver Oaks Digital Bridge",
        description:
          "Patient one on one smartphone, telehealth, and online banking literacy sessions for senior citizens.",
        category: "Digital Assistance",
        city: "Bengaluru",
        availability: {
          days: ["wed", "sat"],
          time_slots: ["morning"],
        },
        created_by: 44,
        is_active: true,
      },
      {
        id: 6,
        name: "Accessible Tech & Reader Guild",
        description:
          "Peer mentorship and accessible online discussion space built for neurodivergent and low vision members.",
        category: "Accessible Community",
        city: "Toronto",
        availability: {
          days: ["thu", "sun"],
          time_slots: ["evening", "flexible"],
        },
        created_by: 51,
        is_active: true,
      },
    ],
    memberships: [
      {
        id: 301,
        community_id: 1,
        status: "active",
        joined_at: "2026-12-03T17:12:00Z",
        left_at: null,
        community: {
          id: 1,
          name: "Munich International Study & Chai Circle",
          category: "Study Buddy",
          city: "Munich",
          is_active: true,
        },
      },
    ],
    resources: [
      {
        id: 401,
        name: "TUM International Buddy & Welcome Desk",
        description:
          "Free peer mentorship, city registration checklists, and newcomer orientation workshops.",
        category: "University Onboarding",
        city: "Munich",
        address: "Arcisstraße 21, 80333 München",
        contact_info: "welcome-buddy@tum-community.example",
        website: "https://example.org/munich-welcome",
        created_by: 1,
        is_active: true,
        created_at: "2026-11-28T10:15:00Z",
      },
      {
        id: 402,
        name: "Stadtbibliothek Digital Senior Helpdesk",
        description:
          "Weekly drop in volunteers helping older adults navigate public portals, video calls, and safe messaging.",
        category: "Digital Assistance",
        city: "Munich",
        address: "Motorama, Rosenheimer Str. 30, München",
        contact_info: "+49 89 0000 4127",
        website: "https://example.org/digital-seniors",
        created_by: 1,
        is_active: true,
        created_at: "2026-11-30T11:32:00Z",
      },
      {
        id: 403,
        name: "Berlin Newcomer Wellbeing & Peer Line",
        description:
          "Confidential multilingual listening line and community navigation for international residents.",
        category: "Peer Support",
        city: "Berlin",
        address: "Friedrichstraße 114, Berlin",
        contact_info: "care@berlin-peers.example",
        website: "https://example.org/berlin-peers",
        created_by: 1,
        is_active: true,
        created_at: "2026-12-01T08:47:00Z",
      },
      {
        id: 404,
        name: "Indiranagar Senior Tech & Tea Hub",
        description:
          "Accessible printed guides, large font workshops, and neighborhood volunteers.",
        category: "Digital Assistance",
        city: "Bengaluru",
        address: "100 Feet Road, Indiranagar, Bengaluru",
        contact_info: "+91 80 0000 8823",
        website: "https://example.org/silver-hub",
        created_by: 1,
        is_active: true,
        created_at: "2026-12-03T09:11:00Z",
      },
    ],
    participations: [
      {
        id: 501,
        user_id: 101,
        community_id: 1,
        recorded_by: 12,
        activity_title: "Winter Semester Welcome Study Night",
        activity_date: "2026-12-05",
        notes: "Joined quiet study table with 4 peers.",
        user_confirmed: false,
        confirmed_at: null,
        created_at: "2026-12-05T21:05:00Z",
      },
      {
        id: 502,
        user_id: 101,
        community_id: 2,
        recorded_by: 19,
        activity_title: "Saturday Tandem Coffee Kickoff",
        activity_date: "2026-11-29",
        notes: "Completed 45 minute German and English exchange.",
        user_confirmed: true,
        confirmed_at: "2026-11-29T18:17:00Z",
        created_at: "2026-11-29T16:33:00Z",
      },
    ],
    connectionGaps: {
      min_cohort_threshold: 5,
      suppressed_cohorts_count: 3,
      privacy_notice:
        "All counts are strictly K anonymous (minimum cohort threshold k=5). 3 smaller cohorts were suppressed automatically to prevent individual identification.",
      gaps: [
        {
          city: "Munich",
          category: "International Student Onboarding",
          demand_band: "27 to 34 check ins",
          demand_level: "very_high",
          active_communities_available: 1,
          unmet_gap: true,
        },
        {
          city: "Berlin",
          category: "Senior Digital Literacy",
          demand_band: "17 to 23 check ins",
          demand_level: "high",
          active_communities_available: 0,
          unmet_gap: true,
        },
        {
          city: "Bengaluru",
          category: "Remote Worker Dining Circles",
          demand_band: "14 to 21 check ins",
          demand_level: "high",
          active_communities_available: 0,
          unmet_gap: true,
        },
        {
          city: "Toronto",
          category: "Accessible Neurodivergent Circles",
          demand_band: "9 to 13 check ins",
          demand_level: "moderate",
          active_communities_available: 1,
          unmet_gap: false,
        },
        {
          city: "Munich",
          category: "Evening Language Tandem",
          demand_band: "11 to 14 check ins",
          demand_level: "moderate",
          active_communities_available: 1,
          unmet_gap: true,
        },
      ],
    },
    opportunityRadar: {
      min_cohort_threshold: 5,
      suppressed_cohorts_count: 3,
      privacy_notice:
        "Opportunities are generated solely from consented, aggregated demand bands (k >= 5). No personal profiles or individual check ins are exposed.",
      opportunities: [
        {
          city: "Berlin",
          category: "Senior Digital Literacy",
          demand_band: "17 to 23 check ins",
          demand_level: "high",
          active_communities_count: 0,
          opportunity_type: "missing_community",
          suggested_community_name: "Berlin Senior Digital Care & Smartphone Circle",
          action_recommendation:
            "Zero active groups serve high consented demand in Berlin. Launch an accessible weekly helpdesk with large print guides.",
        },
        {
          city: "Bengaluru",
          category: "Remote Worker Dining Circles",
          demand_band: "14 to 21 check ins",
          demand_level: "high",
          active_communities_count: 0,
          opportunity_type: "missing_community",
          suggested_community_name: "Bengaluru Solo Remote Workers Lunch & Walk",
          action_recommendation:
            "Launch a calm midweek coworking and lunch table for isolated remote engineers.",
        },
        {
          city: "Munich",
          category: "International Student Onboarding",
          demand_band: "27 to 34 check ins",
          demand_level: "very_high",
          active_communities_count: 1,
          opportunity_type: "underserved_capacity",
          suggested_community_name: "Garching Campus Newcomer Buddy Pod",
          action_recommendation:
            "Existing Munich group is at capacity against very high demand. Open a second weekday evening pod near the Garching research campus.",
        },
      ],
    },
    impactSummary: {
      signups: {
        active_registered_users: 417,
        total_registered_accounts: 431,
      },
      memberships: {
        active_memberships: 313,
        total_membership_records: 349,
      },
      matches: {
        recommendations_generated: 943,
        unique_user_community_matches: 629,
        unique_users_matched: 357,
        total_recommendation_deliveries: 943,
      },
      participation: {
        confirmed_participations: 219,
        pending_confirmation_records: 37,
        unique_confirmed_participants: 183,
      },
      fulfilled_requests: {
        confirmed_fulfilled_requests: 147,
        pending_confirmation_fulfilled_requests: 19,
        open_support_requests: 29,
      },
      methodology_note:
        "INVISIBLE separates passive signups from participant confirmed attendance and owner verified support fulfillment, proving real human connection rather than vanity clicks.",
    },
    charityEvents: [
      {
        id: 701,
        title: "Winter Warmth & Student Pantry Drive",
        description:
          "Sort and distribute winter coats, warm tea kits, and non-perishable groceries for newly arrived students and unhoused neighbors.",
        event_date: "2026-12-20",
        event_time: "10:30 AM",
        location: "Giesing Community Hall, Munich",
        event_type: "Food & Essentials Drive",
        cause: "Winter essentials & food security",
        organization_mode: "collaborative",
        partner_ngo_name: "Münchner Tafel & Warmth Initiative",
        status: "upcoming",
        created_by: 101,
        organizer_username: "aarav_muc",
        participant_count: 2,
        is_joined: true,
        collaborating_communities: [
          {
            id: 1,
            name: "Munich International Study & Chai Circle",
            category: "Study Buddy",
            city: "Munich",
          },
          {
            id: 2,
            name: "Isar Weekend Walkers & Tea Club",
            category: "Walking Group",
            city: "Munich",
          },
        ],
        created_at: "2026-12-06T09:00:00Z",
        updated_at: "2026-12-06T09:00:00Z",
      },
      {
        id: 702,
        title: "Senior Digital Help & Tea Afternoon",
        description:
          "One-on-one volunteers helping older adults set up video calls, municipal appointment portals, and safe messaging.",
        event_date: "2026-12-27",
        event_time: "02:30 PM",
        location: "Stadtbibliothek Motorama, Munich",
        event_type: "Digital Literacy Volunteering",
        cause: "Senior digital inclusion",
        organization_mode: "collaborative",
        partner_ngo_name: "Silver Bridge Seniors NGO",
        status: "upcoming",
        created_by: 44,
        organizer_username: "mira_blr",
        participant_count: 1,
        is_joined: false,
        collaborating_communities: [
          {
            id: 5,
            name: "Silver Oaks Digital Bridge",
            category: "Digital Assistance",
            city: "Bengaluru",
          },
        ],
        created_at: "2026-12-07T11:20:00Z",
        updated_at: "2026-12-07T11:20:00Z",
      },
      {
        id: 703,
        title: "English Garden Riverbank Cleanup",
        description:
          "Independent neighborhood cleanup walk along the Isar path followed by warm chai.",
        event_date: "2026-11-30",
        event_time: "09:00 AM",
        location: "Englischer Garten South Entrance, Munich",
        event_type: "Community Cleanup",
        cause: "Neighborhood care & green spaces",
        organization_mode: "independent",
        partner_ngo_name: null,
        status: "completed",
        created_by: 22,
        organizer_username: "lukas_muc",
        participant_count: 1,
        is_joined: true,
        collaborating_communities: [],
        created_at: "2026-11-20T08:00:00Z",
        updated_at: "2026-11-30T13:00:00Z",
      },
    ],
    charityEventParticipants: {
      701: [
        {
          participant_id: 901,
          user_id: 101,
          username: "aarav_muc",
          display_name: "Aarav S.",
          role: "Coordinator",
          status: "joined",
          joined_at: "2026-12-06T09:05:00Z",
          left_at: null,
        },
        {
          participant_id: 902,
          user_id: 205,
          username: "elena_muc",
          display_name: "Elena K.",
          role: "Volunteer",
          status: "joined",
          joined_at: "2026-12-06T14:30:00Z",
          left_at: null,
        },
      ],
      702: [
        {
          participant_id: 903,
          user_id: 44,
          username: "mira_blr",
          display_name: "Mira R.",
          role: "Tech Mentor",
          status: "joined",
          joined_at: "2026-12-07T11:25:00Z",
          left_at: null,
        },
      ],
      703: [
        {
          participant_id: 904,
          user_id: 101,
          username: "aarav_muc",
          display_name: "Aarav S.",
          role: "Volunteer",
          status: "joined",
          joined_at: "2026-11-22T10:00:00Z",
          left_at: null,
        },
      ],
    },
  };
}

export function computeDemoMatches(state: DemoStoreState): MatchingCommunitiesResponse {
  const matchingConsent = state.consents.consents.find(
    (c) => c.category === "interest_matching"
  )?.granted;

  if (!matchingConsent) {
    return {
      matching_enabled: false,
      message:
        "Smart matching is paused because optional interest matching consent is currently off. You remain in full control.",
      total: 0,
      limit: 20,
      offset: 0,
      recommendations: [],
    };
  }

  const userInterests = (state.profile.interests || "")
    .toLowerCase()
    .split(/[,;|\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const userCity = (state.profile.city || "").trim().toLowerCase();
  const userDays = new Set(state.profile.availability?.days || []);
  const userSlots = new Set(state.profile.availability?.time_slots || []);

  const recommendations = state.communities
    .filter((c) => c.is_active)
    .map((community) => {
      let score = 17;
      const reasons: string[] = [];

      const cat = (community.category || "").toLowerCase();
      const desc = (community.description || "").toLowerCase();
      const matchedInterest = userInterests.find(
        (i) => cat.includes(i) || i.includes(cat) || desc.includes(i)
      );
      if (matchedInterest) {
        score += 44;
        reasons.push(`Matched interest with '${community.category}'`);
      }

      if (userCity && community.city?.toLowerCase() === userCity) {
        score += 24;
        reasons.push(`Same city: ${community.city}`);
      }

      const commDays = community.availability?.days || [];
      const overlapDays = commDays.filter((d) => userDays.has(d));
      const commSlots = community.availability?.time_slots || [];
      const overlapSlots = commSlots.filter((s) => userSlots.has(s));

      if (overlapDays.length > 0 || overlapSlots.length > 0) {
        score += 14;
        const parts: string[] = [];
        if (overlapDays.length > 0) parts.push(overlapDays.join(", ").toUpperCase());
        if (overlapSlots.length > 0) parts.push(overlapSlots.join(", "));
        reasons.push(`Shared availability (${parts.join(" · ")})`);
      }

      if (reasons.length === 0) {
        reasons.push("Open active community in network");
      }

      return {
        community_id: community.id,
        name: community.name,
        description: community.description,
        category: community.category,
        city: community.city,
        availability: community.availability,
        relevance_score: Math.min(99, score),
        match_reasons: reasons,
      };
    })
    .sort((a, b) => b.relevance_score - a.relevance_score);

  return {
    matching_enabled: true,
    message:
      "Explainable deterministic matches based solely on your consented profile, city, and optional availability.",
    total: recommendations.length,
    limit: 20,
    offset: 0,
    recommendations,
  };
}

export const DEMO_DELETION_POLICY: AccountDeletionPolicyResponse = {
  confirmation_required: "DELETE MY ACCOUNT",
  deleted_immediately: [
    "Authentication credentials and active JWT sessions",
    "Personal profile including display name, bio, city, and availability",
    "Private check ins and personal identifiers",
  ],
  anonymized_and_retained: [
    "K anonymous aggregated community counts stripped of user identifiers",
    "Immutable consent audit metadata for compliance",
  ],
  protected_community_records: [
    "Publicly created communities remain active without personal attribution",
  ],
  access_revocation:
    "All access tokens are invalidated immediately upon transactional account deletion.",
};
