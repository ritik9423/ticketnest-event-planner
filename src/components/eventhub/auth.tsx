import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Upload,
  X,
  Sparkles,
  Loader2,
  PanelsTopLeft,
  ListChecks,
  Ticket,
  BarChart3,
  QrCode,
  Play,
  CalendarDays,
} from "lucide-react";
import { toast } from "sonner";
import { getApiError, setAccessToken } from "@/services/api";
import { authService } from "@/services/authService";
import { Brand } from "./common";
import { DemoWalkthroughModal } from "./demo-walkthrough";
import { useHub } from "./store";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5Z"
      />
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7Z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.8c-.2-.8-.4-1.8-.4-2.8s.2-2 .4-2.8L1.6 6.4C.6 8.1 0 10 0 12s.6 3.9 1.6 5.6l3.7-2.8Z"
      />
      <path
        fill="#34A853"
        d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 20.4 7.4 23 12 23Z"
      />
    </svg>
  );
}

function passwordStrength(value: string) {
  if (!value) return { score: 0, label: "" };
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  const labels = ["", "Weak", "Fair", "Good", "Strong"];
  return { score, label: labels[score] ?? "Weak" };
}

const EVAL_ORG = { email: "org@ticketnest.local", password: "OrgPass123!" };

export function AuthScreen({
  mode,
}: {
  mode: "login" | "signup" | "forgot-password" | "reset-password";
}) {
  const { apiMode, organization, setSession, setOrganization, refreshWorkspace } = useHub();
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [pending, setPending] = useState(false);
  const [logo, setLogo] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoName, setLogoName] = useState("");
  const [done, setDone] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [walkthroughOpen, setWalkthroughOpen] = useState(false);

  const signup = mode === "signup";
  const isPasswordFlow = mode === "forgot-password" || mode === "reset-password";
  const strength = passwordStrength(password);
  const showMatchState = (signup || mode === "reset-password") && confirm.length > 0;
  const passwordsMatch = password === confirm;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if ((signup || mode === "reset-password") && data.get("password") !== data.get("confirm")) {
      toast.error("The passwords don’t match.");
      return;
    }

    if (!apiMode) {
      if (mode.includes("password")) {
        setDone(true);
        toast.info("Demo only: no password reset or email was sent.");
        return;
      }
      setPending(true);
      await Promise.resolve();
      if (signup) {
        setOrganization({
          name: String(data.get("organization")),
          email: String(data.get("email")),
          phone: String(data.get("phone")),
          description: String(data.get("description")),
          logo,
        });
      }
      setSession("organization");
      setPending(false);
      toast.success("Welcome to your demo workspace.");
      await navigate({ to: "/dashboard" });
      return;
    }

    setPending(true);
    try {
      if (mode === "forgot-password") {
        await authService.forgotPassword(String(data.get("email")));
        setDone(true);
        toast.success("Reset instructions sent if that account exists.");
        return;
      }
      if (mode === "reset-password") {
        await authService.resetPassword({
          token: String(data.get("token") ?? ""),
          password: String(data.get("password") ?? ""),
        });
        setDone(true);
        toast.success("Password updated. You can sign in now.");
        return;
      }
      const res = signup
        ? await authService.signup(
            (() => {
              const form = new FormData();
              form.append("organizationName", String(data.get("organization") ?? ""));
              form.append("email", String(data.get("email") ?? ""));
              form.append("phone", String(data.get("phone") ?? ""));
              form.append("description", String(data.get("description") ?? ""));
              form.append("password", String(data.get("password") ?? ""));
              if (logoFile) form.append("logo", logoFile);
              return form;
            })(),
          )
        : await authService.login({
            email: String(data.get("email") ?? ""),
            password: String(data.get("password") ?? ""),
          });
      const auth = res.data as {
        accessToken: string;
        organization?: {
          name: string;
          email: string;
          phone: string;
          description: string;
          logo: string;
        };
      };
      setAccessToken(auth.accessToken);
      if (auth.organization) setOrganization(auth.organization);
      setSession("organization");
      await refreshWorkspace();
      toast.success(signup ? "Workspace created." : "Welcome back.");
      await navigate({ to: "/dashboard" });
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setPending(false);
    }
  }

  async function openDemoWorkspace() {
    setWalkthroughOpen(false);
    if (!apiMode) {
      setSession("demo");
      void navigate({ to: "/dashboard" });
      return;
    }
    setPending(true);
    try {
      const res = await authService.login(EVAL_ORG);
      const auth = res.data as {
        accessToken: string;
        organization?: {
          name: string;
          email: string;
          phone: string;
          description: string;
          logo: string;
        };
      };
      setAccessToken(auth.accessToken);
      if (auth.organization) setOrganization(auth.organization);
      setSession("organization");
      await refreshWorkspace();
      toast.success("Signed into Acme Collective workspace.");
      await navigate({ to: "/dashboard" });
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setPending(false);
    }
  }

  function handleGoogleDemo() {
    if (apiMode) {
      toast.info("Google OAuth2 is not enabled on this server yet. Use your organization email and password.");
      return;
    }
    toast.info("Google sign-in requires Spring Boot OAuth2. Opening demo workspace…");
    openDemoWorkspace();
  }

  return (
    <div className="tn-auth-shell">
      <div className="tn-auth-glow" aria-hidden="true" />
      <div className="tn-auth-dots" aria-hidden="true" />

      <div className="tn-auth-top">
        <Link to="/" className="tn-brand-link">
          <Brand />
        </Link>
        <Link to="/discover" className="tn-top-events-pill">
          <CalendarDays size={14} />
          Events
        </Link>
      </div>

      <section className="tn-mobile-hero" aria-hidden={false}>
        <div className="tn-mobile-hero-banner" aria-hidden="true" />
        <div className="tn-mobile-hero-copy">
          <h1>
            {signup ? (
              <>
                Create
                <br />
                Workspace
              </>
            ) : mode === "login" ? (
              <>
                Welcome
                <br />
                Back 👋
              </>
            ) : (
              <>
                Reset
                <br />
                Password
              </>
            )}
          </h1>
          <p>
            {signup
              ? "Register your organization to host events, build pages, and issue QR passes."
              : mode === "login"
                ? "Sign in to manage your events, registration forms, and passes."
                : "Recover access to your TicketNest organization workspace."}
          </p>
        </div>
      </section>

      <main className="tn-auth-main">
        <section className="tn-hero-col">
          <div className="tn-hero-copy">
            <span className="tn-eyebrow-pill">
              <Sparkles size={13} />
              Less Admin. More Magic.
            </span>

            <h1>
              Create &amp; Host
              <br />
              <span>Meaningful Events</span>
            </h1>

            <p className="tn-hero-sub">
              Build custom event landing pages, design registration forms, manage free ticket
              categories, and issue instant QR passes — all in one workspace.
            </p>

            <div className="tn-feature-tiles">
              <div>
                <PanelsTopLeft size={18} />
                <span>
                  Landing
                  <br />
                  Builder
                </span>
              </div>
              <div>
                <ListChecks size={18} />
                <span>
                  Custom
                  <br />
                  Forms
                </span>
              </div>
              <div>
                <Ticket size={18} />
                <span>
                  Free
                  <br />
                  Tickets
                </span>
              </div>
              <div>
                <BarChart3 size={18} />
                <span>
                  Live
                  <br />
                  Analytics
                </span>
              </div>
            </div>

            <div className="tn-hero-ctas">
              <Link to="/discover" className="tn-btn-glow">
                Discover events
                <ArrowRight size={16} />
              </Link>
              <button
                type="button"
                className="tn-btn-demo"
                onClick={() => setWalkthroughOpen(true)}
              >
                <span className="tn-play-pill">
                  <Play size={11} fill="currentColor" />
                </span>
                Watch demo
              </button>
            </div>
          </div>

          <div className="tn-tilted-stack" aria-hidden="true">
            <figure className="tn-stack-card card-1">
              <img src="/images/auth-festival.jpg" alt="" />
            </figure>
            <figure className="tn-stack-card card-2">
              <img src="/images/auth-conference.jpg" alt="" />
            </figure>
            <figure className="tn-stack-card card-3">
              <img src="/images/auth-networking.jpg" alt="" />
            </figure>
          </div>

          <div className="tn-trust-bar">
            <div className="tn-trust-avatars">
              <span>OR</span>
              <span>PB</span>
              <span>LS</span>
              <span>RK</span>
            </div>
            <div className="tn-trust-stat">
              <b>Instant QR passes</b>
              <small>Automatic attendee confirmation</small>
            </div>
            <div className="tn-trust-divider" />
            <div className="tn-trust-rating">
              <div className="tn-qr-line">
                <QrCode size={14} />
                <b>Free ticket tiers</b>
              </div>
              <small>No pricing or checkout friction</small>
            </div>
          </div>
        </section>

        <section className="tn-card-col">
          <div className={`tn-clean-card ${signup ? "wide compact" : ""}`}>
            <div className={`tn-clean-head ${!isPasswordFlow ? "tn-hide-mobile-head" : ""}`}>
              {isPasswordFlow && (
                <Link to="/login" className="tn-back-link">
                  <ArrowLeft size={14} /> Back to sign in
                </Link>
              )}
              <h2>
                {signup
                  ? "Create your workspace"
                  : mode === "login"
                    ? "Welcome back 👋"
                    : mode === "forgot-password"
                      ? "Reset password"
                      : "Choose a new password"}
              </h2>
              <p>
                {signup
                  ? "Register your organization to start hosting events."
                  : mode === "login"
                    ? "Sign in to manage your events."
                    : mode === "forgot-password"
                      ? "Enter your email to preview the recovery flow."
                      : "Create a strong new password for your workspace."}
              </p>
            </div>

            {!isPasswordFlow && !done && (
              <>
                <button type="button" className="tn-google-btn" onClick={handleGoogleDemo}>
                  <GoogleIcon />
                  Continue with Google
                </button>
                <div className="tn-or-divider">
                  <span>or use your email</span>
                </div>
              </>
            )}

            {done ? (
              <div className="tn-done-box">
                <span className="tn-done-badge">
                  <Check size={18} />
                </span>
                <h3>Demo request received</h3>
                <p>
                  No email or password change was sent. Connect your Spring Boot service to enable
                  live password recovery.
                </p>
                <Link to="/login" className="tn-clean-submit">
                  Back to sign in
                </Link>
              </div>
            ) : (
              <form onSubmit={submit} className="tn-clean-form">
                {signup && (
                  <div className="tn-grid-2">
                    <label>
                      <span>Organization name</span>
                      <input name="organization" required placeholder="Acme Collective" />
                    </label>
                    <label>
                      <span>Phone number</span>
                      <input
                        name="phone"
                        type="tel"
                        required
                        pattern="[+0-9 ()-]{7,20}"
                        placeholder="+1 415 555 0100"
                      />
                    </label>
                  </div>
                )}

                {mode === "reset-password" ? (
                  <label>
                    <span>Reset token</span>
                    <input
                      name="token"
                      required
                      placeholder="Paste reset token from your email"
                    />
                  </label>
                ) : (
                  <label>
                    <span>Email address</span>
                    <input
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@organization.com"
                    />
                  </label>
                )}

                {mode !== "forgot-password" && (
                  <div className={signup || mode === "reset-password" ? "tn-grid-2" : ""}>
                    <div className="tn-field-block">
                      <div className="tn-label-row">
                        <label htmlFor="tn-password">
                          {mode === "reset-password" ? "New password" : "Password"}
                        </label>
                        {mode === "login" && (
                          <Link to="/forgot-password" className="tn-inline-forgot">
                            Forgot password?
                          </Link>
                        )}
                      </div>
                      <div className="tn-password-wrap">
                        <input
                          id="tn-password"
                          name="password"
                          type={show ? "text" : "password"}
                          required
                          minLength={8}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          autoComplete={mode === "login" ? "current-password" : "new-password"}
                          placeholder="At least 8 characters"
                        />
                        <button
                          type="button"
                          className="tn-show-text"
                          aria-label={show ? "Hide password" : "Show password"}
                          onClick={() => setShow(!show)}
                        >
                          {show ? "Hide" : "Show"}
                        </button>
                      </div>
                    </div>

                    {(signup || mode === "reset-password") && (
                      <label>
                        <span>Confirm password</span>
                        <input
                          name="confirm"
                          type={show ? "text" : "password"}
                          required
                          minLength={8}
                          value={confirm}
                          onChange={(e) => setConfirm(e.target.value)}
                          autoComplete="new-password"
                          placeholder="Repeat password"
                        />
                      </label>
                    )}
                  </div>
                )}

                {(signup || mode === "reset-password") && password.length > 0 && (
                  <div className="tn-strength-row">
                    <div className="tn-strength-bars" aria-hidden="true">
                      {[1, 2, 3, 4].map((level) => (
                        <span
                          key={level}
                          className={
                            strength.score >= level
                              ? `active level-${Math.max(1, strength.score)}`
                              : ""
                          }
                        />
                      ))}
                    </div>
                    <small>
                      Strength: <b>{strength.label}</b>
                      {showMatchState && (
                        <span className={passwordsMatch ? "match-ok" : "match-err"}>
                          {" · "}
                          {passwordsMatch ? "Passwords match" : "Passwords don’t match"}
                        </span>
                      )}
                    </small>
                  </div>
                )}

                {signup && (
                  <div className="tn-grid-2 tn-register-extras">
                    <label>
                      <span>Description</span>
                      <input name="description" placeholder="Community events & workshops" />
                    </label>

                    <div className="tn-upload-field">
                      <span className="tn-upload-label">Logo (optional)</span>
                      <div className="tn-upload-box">
                        {logo ? (
                          <div className="tn-upload-preview">
                            <img
                              className="logo-preview"
                              src={logo}
                              alt="Organization logo preview"
                            />
                            <div>
                              <b>{logoName || "Selected"}</b>
                            </div>
                            <button
                              type="button"
                              className="tn-remove-btn"
                              aria-label="Remove logo"
                              onClick={() => {
                                setLogo("");
                                setLogoFile(null);
                                setLogoName("");
                              }}
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ) : (
                          <label className="tn-upload-trigger">
                            <Upload size={15} />
                            <span>
                              <b>Upload mark</b>
                              <small>Up to 5 MB</small>
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                if (f.size < 5 * 1024 * 1024) {
                                  setLogo(URL.createObjectURL(f));
                                  setLogoFile(f);
                                  setLogoName(f.name);
                                } else {
                                  toast.error("Choose an image smaller than 5 MB.");
                                }
                              }}
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <button className="tn-clean-submit" disabled={pending}>
                  {pending ? <Loader2 size={16} className="spin" /> : null}
                  {pending
                    ? "Signing in…"
                    : signup
                      ? "Register"
                      : mode === "login"
                        ? "Sign in"
                        : "Continue"}
                  {!pending && <ArrowRight size={16} />}
                </button>
              </form>
            )}

            <div className="tn-clean-footer">
              {!isPasswordFlow && (
                <p className="tn-card-switch">
                  {signup ? (
                    <>
                      Already have a workspace? <Link to="/login">Sign in ›</Link>
                    </>
                  ) : (
                    <>
                      New to TicketNest? <Link to="/signup">Register ›</Link>
                    </>
                  )}
                </p>
              )}

              <div className="tn-clean-links">
                <button
                  type="button"
                  className="text-link"
                  disabled={pending}
                  onClick={() => void openDemoWorkspace()}
                >
                  Explore demo workspace
                </button>
                <span>·</span>
                <Link to="/admin/login" className="text-link">
                  Admin console →
                </Link>
              </div>
            </div>
            <span className="sr-only">{organization.name}</span>
          </div>

          <div className="tn-mobile-features">
            <div>
              <PanelsTopLeft size={17} />
              <span>
                Landing
                <br />
                Builder
              </span>
            </div>
            <div>
              <Ticket size={17} />
              <span>
                Free
                <br />
                Tickets
              </span>
            </div>
            <div>
              <BarChart3 size={17} />
              <span>
                Live
                <br />
                Analytics
              </span>
            </div>
          </div>
        </section>
      </main>

      <footer className="tn-mobile-wave-foot">
        <span>Craft</span>
        <i>•</i>
        <span>Organize</span>
        <i>•</i>
        <span>Enjoy</span>
      </footer>

      {walkthroughOpen && (
        <DemoWalkthroughModal
          onClose={() => setWalkthroughOpen(false)}
          onLaunchDemo={openDemoWorkspace}
        />
      )}
    </div>
  );
}
