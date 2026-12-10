import { ClientOnly } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useHub } from "./store";
import { PageHeading, StyledSelect } from "./common";

const colors = ["#4f46e5", "#7c3aed", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444"];

export function Analytics() {
  const { events, participants } = useHub();
  const [eventId, setEventId] = useState("all");
  const scoped = eventId === "all" ? events : events.filter((e) => e.id === eventId);
  const people =
    eventId === "all" ? participants : participants.filter((p) => p.eventId === eventId);
  const totalCapacity = scoped.reduce(
    (n, e) => n + e.tickets.reduce((m, t) => m + t.capacity, 0),
    0,
  );
  const totalUsed = scoped.reduce((n, e) => n + e.tickets.reduce((m, t) => m + t.used, 0), 0);
  const perEvent = scoped.map((e) => ({
    name: e.name.slice(0, 18),
    registrations: e.registrations,
  }));
  const perTicket = useMemo(() => {
    const map = new Map<string, number>();
    scoped.forEach((e) =>
      e.tickets.forEach((t) => map.set(t.name, (map.get(t.name) ?? 0) + t.used)),
    );
    return [...map].map(([name, value]) => ({ name, value })).filter((x) => x.value > 0);
  }, [scoped]);
  const perDay = useMemo(() => {
    const map = new Map<string, number>();
    people.forEach((p) => map.set(p.date, (map.get(p.date) ?? 0) + 1));
    return [...map]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date, count }));
  }, [people]);
  const fill = totalCapacity ? Math.round((totalUsed / totalCapacity) * 100) : 0;
  return (
    <>
      <PageHeading
        title="Registration analytics"
        description="See how your events are filling up."
      />
      <div className="row analytics-filter-row">
        <StyledSelect
          aria-label="Event"
          value={eventId}
          onChange={setEventId}
          options={[
            { value: "all", label: "All events" },
            ...events.map((e) => ({ value: e.id, label: e.name })),
          ]}
        />
      </div>
      <div className="stats-grid">
        {[
          ["Registrations", String(scoped.reduce((n, e) => n + e.registrations, 0))],
          ["Seats filled", `${totalUsed} / ${totalCapacity}`],
          ["Capacity used", `${fill}%`],
          ["Participants on file", String(people.length)],
        ].map(([label, value]) => (
          <div key={label} className="card stat-card">
            <span>{label}</span>
            <b style={{ fontSize: 26 }}>{value}</b>
          </div>
        ))}
      </div>
      <ClientOnly fallback={<div className="card" style={{ height: 300 }} />}>
        <div className="analytics-grid">
          <div className="card">
            <h3>Registrations by event</h3>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={perEvent}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" fontSize={11} />
                <YAxis fontSize={11} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="registrations" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="card">
            <h3>Tickets claimed by category</h3>
            {perTicket.length ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={perTicket}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={78}
                    label
                  >
                    {perTicket.map((_, i) => (
                      <Cell key={i} fill={colors[i % colors.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="muted">No tickets claimed yet.</p>
            )}
          </div>
          <div className="card analytics-wide">
            <h3>Registrations over time</h3>
            {perDay.length ? (
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={perDay}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" fontSize={11} />
                  <YAxis fontSize={11} allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#7c3aed" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="muted">No registrations yet.</p>
            )}
          </div>
        </div>
      </ClientOnly>
    </>
  );
}
