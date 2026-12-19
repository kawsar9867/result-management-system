"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Bell, Building2, Lock, Palette, Save, User, Users } from "lucide-react";
import { Button, Switch, Tabs } from "@heroui/react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { canWrite } from "@/lib/rbac";
import { PageHeader } from "@/components/shared/PageHeader";
import { TableSkeleton } from "@/components/shared/LoadingSkeleton";
import { UsersManagementPanel } from "@/components/settings/UsersManagementPanel";

export default function SettingsPage() {
  const { user, setUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const canEditInstitution = canWrite(user?.role, "institutionSettings");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    department: "",
  });

  const [institution, setInstitution] = useState({
    institutionName: "",
    tagline: "",
    email: "",
    phone: "",
    address: "",
    website: "",
    academicYear: "2026-2027",
    gradingScale: "Standard 5.00 GPA",
    currency: "USD",
  });

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [notifPrefs, setNotifPrefs] = useState({
    emailAlerts: true,
    paymentAlerts: true,
    attendanceAlerts: true,
    examAlerts: true,
  });

  useEffect(() => {
    async function load() {
      try {
        const res = await apiFetch("/api/settings");
        const data = await res.json();
        if (data.profile) {
          setProfile({
            name: data.profile.name || "",
            email: data.profile.email || "",
            phone: data.profile.phone || "",
            department: data.profile.department || "",
          });
          if (data.profile.notificationPreferences) {
            setNotifPrefs(data.profile.notificationPreferences);
          }
        }
        if (data.institution) {
          setInstitution((prev) => ({ ...prev, ...data.institution }));
        }
      } catch {
        toast.error("Failed to load settings");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch("/api/auth/update-profile", {
        method: "PATCH",
        body: JSON.stringify(profile),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setUser(data.profile);
      toast.success("Profile settings updated");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const saveInstitution = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({ section: "institution", data: institution }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Institution details saved");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }
    setSaving(true);
    try {
      const res = await apiFetch("/api/auth/change-password", {
        method: "PATCH",
        body: JSON.stringify({
          currentPassword: passwords.currentPassword,
          newPassword: passwords.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Password updated successfully");
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const savePreferences = async () => {
    setSaving(true);
    try {
      const res = await apiFetch("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({
          section: "preferences",
          data: {
            themePreference: theme || "light",
            notificationPreferences: notifPrefs,
          },
        }),
      });
      if (!res.ok) throw new Error("Failed to save preferences");
      toast.success("Theme & notification preferences saved");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    "h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white";
  const labelCls =
    "mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400";

  if (loading) return <TableSkeleton rows={5} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Preferences"
        description="Manage your profile, school information, security password, theme, and alerts"
      />

      <Tabs className="w-full">
        <Tabs.ListContainer>
          <Tabs.List aria-label="Settings tabs">
            <Tabs.Tab id="profile">
              <User className="mr-1.5 h-4 w-4" /> Profile & Account
              <Tabs.Indicator />
            </Tabs.Tab>
            {canEditInstitution && (
              <Tabs.Tab id="institution">
                <Building2 className="mr-1.5 h-4 w-4" /> Institution Info
                <Tabs.Indicator />
              </Tabs.Tab>
            )}
            {canWrite(user?.role, "users") && (
              <Tabs.Tab id="users">
                <Users className="mr-1.5 h-4 w-4" /> Users & Roles
                <Tabs.Indicator />
              </Tabs.Tab>
            )}
            <Tabs.Tab id="security">
              <Lock className="mr-1.5 h-4 w-4" /> Security
              <Tabs.Indicator />
            </Tabs.Tab>
            <Tabs.Tab id="preferences">
              <Palette className="mr-1.5 h-4 w-4" /> Theme & Alerts
              <Tabs.Indicator />
            </Tabs.Tab>
          </Tabs.List>
        </Tabs.ListContainer>

        {/* Profile Tab */}
        <Tabs.Panel id="profile" className="pt-4">
          <form
            onSubmit={saveProfile}
            className="max-w-2xl space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="text-base font-semibold">Personal & Account Details</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Full Name</label>
                <input
                  required
                  className={inputCls}
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls}>Email (Read-Only)</label>
                <input disabled className={`${inputCls} opacity-70`} value={profile.email} />
              </div>
              <div>
                <label className={labelCls}>Phone</label>
                <input
                  className={inputCls}
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls}>Department / Grade</label>
                <input
                  className={inputCls}
                  value={profile.department}
                  onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                />
              </div>
            </div>
            <Button
              type="submit"
              isPending={saving}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
            >
              <Save className="mr-1.5 h-4 w-4" /> Save Profile
            </Button>
          </form>
        </Tabs.Panel>

        {/* Institution Tab */}
        {canEditInstitution && (
          <Tabs.Panel id="institution" className="pt-4">
            <form
              onSubmit={saveInstitution}
              className="max-w-3xl space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <h2 className="text-base font-semibold">School / Institution Information</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelCls}>Institution Name</label>
                  <input
                    required
                    className={inputCls}
                    value={institution.institutionName}
                    onChange={(e) =>
                      setInstitution({ ...institution, institutionName: e.target.value })
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Tagline</label>
                  <input
                    className={inputCls}
                    value={institution.tagline}
                    onChange={(e) => setInstitution({ ...institution, tagline: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Official Email</label>
                  <input
                    type="email"
                    className={inputCls}
                    value={institution.email}
                    onChange={(e) => setInstitution({ ...institution, email: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Phone</label>
                  <input
                    className={inputCls}
                    value={institution.phone}
                    onChange={(e) => setInstitution({ ...institution, phone: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Academic Year</label>
                  <input
                    className={inputCls}
                    value={institution.academicYear}
                    onChange={(e) =>
                      setInstitution({ ...institution, academicYear: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Grading Scale</label>
                  <input
                    className={inputCls}
                    value={institution.gradingScale}
                    onChange={(e) =>
                      setInstitution({ ...institution, gradingScale: e.target.value })
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Campus Address</label>
                  <input
                    className={inputCls}
                    value={institution.address}
                    onChange={(e) => setInstitution({ ...institution, address: e.target.value })}
                  />
                </div>
              </div>
              <Button
                type="submit"
                isPending={saving}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
              >
                <Save className="mr-1.5 h-4 w-4" /> Save Institution Info
              </Button>
            </form>
          </Tabs.Panel>
        )}

        {/* Security Tab */}
        <Tabs.Panel id="security" className="pt-4">
          <form
            onSubmit={changePassword}
            className="max-w-lg space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="text-base font-semibold">Change Password</h2>
            <div>
              <label className={labelCls}>Current Password</label>
              <input
                type="password"
                required
                className={inputCls}
                value={passwords.currentPassword}
                onChange={(e) =>
                  setPasswords({ ...passwords, currentPassword: e.target.value })
                }
              />
            </div>
            <div>
              <label className={labelCls}>New Password</label>
              <input
                type="password"
                required
                minLength={6}
                className={inputCls}
                value={passwords.newPassword}
                onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Confirm New Password</label>
              <input
                type="password"
                required
                minLength={6}
                className={inputCls}
                value={passwords.confirmPassword}
                onChange={(e) =>
                  setPasswords({ ...passwords, confirmPassword: e.target.value })
                }
              />
            </div>
            <Button
              type="submit"
              isPending={saving}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
            >
              Update Password
            </Button>
          </form>
        </Tabs.Panel>

        {/* Preferences Tab */}
        <Tabs.Panel id="preferences" className="pt-4">
          <div className="max-w-2xl space-y-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h2 className="text-base font-semibold">Appearance & Theme</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Choose how EduFlow SMS looks on your device
              </p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {["light", "dark", "system"].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setTheme(mode)}
                    className={`rounded-xl border px-4 py-2 text-sm font-medium capitalize transition-colors ${
                      theme === mode
                        ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                        : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    }`}
                  >
                    {mode} Mode
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
              <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
                <Bell className="h-4 w-4 text-blue-600" /> Notification Preferences
              </h2>
              <div className="space-y-3">
                {[
                  { key: "emailAlerts", label: "Email announcements & digest alerts" },
                  { key: "paymentAlerts", label: "Fee invoice & payment confirmation alerts" },
                  { key: "attendanceAlerts", label: "Daily attendance absence notifications" },
                  { key: "examAlerts", label: "Examination schedule & result publications" },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3 dark:border-slate-800"
                  >
                    <span className="text-sm font-medium">{item.label}</span>
                    <Switch
                      isSelected={Boolean(notifPrefs[item.key])}
                      onChange={(val) =>
                        setNotifPrefs((prev) => ({ ...prev, [item.key]: val }))
                      }
                    >
                      <Switch.Control>
                        <Switch.Thumb />
                      </Switch.Control>
                    </Switch>
                  </div>
                ))}
              </div>
            </div>

            <Button
              isPending={saving}
              onPress={savePreferences}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
            >
              <Save className="mr-1.5 h-4 w-4" /> Save Preferences
            </Button>
          </div>
        </Tabs.Panel>
        {/* Admin Users Tab */}
        {canWrite(user?.role, "users") && (
          <Tabs.Panel id="users" className="pt-4">
            <UsersManagementPanel />
          </Tabs.Panel>
        )}
      </Tabs>
    </div>
  );
}
