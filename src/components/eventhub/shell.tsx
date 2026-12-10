import { Link, useNavigate, useRouterState, useHydrated } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BarChart3,
  Globe,
  LayoutDashboard,
  CalendarDays,
  Plus,
  PanelsTopLeft,
  ListChecks,
  Ticket,
  Users,
  Settings,
  LogOut,
  ChevronLeft,
  Menu,
  Search,
  Bell,
  ArrowUpRight,
  LifeBuoy,
  ShieldCheck,
  CheckCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Brand } from "./common";
import { useHub } from "./store";
import { AuthScreen } from "./auth";

export function Shell({ children }: { children: ReactNode }) {
  const {
    apiMode,
    wsConnected,
    organization,
    events,
    participants,
    liveNotifications,
    unreadCount,
    markNotificationsRead,
    session,
    logout,
  } = useHub();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [unread, setUnread] = useState(true);
  const [help, setHelp] = useState(false);
  const [workspaceMenu, setWorkspaceMenu] = useState<"sidebar" | "topbar" | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const hydrated = useHydrated();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((open) => !open);
        setNotifications(false);
        setWorkspaceMenu(null);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifications(false);
        setWorkspaceMenu(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    } else {
      setQuery("");
    }
  }, [searchOpen]);

  if (!session) return <AuthScreen mode="login" />;

  const routeEventId = path.match(/^\/events\/([^/]+)/)?.[1];
  const firstId =
    routeEventId && events.some((e) => e.id === routeEventId)
      ? routeEventId
      : (events[0]?.id ?? "tech-forward");
  const q = query.trim().toLowerCase();

  const quickPages = [
    { label: "Overview", to: "/dashboard", meta: "Workspace dashboard" },
    { label: "My events", to: "/events", meta: `${events.length} events` },
    { label: "Create event", to: "/events/create", meta: "New event wizard" },
    { label: "Participants", to: "/participants", meta: `${participants.length} attendees` },
    { label: "Analytics", to: "/analytics", meta: "Registrations & check-ins" },
    { label: "Organization settings", to: "/settings", meta: organization.name },
    { label: "Public events site", to: "/discover", meta: "Discover page" },
    { label: "Platform admin console", to: "/admin/login", meta: "Separate admin sign-in" },
  ];

  const matchedPages = quickPages.filter(
    (item) => !q || `${item.label} ${item.meta}`.toLowerCase().includes(q),
  );
  const matchedEvents = events.filter(
    (e) => !q || `${e.name} ${e.category} ${e.city} ${e.venue}`.toLowerCase().includes(q),
  );
  const matchedParticipants = participants
    .filter((p) => !q || `${p.name} ${p.email} ${p.ticket}`.toLowerCase().includes(q))
    .slice(0, 5);

  function handleLogout() {
    setWorkspaceMenu(null);
    setNotifications(false);
    void logout();
    toast.success("Signed out of workspace.");
  }

  return (
    <div
      className={`app-shell ${collapsed ? "collapsed" : ""}`}
      onKeyDown={(e) => {
        if (e.key === "Escape" && window.matchMedia("(max-width: 800px)").matches)
          setCollapsed(false);
      }}
    >
      {collapsed && (
        <button
          className="navigation-backdrop"
          aria-label="Close navigation"
          onClick={() => setCollapsed(false)}
        />
      )}
      <aside
        id="workspace-navigation"
        className="sidebar"
        onClickCapture={(e) => {
          if (
            e.target instanceof Element &&
            e.target.closest("a") &&
            window.matchMedia("(max-width: 800px)").matches
          )
            setCollapsed(false);
        }}
      >
        <Link to="/" className="brand-link">
          <Brand />
        </Link>

        <div className="workspace-switch">
          <span className="workspace-avatar">
            {organization.name[0]?.toUpperCase() ?? "A"}
            <span />
          </span>
          <span>
            <b>{organization.name}</b>
            <small>Organization workspace</small>
          </span>
        </div>

        <div className="nav-caption">WORKSPACE</div>
        <nav aria-label="Main navigation">
          <Link to="/" className={path === "/" || path === "/dashboard" ? "active" : ""}>
            <LayoutDashboard size={18} />
            <span>Overview</span>
          </Link>
          <Link to="/events" className={path === "/events" ? "active" : ""}>
            <CalendarDays size={18} />
            <span>My events</span>
            <small>{events.length}</small>
          </Link>
          <Link to="/events/create" className={path === "/events/create" ? "active" : ""}>
            <Plus size={18} />
            <span>Create event</span>
          </Link>
          <div className="nav-divider" />
          <div className="nav-caption">EVENT TOOLS</div>
          <Link
            to="/events/$id/landing-page"
            params={{ id: firstId }}
            className={path.includes("landing-page") ? "active" : ""}
          >
            <PanelsTopLeft size={18} />
            <span>Landing page builder</span>
          </Link>
          <Link
            to="/events/$id/registration-form"
            params={{ id: firstId }}
            className={path.includes("registration-form") ? "active" : ""}
          >
            <ListChecks size={18} />
            <span>Registration forms</span>
          </Link>
          <Link
            to="/events/$id/tickets"
            params={{ id: firstId }}
            className={path.includes("tickets") ? "active" : ""}
          >
            <Ticket size={18} />
            <span>Ticket categories</span>
          </Link>
          <Link to="/participants" className={path.includes("participants") ? "active" : ""}>
            <Users size={18} />
            <span>Participants</span>
          </Link>
          <Link to="/analytics" className={path === "/analytics" ? "active" : ""}>
            <BarChart3 size={18} />
            <span>Analytics</span>
          </Link>
          <Link to="/discover">
            <Globe size={18} />
            <span>Public events site</span>
          </Link>
        </nav>
        <div className="sidebar-bottom">
          <nav>
            <Link to="/settings" className={path === "/settings" ? "active" : ""}>
              <Settings size={18} />
              <span>Organization settings</span>
            </Link>
            <button onClick={() => setHelp(!help)}>
              <LifeBuoy size={18} />
              <span>Help &amp; resources</span>
              <ArrowUpRight size={14} />
            </button>
          </nav>
          <div className="profile">
            <span className="profile-avatar">RK</span>
            <span>
              <b>Ritik Kumar</b>
              <small>Organization admin</small>
            </span>
            <button aria-label="Log out" onClick={handleLogout}>
              <LogOut size={16} />
            </button>
          </div>
          <button
            className="collapse-control"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <ChevronLeft size={15} />
            <span>Collapse sidebar</span>
          </button>
        </div>
      </aside>
      <div className="main-area">
        <header className="topbar">
          <div className="row">
            <button
              className="icon-button menu-toggle"
              onClick={() => setCollapsed(!collapsed)}
              aria-label="Toggle navigation"
              aria-expanded={collapsed}
              aria-controls="workspace-navigation"
            >
              <Menu size={18} />
            </button>
            <span className="breadcrumb">
              Workspace <span>/</span>{" "}
              <b>
                {path.includes("landing-page")
                  ? "Landing page builder"
                  : path.includes("registration-form")
                    ? "Registration form builder"
                    : path.includes("tickets")
                      ? "Ticket categories"
                      : path.includes("participants")
                        ? "Participants"
                        : path === "/events/create"
                          ? "Create event"
                          : path.includes("events")
                            ? "My events"
                            : path === "/settings"
                              ? "Settings"
                              : "Overview"}
              </b>
            </span>
          </div>
          <div className="row topbar-actions">
            <button
              type="button"
              className="header-search"
              onClick={() => {
                setSearchOpen(true);
                setNotifications(false);
                setWorkspaceMenu(null);
              }}
            >
              <Search size={16} />
              <span>Search anything...</span>
              <kbd>⌘ K</kbd>
            </button>

            <button
              type="button"
              className="notification-button"
              aria-label="Notifications"
              aria-expanded={notifications}
              onClick={() => {
                setNotifications(!notifications);
                setWorkspaceMenu(null);
              }}
            >
              <Bell size={18} />
              {(apiMode ? unreadCount > 0 : unread) && <i />}
            </button>

            <button
              type="button"
              className="topbar-workspace-btn"
              aria-expanded={workspaceMenu === "topbar"}
              onClick={() => {
                setWorkspaceMenu(workspaceMenu === "topbar" ? null : "topbar");
                setNotifications(false);
              }}
            >
              <span className="demo-pill">
                {session === "demo" ? "Demo workspace" : organization.name}
              </span>
              <span className="topbar-avatar">RK</span>
            </button>
          </div>
        </header>

        {workspaceMenu === "topbar" && (
          <div className="workspace-popover topbar-popover" role="menu">
            <div className="workspace-popover-head">
              <b>{organization.name}</b>
              <small>
                {session === "demo" ? "Demo workspace" : "Organization session"} ·{" "}
                {organization.email}
              </small>
            </div>
            <Link to="/settings" role="menuitem" onClick={() => setWorkspaceMenu(null)}>
              <Settings size={14} /> Organization settings
            </Link>
            <Link to="/discover" role="menuitem" onClick={() => setWorkspaceMenu(null)}>
              <Globe size={14} /> Public events site
            </Link>
            <Link to="/admin/login" role="menuitem" onClick={() => setWorkspaceMenu(null)}>
              <ShieldCheck size={14} /> Admin console
            </Link>
            <button type="button" className="danger" role="menuitem" onClick={handleLogout}>
              <LogOut size={14} /> Log out
            </button>
          </div>
        )}

        {notifications && (
          <div className="notification-popover">
            <div className="row between">
              <h3>
                Notifications {apiMode && wsConnected ? <small style={{ color: "#16a34a" }}>● Live</small> : null}
              </h3>
              {(apiMode ? unreadCount > 0 : unread) && (
                <button
                  type="button"
                  className="text-link"
                  onClick={() => {
                    if (apiMode) markNotificationsRead();
                    else setUnread(false);
                    toast.success("Notifications marked as read.");
                  }}
                >
                  <CheckCheck size={13} /> Mark read
                </button>
              )}
            </div>
            <div className="notification-list">
              {apiMode && liveNotifications.length > 0
                ? liveNotifications.slice(0, 6).map((n) =>
                    n.eventId ? (
                      <Link
                        key={n.id}
                        to="/events/$id/participants"
                        params={{ id: n.eventId }}
                        className="notification-item"
                        onClick={() => {
                          markNotificationsRead();
                          setNotifications(false);
                        }}
                      >
                        <b>{n.title}</b>
                        <small>{n.message}</small>
                      </Link>
                    ) : (
                      <Link
                        key={n.id}
                        to="/participants"
                        className="notification-item"
                        onClick={() => {
                          markNotificationsRead();
                          setNotifications(false);
                        }}
                      >
                        <b>{n.title}</b>
                        <small>{n.message}</small>
                      </Link>
                    )
                  )
                : participants.slice(0, 4).map((p) => {
                    const ev = events.find((e) => e.id === p.eventId);
                    return (
                      <Link
                        key={p.id}
                        to="/participants"
                        className="notification-item"
                        onClick={() => {
                          if (apiMode) markNotificationsRead();
                          else setUnread(false);
                          setNotifications(false);
                        }}
                      >
                        <b>{p.name}</b>
                        <small>
                          {p.ticket} · {ev?.name ?? "Event registration"}
                        </small>
                      </Link>
                    );
                  })}
            </div>
            <Link
              to="/participants"
              className="notification-footer-link"
              onClick={() => {
                if (apiMode) markNotificationsRead();
                else setUnread(false);
                setNotifications(false);
              }}
            >
              View all participants →
            </Link>
          </div>
        )}

        {help && (
          <div className="help-banner">
            <span>
              Demo workspace · Explore the editors, publish an event, and try a registration.
              Changes last until refresh.
            </span>
            <button onClick={() => setHelp(false)}>Dismiss</button>
          </div>
        )}

        <main>
          {hydrated && (
            <span data-testid="app-ready" className="sr-only">
              Ready
            </span>
          )}
          {children}
        </main>
        <footer className="app-footer">
          <span>© 2026 TicketNest. Made for meaningful connections.</span>
          <span>
            <i />
            All systems operational <span className="footer-divider">·</span> Demo mode
          </span>
        </footer>
      </div>

      {searchOpen && (
        <div className="command-backdrop" onClick={() => setSearchOpen(false)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Search workspace"
            className="command-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="command-input-row">
              <Search size={17} />
              <input
                ref={searchInputRef}
                aria-label="Search events, participants, or pages"
                placeholder="Search events, participants, or pages..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button
                type="button"
                className="icon-button"
                aria-label="Close search"
                onClick={() => setSearchOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="command-results">
              {matchedEvents.length > 0 && (
                <div className="command-group">
                  <span className="command-group-title">EVENTS</span>
                  {matchedEvents.map((e) => (
                    <button
                      key={e.id}
                      type="button"
                      className="command-item"
                      onClick={() => {
                        setSearchOpen(false);
                        void navigate({ to: "/events/$id", params: { id: e.id } });
                      }}
                    >
                      <CalendarDays size={15} />
                      <span>
                        <b>{e.name}</b>
                        <small>
                          {e.category} · {e.city} · {e.status}
                        </small>
                      </span>
                      <ArrowUpRight size={14} />
                    </button>
                  ))}
                </div>
              )}

              {matchedParticipants.length > 0 && (
                <div className="command-group">
                  <span className="command-group-title">PARTICIPANTS</span>
                  {matchedParticipants.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="command-item"
                      onClick={() => {
                        setSearchOpen(false);
                        void navigate({ to: "/participants" });
                      }}
                    >
                      <Users size={15} />
                      <span>
                        <b>{p.name}</b>
                        <small>
                          {p.email} · {p.ticket}
                        </small>
                      </span>
                      <ArrowUpRight size={14} />
                    </button>
                  ))}
                </div>
              )}

              {matchedPages.length > 0 && (
                <div className="command-group">
                  <span className="command-group-title">WORKSPACE PAGES</span>
                  {matchedPages.map((item) => (
                    <button
                      key={item.to}
                      type="button"
                      className="command-item"
                      onClick={() => {
                        setSearchOpen(false);
                        void navigate({ to: item.to });
                      }}
                    >
                      <LayoutDashboard size={15} />
                      <span>
                        <b>{item.label}</b>
                        <small>{item.meta}</small>
                      </span>
                      <ArrowUpRight size={14} />
                    </button>
                  ))}
                </div>
              )}

              {matchedEvents.length === 0 &&
                matchedParticipants.length === 0 &&
                matchedPages.length === 0 && (
                  <p className="command-empty">No matching events, participants, or pages.</p>
                )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
