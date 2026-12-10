import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  ShieldCheck,
  Lock,
  Loader2,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  KeyRound,
  AlertTriangle,
  CalendarDays,
  Building2,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { getApiError, setAccessToken } from "@/services/api";
import { authService } from "@/services/authService";
import { useHub } from "./store";
import { Brand } from "./common";

// Demo & evaluator credentials. In API mode Spring Boot checks the password
// and returns a JWT with role PLATFORM_ADMIN; the frontend never decides this.
export const DEMO_ADMIN = { email: "admin@ticketnest.dev", password: "Admin@123" };
export const EVAL_ADMIN = { email: "admin@ticketnest.local", password: "Admin@1234" };

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});
type Values = z.infer<typeof schema>;

export function AdminLogin() {
  const { apiMode, setSession } = useHub();
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [attempts, setAttempts] = useState(0);
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    defaultValues: { email: "", password: "" },
    resolver: async (values) => {
      const r = schema.safeParse(values);
      if (r.success) return { values: r.data, errors: {} };
      const errs: Record<string, { type: string; message: string }> = {};
      r.error.issues.forEach((i) => {
        errs[String(i.path[0])] ??= { type: "validation", message: i.message };
      });
      return { values: {}, errors: errs };
    },
  });
  const locked = attempts >= 5;

  async function onSubmit(v: Values) {
    setError("");
    if (apiMode) {
      try {
        const res = await authService.adminLogin({ email: v.email, password: v.password });
        const auth = res.data as { accessToken: string };
        setAccessToken(auth.accessToken);
        setSession("admin");
        toast.success("Signed in as platform admin.");
        void navigate({ to: "/admin/dashboard" });
      } catch (err) {
        setAttempts((a) => a + 1);
        setError(getApiError(err));
      }
      return;
    }
    await new Promise((r) => setTimeout(r, 450));
    if (v.email.toLowerCase() !== DEMO_ADMIN.email || v.password !== DEMO_ADMIN.password) {
      setAttempts((a) => a + 1);
      setError("Invalid email or password."); // never reveal which one was wrong
      return;
    }
    setSession("admin");
    toast.success("Signed in as platform admin.");
    void navigate({ to: "/admin/dashboard" });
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

      <section className="tn-mobile-hero">
        <div className="tn-mobile-hero-banner" aria-hidden="true" />
        <div className="tn-mobile-hero-copy">
          <h1>
            Admin
            <br />
            Console
          </h1>
          <p>Restricted area. Only TicketNest platform administrators.</p>
        </div>
      </section>

      <main className="tn-admin-center">
        <div className="tn-clean-card admin-card">
          <div className="tn-clean-head">
            <span className="admin-login-badge">
              <ShieldCheck size={13} /> Platform console
            </span>
            <h2>Admin sign in</h2>
            <p>Restricted area. Only TicketNest platform administrators.</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="tn-clean-form" noValidate>
            <label>
              <span>Work email</span>
              <input
                type="email"
                autoComplete="username"
                placeholder="admin@ticketnest.dev"
                {...register("email")}
              />
              {errors.email && <small className="form-error">{errors.email.message}</small>}
            </label>

            <div className="tn-field-block">
              <div className="tn-label-row">
                <label htmlFor="admin-password">Password</label>
              </div>
              <div className="tn-password-wrap">
                <input
                  id="admin-password"
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  {...register("password")}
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
              {errors.password && <small className="form-error">{errors.password.message}</small>}
            </div>

            {error && !locked && (
              <div className="admin-alert" role="alert">
                <AlertTriangle size={15} />
                <span>
                  {error} <b>{5 - attempts}</b> {5 - attempts === 1 ? "attempt" : "attempts"} left.
                </span>
              </div>
            )}
            {locked && (
              <div className="admin-alert" role="alert">
                <Lock size={15} />
                <span>Too many failed attempts. Refresh the page to try again.</span>
              </div>
            )}

            <button className="tn-clean-submit" disabled={isSubmitting || locked}>
              {isSubmitting ? <Loader2 size={16} className="spin" /> : null}
              {isSubmitting ? "Verifying…" : "Sign in to console"}
              {!isSubmitting && <ArrowRight size={16} />}
            </button>
          </form>

          {(() => {
            const creds = apiMode ? EVAL_ADMIN : DEMO_ADMIN;
            return (
              <div className="admin-demo-creds">
                <div className="admin-demo-head">
                  <span>
                    <KeyRound size={13} />
                    <b>{apiMode ? "Test admin credentials" : "Demo credentials"}</b>
                  </span>
                  <button
                    type="button"
                    className="admin-fill-btn"
                    onClick={() => {
                      setError("");
                      setValue("email", creds.email, { shouldValidate: true });
                      setValue("password", creds.password, { shouldValidate: true });
                    }}
                  >
                    Fill credentials
                  </button>
                </div>
                <div className="admin-demo-rows">
                  <span>
                    <small>Email</small>
                    <code>{creds.email}</code>
                  </span>
                  <span>
                    <small>Password</small>
                    <code>{creds.password}</code>
                  </span>
                </div>
              </div>
            );
          })()}

          <div className="tn-clean-footer">
            <div className="admin-login-links">
              <Link to="/login" className="admin-back">
                <ArrowLeft size={14} /> Organization login
              </Link>
              <Link to="/discover" className="admin-back">
                Discover events <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        </div>

        <div className="tn-mobile-features">
          <div>
            <Building2 size={17} />
            <span>
              Tenant
              <br />
              Control
            </span>
          </div>
          <div>
            <ShieldCheck size={17} />
            <span>
              Event
              <br />
              Moderation
            </span>
          </div>
          <div>
            <Lock size={17} />
            <span>
              Role
              <br />
              Security
            </span>
          </div>
        </div>

        <p className="admin-login-foot">
          All sign-in attempts are logged and monitored in production.
        </p>
      </main>

      <footer className="tn-mobile-wave-foot">
        <span>Craft</span>
        <i>•</i>
        <span>Organize</span>
        <i>•</i>
        <span>Enjoy</span>
      </footer>
    </div>
  );
}
