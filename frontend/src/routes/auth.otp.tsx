import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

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
    setLoading(true);
    await new Promise((r) => setTimeout(r, 500));
    setLoading(false);
    toast.success("Code verified");
    navigate({ to: "/auth/reset", search: { email } });
  };

  return (
    <div>
      <div className="mb-6 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-primary text-primary-foreground shadow-glow">
        <ShieldCheck className="h-6 w-6" />
      </div>
      <h1 className="font-display text-3xl font-bold tracking-tight">Verify your email</h1>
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

        <Button
          type="submit"
          disabled={loading}
          className="h-11 w-full bg-gradient-primary text-primary-foreground shadow-soft"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify code"}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          Didn&apos;t get a code?{" "}
          <button type="button" className="font-semibold text-primary hover:underline" onClick={() => toast.info("Code resent")}>
            Resend
          </button>
        </p>
      </form>
    </div>
  );
}
