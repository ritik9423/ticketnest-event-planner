import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Building2,
  CalendarDays,
  Users,
  LayoutDashboard,
  LogOut,
  Search,
  ArrowLeft,
  ArrowUpRight,
  Menu,
  X,
  ShieldCheck,
  Settings,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { adminService } from "@/services/adminService";
import { getAccessToken, getApiError, getNotificationWsUrl } from "@/services/api";
import type { HubEvent, Participant } from "@/services/mock";
import { useHub, type LiveNotification } from "./store";
import { Brand, PageHeading, Badge, Modal, Empty } from "./common";
import { AdminLogin } from "./admin-login";

type AdminOrg = {
  id: string;
  name: string;
  email: string;
  active: boolean;
  eventCount?: number;
  registrationCount?: number;
};

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function Admin({
  screen,
}: {
  screen: "dashboard" | "organizations" | "events" | "registrations";
}) {
  const { apiMode, events: demoEvents, participants: demoParticipants, session, setSession, saveEvent, logout } = useHub();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [active, setActive] = useState<Record<string, boolean>>({
    "Acme Collective": true,
    "Design District": true,
    "Startup Society": true,
  });
  const [remoteOrgs, setRemoteOrgs] = useState<AdminOrg[]>([]);
  const [remoteEvents, setRemoteEvents] = useState<HubEvent[]>([]);
  const [remoteParticipants, setRemoteParticipants] = useState<Participant[]>([]);
  const [detail, setDetail] = useState<string | null>(null);
  const [navigationOpen, setNavigationOpen] = useState(false);

  useEffect(() => {
    if (!apiMode || session !== "admin") return;
    const loadAdminData = () => {
      Promise.all([
        adminService.organizations(),
        adminService.events(),
        adminService.registrations(),
      ])
        .then(([orgsRes, eventsRes, regsRes]) => {
          setRemoteOrgs((orgsRes.data as AdminOrg[]) ?? []);
          setRemoteEvents((eventsRes.data as HubEvent[]) ?? []);
          setRemoteParticipants((regsRes.data as Participant[]) ?? []);
        })
        .catch((err) => toast.error(getApiError(err)));
    };
    loadAdminData();

    if (typeof WebSocket === "undefined") return;
    const token = getAccessToken();
    const wsUrl = token ? getNotificationWsUrl(token) : null;
    if (!wsUrl) return;
    const socket = new WebSocket(wsUrl);
    socket.onmessage = (event) => {
      try {
        const item = JSON.parse(String(event.data)) as LiveNotification;
        toast.info(`${item.title}: ${item.message}`);
        loadAdminData();
      } catch {
        // ignore
      }
    };
    return () => socket.close();
  }, [apiMode, session]);

  if (session !== "admin") return <AdminLogin />;

  const events = apiMode ? remoteEvents : demoEvents;
  const participants = apiMode ? remoteParticipants : demoParticipants;
  const orgList: AdminOrg[] = apiMode
    ? remoteOrgs
    : Object.keys(active).map((name) => ({
        id: name,
        name,
        email: `hello@${name.toLowerCase().replaceAll(" ", "")}.example`,
        active: Boolean(active[name]),
      }));
  const activeOrgCount = orgList.filter((o) => o.active).length;
  const publishedEventCount = events.filter((e) => e.status === "Published").length;
  const totalRegistrations = events.reduce((n, e) => n + e.registrations, 0);

  async function toggleOrgStatus(org: AdminOrg) {
    if (!apiMode) {
      setActive({ ...active, [org.name]: !org.active });
      toast.success("Demo organization status changed.");
      return;
    }
    try {
      const res = await adminService.setOrganizationActive(org.id, !org.active);
      const updated = res.data as AdminOrg;
      setRemoteOrgs((old) => old.map((o) => (o.id === updated.id ? updated : o)));
      toast.success(`Organization ${updated.active ? "activated" : "deactivated"}.`);
    } catch (err) {
      toast.error(getApiError(err));
    }
  }

  async function takeDownEvent(event: HubEvent) {
    if (!apiMode) {
      saveEvent({ ...event, status: "Unpublished" });
      toast.success("Demo event unpublished.");
      return;
    }
    try {
      const res = await adminService.takeDown(event.id);
      const updated = res.data as HubEvent;
      setRemoteEvents((old) => old.map((e) => (e.id === updated.id ? updated : e)));
      toast.success("Event taken down.");
    } catch (err) {
      toast.error(getApiError(err));
    }
  }

  const filterOptions =
    screen === "organizations"
      ? ["All", "Active", "Inactive"]
      : screen === "events"
        ? ["All", "Published", "Draft", "Unpublished"]
        : ["All", "Confirmed", "Checked In", "Pending"];

  const filteredOrgs = orgList.filter((o) => {
    const matchesSearch =
      o.name.toLowerCase().includes(search.toLowerCase()) ||
      o.email.toLowerCase().includes(search.toLowerCase());
    const matchesFilter =
      statusFilter === "All" ||
      (statusFilter === "Active" && o.active) ||
      (statusFilter === "Inactive" && !o.active);
    return matchesSearch && matchesFilter;
  });

  const filteredEvents = events.filter((e) => {
    const matchesSearch =
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.category.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = statusFilter === "All" || e.status === statusFilter;
    return matchesSearch && matchesFilter;
  });

  const filteredParticipants = participants.filter((p) => {
    const matchesSearch = `${p.name} ${p.email}`.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = statusFilter === "All" || p.status === statusFilter;
    return matchesSearch && matchesFilter;
  });

  const currentCount =
    screen === "organizations"
      ? filteredOrgs.length
      : screen === "events"
        ? filteredEvents.length
        : filteredParticipants.length;

  const selectedEvent = screen === "events" ? events.find((e) => e.id === detail) : undefined;
  const selectedOrg = screen === "organizations" ? orgList.find((o) => o.id === detail) : undefined;

  return (
    <div className="admin-layout">
      <aside>
        <div className="admin-brand-row">
          <Link to="/admin/dashboard">
            <Brand />
          </Link>
          <button
            className="icon-button admin-menu-toggle"
            aria-label="Toggle admin navigation"
            aria-expanded={navigationOpen}
            aria-controls="admin-navigation"
            onClick={() => setNavigationOpen(!navigationOpen)}
          >
            {navigationOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <span className="demo-pill">
          <ShieldCheck size={12} /> Platform admin demo
        </span>

        <div className="admin-nav-caption">PLATFORM</div>
        <nav
          id="admin-navigation"
          className={navigationOpen ? "admin-navigation-open" : ""}
          onClickCapture={() => setNavigationOpen(false)}
        >
          <Link
            to="/admin/dashboard"
            className={screen === "dashboard" ? "active" : ""}
            onClick={() => setStatusFilter("All")}
          >
            <LayoutDashboard size={17} />
            <span>Overview</span>
          </Link>
          <Link
            to="/admin/organizations"
            className={screen === "organizations" ? "active" : ""}
            onClick={() => {
              setStatusFilter("All");
              setSearch("");
            }}
          >
            <Building2 size={17} />
            <span>Organizations</span>
            <small>{orgList.length}</small>
          </Link>
          <Link
            to="/admin/events"
            className={screen === "events" ? "active" : ""}
            onClick={() => {
              setStatusFilter("All");
              setSearch("");
            }}
          >
            <CalendarDays size={17} />
            <span>All events</span>
            <small>{events.length}</small>
          </Link>
          <Link
            to="/admin/registrations"
            className={screen === "registrations" ? "active" : ""}
            onClick={() => {
              setStatusFilter("All");
              setSearch("");
            }}
          >
            <Users size={17} />
            <span>Registrations</span>
            <small>{participants.length}</small>
          </Link>

          <div className="admin-nav-divider" />
          <div className="admin-nav-caption">WORKSPACE</div>
          <Link to="/settings">
            <Settings size={17} />
            <span>Organization settings</span>
          </Link>
          <button onClick={() => (apiMode ? void logout() : setSession("demo"))}>
            <LogOut size={17} />
            <span>Log out</span>
          </button>
        </nav>

        <Link
          to="/"
          className="admin-workspace-link"
          onClick={() => (apiMode ? void logout() : setSession("demo"))}
        >
          <ArrowLeft size={15} />
          Organization workspace
        </Link>
      </aside>

      <main>
        <div className="admin-topbar">
          <span className="breadcrumb">
            Platform Console <span>/</span>{" "}
            <b>
              {screen === "dashboard"
                ? "Overview"
                : screen === "organizations"
                  ? "Organizations"
                  : screen === "events"
                    ? "All events"
                    : "Registrations"}
            </b>
          </span>
          <div className="row">
            <span className="admin-status-pill">
              <i />
              Console active · Demo
            </span>
            <Link to="/discover" className="btn">
              Public site <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>

        <PageHeading
          eyebrow="PLATFORM ADMINISTRATION"
          title={
            screen === "dashboard"
              ? "The bigger picture."
              : screen === "organizations"
                ? "Your organizations."
                : screen === "events"
                  ? "Every event, one place."
                  : "Platform registrations."
          }
          description="Demonstration only. Production admin access must be authorized by Spring Security."
        />

        {screen === "dashboard" ? (
          <>
            <div className="stats-grid">
              {[
                {
                  label: "Total organizations",
                  value: orgList.length,
                  icon: Building2,
                  style: "violet",
                  detail: apiMode ? "Registered workspaces" : "Registered demo workspaces",
                },
                {
                  label: "Active organizations",
                  value: activeOrgCount,
                  icon: ShieldCheck,
                  style: "green",
                  detail: `${orgList.length - activeOrgCount} deactivated`,
                },
                {
                  label: "Total events",
                  value: events.length,
                  icon: CalendarDays,
                  style: "blue",
                  detail: `${publishedEventCount} currently published`,
                },
                {
                  label: "Total registrations",
                  value: totalRegistrations,
                  icon: Users,
                  style: "amber",
                  detail: "Across all active events",
                },
              ].map((s) => (
                <section className="stat-card" key={s.label}>
                  <div className="row between">
                    <span>{s.label}</span>
                    <span className={`stat-icon ${s.style}`}>
                      <s.icon size={17} />
                    </span>
                  </div>
                  <strong>{s.value.toLocaleString()}</strong>
                  <p>{s.detail}</p>
                </section>
              ))}
            </div>

            <div className="admin-ops-grid">
              <section className="panel admin-ops-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Organizations health</h2>
                    <p>Workspace status across the demo tenant directory.</p>
                  </div>
                  <Link to="/admin/organizations" className="text-link">
                    Manage all <ArrowUpRight size={13} />
                  </Link>
                </div>
                <div className="admin-mini-list">
                  {orgList.map((o) => (
                    <div className="admin-mini-row" key={o.id}>
                      <div className="row">
                        <span className="admin-avatar">{initials(o.name)}</span>
                        <div>
                          <b>{o.name}</b>
                          <small>{o.email}</small>
                        </div>
                      </div>
                      <div className="row">
                        <Badge status={o.active ? "Published" : "Inactive"} />
                        <button
                          className="btn admin-btn-sm"
                          onClick={() => void toggleOrgStatus(o)}
                        >
                          {o.active ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="panel admin-ops-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Platform events pulse</h2>
                    <p>Live visibility and registration volume per event.</p>
                  </div>
                  <Link to="/admin/events" className="text-link">
                    Review all <ArrowUpRight size={13} />
                  </Link>
                </div>
                <div className="admin-mini-list">
                  {events.slice(0, 4).map((e) => {
                    const cap = e.tickets.reduce((sum, t) => sum + t.capacity, 0) || 100;
                    const pct = Math.min(100, Math.round((e.registrations / cap) * 100));
                    return (
                      <div className="admin-mini-row" key={e.id}>
                        <div className="admin-event-meta">
                          <b>{e.name}</b>
                          <small>
                            {e.category} · {e.registrations} / {cap} passes ({pct}%)
                          </small>
                          <div className="progress-track">
                            <div style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                        <div className="row">
                          <Badge status={e.status} />
                          <Link to="/event/$slug" params={{ slug: e.slug }} className="text-link">
                            View
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            <div className="tool-grid admin-tool-grid">
              <Link to="/admin/organizations" className="panel tool-card">
                <Building2 />
                <h3>Manage organizations</h3>
                <p>Explore demo organization profiles and toggle tenant access.</p>
              </Link>
              <Link to="/admin/events" className="panel tool-card">
                <CalendarDays />
                <h3>Review events</h3>
                <p>Inspect event pages and moderate platform publications.</p>
              </Link>
              <Link to="/admin/registrations" className="panel tool-card">
                <Users />
                <h3>Inspect registrations</h3>
                <p>Search participant records across every workspace.</p>
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="admin-toolbar">
              <div className="input-icon admin-search">
                <Search size={17} />
                <input
                  aria-label="Search platform records"
                  placeholder="Search platform records..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="admin-filter-row">
                <div className="admin-filter-pills" role="group" aria-label="Filter by status">
                  {filterOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      className={statusFilter === opt ? "active" : ""}
                      onClick={() => setStatusFilter(opt)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                <span className="admin-count-pill">
                  {currentCount} {currentCount === 1 ? "record" : "records"}
                </span>
              </div>
            </div>

            {currentCount === 0 ? (
              <div className="panel p-6">
                <Empty
                  title="No matching records"
                  description="Try clearing your search query or switching the status filter."
                />
              </div>
            ) : (
              <div className="panel table-scroll">
                <table>
                  <thead>
                    <tr>
                      {(screen === "organizations"
                        ? ["Organization", "Email", "Status", "Actions"]
                        : screen === "events"
                          ? ["Event", "Category", "Registrations", "Status", "Actions"]
                          : ["Participant", "Email", "Event", "Ticket", "Status"]
                      ).map((s) => (
                        <th key={s}>{s}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {screen === "organizations"
                      ? filteredOrgs.map((o) => (
                          <tr key={o.id}>
                            <td>
                              <div className="row">
                                <span className="admin-avatar">{initials(o.name)}</span>
                                <b>{o.name}</b>
                              </div>
                            </td>
                            <td>{o.email}</td>
                            <td>
                              <Badge status={o.active ? "Published" : "Inactive"} />
                            </td>
                            <td>
                              <div className="row">
                                <button className="text-link" onClick={() => setDetail(o.id)}>
                                  Details
                                </button>
                                <button
                                  className="btn admin-btn-sm"
                                  onClick={() => void toggleOrgStatus(o)}
                                >
                                  {o.active ? "Deactivate" : "Activate"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      : screen === "events"
                        ? filteredEvents.map((e) => {
                            const cap = e.tickets.reduce((sum, t) => sum + t.capacity, 0) || 100;
                            return (
                              <tr key={e.id}>
                                <td>
                                  <div>
                                    <b>{e.name}</b>
                                    <div className="admin-cell-sub">
                                      {e.city} · {e.date}
                                    </div>
                                  </div>
                                </td>
                                <td>{e.category}</td>
                                <td>
                                  <b>{e.registrations}</b> / {cap}
                                </td>
                                <td>
                                  <Badge status={e.status} />
                                </td>
                                <td>
                                  <div className="row">
                                    <Link
                                      to="/event/$slug"
                                      params={{ slug: e.slug }}
                                      className="text-link"
                                    >
                                      View
                                    </Link>
                                    {e.status === "Unpublished" ? (
                                      !apiMode && (
                                        <button
                                          className="btn admin-btn-sm"
                                          onClick={() => {
                                            saveEvent({ ...e, status: "Published" });
                                            toast.success("Demo event republished.");
                                          }}
                                        >
                                          Restore
                                        </button>
                                      )
                                    ) : (
                                      <button
                                        className="btn admin-btn-sm"
                                        onClick={() => setDetail(e.id)}
                                      >
                                        Take down
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        : filteredParticipants.map((p) => (
                            <tr key={p.id}>
                              <td>
                                <div className="row">
                                  <span className="admin-avatar">{initials(p.name)}</span>
                                  <b>{p.name}</b>
                                </div>
                              </td>
                              <td>{p.email}</td>
                              <td>{events.find((e) => e.id === p.eventId)?.name ?? "—"}</td>
                              <td>{p.ticket}</td>
                              <td>
                                <Badge status={p.status} />
                              </td>
                            </tr>
                          ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {detail && (
          <Modal
            title={screen === "events" ? "Take down this event?" : "Organization details"}
            onClose={() => setDetail(null)}
          >
            {screen === "events" ? (
              <div className="admin-modal-body">
                <div className="admin-modal-callout">
                  <AlertTriangle size={16} />
                  <div>
                    <b>{selectedEvent?.name}</b>
                    <small>
                      {selectedEvent?.category} · {selectedEvent?.registrations ?? 0} registrations
                    </small>
                  </div>
                </div>
                <p>
                  Unpublish this event in the demo platform? Public visitors will no longer see it
                  on Discover until restored.
                </p>
                <div className="row end">
                  <button className="btn" onClick={() => setDetail(null)}>
                    Cancel
                  </button>
                  <button
                    className="btn destructive"
                    onClick={async () => {
                      if (selectedEvent) await takeDownEvent(selectedEvent);
                      setDetail(null);
                    }}
                  >
                    Confirm take down
                  </button>
                </div>
              </div>
            ) : selectedOrg ? (
              <div className="admin-modal-body">
                <div className="admin-modal-org">
                  <span className="admin-avatar large">{initials(selectedOrg.name)}</span>
                  <div>
                    <h3>{selectedOrg.name}</h3>
                    <small>{selectedOrg.email}</small>
                  </div>
                  <Badge status={selectedOrg.active ? "Published" : "Inactive"} />
                </div>
                <p>
                  {apiMode
                    ? `${selectedOrg.eventCount ?? 0} events · ${selectedOrg.registrationCount ?? 0} registrations.`
                    : "Demo organization profile. Created December 2026."}
                </p>
                <div className="row between">
                  <span className="admin-modal-status-note">
                    <CheckCircle2 size={14} /> Tenant status controls public visibility
                  </span>
                  <button
                    className="btn"
                    onClick={() => void toggleOrgStatus(selectedOrg)}
                  >
                    {selectedOrg.active ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </div>
            ) : null}
          </Modal>
        )}
      </main>
    </div>
  );
}
