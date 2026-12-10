import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CalendarDays, MapPin, Search, Ticket } from "lucide-react";
import { toast } from "sonner";
import { getApiError, resolveAssetUrl } from "@/services/api";
import type { HubEvent } from "@/services/mock";
import { registrationService } from "@/services/registrationService";
import { useHub } from "./store";
import { Brand, EventCover, DateLabel, Empty, StyledSelect } from "./common";

export function Discover() {
  const { apiMode, events } = useHub();
  const [publicEvents, setPublicEvents] = useState<HubEvent[] | null>(null);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("All");

  useEffect(() => {
    if (!apiMode) return;
    registrationService
      .publicEvents()
      .then((res) =>
        setPublicEvents(
          ((res.data as HubEvent[]) ?? []).map((e) => ({
            ...e,
            banner: resolveAssetUrl(e.banner),
            logo: resolveAssetUrl(e.logo),
          })),
        ),
      )
      .catch((err) => {
        setPublicEvents([]);
        toast.error(getApiError(err));
      });
  }, [apiMode]);

  const published = apiMode
    ? (publicEvents ?? [])
    : events.filter((e) => e.status === "Published");
  const categories = ["All", ...new Set(published.map((e) => e.category))];
  const list = published
    .filter(
      (e) =>
        (category === "All" || e.category === category) &&
        `${e.name} ${e.city} ${e.venue}`.toLowerCase().includes(q.toLowerCase()),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className="discover">
      <header className="discover-nav">
        <Link to="/discover" className="brand-link">
          <Brand />
        </Link>
        <Link to="/login" className="btn">
          For organizers
        </Link>
      </header>
      <section className="discover-hero">
        <p className="eyebrow">Free events near you</p>
        <h1>Find your next event</h1>
        <p>Browse published events and reserve a free ticket — no account needed.</p>
        <div className="discover-filters">
          <label className="discover-search">
            <Search size={16} />
            <input
              aria-label="Search events"
              placeholder="Search by event, city or venue"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <StyledSelect
            aria-label="Category"
            value={category}
            onChange={setCategory}
            options={categories}
          />
        </div>
      </section>
      <main className="discover-grid">
        {list.length === 0 ? (
          <Empty title="No events found" description="Try another search or category." />
        ) : (
          list.map((e) => {
            const seats = e.tickets.reduce(
              (n, t) => n + (t.closed ? 0 : Math.max(0, t.capacity - t.used)),
              0,
            );
            return (
              <article key={e.id} className="event-card">
                <Link to="/event/$slug" params={{ slug: e.slug }}>
                  <EventCover event={e} />
                </Link>
                <div className="event-card-body">
                  <span className="category">{e.category}</span>
                  <Link to="/event/$slug" params={{ slug: e.slug }} className="event-name">
                    {e.name}
                  </Link>
                  <p className="icon-text">
                    <CalendarDays size={14} />
                    <DateLabel date={e.date} /> · {e.time}
                  </p>
                  <p className="icon-text">
                    <MapPin size={14} />
                    {e.online ? "Online" : `${e.venue}, ${e.city}`}
                  </p>
                  <div className="event-card-footer">
                    <span className="icon-text">
                      <Ticket size={14} />
                      {seats > 0 ? `${seats} free seats left` : "Sold out"}
                    </span>
                    <Link to="/event/$slug" params={{ slug: e.slug }} className="btn primary small">
                      View event
                    </Link>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </main>
    </div>
  );
}
