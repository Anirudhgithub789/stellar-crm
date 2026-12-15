import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { KeyRound, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authService, RESET_CODE_KEY } from "@/services/auth";
import { apiError } from "@/services/api";

type Search = { email?: string };

export const Route = createFileRoute("/auth/reset")({
  head: () => ({ meta: [{ title: "Reset password — PulseCRM" }] }),
  validateSearch: (s: Record<string, unknown>): Search => ({
    email: typeof s.email === "string" ? s.email : undefined,
  }),
  component: ResetPage,
});

function ResetPage() {
  const { email } = Route.useSearch();
  const navigate = useNavigate();
  // The verified code is handed over by the previous step in session storage, not the URL.
  const [otp, setOtp] = useState<string>();
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(RESET_CODE_KEY) ?? "null");
      if (saved?.email === email && typeof saved.otp === "string") setOtp(saved.otp);
    } catch {
      /* no saved code: the submit handler sends the user back to request one */
    }
  }, [email]);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e: typeof errors = {};
    if (password.length < 8) e.password = "At least 8 characters";
    if (password !== confirm) e.confirm = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    if (!email || !otp) {
      toast.error("Your reset session expired. Request a new code.");
      navigate({ to: "/auth/forgot" });
      return;
    }
    setLoading(true);
    try {
      await authService.resetPassword(email, otp, password);
      sessionStorage.removeItem(RESET_CODE_KEY);
      toast.success("Password updated — please sign in");
      navigate({ to: "/auth/login" });
    } catch (err) {
      toast.error(apiError(err, "Could not reset the password"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-6 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-primary text-primary-foreground shadow-glow">
        <KeyRound className="h-6 w-6" />
      </div>
      <h1 className="font-display text-3xl font-bold tracking-tight">Set a new password</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Choose a strong password you haven&apos;t used before.
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-5" noValidate>
        <div className="space-y-2">
          <Label htmlFor="password">New password</Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 pl-10"
              placeholder="At least 8 characters"
            />
          </div>
          {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirm">Confirm password</Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="confirm"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="h-11 pl-10"
              placeholder="Repeat password"
            />
          </div>
          {errors.confirm && <p className="text-xs text-destructive">{errors.confirm}</p>}
        </div>

        <Button
          type="submit"
          disabled={loading}
          className="h-11 w-full bg-gradient-primary text-primary-foreground shadow-soft"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Reset password"}
        </Button>
      </form>
    </div>
  );
}
