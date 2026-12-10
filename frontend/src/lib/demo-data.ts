import {
  AccountDeletionPolicyResponse,
  CharityEventParticipantView,
  CharityEventResponse,
  CheckInResponse,
  CommunityMemberView,
  CommunityResponse,
  ConnectionGapsResponse,
  ConsentAuditEntryResponse,
  ConsentOverviewResponse,
  EventRecommendation,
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
import {
  buildSemanticProfile,
  computeSemanticAlignment,
  ExtractedText,
  extractTextFeatures,
  scoreEventLocation,
  scoreLocation,
} from "./semantic";

export interface DemoStoreState {
  user: UserResponse;
  profile: ProfileResponse;
  preferences: PrivacyPreferenceResponse;
  consents: ConsentOverviewResponse;
  consentHistory: ConsentAuditEntryResponse[];
  checkins: CheckInResponse[];
  supportRequests: SupportRequestResponse[];
  communities: CommunityResponse[];
  communityMembers: Record<number, CommunityMemberView[]>;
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
      display_name: "Aarav",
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
      {
        id: 7,
        name: "Mumbai Weekend Cricket & Sports Circle",
        description:
          "Friendly leather-ball and box cricket net sessions, weekend matches, and inclusive outdoor sports meetups in Mumbai.",
        category: "Cricket",
        city: "Mumbai",
        availability: {
          days: ["mon", "tue", "sat", "sun"],
          time_slots: ["evening", "morning"],
        },
        created_by: 55,
        is_active: true,
      },
      {
        id: 8,
        name: "Tech & Coding Peer Builders",
        description:
          "Collaborative programming, AI projects, and quiet co-coding sessions for developers and learners.",
        category: "Coding",
        city: "Bengaluru",
        availability: {
          days: ["wed", "sat"],
          time_slots: ["evening", "flexible"],
        },
        created_by: 58,
        is_active: true,
      },
      {
        id: 9,
        name: "Quiet Book Club & Reading Circle",
        description:
          "Calm monthly book discussions, shared reading hours, and thoughtful peer conversations.",
        category: "Book Clubs",
        city: "Munich",
        availability: {
          days: ["sun"],
          time_slots: ["afternoon", "evening"],
        },
        created_by: 61,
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
        source_type: "invisible_curated",
        verification_status: "verified",
        is_official_partner: false,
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
        source_type: "invisible_curated",
        verification_status: "verified",
        is_official_partner: false,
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
        source_type: "invisible_curated",
        verification_status: "verified",
        is_official_partner: false,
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
        source_type: "invisible_curated",
        verification_status: "verified",
        is_official_partner: false,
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
    communityMembers: {
      1: [
        {
          membership_id: 301,
          user_id: 101,
          username: "aarav_muc",
          display_name: "Aarav",
          status: "active",
          joined_at: "2026-12-03T17:12:00Z",
          left_at: null,
        },
        {
          membership_id: 302,
          user_id: 205,
          username: "elena_muc",
          display_name: "Elena K.",
          status: "active",
          joined_at: "2026-12-01T14:00:00Z",
          left_at: null,
        },
        {
          membership_id: 303,
          user_id: 22,
          username: "lukas_muc",
          display_name: "Lukas M.",
          status: "left",
          joined_at: "2026-10-15T10:00:00Z",
          left_at: "2026-11-18T19:30:00Z",
        },
      ],
      2: [
        {
          membership_id: 304,
          user_id: 205,
          username: "elena_muc",
          display_name: "Elena K.",
          status: "active",
          joined_at: "2026-11-25T16:10:00Z",
          left_at: null,
        },
      ],
      3: [
        {
          membership_id: 305,
          user_id: 22,
          username: "lukas_muc",
          display_name: "Lukas M.",
          status: "active",
          joined_at: "2026-11-20T09:00:00Z",
          left_at: null,
        },
      ],
      5: [
        {
          membership_id: 306,
          user_id: 44,
          username: "mira_blr",
          display_name: "Mira R.",
          status: "active",
          joined_at: "2026-11-12T08:30:00Z",
          left_at: null,
        },
      ],
    },
  };
}

export function computeMatchesFromRecords({
  profile,
  communities,
  memberships,
  checkins,
  consents,
  charityEvents,
}: {
  profile: DemoStoreState["profile"] | null;
  communities: DemoStoreState["communities"];
  memberships: DemoStoreState["memberships"];
  checkins: DemoStoreState["checkins"];
  consents: DemoStoreState["consents"] | null;
  charityEvents: DemoStoreState["charityEvents"];
}): MatchingCommunitiesResponse {
  const matchingConsent = consents?.consents.find(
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
      recommended_events: [],
    };
  }

  const userPhrases = new Set<string>();
  const userTokens = new Set<string>();
  const userStems = new Set<string>();
  const userBigrams = new Set<string>();
  const pastRecordTokens = new Set<string>();

  const mergeFeatures = (ext: ExtractedText, isPastRecord = false) => {
    ext.phrases.forEach((p) => userPhrases.add(p));
    ext.tokens.forEach((t) => {
      userTokens.add(t);
      if (isPastRecord) pastRecordTokens.add(t);
    });
    ext.stems.forEach((s) => userStems.add(s));
    ext.bigrams.forEach((b) => userBigrams.add(b));
  };

  if (profile?.interests) {
    mergeFeatures(extractTextFeatures(profile.interests));
  }

  for (const checkin of checkins) {
    if (checkin.is_private) continue;
    mergeFeatures(extractTextFeatures(checkin.interests));
    if (checkin.connection_need) {
      mergeFeatures(extractTextFeatures(checkin.connection_need));
    }
  }

  // Include past & current community membership records so users get
  // suggestions aligned with the types of communities they previously joined.
  for (const m of memberships) {
    if (m.community?.category) {
      mergeFeatures(extractTextFeatures(m.community.category), true);
    }
    if (m.community?.name) {
      mergeFeatures(extractTextFeatures(m.community.name), true);
    }
  }

  const userSem = buildSemanticProfile({
    phrases: userPhrases,
    tokens: userTokens,
    stems: userStems,
    bigrams: userBigrams,
  });

  const userCityDisplay = (profile?.city || "").trim().replace(/\s+/g, " ");
  const userCity = userCityDisplay.toLowerCase();
  const userDays = new Set(profile?.availability?.days || []);
  const userSlots = new Set(profile?.availability?.time_slots || []);
  const joinedIds = new Set(
    memberships.filter((m) => m.status === "active").map((m) => m.community_id)
  );

  const recommendations = communities
    .filter((c) => c.is_active && !joinedIds.has(c.id))
    .map((community) => {
      const reasons: string[] = [];
      let interestScore = 0;

      const catExt = extractTextFeatures(community.category);
      const nameExt = extractTextFeatures(community.name);
      const descExt = extractTextFeatures(community.description || "");

      const exactCat = Array.from(catExt.phrases).some((p) => userPhrases.has(p));
      const catOverlap = Array.from(catExt.tokens).filter((t) => userTokens.has(t));
      const catStemOverlap = Array.from(catExt.stems).filter((s) => userStems.has(s));

      if (exactCat) {
        interestScore += 50;
        const fromPast = Array.from(catExt.tokens).some((t) =>
          pastRecordTokens.has(t)
        );
        reasons.push(
          fromPast
            ? `Similar to your past community record in '${community.category}'`
            : `Matched interest with category '${community.category}'`
        );
      } else if (catOverlap.length > 0) {
        interestScore += 30;
        reasons.push(`Interest overlap (${catOverlap.join(", ")}) with category '${community.category}'`);
      } else if (catStemOverlap.length > 0) {
        interestScore += 28;
        reasons.push(`Related word match (${catStemOverlap.join(", ")}) with category '${community.category}'`);
      }

      const detailTokens = new Set([...nameExt.tokens, ...descExt.tokens]);
      const detailStems = new Set([...nameExt.stems, ...descExt.stems]);
      const detailOverlap = Array.from(detailTokens).filter((t) => userTokens.has(t));
      const detailStemOverlap = Array.from(detailStems).filter((s) => userStems.has(s));
      if (detailOverlap.length > 0) {
        interestScore += Math.min(10, 5 * detailOverlap.length);
        reasons.push(`Interest keyword match (${detailOverlap.slice(0, 3).join(", ")}) in community details`);
      } else if (detailStemOverlap.length > 0 && !exactCat) {
        interestScore += Math.min(10, 5 * detailStemOverlap.length);
        reasons.push(`Related keyword match (${detailStemOverlap.slice(0, 3).join(", ")}) in community details`);
      }

      if (!exactCat) {
        const commSem = buildSemanticProfile({
          phrases: new Set([...catExt.phrases, ...nameExt.phrases, ...descExt.phrases]),
          tokens: new Set([...catExt.tokens, ...detailTokens]),
          stems: new Set([...catExt.stems, ...detailStems]),
          bigrams: new Set([...catExt.bigrams, ...nameExt.bigrams, ...descExt.bigrams]),
        });
        const { similarity, reasons: semReasons } = computeSemanticAlignment(userSem, commSem);
        if (similarity >= 0.12) {
          const semScore = Math.max(18, Math.min(46, Math.round(46 * similarity)));
          if (semScore > interestScore) {
            interestScore = semScore;
          }
          if (semReasons.length > 0) {
            reasons.push(semReasons[0]);
          }
        }
      }

      interestScore = Math.min(60, interestScore);
      if (interestScore === 0) return null;

      const loc = scoreLocation(userCity, community.city);
      if (loc.reason) reasons.push(loc.reason);

      let availScore = 0;
      const commDays = community.availability?.days || [];
      const overlapDays = commDays.filter((d) => userDays.has(d));
      if (overlapDays.length > 0) {
        availScore += 8;
        reasons.push(`Schedule aligns on ${overlapDays.join(", ")}`);
      }
      const commSlots = community.availability?.time_slots || [];
      const overlapSlots = commSlots.filter((s) => userSlots.has(s));
      if (overlapSlots.length > 0) {
        availScore += 7;
        reasons.push(`Time slot aligns (${overlapSlots.join(", ")})`);
      }

      return {
        community_id: community.id,
        name: community.name,
        description: community.description,
        category: community.category,
        city: community.city,
        availability: community.availability,
        relevance_score: Math.min(100, interestScore + loc.score + availScore),
        match_reasons: reasons,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => b.relevance_score - a.relevance_score);

  const matchedCommunityIds = new Set(recommendations.map((r) => r.community_id));
  const recommended_events: EventRecommendation[] = charityEvents
    .filter((ev) => ev.status === "upcoming")
    .map((ev) => {
      const evReasons: string[] = [];
      let topicScore = 0;

      const evExt = extractTextFeatures(
        `${ev.event_type}, ${ev.cause}, ${ev.title}, ${ev.description || ""}`
      );
      const literalHits = Array.from(evExt.tokens).filter((t) => userTokens.has(t));
      if (literalHits.length > 0) {
        topicScore += Math.min(35, 15 + 5 * literalHits.length);
        evReasons.push(`Matches interest keywords (${literalHits.slice(0, 3).join(", ")})`);
      } else {
        const evSem = buildSemanticProfile(evExt);
        const { similarity, reasons: semReasons } = computeSemanticAlignment(userSem, evSem);
        if (similarity >= 0.12) {
          topicScore += Math.max(18, Math.min(35, Math.round(35 * similarity)));
          if (semReasons.length > 0) {
            evReasons.push(semReasons[0]);
          }
        }
      }

      const collabIds = ev.collaborating_communities.map((c) => c.id);
      let collabScore = 0;
      if (collabIds.some((id) => joinedIds.has(id))) {
        collabScore = 30;
        evReasons.push("Collaborates with a community you joined");
      } else if (collabIds.some((id) => matchedCommunityIds.has(id))) {
        collabScore = 20;
        evReasons.push("Collaborates with one of your recommended communities");
      }

      if (topicScore === 0 && collabScore === 0) return null;

      const evLoc = scoreEventLocation(userCity, userCityDisplay, ev.location);
      if (evLoc.reason) evReasons.push(evLoc.reason);

      return {
        event_id: ev.id,
        title: ev.title,
        description: ev.description,
        event_date: ev.event_date,
        event_time: ev.event_time,
        location: ev.location,
        event_type: ev.event_type,
        cause: ev.cause,
        organization_mode: ev.organization_mode,
        partner_ngo_name: ev.partner_ngo_name,
        participant_count: ev.participant_count,
        is_joined: ev.is_joined,
        relevance_score: Math.min(100, topicScore + collabScore + evLoc.score),
        match_reasons: evReasons,
      };
    })
    .filter((item): item is EventRecommendation => item !== null)
    .sort((a, b) => b.relevance_score - a.relevance_score);

  return {
    matching_enabled: true,
    message: `Found ${recommendations.length} matching active community recommendation(s).`,
    total: recommendations.length,
    limit: 20,
    offset: 0,
    recommendations,
    recommended_events,
  };
}

export function computeDemoMatches(
  state: DemoStoreState
): MatchingCommunitiesResponse {
  return computeMatchesFromRecords({
    profile: state.profile,
    communities: state.communities,
    memberships: state.memberships,
    checkins: state.checkins,
    consents: state.consents,
    charityEvents: state.charityEvents,
  });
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
