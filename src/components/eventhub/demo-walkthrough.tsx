import { useEffect, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  X,
  ArrowRight,
  PanelsTopLeft,
  ListChecks,
  Ticket,
  QrCode,
  Check,
  Sparkles,
} from "lucide-react";

const TOTAL_MS = 20000;
const SCENE_MS = 5000;

const SCENES = [
  {
    id: "builder",
    label: "Landing Builder",
    title: "Build event pages visually",
    subtitle: "Arrange hero, speakers, schedule & FAQ blocks with live color presets — zero code.",
    icon: PanelsTopLeft,
    image: "/images/auth-conference.jpg",
  },
  {
    id: "forms",
    label: "Custom Forms",
    title: "Collect the exact attendee details",
    subtitle: "Add text, email, phone, and dropdown fields with instant validation rules.",
    icon: ListChecks,
    image: "/images/auth-workshop.jpg",
  },
  {
    id: "tickets",
    label: "Free Tickets",
    title: "Manage tiered free passes",
    subtitle: "Set capacities, open/close windows, and track remaining spots in real time.",
    icon: Ticket,
    image: "/images/auth-festival.jpg",
  },
  {
    id: "qr",
    label: "Instant QR & Analytics",
    title: "Issue QR passes & track momentum",
    subtitle: "Every registration generates a scannable pass and updates your workspace charts.",
    icon: QrCode,
    image: "/images/auth-networking.jpg",
  },
] as const;

export function DemoWalkthroughModal({
  onClose,
  onLaunchDemo,
}: {
  onClose: () => void;
  onLaunchDemo: () => void;
}) {
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const delta = now - last;
      last = now;
      setElapsed((prev) => {
        const next = prev + delta;
        if (next >= TOTAL_MS) {
          setPlaying(false);
          return TOTAL_MS;
        }
        return next;
      });
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => {
          if (!p && elapsed >= TOTAL_MS) setElapsed(0);
          return !p;
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, elapsed]);

  const activeIdx = Math.min(SCENES.length - 1, Math.floor(elapsed / SCENE_MS));
  const scene = SCENES[activeIdx]!;
  const currentSec = Math.min(20, Math.floor(elapsed / 1000));

  function togglePlay() {
    if (!playing && elapsed >= TOTAL_MS) setElapsed(0);
    setPlaying((p) => !p);
  }

  function jumpTo(index: number) {
    setElapsed(index * SCENE_MS);
    setPlaying(true);
  }

  return (
    <div className="tn-video-backdrop" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label="TicketNest 20-second product walkthrough"
        className="tn-video-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tn-video-head">
          <div className="tn-video-title">
            <span className="tn-video-badge">
              <Sparkles size={12} /> 20s Product Tour
            </span>
            <h3>TicketNest Workspace Walkthrough</h3>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Close walkthrough"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="tn-video-stage" key={scene.id}>
          <img src={scene.image} alt="" className="tn-video-bg" />
          <div className="tn-video-scrim" />

          <div className="tn-video-scene">
            <div className="tn-video-scene-copy">
              <span className="tn-video-step">
                <scene.icon size={14} />
                Scene {activeIdx + 1} of 4 · {scene.label}
              </span>
              <h2>{scene.title}</h2>
              <p>{scene.subtitle}</p>
            </div>

            <div className="tn-video-preview">
              {activeIdx === 0 && (
                <div className="tn-scene-card">
                  <div className="tn-scene-bar">
                    <i />
                    <i />
                    <i />
                    <span>event/techforward-2027</span>
                  </div>
                  <div className="tn-scene-hero">
                    <span className="tn-scene-pill">Published · Live</span>
                    <b>TechForward Summit 2027</b>
                    <small>Mar 18, 2027 · San Francisco</small>
                  </div>
                  <div className="tn-scene-blocks">
                    <span>Hero Banner</span>
                    <span>Speakers (4)</span>
                    <span>Schedule</span>
                  </div>
                </div>
              )}

              {activeIdx === 1 && (
                <div className="tn-scene-card">
                  <div className="tn-scene-bar">
                    <span>Registration Form Builder</span>
                  </div>
                  <div className="tn-scene-fields">
                    <div>
                      <span>Full name</span>
                      <small>Required</small>
                    </div>
                    <div>
                      <span>Work email</span>
                      <small>Email validation</small>
                    </div>
                    <div>
                      <span>Dietary preference</span>
                      <small>Dropdown · Optional</small>
                    </div>
                  </div>
                </div>
              )}

              {activeIdx === 2 && (
                <div className="tn-scene-card">
                  <div className="tn-scene-bar">
                    <span>Free Ticket Categories</span>
                  </div>
                  <div className="tn-scene-tickets">
                    <div>
                      <div className="row between">
                        <b>General Admission</b>
                        <small>Free · 84 / 150</small>
                      </div>
                      <div className="progress-track">
                        <div style={{ width: "56%" }} />
                      </div>
                    </div>
                    <div>
                      <div className="row between">
                        <b>Workshop Pass</b>
                        <small>Free · 44 / 50</small>
                      </div>
                      <div className="progress-track">
                        <div style={{ width: "88%" }} />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeIdx === 3 && (
                <div className="tn-scene-card">
                  <div className="tn-scene-qr">
                    <div className="tn-scene-qr-box">
                      <QrCode size={42} />
                    </div>
                    <div>
                      <span className="tn-scene-confirmed">
                        <Check size={12} /> Pass Confirmed
                      </span>
                      <b>TN-2027-8492</b>
                      <small>Instant QR · Ready for check-in</small>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="tn-video-chapters">
          {SCENES.map((item, idx) => {
            const pct =
              elapsed <= idx * SCENE_MS
                ? 0
                : elapsed >= (idx + 1) * SCENE_MS
                  ? 100
                  : ((elapsed - idx * SCENE_MS) / SCENE_MS) * 100;
            return (
              <button
                key={item.id}
                type="button"
                className={idx === activeIdx ? "active" : ""}
                onClick={() => jumpTo(idx)}
              >
                <span className="tn-chapter-bar">
                  <i style={{ width: `${pct}%` }} />
                </span>
                <small>{item.label}</small>
              </button>
            );
          })}
        </div>

        <div className="tn-video-controls">
          <div className="row">
            <button
              type="button"
              className="btn"
              onClick={togglePlay}
              aria-label={playing ? "Pause walkthrough" : "Play walkthrough"}
            >
              {playing ? <Pause size={15} /> : <Play size={15} />}
              {playing ? "Pause" : elapsed >= TOTAL_MS ? "Replay" : "Play"}
            </button>
            <button
              type="button"
              className="icon-button"
              aria-label="Restart walkthrough"
              onClick={() => jumpTo(0)}
            >
              <RotateCcw size={15} />
            </button>
            <span className="tn-video-timer">00:{String(currentSec).padStart(2, "0")} / 00:20</span>
          </div>
          <button type="button" className="btn primary" onClick={onLaunchDemo}>
            Open demo workspace
            <ArrowRight size={15} />
          </button>
        </div>
      </section>
    </div>
  );
}
