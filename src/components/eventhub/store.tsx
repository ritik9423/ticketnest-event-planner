import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  initialEvents,
  initialParticipants,
  type HubEvent,
  type Participant,
} from "@/services/mock";
import {
  getAccessToken,
  getNotificationWsUrl,
  getStoredSessionRole,
  isApiConfigured,
  resolveAssetUrl,
  setAccessToken,
  setStoredSessionRole,
} from "@/services/api";
import { authService } from "@/services/authService";
import { eventService } from "@/services/eventService";
import { organizationService } from "@/services/organizationService";
import { registrationService } from "@/services/registrationService";

export type Organization = {
  name: string;
  email: string;
  phone: string;
  description: string;
  logo: string;
};

export type LiveNotification = {
  id: string;
  type: string;
  title: string;
  message: string;
  eventId?: string;
  registrationCode?: string;
  createdAt: string;
  read?: boolean;
};

type Store = {
  apiMode: boolean;
  loading: boolean;
  wsConnected: boolean;
  events: HubEvent[];
  participants: Participant[];
  liveNotifications: LiveNotification[];
  unreadCount: number;
  organization: Organization;
  session: "demo" | "organization" | "admin" | null;
  setSession: (v: "demo" | "organization" | "admin" | null) => void;
  setEvents: (events: HubEvent[]) => void;
  setParticipants: (participants: Participant[]) => void;
  saveEvent: (e: HubEvent) => void;
  deleteEvent: (id: string) => void;
  addParticipant: (p: Participant) => void;
  setOrganization: (o: Organization) => void;
  markNotificationsRead: () => void;
  refreshWorkspace: () => Promise<void>;
  logout: () => Promise<void>;
};

const EMPTY_ORG: Organization = {
  name: "",
  email: "",
  phone: "",
  description: "",
  logo: "",
};

const DEMO_ORG: Organization = {
  name: "Acme Collective",
  email: "hello@acmecollective.com",
  phone: "+1 415 555 0100",
  description: "Bringing people and ideas together.",
  logo: "",
};

function normalizeEvent(e: HubEvent): HubEvent {
  return {
    ...e,
    banner: resolveAssetUrl(e.banner),
    logo: resolveAssetUrl(e.logo),
    sections: e.sections ?? [],
    fields: e.fields ?? [],
    tickets: e.tickets ?? [],
  };
}

const Context = createContext<Store | null>(null);

export function HubProvider({ children }: { children: ReactNode }) {
  const [events, setEventsState] = useState<HubEvent[]>(() =>
    isApiConfigured ? [] : initialEvents,
  );
  const [participants, setParticipantsState] = useState<Participant[]>(() =>
    isApiConfigured ? [] : initialParticipants,
  );
  const [session, setSessionState] = useState<Store["session"]>(() =>
    isApiConfigured ? null : "demo",
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const [liveNotifications, setLiveNotifications] = useState<LiveNotification[]>([]);
  const [organization, setOrganizationState] = useState<Organization>(() =>
    isApiConfigured ? EMPTY_ORG : DEMO_ORG,
  );

  const setSession = useCallback((next: Store["session"]) => {
    setSessionState(next);
    if (isApiConfigured) {
      setStoredSessionRole(next === "organization" || next === "admin" ? next : null);
      if (!next) {
        setAccessToken(null);
        setEventsState([]);
        setParticipantsState([]);
        setLiveNotifications([]);
        setWsConnected(false);
        setOrganizationState(EMPTY_ORG);
      }
    }
  }, []);

  const refreshWorkspace = useCallback(async () => {
    if (!isApiConfigured || !getAccessToken() || getStoredSessionRole() !== "organization") {
      return;
    }
    setLoading(true);
    try {
      const [orgRes, eventsRes, regsRes] = await Promise.all([
        organizationService.get(),
        eventService.list(),
        registrationService.listAll(),
      ]);
      const org = orgRes.data as Organization;
      setOrganizationState({
        name: org.name ?? "",
        email: org.email ?? "",
        phone: org.phone ?? "",
        description: org.description ?? "",
        logo: resolveAssetUrl(org.logo ?? ""),
      });
      setEventsState(((eventsRes.data as HubEvent[]) ?? []).map(normalizeEvent));
      setParticipantsState((regsRes.data as Participant[]) ?? []);
    } catch {
      if (!getAccessToken()) {
        setSessionState(null);
        setEventsState([]);
        setParticipantsState([]);
        setLiveNotifications([]);
        setOrganizationState(EMPTY_ORG);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isApiConfigured) return;
    const storedRole = getAccessToken() ? getStoredSessionRole() : null;
    if (storedRole && session !== storedRole) {
      setSessionState(storedRole);
      return;
    }
    if (session === "organization" && getAccessToken()) {
      void refreshWorkspace();
    }
  }, [session, refreshWorkspace]);

  // Live WebSocket subscription for organization workspace
  useEffect(() => {
    if (!isApiConfigured || session !== "organization" || typeof WebSocket === "undefined") {
      return;
    }
    const token = getAccessToken();
    const wsUrl = token ? getNotificationWsUrl(token) : null;
    if (!wsUrl) return;

    let closedByEffect = false;
    let socket: WebSocket | null = null;
    let reconnectTimer: number | undefined;

    const connect = () => {
      if (closedByEffect) return;
      socket = new WebSocket(wsUrl);
      socket.onopen = () => {
        if (!closedByEffect) setWsConnected(true);
      };
      socket.onmessage = (event) => {
        try {
          const item = JSON.parse(String(event.data)) as LiveNotification;
          setLiveNotifications((old) => [{ ...item, read: false }, ...old].slice(0, 20));
          toast.info(`${item.title}: ${item.message}`);
          void refreshWorkspace();
        } catch {
          // ignore malformed frame
        }
      };
      socket.onclose = () => {
        setWsConnected(false);
        if (!closedByEffect && getAccessToken() && getStoredSessionRole() === "organization") {
          reconnectTimer = window.setTimeout(connect, 3000);
        }
      };
      socket.onerror = () => {
        socket?.close();
      };
    };

    connect();
    return () => {
      closedByEffect = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      socket?.close();
      setWsConnected(false);
    };
  }, [session, refreshWorkspace]);

  const markNotificationsRead = useCallback(() => {
    setLiveNotifications((old) => old.map((n) => ({ ...n, read: true })));
  }, []);

  const logout = useCallback(async () => {
    if (isApiConfigured && getAccessToken()) {
      try {
        await authService.logout();
      } catch {
        // Token cleared in authService.logout finally block
      }
    }
    setSession(null);
  }, [setSession]);

  const unreadCount = liveNotifications.filter((n) => !n.read).length;

  return (
    <Context.Provider
      value={{
        apiMode: isApiConfigured,
        loading,
        wsConnected,
        events,
        participants,
        liveNotifications,
        unreadCount,
        organization,
        session,
        setSession,
        setEvents: (list) => setEventsState(list.map(normalizeEvent)),
        setParticipants: setParticipantsState,
        setOrganization: (o) =>
          setOrganizationState({ ...o, logo: resolveAssetUrl(o.logo ?? "") }),
        saveEvent: (e) => {
          const normalized = normalizeEvent(e);
          setEventsState((old) =>
            old.some((x) => x.id === normalized.id)
              ? old.map((x) => (x.id === normalized.id ? normalized : x))
              : [...old, normalized],
          );
        },
        deleteEvent: (id) => setEventsState((old) => old.filter((e) => e.id !== id)),
        addParticipant: (p) => {
          setParticipantsState((old) => [p, ...old]);
          setEventsState((old) =>
            old.map((e) =>
              e.id === p.eventId
                ? {
                    ...e,
                    registrations: e.registrations + 1,
                    tickets: e.tickets.map((t) =>
                      t.name === p.ticket ? { ...t, used: t.used + 1 } : t,
                    ),
                  }
                : e,
            ),
          );
        },
        markNotificationsRead,
        refreshWorkspace,
        logout,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useHub() {
  const value = useContext(Context);
  if (!value) throw new Error("TicketNest provider missing");
  return value;
}
