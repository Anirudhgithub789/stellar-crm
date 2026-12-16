import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Magnetic } from "@/components/app/motion";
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
      <div className="mb-6 grid h-12 w-12 place-items-center rounded-2xl bg-primary text-primary-foreground">
        <KeyRound className="h-6 w-6" />
      </div>
      <h1 className="font-display text-3xl font-medium tracking-tight">Set a new password</h1>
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
              name="password"
              aria-invalid={!!errors.password || undefined}
              aria-describedby={errors.password ? "password-error" : undefined}
              autoComplete="new-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 pl-10"
              placeholder="At least 8 characters"
            />
          </div>
          {errors.password && (
            <p id="password-error" role="alert" className="text-xs text-destructive">
              {errors.password}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirm">Confirm password</Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="confirm"
              name="confirm"
              aria-invalid={!!errors.confirm || undefined}
              aria-describedby={errors.confirm ? "confirm-error" : undefined}
              autoComplete="new-password"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="h-11 pl-10"
              placeholder="Repeat password"
            />
          </div>
          {errors.confirm && (
            <p id="confirm-error" role="alert" className="text-xs text-destructive">
              {errors.confirm}
            </p>
          )}
        </div>

        <Magnetic className="flex w-full" strength={0.08}>
          <Button
            type="submit"
            disabled={loading}
            className="h-11 w-full bg-primary text-primary-foreground shadow-soft"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Reset password"}
          </Button>
        </Magnetic>
      </form>
    </div>
  );
}
