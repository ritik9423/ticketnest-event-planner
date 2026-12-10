import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save, Upload, Building2, UserPlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getApiError, resolveAssetUrl } from "@/services/api";
import { fileService } from "@/services/fileService";
import { organizationService } from "@/services/organizationService";
import { useHub } from "./store";
import { PageHeading, Badge } from "./common";

type Member = {
  id: string;
  fullName: string;
  email: string;
  role: string;
};

const schema = z.object({
  name: z.string().min(2, "Use at least two characters"),
  email: z.email("Enter a valid email"),
  phone: z.string().regex(/^\+?[\d\s()-]{7,20}$/, "Enter a valid phone number"),
  description: z.string(),
});
export function Settings() {
  const { apiMode, organization, setOrganization } = useHub();
  const [logo, setLogo] = useState(organization.logo);
  const [members, setMembers] = useState<Member[]>([]);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: organization });

  useEffect(() => {
    reset(organization);
    setLogo(organization.logo);
  }, [organization, reset]);

  useEffect(() => {
    if (!apiMode) return;
    organizationService
      .listMembers()
      .then((res) => setMembers((res.data as Member[]) ?? []))
      .catch(() => setMembers([]));
  }, [apiMode]);

  return (
    <>
      <PageHeading
        title="Your organization. Your identity."
        description="The details that make your workspace feel like home."
      />
      <div className="settings-layout">
        <form
          className="panel settings-form"
          onSubmit={handleSubmit(async (data) => {
            if (!apiMode) {
              setOrganization({ ...data, logo });
              toast.success("Organization details saved in the demo workspace.");
              return;
            }
            try {
              const res = await organizationService.update({ ...data, logo });
              setOrganization(res.data as typeof organization);
              toast.success("Organization profile saved.");
            } catch (err) {
              toast.error(getApiError(err));
            }
          })}
        >
          <h2>Organization profile</h2>
          <p>This information helps your community recognize you.</p>
          <label className="logo-upload">
            <span>
              {logo ? <img src={logo} alt="Organization logo" /> : <Building2 size={27} />}
            </span>
            <div>
              <b>Organization logo</b>
              <small>PNG, JPG, WebP · 5 MB maximum</small>
              <span className="text-link">
                <Upload size={14} />
                Upload image
              </span>
            </div>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f || !f.type.startsWith("image/") || f.size > 5 * 1024 * 1024) {
                  toast.error("Choose an image under 5 MB.");
                  return;
                }
                if (!apiMode) {
                  setLogo(URL.createObjectURL(f));
                  return;
                }
                try {
                  const res = await fileService.uploadImage(f);
                  setLogo(resolveAssetUrl(res.data.url));
                  toast.success("Logo uploaded.");
                } catch (err) {
                  toast.error(getApiError(err));
                }
              }}
            />
          </label>
          <label>
            Organization name
            <input {...register("name")} />
            <small className="form-error">{errors.name?.message}</small>
          </label>
          <div className="form-grid">
            <label>
              Email address
              <input {...register("email")} />
              <small className="form-error">{errors.email?.message}</small>
            </label>
            <label>
              Phone number
              <input {...register("phone")} />
              <small className="form-error">{errors.phone?.message}</small>
            </label>
          </div>
          <label>
            Description
            <textarea {...register("description")} rows={4} />
          </label>
          <div className="row end">
            <button className="btn primary" disabled={isSubmitting}>
              <Save size={15} />
              Save changes
            </button>
          </div>
        </form>
        <aside className="panel profile-preview">
          <span className="eyebrow">PROFILE PREVIEW</span>
          <span className="organization-preview-avatar">
            {logo ? <img src={logo} alt="Profile logo" /> : "A"}
          </span>
          <h2>{organization.name}</h2>
          <p>{organization.description}</p>
          <span>{organization.email}</span>
          <small>{organization.phone}</small>
        </aside>
      </div>
      <form
        className="panel password-settings"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const data = new FormData(form);
          if (data.get("new") !== data.get("confirm")) {
            toast.error("Passwords don’t match.");
            return;
          }
          if (!apiMode) {
            toast.info("Demo only: your real password has not been changed.");
            form.reset();
            return;
          }
          try {
            await organizationService.changePassword({
              currentPassword: String(data.get("current") ?? ""),
              newPassword: String(data.get("new") ?? ""),
            });
            toast.success("Password updated.");
            form.reset();
          } catch (err) {
            toast.error(getApiError(err));
          }
        }}
      >
        <h2>Change password</h2>
        <p>
          {apiMode
            ? "Update your account password."
            : "Keep your workspace safe. This is a frontend demonstration."}
        </p>
        <div className="form-grid">
          <label>
            Current password
            <input name="current" type="password" required minLength={8} />
          </label>
          <label>
            New password
            <input name="new" type="password" required minLength={8} />
          </label>
          <label>
            Confirm new password
            <input name="confirm" type="password" required minLength={8} />
          </label>
        </div>
        <button className="btn">{apiMode ? "Update password" : "Update demo password"}</button>
      </form>
      {apiMode && (
        <section className="panel password-settings" style={{ marginTop: 20 }}>
          <h2>Team members</h2>
          <p>Invite staff scanners (check-in access) or co-admins to your organization.</p>
          <form
            className="form-grid"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const data = new FormData(form);
              try {
                const res = await organizationService.addMember({
                  fullName: String(data.get("fullName") ?? ""),
                  email: String(data.get("memberEmail") ?? ""),
                  password: String(data.get("memberPassword") ?? ""),
                  role: String(data.get("role") ?? "EVENT_STAFF"),
                });
                setMembers((old) => [...old, res.data as Member]);
                toast.success("Team member added.");
                form.reset();
              } catch (err) {
                toast.error(getApiError(err));
              }
            }}
          >
            <label>
              Full name
              <input name="fullName" required placeholder="Alex Rivera" />
            </label>
            <label>
              Work email
              <input name="memberEmail" type="email" required placeholder="staff@company.com" />
            </label>
            <label>
              Temporary password
              <input name="memberPassword" type="password" required minLength={8} />
            </label>
            <label>
              Role
              <select name="role" defaultValue="EVENT_STAFF">
                <option value="EVENT_STAFF">Event Staff (Check-in & Read)</option>
                <option value="ORG_ADMIN">Organization Admin</option>
              </select>
            </label>
            <div className="row end" style={{ gridColumn: "1 / -1" }}>
              <button className="btn primary">
                <UserPlus size={15} /> Add member
              </button>
            </div>
          </form>
          {members.length > 0 && (
            <div className="table-scroll" style={{ marginTop: 16 }}>
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.id}>
                      <td>{m.fullName}</td>
                      <td>{m.email}</td>
                      <td>
                        <Badge status={m.role} />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="icon-button danger"
                          aria-label={`Remove ${m.email}`}
                          onClick={async () => {
                            try {
                              await organizationService.removeMember(m.id);
                              setMembers((old) => old.filter((x) => x.id !== m.id));
                              toast.success("Member removed.");
                            } catch (err) {
                              toast.error(getApiError(err));
                            }
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </>
  );
}
