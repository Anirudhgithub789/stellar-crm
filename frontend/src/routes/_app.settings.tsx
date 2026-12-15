import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  User as UserIcon,
  Lock,
  Bell,
  Palette,
  Languages,
  Camera,
  Eye,
  EyeOff,
  CheckCircle2,
} from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { authService } from "@/services/auth";
import { apiError } from "@/services/api";
import { initials } from "@/lib/normalize";

/** Notification, appearance and language choices are kept in this browser. */
const PREFS_KEY = "crm_preferences";
function loadPrefs(): Record<string, any> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}");
  } catch {
    return {};
  }
}
function savePrefs(patch: Record<string, unknown>) {
  localStorage.setItem(PREFS_KEY, JSON.stringify({ ...loadPrefs(), ...patch }));
}
import { useTheme } from "@/context/ThemeContext";

export const Route = createFileRoute("/_app/settings")({
  head: () => ({ meta: [{ title: "Settings — PulseCRM" }] }),
  component: SettingsPage,
});

const languages = [
  { code: "en", label: "English (US)" },
  { code: "en-gb", label: "English (UK)" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "de", label: "Deutsch" },
  { code: "pt-br", label: "Português (BR)" },
  { code: "ja", label: "日本語" },
  { code: "hi", label: "हिन्दी" },
];

const timezones = [
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Tokyo",
  "Asia/Kolkata",
  "Australia/Sydney",
];

const accents = [
  { key: "blue", cls: "from-[oklch(0.62_0.19_256)] to-[oklch(0.72_0.14_240)]" },
  { key: "violet", cls: "from-[oklch(0.55_0.24_290)] to-[oklch(0.68_0.20_310)]" },
  { key: "emerald", cls: "from-[oklch(0.58_0.16_155)] to-[oklch(0.70_0.14_170)]" },
  { key: "rose", cls: "from-[oklch(0.60_0.22_20)] to-[oklch(0.72_0.16_35)]" },
  { key: "amber", cls: "from-[oklch(0.72_0.18_75)] to-[oklch(0.78_0.13_85)]" },
];

function SettingsPage() {
  const { user, applyAuth } = useAuth();
  const { theme, toggle } = useTheme();

  // Profile
  const profileFromUser = () => ({
    name: user?.name ?? "",
    email: user?.email ?? "",
    role: user?.jobTitle ?? "",
    phone: user?.phone ?? "",
  });
  const [profile, setProfile] = useState(profileFromUser);
  const [savingProfile, setSavingProfile] = useState(false);
  useEffect(() => {
    setProfile(profileFromUser());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.name, user?.email, user?.phone, user?.jobTitle]);

  // Password
  const [pwd, setPwd] = useState({ current: "", next: "", confirm: "" });
  const [showPwd, setShowPwd] = useState(false);
  const pwdStrength = (() => {
    let s = 0;
    if (pwd.next.length >= 8) s++;
    if (/[A-Z]/.test(pwd.next)) s++;
    if (/[0-9]/.test(pwd.next)) s++;
    if (/[^A-Za-z0-9]/.test(pwd.next)) s++;
    return s;
  })();
  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"][pwdStrength];
  const strengthColor = ["bg-muted", "bg-destructive", "bg-warning", "bg-chart-2", "bg-success"][
    pwdStrength
  ];

  // Notifications
  const [notif, setNotif] = useState<Record<string, boolean>>(() => ({
    emailWeekly: true,
    emailDeals: true,
    productUpdates: false,
    pushMentions: true,
    pushMeetings: true,
    smsUrgent: false,
    desktop: true,
    ...loadPrefs().notifications,
  }));

  // Appearance
  const [accent, setAccent] = useState<string>(() => loadPrefs().accent ?? "blue");
  const [density, setDensity] = useState<"comfortable" | "compact">(
    () => loadPrefs().density ?? "comfortable",
  );

  // Localization
  const [lang, setLang] = useState<string>(() => loadPrefs().lang ?? "en");
  const [tz, setTz] = useState<string>(() => loadPrefs().tz ?? "Asia/Kolkata");
  const [dateFmt, setDateFmt] = useState<string>(() => loadPrefs().dateFmt ?? "MMM D, YYYY");

  const saveProfile = async () => {
    if (!profile.name.trim()) return toast.error("Full name is required");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email.trim()))
      return toast.error("Enter a valid email");
    if (!profile.phone.trim()) return toast.error("Phone is required");
    setSavingProfile(true);
    try {
      const res = await authService.updateMe({
        fullName: profile.name.trim(),
        email: profile.email.trim(),
        phone: profile.phone.trim(),
        jobTitle: profile.role.trim(),
        department: user?.department,
      });
      applyAuth(res.data);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(apiError(err, "Could not update your profile"));
    } finally {
      setSavingProfile(false);
    }
  };
  const savePwd = async () => {
    if (!pwd.current || !pwd.next) return toast.error("Fill both password fields");
    if (pwd.next !== pwd.confirm) return toast.error("Passwords do not match");
    if (pwd.next.length < 8) return toast.error("The new password must be at least 8 characters");
    if (pwdStrength < 3) return toast.error("Password too weak");
    try {
      await authService.changePassword(pwd.current, pwd.next);
      setPwd({ current: "", next: "", confirm: "" });
      toast.success("Password changed");
    } catch (err) {
      toast.error(apiError(err, "Could not change your password"));
    }
  };
  const saveNotif = () => {
    savePrefs({ notifications: notif });
    toast.success("Notification preferences saved on this device");
  };
  const saveAppearance = () => {
    savePrefs({ accent, density });
    toast.success("Appearance saved on this device");
  };
  const saveLocale = () => {
    savePrefs({ lang, tz, dateFmt });
    toast.success("Language & region saved on this device");
  };

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Manage your profile, security, and workspace preferences."
      />

      <Tabs defaultValue="profile" className="w-full">
        <TabsList className="mb-4 flex flex-wrap">
          <TabsTrigger value="profile">
            <UserIcon className="mr-2 h-4 w-4" /> Profile
          </TabsTrigger>
          <TabsTrigger value="password">
            <Lock className="mr-2 h-4 w-4" /> Password
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Bell className="mr-2 h-4 w-4" /> Notifications
          </TabsTrigger>
          <TabsTrigger value="appearance">
            <Palette className="mr-2 h-4 w-4" /> Appearance
          </TabsTrigger>
          <TabsTrigger value="language">
            <Languages className="mr-2 h-4 w-4" /> Language
          </TabsTrigger>
        </TabsList>

        {/* PROFILE */}
        <TabsContent value="profile">
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="font-display">Profile</CardTitle>
              <CardDescription>
                Update your personal information visible to your team.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-4">
                <Avatar className="h-20 w-20 border-4 border-background shadow-soft">
                  <AvatarFallback className="bg-gradient-primary text-xl font-bold text-primary-foreground">
                    {initials(profile.name || "U")}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-display text-lg font-bold">{profile.name || "Your Name"}</p>
                  <p className="text-sm text-muted-foreground">{profile.role || user?.role}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Full name *</Label>
                  <Input
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email *</Label>
                  <Input
                    type="email"
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Job title</Label>
                  <Input
                    value={profile.role}
                    onChange={(e) => setProfile({ ...profile, role: e.target.value })}
                    placeholder="e.g. Account Executive"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Phone *</Label>
                  <Input
                    value={profile.phone}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-border/60 pt-4">
                <Button variant="outline" onClick={() => setProfile(profileFromUser())}>
                  Cancel
                </Button>
                <Button
                  onClick={saveProfile}
                  disabled={savingProfile}
                  className="bg-gradient-primary text-primary-foreground"
                >
                  Save changes
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* PASSWORD */}
        <TabsContent value="password">
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="font-display">Change Password</CardTitle>
              <CardDescription>
                Choose a strong password you don't use anywhere else.
              </CardDescription>
            </CardHeader>
            <CardContent className="max-w-lg space-y-5">
              <div className="space-y-2">
                <Label>Current password</Label>
                <div className="relative">
                  <Input
                    type={showPwd ? "text" : "password"}
                    value={pwd.current}
                    onChange={(e) => setPwd({ ...pwd, current: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((s) => !s)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted"
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <Label>New password</Label>
                <Input
                  type={showPwd ? "text" : "password"}
                  value={pwd.next}
                  onChange={(e) => setPwd({ ...pwd, next: e.target.value })}
                />
                {pwd.next && (
                  <div className="mt-1 space-y-1">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className={cn(
                            "h-1.5 flex-1 rounded-full",
                            i <= pwdStrength ? strengthColor : "bg-muted",
                          )}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Strength:{" "}
                      <span className="font-semibold text-foreground">{strengthLabel}</span>
                    </p>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label>Confirm new password</Label>
                <Input
                  type={showPwd ? "text" : "password"}
                  value={pwd.confirm}
                  onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })}
                />
              </div>
              <ul className="space-y-1 text-xs text-muted-foreground">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2
                    className={cn(
                      "h-3.5 w-3.5",
                      pwd.next.length >= 8 ? "text-success" : "text-muted-foreground",
                    )}
                  />{" "}
                  At least 8 characters
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2
                    className={cn(
                      "h-3.5 w-3.5",
                      /[A-Z]/.test(pwd.next) ? "text-success" : "text-muted-foreground",
                    )}
                  />{" "}
                  One uppercase letter
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2
                    className={cn(
                      "h-3.5 w-3.5",
                      /[0-9]/.test(pwd.next) ? "text-success" : "text-muted-foreground",
                    )}
                  />{" "}
                  One number
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2
                    className={cn(
                      "h-3.5 w-3.5",
                      /[^A-Za-z0-9]/.test(pwd.next) ? "text-success" : "text-muted-foreground",
                    )}
                  />{" "}
                  One symbol
                </li>
              </ul>
              <div className="flex justify-end gap-2 border-t border-border/60 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setPwd({ current: "", next: "", confirm: "" })}
                >
                  Cancel
                </Button>
                <Button onClick={savePwd} className="bg-gradient-primary text-primary-foreground">
                  Update password
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* NOTIFICATIONS */}
        <TabsContent value="notifications">
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="font-display">Notification Settings</CardTitle>
              <CardDescription>Choose how PulseCRM keeps you in the loop.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <NotifSection title="Email">
                <ToggleRow
                  label="Weekly summary"
                  description="Every Monday, your team's pipeline snapshot."
                  checked={notif.emailWeekly}
                  onChange={(v) => setNotif({ ...notif, emailWeekly: v })}
                />
                <ToggleRow
                  label="Deal activity"
                  description="Won, lost, and status changes on deals you own."
                  checked={notif.emailDeals}
                  onChange={(v) => setNotif({ ...notif, emailDeals: v })}
                />
                <ToggleRow
                  label="Product updates"
                  description="Occasional new-feature announcements."
                  checked={notif.productUpdates}
                  onChange={(v) => setNotif({ ...notif, productUpdates: v })}
                />
              </NotifSection>
              <NotifSection title="Push">
                <ToggleRow
                  label="Mentions & assignments"
                  description="When teammates @mention or assign you."
                  checked={notif.pushMentions}
                  onChange={(v) => setNotif({ ...notif, pushMentions: v })}
                />
                <ToggleRow
                  label="Meeting reminders"
                  description="15 minutes before every meeting starts."
                  checked={notif.pushMeetings}
                  onChange={(v) => setNotif({ ...notif, pushMeetings: v })}
                />
                <ToggleRow
                  label="Desktop notifications"
                  description="Browser popups on this device."
                  checked={notif.desktop}
                  onChange={(v) => setNotif({ ...notif, desktop: v })}
                />
              </NotifSection>
              <NotifSection title="SMS">
                <ToggleRow
                  label="Urgent alerts only"
                  description="High-priority pipeline alerts by text message."
                  checked={notif.smsUrgent}
                  onChange={(v) => setNotif({ ...notif, smsUrgent: v })}
                />
              </NotifSection>
              <div className="flex justify-end gap-2 border-t border-border/60 pt-4">
                <Button onClick={saveNotif} className="bg-gradient-primary text-primary-foreground">
                  Save preferences
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* APPEARANCE */}
        <TabsContent value="appearance">
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="font-display">Appearance</CardTitle>
              <CardDescription>Personalize the look and feel of your workspace.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <p className="mb-2 text-sm font-semibold">Theme</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <ThemeSwatch
                    label="Light"
                    active={theme === "light"}
                    onClick={() => theme === "dark" && toggle()}
                    preview="bg-white text-slate-900 border-slate-200"
                  />
                  <ThemeSwatch
                    label="Dark"
                    active={theme === "dark"}
                    onClick={() => theme === "light" && toggle()}
                    preview="bg-slate-900 text-slate-100 border-slate-700"
                  />
                  <ThemeSwatch
                    label="System"
                    active={false}
                    onClick={() => toast.info("Uses your OS preference")}
                    preview="bg-gradient-to-br from-white to-slate-800 text-slate-500 border-slate-300"
                  />
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold">Accent color</p>
                <div className="flex flex-wrap gap-3">
                  {accents.map((a) => (
                    <button
                      key={a.key}
                      onClick={() => setAccent(a.key)}
                      aria-label={a.key}
                      className={cn(
                        "h-10 w-10 rounded-full bg-gradient-to-br shadow-soft ring-offset-2 ring-offset-background transition-all hover:scale-110",
                        a.cls,
                        accent === a.key && "ring-2 ring-foreground",
                      )}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold">Density</p>
                <div className="grid grid-cols-2 gap-3 sm:max-w-md">
                  <DensityCard
                    label="Comfortable"
                    description="Roomy spacing"
                    active={density === "comfortable"}
                    onClick={() => setDensity("comfortable")}
                  />
                  <DensityCard
                    label="Compact"
                    description="Fit more on screen"
                    active={density === "compact"}
                    onClick={() => setDensity("compact")}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-border/60 pt-4">
                <Button
                  onClick={saveAppearance}
                  className="bg-gradient-primary text-primary-foreground"
                >
                  Save changes
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* LANGUAGE */}
        <TabsContent value="language">
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="font-display">Language & Region</CardTitle>
              <CardDescription>
                Set your default language, timezone, and date format.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label>Language</Label>
                <Select value={lang} onValueChange={setLang}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {languages.map((l) => (
                      <SelectItem key={l.code} value={l.code}>
                        {l.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Timezone</Label>
                <Select value={tz} onValueChange={setTz}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {timezones.map((z) => (
                      <SelectItem key={z} value={z}>
                        {z}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Date format</Label>
                <Select value={dateFmt} onValueChange={setDateFmt}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MMM D, YYYY">Jul 9, 2026</SelectItem>
                    <SelectItem value="DD/MM/YYYY">09/07/2026</SelectItem>
                    <SelectItem value="MM/DD/YYYY">07/09/2026</SelectItem>
                    <SelectItem value="YYYY-MM-DD">2026-07-09</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 border-t border-border/60 pt-4">
                <Button
                  onClick={saveLocale}
                  className="bg-gradient-primary text-primary-foreground"
                >
                  Save changes
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-border/60 bg-card p-3 transition-colors hover:bg-muted/30">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

function NotifSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </p>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function ThemeSwatch({
  label,
  active,
  onClick,
  preview,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  preview: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "group rounded-xl border p-2 text-left transition-all hover:-translate-y-0.5 hover:shadow-soft",
        active ? "border-primary ring-2 ring-primary/30" : "border-border/60",
      )}
    >
      <div className={cn("mb-2 h-16 rounded-lg border p-2 text-[10px] font-semibold", preview)}>
        Aa
      </div>
      <p className="text-xs font-semibold">{label}</p>
    </button>
  );
}

function DensityCard({
  label,
  description,
  active,
  onClick,
}: {
  label: string;
  description: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-xl border p-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-soft",
        active ? "border-primary ring-2 ring-primary/30" : "border-border/60",
      )}
    >
      <p className="text-sm font-semibold">{label}</p>
      <p className="text-xs text-muted-foreground">{description}</p>
    </button>
  );
}
