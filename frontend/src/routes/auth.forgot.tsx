import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Magnetic } from "@/components/app/motion";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authService } from "@/services/auth";
import { apiError } from "@/services/api";

export const Route = createFileRoute("/auth/forgot")({
  head: () => ({ meta: [{ title: "Forgot password — PulseCRM" }] }),
  component: ForgotPage,
});

function ForgotPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await authService.forgotPassword(email.trim());
      toast.success("If this email has an account, a 6-digit reset code has been sent");
      navigate({ to: "/auth/otp", search: { email: email.trim() } });
    } catch (err) {
      toast.error(apiError(err, "Could not send the reset code"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Link
        to="/auth/login"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to sign in
      </Link>
      <h1 className="mt-4 font-display text-3xl font-medium tracking-tight">Forgot password?</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Enter your email and we&apos;ll send you a one-time code to reset it.
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-5" noValidate>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="email"
              name="email"
              spellCheck={false}
              autoComplete="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 pl-10"
              placeholder="you@company.com"
            />
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
        <Magnetic className="flex w-full" strength={0.08}>
          <Button
            type="submit"
            disabled={loading}
            className="h-11 w-full bg-primary text-primary-foreground shadow-soft"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send reset code"}
          </Button>
        </Magnetic>
      </form>
    </div>
  );
}
