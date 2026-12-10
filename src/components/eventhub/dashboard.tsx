import { Link, ClientOnly } from "@tanstack/react-router";
import {
  CalendarDays,
  Radio,
  Users,
  CalendarClock,
  ArrowUpRight,
  ArrowRight,
  Info,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useEffect, useState } from "react";
import { dashboardService } from "@/services/dashboardService";
import { useHub } from "./store";
import { PageHeading, CreateLink, EventCard, Badge, DateLabel } from "./common";

const weekly = [
  { day: "Mon", current: 18, previous: 10 },
  { day: "Tue", current: 26, previous: 18 },
  { day: "Wed", current: 21, previous: 14 },
  { day: "Thu", current: 48, previous: 24 },
  { day: "Fri", current: 39, previous: 20 },
  { day: "Sat", current: 61, previous: 33 },
  { day: "Sun", current: 54, previous: 28 },
];

const monthly = [
  { day: "Wk 1", current: 92, previous: 74 },
  { day: "Wk 2", current: 128, previous: 96 },
  { day: "Wk 3", current: 164, previous: 118 },
  { day: "Wk 4", current: 174, previous: 142 },
];

function computeCountdown(targetDate: string, nowMs: number) {
  const targetMs = new Date(`${targetDate}T09:00:00`).getTime();
  const diff = Math.max(0, targetMs - nowMs);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hrs = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const min = Math.floor((diff / (1000 * 60)) % 60);
  return { days, hrs, min };
}

function ticketTone(ticket: string) {
  const t = ticket.toLowerCase();
  if (t.includes("vip") || t.includes("speaker")) return "amber";
  if (t.includes("early")) return "green";
  return "blue";
}

type DashboardOverviewData = {
  currentPeriodRegistrations: number;
  growthPercent: number;
  weeklyComparison: { label: string; current: number; previous: number }[];
};

export function Dashboard() {
  const { apiMode, events, participants } = useHub();
  const [period, setPeriod] = useState("This week");
  const [remoteOverview, setRemoteOverview] = useState<DashboardOverviewData | null>(null);
  const [nowMs, setNowMs] = useState(() =>
    apiMode ? Date.now() : new Date("2026-12-08T18:28:00").getTime(),
  );

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!apiMode) return;
    dashboardService
      .overview()
      .then((res) => setRemoteOverview(res.data as DashboardOverviewData))
      .catch(() => setRemoteOverview(null));
  }, [apiMode, events.length, participants.length]);

  const todayStr = apiMode ? new Date().toISOString().slice(0, 10) : "2026-12-08";
  const upcoming = events.filter((e) => e.date >= todayStr);
  const total = events.reduce((n, e) => n + e.registrations, 0);
  const nextEvent = upcoming[0] ?? events[0];
  const countdown = nextEvent
    ? computeCountdown(nextEvent.date, nowMs)
    : { days: 0, hrs: 0, min: 0 };
  const isWeekly = period === "This week";
  const liveWeekly =
    remoteOverview?.weeklyComparison?.map((p) => ({
      day: p.label,
      current: p.current,
      previous: p.previous,
    })) ?? [];
  const chartData = apiMode ? liveWeekly : isWeekly ? weekly : monthly;
  const overviewTotal = apiMode
    ? isWeekly
      ? liveWeekly.reduce((sum, p) => sum + p.current, 0)
      : (remoteOverview?.currentPeriodRegistrations ?? total)
    : isWeekly
      ? 267
      : total;
  const growthLabel = apiMode ? `${remoteOverview?.growthPercent ?? 0}%` : "18.6%";

  return (
    <>
      <div className="welcome-date">
        <CalendarDays size={14} />
        Tuesday, December 8, 2026
      </div>
      <PageHeading
        title={
          <>
            A little overview. <span className="heading-accent">A lot of possibilities.</span>
          </>
        }
        description="Welcome back, Ritik. Here’s what’s happening with your events."
        action={<CreateLink />}
      />

      <div className="stats-grid">
        {[
          {
            label: "Total events",
            value: events.length,
            icon: CalendarDays,
            change: "+2",
            detail: "this month",
            style: "violet",
          },
          {
            label: "Active events",
            value: events.filter((e) => e.status === "Published").length,
            icon: Radio,
            change: "Live now",
            detail: "open for registration",
            style: "green",
          },
          {
            label: "Total registrations",
            value: total,
            icon: Users,
            change: "+18.6%",
            detail: "vs. last month",
            style: "blue",
          },
          {
            label: "Upcoming events",
            value: upcoming.length,
            icon: CalendarClock,
            change: "Next up",
            detail: nextEvent ? <DateLabel date={nextEvent.date} /> : "None scheduled",
            style: "amber",
          },
        ].map((item) => (
          <section className="stat-card" key={item.label}>
            <div className="row between">
              <span>{item.label}</span>
              <span className={`stat-icon ${item.style}`}>
                <item.icon size={18} />
              </span>
            </div>
            <strong>{item.value.toLocaleString()}</strong>
            <p>
              <span
                className={
                  item.style === "green" || item.style === "blue" ? "positive" : "stat-change"
                }
              >
                {item.change === "Live now" ? (
                  <i />
                ) : item.change.startsWith("+") ? (
                  <ArrowUpRight size={12} />
                ) : null}
                {item.change}
              </span>{" "}
              {item.detail}
            </p>
          </section>
        ))}
      </div>

      <div className="dashboard-main-split">
        <section className="panel registration-panel">
          <div className="panel-heading">
            <div>
              <h2>
                Registration overview <Info size={14} />
              </h2>
              <p>A little momentum, every single day.</p>
            </div>
            <div className="period-pills" role="group" aria-label="Chart period">
              {["This week", "This month"].map((option) => (
                <button
                  key={option}
                  type="button"
                  className={period === option ? "active" : ""}
                  onClick={() => setPeriod(option)}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
          <div className="chart-summary">
            <strong>{overviewTotal.toLocaleString()}</strong>
            <span className="badge success">
              <ArrowUpRight size={12} /> {growthLabel}
            </span>
            <small>{isWeekly ? "registrations this week" : "registrations this month"}</small>
          </div>
          <div className="chart">
            <ClientOnly fallback={<div className="chart-skeleton" />}>
              <ResponsiveContainer width="100%" height={165}>
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="registration-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.18} />
                      <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    dy={8}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    domain={isWeekly ? [0, 80] : [0, 200]}
                    ticks={isWeekly ? [0, 20, 40, 60, 80] : [0, 50, 100, 150, 200]}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 10,
                      border: "1px solid var(--border)",
                      fontSize: 12,
                    }}
                  />
                  <Area
                    isAnimationActive={false}
                    name={isWeekly ? "Last week" : "Last month"}
                    dataKey="previous"
                    type="monotone"
                    stroke="var(--chart-secondary)"
                    strokeDasharray="5 5"
                    fill="transparent"
                    strokeWidth={2}
                  />
                  <Area
                    isAnimationActive={false}
                    name={period}
                    dataKey="current"
                    type="monotone"
                    stroke="var(--primary)"
                    fill="url(#registration-fill)"
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </ClientOnly>
          </div>
          <div className="chart-legend">
            <span>
              <i />
              {period}
            </span>
            <span>
              <i />
              {isWeekly ? "Last week" : "Last month"}
            </span>
          </div>
        </section>

        <section className="panel next-event-panel">
          {nextEvent && (
            <Link to="/events/$id" params={{ id: nextEvent.id }} className="next-event-banner">
              <div className="next-event-top">
                <span className="next-event-kicker">NEXT EVENT</span>
                <span className="next-event-date">
                  <DateLabel date={nextEvent.date} />
                </span>
              </div>
              <h3>{nextEvent.name}</h3>
              <div className="next-event-boxes">
                <div>
                  <b>{countdown.days}</b>
                  <small>DAYS</small>
                </div>
                <div>
                  <b>{String(countdown.hrs).padStart(2, "0")}</b>
                  <small>HRS</small>
                </div>
                <div>
                  <b>{String(countdown.min).padStart(2, "0")}</b>
                  <small>MIN</small>
                </div>
                <div>
                  <b>{nextEvent.registrations}</b>
                  <small>GOING</small>
                </div>
              </div>
            </Link>
          )}

          <div className="next-event-recents">
            <div className="row between">
              <h3>Recent registrations</h3>
              <span className="next-event-live">
                <i />
                Live
              </span>
            </div>

            <div className="next-recent-list">
              {participants.slice(0, 3).map((p) => {
                const ev = events.find((e) => e.id === p.eventId);
                return (
                  <Link
                    key={p.id}
                    to="/events/$id/participants"
                    params={{ id: p.eventId }}
                    className="next-recent-row"
                  >
                    <span className="next-recent-avatar">
                      {p.name
                        .split(" ")
                        .map((x) => x[0])
                        .join("")}
                    </span>
                    <div className="next-recent-info">
                      <b>{p.name}</b>
                      <small>{ev?.name ?? "Event"}</small>
                    </div>
                    <div className="next-recent-meta">
                      <span className={`next-ticket-pill ${ticketTone(p.ticket)}`}>{p.ticket}</span>
                      <small>
                        <DateLabel date={p.date} />
                      </small>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      <section className="upcoming-section">
        <div className="section-heading">
          <div>
            <h2>
              Your events <span className="count-badge">{events.length}</span>
            </h2>
            <p>All upcoming and active events at a glance.</p>
          </div>
          <Link to="/events">
            View all events <ArrowRight size={15} />
          </Link>
        </div>
        <div className="event-grid dashboard-events-grid">
          {events.slice(0, 4).map((e) => (
            <EventCard key={e.id} event={e} />
          ))}
        </div>
      </section>
      <section className="panel recent-panel">
        <div className="panel-heading">
          <div>
            <h2>
              Recent registrations <span className="count-badge">{participants.length}</span>
            </h2>
            <p>Meet the latest people joining your experiences.</p>
          </div>
          <Link to="/participants" className="text-link">
            View all participants <ArrowRight size={15} />
          </Link>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Participant</th>
                <th>Event</th>
                <th>Ticket category</th>
                <th>Registration date</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {participants.slice(0, 4).map((p, i) => (
                <tr key={p.id}>
                  <td>
                    <div className="person-cell">
                      <span className={`person-avatar avatar-${i}`}>
                        {p.name
                          .split(" ")
                          .map((x) => x[0])
                          .join("")}
                      </span>
                      <div>
                        <b>{p.name}</b>
                        <small>{p.email}</small>
                      </div>
                    </div>
                  </td>
                  <td>{events.find((e) => e.id === p.eventId)?.name}</td>
                  <td>
                    <span className="ticket-chip">{p.ticket}</span>
                  </td>
                  <td>
                    <DateLabel date={p.date} />
                  </td>
                  <td>
                    <Badge status={p.status} />
                  </td>
                  <td>
                    <Link
                      to="/events/$id/participants"
                      params={{ id: p.eventId }}
                      aria-label={`View ${p.name}`}
                    >
                      <ArrowUpRight size={17} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="table-bottom">
          Showing 4 of {participants.length} recent registrations{" "}
          <span>Real connections. One registration at a time.</span>
        </div>
      </section>
    </>
  );
}
