"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { MotionConfig } from "framer-motion";
import { invisibleApi, SessionMode } from "@/lib/api";
import { CalendarEventInput } from "@/lib/calendar";
import { LOCALES, LocaleDictionary } from "@/lib/i18n";
import {
  AppLocale,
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
  ViewPerspective,
  WorkspaceTab,
} from "@/lib/types";

interface ToastMessage {
  id: number;
  title: string;
  tone: "teal" | "emerald" | "amber" | "coral";
}

interface AppContextValue {
  isAuthenticated: boolean;
  sessionMode: SessionMode;
  backendHealth: { online: boolean; dbConnected: boolean };
  locale: AppLocale;
  dict: LocaleDictionary;
  setLocale: (loc: AppLocale) => void;
  isLight: boolean;
  toggleLight: () => void;
  comfortRead: boolean;
  toggleComfortRead: () => void;
  perspective: ViewPerspective;
  setPerspective: (p: ViewPerspective) => void;
  activeTab: WorkspaceTab;
  setActiveTab: (t: WorkspaceTab) => void;
  loading: boolean;

  user: UserResponse | null;
  profile: ProfileResponse | null;
  preferences: PrivacyPreferenceResponse | null;
  consents: ConsentOverviewResponse | null;
  consentHistory: ConsentAuditEntryResponse[];
  checkins: CheckInResponse[];
  supportRequests: SupportRequestResponse[];
  communities: CommunityResponse[];
  memberships: MyMembershipResponse[];
  resources: ResourceResponse[];
  matches: MatchingCommunitiesResponse | null;
  connectionGaps: ConnectionGapsResponse | null;
  opportunityRadar: OpportunityRadarResponse | null;
  impactSummary: ImpactSummaryResponse | null;
  participations: ParticipationResponse[];
  charityEvents: CharityEventResponse[];

  toasts: ToastMessage[];
  notify: (title: string, tone?: ToastMessage["tone"]) => void;
  calendarOpen: boolean;
  calendarFocusedEvent: CalendarEventInput | null;
  openCalendar: (event?: CalendarEventInput) => void;
  closeCalendar: () => void;
  enterDemoSandbox: (initialTab?: WorkspaceTab) => Promise<void>;
  loginLive: (email: string, password: string) => Promise<void>;
  registerLive: (email: string, username: string, password: string) => Promise<void>;
  signOut: () => void;
  refreshAll: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sessionMode, setSessionMode] = useState<SessionMode>("demo");
  const [backendHealth, setBackendHealth] = useState({
    online: false,
    dbConnected: false,
  });
  const [locale, setLocale] = useState<AppLocale>("en");
  const [isLight, setIsLight] = useState(true);
  const [comfortRead, setComfortRead] = useState(false);
  const [perspective, setPerspective] = useState<ViewPerspective>("individual");
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("overview");
  const [loading, setLoading] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarFocusedEvent, setCalendarFocusedEvent] =
    useState<CalendarEventInput | null>(null);

  const openCalendar = useCallback((event?: CalendarEventInput) => {
    setCalendarFocusedEvent(event ?? null);
    setCalendarOpen(true);
  }, []);

  const closeCalendar = useCallback(() => {
    setCalendarOpen(false);
  }, []);

  const [user, setUser] = useState<UserResponse | null>(null);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [preferences, setPreferences] =
    useState<PrivacyPreferenceResponse | null>(null);
  const [consents, setConsents] = useState<ConsentOverviewResponse | null>(null);
  const [consentHistory, setConsentHistory] = useState<
    ConsentAuditEntryResponse[]
  >([]);
  const [checkins, setCheckins] = useState<CheckInResponse[]>([]);
  const [supportRequests, setSupportRequests] = useState<
    SupportRequestResponse[]
  >([]);
  const [communities, setCommunities] = useState<CommunityResponse[]>([]);
  const [memberships, setMemberships] = useState<MyMembershipResponse[]>([]);
  const [resources, setResources] = useState<ResourceResponse[]>([]);
  const [matches, setMatches] = useState<MatchingCommunitiesResponse | null>(
    null
  );
  const [connectionGaps, setConnectionGaps] =
    useState<ConnectionGapsResponse | null>(null);
  const [opportunityRadar, setOpportunityRadar] =
    useState<OpportunityRadarResponse | null>(null);
  const [impactSummary, setImpactSummary] =
    useState<ImpactSummaryResponse | null>(null);
  const [participations, setParticipations] = useState<ParticipationResponse[]>(
    []
  );
  const [charityEvents, setCharityEvents] = useState<CharityEventResponse[]>(
    []
  );

  const notify = useCallback(
    (title: string, tone: ToastMessage["tone"] = "teal") => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, title, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  useEffect(() => {
    document.documentElement.classList.toggle("light-theme", isLight);
    document.documentElement.classList.toggle("dark-theme", !isLight);
  }, [isLight]);

  useEffect(() => {
    document.documentElement.classList.toggle("comfort-read", comfortRead);
  }, [comfortRead]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    invisibleApi.checkBackendHealth().then(setBackendHealth);
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      const [
        meData,
        profileData,
        prefsData,
        consentsData,
        historyData,
        checkinsData,
        requestsData,
        communitiesData,
        membershipsData,
        resourcesData,
        matchesData,
        gapsData,
        radarData,
        impactData,
        partData,
        charityEventsData,
      ] = await Promise.all([
        invisibleApi.getMe(),
        invisibleApi.getProfile(),
        invisibleApi.getPrivacyPreferences(),
        invisibleApi.getConsents(),
        invisibleApi.getConsentHistory(),
        invisibleApi.getCheckins(),
        invisibleApi.getSupportRequests(),
        invisibleApi.getCommunities(),
        invisibleApi.getMyMemberships(),
        invisibleApi.getResources(),
        invisibleApi.getMatchingCommunities(),
        invisibleApi.getConnectionGaps(),
        invisibleApi.getOpportunityRadar(),
        invisibleApi.getImpactSummary(),
        invisibleApi.getMyParticipations(),
        invisibleApi.getCharityEvents(),
      ]);

      setUser(meData);
      setProfile(profileData);
      setPreferences(prefsData);
      setConsents(consentsData);
      setConsentHistory(historyData);
      setCheckins(checkinsData);
      setSupportRequests(requestsData);
      setCommunities(communitiesData);
      setMemberships(membershipsData);
      setResources(resourcesData);
      setMatches(matchesData);
      setConnectionGaps(gapsData);
      setOpportunityRadar(radarData);
      setImpactSummary(impactData);
      setParticipations(partData);
      setCharityEvents(charityEventsData);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (invisibleApi.getMode() === "live" && invisibleApi.getToken()) {
      setSessionMode("live");
      setIsAuthenticated(true);
      refreshAll().catch(() => {
        invisibleApi.logout();
        setSessionMode("demo");
        setIsAuthenticated(false);
      });
    }
  }, [refreshAll]);

  const enterDemoSandbox = useCallback(
    async (initialTab: WorkspaceTab = "overview") => {
      invisibleApi.setMode("demo");
      setSessionMode("demo");
      setActiveTab(initialTab);
      setIsAuthenticated(true);
      await refreshAll();
      notify("Entered interactive workspace with sample community data.", "teal");
    },
    [notify, refreshAll]
  );

  const loginLive = useCallback(
    async (email: string, password: string) => {
      await invisibleApi.login(email, password);
      setSessionMode("live");
      setIsAuthenticated(true);
      await refreshAll();
      notify("Signed in to your account.", "emerald");
    },
    [notify, refreshAll]
  );

  const registerLive = useCallback(
    async (email: string, username: string, password: string) => {
      await invisibleApi.register(email, username, password);
      await invisibleApi.login(email, password);
      setSessionMode("live");
      setIsAuthenticated(true);
      await refreshAll();
      notify("Account created with privacy first defaults.", "emerald");
    },
    [notify, refreshAll]
  );

  const signOut = useCallback(() => {
    invisibleApi.logout();
    setSessionMode("demo");
    setIsAuthenticated(false);
    setUser(null);
    setActiveTab("overview");
    notify("Signed out of workspace.", "amber");
  }, [notify]);

  const handlePerspectiveChange = useCallback((next: ViewPerspective) => {
    setPerspective(next);
    if (next === "organizer") {
      setActiveTab((prev) =>
        prev === "matching" || prev === "checkin" ? "radar" : prev
      );
    } else {
      setActiveTab((prev) => (prev === "radar" ? "matching" : prev));
    }
  }, []);

  return (
    <AppContext.Provider
      value={{
        isAuthenticated,
        sessionMode,
        backendHealth,
        locale,
        dict: LOCALES[locale],
        setLocale,
        isLight,
        toggleLight: () => setIsLight((v) => !v),
        comfortRead,
        toggleComfortRead: () => setComfortRead((v) => !v),
        perspective,
        setPerspective: handlePerspectiveChange,
        activeTab,
        setActiveTab,
        loading,
        user,
        profile,
        preferences,
        consents,
        consentHistory,
        checkins,
        supportRequests,
        communities,
        memberships,
        resources,
        matches,
        connectionGaps,
        opportunityRadar,
        impactSummary,
        participations,
        charityEvents,
        toasts,
        notify,
        calendarOpen,
        calendarFocusedEvent,
        openCalendar,
        closeCalendar,
        enterDemoSandbox,
        loginLive,
        registerLive,
        signOut,
        refreshAll,
      }}
    >
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
