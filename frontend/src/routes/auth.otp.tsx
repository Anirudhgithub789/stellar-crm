import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Magnetic } from "@/components/app/motion";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { RESET_CODE_KEY } from "@/services/auth";
import { authService } from "@/services/auth";
import { apiError } from "@/services/api";

type Search = { email?: string };

export const Route = createFileRoute("/auth/otp")({
  head: () => ({ meta: [{ title: "Verify code — PulseCRM" }] }),
  validateSearch: (s: Record<string, unknown>): Search => ({
    email: typeof s.email === "string" ? s.email : undefined,
  }),
  component: OtpPage,
});

function OtpPage() {
  const { email } = Route.useSearch();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (code.length !== 6) {
      toast.error("Enter the 6-digit code");
      return;
    }
    if (!email) {
      toast.error("Start again from the forgot password page");
      navigate({ to: "/auth/forgot" });
      return;
    }
    setLoading(true);
    try {
      await authService.verifyOtp(email, code);
      toast.success("Code verified");
      // Keep the code out of the address bar (and browser history): hand it over in session storage.
      sessionStorage.setItem(RESET_CODE_KEY, JSON.stringify({ email, otp: code }));
      navigate({ to: "/auth/reset", search: { email } });
    } catch (err) {
      toast.error(apiError(err, "Could not verify the code"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-6 grid h-12 w-12 place-items-center rounded-2xl bg-primary text-primary-foreground">
        <ShieldCheck className="h-6 w-6" />
      </div>
      <h1 className="font-display text-3xl font-medium tracking-tight">Verify your email</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        We sent a 6-digit code to {email ? <strong>{email}</strong> : "your inbox"}. Enter it below.
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-6">
        <div className="flex justify-center">
          <InputOTP maxLength={6} value={code} onChange={setCode}>
            <InputOTPGroup>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <InputOTPSlot key={i} index={i} />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>

        <Magnetic className="flex w-full" strength={0.08}>
          <Button
            type="submit"
            disabled={loading}
            className="h-11 w-full bg-primary text-primary-foreground shadow-soft"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify code"}
          </Button>
        </Magnetic>

        <p className="text-center text-sm text-muted-foreground">
          Didn&apos;t get a code?{" "}
          <button
            type="button"
            className="font-semibold text-primary hover:underline"
            onClick={async () => {
              if (!email) return navigate({ to: "/auth/forgot" });
              try {
                await authService.forgotPassword(email);
                toast.info("A new code has been sent");
              } catch (err) {
                toast.error(apiError(err, "Could not resend the code"));
              }
            }}
          >
            Resend
          </button>
        </p>
      </form>
    </div>
  );
}
